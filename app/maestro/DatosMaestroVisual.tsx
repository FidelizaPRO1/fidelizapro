
"use client";

// FidelizaPRO
// FP-24.2.3.4.3.2
// Directorio, ficha y gestion administrativa.

import {
  useEffect,
  useState,
} from "react";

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
  ArrowLeft,
  Crown,
  LockKeyhole,
  Globe,
  Eye,
} from "lucide-react";

import {
  consultarIndicadoresMaestro,
  consultarNegociosMaestro,
} from "./AccionesDatosMaestro";

import {
  consultarFichaNegocioMaestro,
} from "./AccionesFichaNegocioMaestro";

import GestionNegocioMaestro
  from "./GestionNegocioMaestro";

// ============================================
// TIPOS
// ============================================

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

type Ficha = Extract<
  Awaited<ReturnType<typeof consultarFichaNegocioMaestro>>,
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

  const d = new Date(valor);

  if (!Number.isFinite(d.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    LOCALES[idioma],
    {
      dateStyle: "medium",
      timeZone: "America/Bogota",
    }
  ).format(d);
}

function nombrePais(
  codigo: string | null,
  idioma: Idioma
) {
  if (!codigo) return "—";

  try {
    return new Intl.DisplayNames(
      [LOCALES[idioma]],
      { type: "region" }
    ).of(codigo) ?? codigo;
  } catch {
    return codigo;
  }
}

// ============================================
// ACTUALIZACION AUTOMATICA
// ============================================

function useActualizacion() {
  const [version, setVersion] = useState(0);

  useEffect(() => {

    function actualizarVisible() {
      if (
        document.visibilityState === "visible"
      ) {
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

// ============================================
// DICCIONARIOS
// ============================================

const PLANES: Record<string, string> = {

  monthly:
    "Mensual|Monthly|Mensal|Mensuel|Mensile",

  annual:
    "Anual|Annual|Anual|Annuel|Annuale",

  lifetime:
    "Vitalicia|Lifetime|Vitalícia|À vie|A vita",

  none:
    "Sin plan|No plan|Sem plano|Sans offre|Senza piano",

  unrecognized:
    "Por verificar|To verify|A verificar|À vérifier|Da verificare",

};

const ESTADOS: Record<string, string> = {

  active:
    "Activo|Active|Ativo|Actif|Attivo",

  inactive:
    "Inactivo|Inactive|Inativo|Inactif|Inattivo",

  suspended:
    "Suspendido|Suspended|Suspenso|Suspendu|Sospeso",

  pending:
    "Pendiente|Pending|Pendente|En attente|In attesa",

  cancelled:
    "Cancelado|Cancelled|Cancelado|Annulé|Annullato",

  past_due:
    "Pago pendiente|Overdue|Em atraso|Impayé|Scaduto",

  expired:
    "Vencido|Expired|Expirado|Expiré|Scaduto",

  no_membership:
    "Sin membresía|No membership|Sem assinatura|Sans abonnement|Senza abbonamento",

  configuration_required:
    "Por configurar|Setup required|Configuração necessária|À configurer|Da configurare",

};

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
// INDICADORES MAESTROS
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

        <div
          className="fpm-datos-error"
          role="alert"
        >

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
                      "Integraciones pendientes|Integrations pending|Integrações pendentes|Intégrations en attente|Integrazioni in attesa"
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
// FILTROS
// ============================================

const FILTROS: {
  valor: Filtro;
  titulo: string;
}[] = [

  {
    valor: "all",
    titulo:
      "Todos|All|Todos|Tous|Tutti",
  },

  {
    valor: "active",
    titulo:
      "Activos|Active|Ativos|Actifs|Attivi",
  },

  {
    valor: "inactive",
    titulo:
      "No activos|Inactive|Inativos|Inactifs|Inattivi",
  },

  {
    valor: "monthly",
    titulo:
      "Mensual|Monthly|Mensal|Mensuel|Mensile",
  },

  {
    valor: "annual",
    titulo:
      "Anual|Annual|Anual|Annuel|Annuale",
  },

  {
    valor: "lifetime",
    titulo:
      "Vitalicio|Lifetime|Vitalício|À vie|A vita",
  },

  {
    valor: "renewals",
    titulo:
      "Próximas renovaciones|Upcoming renewals|Próximas renovações|Renouvellements|Prossimi rinnovi",
  },

];

// ============================================
// FILAS DE INFORMACION ADMINISTRATIVA
// ============================================

function FilaFicha({
  titulo,
  valor,
}: {
  titulo: string;
  valor: string;
}) {

  return (

    <div className="fpm-ficha-fila">

      <span>{titulo}</span>

      <strong>{valor}</strong>

    </div>

  );

}

// ============================================
// FICHA ADMINISTRATIVA DEL NEGOCIO
// ============================================

function FichaNegocioMaestro({
  negocioId,
  idioma,
  volver,
}: {
  negocioId: string;
  idioma: Idioma;
  volver: () => void;
}) {

  const [datos, setDatos] =
    useState<Ficha | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState(false);

  const [version, setVersion] =
    useState(0);

  const t = (s: string) =>
    traducir(s, idioma);

  // La ficha se actualiza al abrirla,
  // manualmente y al finalizar una operacion.
  // No se interrumpe la confirmacion administrativa
  // mediante recargas periodicas.

  function actualizarFicha() {

    setCargando(true);

    setError(false);

    setVersion((v) => v + 1);

  }

  useEffect(() => {

    let cancelado = false;

    setError(false);

    setCargando(true);

    consultarFichaNegocioMaestro(
      negocioId
    )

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

  }, [negocioId, version]);

  const noAplica = t(

    "No aplica|Not applicable|Não se aplica|Sans objet|Non applicabile"

  );

  const protegido = t(

    "Protegido|Protected|Protegido|Protégé|Protetto"

  );

  return (

    <section className="fpm-ficha">

      <div className="fpm-ficha-navegacion">

        <button
          type="button"
          className="fpm-volver"
          onClick={volver}
        >

          <ArrowLeft size={19} />

          {t(
            "Volver al directorio|Back to directory|Voltar ao diretório|Retour à l’annuaire|Torna all’elenco"
          )}

        </button>

        <button
          type="button"
          className="fpm-actualizar"
          onClick={actualizarFicha}
          disabled={cargando}
          aria-label={t(
            "Actualizar|Refresh|Atualizar|Actualiser|Aggiorna"
          )}
        >

          <RefreshCw size={18} />

        </button>

      </div>

      {cargando && !datos && (

        <div
          className="fpm-vacio"
          role="status"
        >

          <Building2 size={30} />

          {t(
            "Consultando ficha administrativa...|Loading business details...|Consultando ficha...|Chargement de la fiche...|Caricamento della scheda..."
          )}

        </div>

      )}

      {cargando && datos && (

        <div
          className="fpm-datos-estado"
          role="status"
        >

          {t(
            "Actualizando información...|Updating information...|Atualizando informações...|Actualisation...|Aggiornamento informazioni..."
          )}

        </div>

      )}

      {error && (

        <div
          className="fpm-datos-error"
          role="alert"
        >

          <AlertCircle size={20} />

          {t(
            "No fue posible consultar la ficha. Actualiza o revisa tu sesión maestra.|Unable to retrieve details. Refresh or check your master session.|Não foi possível consultar a ficha. Atualize ou verifique a sessão.|Impossible de consulter la fiche. Vérifiez votre session.|Impossibile consultare la scheda. Verifica la sessione."
          )}

        </div>

      )}

      {datos && (

        <>

          {/* IDENTIDAD DEL NEGOCIO */}

          <div className="fpm-ficha-identidad">

            <div className="fpm-ficha-logo">

              <Building2 size={32} />

            </div>

            <div className="fpm-ficha-nombre">

              <h2>{datos.nombre}</h2>

              <span>

                {nombrePais(datos.pais, idioma)}

              </span>

            </div>

            <span
              className={
                datos.activo
                  ? "fpm-badge verde"
                  : "fpm-badge gris"
              }
            >

              {t(
                ESTADOS[datos.estado] ??
                ESTADOS.inactive
              )}

            </span>

          </div>

          {/* MEMBRESIA */}

          <div
            className={
              datos.vitalicio
                ? "fpm-ficha-plan vitalicio"
                : "fpm-ficha-plan"
            }
          >

            {datos.vitalicio

              ? <Crown size={30} />

              : <CreditCard size={30} />}

            <div>

              <small>

                {t(
                  "Membresía del negocio|Business membership|Assinatura da empresa|Abonnement|Abbonamento"
                )}

              </small>

              <h3>

                {t(
                  PLANES[datos.plan] ??
                  PLANES.unrecognized
                )}

              </h3>

              {datos.vitalicio && (

                <p>

                  {t(
                    "Sin vencimiento ni renovación periódica|No expiration or recurring renewal|Sem vencimento ou renovação periódica|Sans expiration ni renouvellement périodique|Senza scadenza o rinnovo periodico"
                  )}

                </p>

              )}

            </div>

          </div>

          {/* INFORMACION ADMINISTRATIVA */}

          <div className="fpm-ficha-grid">

            <article className="fpm-ficha-caja">

              <h3>

                <Building2 size={21} />

                {t(
                  "Información administrativa|Administrative information|Informações administrativas|Informations administratives|Informazioni amministrative"
                )}

              </h3>

              <FilaFicha

                titulo={t(
                  "Categoría|Category|Categoria|Catégorie|Categoria"
                )}

                valor={datos.categoria ?? "—"}

              />

              <FilaFicha

                titulo={t(
                  "País|Country|País|Pays|Paese"
                )}

                valor={nombrePais(
                  datos.pais,
                  idioma
                )}

              />

              <FilaFicha

                titulo={t(
                  "Fecha de registro|Registration date|Data de cadastro|Date d’inscription|Data di registrazione"
                )}

                valor={fecha(
                  datos.fechaRegistro,
                  idioma
                )}

              />

              <FilaFicha

                titulo={t(
                  "Moneda|Currency|Moeda|Devise|Valuta"
                )}

                valor={datos.moneda ?? "—"}

              />

              <FilaFicha

                titulo={t(
                  "Zona horaria|Time zone|Fuso horário|Fuseau horaire|Fuso orario"
                )}

                valor={datos.zonaHoraria ?? "—"}

              />

              <FilaFicha

                titulo={t(
                  "Estado del negocio|Business status|Estado da empresa|État de l’entreprise|Stato azienda"
                )}

                valor={

                  datos.habilitado

                    ? t(
                        "Habilitado|Enabled|Habilitado|Activé|Abilitato"
                      )

                    : t(
                        "Deshabilitado|Disabled|Desabilitado|Désactivé|Disabilitato"
                      )

                }

              />

            </article>

            {/* MEMBRESIA Y VIGENCIA */}

            <article className="fpm-ficha-caja">

              <h3>

                <CalendarClock size={21} />

                {t(
                  "Membresía y vigencia|Membership and validity|Assinatura e validade|Abonnement et validité|Abbonamento e validità"
                )}

              </h3>

              <FilaFicha

                titulo={t(
                  "Plan contratado|Selected plan|Plano contratado|Offre souscrite|Piano sottoscritto"
                )}

                valor={t(
                  PLANES[datos.plan] ??
                  PLANES.unrecognized
                )}

              />

              <FilaFicha

                titulo={t(
                  "Estado|Status|Estado|État|Stato"
                )}

                valor={t(
                  ESTADOS[datos.estado] ??
                  ESTADOS.inactive
                )}

              />

              <FilaFicha

                titulo={t(
                  "Inicio del periodo|Period start|Início do período|Début de période|Inizio periodo"
                )}

                valor={
                  datos.vitalicio
                    ? noAplica
                    : fecha(
                        datos.inicioPeriodo,
                        idioma
                      )
                }

              />

              <FilaFicha

                titulo={t(
                  "Vencimiento|Expiration|Vencimento|Expiration|Scadenza"
                )}

                valor={

                  datos.vitalicio

                    ? t(
                        "Sin vencimiento|No expiration|Sem vencimento|Sans expiration|Senza scadenza"
                      )

                    : fecha(
                        datos.vencimiento,
                        idioma
                      )

                }

              />

              <FilaFicha

                titulo={t(
                  "Plan recurrente|Recurring plan|Plano recorrente|Offre récurrente|Piano ricorrente"
                )}

                valor={

                  datos.planRecurrente

                    ? t("Sí|Yes|Sim|Oui|Sì")

                    : t("No|No|Não|Non|No")

                }

              />

              {datos.vitalicio && (

                <div className="fpm-ficha-aviso">

                  <Crown size={18} />

                  {t(
                    "Beneficios correspondientes al plan anual.|Benefits corresponding to the annual plan.|Benefícios do plano anual.|Avantages de l’offre annuelle.|Vantaggi del piano annuale."
                  )}

                </div>

              )}

            </article>

            {/* PAGOS */}

            <article className="fpm-ficha-caja">

              <h3>

                <Wallet size={21} />

                {t(
                  "Información de pagos|Payment information|Informações de pagamento|Informations de paiement|Informazioni sui pagamenti"
                )}

              </h3>

              <FilaFicha

                titulo={t(
                  "Canal de pago|Payment channel|Canal de pagamento|Canal de paiement|Canale di pagamento"
                )}

                valor={

                  datos.vitalicio

                    ? noAplica

                    : t(
                        "Sin verificar|Unverified|Não verificado|Non vérifié|Non verificato"
                      )

                }

              />

              {!datos.vitalicio && (

                <div className="fpm-ficha-aviso">

                  <Globe size={18} />

                  {t(
                    "Integraciones de ventas pendientes de conexión.|Sales integrations awaiting connection.|Integrações de vendas pendentes.|Intégrations commerciales en attente.|Integrazioni di vendita in attesa."
                  )}

                </div>

              )}

            </article>

            {/* PRIVACIDAD */}

            <article className="fpm-ficha-caja">

              <h3>

                <ShieldCheck size={21} />

                {t(
                  "Privacidad comercial|Business privacy|Privacidade comercial|Confidentialité commerciale|Privacy commerciale"
                )}

              </h3>

              {[

                "Contactos de clientes|Customer contacts|Contatos de clientes|Contacts clients|Contatti clienti",

                "Ventas del negocio|Business sales|Vendas da empresa|Ventes de l’entreprise|Vendite aziendali",

                "Información CRM|CRM information|Informações CRM|Informations CRM|Informazioni CRM",

                "Exportación de contactos|Contact export|Exportação de contatos|Exportation des contacts|Esportazione contatti",

              ].map((item) => (

                <div
                  className="fpm-ficha-privado"
                  key={item}
                >

                  <span>{t(item)}</span>

                  <strong>

                    <LockKeyhole size={14} />

                    {protegido}

                  </strong>

                </div>

              ))}

            </article>

          </div>

          {/* =====================================
              GESTION ADMINISTRATIVA E HISTORIAL
              FP-24.2.3.4.3.2
              ===================================== */}

          <GestionNegocioMaestro

            key={
              datos.id + ":" +
              String(datos.habilitado)
            }

            negocioId={datos.id}

            nombre={datos.nombre}

            habilitado={datos.habilitado}

            vitalicio={datos.vitalicio}

            idioma={idioma}

            actualizarFicha={actualizarFicha}

            actualizando={cargando}

          />

          <div className="fpm-privacidad">

            <ShieldCheck size={19} />

            <span>

              {t(
                "Acceso administrativo limitado. Información comercial privada protegida.|Limited administrative access. Private business information protected.|Acesso administrativo limitado. Informações comerciais privadas protegidas.|Accès administratif limité. Informations commerciales privées protégées.|Accesso amministrativo limitato. Informazioni commerciali private protette."
              )}

            </span>

          </div>

          <small className="fpm-datos-estado">

            {t(
              "Consulta actualizada|Last update|Consulta atualizada|Dernière mise à jour|Ultimo aggiornamento"
            )}:{" "}

            {fecha(datos.fechaConsulta, idioma)}

          </small>

        </>

      )}

      <style>{CSS}</style>

    </section>

  );

}

// ============================================
// DIRECTORIO DE NEGOCIOS
// ============================================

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

  const [fichaId, setFichaId] =
    useState<string | null>(null);

  const [version, actualizar] =
    useActualizacion();

  const t = (s: string) =>
    traducir(s, idioma);

  useEffect(() => {

    let cancelado = false;

    if (fichaId) return;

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

    fichaId,

  ]);

  if (fichaId) {

    return (

      <FichaNegocioMaestro

        key={fichaId}

        negocioId={fichaId}

        idioma={idioma}

        volver={() => {

          setDatos(null);

          setCargando(true);

          setFichaId(null);

        }}

      />

    );

  }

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

        <p
          className="fpm-datos-estado"
          role="status"
        >

          {t(
            "Consultando negocios...|Loading businesses...|Consultando empresas...|Chargement...|Caricamento..."
          )}

        </p>

      )}

      {error && (

        <div
          className="fpm-datos-error"
          role="alert"
        >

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
            )}:{" "}

            {numero(datos.total, idioma)}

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

                <button

                  type="button"

                  className="fpm-ver-ficha"

                  onClick={() =>
                    setFichaId(negocio.id)
                  }

                >

                  <Eye size={18} />

                  <span>

                    {t(
                      "Ver ficha administrativa|View administrative details|Ver ficha administrativa|Voir la fiche administrative|Visualizza scheda amministrativa"
                    )}

                  </span>

                  <ChevronRight size={18} />

                </button>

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

                aria-label={t(
                  "Anterior|Previous|Anterior|Précédent|Precedente"
                )}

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

                aria-label={t(
                  "Siguiente|Next|Próximo|Suivant|Successivo"
                )}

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

// ============================================
// ESTILOS FIDELIZAPRO
// ============================================

const CSS = `
.fpm-datos,
.fpm-ficha{
  display:grid;
  gap:14px;
  min-width:0;
}

.fpm-datos-cabecera,
.fpm-ficha-navegacion{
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
  cursor:pointer;
}

.fpm-datos button:disabled,
.fpm-ficha button:disabled{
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
  cursor:pointer;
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
  cursor:pointer;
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

.fpm-ver-ficha{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:9px;
  color:var(--marca);
  background:#14B8A612;
  border:1px solid var(--marca);
  padding:12px;
  border-radius:10px;
  font-size:13px;
  font-weight:700;
  cursor:pointer;
}

.fpm-ver-ficha span{
  flex:1;
}

.fpm-volver{
  display:flex;
  align-items:center;
  gap:8px;
  background:transparent;
  border:none;
  color:var(--marca);
  padding:10px 0;
  font-weight:700;
  cursor:pointer;
}

.fpm-ficha-identidad{
  display:flex;
  align-items:center;
  gap:15px;
  border:1px solid var(--linea);
  background:var(--superficie);
  padding:18px;
  border-radius:16px;
}

.fpm-ficha-logo{
  width:58px;
  height:58px;
  flex-shrink:0;
  border-radius:14px;
  background:#14B8A620;
  color:var(--marca);
  display:grid;
  place-items:center;
}

.fpm-ficha-nombre{
  flex:1;
  min-width:0;
}

.fpm-ficha-nombre h2{
  margin:0 0 5px;
  font-size:clamp(18px,3vw,24px);
  overflow-wrap:anywhere;
}

.fpm-ficha-nombre span{
  color:var(--muted);
  font-size:13px;
}

.fpm-ficha-plan{
  display:flex;
  align-items:center;
  gap:15px;
  border:1px solid var(--marca);
  background:#14B8A610;
  color:var(--marca);
  border-radius:15px;
  padding:18px;
}

.fpm-ficha-plan.vitalicio{
  border-color:#D4A43A;
  background:#F5B9420E;
  color:#D4A43A;
}

.fpm-ficha-plan svg{
  flex-shrink:0;
}

.fpm-ficha-plan h3{
  font-size:22px;
  margin:4px 0;
}

.fpm-ficha-plan p,
.fpm-ficha-plan small{
  color:var(--texto);
  font-size:12px;
  line-height:1.5;
  margin:0;
}

.fpm-ficha-grid{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:14px;
}

.fpm-ficha-caja{
  display:flex;
  flex-direction:column;
  gap:13px;
  background:var(--superficie);
  border:1px solid var(--linea);
  border-radius:15px;
  padding:18px;
  min-width:0;
}

.fpm-ficha-caja h3{
  display:flex;
  align-items:center;
  gap:10px;
  font-size:16px;
  margin:0;
  padding-bottom:14px;
  border-bottom:1px solid var(--linea);
}

.fpm-ficha-caja h3 svg{
  color:var(--marca);
  flex-shrink:0;
}

.fpm-ficha-fila{
  display:flex;
  justify-content:space-between;
  align-items:flex-start;
  gap:12px;
  padding:4px 0;
  font-size:13px;
}

.fpm-ficha-fila span{
  color:var(--muted);
}

.fpm-ficha-fila strong{
  text-align:right;
  overflow-wrap:anywhere;
  min-width:0;
}

.fpm-ficha-aviso{
  display:flex;
  align-items:center;
  gap:10px;
  background:#F5B94212;
  border:1px solid #F5B94250;
  border-radius:10px;
  padding:12px;
  color:var(--texto);
  font-size:12px;
  line-height:1.5;
}

.fpm-ficha-aviso svg{
  color:#D4A43A;
  flex-shrink:0;
}

.fpm-ficha-privado{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  font-size:12px;
}

.fpm-ficha-privado strong{
  display:flex;
  align-items:center;
  gap:5px;
  color:var(--marca);
  font-size:11px;
}

.fpm-ficha button:focus-visible,
.fpm-datos button:focus-visible{
  outline:2px solid var(--marca);
  outline-offset:3px;
}

@media(max-width:900px){

  .fpm-negocios,
  .fpm-ficha-grid{
    grid-template-columns:1fr;
  }

}

@media(max-width:480px){

  .fpm-ficha-identidad,
  .fpm-ficha-caja{
    padding:14px;
  }

  .fpm-ficha-logo{
    width:44px;
    height:44px;
  }

  .fpm-ficha-identidad{
    gap:10px;
  }

  .fpm-ficha-privado{
    flex-wrap:wrap;
  }

  .fpm-ver-ficha{
    min-height:46px;
  }

}
`;
