"use server";

// FidelizaPRO | NEG-38.4.3.4.2.4.1
import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo, permisoOperativo } from "@/lib/contexto-operativo";
import { esUUID } from "./SolicitudesPrograma";

type Ambito = { negocioId: string; usuarioId: string };
type Estado = "all" | "available" | "redeemed" | "expired" | "reversed";
type Filtros = Ambito & { estado: Estado; pagina: number; busqueda: string };
type Fila = Record<string, any>;
type Resultado<T> = { success: true; data: T } | { success: false; code: string };
const PILOTO = "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd";
const objeto = (v: unknown): v is Fila => !!v && typeof v === "object" && !Array.isArray(v);
const filas = (v: unknown): v is Fila[] => Array.isArray(v) && v.every(objeto);
const ambitoValido = (v: unknown): v is Ambito =>
  objeto(v) && esUUID(v.negocioId) && esUUID(v.usuarioId);
const fallo = (code: string) => ({ success: false as const, code });

export async function consultarCapacidadAutorizada(
  entrada: Ambito
): Promise<Resultado<{ programas: Fila[]; imagenes: Fila[] }>> {
  try {
    if (!ambitoValido(entrada)) return fallo("SOLICITUD_INVALIDA");
    const supabase = await createClient();
    const acceso = await resolverContextoOperativo(supabase, ["programas"], entrada);
    if (!acceso.success) return fallo(acceso.code);
    const args = { p_business_id: acceso.contexto.negocioId };
    const [programas, imagenes] = await Promise.all([
      supabase.rpc("consultar_capacidad_programas_fidelizacion", args),
      supabase.rpc("consultar_capacidad_imagenes_fidelizacion", args),
    ]);
    if (programas.error || imagenes.error ||
        !filas(programas.data) || programas.data.length !== 1 ||
        !filas(imagenes.data) || imagenes.data.length !== 1)
      return fallo("CONSULTA_NO_CONFIRMADA");
    return { success: true, data: { programas: programas.data, imagenes: imagenes.data } };
  } catch {
    return fallo("CONSULTA_NO_CONFIRMADA");
  }
}

export async function consultarBibliotecaAutorizada(
  entrada: Ambito
): Promise<Resultado<{ imagenes: Fila[]; capacidad: Fila[]; pendientes: Fila[]; puedeEliminar: boolean }>> {
  try {
    if (!ambitoValido(entrada)) return fallo("SOLICITUD_INVALIDA");
    const supabase = await createClient();
    const acceso = await resolverContextoOperativo(supabase, ["programas"], entrada);
    if (!acceso.success) return fallo(acceso.code);
    const ctx = acceso.contexto;
    const args = { p_business_id: ctx.negocioId };
    const [imagenes, capacidad, pendientes] = await Promise.all([
      supabase.rpc("consultar_mis_imagenes_fidelizacion", args),
      supabase.rpc("consultar_capacidad_imagenes_fidelizacion", args),
      supabase.rpc("consultar_eliminaciones_pendientes_imagenes", args),
    ]);
    if (imagenes.error || capacidad.error || pendientes.error ||
        !filas(imagenes.data) || !filas(capacidad.data) ||
        capacidad.data.length !== 1 || !filas(pendientes.data))
      return fallo("CONSULTA_NO_CONFIRMADA");
    // La eliminación conserva la restricción del piloto y del rol administrativo.
    // La ruta de eliminación vuelve a comprobar la autorización por su cuenta.
    const puedeEliminar = ctx.negocioId === PILOTO &&
      (ctx.rol === "owner" || ctx.rol === "admin");
    return { success: true, data: {
      imagenes: imagenes.data, capacidad: capacidad.data,
      pendientes: pendientes.data, puedeEliminar,
    } };
  } catch {
    return fallo("CONSULTA_NO_CONFIRMADA");
  }
}

export async function consultarRecompensasNegocioAutorizadas(
  entrada: Filtros
): Promise<Resultado<{ lista: Fila; conteos: Record<Exclude<Estado, "all">, number>; puedeAbrirFicha: boolean }>> {
  try {
    if (!ambitoValido(entrada) ||
        !["all", "available", "redeemed", "expired", "reversed"].includes(entrada.estado) ||
        !Number.isSafeInteger(entrada.pagina) || entrada.pagina < 1 || entrada.pagina > 2147483647 ||
        typeof entrada.busqueda !== "string" || entrada.busqueda.length > 100)
      return fallo("SOLICITUD_INVALIDA");
    const supabase = await createClient();
    // Administrar programas por sí solo nunca autoriza leer recompensas de clientes.
    const acceso = await resolverContextoOperativo(supabase, ["canjes"], entrada);
    if (!acceso.success) return fallo(acceso.code);
    const ctx = acceso.contexto;
    const consultar = async (estado: Estado, pagina: number, busqueda: string): Promise<Fila> => {
      const { data, error } = await supabase.rpc("consultar_recompensas_obtenidas_negocio", {
        p_business_id: ctx.negocioId, p_estado: estado, p_pagina: pagina, p_busqueda: busqueda,
      });
      if (error || !objeto(data) || data.business_id !== ctx.negocioId ||
          data.page !== pagina || data.page_size !== 6 ||
          !Number.isSafeInteger(data.total) || data.total < 0 ||
          !filas(data.rewards) || data.rewards.length > 6)
        throw new Error("CONSULTA_NO_CONFIRMADA");
      return data;
    };
    const listaPromesa = consultar(entrada.estado, entrada.pagina, entrada.busqueda);
    const contar = (estado: Exclude<Estado, "all">) =>
      entrada.estado === estado && entrada.pagina === 1 && entrada.busqueda === ""
        ? listaPromesa : consultar(estado, 1, "");
    const [lista, a, e, v, r] = await Promise.all([
      listaPromesa, contar("available"), contar("redeemed"), contar("expired"), contar("reversed"),
    ]);
    return { success: true, data: {
      lista, conteos: { available: a.total, redeemed: e.total, expired: v.total, reversed: r.total },
      puedeAbrirFicha: permisoOperativo(ctx, "clientes"),
    } };
  } catch {
    return fallo("CONSULTA_NO_CONFIRMADA");
  }
}
