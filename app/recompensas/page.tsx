import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormularioRecompensa from "./FormularioRecompensa";
import GestionRecompensa from "./GestionRecompensa";
import FormularioReversionCanje from "./FormularioReversionCanje";

export default async function RecompensasPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

   const { data: negocios, error: errorNegocios } = await supabase
    .from("business_members")
    .select("business_id, role")
    .eq("user_id", user.id)
    .limit(1);

  if (errorNegocios || !negocios || negocios.length === 0) {
    redirect("/panel");
  }

  const businessId = negocios[0].business_id;

  const puedeRevertirCanjes =
    negocios[0].role === "owner" ||
    negocios[0].role === "admin";

   const { data: recompensas, error: errorRecompensas } = await supabase
    .from("rewards")
    .select("id, name, points_required, is_active")
    .eq("business_id", businessId)
    .is("deleted_at", null)
    .order("points_required", { ascending: true });

  const totalRecompensas = recompensas?.length ?? 0;
  const activadas =
    recompensas?.filter((r) => r.is_active).length ?? 0;
  const desactivadas = totalRecompensas - activadas;
  
  const disponibles = Math.max(0, 10 - totalRecompensas);

  
  const { data: historialCanjes, error: errorHistorial } =
    await supabase
      .from("reward_redemptions")
      .select(`
        id,
        customer_id,
        reward_id,
        reward_name_snapshot,
        points_spent,
        created_at,
        request_id,
        customers!reward_redemptions_customer_id_fkey(full_name),
        rewards!reward_redemptions_reward_id_fkey(name)
      `)
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(20);

  const solicitudesCanjes = Array.from(
    new Set(
      (historialCanjes ?? [])
        .map((canje) => canje.request_id)
        .filter(
          (id): id is string =>
            typeof id === "string" && id.length > 0
        )
    )
  );

  const {
    data: movimientosOriginales,
    error: errorMovimientosOriginales,
  } = solicitudesCanjes.length > 0
    ? await supabase
        .from("points_logs")
        .select(
          "id, request_id, business_id, customer_id, points_change"
        )
        .eq("business_id", businessId)
        .in("request_id", solicitudesCanjes)
        .is("reversal_of", null)
    : { data: [], error: null };

  const idsMovimientosOriginales = (
    movimientosOriginales ?? []
  ).map((movimiento) => movimiento.id);

  const {
    data: movimientosReversion,
    error: errorMovimientosReversion,
  } = idsMovimientosOriginales.length > 0
    ? await supabase
        .from("points_logs")
        .select(
          "id, reversal_of, customer_id, points_change, reason, created_at, created_by"
        )
        .eq("business_id", businessId)
        .in("reversal_of", idsMovimientosOriginales)
    : { data: [], error: null };

   const errorEstadoCanjes =
    Boolean(errorMovimientosOriginales) ||
    Boolean(errorMovimientosReversion);

  const estadosCanjes = new Map(
    (historialCanjes ?? []).map((canje) => {
      const original = (
        movimientosOriginales ?? []
      ).find(
        (movimiento) =>
          movimiento.request_id === canje.request_id &&
          movimiento.business_id === businessId &&
          movimiento.customer_id === canje.customer_id &&
          Number(canje.points_spent) > 0 &&
          Number(movimiento.points_change) ===
            -Number(canje.points_spent)
      );

      const reversion = original
        ? (movimientosReversion ?? []).find(
            (movimiento) =>
              movimiento.reversal_of === original.id
          )
        : undefined;

      const reversionVerificada =
        reversion &&
        reversion.customer_id === canje.customer_id &&
        Number(reversion.points_change) ===
          Number(canje.points_spent)
          ? reversion
          : null;

      return [
        canje.id,
        {
          verificable:
            !errorEstadoCanjes &&
            Boolean(original) &&
            (!reversion || Boolean(reversionVerificada)),

          revertido: Boolean(reversionVerificada),

          puedeRevertir:
            puedeRevertirCanjes &&
            !errorEstadoCanjes &&
            Boolean(original) &&
            !reversion,

          reversion: reversionVerificada,
        },
      ] as const;
    })
  );

   const responsablesCanjes = new Map<string, string>();

  await Promise.all(
    (historialCanjes ?? []).map(async (canje) => {
      const estado = estadosCanjes.get(canje.id);

      if (
        errorEstadoCanjes ||
        !estado?.revertido ||
        !estado.reversion?.created_by
      ) {
        return;
      }

      const { data, error } = await supabase.rpc(
        "obtener_responsables_historial_puntos",
        {
          p_customer_id: canje.customer_id,
          p_movement_ids: [estado.reversion.id],
        }
      );

      if (error || !data) return;

      const responsable = (
        data as {
          actor_id: string;
          full_name: string | null;
        }[]
      ).find(
        (persona) =>
          persona.actor_id === estado.reversion?.created_by
      );

      if (responsable?.full_name) {
        responsablesCanjes.set(
          canje.id,
          responsable.full_name
        );
      }
    })
  );

  return (

    <main
      style={{
        minHeight: "100vh",
        background: "#111827",
        color: "#F9FAFB",
        padding: 16,
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <a
          href="/"
          style={{
            color: "#14B8A6",
            textDecoration: "none",
          }}
        >
          ← Volver al inicio
        </a>

        <div style={{ marginTop: 24, marginBottom: 24 }}>
          <p
            style={{
              color: "#14B8A6",
              fontSize: 13,
              fontWeight: "bold",
            }}
          >
            FIDELIZAPRO | PANEL DE GESTIÓN
          </p>

          <h1 style={{ fontSize: 28 }}>
            Gestión de Recompensas
          </h1>

          <p style={{ color: "#9CA3AF", lineHeight: 1.6 }}>
            Crea y administra recompensas para premiar
            la fidelidad de tus clientes.
          </p>
        </div>

        <section
          style={{
            background: "#1F2937",
            padding: 20,
            borderRadius: 16,
            border: "1px solid #374151",
          }}
        >
                   <h2 style={{ fontSize: 22, marginTop: 0 }}>
            Crear nueva recompensa
          </h2>

          <p style={{ color: "#9CA3AF", lineHeight: 1.6 }}>
            Configura los premios que podrán obtener
            tus clientes al acumular puntos.
          </p>

          <div
            style={{
              background: "#111827",
              padding: 16,
              borderRadius: 12,
              marginTop: 16,
            }}
          >
            <FormularioRecompensa />
          </div>

          <div
            style={{
              borderTop: "1px solid #374151",
              marginTop: 30,
              marginBottom: 24,
            }}
          />
    
          {!errorRecompensas && (
            <div
              style={{
                background: "#111827",
                border: "1px solid #374151",
                borderRadius: 12,
                padding: 18,
                marginBottom: 26,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <strong>Recompensas creadas</strong>
                <strong
                  style={{
                    color: disponibles === 0 ? "#F5B942" : "#14B8A6",
                    fontSize: 26,
                  }}
                >
                  {totalRecompensas}/10
                </strong>
              </div>

              <div
                style={{
                  display: "flex",
                  height: 10,
                  background: "#374151",
                  borderRadius: 20,
                  overflow: "hidden",
                  marginTop: 16,
                }}
              >
                <div
                  style={{
                    width: `${(activadas / 10) * 100}%`,
                    background: "#14B8A6",
                  }}
                />
                <div
                  style={{
                    width: `${(desactivadas / 10) * 100}%`,
                    background: "#6B7280",
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                  marginTop: 16,
                  fontSize: 14,
                }}
              >
                <span>
                  <span style={{ color: "#14B8A6" }}>●</span>
                  {" "}{activadas} activadas
                </span>
                <span>
                  <span style={{ color: "#9CA3AF" }}>●</span>
                  {" "}{desactivadas} desactivadas
                </span>
              </div>

              <div
                style={{
                  borderTop: "1px solid #374151",
                  marginTop: 18,
                  paddingTop: 16,
                  color: disponibles === 0 ? "#F5B942" : "#14B8A6",
                  fontSize: 14,
                }}
              >
                {disponibles === 0
                  ? "Has alcanzado el límite de 10 recompensas. Elimina una para crear otra."
                  : `Puedes crear ${disponibles} ${
                      disponibles === 1
                        ? "recompensa más."
                        : "recompensas más."
                    }`}
              </div>
            </div>
          )}
          <h2 style={{ fontSize: 22, marginTop: 0 }}>
            Mis recompensas
          </h2>

          {errorRecompensas ? (
            <p>No fue posible cargar las recompensas.</p>
          ) : recompensas && recompensas.length > 0 ? (
            <div style={{ display: "grid", gap: 12 }}>
              {recompensas.map((recompensa) => (
                <div
                  key={recompensa.id}
                  style={{
                    background: "#111827",
                    padding: 16,
                    borderRadius: 10,
                    border: "1px solid #374151",
                    overflowWrap: "anywhere",
                  }}
                >
                  <h3 style={{ marginTop: 0 }}>
                    {recompensa.name}
                  </h3>

                  <p>
                    <strong>Puntos necesarios: </strong>
                    <span style={{ color: "#F5B942" }}>
                      {recompensa.points_required}
                    </span>
                  </p>

                                   <GestionRecompensa
                    id={recompensa.id}
                    nombre={recompensa.name}
                    puntos={recompensa.points_required}
                    activa={recompensa.is_active}
                  />
                </div>
              ))}
              
            </div>
          ) : (
            <p style={{ color: "#9CA3AF" }}>
              Todavía no tienes recompensas registradas.
            </p>
          )}

          <div
            style={{
              borderTop: "1px solid #374151",
              marginTop: 32,
              paddingTop: 24,
            }}
          >
            <h2 style={{ fontSize: 22, marginTop: 0 }}>
              Historial de Canjes
            </h2>

            
            <p style={{ color: "#9CA3AF", lineHeight: 1.6 }}>
              Consulta las recompensas entregadas a tus clientes
              y los puntos utilizados en cada canje.
            </p>

            {errorHistorial ? (
              <p style={{ color: "#F87171" }}>
                No fue posible cargar el historial de canjes.
              </p>
            ) : historialCanjes && historialCanjes.length > 0 ? (
              <div style={{ display: "grid", gap: 12, marginTop: 20 }}>
               
{historialCanjes.map((canje) => (
  <div
    key={canje.id}
    style={{
      background: "#111827",
      border: "1px solid #374151",
      borderRadius: 12,
      padding: 16,
    }}
  >
   
    <p style={{ marginTop: 0 }}>
      <strong>Cliente: </strong>
      {Array.isArray(canje.customers)
        ? canje.customers[0]?.full_name || "Sin nombre"
        : (canje.customers as { full_name?: string } | null)?.full_name || "Sin nombre"}
    </p>

       <p>
      <strong>Recompensa: </strong>
      {canje.reward_name_snapshot ||
        (Array.isArray(canje.rewards)
          ? canje.rewards[0]?.name || "No disponible"
          : (canje.rewards as { name?: string } | null)?.name || "No disponible")}

      {!canje.reward_name_snapshot && (
        <span
          style={{
            display: "block",
            color: "#9CA3AF",
            fontSize: 12,
            marginTop: 4,
          }}
        >
          Registro anterior: nombre original no confirmado.
        </span>
      )}
    </p>

    <p>
      <strong>Puntos utilizados: </strong>
      <span style={{ color: "#F5B942" }}>
        {canje.points_spent}
      </span>
    </p>

       <p
      style={{
        color: "#9CA3AF",
        fontSize: 14,
        marginBottom: 0,
      }}
    >
      Fecha:{" "}
      {new Date(canje.created_at).toLocaleString(
        "es-CO",
        { timeZone: "America/Bogota" }
      )}
    </p>

    {errorEstadoCanjes ? (
      <p
        style={{
          color: "#F87171",
          fontSize: 14,
        }}
      >
        No fue posible verificar el estado del canje.
        Actualiza la página antes de continuar.
      </p>
    ) : estadosCanjes.get(canje.id)?.revertido ? (
      <div
        style={{
          borderTop: "1px solid #374151",
          marginTop: 16,
          paddingTop: 16,
        }}
      >
        <strong style={{ color: "#14B8A6" }}>
          ✓ Canje revertido
        </strong>

        <p>
          <strong>Puntos devueltos: </strong>
          <span style={{ color: "#14B8A6" }}>
            {canje.points_spent}
          </span>
        </p>

               <p>
          <strong>Motivo: </strong>
          {estadosCanjes.get(canje.id)?.reversion?.reason}
        </p>

        <p>
          <strong>Responsable: </strong>
          {responsablesCanjes.get(canje.id) ??
            "Responsable no disponible"}
        </p>
        <p
          style={{
            color: "#9CA3AF",
            fontSize: 14,
          }}
        >
          Fecha de devolución:{" "}
          {new Date(
            estadosCanjes.get(canje.id)?.reversion?.created_at ?? ""
          ).toLocaleString("es-CO", {
            timeZone: "America/Bogota",
          })}
        </p>

        <p
          style={{
            color: "#9CA3AF",
            fontSize: 13,
            marginBottom: 0,
          }}
        >
          El canje original permanece en el historial.
        </p>
      </div>
    ) : !estadosCanjes.get(canje.id)?.verificable ? (
      <div
        style={{
          borderTop: "1px solid #374151",
          marginTop: 16,
          paddingTop: 16,
        }}
      >
        <strong style={{ color: "#F5B942" }}>
          Canje sin vinculación verificable
        </strong>

        <p
          style={{
            color: "#9CA3AF",
            fontSize: 14,
            marginBottom: 0,
          }}
        >
          Reversión automática no disponible.
        </p>
      </div>
    ) : (
      <div
        style={{
          marginTop: 16,
        }}
      >
        <strong style={{ color: "#14B8A6" }}>
          ✓ Canje realizado
        </strong>

        {estadosCanjes.get(canje.id)?.puedeRevertir && (
          <FormularioReversionCanje
            canjeId={canje.id}
            puntos={Number(canje.points_spent)}
            usuarioId={user.id}
          />
        )}
      </div>
    )}
  </div>
))}
              </div>
            ) : (

              <p style={{ color: "#9CA3AF", marginTop: 20 }}>
                Todavía no hay canjes registrados.
              </p>
            )}
          </div>

        </section>

      </div>
    </main>
  );
}
