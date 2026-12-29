"use client";

// FidelizaPRO
// FP-24.2.3.2.2.1

import { useEffect, useState } from "react";

import {
  Building2,
  Users,
  CreditCard,
  Wallet,
  CalendarClock,
  ChevronRight,
  ChevronLeft,
  Search,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

import {
  consultarIndicadoresMaestro,
  consultarNegociosMaestro,
} from "./AccionesDatosMaestro";

type Idioma = 0 | 1 | 2 | 3 | 4;

type Filtro = NonNullable<
  Parameters<typeof consultarNegociosMaestro>[1]
>;

type Indicadores = Extract<
  Awaited<ReturnType<typeof consultarIndicadoresMaestro>>,
  { ok: true }
>["datos"];

type Directorio = Extract<
  Awaited<ReturnType<typeof consultarNegociosMaestro>>,
  { ok: true }
>["datos"];

type Destino =
  | "active"
  | "customers"
  | "monthly"
  | "annual"
  | "revenue"
  | "renewals";

const LOCALES = [
  "es-CO",
  "en-US",
  "pt-BR",
  "fr-FR",
  "it-IT",
];

function traducir(
  texto: string,
  idioma: Idioma
) {
  return texto.split("|")[idioma] ?? texto;
}

function numero(
  valor: number,
  idioma: Idioma
) {
  return new Intl.NumberFormat(
    LOCALES[idioma]
  ).format(valor);
}

function fecha(
  valor: string | null,
  idioma: Idioma
) {
  if (!valor) return "—";

  return new Intl.DateTimeFormat(
    LOCALES[idioma],
    {
      dateStyle: "medium",
      timeZone: "America/Bogota",
    }
  ).format(new Date(valor));
}

function nombrePais(
  codigo: string | null,
  idioma: Idioma
) {
  if (!codigo) return "—";

  try {
    return new Intl.DisplayNames(
      [LOCALES[idioma]],
      {
        type: "region",
      }
    ).of(codigo) ?? codigo;
  } catch {
    return codigo;
  }
}

function useActualizacion() {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    function actualizarVisible() {
      if (document.visibilityState === "visible") {
        setVersion((v) => v + 1);
      }
    }

    const intervalo = window.setInterval(
      actualizarVisible,
      60000
    );

    document.addEventListener(
      "visibilitychange",
      actualizarVisible
    );

    return () => {
      window.clearInterval(intervalo);

      document.removeEventListener(
        "visibilitychange",
        actualizarVisible
      );
    };
  }, []);

  return [
    version,
    () => setVersion((v) => v + 1),
  ] as const;
}

const TARJETAS = [
  {
    campo: "active_businesses",
    destino: "active",
    titulo:
      "Negocios activos|Active businesses|Empresas ativas|Entreprises actives|Aziende attive",
    icono: Building2,
    color: "#14B8A6",
  },
  {
    campo: "registered_customers",
    destino: "customers",
    titulo:
      "Clientes registrados|Registered customers|Clientes cadastrados|Clients inscrits|Clienti registrati",
    icono: Users,
    color: "#60A5FA",
  },
  {
    campo: "monthly_subscriptions",
    destino: "monthly",
    titulo:
      "Plan mensual|Monthly plan|Plano mensal|Offre mensuelle|Piano mensile",
    icono: CreditCard,
    color: "#60A5FA",
  },
  {
    campo: "annual_subscriptions",
    destino: "annual",
    titulo:
      "Plan anual|Annual plan|Plano anual|Offre annuelle|Piano annuale",
    icono: CreditCard,
    color: "#F5B942",
  },
  {
    campo: "period_revenue",
    destino: "revenue",
    titulo:
      "Ingresos del periodo|Period revenue|Receitas do período|Revenus de la période|Ricavi del periodo",
    icono: Wallet,
    color: "#34D399",
  },
  {
    campo: "renewals_next_7_days",
    destino: "renewals",
    titulo:
      "Renovaciones en 7 días|Renewals in 7 days|Renovações em 7 dias|Renouvellements en 7 jours|Rinnovi entro 7 giorni",
    icono: CalendarClock,
    color: "#FB923C",
  },
] as const;

// ============================================
// INDICADORES
// ============================================

export function IndicadoresMaestro({
  idioma,
  abrir,
}: {
  idioma: Idioma;
  abrir: (destino: Destino) => void;
}) {
  const [datos, setDatos] =
    useState<Indicadores | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState(false);

  const [version, actualizar] =
    useActualizacion();

  const t = (s: string) =>
    traducir(s, idioma);

  useEffect(() => {
    let cancelado = false;

    setCargando(true);
    setDatos(null);
    setError(false);

    consultarIndicadoresMaestro()
      .then((resultado) => {
        if (cancelado) return;

        if (resultado.ok) {
          setDatos(resultado.datos);
        } else {
          setDatos(null);
          setError(true);
        }
      })
      .catch(() => {
        if (cancelado) return;

        setDatos(null);
        setError(true);
      })
      .finally(() => {
        if (!cancelado) {
          setCargando(false);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [version]);

  return (
    <section className="fpm-datos">
      <div className="fpm-datos-cabecera">
        <h2>
          {t(
            "Resumen general|Overview|Resumo geral|Vue générale|Riepilogo"
          )}
        </h2>

        <button
          type="button"
          className="fpm-actualizar"
          disabled={cargando}
          onClick={actualizar}
          aria-label={t(
            "Actualizar|Refresh|Atualizar|Actualiser|Aggiorna"
          )}
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {error && (
        <div className="fpm-datos-error" role="alert">
          <AlertCircle size={20} />

          {t(
            "No se pudieron consultar los indicadores.|Unable to retrieve indicators.|Não foi possível consultar os indicadores.|Impossible de consulter les indicateurs.|Impossibile recuperare gli indicatori."
          )}
        </div>
      )}

      <div className="fpm-indicadores">
        {TARJETAS.map((tarjeta) => {
          const Icono = tarjeta.icono;

          const valor =
            datos?.[tarjeta.campo];

          return (
            <button
              key={tarjeta.campo}
              type="button"
              className="fpm-indicador"
              onClick={() =>
                abrir(tarjeta.destino)
              }
            >
              <div className="fpm-indicador-cabecera">
                <span
                  className="fpm-indicador-icono"
                  style={{
                    color: tarjeta.color,
                  }}
                >
                  <Icono size={25} />
                </span>

                <ChevronRight size={17} />
              </div>

              <strong>
                {typeof valor === "number"
                  ? numero(valor, idioma)
                  : "—"}
              </strong>

              <span>
                {t(tarjeta.titulo)}
              </span>

              <small>
                {tarjeta.campo === "period_revenue"
                  ? t(
                      "Pendiente Hotmart|Awaiting Hotmart|Aguardando Hotmart|En attente de Hotmart|In attesa di Hotmart"
                    )
                  : cargando
                    ? t(
                        "Actualizando|Updating|Atualizando|Actualisation|Aggiornamento"
                      )
                    : error
                      ? t(
                          "No disponible|Unavailable|Indisponível|Indisponible|Non disponibile"
                        )
                      : t(
                          "Datos reales|Live data|Dados reais|Données réelles|Dati reali"
                        )}
              </small>
            </button>
          );
        })}
      </div>

      <style>{CSS}</style>
    </section>
  );
}

// ============================================
// DIRECTORIO
// ============================================

const FILTROS: {
  valor: Filtro;
  titulo: string;
}[] = [
  {
    valor: "all",
    titulo: "Todos|All|Todos|Tous|Tutti",
  },
  {
    valor: "active",
    titulo: "Activos|Active|Ativos|Actifs|Attivi",
  },
  {
    valor: "inactive",
    titulo: "No activos|Inactive|Inativos|Inactifs|Inattivi",
  },
  {
    valor: "monthly",
    titulo: "Mensual|Monthly|Mensal|Mensuel|Mensile",
  },
  {
    valor: "annual",
    titulo: "Anual|Annual|Anual|Annuel|Annuale",
  },
  {
    valor: "lifetime",
    titulo: "Vitalicio|Lifetime|Vitalício|À vie|A vita",
  },
  {
    valor: "renewals",
    titulo: "Próximas renovaciones|Upcoming renewals|Próximas renovações|Renouvellements|Prossimi rinnovi",
  },
];

const PLANES: Record<string, string> = {
  monthly: "Mensual|Monthly|Mensal|Mensuel|Mensile",
  annual: "Anual|Annual|Anual|Annuel|Annuale",
  lifetime: "Vitalicia|Lifetime|Vitalícia|À vie|A vita",
  none: "Sin plan|No plan|Sem plano|Sans offre|Senza piano",
  unrecognized: "Por verificar|To verify|A verificar|À vérifier|Da verificare",
};

const ESTADOS: Record<string, string> = {
  active: "Activo|Active|Ativo|Actif|Attivo",
  inactive: "Inactivo|Inactive|Inativo|Inactif|Inattivo",
  suspended: "Suspendido|Suspended|Suspenso|Suspendu|Sospeso",
  pending: "Pendiente|Pending|Pendente|En attente|In attesa",
  cancelled: "Cancelado|Cancelled|Cancelado|Annulé|Annullato",
  past_due: "Pago pendiente|Overdue|Em atraso|Impayé|Scaduto",
  expired: "Vencido|Expired|Expirado|Expiré|Scaduto",
  no_membership: "Sin membresía|No membership|Sem assinatura|Sans abonnement|Senza abbonamento",
  configuration_required: "Por configurar|Setup required|Configuração necessária|À configurer|Da configurare",
};

export function DirectorioMaestro({
  idioma,
  filtroInicial = "all",
}: {
  idioma: Idioma;
  filtroInicial?: Filtro;
}) {
  const [busqueda, setBusqueda] =
    useState("");

  const [filtro, setFiltro] =
    useState<Filtro>(filtroInicial);

  const [pagina, setPagina] =
    useState(1);

  const [datos, setDatos] =
    useState<Directorio | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState(false);

  const [version, actualizar] =
    useActualizacion();

  const t = (s: string) =>
    traducir(s, idioma);

  useEffect(() => {
    let cancelado = false;

    setDatos(null);
    setCargando(true);
    setError(false);

    const espera = window.setTimeout(
      () => {
        consultarNegociosMaestro(
          busqueda,
          filtro,
          pagina
        )
          .then((resultado) => {
            if (cancelado) return;

            if (resultado.ok) {
              if (
                pagina >
                resultado.datos.totalPaginas
              ) {
                setPagina(
                  resultado.datos.totalPaginas
                );
              } else {
                setDatos(resultado.datos);
              }
            } else {
              setError(true);
            }
          })
          .catch(() => {
            if (!cancelado) {
              setError(true);
            }
          })
          .finally(() => {
            if (!cancelado) {
              setCargando(false);
            }
          });
      },
      300
    );

    return () => {
      cancelado = true;
      window.clearTimeout(espera);
    };

  }, [
    busqueda,
    filtro,
    pagina,
    version,
  ]);

  return (
    <section className="fpm-datos">
      <div className="fpm-datos-cabecera">
        <h2>
          {t(
            "Directorio de negocios|Business directory|Diretório de empresas|Annuaire des entreprises|Elenco aziende"
          )}
        </h2>

        <button
          type="button"
          className="fpm-actualizar"
          disabled={cargando}
          onClick={actualizar}
          aria-label={t(
            "Actualizar|Refresh|Atualizar|Actualiser|Aggiorna"
          )}
        >
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="fpm-busqueda">
        <Search size={20} />

        <input
          type="search"
          maxLength={100}
          value={busqueda}
          placeholder={t(
            "Buscar negocio|Search business|Buscar empresa|Rechercher|Cerca azienda"
          )}
          aria-label={t(
            "Buscar negocio|Search business|Buscar empresa|Rechercher|Cerca azienda"
          )}
          onChange={(e) => {
            setDatos(null);
            setCargando(true);
            setBusqueda(e.target.value);
            setPagina(1);
          }}
        />
      </div>

      {filtroInicial === "all" && (
        <div className="fpm-filtros">
          {FILTROS.map((item) => (
            <button
              type="button"
              key={item.valor}
              className={
                filtro === item.valor
                  ? "seleccionado"
                  : ""
              }
              aria-pressed={
                filtro === item.valor
              }
              onClick={() => {
                if (
                  filtro === item.valor &&
                  pagina === 1
                ) {
                  return;
                }

                setDatos(null);
                setCargando(true);
                setFiltro(item.valor);
                setPagina(1);
              }}
            >
              {t(item.titulo)}
            </button>
          ))}
        </div>
      )}

      {cargando && (
        <p className="fpm-datos-estado" role="status">
          {t(
            "Consultando negocios...|Loading businesses...|Consultando empresas...|Chargement...|Caricamento..."
          )}
        </p>
      )}

      {error && (
        <div className="fpm-datos-error" role="alert">
          <AlertCircle size={20} />

          <span>
            {t(
              "No se pudo consultar el directorio.|Unable to retrieve directory.|Não foi possível consultar.|Consultation impossible.|Consultazione non disponibile."
            )}
          </span>
        </div>
      )}

      {datos && (
        <>
          <p className="fpm-datos-estado">
            {t(
              "Resultados|Results|Resultados|Résultats|Risultati"
            )}: {numero(datos.total, idioma)}
          </p>

          {datos.negocios.length === 0 && (
            <div className="fpm-vacio">
              <Building2 size={35} />

              <p>
                {t(
                  "No hay negocios en esta consulta.|No matching businesses.|Nenhuma empresa encontrada.|Aucune entreprise trouvée.|Nessuna azienda trovata."
                )}
              </p>
            </div>
          )}

          <div className="fpm-negocios">
            {datos.negocios.map((negocio) => (
              <article
                key={negocio.id}
                className="fpm-negocio"
              >
                <div className="fpm-negocio-cabecera">
                  <div className="fpm-negocio-icono">
                    <Building2 size={24} />
                  </div>

                  <div className="fpm-negocio-nombre">
                    <h3>{negocio.nombre}</h3>

                    <small>
                      {nombrePais(
                        negocio.pais,
                        idioma
                      )}
                    </small>
                  </div>

                  <span
                    className={
                      negocio.activo
                        ? "fpm-badge verde"
                        : "fpm-badge gris"
                    }
                  >
                    {t(
                      ESTADOS[negocio.estado] ??
                      ESTADOS.inactive
                    )}
                  </span>
                </div>

                <div className="fpm-negocio-detalles">
                  <div>
                    <span>
                      {t(
                        "Membresía|Membership|Assinatura|Abonnement|Abbonamento"
                      )}
                    </span>

                    <strong
                      className={
                        negocio.plan === "lifetime"
                          ? "fpm-vitalicia"
                          : ""
                      }
                    >
                      {t(
                        PLANES[negocio.plan] ??
                        PLANES.unrecognized
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      {t(
                        "Registro|Registration|Cadastro|Inscription|Registrazione"
                      )}
                    </span>

                    <strong>
                      {fecha(
                        negocio.fechaRegistro,
                        idioma
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>
                      {t(
                        "Vencimiento|Expiration|Vencimento|Expiration|Scadenza"
                      )}
                    </span>

                    <strong>
                      {negocio.plan === "lifetime"
                        ? t(
                            "Sin vencimiento|No expiration|Sem vencimento|Sans expiration|Senza scadenza"
                          )
                        : fecha(
                            negocio.vencimiento,
                            idioma
                          )}
                    </strong>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {datos.totalPaginas > 1 && (
            <div className="fpm-paginacion">
              <button
                type="button"
                disabled={pagina <= 1}
                onClick={() =>
                  setPagina((p) => p - 1)
                }
                aria-label="Previous"
              >
                <ChevronLeft size={20} />
              </button>

              <span>
                {pagina} / {datos.totalPaginas}
              </span>

              <button
                type="button"
                disabled={
                  pagina >= datos.totalPaginas
                }
                onClick={() =>
                  setPagina((p) => p + 1)
                }
                aria-label="Next"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </>
      )}

      <div className="fpm-privacidad">
        <ShieldCheck size={19} />

        <span>
          {t(
            "Información comercial autorizada. Datos personales protegidos.|Authorized business information. Personal data protected.|Informações autorizadas. Dados pessoais protegidos.|Informations autorisées. Données personnelles protégées.|Informazioni autorizzate. Dati personali protetti."
          )}
        </span>
      </div>

      <style>{CSS}</style>
    </section>
  );
}

const CSS = `
.fpm-datos{
  display:grid;
  gap:14px;
  min-width:0;
}

.fpm-datos-cabecera{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
}

.fpm-actualizar{
  border:1px solid var(--linea);
  border-radius:9px;
  background:var(--superficie);
  color:var(--marca);
  padding:9px;
  display:grid;
  place-items:center;
}

.fpm-datos button:disabled{
  opacity:.45;
  cursor:not-allowed;
}

.fpm-datos-error{
  display:flex;
  align-items:center;
  gap:10px;
  background:#713F12;
  color:#FDE68A;
  padding:13px;
  border-radius:10px;
  font-size:13px;
}

.fpm-busqueda{
  display:flex;
  align-items:center;
  gap:10px;
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:12px;
  padding:0 13px;
  color:var(--muted);
}

.fpm-busqueda input{
  width:100%;
  min-width:0;
  padding:14px 0;
  background:none;
  color:var(--texto);
  border:0;
  outline:0;
  font-size:16px;
}

.fpm-busqueda:focus-within{
  border-color:var(--marca);
}

.fpm-filtros{
  display:flex;
  flex-wrap:wrap;
  gap:7px;
}

.fpm-filtros button{
  background:var(--superficie);
  color:var(--texto);
  border:1px solid var(--linea);
  border-radius:20px;
  padding:9px 13px;
  font-size:12px;
}

.fpm-filtros button.seleccionado{
  color:var(--marca);
  border-color:var(--marca);
  background:#14B8A612;
  font-weight:700;
}

.fpm-datos-estado{
  color:var(--muted);
  font-size:13px;
}

.fpm-negocios{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:14px;
}

.fpm-negocio{
  display:grid;
  gap:15px;
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:15px;
  padding:16px;
  min-width:0;
}

.fpm-negocio-cabecera{
  display:flex;
  align-items:center;
  gap:10px;
}

.fpm-negocio-icono{
  color:var(--marca);
  background:#14B8A612;
  border-radius:12px;
  display:grid;
  place-items:center;
  width:44px;
  height:44px;
  flex-shrink:0;
}

.fpm-negocio-nombre{
  flex:1;
  min-width:0;
}

.fpm-negocio-nombre h3{
  margin:0 0 5px;
  font-size:16px;
  overflow-wrap:anywhere;
}

.fpm-negocio-nombre small{
  color:var(--muted);
  font-size:12px;
}

.fpm-badge{
  font-size:10px;
  font-weight:700;
  padding:6px 8px;
  border-radius:15px;
  max-width:115px;
  overflow-wrap:anywhere;
}

.fpm-badge.verde{
  background:#14532D;
  color:#BBF7D0;
}

.fpm-badge.gris{
  background:var(--fondo);
  color:var(--muted);
  border:1px solid var(--linea);
}

.fpm-negocio-detalles{
  border-top:1px solid var(--linea);
  padding-top:13px;
  display:grid;
  gap:10px;
}

.fpm-negocio-detalles>div{
  display:flex;
  gap:10px;
  justify-content:space-between;
  align-items:center;
  font-size:13px;
}

.fpm-negocio-detalles span{
  color:var(--muted);
}

.fpm-negocio-detalles strong{
  text-align:right;
  overflow-wrap:anywhere;
}

.fpm-vitalicia{
  color:#F5B942;
}

.fpm-vacio{
  background:var(--superficie);
  border:1px solid var(--linea);
  padding:30px 16px;
  border-radius:14px;
  display:grid;
  justify-items:center;
  color:var(--muted);
  gap:12px;
  text-align:center;
}

.fpm-paginacion{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:15px;
  font-size:13px;
}

.fpm-paginacion button{
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:8px;
  color:var(--texto);
  padding:7px;
}

.fpm-privacidad{
  display:flex;
  align-items:center;
  gap:10px;
  color:var(--muted);
  font-size:12px;
  line-height:1.5;
}

.fpm-privacidad svg{
  color:var(--marca);
  flex-shrink:0;
}

@media(max-width:900px){
  .fpm-negocios{
    grid-template-columns:1fr;
  }
}
`;
