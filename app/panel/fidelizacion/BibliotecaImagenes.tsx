"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createClient } from "@/lib/supabase/client";
import { comprimirImagenRecompensa } from "./ImagenesRecompensa";
import { rutaImagenValida } from "./SolicitudesPrograma";

type Imagen = {
  ruta_imagen: string;
  fecha_creacion: string;
  bytes: number;
  programas_vinculados: number;
  recompensas_vinculadas: number;
  url?: string;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  onSeleccionar?: (ruta: string) => void;
  rutaEnEdicion?: string | null;
  eliminacionHabilitada?: boolean;
  bloqueado?: boolean;
  onCapacidadActualizada?: (datos: { limite: number; usadas: number; maxBytes: number; bytes: number }) => void;
};

const boton: CSSProperties = {
  padding: "10px 14px",
  border: "1px solid transparent",
  borderRadius: 8,
  background: "#374151",
  color: "#FFFFFF",
  fontWeight: 600,
  fontSize: 13,
  cursor: "pointer",
};

const tarjeta: CSSProperties = {
  border: "1px solid #374151",
  background: "#1F2937",
  borderRadius: 12,
  padding: 12,
  minWidth: 0,
};

export default function BibliotecaImagenes({
  negocioId,
  usuarioId,
  onSeleccionar,
  rutaEnEdicion,
  eliminacionHabilitada = false,
  bloqueado = false,
  onCapacidadActualizada,
}: Props) {
  const [supabase] = useState(() => createClient());
  const [capacidad, setCapacidad] = useState<{
    limite: number;
    usadas: number;
    maxBytes: number;
  } | null>(null);

  const limite = capacidad?.limite ?? null;
  const [imagenes, setImagenes] = useState<Imagen[]>([]);
  const [pendientes, setPendientes] = useState<{ request_id: string; image_path: string; created_at: string }[]>([]);
  const [cargando, setCargando] = useState(true);
  const [valido, setValido] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [filtro, setFiltro] = useState("all");
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const operando = useRef(false);
  const secuencia = useRef(0);
  const invalidada = useRef(false);
  const archivoRef = useRef<HTMLInputElement>(null);

  const verificar = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();

    if (
      invalidada.current ||
      error ||
      data.user?.id !== usuarioId
    ) {
      throw new Error("Sesión no válida. Actualiza la página.");
    }
  }, [supabase, usuarioId]);

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;

    setCargando(true);
    setValido(false);
    setCapacidad(null);

    try {
      await verificar();

      const [{ data, error }, capacidadRpc, pendientesRpc] = await Promise.all([
        supabase.rpc("consultar_mis_imagenes_fidelizacion", {
          p_business_id: negocioId,
        }),
        supabase.rpc("consultar_capacidad_imagenes_fidelizacion", {
          p_business_id: negocioId,
        }),
        supabase.rpc("consultar_eliminaciones_pendientes_imagenes", {
          p_business_id: negocioId,
        }),
      ]);

      const c =
        Array.isArray(capacidadRpc.data) &&
        capacidadRpc.data.length === 1
          ? capacidadRpc.data[0]
          : null;

      const [max, usadas, maxBytes, bytes] = [
        c?.max_imagenes,
        c?.imagenes_almacenadas,
        c?.max_bytes_por_imagen,
        c?.bytes_utilizados,
      ].map(valor => typeof valor === "number" || (typeof valor === "string" && /^\d+$/.test(valor)) ? Number(valor) : NaN);

      if (
        capacidadRpc.error ||
        !c ||
        ![max, usadas, maxBytes, bytes].every(Number.isSafeInteger) ||
        bytes < 0 ||
        max <= 0 ||
        usadas < 0 ||
        maxBytes <= 0
      ) {
        throw new Error(
          "No se pudo verificar la capacidad de la membresía."
        );
      }

      if (error || !Array.isArray(data)) {
        throw new Error("No se pudo consultar la biblioteca.");
      }

      if (pendientesRpc.error || !Array.isArray(pendientesRpc.data)) {
        throw new Error("No se pudieron verificar las eliminaciones pendientes.");
      }
      const reservas = pendientesRpc.data.map((x) => {
        if (!x || typeof x.request_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x.request_id) || !rutaImagenValida(x.image_path, negocioId) || typeof x.created_at !== "string" || !Number.isFinite(Date.parse(x.created_at))) {
          throw new Error("Reserva de eliminación inválida.");
        }
        return { request_id: x.request_id as string, image_path: x.image_path as string, created_at: x.created_at as string };
      });

      const filas = data.map((x): Imagen => {
        if (!rutaImagenValida(x.ruta_imagen, negocioId)) {
          throw new Error("Ruta de imagen inválida.");
        }

        const numeros = [
          x.bytes,
          x.programas_vinculados,
          x.recompensas_vinculadas,
        ].map(Number);

        if (
          numeros.some(
            n => !Number.isSafeInteger(n) || n < 0
          )
        ) {
          throw new Error("Datos de imagen inválidos.");
        }

        return {
          ruta_imagen: x.ruta_imagen,
          fecha_creacion: x.fecha_creacion,
          bytes: numeros[0],
          programas_vinculados: numeros[1],
          recompensas_vinculadas: numeros[2],
        };
      });

      const vistas = await Promise.all(
        filas.map(async x => {
          const { data } = await supabase.storage
            .from("reward-images")
            .createSignedUrl(x.ruta_imagen, 300);

          return { ...x, url: data?.signedUrl };
        })
      );

      await verificar();

      if (turno === secuencia.current) {
        setImagenes(vistas);
        setPendientes(reservas);
        setCapacidad({ limite: max, usadas, maxBytes });
        setValido(true);
        onCapacidadActualizada?.({ limite: max, usadas, maxBytes, bytes });
      }
    } catch (e) {
      if (turno === secuencia.current) {
        setImagenes([]);
        setPendientes([]);
        setVistaPrevia(null);
        setConfirmar(null);
        setError(
          e instanceof Error
            ? e.message
            : "No se pudo cargar la biblioteca."
        );
      }
    } finally {
      if (turno === secuencia.current) {
        setCargando(false);
      }
    }
  }, [negocioId, supabase, verificar, onCapacidadActualizada]);

  useEffect(() => {
    void cargar();

    const intervalo = window.setInterval(() => {
      if (!operando.current) void cargar();
    }, 240000);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (
        evento === "SIGNED_OUT" ||
        (sesion?.user.id && sesion.user.id !== usuarioId)
      ) {
        invalidada.current = true;
        ++secuencia.current;
        setImagenes([]);
        setPendientes([]);
        setCapacidad(null);
        setValido(false);
        setVistaPrevia(null);
        setConfirmar(null);
        setError("La sesión cambió. Actualiza la página.");
      }
    });

    return () => {
      ++secuencia.current;
      window.clearInterval(intervalo);
      subscription.unsubscribe();
    };
  }, [cargar, supabase, usuarioId]);

  const reservada = (ruta: string) => pendientes.some(p => p.image_path === ruta);

  const protegido = (x: Imagen) =>
    reservada(x.ruta_imagen) ||
    x.programas_vinculados + x.recompensas_vinculadas > 0 ||
    x.ruta_imagen === rutaEnEdicion;

  const disponible =
    valido && !cargando && !ocupado && !bloqueado;

  const puedeCargar =
    disponible &&
    capacidad !== null &&
    capacidad.usadas < capacidad.limite;

  async function operar(accion: () => Promise<void>) {
    if (operando.current || !disponible) return;

    operando.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      await verificar();
      await accion();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Operación no confirmada."
      );
    } finally {
      await cargar();
      operando.current = false;
      setOcupado(false);
    }
  }

  async function subir(archivo: File) {
    if (!puedeCargar) return;

    await operar(async () => {
      const blob = await comprimirImagenRecompensa(archivo);

      if (!capacidad || blob.size > capacidad.maxBytes) {
        throw new Error(
          "La imagen supera el límite de la membresía."
        );
      }

      await verificar();

      const ruta = `${negocioId}/${crypto.randomUUID()}.webp`;

      if (!rutaImagenValida(ruta, negocioId)) {
        throw new Error("Ruta inválida.");
      }

      const { error } = await supabase.storage
        .from("reward-images")
        .upload(ruta, blob, {
          contentType: "image/webp",
          upsert: false,
        });

      if (error) {
        throw new Error(
          "No se confirmó la carga. Revisa la capacidad y actualiza la biblioteca."
        );
      }

      await verificar();
      setMensaje("Imagen cargada correctamente.");
    });
  }

  async function eliminar(ruta: string, recuperar = false) {
    const imagen = imagenes.find(
      x => x.ruta_imagen === ruta
    );

    if (
      !eliminacionHabilitada ||
      !rutaImagenValida(ruta, negocioId) ||
      ruta === rutaEnEdicion ||
      (recuperar ? !reservada(ruta) : (!imagen || protegido(imagen)))
    ) return;

    setConfirmar(null);

    await operar(async () => {
      const respuesta = await fetch(
        "/api/fidelizacion/imagenes/eliminar",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            businessId: negocioId,
            imagePath: ruta,
          }),
        }
      );

      const resultado = await respuesta.json();

      if (
        !respuesta.ok ||
        resultado.success !== true ||
        resultado.status !== "completed"
      ) {
        throw new Error(
          "Eliminación no confirmada. Actualiza la biblioteca y revisa las eliminaciones pendientes."
        );
      }

      await verificar();
      setVistaPrevia(null);
      setMensaje("Eliminación confirmada.");
    });
  }

  const enUso = imagenes.filter(protegido).length;
  const libres = imagenes.length - enUso;

  const visibles = valido
    ? imagenes.filter(
        x =>
          filtro === "all" ||
          (filtro === "used"
            ? protegido(x)
            : !protegido(x))
      )
    : [];

  const porcentaje =
    capacidad && capacidad.limite > 0
      ? (capacidad.usadas / capacidad.limite) * 100
      : 0;

  const colorBarra =
    porcentaje >= 80
      ? "#EF4444"
      : porcentaje >= 60
        ? "#F5B942"
        : "#22C55E";

  const imagenPrevia = valido
    ? imagenes.find(x => x.ruta_imagen === vistaPrevia)
    : undefined;

  return (
    <section
      className="fp-biblioteca-imagenes"
      aria-label="Mis imágenes"
      aria-busy={cargando || ocupado}
      style={{
        background: "#111827",
        border: "1px solid #374151",
        borderRadius: 14,
        padding: 16,
        color: "#F9FAFB",
        display: "grid",
        gap: 16,
      }}
    >
      <style>{`
        .fp-biblioteca-imagenes button:disabled {
          opacity: .48;
          cursor: not-allowed !important;
        }

        .fp-biblioteca-imagenes button:not(:disabled):hover {
          filter: brightness(1.12);
        }

        .fp-biblioteca-imagenes button:focus-visible {
          outline: 2px solid #5EEAD4;
          outline-offset: 3px;
        }

        .fp-biblioteca-imagenes .fp-galeria {
          display: grid;
          grid-template-columns: repeat(
            auto-fill, minmax(150px, 1fr)
          );
          gap: 12px;
        }

        @media (max-width: 600px) {
          .fp-biblioteca-imagenes .fp-galeria {
            grid-template-columns: repeat(
              2, minmax(0, 1fr)
            );
            gap: 8px;
          }
        }

        @media (max-width: 340px) {
          .fp-biblioteca-imagenes .fp-galeria {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div>
        <h2 style={{ margin: 0, fontSize: 22 }}>
          Mis imágenes
        </h2>

        <p style={{
          margin: "6px 0 0",
          color: "#9CA3AF",
          fontSize: 13,
        }}>
          Administra las imágenes de tus recompensas.
        </p>
      </div>

      <div style={tarjeta}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
        }}>
          <strong style={{ fontSize: 23 }}>
            {valido ? capacidad?.usadas ?? "—" : "—"}
            {" / "}
            {limite ?? "—"}
            <span style={{
              fontSize: 13,
              color: "#9CA3AF",
              marginLeft: 6,
            }}>
              imágenes
            </span>
          </strong>

          {valido && capacidad && (
            <strong style={{ color: "#4ADE80", fontSize: 13 }}>
              {Math.max(0, capacidad.limite - capacidad.usadas)}
              {" disponibles"}
            </strong>
          )}
        </div>

        {valido && capacidad && (
          <>
            <div
              role="progressbar"
              aria-label="Almacenamiento de imágenes"
              aria-valuemin={0}
              aria-valuemax={capacidad.limite}
              aria-valuenow={Math.min(
                capacidad.usadas,
                capacidad.limite
              )}
              aria-valuetext={`${capacidad.usadas} de ${capacidad.limite}`}
              style={{
                background: "#374151",
                borderRadius: 20,
                height: 8,
                overflow: "hidden",
                margin: "12px 0",
              }}
            >
              <div style={{
                width: `${Math.min(100, porcentaje)}%`,
                background: colorBarra,
                height: "100%",
                borderRadius: 20,
              }}/>
            </div>

            <small style={{ color: "#CBD5E1" }}>
              {Math.round(porcentaje)}% utilizado
            </small>
          </>
        )}

        <p style={{
          fontSize: 12,
          color: "#9CA3AF",
          margin: "8px 0 0",
        }}>
          Máximo {capacidad
            ? (capacidad.maxBytes / 1048576).toFixed(1)
            : "1"} MB por imagen · JPG, PNG y WebP
        </p>

        {limite === null && (
          <p style={{ color: "#FBBF24", fontSize: 13 }}>
            Capacidad pendiente de verificación.
          </p>
        )}
      </div>

      <input
        ref={archivoRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={!puedeCargar}
        hidden
        onChange={e => {
          const archivo = e.target.files?.[0];
          e.target.value = "";
          if (archivo) void subir(archivo);
        }}
      />

      <button
        type="button"
        disabled={!puedeCargar}
        style={{
          ...boton,
          background: "#0D9488",
          width: "100%",
          padding: 13,
        }}
        onClick={() => archivoRef.current?.click()}
      >
        ＋ Cargar nueva imagen
      </button>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
      }}>
        {[
          { valor: "all", texto: "Todas", total: imagenes.length },
          { valor: "used", texto: "En uso", total: enUso },
          { valor: "free", texto: "Disponibles", total: libres },
        ].map(opcion => (
          <button
            key={opcion.valor}
            type="button"
            aria-pressed={filtro === opcion.valor}
            style={{
              ...boton,
              flex: "1 1 auto",
              background:
                filtro === opcion.valor
                  ? "#115E59"
                  : "#263244",
              borderColor:
                filtro === opcion.valor
                  ? "#14B8A6"
                  : "#374151",
            }}
            onClick={() => {
              setFiltro(opcion.valor);
              setConfirmar(null);
            }}
          >
            {opcion.texto} ({valido ? opcion.total : "—"})
          </button>
        ))}

        <button
          type="button"
          disabled={ocupado || cargando}
          style={{ ...boton, background: "#1E40AF" }}
          onClick={() => {
            setError("");
            void cargar();
          }}
        >
          ↻ Actualizar
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: "#FCA5A5" }}>
          {error}
        </p>
      )}

      {mensaje && (
        <p role="status" style={{ color: "#4ADE80" }}>
          {mensaje}
        </p>
      )}

      {valido && pendientes.length > 0 && (
        <div style={{ ...tarjeta, borderColor: "#F5B942", display: "grid", gap: 10 }}>
          <strong style={{ color: "#FBBF24" }}>Eliminaciones pendientes ({pendientes.length})</strong>
          <small>Reintenta las solicitudes interrumpidas, aunque la imagen ya no aparezca en la galería.</small>
          {pendientes.map(p => (
            <div key={p.request_id} style={{ display: "grid", gap: 8, borderTop: "1px solid #374151", paddingTop: 8 }}>
              <small>Solicitud del {new Date(p.created_at).toLocaleString("es-CO")}</small>
              <button type="button" style={{ ...boton, background: "#B91C1C" }}
                disabled={!disponible || !eliminacionHabilitada || p.image_path === rutaEnEdicion}
                onClick={() => void eliminar(p.image_path, true)}>
                Reintentar eliminación
              </button>
            </div>
          ))}
        </div>
      )}

      {cargando && <p>Cargando imágenes…</p>}

      {valido && visibles.length === 0 && (
        <p style={{ color: "#9CA3AF" }}>
          No hay imágenes en esta categoría.
        </p>
      )}

      <div className="fp-galeria">
        {visibles.map(x => {
          const enUsoImagen = protegido(x);
          const formato =
            x.ruta_imagen.split(".").pop()?.toUpperCase() ?? "";

          return (
            <article
              key={x.ruta_imagen}
              style={{
                ...tarjeta,
                display: "grid",
                gap: 8,
                alignContent: "start",
              }}
            >
              <div style={{
                background: "#111827",
                borderRadius: 8,
                height: 120,
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
              }}>
                {x.url ? (
                  <img
                    src={x.url}
                    alt="Imagen de recompensa"
                    style={{
                      width: "100%",
                      height: 120,
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <small>Vista no disponible</small>
                )}
              </div>

              <small style={{ color: "#9CA3AF" }}>
                {(x.bytes / 1024).toFixed(1)} KB · {formato}
              </small>

              <strong style={{
                color: enUsoImagen ? "#FBBF24" : "#4ADE80",
                fontSize: 12,
              }}>
                {reservada(x.ruta_imagen) ? "Eliminación pendiente" : enUsoImagen ? "🔒 En uso" : "● Disponible"}
              </strong>

              <button
                type="button"
                disabled={!disponible || !x.url}
                style={{
                  ...boton,
                  background: "#2563EB",
                  padding: 9,
                }}
                onClick={() => setVistaPrevia(x.ruta_imagen)}
              >
                Ver imagen
              </button>

              {onSeleccionar && (
                <button
                  type="button"
                  disabled={!disponible || reservada(x.ruta_imagen)}
                  style={{
                    ...boton,
                    background: "#0D9488",
                    padding: 9,
                  }}
                  onClick={() => {
                    if (disponible && !reservada(x.ruta_imagen)) {
                      onSeleccionar(x.ruta_imagen);
                    }
                  }}
                >
                  Reutilizar
                </button>
              )}

              <button
                type="button"
                disabled={
                  !disponible ||
                  !eliminacionHabilitada ||
                  enUsoImagen
                }
                style={{
                  ...boton,
                  background: enUsoImagen
                    ? "#4B5563"
                    : "#B91C1C",
                  padding: 9,
                }}
                onClick={() => setConfirmar(x.ruta_imagen)}
              >
                {enUsoImagen ? "🔒 Protegida" : "Eliminar"}
              </button>

              {confirmar === x.ruta_imagen &&
                eliminacionHabilitada &&
                !enUsoImagen && (
                  <div
                    role="group"
                    aria-label="Confirmar eliminación"
                    style={{
                      display: "grid",
                      gap: 8,
                      border: "1px solid #EF4444",
                      padding: 10,
                      borderRadius: 8,
                    }}
                  >
                    <strong style={{ fontSize: 13 }}>
                      ¿Eliminar esta imagen?
                    </strong>

                    <small>
                      La eliminación será permanente.
                    </small>

                    <button
                      type="button"
                      style={boton}
                      onClick={() => setConfirmar(null)}
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      style={{
                        ...boton,
                        background: "#B91C1C",
                      }}
                      disabled={
                        !disponible ||
                        protegido(x) ||
                        !eliminacionHabilitada
                      }
                      onClick={() => void eliminar(x.ruta_imagen)}
                    >
                      Confirmar
                    </button>
                  </div>
                )}
            </article>
          );
        })}
      </div>

      {imagenPrevia && (
        <div style={{
          ...tarjeta,
          display: "grid",
          gap: 12,
        }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}>
            <strong>Vista previa</strong>

            <button
              type="button"
              style={boton}
              onClick={() => setVistaPrevia(null)}
            >
              ✕ Cerrar
            </button>
          </div>

          {imagenPrevia.url && (
            <img
              src={imagenPrevia.url}
              alt="Vista ampliada de la recompensa"
              style={{
                width: "100%",
                maxHeight: 380,
                objectFit: "contain",
                background: "#111827",
                borderRadius: 8,
              }}
            />
          )}

          <small style={{ color: "#9CA3AF" }}>
            {(imagenPrevia.bytes / 1024).toFixed(1)} KB
            {" · "}
            {imagenPrevia.programas_vinculados +
              imagenPrevia.recompensas_vinculadas}
            {" referencias"}
          </small>
        </div>
      )}

      {!eliminacionHabilitada && (
        <small style={{
          color: "#FBBF24",
          fontSize: 12,
        }}>
          🔒 Eliminación temporalmente deshabilitada.
        </small>
      )}

      <div style={{
        textAlign: "center",
        borderTop: "1px solid #374151",
        paddingTop: 12,
        color: "#9CA3AF",
        fontSize: 12,
      }}>
        🛡 Almacenamiento seguro · FidelizaPRO
      </div>
    </section>
  );
}