import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormularioConfiguracion from "./FormularioConfiguracion";
import FormularioReglas from "./FormularioReglas";
import FormularioRegional from "./FormularioRegional";
import FormularioProgramas from "./FormularioProgramas";
import CapacidadFidelizacion from "./CapacidadFidelizacion";
import RecompensasObtenidas from "./RecompensasObtenidas";

type Programa = {
  id: string;
  business_id: string;
  rule_id: string;
  name: string;
  description: string | null;
  target_quantity: number;
  reward_name: string;
  reward_image_path: string | null;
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
            "id, business_id, rule_id, name, description, target_quantity, reward_name, reward_image_path, is_active, created_at, published_at, version_number, previous_program_id, closing_at, closed_at, expires_at, reward_claim_days, closing_transition_days, closing_deadline_at",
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
      className="fp-fidelizacion-page"
      style={{
        minHeight: "100vh",
        background: "var(--fp-background, #111827)",
        color: "var(--fp-text, #F9FAFB)",
        padding: "32px 20px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <style>{`
        .fp-fidelizacion-page { --fp-fid-error: #FCA5A5; --fp-fid-warning: #F5B942; --fp-fid-success: #6EE7B7; --fp-fid-accent: #14B8A6; --fp-fid-selected: #164E4A; }
        .fidelizapro-panel[data-tema="claro"] .fp-fidelizacion-page { --fp-fid-error: #B91C1C; --fp-fid-warning: #92400E; --fp-fid-success: #047857; --fp-fid-accent: #0F766E; --fp-fid-selected: #CCFBF1; }
      `}</style>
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
              color: "var(--fp-fid-accent, #14B8A6)",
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
            color: "var(--fp-muted, #9CA3AF)",
            lineHeight: "1.6",
            marginBottom: "28px",
          }}
        >
          Administra las reglas, modalidades,
          programas y recompensas de tu negocio.
        </p>

        {errorConsulta ? (
          <p role="alert" style={{ color: "var(--fp-fid-error, #FCA5A5)" }}>
            No se pudo verificar el acceso a los
            negocios. Actualiza la página.
          </p>
        ) : negocios.length === 0 ? (
          <p style={{ color: "var(--fp-fid-warning, #F5B942)" }}>
            No tienes negocios activos con permisos
            de administración.
          </p>
        ) : resultadoReglas.error ? (
          <p role="alert" style={{ color: "var(--fp-fid-error, #FCA5A5)" }}>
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
                    background: "var(--fp-surface-alt, #1F2937)",
                    border: "1px solid var(--fp-border, #374151)",
                    borderRadius: "16px",
                    padding: "24px",
                    minWidth: 0,
                  }}
                >
                  <h3 style={{ fontSize: "22px" }}>
                    {negocio.name}
                  </h3>

                  <p style={{ color: "var(--fp-fid-accent, #14B8A6)" }}>
                    Negocio activo
                  </p>

                  <p style={{ color: "var(--fp-muted, #9CA3AF)" }}>
                    Configuración reservada a
                    propietarios y administradores.
                  </p>

                  <div
                    style={{
                      background: "var(--fp-surface, #111827)",
                      border: "1px solid var(--fp-border, #374151)",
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
                          ? "var(--fp-fid-success, #6EE7B7)"
                          : "var(--fp-fid-warning, #F5B942)",
                      }}
                    >
                      Motor integral:{" "}
                      {negocio.loyalty_engine_enabled
                        ? "Activo"
                        : "Deshabilitado"}
                    </p>
                  </div>

                  <div className="fp-nav" role="group" aria-label="Secciones de fidelización">
                    <style>{`
                      .fp-nav { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 12px; }
                      .fp-nav > input { position: absolute; width: 1px; height: 1px; opacity: 0; }
                      .fp-nav > label { cursor: pointer; padding: 14px; border: 1px solid var(--fp-border, #4B5563); border-radius: 12px; background: var(--fp-field, #111827); color: var(--fp-text, #F9FAFB); overflow-wrap: anywhere; }
                      .fp-nav > input:checked + label { border-color: #14B8A6; background: var(--fp-fid-selected, #164E4A); }
                      .fp-nav > input:focus-visible + label { outline: 2px solid #5EEAD4; outline-offset: 3px; }
                      .fp-nav > .fp-panel { display: none; grid-column: 1 / -1; min-width: 0; }
                      .fp-nav > .fp-regional:checked ~ .fp-panel-regional,
                      .fp-nav > .fp-reglas:checked ~ .fp-panel-reglas,
                      .fp-nav > .fp-programas:checked ~ .fp-panel-programas,
                      .fp-nav > .fp-capacidad:checked ~ .fp-panel-capacidad,
                      .fp-nav > .fp-recompensas:checked ~ .fp-panel-recompensas { display: block; }
                      @media (max-width: 600px) { .fp-nav { grid-template-columns: 1fr; } }
                    `}</style>
                    <input type="radio" className="fp-regional" name={`fp-nav-${negocio.id}`} id={`fp-regional-${negocio.id}`} defaultChecked={!configuracionValida} />
                    <label htmlFor={`fp-regional-${negocio.id}`}>Configuración regional y modalidad</label>
                    <input type="radio" className="fp-reglas" name={`fp-nav-${negocio.id}`} id={`fp-reglas-${negocio.id}`} disabled={!configuracionValida} />
                    <label htmlFor={`fp-reglas-${negocio.id}`}>Mis reglas</label>
                    <input type="radio" className="fp-programas" name={`fp-nav-${negocio.id}`} id={`fp-programas-${negocio.id}`} defaultChecked={configuracionValida} disabled={!configuracionValida} />
                    <label htmlFor={`fp-programas-${negocio.id}`}>Mis programas, historial e imágenes</label>
                    <input type="radio" className="fp-capacidad" name={`fp-nav-${negocio.id}`} id={`fp-capacidad-${negocio.id}`} disabled={!configuracionValida} />
                   <label htmlFor={`fp-capacidad-${negocio.id}`}>Consumo y límites de mi plan</label>
<input type="radio" className="fp-recompensas" name={`fp-nav-${negocio.id}`} id={`fp-recompensas-${negocio.id}`} disabled={!configuracionValida} />
<label htmlFor={`fp-recompensas-${negocio.id}`}>Recompensas obtenidas</label>
                    <section className="fp-panel fp-panel-regional" aria-label="Configuración regional y modalidad">
                  <div style={{ marginBottom: "24px" }}>
                    {errorCatalogos ? (
                      <p
                        role="alert"
                        style={{ color: "var(--fp-fid-error, #FCA5A5)" }}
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

                      {configuracionValida && (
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

                      )}
                    </section>
                    {configuracionValida ? (
                      <>
                        <section className="fp-panel fp-panel-reglas" aria-label="Mis reglas">
                      <FormularioReglas
                        negocioId={negocio.id}
                        usuarioId={user.id}
                        moneda={negocio.currency_code}
                        reglas={reglasNegocio}
                      />

                        </section>
                        <section className="fp-panel fp-panel-programas" aria-label="Mis programas e imágenes">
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
                          listadoIncompleto={listadoIncompleto}
                          errorConsultaProgramas={Boolean(resultadoProgramas.error)}
                          programas={resultadoProgramas.error ? [] : programasNegocio.map((programa) => ({
                            ...programa,
                            estado: estadoPrograma(programa, ahora).nombre,
                          }))}
                        />
                      </div>

                        </section>
                        <section className="fp-panel fp-panel-capacidad" aria-label="Consumo y límites de mi plan">
                          <CapacidadFidelizacion key={`${user.id}-${negocio.id}-capacidad`} negocioId={negocio.id} usuarioId={user.id} />
                        </section>
                        <section className="fp-panel fp-panel-recompensas" aria-label="Recompensas obtenidas">
                         <RecompensasObtenidas
  key={`${user.id}-${negocio.id}-recompensas`}
  negocioId={negocio.id}
  usuarioId={user.id}
  zonaHoraria={negocio.time_zone}
  motorActivo={negocio.loyalty_engine_enabled === true}
/>
                        </section>
                      </>
                    ) : (
                      <div style={{gridColumn: "1 / -1"}}>
                    <p
                      role="alert"
                      style={{ color: "var(--fp-fid-error, #FCA5A5)" }}
                    >
                      La configuración del negocio
                      está incompleta o no es válida.
                      No se habilitarán los formularios
                      hasta corregirla.
                    </p>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
