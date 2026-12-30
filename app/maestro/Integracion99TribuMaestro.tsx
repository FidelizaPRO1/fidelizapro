"use client";

import { useState } from "react";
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
} from "lucide-react";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Vista = "resumen" | "planes" | "historial" | "seguridad";

export default function Integracion99TribuMaestro({
  idioma = 0,
}: {
  idioma?: Idioma;
}) {
  const [vista, setVista] = useState<Vista>("resumen");

  function t(texto: string) {
    const opciones = texto.split("|");
    return opciones[idioma] || opciones[0];
  }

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

        <span className="fp99-pendiente">
          {t(
            "Pendiente de autorización|Awaiting authorization|Aguardando autorização|En attente d’autorisation|In attesa di autorizzazione"
          )}
        </span>
      </header>

      <div className="fp99-aviso">
        <CircleAlert size={23} />

        <div>
          <strong>
            {t(
              "Integración en preparación|Integration in preparation|Integração em preparação|Intégration en préparation|Integrazione in preparazione"
            )}
          </strong>

          <p>
            {t(
              "Esta interfaz funciona únicamente dentro de FidelizaPRO. Todavía no existe conexión externa ni autorización para procesar ventas.|This interface operates only inside FidelizaPRO. External connection and sales authorization are not available yet.|Esta interface funciona apenas no FidelizaPRO. A conexão externa e a autorização de vendas ainda não estão disponíveis.|Cette interface fonctionne uniquement dans FidelizaPRO. La connexion externe et l’autorisation de vente ne sont pas encore disponibles.|Questa interfaccia funziona solo in FidelizaPRO. La connessione esterna e l’autorizzazione alla vendita non sono ancora disponibili."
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
              className={vista === item.id ? "activo" : ""}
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
                      "Sin datos conectados|No connected data|Sem dados conectados|Aucune donnée connectée|Nessun dato collegato"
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
              <span>
                {t(
                  "Interfaz interna|Internal interface|Interface interna|Interface interne|Interfaccia interna"
                )}
              </span>

              <span className="fp99-listo">
                {t("Disponible|Available|Disponível|Disponible|Disponibile")}
              </span>
            </div>

            <div className="fp99-fila">
              <span>
                {t(
                  "Conexión externa|External connection|Conexão externa|Connexion externe|Connessione esterna"
                )}
              </span>

              <span className="fp99-pendiente">
                {t("Pendiente|Pending|Pendente|En attente|In attesa")}
              </span>
            </div>

            <div className="fp99-fila">
              <span>
                {t("Ventas|Sales|Vendas|Ventes|Vendite")}
              </span>

              <span className="fp99-bloqueado">
                {t(
                  "Deshabilitadas|Disabled|Desativadas|Désactivées|Disabilitate"
                )}
              </span>
            </div>
          </article>
        </>
      )}

      {vista === "planes" && (
        <div className="fp99-planes">

          {[
            {
              id: "monthly",
              nombre: "Plan mensual|Monthly plan|Plano mensal|Offre mensuelle|Piano mensile",
            },
            {
              id: "annual",
              nombre: "Plan anual|Annual plan|Plano anual|Offre annuelle|Piano annuale",
            },
          ].map((plan) => (
            <article className="fp99-card" key={plan.id}>

              <div className="fp99-titulo">
                <CreditCard size={23} />
                <h3>{t(plan.nombre)}</h3>
              </div>

              <span className="fp99-pendiente">
                {t(
                  "Oferta por configurar|Offer not configured|Oferta não configurada|Offre non configurée|Offerta da configurare"
                )}
              </span>

              <label>
                {t("Precio|Price|Preço|Prix|Prezzo")}

                <input
                  type="text"
                  disabled
                  placeholder="—"
                />
              </label>

              <label>
                {t("Moneda|Currency|Moeda|Devise|Valuta")}

                <input
                  type="text"
                  disabled
                  placeholder="—"
                />
              </label>

              <label>
                {t(
                  "Código de oferta|Offer code|Código da oferta|Code de l’offre|Codice offerta"
                )}

                <input
                  type="text"
                  disabled
                  placeholder="—"
                />
              </label>

              <label>
                {t(
                  "Enlace de pago|Payment link|Link de pagamento|Lien de paiement|Link di pagamento"
                )}

                <input
                  type="url"
                  disabled
                  placeholder="—"
                />
              </label>

              <p>
                {t(
                  "Configuración pendiente de acceso al proveedor.|Configuration awaiting provider access.|Configuração aguardando acesso ao provedor.|Configuration en attente d’accès au fournisseur.|Configurazione in attesa di accesso al fornitore."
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
                          "Las transacciones verificadas aparecerán cuando se complete la conexión autorizada.|Verified transactions will appear after the authorized connection is completed.|As transações verificadas aparecerão após a conexão autorizada.|Les transactions vérifiées apparaîtront après la connexion autorisée.|Le transazioni verificate appariranno dopo la connessione autorizzata."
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
                "Requisitos de seguridad|Security requirements|Requisitos de segurança|Exigences de sécurité|Requisiti di sicurezza"
              )}
            </h3>
          </div>

          {requisitos.map((requisito) => (
            <div className="fp99-fila" key={requisito}>
              <span>{t(requisito)}</span>

              <span className="fp99-pendiente">
                {t("Pendiente|Pending|Pendente|En attente|In attesa")}
              </span>
            </div>
          ))}

          <div className="fp99-aviso">
            <LockKeyhole size={23} />

            <div>
              <strong>
                {t(
                  "Activación no disponible|Activation unavailable|Ativação indisponível|Activation indisponible|Attivazione non disponibile"
                )}
              </strong>

              <p>
                {t(
                  "Esta interfaz no puede conceder membresías, registrar pagos ni activar ventas.|This interface cannot grant memberships, record payments or activate sales.|Esta interface não pode conceder assinaturas, registrar pagamentos ou ativar vendas.|Cette interface ne peut ni accorder des abonnements, ni enregistrer des paiements, ni activer des ventes.|Questa interfaccia non può concedere abbonamenti, registrare pagamenti o attivare vendite."
                )}
              </p>
            </div>
          </div>
        </article>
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
.fp99 {
  display: grid;
  gap: 16px;
  color: var(--texto, #F8FAFC);
  min-width: 0;
  max-width: 100%;
}

.fp99,
.fp99 * {
  box-sizing: border-box;
}

.fp99 h2,
.fp99 h3,
.fp99 p {
  margin: 0;
}

.fp99 h2 {
  font-size: 22px;
}

.fp99 h3 {
  font-size: 17px;
  line-height: 1.4;
}

.fp99 p {
  font-size: 13px;
  line-height: 1.6;
  color: var(--muted, #94A3B8);
}

.fp99-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.fp99-titulo {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  min-width: 0;
}

.fp99-titulo svg,
.fp99-indicador svg,
.fp99-footer svg {
  color: var(--marca, #14B8A6);
  flex-shrink: 0;
}

.fp99-titulo > div {
  display: grid;
  gap: 4px;
}

.fp99-card {
  background: var(--superficie, #1D2939);
  border: 1px solid var(--linea, #334155);
  border-radius: 14px;
  padding: 16px;
  display: grid;
  gap: 14px;
  min-width: 0;
  max-width: 100%;
}

.fp99-aviso {
  background: var(--superficie, #1D2939);
  border: 1px solid var(--linea, #334155);
  border-left: 3px solid #F5B942;
  border-radius: 10px;
  padding: 13px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.fp99-aviso svg {
  color: #F5B942;
  flex-shrink: 0;
}

.fp99-aviso > div {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.fp99-menu {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.fp99-menu button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  background: var(--superficie, #1D2939);
  border: 1px solid var(--linea, #334155);
  border-radius: 9px;
  color: var(--texto, #F8FAFC);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  min-height: 44px;
  padding: 10px 12px;
  cursor: pointer;
}

.fp99-menu button.activo {
  border-color: #2563EB;
  background: #2563EB;
  color: white;
}

.fp99-menu button:focus-visible {
  outline: 2px solid #14B8A6;
  outline-offset: 3px;
}

.fp99-indicadores {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.fp99-indicador {
  align-content: start;
  gap: 8px;
}

.fp99-indicador strong {
  font-size: 30px;
}

.fp99-indicador span {
  font-size: 13px;
  font-weight: 600;
}

.fp99-indicador small {
  font-size: 12px;
  color: var(--muted, #94A3B8);
}

.fp99-fila {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  border-bottom: 1px solid var(--linea, #334155);
  padding: 11px 0;
  font-size: 13px;
}

.fp99-fila:last-child {
  border-bottom: 0;
}

.fp99-pendiente,
.fp99-listo,
.fp99-bloqueado {
  display: inline-flex;
  width: fit-content;
  max-width: 100%;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 650;
  line-height: 1.4;
}

.fp99-pendiente {
  background: #FEF3C7;
  color: #92400E;
}

.fp99-listo {
  background: #DCFCE7;
  color: #166534;
}

.fp99-bloqueado {
  background: #E2E8F0;
  color: #475569;
}

.fp99-planes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.fp99 label {
  display: grid;
  gap: 7px;
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
}

.fp99 input {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--linea, #334155);
  border-radius: 9px;
  padding: 11px;
  background: var(--fondo, #111827);
  color: var(--texto, #F8FAFC);
  font: inherit;
}

.fp99 input:disabled {
  opacity: .62;
  cursor: not-allowed;
}

.fp99-tabla-contenedor {
  max-width: 100%;
  overflow-x: auto;
}

.fp99 table {
  width: 100%;
  min-width: 550px;
  border-collapse: collapse;
}

.fp99 th {
  text-align: left;
  padding: 12px 8px;
  border-bottom: 1px solid var(--linea, #334155);
  font-size: 12px;
  color: var(--muted, #94A3B8);
}

.fp99 td {
  padding: 12px;
}

.fp99-vacio {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 10px;
  padding: 30px 12px;
}

.fp99-vacio svg {
  color: var(--muted, #94A3B8);
}

.fp99-footer {
  display: flex;
  gap: 7px;
  align-items: center;
  font-size: 12px;
  color: var(--muted, #94A3B8);
}

@media (max-width: 1100px) {
  .fp99-indicadores {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 650px) {
  .fp99-planes {
    grid-template-columns: minmax(0, 1fr);
  }

  .fp99-card {
    padding: 12px;
  }

  .fp99-menu button {
    flex: 1 1 45%;
  }

  .fp99-header {
    align-items: flex-start;
  }

  .fp99-fila {
    align-items: flex-start;
  }

  .fp99-indicador strong {
    font-size: 25px;
  }
}
`;
