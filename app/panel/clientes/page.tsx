// FidelizaPRO | NEG-38.4.3.4.5.4.3.2.2

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

import {
  resolverContextoOperativo,
  permisoOperativo,
  type AmbitoOperativo
} from "@/lib/contexto-operativo";

import {
  normalizarTelefono,
  obtenerPaisesTelefono
} from "@/lib/telefonia";

import MisClientes from "./MisClientes";
import BuscarClienteProtegido from "./BuscarClienteProtegido";

import {
  consultarResumenActividadClientes
} from "./ResumenActividadClientes";

export const dynamic = "force-dynamic";

const RUTA = "/panel/clientes";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function buscarCliente(
  ambito: AmbitoOperativo,
  formulario: FormData
) {
  "use server";

  let destino = RUTA + "?consulta=error";

  try {
    const supabase = await createClient();

    const acceso = await resolverContextoOperativo(
      supabase,
      ["clientes"],
      ambito
    );

    if (acceso.success) {
      const ctx = acceso.contexto;

      if (
        ctx.enforcement &&
        ctx.rol !== "owner" &&
        (
          permisoOperativo(ctx, "compras") ||
          permisoOperativo(ctx, "canjes")
        )
      ) {
        const raw = formulario.get("telefono");

        const { data: negocio, error } =
          await supabase
            .from("businesses")
            .select("id,country_code")
            .eq("id", ctx.negocioId)
            .eq("active", true)
            .maybeSingle();

        if (!error && negocio?.id === ctx.negocioId) {
          const telefono =
            typeof raw === "string" && raw.length <= 40
              ? normalizarTelefono(
                  raw,
                  negocio.country_code
                )
              : null;

          if (!telefono?.valido || !telefono.whatsapp) {
            destino = RUTA + "?consulta=telefono";
          } else {
            const r = await supabase.rpc(
              "fp_team_lookup_customer_phone",
              {
                p_business_id: ctx.negocioId,
                p_expected_user_id: ctx.usuarioId,
                p_phone: telefono.whatsapp
              }
            );

            if (
              !r.error &&
              r.data?.success === true &&
              typeof r.data.customer_id === "string" &&
              UUID.test(r.data.customer_id)
            ) {
              destino =
                "/clientes/" +
                r.data.customer_id +
                "/puntos";
            } else if (!r.error) {
              if (r.data?.code === "LIMITE_CONSULTAS") {
                destino = RUTA + "?consulta=limite";
              } else if (
                r.data?.code === "CLIENTE_NO_DISPONIBLE"
              ) {
                destino = RUTA + "?consulta=no-disponible";
              } else if (
                r.data?.code === "TELEFONO_INVALIDO"
              ) {
                destino = RUTA + "?consulta=telefono";
              }
            }
          }
        }
      }
    } else if (acceso.code === "SESION_REQUERIDA") {
      destino = "/login";
    }
  } catch {
    destino = RUTA + "?consulta=error";
  }

  redirect(destino);
}

export default async function ClientesPage({
  searchParams
}: {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}) {
  const supabase = await createClient();

  const acceso = await resolverContextoOperativo(
    supabase,
    ["clientes"]
  );

  if (!acceso.success) {
    if (acceso.code === "SESION_REQUERIDA") {
      redirect("/login");
    }

    return (
      <MisClientes
        clientes={[]}
        estado={
          acceso.code === "ERROR_SERVIDOR"
            ? "error"
            : "acceso"
        }
      />
    );
  }

  const ctx = acceso.contexto;
  const { usuarioId, negocioId } = ctx;

  const ambito = { usuarioId, negocioId };
  const esPropietario = ctx.rol === "owner";

  const puedeBuscar =
    ctx.enforcement &&
    !esPropietario &&
    (
      permisoOperativo(ctx, "compras") ||
      permisoOperativo(ctx, "canjes")
    );

  const { data: negocio, error: errorNegocio } =
    await supabase
      .from("businesses")
      .select("id, time_zone, country_code")
      .eq("id", negocioId)
      .eq("active", true)
      .maybeSingle();

  if (errorNegocio || !negocio) {
    return (
      <MisClientes
        clientes={[]}
        estado="acceso"
      />
    );
  }

  const { data: clientes, error: errorClientes } =
    await supabase
      .from("customers")
      .select(
        "id, full_name, phone, email, points_balance",
        { count: "exact" }
      )
      .eq("business_id", negocio.id)
      .order("created_at", {
        ascending: false
      });

  if (errorClientes) {
    return (
      <MisClientes
        clientes={[]}
        estado="error"
      />
    );
  }

  // Los indicadores generales permanecen exclusivos
  // del propietario.

  const resumen = esPropietario
    ? await consultarResumenActividadClientes(
        negocio.id
      )
    : null;

  const q = await searchParams;

  const consulta =
    typeof q.consulta === "string"
      ? q.consulta
      : undefined;

  const pais =
    typeof negocio.country_code === "string"
      ? negocio.country_code.trim().toUpperCase()
      : "";

  const prefijo =
    obtenerPaisesTelefono().find(
      p => p.pais === pais
    )?.prefijo ?? "";

  return (
    <>
      {puedeBuscar && (
        <BuscarClienteProtegido
          ambito={ambito}
          prefijo={prefijo}
          consulta={consulta}
          action={buscarCliente.bind(null, ambito)}
        />
      )}

      <MisClientes
        clientes={clientes ?? []}
        estado="ok"
        resumen={
          esPropietario
            ? resumen?.success
              ? resumen.porCliente
              : null
            : undefined
        }
        zonaHoraria={negocio.time_zone ?? null}
        ambito={ambito}
      />
    </>
  );
}
