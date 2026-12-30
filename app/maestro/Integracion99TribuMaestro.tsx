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

export default function Integracion99TribuMaestro({
  idioma = 0,
}: {
  idioma?: Idioma;
}) {
  const [vista, setVista] =
    useState<Vista>("resumen");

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
                          "Sin historial conectado|History not connected|Histórico não conectado|Historique non connecté|Cronologia non collegata"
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
          )}

          {vista === "historial" && (
            <article className="fp99-card">

              <div className="fp99-titulo">

                <History size={23} />

                <h3>
                  {t(
                    "Historial de transacciones|Transaction history|Histórico de transações|Historique des transactions|Cronologia transazioni"
                  )}
                </h3>

              </div>

              <div className="fp99-tabla-contenedor">

                <table>

                  <thead>
                    <tr>

                      {[
                        "Fecha|Date|Data|Date|Data",
                        "Transacción|Transaction|Transação|Transaction|Transazione",
                        "Negocio|Business|Empresa|Commerce|Azienda",
                        "Plan|Plan|Plano|Offre|Piano",
                        "Importe|Amount|Valor|Montant|Importo",
                        "Estado|Status|Estado|État|Stato",
                      ].map((columna) => (
                        <th key={columna}>
                          {t(columna)}
                        </th>
                      ))}

                    </tr>
                  </thead>

                  <tbody>
                    <tr>
                      <td colSpan={6}>

                        <div className="fp99-vacio">

                          <ReceiptText size={36} />

                          <strong>
                            {t(
                              "Historial aún no conectado|History not connected yet|Histórico ainda não conectado|Historique non encore connecté|Cronologia non ancora collegata"
                            )}
                          </strong>

                          <p>
                            {t(
                              "No se muestran ventas ficticias ni registros de otros proveedores.|No fictitious sales or other provider records are displayed.|Não são exibidas vendas fictícias nem registros de outros provedores.|Aucune vente fictive ni donnée d’autres fournisseurs n’est affichée.|Non vengono mostrate vendite fittizie né registrazioni di altri fornitori."
                            )}
                          </p>

                        </div>

                      </td>
                    </tr>
                  </tbody>

                </table>

              </div>

            </article>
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
