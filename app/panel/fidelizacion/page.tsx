import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormularioConfiguracion from "./FormularioConfiguracion";
import FormularioReglas from "./FormularioReglas";
import FormularioRegional from "./FormularioRegional";
import FormularioProgramas from "./FormularioProgramas";

type Programa = {
  id: string;
  business_id: string;
  rule_id: string;
  name: string;
  description: string | null;
  target_quantity: number;
  reward_name: string;
  is_active: boolean;
  created_at: string;
  published_at: string | null;
  version_number: number;
  previous_program_id: string | null;
  closing_at: string | null;
  closed_at: string | null;
  expires_at: string | null;
  reward_claim_days: number;
  closing_transition_days: number;
  closing_deadline_at: string | null;
};

function estadoPrograma(
  programa: Programa,
  ahora: number
) {
  if (programa.closed_at) {
    return {
      nombre: "Finalizado",
      color: "#9CA3AF",
      fondo: "#374151",
    };
  }

  if (
    programa.published_at &&
    (
      (
        programa.expires_at &&
        Date.parse(programa.expires_at) <= ahora
      ) ||
      (
        programa.closing_deadline_at &&
        Date.parse(programa.closing_deadline_at) <= ahora
      )
    )
  ) {
    return {
      nombre: "Pendiente de cierre automático",
      color: "#FCA5A5",
      fondo: "#451A1A",
    };
  }

  if (programa.closing_at) {
    return {
      nombre: "En transición",
      color: "#F5B942",
      fondo: "#422F18",
    };
  }

  if (!programa.published_at) {
    return {
      nombre: "Borrador",
      color: "#93C5FD",
      fondo: "#172554",
    };
  }

  if (
    Date.parse(programa.published_at) > ahora
  ) {
    return {
      nombre: "Programado",
      color: "#93C5FD",
      fondo: "#172554",
    };
  }

  if (programa.is_active) {
    return {
      nombre: "Activo",
      color: "#6EE7B7",
      fondo: "#123333",
    };
  }

  return {
    nombre: "Inactivo",
    color: "#9CA3AF",
    fondo: "#374151",
  };
}

function formatearFecha(
  fecha: string | null,
  zonaHoraria: string | null
) {
  if (!fecha) return "Sin fecha";

  const valor = new Date(fecha);

  if (!Number.isFinite(valor.getTime())) {
    return "Fecha no disponible";
  }

  try {
    return new Intl.DateTimeFormat("es", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: zonaHoraria || "UTC",
    }).format(valor);
  } catch {
    return `${valor.toISOString()} (UTC)`;
  }
}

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
            "id, name, active, country_code, currency_code, loyalty_accumulation_mode, general_points_rule_id, general_points_per_operation, loyalty_engine_enabled, time_zone"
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
          .is("deleted_at", null)
          .in(
            "business_id",
            negocios.map((negocio) => negocio.id)
          )
          .order("name")
      : { data: [], error: null };

  const reglas = resultadoReglas.data || [];

  const resultadoProgramas =
    !errorConsulta && negocios.length > 0
      ? await supabase
                   .from("loyalty_programs")
          .select(
            "id, business_id, rule_id, name, description, target_quantity, reward_name, is_active, created_at, published_at, version_number, previous_program_id, closing_at, closed_at, expires_at, reward_claim_days, closing_transition_days, closing_deadline_at",
            { count: "exact" }
          )
          .is("deleted_at", null)
          .in(
            "business_id",
            negocios.map((negocio) => negocio.id)
          )
          .order("created_at", {
            ascending: false,
          })
          .order("id", {
            ascending: true,
          })
      : {
          data: [],
          error: null,
          count: 0,
        };

  const programas: Programa[] =
    resultadoProgramas.data || [];

  const listadoIncompleto =
    resultadoProgramas.count !== null &&
    resultadoProgramas.count > programas.length;

  const ahora = Date.now();

  const [
    resultadoPaises,
    resultadoMonedas,
    resultadoZonasHorarias,
  ] = await Promise.all([
    supabase
      .from("regional_countries")
      .select("code, name, default_currency_code")
      .eq("is_active", true)
      .order("name"),

    supabase
      .from("regional_currencies")
      .select("code, name, decimal_places")
      .eq("is_active", true)
      .order("code"),

    supabase
      .from("regional_country_time_zones")
      .select("country_code, time_zone, is_default")
      .order("country_code")
      .order("time_zone"),
  ]);

  const paises = resultadoPaises.data || [];
  const monedas = resultadoMonedas.data || [];
  const zonasHorarias =
    resultadoZonasHorarias.data || [];

  const errorCatalogos =
    Boolean(resultadoPaises.error) ||
    Boolean(resultadoMonedas.error) ||
    Boolean(resultadoZonasHorarias.error) ||
    paises.length === 0 ||
    monedas.length === 0 ||
    zonasHorarias.length === 0;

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
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "16px",
            marginBottom: "28px",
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
            className="inline-flex items-center gap-2 rounded-md text-sm font-medium transition hover:text-teal-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-400"
            style={{
              color: "#14B8A6",
              padding: "8px 0",
              textDecoration: "none",
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="M12 19l-7-7 7-7" />
            </svg>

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

              const programasNegocio =
                programas.filter(
                  (programa) =>
                    programa.business_id === negocio.id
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
                      País:{" "}
                      <strong>
                        {paises.find(
                          (pais) =>
                            pais.code === negocio.country_code
                        )?.name ||
                          negocio.country_code ||
                          "Sin configurar"}
                      </strong>
                    </p>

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

                  <div style={{ marginBottom: "24px" }}>
                    {errorCatalogos ? (
                      <p
                        role="alert"
                        style={{ color: "#FCA5A5" }}
                      >
                        No se pudo cargar la configuración
                        regional. Actualiza la página antes
                        de modificar estos datos.
                      </p>
                    ) : (
                      <FormularioRegional
                        key={`${user.id}-${negocio.id}-${negocio.country_code}-${negocio.currency_code}-${negocio.time_zone}`}
                        negocioId={negocio.id}
                        usuarioId={user.id}
                        paisActual={negocio.country_code}
                        monedaActual={negocio.currency_code}
                        zonaHorariaActual={negocio.time_zone}
                        paises={paises}
                        monedas={monedas}
                        zonasHorarias={zonasHorarias}
                      />
                    )}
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

                      <div
                        style={{
                          marginTop: "24px",
                          minWidth: 0,
                        }}
                      >
                        <FormularioProgramas
                          key={`${user.id}-${negocio.id}-programas`}
                          negocioId={negocio.id}
                          usuarioId={user.id}
                          reglas={reglasNegocio}
                          nombreNegocio={negocio.name}
                          zonaHoraria={negocio.time_zone}
                          programas={resultadoProgramas.error ? [] : programasNegocio.map((programa) => ({
                            ...programa,
                            estado: estadoPrograma(programa, ahora).nombre,
                          }))}
                        />
                      </div>

                      <section
                        aria-label="Mis programas de fidelización"
                        style={{
                          marginTop: 24,
                          background: "#0B1120",
                          border: "1px solid #334155",
                          borderRadius: 20,
                          padding: "clamp(12px, 3vw, 24px)",
                          display: "grid",
                          gap: 18,
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            background:
                              "linear-gradient(125deg, #164E63, #111827 85%)",
                            border: "1px solid #23504F",
                            borderRadius: 16,
                            padding: 20,
                          }}
                        >
                          <span
                            style={{
                              color: "#5EEAD4",
                              fontSize: 11,
                              fontWeight: 800,
                              letterSpacing: 2,
                            }}
                          >
                            FIDELIZAPRO
                          </span>

                          <h3
                            style={{
                              fontSize: 24,
                              margin: "10px 0",
                            }}
                          >
                            Mis programas
                          </h3>

                          <p
                            style={{
                              color: "#CBD5E1",
                              fontSize: 13,
                              lineHeight: 1.6,
                              margin: 0,
                            }}
                          >
                            Consulta los programas,
                            borradores, versiones y
                            campañas de fidelización
                            de tu negocio.
                          </p>
                        </div>

                        {resultadoProgramas.error ? (
                          <p
                            role="alert"
                            style={{
                              color: "#FCA5A5",
                              lineHeight: 1.6,
                            }}
                          >
                            No se pudieron consultar
                            los programas registrados.
                            Actualiza la página.
                          </p>
                        ) : (
                          <>
                            {listadoIncompleto && (
                              <p
                                role="alert"
                                style={{
                                  color: "#F5B942",
                                  fontSize: 13,
                                }}
                              >
                                El listado está incompleto.
                                No utilices estos resultados
                                como un inventario definitivo.
                              </p>
                            )}

                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns:
                                  "repeat(auto-fit, minmax(min(100%, 120px), 1fr))",
                                gap: 10,
                              }}
                            >
                              {[
                                {
                                  nombre: "Activos",
                                  cantidad:
                                    programasNegocio.filter(
                                      (programa) =>
                                        estadoPrograma(
                                          programa,
                                          ahora
                                        ).nombre === "Activo"
                                    ).length,
                                  color: "#34D399",
                                },
                                {
                                  nombre: "Borradores",
                                  cantidad:
                                    programasNegocio.filter(
                                      (programa) =>
                                        estadoPrograma(
                                          programa,
                                          ahora
                                        ).nombre === "Borrador"
                                    ).length,
                                  color: "#93C5FD",
                                },
                                {
                                  nombre: "En transición",
                                  cantidad:
                                    programasNegocio.filter(
                                      (programa) =>
                                        estadoPrograma(
                                          programa,
                                          ahora
                                        ).nombre === "En transición"
                                    ).length,
                                  color: "#F5B942",
                                },
                                {
                                  nombre: "Finalizados",
                                  cantidad:
                                    programasNegocio.filter(
                                      (programa) =>
                                        Boolean(
                                          programa.closed_at
                                        )
                                    ).length,
                                  color: "#9CA3AF",
                                },
                              ].map((resumen) => (
                                <div
                                  key={resumen.nombre}
                                  style={{
                                    background: "#1F2937",
                                    border: "1px solid #374151",
                                    borderRadius: 12,
                                    padding: 14,
                                  }}
                                >
                                  <span
                                    style={{
                                      color: "#CBD5E1",
                                      fontSize: 12,
                                    }}
                                  >
                                    {resumen.nombre}
                                  </span>

                                  <strong
                                    style={{
                                      display: "block",
                                      fontSize: 26,
                                      color: resumen.color,
                                      marginTop: 8,
                                    }}
                                  >
                                    {resumen.cantidad}
                                  </strong>
                                </div>
                              ))}
                            </div>

                            {programasNegocio.length === 0 ? (
                              <div
                                style={{
                                  background: "#111827",
                                  border: "1px dashed #475569",
                                  borderRadius: 16,
                                  padding: 28,
                                  textAlign: "center",
                                }}
                              >
                                <span
                                  aria-hidden="true"
                                  style={{ fontSize: 38 }}
                                >
                                  🎁
                                </span>

                                <h4
                                  style={{
                                    fontSize: 18,
                                    margin: "14px 0 8px",
                                  }}
                                >
                                  Aún no tienes programas
                                  registrados
                                </h4>

                                <p
                                  style={{
                                    color: "#9CA3AF",
                                    fontSize: 13,
                                    lineHeight: 1.6,
                                  }}
                                >
                                  Configura tu primer
                                  programa utilizando el
                                  formulario superior.
                                </p>
                              </div>
                            ) : (
                              <div
                                style={{
                                  display: "grid",
                                  gridTemplateColumns:
                                    "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
                                  gap: 14,
                                }}
                              >
                                {programasNegocio.map(
                                  (programa) => {
                                    const estado =
                                      estadoPrograma(
                                        programa,
                                        ahora
                                      );

                                    const regla =
                                      reglasNegocio.find(
                                        (item) =>
                                          item.id ===
                                          programa.rule_id
                                      );

                                    return (
                                      <article
                                        key={programa.id}
                                        style={{
                                          background: "#111827",
                                          border: "1px solid #374151",
                                          borderRadius: 16,
                                          padding: 18,
                                          minWidth: 0,
                                          overflowWrap: "anywhere",
                                        }}
                                      >
                                        <div
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent:
                                              "space-between",
                                            flexWrap: "wrap",
                                            gap: 8,
                                          }}
                                        >
                                          <span
                                            style={{
                                              color: estado.color,
                                              background: estado.fondo,
                                              borderRadius: 20,
                                              padding: "6px 10px",
                                              fontSize: 11,
                                              fontWeight: 700,
                                            }}
                                          >
                                            {estado.nombre}
                                          </span>

                                          <span
                                            style={{
                                              color: "#9CA3AF",
                                              fontSize: 12,
                                            }}
                                          >
                                            Versión{" "}
                                            {programa.version_number}
                                          </span>
                                        </div>

                                        <h4
                                          style={{
                                            fontSize: 19,
                                            margin: "16px 0 8px",
                                            color: "#F9FAFB",
                                          }}
                                        >
                                          {programa.name}
                                        </h4>

                                        {programa.description && (
                                          <p
                                            style={{
                                              color: "#9CA3AF",
                                              fontSize: 13,
                                              lineHeight: 1.6,
                                            }}
                                          >
                                            {programa.description}
                                          </p>
                                        )}

                                        <div
                                          style={{
                                            background: "#1F2937",
                                            borderRadius: 12,
                                            padding: 12,
                                            marginTop: 14,
                                            fontSize: 13,
                                            lineHeight: 1.7,
                                          }}
                                        >
                                          <p>
                                            Regla:{" "}
                                            <strong>
                                              {regla?.name ||
                                                "No disponible"}
                                            </strong>
                                          </p>

                                          <p>
                                            Meta:{" "}
                                            <strong
                                              style={{
                                                color: "#5EEAD4",
                                              }}
                                            >
                                              {programa.target_quantity}
                                            </strong>
                                          </p>

                                          <p>
                                            Vigencia:{" "}
                                            <strong>
                                              {programa.expires_at
                                                ? formatearFecha(
                                                    programa.expires_at,
                                                    negocio.time_zone
                                                  )
                                                : "Sin vencimiento"}
                                            </strong>
                                          </p>
                                        </div>

                                        <div
                                          style={{
                                            background: "#25231B",
                                            border: "1px solid #78602F",
                                            borderRadius: 12,
                                            padding: 14,
                                            marginTop: 12,
                                          }}
                                        >
                                          <span
                                            style={{
                                              color: "#F5B942",
                                              fontSize: 12,
                                            }}
                                          >
                                            🎁 Recompensa
                                          </span>

                                          <strong
                                            style={{
                                              display: "block",
                                              marginTop: 6,
                                              color: "#F5B942",
                                            }}
                                          >
                                            {programa.reward_name}
                                          </strong>

                                          <p
                                            style={{
                                              color: "#CBD5E1",
                                              fontSize: 12,
                                              lineHeight: 1.6,
                                            }}
                                          >
                                            Plazo de reclamación:{" "}
                                            {programa.reward_claim_days}{" "}
                                            días desde su obtención.
                                          </p>
                                        </div>

                                        {programa.closing_at &&
                                          !programa.closed_at && (
                                            <div
                                              style={{
                                                background: "#422F18",
                                                border: "1px solid #78602F",
                                                borderRadius: 12,
                                                padding: 14,
                                                marginTop: 12,
                                                color: "#F5B942",
                                                fontSize: 13,
                                                lineHeight: 1.6,
                                              }}
                                            >
                                              <strong>
                                                Transición del programa
                                              </strong>

                                              <p>
                                                Plazo configurado:{" "}
                                                {programa.closing_transition_days}{" "}
                                                días.
                                              </p>

                                              <p>
                                                Fecha límite:{" "}
                                                {formatearFecha(
                                                  programa.closing_deadline_at,
                                                  negocio.time_zone
                                                )}
                                              </p>

                                              <p>
                                                Las recompensas
                                                obtenidas conservan
                                                su plazo individual.
                                              </p>
                                            </div>
                                          )}

                                        {programa.closed_at && (
                                          <p
                                            style={{
                                              color: "#9CA3AF",
                                              fontSize: 12,
                                              lineHeight: 1.6,
                                            }}
                                          >
                                            Finalizado:{" "}
                                            {formatearFecha(
                                              programa.closed_at,
                                              negocio.time_zone
                                            )}
                                          </p>
                                        )}
                                      </article>
                                    );
                                  }
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </section>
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
