import { TextoPanel } from "../TextoPanel";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo, permisoOperativo } from "@/lib/contexto-operativo";

// NEG-38.4.3.4.2.5.5 — Gestion de fidelizacion con permisos efectivos.
import { Gift } from "lucide-react";
import FormularioConfiguracion from "./FormularioConfiguracion";
import FormularioReglas from "./FormularioReglas";
import FormularioRegional from "./FormularioRegional";
import FormularioProgramas from "./FormularioProgramas";
import CapacidadFidelizacion from "./CapacidadFidelizacion";
import RecompensasObtenidas from "./RecompensasObtenidas";
import AccesosRapidosFidelizacion from "./AccesosRapidosFidelizacion";

export const dynamic = "force-dynamic";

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

function estadoPrograma(programa: Programa, ahora: number) {
  if (programa.closed_at) {
    return { nombre: "Finalizado", color: "#9CA3AF", fondo: "#374151" };
  }
  if (
    programa.published_at &&
    (
      (programa.expires_at && Date.parse(programa.expires_at) <= ahora) ||
      (programa.closing_deadline_at && Date.parse(programa.closing_deadline_at) <= ahora)
    )
  ) {
    return { nombre: "Pendiente de cierre automático", color: "#FCA5A5", fondo: "#451A1A" };
  }
  if (programa.closing_at) {
    return { nombre: "En transición", color: "#F5B942", fondo: "#422F18" };
  }
  if (!programa.published_at) {
    return { nombre: "Borrador", color: "#93C5FD", fondo: "#172554" };
  }
  if (Date.parse(programa.published_at) > ahora) {
    return { nombre: "Programado", color: "#93C5FD", fondo: "#172554" };
  }
  if (programa.is_active) {
    return { nombre: "Activo", color: "#6EE7B7", fondo: "#123333" };
  }
  return { nombre: "Inactivo", color: "#9CA3AF", fondo: "#374151" };
}

export default async function FidelizacionPage() {
  const supabase = await createClient();
  const acceso = await resolverContextoOperativo(supabase, ["programas"]);
  if (!acceso.success && acceso.code === "SESION_REQUERIDA") redirect("/login");
  const contexto = acceso.success ? acceso.contexto : null;
  const usuarioId = contexto?.usuarioId ?? "";
  const negociosIds = contexto ? [contexto.negocioId] : [];
  // El listado general de recompensas es exclusivo del propietario; los canjes individuales permanecen en Clientes y QR.
  const puedeCanjes = contexto !== null && contexto.rol === "owner" && permisoOperativo(contexto, "canjes");
  const puedeRegional = contexto !== null &&
    (contexto.rol === "owner" || (!contexto.enforcement && contexto.rol === "admin"));
  const puedeAmpliarReclamacion = contexto !== null &&
    (contexto.rol === "owner" || contexto.rol === "admin") &&
    contexto.negocioId === "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd";
  const permite = (p: Parameters<typeof permisoOperativo>[1]) =>
    contexto !== null && permisoOperativo(contexto, p);
  const accesosAutorizados = [
    ...(permite("compras") && permite("clientes") ? ["registrarCompra"] : []),
    ...(permite("compras") ? ["escanearQR"] : []),
    ...(permite("clientes") && permite("canjes") ? ["consultarRecompensa"] : []),
    ...(permite("referidos") ? ["referidos"] : []),
    ...(permite("cumpleanos") ? ["cumpleanos"] : []),
    ...(permite("inactivos") ? ["inactivos"] : []),
  ];

  const resultadoNegocios = contexto
    ? await supabase.from("businesses")
        .select("id, name, active, country_code, currency_code, loyalty_accumulation_mode, general_points_rule_id, general_points_per_operation, loyalty_engine_enabled, time_zone")
        .eq("id", contexto.negocioId)
        .eq("active", true)
        .limit(1)
    : { data: [], error: null };

  const negocios = resultadoNegocios.data || [];
  const errorConsulta = !contexto || Boolean(resultadoNegocios.error);

  const resultadoReglas = !errorConsulta && negocios.length > 0
    ? await supabase.from("loyalty_rules")
        .select("id, business_id, name, rule_type, is_active, minimum_amount, maximum_amount, currency_code, service_name, required_months, grace_months")
        .is("deleted_at", null)
        .in("business_id", negocios.map(negocio => negocio.id))
        .order("name")
    : { data: [], error: null };

  const reglas = resultadoReglas.data || [];

  const resultadoProgramas = !errorConsulta && negocios.length > 0
    ? await supabase.from("loyalty_programs")
        .select("id, business_id, rule_id, name, description, target_quantity, reward_name, reward_image_path, is_active, created_at, published_at, version_number, previous_program_id, closing_at, closed_at, expires_at, reward_claim_days, closing_transition_days, closing_deadline_at", { count: "exact" })
        .is("deleted_at", null)
        .in("business_id", negocios.map(negocio => negocio.id))
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
    : { data: [], error: null, count: 0 };

  const programas: Programa[] = resultadoProgramas.data || [];
  const listadoIncompleto = resultadoProgramas.count !== null &&
    resultadoProgramas.count > programas.length;
  const ahora = Date.now();

  const [resultadoPaises, resultadoMonedas, resultadoZonasHorarias] = await Promise.all([
    supabase.from("regional_countries")
      .select("code, name, default_currency_code")
      .eq("is_active", true).order("name"),
    supabase.from("regional_currencies")
      .select("code, name, decimal_places")
      .eq("is_active", true).order("code"),
    supabase.from("regional_country_time_zones")
      .select("country_code, time_zone, is_default")
      .order("country_code").order("time_zone"),
  ]);

  const paises = resultadoPaises.data || [];
  const monedas = resultadoMonedas.data || [];
  const zonasHorarias = resultadoZonasHorarias.data || [];
  const errorCatalogos = Boolean(resultadoPaises.error) ||
    Boolean(resultadoMonedas.error) || Boolean(resultadoZonasHorarias.error) ||
    paises.length === 0 || monedas.length === 0 || zonasHorarias.length === 0;

  // Misma condición de negocio único utilizada en Inicio.
  const accesosHabilitados = !errorConsulta &&
    negociosIds.length === 1 && negocios.length === 1;

  return (
    <main className="fp-fidelizacion-page">
      <style>{`
        .fp-fidelizacion-page {
          --fp-fid-error: #FCA5A5;
          --fp-fid-warning: #F5B942;
          --fp-fid-success: #6EE7B7;
          --fp-fid-accent: #14B8A6;
          --fp-fid-selected: #164E4A;
          min-height: 100vh;
          background: var(--fp-background, #111827);
          color: var(--fp-text, #F9FAFB);
          padding: clamp(14px, 3vw, 32px);
          font-family: Arial, sans-serif;
          box-sizing: border-box;
        }
        .fidelizapro-panel[data-tema="claro"] .fp-fidelizacion-page {
          --fp-fid-error: #B91C1C;
          --fp-fid-warning: #92400E;
          --fp-fid-success: #047857;
          --fp-fid-accent: #0F766E;
          --fp-fid-selected: #CCFBF1;
        }
        .fp-fid-contenedor { max-width: 1250px; margin: 0 auto; min-width: 0; }
        .fp-fid-titulo { display: flex; align-items: center; gap: 10px; font-size: 28px; font-weight: 700; margin: 0; }
        .fp-fid-titulo svg { color: var(--fp-fid-accent); flex-shrink: 0; }
        .fp-fid-negocio { background: var(--fp-surface-alt, #1F2937); border: 1px solid var(--fp-border, #374151); border-radius: 16px; padding: clamp(12px, 2vw, 24px); min-width: 0; }
        .fp-fidelizacion-page .fp-nav { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
        @media (min-width: 901px) { .fp-fidelizacion-page .fp-nav.fp-nav-cuatro { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
        .fp-fidelizacion-page .fp-nav > input { position: absolute; width: 1px; height: 1px; opacity: 0; }
        .fp-fidelizacion-page .fp-nav > label {
          display: flex; align-items: center; justify-content: center;
          text-align: center; cursor: pointer; min-height: 44px; padding: 10px;
          box-sizing: border-box; border: 1px solid var(--fp-border, #4B5563);
          border-radius: 8px; background: var(--fp-field, #111827);
          color: var(--fp-text, #F9FAFB); font-size: 14px;
          overflow-wrap: anywhere;
        }
        .fp-fidelizacion-page .fp-nav > input:checked + label { border-color: #2563EB; background: #2563EB; color: #FFFFFF; }
        .fp-fidelizacion-page .fp-nav > input:disabled + label { opacity: .55; cursor: not-allowed; }
        .fp-fidelizacion-page .fp-nav > input:focus-visible + label { outline: 2px solid #14B8A6; outline-offset: 3px; }
        .fp-fidelizacion-page .fp-nav > .fp-panel { display: none; grid-column: 1 / -1; min-width: 0; }
        .fp-fidelizacion-page .fp-nav > .fp-regional:checked ~ .fp-panel-regional,
        .fp-fidelizacion-page .fp-nav > .fp-reglas:checked ~ .fp-panel-reglas,
        .fp-fidelizacion-page .fp-nav > .fp-programas:checked ~ .fp-panel-programas,
        .fp-fidelizacion-page .fp-nav > .fp-capacidad:checked ~ .fp-panel-capacidad,
        .fp-fidelizacion-page .fp-nav > .fp-recompensas:checked ~ .fp-panel-recompensas { display: block; }
        .fp-fid-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
        @media (max-width: 900px) { .fp-fidelizacion-page .fp-nav { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        @media (max-width: 600px) {
          .fp-fidelizacion-page .fp-nav { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
          .fp-fid-titulo { font-size: 23px; }
        }
        @media (max-width: 350px) { .fp-fidelizacion-page .fp-nav { grid-template-columns: 1fr; } }
      `}</style>

      <div className="fp-fid-contenedor">
        <h1 className="fp-fid-titulo">
          <Gift size={27} aria-hidden="true" />
          <TextoPanel clave="gestionFidelizacion" />
        </h1>
        <p style={{ color: "var(--fp-muted, #9CA3AF)", lineHeight: "1.6", margin: "8px 0 24px" }}>
          <TextoPanel clave="fidDescripcion" />
        </p>

        {!errorConsulta && negocios.length > 0 && (
          <AccesosRapidosFidelizacion habilitado={accesosHabilitados} clavesAutorizadas={accesosAutorizados} />
        )}

        {errorConsulta ? (
          <p role="alert" style={{ color: "var(--fp-fid-error, #FCA5A5)" }}>
            <TextoPanel clave="fidErrorAcceso" />
          </p>
        ) : negocios.length === 0 ? (
          <p style={{ color: "var(--fp-fid-warning, #F5B942)" }}>
            <TextoPanel clave="fidSinNegocios" />
          </p>
        ) : resultadoReglas.error ? (
          <p role="alert" style={{ color: "var(--fp-fid-error, #FCA5A5)" }}>
            <TextoPanel clave="fidErrorReglas" />
          </p>
        ) : (
          <section style={{ display: "grid", gap: 24 }}>
            {negocios.map(negocio => {
              const reglasNegocio = reglas.filter(regla => regla.business_id === negocio.id);
              const programasNegocio = programas.filter(programa => programa.business_id === negocio.id);
              const configuracionValida =
                typeof negocio.currency_code === "string" &&
                negocio.currency_code.trim().length > 0 &&
                ["general_only", "single", "multiple_programs", "general_and_programs"].includes(negocio.loyalty_accumulation_mode) &&
                Number.isInteger(negocio.general_points_per_operation) &&
                negocio.general_points_per_operation > 0;

              return (
                <article key={`${usuarioId}-${negocio.id}`} className="fp-fid-negocio">
                  <h3 style={{ fontSize: 22, margin: "0 0 6px" }}>{negocio.name}</h3>
                  <p style={{ color: "var(--fp-fid-accent, #14B8A6)" }}><TextoPanel clave="fidNegocioActivo" /></p>
                  {contexto?.rol !== "employee" && <p style={{ color: "var(--fp-muted, #9CA3AF)" }}><TextoPanel clave="fidPermisos" /></p>}

                  <div style={{
                    background: "var(--fp-surface, #111827)",
                    border: "1px solid var(--fp-border, #374151)",
                    borderRadius: 12, padding: 16, marginTop: 20, marginBottom: 24,
                  }}>
                    <p><TextoPanel clave="fidPais" />:{" "}<strong>{paises.find(pais => pais.code === negocio.country_code)?.name || negocio.country_code || <TextoPanel clave="fidSinConfigurar" />}</strong></p>
                    <p><TextoPanel clave="fidMoneda" />:{" "}<strong>{negocio.currency_code || <TextoPanel clave="fidSinConfigurar" />}</strong></p>
                    <p><TextoPanel clave="fidZona" />:{" "}<strong>{negocio.time_zone || <TextoPanel clave="fidSinConfigurar" />}</strong></p>
                    <p style={{ color: negocio.loyalty_engine_enabled ? "var(--fp-fid-success, #6EE7B7)" : "var(--fp-fid-warning, #F5B942)" }}>
                      <TextoPanel clave="fidMotor" />:{" "}{negocio.loyalty_engine_enabled ? <TextoPanel clave="activo" /> : <TextoPanel clave="fidDeshabilitado" />}
                    </p>
                  </div>

                  <div className={puedeCanjes ? "fp-nav" : "fp-nav fp-nav-cuatro"} role="group" aria-labelledby={`fidSecciones-${negocio.id}`}>
                    <span id={`fidSecciones-${negocio.id}`} className="fp-fid-sr"><TextoPanel clave="fidSecciones" /></span>
                    <input type="radio" className="fp-regional" name={`fp-nav-${negocio.id}`} id={`fp-regional-${negocio.id}`} defaultChecked={!configuracionValida} />
                    <label htmlFor={`fp-regional-${negocio.id}`}><TextoPanel clave="fidRegional" /></label>
                    <input type="radio" className="fp-reglas" name={`fp-nav-${negocio.id}`} id={`fp-reglas-${negocio.id}`} disabled={!configuracionValida} />
                    <label htmlFor={`fp-reglas-${negocio.id}`}><TextoPanel clave="fidMisReglas" /></label>
                    <input type="radio" className="fp-programas" name={`fp-nav-${negocio.id}`} id={`fp-programas-${negocio.id}`} defaultChecked={configuracionValida} disabled={!configuracionValida} />
                    <label htmlFor={`fp-programas-${negocio.id}`}><TextoPanel clave="fidMisProgramas" /></label>
                    <input type="radio" className="fp-capacidad" name={`fp-nav-${negocio.id}`} id={`fp-capacidad-${negocio.id}`} disabled={!configuracionValida} />
                    <label htmlFor={`fp-capacidad-${negocio.id}`}><TextoPanel clave="fidCapacidad" /></label>
                    {puedeCanjes && <>
                      <input type="radio" className="fp-recompensas" name={`fp-nav-${negocio.id}`} id={`fp-recompensas-${negocio.id}`} disabled={!configuracionValida} />
                      <label htmlFor={`fp-recompensas-${negocio.id}`}><TextoPanel clave="fidRecompensas" /></label>
                    </>}

                    <section className="fp-panel fp-panel-regional" aria-labelledby={`fidRegional-${negocio.id}`}>
                      <span id={`fidRegional-${negocio.id}`} className="fp-fid-sr"><TextoPanel clave="fidRegional" /></span>
                      {puedeRegional && <div style={{ marginBottom: 24 }}>
                        {errorCatalogos ? (
                          <p role="alert" style={{ color: "var(--fp-fid-error, #FCA5A5)" }}><TextoPanel clave="fidErrorRegional" /></p>
                        ) : (
                          <FormularioRegional
                            key={`${usuarioId}-${negocio.id}-${negocio.country_code}-${negocio.currency_code}-${negocio.time_zone}`}
                            negocioId={negocio.id}
                            usuarioId={usuarioId}
                            paisActual={negocio.country_code}
                            monedaActual={negocio.currency_code}
                            zonaHorariaActual={negocio.time_zone}
                            paises={paises}
                            monedas={monedas}
                            zonasHorarias={zonasHorarias}
                          />
                        )}
                      </div>}
                      {configuracionValida && (
                        <FormularioConfiguracion
                          negocioId={negocio.id}
                          usuarioId={usuarioId}
                          modalidadActual={negocio.loyalty_accumulation_mode}
                          reglaGeneralActual={negocio.general_points_rule_id}
                          puntosGeneralesActuales={negocio.general_points_per_operation}
                          reglas={reglasNegocio}
                        />
                      )}
                    </section>

                    {configuracionValida ? (
                      <>
                        <section className="fp-panel fp-panel-reglas" aria-labelledby={`fidMisReglas-${negocio.id}`}>
                          <span id={`fidMisReglas-${negocio.id}`} className="fp-fid-sr"><TextoPanel clave="fidMisReglas" /></span>
                          <FormularioReglas negocioId={negocio.id} usuarioId={usuarioId} moneda={negocio.currency_code} reglas={reglasNegocio} />
                        </section>
                        <section className="fp-panel fp-panel-programas" aria-labelledby={`fidMisProgramas-${negocio.id}`}>
                          <span id={`fidMisProgramas-${negocio.id}`} className="fp-fid-sr"><TextoPanel clave="fidMisProgramas" /></span>
                          <div style={{ marginTop: 24, minWidth: 0 }}>
                            <FormularioProgramas
                              key={`${usuarioId}-${negocio.id}-programas`}
                              negocioId={negocio.id}
                              usuarioId={usuarioId}
                              reglas={reglasNegocio}
                              nombreNegocio={negocio.name}
                              zonaHoraria={negocio.time_zone}
                              listadoIncompleto={listadoIncompleto}
                              errorConsultaProgramas={Boolean(resultadoProgramas.error)}
                              puedeAmpliarReclamacion={puedeAmpliarReclamacion}
                              programas={resultadoProgramas.error ? [] : programasNegocio.map(programa => ({
                                ...programa,
                                estado: estadoPrograma(programa, ahora).nombre,
                              }))}
                            />
                          </div>
                        </section>
                        <section className="fp-panel fp-panel-capacidad" aria-labelledby={`fidCapacidad-${negocio.id}`}>
                          <span id={`fidCapacidad-${negocio.id}`} className="fp-fid-sr"><TextoPanel clave="fidCapacidad" /></span>
                          <CapacidadFidelizacion key={`${usuarioId}-${negocio.id}-capacidad`} negocioId={negocio.id} usuarioId={usuarioId} />
                        </section>
                        {puedeCanjes && <section className="fp-panel fp-panel-recompensas" aria-labelledby={`fidRecompensas-${negocio.id}`}>
                          <span id={`fidRecompensas-${negocio.id}`} className="fp-fid-sr"><TextoPanel clave="fidRecompensas" /></span>
                          <RecompensasObtenidas
                            key={`${usuarioId}-${negocio.id}-recompensas`}
                            negocioId={negocio.id}
                            usuarioId={usuarioId}
                            zonaHoraria={negocio.time_zone}
                            motorActivo={negocio.loyalty_engine_enabled === true}
                          />
                        </section>}
                      </>
                    ) : (
                      <div style={{ gridColumn: "1 / -1" }}>
                        <p role="alert" style={{ color: "var(--fp-fid-error, #FCA5A5)" }}><TextoPanel clave="fidConfigInvalida" /></p>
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
