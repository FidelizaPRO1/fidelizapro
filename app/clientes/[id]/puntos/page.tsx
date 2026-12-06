
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormularioPuntos from "./FormularioPuntos";
import FormularioCanje from "./FormularioCanje";
import FormularioReversion from "./FormularioReversion";
import FormularioOperacionIntegral from "./FormularioOperacionIntegral";
import FormularioCanjeIntegral from "./FormularioCanjeIntegral";
import FormularioReversionIntegral from "./FormularioReversionIntegral";
import styles from "./Puntos.module.css";
export default async function PuntosPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const supabase = await createClient();

  const { id } = await params;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const {
    data: cliente,
    error: errorCliente,
  } = await supabase
    .from("customers")
    .select(
      "id, business_id, full_name, points_balance"
    )
    .eq("id", id)
    .single();

  if (errorCliente || !cliente) {
    redirect("/clientes");
  }

  const {
    data: membresia,
    error: errorMembresia,
  } = await supabase
    .from("business_members")
    .select("business_id, role")
    .eq("user_id", user.id)
    .eq("business_id", cliente.business_id)
    .eq("is_active", true)
    .limit(1);

  if (
    errorMembresia ||
    !membresia ||
    membresia.length === 0
  ) {
    redirect("/clientes");
  }

  const {
    data: configuracion,
    error: errorConfiguracion,
  } = await supabase.rpc(
    "consultar_configuracion_operacion_fidelizacion",
    {
      p_business_id: cliente.business_id,
      p_customer_id: cliente.id,
      p_expected_user_id: user.id,
    }
  );

  if (
    errorConfiguracion ||
    !configuracion ||
    configuracion.business_id !==
      cliente.business_id ||
    configuracion.customer_id !== cliente.id ||
    typeof configuracion.loyalty_engine_enabled !==
      "boolean" ||
    !Array.isArray(configuracion.programs)
  ) {
    throw new Error(
      "No fue posible cargar la configuración de fidelización."
    );
  }

  const motorIntegralActivo =
    configuracion.loyalty_engine_enabled === true;

  const {
    data: recompensas,
    error: errorRecompensas,
  } = await supabase
    .from("rewards")
    .select("id, name, points_required")
    .eq("business_id", cliente.business_id)
    .eq("is_active", true)
    .order("points_required", {
      ascending: true,
    });

  if (errorRecompensas) {
    throw new Error(
      "No fue posible cargar las recompensas."
    );
  }

  const {
    data: historial,
    error: errorHistorial,
  } = await supabase
    .from("points_logs")
    .select(
      "id, points_change, reason, created_at, reversal_of, created_by, balance_after"
    )
    .eq("business_id", cliente.business_id)
    .eq("customer_id", cliente.id)
    .order("created_at", {
      ascending: false,
    })
    .order("id", {
      ascending: false,
    })
    .limit(50);

  if (errorHistorial) {
    throw new Error(
      "No fue posible cargar el historial de puntos."
    );
  }

  const responsables = new Map<string, string>();

  if (historial && historial.length > 0) {
    const {
      data: nombresResponsables,
      error: errorResponsables,
    } = await supabase.rpc(
      "obtener_responsables_historial_puntos",
      {
        p_customer_id: cliente.id,

        p_movement_ids: historial.map(
          (movimiento) => movimiento.id
        ),
      }
    );

    if (errorResponsables) {
      throw new Error(
        "No fue posible cargar los responsables del historial."
      );
    }

    for (
      const responsable of nombresResponsables ?? []
    ) {
      if (
        responsable.actor_id &&
        responsable.full_name
      ) {
        responsables.set(
          responsable.actor_id,
          responsable.full_name
        );
      }
    }
  }

  const puedeRevertir =
    membresia[0].role === "owner" ||
    membresia[0].role === "admin";

  const movimientosRevertidos =
    new Set<string>();

  if (historial && historial.length > 0) {
    const {
      data: reversiones,
      error: errorReversiones,
    } = await supabase
      .from("points_logs")
      .select("reversal_of")
      .eq("business_id", cliente.business_id)
      .eq("customer_id", cliente.id)
      .in(
        "reversal_of",
        historial.map(
          (movimiento) => movimiento.id
        )
      );

    if (errorReversiones) {
      throw new Error(
        "No fue posible verificar las reversiones."
      );
    }

    for (const movimiento of reversiones ?? []) {
      if (movimiento.reversal_of) {
        movimientosRevertidos.add(
          movimiento.reversal_of
        );
      }
    }
  }

  return (
    <main className={styles.contenedor}>
      <div className={styles.panel}>
        <a
          href="/clientes"
          style={{
            display: "inline-block",
            color: "#14B8A6",
            textDecoration: "none",
            marginBottom: 20,
          }}
        >
          ← Volver a clientes
        </a>

        <h1 className={styles.titulo}>
          Gestión de puntos
        </h1>

        <h2 className={styles.cliente}>
          {cliente.full_name}
        </h2>

        <div className={styles.saldo}>
          <strong
            className={styles.saldoNumero}
          >
            {cliente.points_balance ?? 0}
          </strong>

          <span className={styles.saldoTexto}>
            Puntos disponibles
          </span>
        </div>

        <div className={styles.acciones}>
          {!motorIntegralActivo && (
            <section className={styles.seccion}>
              <h2
                className={styles.seccionTitulo}
              >
                Sumar puntos
              </h2>

              <FormularioPuntos
                clienteId={cliente.id}
              />
            </section>
          )}

          <FormularioOperacionIntegral
            configuracion={configuracion}
            usuarioId={user.id}
          />

          <section className={styles.seccion}>
            <h2
              className={styles.seccionTitulo}
            >
              Canjear recompensa
            </h2>

            <FormularioCanje
              clienteId={cliente.id}
              puntosDisponibles={
                cliente.points_balance ?? 0
              }
             
              recompensas={recompensas ?? []}
            />
          </section>

          <FormularioCanjeIntegral
            negocioId={cliente.business_id}
            clienteId={cliente.id}
            usuarioId={user.id}
            motorActivo={motorIntegralActivo}
          />
        </div>

        <section className={styles.historial}>

          <h2
            style={{
              fontSize: 22,
              marginBottom: 8,
            }}
          >
            Historial de puntos
          </h2>

          <p
            style={{
              color: "#9CA3AF",
              marginBottom: 20,
            }}
          >
            Últimos movimientos registrados del cliente.
          </p>

          {!historial || historial.length === 0 ? (
            <p style={{ color: "#9CA3AF" }}>
              Este cliente todavía no tiene movimientos.
            </p>
          ) : (
            <div
              style={{
                display: "grid",
                gap: 12,
              }}
            >
              {historial.map((movimiento) => (
                <div
                  key={movimiento.id}
                  className={styles.movimiento}
                >
                  <div>
                    <p
                      style={{
                        margin: "0 0 8px",
                        fontWeight: 600,
                      }}
                    >
                      {movimiento.reason}
                    </p>

                    <span
                      style={{
                        color: "#9CA3AF",
                        fontSize: 13,
                      }}
                    >
                      {new Date(
                        movimiento.created_at
                      ).toLocaleString(
                        "es-CO",
                        {
                          timeZone: "America/Bogota",
                        }
                      )}
                    </span>

                    <p
                      style={{
                        margin: "8px 0 0",
                        color: "#9CA3AF",
                        fontSize: 13,
                      }}
                    >
                      Saldo resultante:{" "}

                      <strong
                        style={{
                          color: "#14B8A6",
                        }}
                      >
                        {movimiento.balance_after != null
                          ? `${movimiento.balance_after} puntos`
                          : "No registrado"}
                      </strong>
                    </p>

                    <p
                      style={{
                        margin: "6px 0 0",
                        color: "#9CA3AF",
                        fontSize: 13,
                      }}
                    >
                      Responsable:{" "}

                      <strong
                        style={{
                          color: "#E5E7EB",
                        }}
                      >
                        {!movimiento.created_by
                          ? "No registrado"
                          : responsables.get(
                              movimiento.created_by
                            ) ||
                            "Nombre no disponible"}
                      </strong>
                    </p>
                  </div>

                  <strong
                    style={{
                      fontSize: 20,
                      color:
                        movimiento.points_change > 0
                          ? "#14B8A6"
                          : "#F5B942",
                    }}
                  >
                    {movimiento.points_change > 0
                      ? "+"
                      : ""}

                    {movimiento.points_change}
                  </strong>

                  {movimiento.reversal_of ? (
                    <span
                      style={{
                        color: "#9CA3AF",
                        fontSize: 12,
                      }}
                    >
                      Movimiento de reversión
                    </span>
                  ) : movimientosRevertidos.has(
                      movimiento.id
                    ) ? (
                    <span
                      style={{
                        color: "#9CA3AF",
                        fontSize: 12,
                      }}
                    >
                      Movimiento revertido
                    </span>
                  ) : puedeRevertir &&
                    movimiento.points_change > 0 &&
                    !motorIntegralActivo ? (
                    <FormularioReversion
                      movimientoId={movimiento.id}
                      puntos={movimiento.points_change}
                      usuarioId={user.id}
                    />
                  ) : null}
                </div>
              ))}
            </div>
          )}
        
        </section>

        <FormularioReversionIntegral
          negocioId={cliente.business_id}
          clienteId={cliente.id}
          usuarioId={user.id}
          motorActivo={motorIntegralActivo}
          puedeRevertir={puedeRevertir}
        />
      </div>
    </main>
  );
}

