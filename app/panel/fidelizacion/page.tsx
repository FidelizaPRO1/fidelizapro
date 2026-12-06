import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormularioConfiguracion from "./FormularioConfiguracion";
import FormularioReglas from "./FormularioReglas";

export default async function FidelizacionPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: membresias, error: membershipError } =
    await supabase
      .from("business_members")
      .select("business_id, role, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .in("role", ["owner", "admin"]);

  const negociosIds = Array.from(
    new Set(
      (membresias || []).map(
        (membresia) => membresia.business_id
      )
    )
  );

  const resultadoNegocios =
    !membershipError && negociosIds.length > 0
      ? await supabase
          .from("businesses")
          .select(
            "id, name, active, currency_code, loyalty_accumulation_mode, general_points_rule_id, general_points_per_operation, loyalty_engine_enabled, time_zone"
          )
          .in("id", negociosIds)
          .eq("active", true)
          .order("name")
      : { data: [], error: null };

  const negocios = resultadoNegocios.data || [];

  const errorConsulta =
    Boolean(membershipError) ||
    Boolean(resultadoNegocios.error);

  const resultadoReglas =
    !errorConsulta && negocios.length > 0
      ? await supabase
          .from("loyalty_rules")
          .select(
            "id, business_id, name, rule_type, is_active, minimum_amount, maximum_amount, currency_code, service_name, required_months, grace_months"
          )
          .in(
            "business_id",
            negocios.map((negocio) => negocio.id)
          )
          .order("name")
      : { data: [], error: null };

  const reglas = resultadoReglas.data || [];

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#111827",
        color: "#F9FAFB",
        padding: "32px 20px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "1100px",
          margin: "0 auto",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "32px",
          }}
        >
          <h1 style={{ fontSize: "30px" }}>
            <span style={{ color: "#2563EB" }}>
              Fideliza
            </span>
            <span style={{ color: "#14B8A6" }}>
              PRO
            </span>
          </h1>

          <Link
            href="/panel"
            style={{ color: "#14B8A6" }}
          >
            Volver al panel
          </Link>
        </header>

        <h2 style={{ fontSize: "28px" }}>
          Configuración de fidelización
        </h2>

        <p
          style={{
            color: "#9CA3AF",
            lineHeight: "1.6",
            marginBottom: "28px",
          }}
        >
          Administra las reglas, modalidades,
          programas y recompensas de tu negocio.
        </p>

        {errorConsulta ? (
          <p role="alert" style={{ color: "#FCA5A5" }}>
            No se pudo verificar el acceso a los
            negocios. Actualiza la página.
          </p>
        ) : negocios.length === 0 ? (
          <p style={{ color: "#F5B942" }}>
            No tienes negocios activos con permisos
            de administración.
          </p>
        ) : resultadoReglas.error ? (
          <p role="alert" style={{ color: "#FCA5A5" }}>
            No se pudieron consultar las reglas de
            fidelización. Actualiza la página antes
            de continuar.
          </p>
        ) : (
          <section
            style={{
              display: "grid",
              gap: "24px",
            }}
          >
            {negocios.map((negocio) => {
              const reglasNegocio = reglas.filter(
                (regla) =>
                  regla.business_id === negocio.id
              );

              const configuracionValida =
                typeof negocio.currency_code === "string" &&
                negocio.currency_code.trim().length > 0 &&
                [
                  "general_only",
                  "single",
                  "multiple_programs",
                  "general_and_programs",
                ].includes(
                  negocio.loyalty_accumulation_mode
                ) &&
                Number.isInteger(
                  negocio.general_points_per_operation
                ) &&
                negocio.general_points_per_operation > 0;

              return (
                <article
                  key={`${user.id}-${negocio.id}`}
                  style={{
                    background: "#1F2937",
                    border: "1px solid #374151",
                    borderRadius: "16px",
                    padding: "24px",
                    minWidth: 0,
                  }}
                >
                  <h3 style={{ fontSize: "22px" }}>
                    {negocio.name}
                  </h3>

                  <p style={{ color: "#14B8A6" }}>
                    Negocio activo
                  </p>

                  <p style={{ color: "#9CA3AF" }}>
                    Configuración reservada a
                    propietarios y administradores.
                  </p>

                  <div
                    style={{
                      background: "#111827",
                      border: "1px solid #374151",
                      borderRadius: "12px",
                      padding: "16px",
                      marginTop: "20px",
                      marginBottom: "24px",
                    }}
                  >
                    <p>
                      Moneda:{" "}
                      <strong>
                        {negocio.currency_code ||
                          "Sin configurar"}
                      </strong>
                    </p>

                    <p>
                      Zona horaria:{" "}
                      <strong>
                        {negocio.time_zone ||
                          "Sin configurar"}
                      </strong>
                    </p>

                    <p
                      style={{
                        color: negocio.loyalty_engine_enabled
                          ? "#6EE7B7"
                          : "#F5B942",
                      }}
                    >
                      Motor integral:{" "}
                      {negocio.loyalty_engine_enabled
                        ? "Activo"
                        : "Deshabilitado"}
                    </p>
                  </div>

                  {configuracionValida ? (
                    <>
                      <FormularioReglas
                        negocioId={negocio.id}
                        usuarioId={user.id}
                        moneda={negocio.currency_code}
                        reglas={reglasNegocio}
                      />

                      <FormularioConfiguracion
                        negocioId={negocio.id}
                        usuarioId={user.id}
                        modalidadActual={
                          negocio.loyalty_accumulation_mode
                        }
                        reglaGeneralActual={
                          negocio.general_points_rule_id
                        }
                        puntosGeneralesActuales={
                          negocio.general_points_per_operation
                        }
                        reglas={reglasNegocio}
                      />
                    </>
                  ) : (
                    <p
                      role="alert"
                      style={{ color: "#FCA5A5" }}
                    >
                      La configuración del negocio
                      está incompleta o no es válida.
                      No se habilitarán los formularios
                      hasta corregirla.
                    </p>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
