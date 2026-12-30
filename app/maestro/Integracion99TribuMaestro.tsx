"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CreditCard,
  ShieldCheck,
  CircleAlert,
  Settings2,
  Link2,
  History,
  LockKeyhole,
  Wallet,
  CalendarDays,
  ReceiptText,
  RefreshCw,
} from "lucide-react";

import {
  createMasterBrowserClient,
} from "@/lib/maestro/supabase-cliente";

type Idioma = 0 | 1 | 2 | 3 | 4;

type Vista =
  | "resumen"
  | "planes"
  | "historial"
  | "seguridad";

type Plan = {
  plan_code: "monthly" | "annual";
  external_product_ref: string | null;
  external_offer_ref: string | null;
  price_amount: number | null;
  currency_code: string | null;
  checkout_url: string | null;
  revision: number;
  status: string;
  updated_at: string;
};

type Datos = {
  owner_id: string;
  provider: string;
  connection_status: string;
  sales_enabled: boolean;
  activation_enabled: boolean;
  checkout_publication_enabled: boolean;
  read_only: boolean;
  history_connected: boolean;
  plans: Plan[];
};

type DiasHistorial = 7 | 30 | 90;

type EventoInterno = {
  id: string;
  provider: "99tribu";
  created_at: string;
  event_type: "NOTIFICATION_RECEIVED";
  status: "unverified";
  amount: null;
  currency: null;
  verified: false;
};

type DatosHistorial = {
  owner_id: string;
  provider: "99tribu";
  connection_status: "awaiting_authorization";
  history_connected: true;
  external_connected: false;
  sales_enabled: false;
  activation_enabled: false;
  verification_available: false;
  verified_payments: null;
  verified_revenue: null;
  internal_event_total: number;
  rows_total: number;
  window_truncated: boolean;
  days: DiasHistorial;
  page_size: number;
  offset: number;
  read_only: true;
  items: EventoInterno[];
};

function Historial99Tribu({
  idioma,
  supabase,
  ownerId,
  dias,
  offset,
  cambiarDias,
  cambiarOffset,
}: {
  idioma: Idioma;
  supabase: ReturnType<typeof createMasterBrowserClient>;
  ownerId: string;
  dias: DiasHistorial;
  offset: number;
  cambiarDias: (dias: DiasHistorial) => void;
  cambiarOffset: (offset: number) => void;
}) {
  const [revision, setRevision] = useState(0);
  const clave = ownerId + ":" + dias + ":" + offset + ":" + revision;
  const [resultado, setResultado] = useState<{
    clave: string;
    datos: DatosHistorial | null;
  } | null>(null);

  function t(texto: string) {
    const opciones = texto.split("|");
    return opciones[idioma] || opciones[0];
  }

  useEffect(() => {
    let vigente = true;
    setResultado(null);

    async function consultar() {
      try {
        const usuario = await supabase.auth.getUser();

        if (!vigente) return;

        if (usuario.error || usuario.data.user?.id !== ownerId) {
          throw new Error("Acceso no autorizado");
        }

        const respuesta = await supabase.rpc(
          "fp_master_tribu99_history_v1",
          { p_days: dias, p_offset: offset }
        );

        if (!vigente) return;

        const d = respuesta.data as DatosHistorial | null;

        if (
          respuesta.error ||
          !d ||
          d.owner_id !== ownerId ||
          d.provider !== "99tribu" ||
          d.connection_status !== "awaiting_authorization" ||
          d.history_connected !== true ||
          d.external_connected !== false ||
          d.sales_enabled !== false ||
          d.activation_enabled !== false ||
          d.verification_available !== false ||
          d.verified_payments !== null ||
          d.verified_revenue !== null ||
          d.read_only !== true ||
          d.days !== dias ||
          d.offset !== offset ||
          d.page_size !== 30 ||
          !Number.isSafeInteger(d.internal_event_total) ||
          d.internal_event_total < 0 ||
          d.internal_event_total > 5000 ||
          d.rows_total !== d.internal_event_total ||
          typeof d.window_truncated !== "boolean" ||
          !Array.isArray(d.items) ||
          d.items.length !== Math.min(30, Math.max(0, d.rows_total - offset)) ||
          d.items.some(
            (e) =>
              !e ||
              typeof e.id !== "string" ||
              e.id.length === 0 ||
              e.provider !== "99tribu" ||
              typeof e.created_at !== "string" ||
              !Number.isFinite(Date.parse(e.created_at)) ||
              e.event_type !== "NOTIFICATION_RECEIVED" ||
              e.status !== "unverified" ||
              e.amount !== null ||
              e.currency !== null ||
              e.verified !== false
          ) ||
          new Set(d.items.map((e) => e.id)).size !== d.items.length
        ) {
          throw new Error("Historial incompatible");
        }

        const verificacion = await supabase.auth.getUser();
        if (!vigente) return;
        if (verificacion.error || verificacion.data.user?.id !== ownerId) {
          throw new Error("Acceso no autorizado");
        }

        setResultado({ clave, datos: d });
      } catch {
        if (vigente) {
          setResultado({ clave, datos: null });
        }
      }
    }

    void consultar();

    return () => {
      vigente = false;
    };
  }, [supabase, ownerId, dias, offset, clave]);

  const actual = resultado?.clave === clave ? resultado : null;
  const datos = actual?.datos ?? null;
  const cargando = actual === null;
  const formatoFecha = new Intl.DateTimeFormat(
    ["es-CO", "en-US", "pt-BR", "fr-FR", "it-IT"][idioma],
    {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Bogota",
    }
  );

  return (
    <article className="fp99-card">
      <div className="fp99-titulo">
        <History size={23} />
        <div>
          <h3>
            {t("Historial interno de transacciones|Internal transaction history|Histórico interno de transações|Historique interne des transactions|Cronologia interna delle transazioni")}
          </h3>
          <p>
            {t("Solo registros internos de 99 Tribu. No acreditan pagos ni conceden membresías.|Internal 99 Tribu records only. They do not verify payments or grant memberships.|Somente registros internos da 99 Tribu. Não comprovam pagamentos nem concedem assinaturas.|Uniquement les enregistrements internes de 99 Tribu. Ils ne prouvent pas les paiements et n’accordent pas d’abonnements.|Solo registrazioni interne di 99 Tribu. Non attestano pagamenti né concedono abbonamenti.")}
          </p>
        </div>
      </div>
      <div className="fp99-filtros">
        <div role="group" aria-label={t("Periodo|Period|Período|Période|Periodo")} className="fp99-menu">
          {([7, 30, 90] as const).map((periodo) => (
            <button
              key={periodo}
              type="button"
              className={dias === periodo ? "activo" : ""}
              aria-pressed={dias === periodo}
              onClick={() => cambiarDias(periodo)}
            >
              {periodo} {t("días|days|dias|jours|giorni")}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="fp99-btn"
          disabled={cargando}
          onClick={() => setRevision((r) => r + 1)}
        >
          <RefreshCw size={16} />
          {t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}
        </button>
      </div>
      {cargando && (
        <p role="status">
          {t("Consultando historial protegido...|Loading protected history...|Consultando histórico protegido...|Chargement de l’historique protégé...|Caricamento cronologia protetta...")}
        </p>
      )}
      {!cargando && !datos && (
        <div className="fp99-error" role="alert">
          <CircleAlert size={20} />
          {t("Historial no disponible. Actualiza la consulta.|History unavailable. Refresh the query.|Histórico indisponível. Atualize a consulta.|Historique indisponible. Actualisez la consultation.|Cronologia non disponibile. Aggiorna la consultazione.")}
        </div>
      )}
      {datos && (
        <>
          <div className="fp99-fila">
            <span>
              {t("Eventos internos del periodo|Internal events in period|Eventos internos do período|Événements internes de la période|Eventi interni del periodo")}
            </span>
            <strong>{datos.internal_event_total}{datos.window_truncated ? "+" : ""}</strong>
          </div>
          <div className="fp99-fila">
            <span>{t("Pagos verificados|Verified payments|Pagamentos verificados|Paiements vérifiés|Pagamenti verificati")}</span>
            <span className="fp99-pendiente">
              {t("Verificación externa pendiente|External verification pending|Verificação externa pendente|Vérification externe en attente|Verifica esterna in attesa")}
            </span>
          </div>
          <div className="fp99-tabla-contenedor">
            <table>
              <thead>
                <tr>
                  {[
                    "Fecha (Bogotá)|Date (Bogotá)|Data (Bogotá)|Date (Bogotá)|Data (Bogotá)",
                    "Registro interno|Internal record|Registro interno|Enregistrement interne|Registrazione interna",
                    "Evento|Event|Evento|Événement|Evento",
                    "Estado|Status|Estado|État|Stato",
                  ].map((columna) => <th key={columna}>{t(columna)}</th>)}
                </tr>
              </thead>
              <tbody>
                {datos.items.map((evento) => (
                  <tr key={evento.id}>
                    <td>{formatoFecha.format(new Date(evento.created_at))}</td>
                    <td className="fp99-id">{evento.id}</td>
                    <td>{t("Notificación registrada|Recorded notification|Notificação registrada|Notification enregistrée|Notifica registrata")}</td>
                    <td>
                      <span className="fp99-pendiente">
                        {t("No verificado|Unverified|Não verificado|Non vérifié|Non verificato")}
                      </span>
                    </td>
                  </tr>
                ))}
                {datos.items.length === 0 && (
                  <tr>
                    <td colSpan={4}>
                      <div className="fp99-vacio">
                        <ReceiptText size={36} />
                        <strong>
                          {t(offset === 0
                            ? "Sin eventos internos en este periodo|No internal events in this period|Sem eventos internos neste período|Aucun événement interne pour cette période|Nessun evento interno in questo periodo"
                            : "Sin eventos en esta página|No events on this page|Sem eventos nesta página|Aucun événement sur cette page|Nessun evento in questa pagina")}
                        </strong>
                        <p>
                          {t("La conexión externa sigue pendiente.|External connection is still pending.|A conexão externa continua pendente.|La connexion externe reste en attente.|La connessione esterna è ancora in attesa.")}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {datos.window_truncated && (
            <p>{t("Consulta limitada a los 5.000 eventos más recientes del periodo.|Query limited to the 5,000 most recent events in the period.|Consulta limitada aos 5.000 eventos mais recentes do período.|Consultation limitée aux 5 000 événements les plus récents de la période.|Consultazione limitata ai 5.000 eventi più recenti del periodo.")}</p>
          )}
          {(offset > 0 || datos.rows_total > datos.page_size) && (
            <div className="fp99-filtros">
              <button type="button" className="fp99-btn" disabled={offset === 0} onClick={() => cambiarOffset(Math.max(0, offset - datos.page_size))}>
                {t("Anterior|Previous|Anterior|Précédent|Precedente")}
              </button>
              <small>{t("Página|Page|Página|Page|Pagina")} {Math.floor(offset / datos.page_size) + 1}</small>
              <button type="button" className="fp99-btn" disabled={offset + datos.page_size >= datos.rows_total} onClick={() => cambiarOffset(offset + datos.page_size)}>
                {t("Siguiente|Next|Próximo|Suivant|Successivo")}
              </button>
            </div>
          )}
        </>
      )}
    </article>
  );
}

// Vista privada de los canales comerciales. La consulta no concede
// acceso, no publica enlaces y no habilita el checkout.
type CanalComercial = {
  provider: "hotmart" | "99tribu";
  channel: "hotmart" | "99tribu";
  draft_url: string;
  published: false;
  plans: {
    plan_code: "monthly" | "annual";
    checkout_configured: boolean;
  }[];
};

type CanalesComerciales = {
  owner_id: string;
  read_only: true;
  publication_enabled: false;
  checkout_redirect_enabled: false;
  fallback_enabled: false;
  channels: CanalComercial[];
};

function CanalesComercialesMaestro({
  idioma,
  supabase,
  ownerId,
}: {
  idioma: Idioma;
  supabase: ReturnType<typeof createMasterBrowserClient>;
  ownerId: string;
}) {
  const [revision, setRevision] = useState(0);
  const clave = ownerId + ":" + revision;
  const [resultado, setResultado] = useState<{
    clave: string;
    datos: CanalesComerciales | null;
  } | null>(null);

  function t(texto: string) {
    const opciones = texto.split("|");
    return opciones[idioma] || opciones[0];
  }

  useEffect(() => {
    let vigente = true;
    setResultado(null);

    async function consultar() {
      try {
        const usuario = await supabase.auth.getUser();

        if (!vigente) return;

        if (usuario.error || usuario.data.user?.id !== ownerId) {
          throw new Error("Acceso no autorizado");
        }

        const respuesta = await supabase.rpc(
          "fp_master_commercial_channels_v1"
        );

        if (!vigente) return;

        const d = respuesta.data as CanalesComerciales | null;

        if (
          respuesta.error ||
          !d ||
          d.owner_id !== ownerId ||
          d.read_only !== true ||
          d.publication_enabled !== false ||
          d.checkout_redirect_enabled !== false ||
          d.fallback_enabled !== false ||
          !Array.isArray(d.channels) ||
          d.channels.length !== 2 ||
          d.channels.some(
            (c) =>
              !c ||
              (c.provider !== "hotmart" && c.provider !== "99tribu") ||
              c.channel !== c.provider ||
              c.draft_url !==
                "https://fidelizapro.vercel.app/?canal=" + c.provider ||
              c.published !== false ||
              !Array.isArray(c.plans) ||
              c.plans.length !== 2 ||
              c.plans.some(
                (p) =>
                  !p ||
                  (p.plan_code !== "monthly" && p.plan_code !== "annual") ||
                  typeof p.checkout_configured !== "boolean" ||
                  (c.provider === "99tribu" && p.checkout_configured !== false)
              ) ||
              new Set(c.plans.map((p) => p.plan_code)).size !== 2
          ) ||
          new Set(d.channels.map((c) => c.provider)).size !== 2
        ) {
          throw new Error("Configuracion de canales incompatible");
        }

        const verificacion = await supabase.auth.getUser();

        if (!vigente) return;

        if (verificacion.error || verificacion.data.user?.id !== ownerId) {
          throw new Error("Acceso no autorizado");
        }

        setResultado({ clave, datos: d });
      } catch {
        if (vigente) {
          setResultado({ clave, datos: null });
        }
      }
    }

    void consultar();

    return () => {
      vigente = false;
    };
  }, [supabase, ownerId, clave]);

  const actual = resultado?.clave === clave ? resultado : null;
  const datos = actual?.datos ?? null;
  const cargando = actual === null;

  return (
    <article className="fp99-card">
      <div className="fp99-header">
        <div className="fp99-titulo">
          <Link2 size={24} />
          <div>
            <h3>{t("Canales comerciales|Sales channels|Canais comerciais|Canaux commerciaux|Canali commerciali")}</h3>
            <p>{t("Una página comercial con canales independientes.|One sales page with independent channels.|Uma página comercial com canais independentes.|Une page commerciale avec des canaux indépendants.|Una pagina commerciale con canali indipendenti.")}</p>
          </div>
        </div>
        <button
          type="button"
          className="fp99-btn"
          disabled={cargando}
          onClick={() => setRevision((r) => r + 1)}
        >
          <RefreshCw size={17} />
          {t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}
        </button>
      </div>

      {cargando && (
        <p role="status">{t("Consultando canales protegidos...|Loading protected channels...|Consultando canais protegidos...|Chargement des canaux protégés...|Caricamento canali protetti...")}</p>
      )}

      {!cargando && !datos && (
        <div className="fp99-error" role="alert">
          <CircleAlert size={20} />
          {t("Canales no disponibles. Actualiza la consulta.|Channels unavailable. Refresh the query.|Canais indisponíveis. Atualize a consulta.|Canaux indisponibles. Actualisez la consultation.|Canali non disponibili. Aggiorna la consultazione.")}
        </div>
      )}

      {datos && (
        <>
          <div className="fp99-aviso">
            <LockKeyhole size={22} />
            <div>
              <strong>{t("Enlaces en borrador: no compartir|Draft links: do not share|Links em rascunho: não compartilhar|Liens en brouillon : ne pas partager|Link in bozza: non condividere")}</strong>
              <p>{t("Todavía no dirigen a un checkout. La publicación comercial y la redirección no están habilitadas.|These do not yet route to a checkout. Commercial publication and redirection are not enabled.|Ainda não direcionam a um checkout. A publicação comercial e o redirecionamento não estão habilitados.|Ils ne redirigent pas encore vers un paiement. La publication commerciale et la redirection ne sont pas activées.|Non reindirizzano ancora al pagamento. La pubblicazione commerciale e il reindirizzamento non sono abilitati.")}</p>
            </div>
          </div>
          <div className="fp99-planes">
            {(["hotmart", "99tribu"] as const).map((proveedor) => {
              const canal = datos.channels.find((c) => c.provider === proveedor);

              if (!canal) return null;

              const nombre = proveedor === "hotmart" ? "Hotmart" : "99 Tribu";

              return (
                <section className="fp99-card fp99-canal" key={proveedor}>
                  <div className="fp99-header">
                    <div className="fp99-titulo">
                      <CreditCard size={22} />
                      <h3>{nombre}</h3>
                    </div>
                    <span className="fp99-pendiente">
                      {t("No publicado|Not published|Não publicado|Non publié|Non pubblicato")}
                    </span>
                  </div>
                  <label>
                    {t("Enlace comercial previsto|Planned sales link|Link comercial previsto|Lien commercial prévu|Link commerciale previsto")}
                    <input
                      type="text"
                      value={canal.draft_url}
                      readOnly
                      spellCheck={false}
                      aria-label={nombre + " — " + t("Enlace en borrador|Draft link|Link em rascunho|Lien en brouillon|Link in bozza")}
                    />
                  </label>
                  {canal.plans.map((plan) => (
                    <div className="fp99-fila" key={plan.plan_code}>
                      <span>
                        {plan.plan_code === "monthly"
                          ? t("Mensual|Monthly|Mensal|Mensuel|Mensile")
                          : t("Anual|Annual|Anual|Annuel|Annuale")}
                      </span>
                      <span className={plan.checkout_configured ? "fp99-listo" : "fp99-pendiente"}>
                        {plan.checkout_configured
                          ? t("Enlace de pago registrado|Payment link recorded|Link de pagamento registrado|Lien de paiement enregistré|Link di pagamento registrato")
                          : t("Enlace de pago pendiente|Payment link pending|Link de pagamento pendente|Lien de paiement en attente|Link di pagamento in attesa")}
                      </span>
                    </div>
                  ))}
                  <button className="fp99-btn" type="button" disabled>
                    <LockKeyhole size={16} />
                    {t("Publicación deshabilitada|Publishing disabled|Publicação desativada|Publication désactivée|Pubblicazione disabilitata")}
                  </button>
                </section>
              );
            })}
          </div>
          <p>{t("Un enlace registrado no significa que las ventas estén activas ni que el pago esté verificado. El canal no autoriza membresías.|A recorded link does not mean sales are active or payments are verified. The channel does not authorize memberships.|Um link registrado não significa vendas ativas nem pagamentos verificados. O canal não autoriza assinaturas.|Un lien enregistré ne signifie pas que les ventes sont actives ni les paiements vérifiés. Le canal n’autorise pas les abonnements.|Un link registrato non significa che le vendite siano attive o i pagamenti verificati. Il canale non autorizza abbonamenti.")}</p>
        </>
      )}
    </article>
  );
}

export default function Integracion99TribuMaestro({
  idioma = 0,
}: {
  idioma?: Idioma;
}) {
  const [vista, setVista] =
    useState<Vista>("resumen");

  const [diasHistorial, setDiasHistorial] = useState<DiasHistorial>(30);
  const [offsetHistorial, setOffsetHistorial] = useState(0);

  const [supabase] = useState(
    () => createMasterBrowserClient()
  );

  const [datos, setDatos] =
    useState<Datos | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  const secuencia = useRef(0);
  const cuenta = useRef("");

  function t(texto: string) {
    const opciones = texto.split("|");
    return opciones[idioma] || opciones[0];
  }

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;

    setCargando(true);
    setDatos(null);
    setError(false);

    try {
      const usuario = await supabase.auth.getUser();

      if (
        usuario.error ||
        !usuario.data.user ||
        (
          cuenta.current &&
          cuenta.current !== usuario.data.user.id
        )
      ) {
        throw new Error("Acceso no autorizado");
      }

      if (turno !== secuencia.current) return;

      cuenta.current = usuario.data.user.id;

      const respuesta = await supabase.rpc(
        "fp_master_tribu99_overview_v1"
      );

      if (turno !== secuencia.current) return;

      const d = respuesta.data as Datos | null;

      if (
        respuesta.error ||
        !d ||
        d.owner_id !== cuenta.current ||
        d.provider !== "99tribu" ||
        d.connection_status !== "awaiting_authorization" ||
        d.sales_enabled !== false ||
        d.activation_enabled !== false ||
        d.checkout_publication_enabled !== false ||
        d.read_only !== true ||
        d.history_connected !== false ||
        !Array.isArray(d.plans) ||
        d.plans.length !== 2
      ) {
        throw new Error("Configuracion incompatible");
      }

      const codigos = new Set(
        d.plans.map((p) => p.plan_code)
      );

      if (
        !codigos.has("monthly") ||
        !codigos.has("annual") ||
        d.plans.some(
          (p) =>
            p.external_product_ref !== null ||
            p.external_offer_ref !== null ||
            p.price_amount !== null ||
            p.currency_code !== null ||
            p.checkout_url !== null ||
            p.status !== "unconfigured" ||
            !Number.isInteger(p.revision) ||
            p.revision < 1
        )
      ) {
        throw new Error("Catalogo incompatible");
      }

      setDatos(d);

    } catch {
      if (turno === secuencia.current) {
        setDatos(null);
        setError(true);
      }
    } finally {
      if (turno === secuencia.current) {
        setCargando(false);
      }
    }
  }, [supabase]);

  useEffect(() => {
    void cargar();

    const refrescar = () => {
      if (document.visibilityState === "visible") {
        void cargar();
      }
    };

    const timer = window.setInterval(
      refrescar,
      60000
    );

    document.addEventListener(
      "visibilitychange",
      refrescar
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (
          evento === "SIGNED_OUT" ||
          (
            cuenta.current &&
            sesion?.user?.id &&
            sesion.user.id !== cuenta.current
          )
        ) {
          secuencia.current++;
          setDatos(null);
          setCargando(false);
          setError(true);
        }
      }
    );

    return () => {
      secuencia.current++;
      window.clearInterval(timer);
      document.removeEventListener(
        "visibilitychange",
        refrescar
      );
      subscription.unsubscribe();
    };
  }, [cargar, supabase]);

  const pestañas = [
    {
      id: "resumen",
      icono: CreditCard,
      titulo: "Resumen|Overview|Resumo|Résumé|Riepilogo",
    },
    {
      id: "planes",
      icono: Link2,
      titulo: "Planes y enlaces|Plans and links|Planos e links|Offres et liens|Piani e link",
    },
    {
      id: "historial",
      icono: History,
      titulo: "Historial|History|Histórico|Historique|Cronologia",
    },
    {
      id: "seguridad",
      icono: ShieldCheck,
      titulo: "Seguridad|Security|Segurança|Sécurité|Sicurezza",
    },
  ] as const;

  const indicadores = [
    {
      icono: Wallet,
      titulo: "Ventas verificadas|Verified sales|Vendas verificadas|Ventes vérifiées|Vendite verificate",
    },
    {
      icono: CreditCard,
      titulo: "Suscripciones|Subscriptions|Assinaturas|Abonnements|Abbonamenti",
    },
    {
      icono: CalendarDays,
      titulo: "Renovaciones|Renewals|Renovações|Renouvellements|Rinnovi",
    },
    {
      icono: ReceiptText,
      titulo: "Reembolsos|Refunds|Reembolsos|Remboursements|Rimborsi",
    },
  ];

  const requisitos = [
    "Autorización del proveedor|Provider authorization|Autorização do provedor|Autorisation du fournisseur|Autorizzazione del fornitore",
    "Documentación técnica|Technical documentation|Documentação técnica|Documentation technique|Documentazione tecnica",
    "Credenciales protegidas|Protected credentials|Credenciais protegidas|Identifiants protégés|Credenziali protette",
    "Verificación de pagos|Payment verification|Verificação de pagamentos|Vérification des paiements|Verifica dei pagamenti",
    "Control de renovaciones|Renewal control|Controle de renovações|Contrôle des renouvellements|Controllo dei rinnovi",
    "Protección contra duplicados|Duplicate protection|Proteção contra duplicados|Protection contre les doublons|Protezione dai duplicati",
    "Activación comercial autorizada|Authorized commercial activation|Ativação comercial autorizada|Activation commerciale autorisée|Attivazione commerciale autorizzata",
  ];

  const pendiente = t(
    "Pendiente|Pending|Pendente|En attente|In attesa"
  );

  const deshabilitado = t(
    "Deshabilitado|Disabled|Desativado|Désactivé|Disabilitato"
  );

  return (
    <section className="fp99">

      <header className="fp99-header">

        <div className="fp99-titulo">
          <CreditCard size={30} />

          <div>
            <h2>99 Tribu</h2>

            <p>
              {t(
                "Integración independiente de ventas|Independent sales integration|Integração independente de vendas|Intégration indépendante des ventes|Integrazione indipendente delle vendite"
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="fp99-btn"
          onClick={() => void cargar()}
          disabled={cargando}
        >
          <RefreshCw size={17} />

          {t(
            "Actualizar|Refresh|Atualizar|Actualiser|Aggiorna"
          )}
        </button>

      </header>

      {cargando && (
        <div className="fp99-card" role="status">
          {t(
            "Consultando configuración protegida...|Loading protected configuration...|Consultando configuração protegida...|Chargement de la configuration protégée...|Caricamento configurazione protetta..."
          )}
        </div>
      )}

      {!cargando && error && (
        <div className="fp99-error" role="alert">

          <CircleAlert size={22} />

          <div>
            <strong>
              {t(
                "Configuración no disponible|Configuration unavailable|Configuração indisponível|Configuration indisponible|Configurazione non disponibile"
              )}
            </strong>

            <p>
              {t(
                "Verifica el acceso administrativo y actualiza la consulta.|Verify administrative access and refresh.|Verifique o acesso administrativo e atualize.|Vérifiez l’accès administratif et actualisez.|Verifica l’accesso amministrativo e aggiorna."
              )}
            </p>
          </div>

        </div>
      )}

      {!cargando && !error && datos && (
        <>

          <div className="fp99-aviso">

            <ShieldCheck size={23} />

            <div>
              <strong>
                {t(
                  "Configuración interna protegida|Protected internal configuration|Configuração interna protegida|Configuration interne protégée|Configurazione interna protetta"
                )}
              </strong>

              <p>
                {t(
                  "Datos consultados desde FidelizaPRO. La conexión externa y la activación comercial permanecen bloqueadas.|Data loaded from FidelizaPRO. External connection and commercial activation remain blocked.|Dados consultados no FidelizaPRO. A conexão externa e a ativação comercial permanecem bloqueadas.|Données consultées dans FidelizaPRO. La connexion externe et l’activation commerciale restent bloquées.|Dati consultati da FidelizaPRO. Connessione esterna e attivazione commerciale restano bloccate."
                )}
              </p>
            </div>

          </div>

          <nav className="fp99-menu">

            {pestañas.map((item) => {
              const Icono = item.icono;

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={vista === item.id}
                  className={
                    vista === item.id ? "activo" : ""
                  }
                  onClick={() => setVista(item.id)}
                >
                  <Icono size={18} />

                  {t(item.titulo)}
                </button>
              );
            })}

          </nav>

          {vista === "resumen" && (
            <>

              <div className="fp99-indicadores">

                {indicadores.map((indicador) => {
                  const Icono = indicador.icono;

                  return (
                    <article
                      className="fp99-card fp99-indicador"
                      key={indicador.titulo}
                    >
                      <Icono size={25} />

                      <strong>—</strong>

                      <span>{t(indicador.titulo)}</span>

                      <small>
                        {t(
                          "Verificación externa pendiente|External verification pending|Verificação externa pendente|Vérification externe en attente|Verifica esterna in attesa"
                        )}
                      </small>
                    </article>
                  );
                })}

              </div>

              <article className="fp99-card">

                <h3>
                  {t(
                    "Estado de la integración|Integration status|Estado da integração|État de l’intégration|Stato dell’integrazione"
                  )}
                </h3>

                <div className="fp99-fila">

                  {t(
                    "Configuración interna|Internal configuration|Configuração interna|Configuration interne|Configurazione interna"
                  )}

                  <span className="fp99-listo">
                    {t(
                      "Conectada|Connected|Conectada|Connectée|Collegata"
                    )}
                  </span>

                </div>

                <div className="fp99-fila">

                  {t(
                    "Planes preparados|Prepared plans|Planos preparados|Offres préparées|Piani predisposti"
                  )}

                  <strong>{datos.plans.length}</strong>

                </div>

                <div className="fp99-fila">

                  {t(
                    "Autorización externa|External authorization|Autorização externa|Autorisation externe|Autorizzazione esterna"
                  )}

                  <span className="fp99-pendiente">
                    {pendiente}
                  </span>

                </div>

                <div className="fp99-fila">

                  {t("Ventas|Sales|Vendas|Ventes|Vendite")}

                  <span className="fp99-bloqueado">
                    {deshabilitado}
                  </span>

                </div>

                <div className="fp99-fila">

                  {t(
                    "Activación de membresías|Membership activation|Ativação de assinaturas|Activation des abonnements|Attivazione abbonamenti"
                  )}

                  <span className="fp99-bloqueado">
                    {deshabilitado}
                  </span>

                </div>

              </article>

            </>
          )}

          {vista === "planes" && (
            <>
              <CanalesComercialesMaestro
                idioma={idioma}
                supabase={supabase}
                ownerId={datos.owner_id}
              />
            <div className="fp99-planes">

              {datos.plans.map((plan) => (
                <article
                  className="fp99-card"
                  key={plan.plan_code}
                >

                  <div className="fp99-titulo">

                    <CreditCard size={23} />

                    <h3>
                      {plan.plan_code === "monthly"
                        ? t(
                            "Plan mensual|Monthly plan|Plano mensal|Offre mensuelle|Piano mensile"
                          )
                        : t(
                            "Plan anual|Annual plan|Plano anual|Offre annuelle|Piano annuale"
                          )}
                    </h3>

                  </div>

                  <span className="fp99-pendiente">
                    {t(
                      "Oferta por configurar|Offer not configured|Oferta não configurada|Offre non configurée|Offerta da configurare"
                    )}
                  </span>

                  <label>
                    {t("Precio|Price|Preço|Prix|Prezzo")}

                    <input
                      disabled
                      type="text"
                      value={plan.price_amount ?? ""}
                      placeholder="—"
                    />
                  </label>

                  <label>
                    {t("Moneda|Currency|Moeda|Devise|Valuta")}

                    <input
                      disabled
                      type="text"
                      value={plan.currency_code ?? ""}
                      placeholder="—"
                    />
                  </label>

                  <label>
                    {t(
                      "Código de producto|Product code|Código do produto|Code produit|Codice prodotto"
                    )}

                    <input
                      disabled
                      type="text"
                      value={plan.external_product_ref ?? ""}
                      placeholder="—"
                    />
                  </label>

                  <label>
                    {t(
                      "Código de oferta|Offer code|Código da oferta|Code de l’offre|Codice offerta"
                    )}

                    <input
                      disabled
                      type="text"
                      value={plan.external_offer_ref ?? ""}
                      placeholder="—"
                    />
                  </label>

                  <label>
                    {t(
                      "Enlace de pago|Payment link|Link de pagamento|Lien de paiement|Link di pagamento"
                    )}

                    <input
                      disabled
                      type="url"
                      value={plan.checkout_url ?? ""}
                      placeholder="—"
                    />
                  </label>

                  <p>
                    {t(
                      "Consulta de solo lectura. Configuración pendiente de autorización.|Read-only view. Configuration awaits authorization.|Consulta somente leitura. Configuração aguardando autorização.|Consultation en lecture seule. Configuration en attente d’autorisation.|Consultazione in sola lettura. Configurazione in attesa di autorizzazione."
                    )}
                  </p>

                </article>
              ))}

            </div>
            </>
          )}

          {vista === "historial" && (
            <Historial99Tribu
              idioma={idioma}
              supabase={supabase}
              ownerId={datos.owner_id}
              dias={diasHistorial}
              offset={offsetHistorial}
              cambiarDias={(nuevo) => {
                setDiasHistorial(nuevo);
                setOffsetHistorial(0);
              }}
              cambiarOffset={setOffsetHistorial}
            />
          )}

          {vista === "seguridad" && (
            <article className="fp99-card">

              <div className="fp99-titulo">
                <ShieldCheck size={25} />

                <h3>
                  {t(
                    "Seguridad y autorización|Security and authorization|Segurança e autorização|Sécurité et autorisation|Sicurezza e autorizzazione"
                  )}
                </h3>
              </div>

              <div className="fp99-fila">

                {t(
                  "Consulta protegida|Protected query|Consulta protegida|Consultation protégée|Consultazione protetta"
                )}

                <span className="fp99-listo">
                  {t(
                    "Solo lectura|Read only|Somente leitura|Lecture seule|Sola lettura"
                  )}
                </span>

              </div>

              <div className="fp99-fila">

                {t(
                  "Publicación de enlaces|Link publication|Publicação de links|Publication des liens|Pubblicazione dei link"
                )}

                <span className="fp99-bloqueado">
                  {deshabilitado}
                </span>

              </div>

              {requisitos.map((requisito) => (
                <div
                  className="fp99-fila"
                  key={requisito}
                >
                  <span>{t(requisito)}</span>

                  <span className="fp99-pendiente">
                    {pendiente}
                  </span>
                </div>
              ))}

              <div className="fp99-aviso">

                <LockKeyhole size={23} />

                <div>
                  <strong>
                    {t(
                      "Activación comercial bloqueada|Commercial activation blocked|Ativação comercial bloqueada|Activation commerciale bloquée|Attivazione commerciale bloccata"
                    )}
                  </strong>

                  <p>
                    {t(
                      "La configuración actual no permite registrar pagos, publicar enlaces o conceder membresías desde esta interfaz.|The current configuration does not allow recording payments, publishing links or granting memberships from this interface.|A configuração atual não permite registrar pagamentos, publicar links ou conceder assinaturas nesta interface.|La configuration actuelle ne permet pas d’enregistrer des paiements, de publier des liens ou d’accorder des abonnements depuis cette interface.|La configurazione attuale non permette di registrare pagamenti, pubblicare link o concedere abbonamenti da questa interfaccia."
                    )}
                  </p>
                </div>

              </div>

            </article>
          )}

        </>
      )}

      <footer className="fp99-footer">

        <Settings2 size={17} />

        {t(
          "FidelizaPRO · Configuración interna de proveedores|FidelizaPRO · Internal provider configuration|FidelizaPRO · Configuração interna de provedores|FidelizaPRO · Configuration interne des fournisseurs|FidelizaPRO · Configurazione interna dei fornitori"
        )}

      </footer>

      <style>{CSS}</style>

    </section>
  );
}

const CSS = `
.fp99{
  display:grid;
  gap:16px;
  color:var(--texto,#F8FAFC);
  min-width:0;
  max-width:100%;
}

.fp99,.fp99 *{
  box-sizing:border-box;
}

.fp99 h2,.fp99 h3,.fp99 p{
  margin:0;
}

.fp99 h2{
  font-size:22px;
}

.fp99 h3{
  font-size:17px;
  line-height:1.4;
}

.fp99 p{
  font-size:13px;
  line-height:1.6;
  color:var(--muted,#94A3B8);
}

.fp99-header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:12px;
}

.fp99-titulo{
  display:flex;
  align-items:flex-start;
  gap:10px;
  min-width:0;
}

.fp99-titulo svg,
.fp99-indicador svg,
.fp99-footer svg{
  color:var(--marca,#14B8A6);
  flex-shrink:0;
}

.fp99-titulo>div{
  display:grid;
  gap:4px;
}

.fp99-card{
  display:grid;
  gap:14px;
  padding:16px;
  background:var(--superficie,#1D2939);
  border:1px solid var(--linea,#334155);
  border-radius:14px;
  min-width:0;
  max-width:100%;
}

.fp99-aviso{
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:13px;
  background:var(--superficie,#1D2939);
  border:1px solid var(--linea,#334155);
  border-left:3px solid #14B8A6;
  border-radius:10px;
}

.fp99-aviso svg{
  color:var(--marca,#14B8A6);
  flex-shrink:0;
}

.fp99-aviso>div{
  display:grid;
  gap:6px;
  min-width:0;
}

.fp99-error{
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:14px;
  border:1px solid #EF4444;
  border-radius:10px;
  background:var(--superficie,#1D2939);
}

.fp99-error svg{
  flex-shrink:0;
  color:#EF4444;
}

.fp99-menu{
  display:flex;
  flex-wrap:wrap;
  gap:8px;
}

.fp99-menu button,
.fp99-btn{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  background:var(--superficie,#1D2939);
  border:1px solid var(--linea,#334155);
  border-radius:9px;
  color:var(--texto,#F8FAFC);
  font:inherit;
  font-size:13px;
  font-weight:600;
  min-height:44px;
  padding:10px 12px;
  cursor:pointer;
}

.fp99-menu button.activo{
  background:#2563EB;
  border-color:#2563EB;
  color:white;
}

.fp99-btn:disabled{
  opacity:.5;
  cursor:not-allowed;
}

.fp99-menu button:focus-visible,
.fp99-btn:focus-visible{
  outline:2px solid #14B8A6;
  outline-offset:3px;
}

.fp99-indicadores{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:12px;
}

.fp99-indicador{
  align-content:start;
  gap:8px;
}

.fp99-indicador strong{
  font-size:30px;
}

.fp99-indicador span{
  font-size:13px;
  font-weight:600;
}

.fp99-indicador small{
  font-size:12px;
  color:var(--muted,#94A3B8);
}

.fp99-fila{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:10px;
  padding:11px 0;
  border-bottom:1px solid var(--linea,#334155);
  font-size:13px;
}

.fp99-fila:last-child{
  border-bottom:0;
}

.fp99-pendiente,
.fp99-listo,
.fp99-bloqueado{
  display:inline-flex;
  width:fit-content;
  max-width:100%;
  padding:6px 10px;
  border-radius:8px;
  font-size:12px;
  font-weight:650;
  line-height:1.4;
}

.fp99-pendiente{
  background:#FEF3C7;
  color:#92400E;
}

.fp99-listo{
  background:#DCFCE7;
  color:#166534;
}

.fp99-bloqueado{
  background:#E2E8F0;
  color:#475569;
}

.fp99-planes{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:14px;
}

.fp99 label{
  display:grid;
  gap:7px;
  min-width:0;
  font-size:13px;
  font-weight:600;
}

.fp99 input{
  width:100%;
  min-width:0;
  border:1px solid var(--linea,#334155);
  border-radius:9px;
  padding:11px;
  background:var(--fondo,#111827);
  color:var(--texto,#F8FAFC);
  font:inherit;
}

.fp99 input:disabled{
  opacity:.62;
  cursor:not-allowed;
}

.fp99-tabla-contenedor{
  max-width:100%;
  overflow-x:auto;
}

.fp99 table{
  width:100%;
  min-width:550px;
  border-collapse:collapse;
}

.fp99 th{
  text-align:left;
  padding:12px 8px;
  border-bottom:1px solid var(--linea,#334155);
  font-size:12px;
  color:var(--muted,#94A3B8);
}

.fp99 td{
  padding:12px;
}

.fp99-canal{
  align-content:start;
}

.fp99-canal input[readonly]{
  font-size:12px;
}

.fp99-filtros{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:10px;
}

.fp99 td{
  border-bottom:1px solid var(--linea,#334155);
}

.fp99-id{
  font-size:12px;
  overflow-wrap:anywhere;
  max-width:250px;
}

.fp99-vacio{
  display:grid;
  justify-items:center;
  text-align:center;
  gap:10px;
  padding:30px 12px;
}

.fp99-vacio svg{
  color:var(--muted,#94A3B8);
}

.fp99-footer{
  display:flex;
  align-items:center;
  gap:7px;
  font-size:12px;
  color:var(--muted,#94A3B8);
}

@media(max-width:1100px){
  .fp99-indicadores{
    grid-template-columns:repeat(2,minmax(0,1fr));
  }
}

@media(max-width:650px){
  .fp99-planes{
    grid-template-columns:minmax(0,1fr);
  }

  .fp99-card{
    padding:12px;
  }

  .fp99-menu button{
    flex:1 1 45%;
  }

  .fp99-indicador strong{
    font-size:25px;
  }

  .fp99-btn{
    flex:1;
  }
}
`;
