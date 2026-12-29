
"use client";

// FidelizaPRO
// FP-24.2.3.4.3.1
// Gestion administrativa e historial protegido.

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ShieldCheck,
  Power,
  PauseCircle,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  History,
  Clock,
  UserRound,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LockKeyhole,
} from "lucide-react";

import {
  cambiarEstadoNegocioMaestro,
  consultarHistorialNegocioMaestro,
} from "./AccionesGestionNegociosMaestro";

type Idioma = 0 | 1 | 2 | 3 | 4;

type Historial = Extract<
  Awaited<
    ReturnType<
      typeof consultarHistorialNegocioMaestro
    >
  >,
  { ok: true }
>["datos"];

type Props = {

  negocioId: string;

  nombre: string;

  habilitado: boolean;

  vitalicio: boolean;

  idioma: Idioma;

  actualizarFicha: () => void;

  actualizando?: boolean;

};

type Solicitud = {

  anterior: boolean;

  nuevo: boolean;

};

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

function fechaHora(
  valor: string,
  idioma: Idioma
) {
  const d = new Date(valor);

  if (!Number.isFinite(d.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(

    LOCALES[idioma],

    {

      dateStyle: "medium",

      timeStyle: "short",

      timeZone: "America/Bogota",

    }

  ).format(d);
}

const ERRORES: Record<string, string> = {

  consulta_no_disponible:

    "No se pudo confirmar la operación. Actualiza antes de volver a intentarlo.|The operation could not be confirmed. Refresh before retrying.|Não foi possível confirmar a operação. Atualize antes de tentar novamente.|Impossible de confirmer l’opération. Actualisez avant de réessayer.|Impossibile confermare l’operazione. Aggiorna prima di riprovare.",

  solicitud_no_valida:

    "Revisa los datos de la solicitud.|Review the request details.|Revise os dados da solicitação.|Vérifiez les données de la demande.|Controlla i dati della richiesta.",

  estado_desactualizado:

    "El estado del negocio ha cambiado. Consulta nuevamente la información.|The business status changed. Refresh the information.|O estado da empresa mudou. Atualize os dados.|L’état de l’entreprise a changé. Actualisez les informations.|Lo stato dell’azienda è cambiato. Aggiorna i dati.",

  operacion_no_permitida:

    "Operación no permitida. Verifica el estado y la vigencia de la membresía.|Operation not permitted. Check membership validity and status.|Operação não permitida. Verifique a validade da assinatura.|Opération non autorisée. Vérifiez la validité de l’abonnement.|Operazione non consentita. Verifica la validità dell’abbonamento.",

  acceso_no_autorizado:

    "Verifica tu autorización y doble autenticación.|Check authorization and two-factor authentication.|Verifique sua autorização e autenticação de dois fatores.|Vérifiez votre autorisation et authentification à deux facteurs.|Verifica l’autorizzazione e l’autenticazione a due fattori.",

};

export default function GestionNegocioMaestro({

  negocioId,

  nombre,

  habilitado,

  vitalicio,

  idioma,

  actualizarFicha,

  actualizando = false,

}: Props) {

  const t = (s: string) =>
    traducir(s, idioma);

  const [solicitud, setSolicitud] =
    useState<Solicitud | null>(null);

  const [motivo, setMotivo] =
    useState("");

  const [confirmado, setConfirmado] =
    useState(false);

  const [ocupado, setOcupado] =
    useState(false);

  const [mensaje, setMensaje] =
    useState("");

  const [exito, setExito] =
    useState(false);

  const [requiereActualizar, setRequiereActualizar] =
    useState(false);

  const [pagina, setPagina] =
    useState(1);

  const [historial, setHistorial] =
    useState<Historial | null>(null);

  const [cargandoHistorial, setCargandoHistorial] =
    useState(true);

  const [errorHistorial, setErrorHistorial] =
    useState(false);

  const [version, setVersion] =
    useState(0);

  const bloqueo =
    useRef(false);

  const operacion =
    useRef<{

      clave: string;

      id: string;

    } | null>(null);

  // ==========================================
  // HISTORIAL AUTOMATICO
  // ==========================================

  useEffect(() => {

    let cancelado = false;

    setHistorial(null);

    setCargandoHistorial(true);

    setErrorHistorial(false);

    consultarHistorialNegocioMaestro(

      negocioId,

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

            setHistorial(
              resultado.datos
            );

          }

        } else {

          setErrorHistorial(true);

        }

      })

      .catch(() => {

        if (!cancelado) {

          setHistorial(null);

          setErrorHistorial(true);

        }

      })

      .finally(() => {

        if (!cancelado) {

          setCargandoHistorial(false);

        }

      });

    return () => {

      cancelado = true;

    };

  }, [

    negocioId,

    pagina,

    version,

  ]);

  // ==========================================
  // PREPARAR OPERACION ADMINISTRATIVA
  // ==========================================

  function preparar() {

    if (
      bloqueo.current ||
      actualizando ||
      requiereActualizar
    ) {
      return;
    }

    setSolicitud({

      anterior: habilitado,

      nuevo: !habilitado,

    });

    setMotivo("");

    setConfirmado(false);

    setMensaje("");

    setExito(false);

    operacion.current = null;

  }

  function cancelar() {

    if (bloqueo.current) return;

    setSolicitud(null);

    setMotivo("");

    setConfirmado(false);

  }

  function actualizarTodo() {

    if (bloqueo.current) return;

    setSolicitud(null);

    setConfirmado(false);

    setMensaje("");

    setExito(false);

    setPagina(1);

    setVersion((v) => v + 1);

    actualizarFicha();

    // La nueva consulta de la ficha debe confirmar
    // el estado antes de preparar otra operacion.

    setRequiereActualizar(false);

  }

  // ==========================================
  // CONFIRMACION PROTEGIDA
  // ==========================================

  async function confirmarCambio() {

    if (

      bloqueo.current ||

      actualizando ||

      requiereActualizar ||

      !solicitud ||

      !confirmado ||

      solicitud.anterior !== habilitado ||

      motivo.trim().length < 8 ||

      motivo.trim().length > 500

    ) {
      return;
    }

    bloqueo.current = true;

    setOcupado(true);

    setMensaje("");

    setExito(false);

    const anterior =
      solicitud.anterior;

    const nuevo =
      solicitud.nuevo;

    const motivoSeguro =
      motivo.trim();

    try {

      // Identificador unico para proteger
      // contra solicitudes duplicadas.

      const clave = JSON.stringify([

        negocioId,

        anterior,

        nuevo,

        motivoSeguro,

      ]);

      if (
        operacion.current?.clave !== clave
      ) {

        operacion.current = {

          clave,

          id: crypto.randomUUID(),

        };

      }

      const resultado =
        await cambiarEstadoNegocioMaestro(

          negocioId,

          anterior,

          nuevo,

          motivoSeguro,

          operacion.current.id

        );

      if (!resultado.ok) {

        setMensaje(

          t(

            ERRORES[resultado.error] ??

            ERRORES.consulta_no_disponible

          )

        );

        setExito(false);

        setConfirmado(false);

        setRequiereActualizar(true);

        // No asumir que el servidor
        // aplico o rechazo definitivamente el cambio.

        setVersion((v) => v + 1);

        return;

      }

      setSolicitud(null);

      setMotivo("");

      setConfirmado(false);

      operacion.current = null;

      setExito(true);

      if (
        resultado.datos.estadoActual !== nuevo
      ) {

        setMensaje(

          t(

            "Operación registrada. Actualiza el estado vigente del negocio.|Operation recorded. Refresh the current business status.|Operação registrada. Atualize o estado atual.|Opération enregistrée. Actualisez l’état actuel.|Operazione registrata. Aggiorna lo stato attuale."

          )

        );

      } else {

        setMensaje(

          nuevo

            ? t(

                "Negocio habilitado correctamente.|Business enabled successfully.|Empresa habilitada com sucesso.|Entreprise activée.|Azienda abilitata."

              )

            : t(

                "Estado administrativo deshabilitado correctamente.|Administrative status disabled successfully.|Estado administrativo desabilitado.|État administratif désactivé.|Stato amministrativo disabilitato."

              )

        );

      }

      setPagina(1);

      setVersion((v) => v + 1);

      setRequiereActualizar(true);

      actualizarFicha();

    } catch {

      setMensaje(

        t(
          ERRORES.consulta_no_disponible
        )

      );

      setConfirmado(false);

      setExito(false);

      setRequiereActualizar(true);

      setVersion((v) => v + 1);

    } finally {

      bloqueo.current = false;

      setOcupado(false);

    }

  }

  // ==========================================
  // INTERFAZ PRINCIPAL
  // ==========================================

  return (

    <section className="fpg-root">

      <article className="fpg-card">

        <div className="fpg-heading">

          <ShieldCheck size={23} />

          <h3>

            {t(

              "Gestión administrativa|Administrative management|Gestão administrativa|Gestion administrative|Gestione amministrativa"

            )}

          </h3>

        </div>

        <div className="fpg-status">

          <span>

            {t(

              "Estado del negocio|Business status|Estado da empresa|État de l’entreprise|Stato azienda"

            )}

          </span>

          <strong

            className={

              habilitado

                ? "fpg-badge active"

                : "fpg-badge suspended"

            }

          >

            {habilitado

              ? t(

                  "Habilitado|Enabled|Habilitado|Activé|Abilitato"

                )

              : t(

                  "Deshabilitado|Disabled|Desabilitado|Désactivé|Disabilitato"

                )}

          </strong>

        </div>

        {vitalicio && (

          <div className="fpg-warning">

            <LockKeyhole size={18} />

            <span>

              {t(

                "La licencia vitalicia permanece independiente del estado administrativo.|Lifetime license remains independent of administrative status.|A licença vitalícia permanece independente do estado administrativo.|La licence à vie reste indépendante de l’état administratif.|La licenza a vita resta indipendente dallo stato amministrativo."

              )}

            </span>

          </div>

        )}

        {!solicitud && !requiereActualizar && (

          <button

            type="button"

            className={

              habilitado

                ? "fpg-button danger"

                : "fpg-button primary"

            }

            onClick={preparar}

            disabled={
              ocupado ||
              actualizando
            }

          >

            {habilitado

              ? <PauseCircle size={19} />

              : <Power size={19} />}

            {habilitado

              ? t(

                  "Suspender negocio|Suspend business|Suspender empresa|Suspendre l’entreprise|Sospendi azienda"

                )

              : t(

                  "Habilitar negocio|Enable business|Habilitar empresa|Activer l’entreprise|Abilita azienda"

                )}

          </button>

        )}

        {solicitud && (

          <div className="fpg-confirm">

            <div className="fpg-confirm-title">

              <AlertTriangle size={22} />

              <strong>

                {solicitud.nuevo

                  ? t(

                      "Confirmar habilitación|Confirm activation|Confirmar habilitação|Confirmer l’activation|Conferma abilitazione"

                    )

                  : t(

                      "Confirmar suspensión|Confirm suspension|Confirmar suspensão|Confirmer la suspension|Conferma sospensione"

                    )}

              </strong>

            </div>

            <p className="fpg-name">

              {nombre}

            </p>

            <p>

              {t(

                "Esta operación modifica únicamente el estado administrativo. No elimina datos ni cambia los cobros de la membresía.|This only changes administrative status. It does not delete data or change membership charges.|Esta operação altera somente o estado administrativo. Não elimina dados nem altera cobranças.|Cette opération modifie uniquement l’état administratif, sans supprimer les données ni changer les paiements.|Questa operazione modifica solo lo stato amministrativo, senza eliminare dati o modificare pagamenti."

              )}

            </p>

            {solicitud.anterior !== habilitado && (

              <div className="fpg-warning">

                {t(

                  ERRORES.estado_desactualizado

                )}

              </div>

            )}

            <label

              className="fpg-label"

              htmlFor={

                "motivo-maestro-" + negocioId

              }

            >

              {t(

                "Motivo obligatorio|Required reason|Motivo obrigatório|Motif obligatoire|Motivo obbligatorio"

              )}

            </label>

            <textarea

              id={

                "motivo-maestro-" + negocioId

              }

              value={motivo}

              maxLength={500}

              rows={4}

              disabled={ocupado}

              placeholder={t(

                "Describe el motivo sin incluir datos personales.|Describe the reason without personal data.|Descreva o motivo sem dados pessoais.|Décrivez le motif sans données personnelles.|Descrivi il motivo senza dati personali."

              )}

              onChange={(e) => {

                setMotivo(e.target.value);

                setConfirmado(false);

              }}

            />

            <small className="fpg-counter">

              {motivo.length} / 500

            </small>

            <label className="fpg-check">

              <input

                type="checkbox"

                checked={confirmado}

                disabled={

                  ocupado ||

                  requiereActualizar ||

                  solicitud.anterior !== habilitado

                }

                onChange={(e) =>

                  setConfirmado(e.target.checked)

                }

              />

              <span>

                {t(

                  "Confirmo esta operación administrativa.|I confirm this administrative operation.|Confirmo esta operação administrativa.|Je confirme cette opération administrative.|Confermo questa operazione amministrativa."

                )}

              </span>

            </label>

            <div className="fpg-actions">

              <button

                type="button"

                className="fpg-button secondary"

                disabled={ocupado}

                onClick={cancelar}

              >

                {t(

                  "Cancelar|Cancel|Cancelar|Annuler|Annulla"

                )}

              </button>

              <button

                type="button"

                className={

                  solicitud.nuevo

                    ? "fpg-button primary"

                    : "fpg-button danger"

                }

                onClick={confirmarCambio}

                disabled={

                  ocupado ||

                  actualizando ||

                  requiereActualizar ||

                  !confirmado ||

                  motivo.trim().length < 8 ||

                  motivo.trim().length > 500 ||

                  solicitud.anterior !== habilitado

                }

              >

                {ocupado

                  ? t(

                      "Procesando...|Processing...|Processando...|Traitement...|Elaborazione..."

                    )

                  : t(

                      "Confirmar|Confirm|Confirmar|Confirmer|Conferma"

                    )}

              </button>

            </div>

          </div>

        )}

        {mensaje && (

          <div

            className={

              exito

                ? "fpg-message success"

                : "fpg-message error"

            }

            role={

              exito
                ? "status"
                : "alert"

            }

          >

            {exito

              ? <CheckCircle2 size={19} />

              : <AlertTriangle size={19} />}

            <span>{mensaje}</span>

          </div>

        )}

        {requiereActualizar && (

          <button

            type="button"

            className="fpg-button secondary"

            onClick={actualizarTodo}

            disabled={

              ocupado ||

              actualizando

            }

          >

            <RefreshCw size={18} />

            {t(

              "Actualizar estado|Refresh status|Atualizar estado|Actualiser l’état|Aggiorna stato"

            )}

          </button>

        )}

        <div className="fpg-security">

          <ShieldCheck size={17} />

          {t(

            "Acceso maestro protegido. Cada cambio queda registrado.|Protected master access. Every change is recorded.|Acesso mestre protegido. Cada alteração é registrada.|Accès maître protégé. Chaque modification est enregistrée.|Accesso master protetto. Ogni modifica viene registrata."

          )}

        </div>

      </article>

      {/* HISTORIAL ADMINISTRATIVO */}

      <article className="fpg-card">

        <div className="fpg-history-header">

          <div className="fpg-heading">

            <History size={23} />

            <h3>

              {t(

                "Historial administrativo|Administrative history|Histórico administrativo|Historique administratif|Cronologia amministrativa"

              )}

            </h3>

          </div>

          <button

            type="button"

            className="fpg-icon-button"

            disabled={

              cargandoHistorial ||

              ocupado

            }

            onClick={() =>

              setVersion((v) => v + 1)

            }

            aria-label={t(

              "Actualizar historial|Refresh history|Atualizar histórico|Actualiser l’historique|Aggiorna cronologia"

            )}

          >

            <RefreshCw size={18} />

          </button>

        </div>

        {cargandoHistorial && (

          <p

            className="fpg-muted"

            role="status"

          >

            {t(

              "Consultando historial...|Loading history...|Consultando histórico...|Chargement de l’historique...|Caricamento cronologia..."

            )}

          </p>

        )}

        {errorHistorial && (

          <div

            className="fpg-message error"

            role="alert"

          >

            <AlertTriangle size={18} />

            {t(

              "No se pudo consultar el historial.|Unable to retrieve history.|Não foi possível consultar o histórico.|Impossible de consulter l’historique.|Impossibile consultare la cronologia."

            )}

          </div>

        )}

        {historial && (

          <>

            <p className="fpg-muted">

              {t(

                "Operaciones registradas|Recorded operations|Operações registradas|Opérations enregistrées|Operazioni registrate"

              )}:{" "}

              {new Intl.NumberFormat(

                LOCALES[idioma]

              ).format(historial.total)}

            </p>

            {historial.historial.length === 0 && (

              <div className="fpg-empty">

                <ClipboardList size={36} />

                <strong>

                  {t(

                    "Sin operaciones registradas|No operations recorded|Sem operações registradas|Aucune opération enregistrée|Nessuna operazione registrata"

                  )}

                </strong>

                <span>

                  {t(

                    "Los cambios administrativos aparecerán aquí.|Administrative changes will appear here.|As alterações administrativas aparecerão aqui.|Les modifications administratives apparaîtront ici.|Le modifiche amministrative appariranno qui."

                  )}

                </span>

              </div>

            )}

            <div className="fpg-history-list">

              {historial.historial.map(

                (registro) => (

                  <div

                    className="fpg-history-item"

                    key={registro.operacionId}

                  >

                    <div className="fpg-history-event">

                      {registro.estadoNuevo

                        ? <CheckCircle2

                            size={20}

                            color="#14B8A6"

                          />

                        : <PauseCircle

                            size={20}

                            color="#F87171"

                          />}

                      <strong>

                        {registro.estadoNuevo

                          ? t(

                              "Negocio habilitado|Business enabled|Empresa habilitada|Entreprise activée|Azienda abilitata"

                            )

                          : t(

                              "Negocio deshabilitado|Business disabled|Empresa desabilitada|Entreprise désactivée|Azienda disabilitata"

                            )}

                      </strong>

                    </div>

                    <div className="fpg-history-meta">

                      <Clock size={15} />

                      {fechaHora(

                        registro.fecha,

                        idioma

                      )}

                    </div>

                    <div className="fpg-history-meta">

                      <UserRound size={15} />

                      <span>

                        {registro.responsableCorreo ??

                          registro.responsableId}

                      </span>

                    </div>

                    <div className="fpg-history-reason">

                      <small>

                        {t(

                          "Motivo|Reason|Motivo|Motif|Motivo"

                        )}

                      </small>

                      <p>{registro.motivo}</p>

                    </div>

                  </div>

                )

              )}

            </div>

            {historial.totalPaginas > 1 && (

              <div className="fpg-pagination">

                <button

                  type="button"

                  className="fpg-icon-button"

                  disabled={

                    pagina <= 1 ||

                    cargandoHistorial

                  }

                  onClick={() =>

                    setPagina((p) => p - 1)

                  }

                  aria-label={t(

                    "Anterior|Previous|Anterior|Précédent|Precedente"

                  )}

                >

                  <ChevronLeft size={19} />

                </button>

                <span>

                  {pagina} / {historial.totalPaginas}

                </span>

                <button

                  type="button"

                  className="fpg-icon-button"

                  disabled={

                    pagina >= historial.totalPaginas ||

                    cargandoHistorial

                  }

                  onClick={() =>

                    setPagina((p) => p + 1)

                  }

                  aria-label={t(

                    "Siguiente|Next|Próximo|Suivant|Successivo"

                  )}

                >

                  <ChevronRight size={19} />

                </button>

              </div>

            )}

          </>

        )}

      </article>

      <style>{CSS}</style>

    </section>

  );

}

const CSS = `
.fpg-root{
  display:grid;
  gap:15px;
  min-width:0;
}

.fpg-root *{
  box-sizing:border-box;
}

.fpg-card{
  display:grid;
  gap:15px;
  border:1px solid var(--linea);
  background:var(--superficie);
  color:var(--texto);
  border-radius:16px;
  padding:18px;
  min-width:0;
}

.fpg-heading{
  display:flex;
  align-items:center;
  gap:10px;
  min-width:0;
}

.fpg-heading h3{
  font-size:17px;
  margin:0;
  overflow-wrap:anywhere;
}

.fpg-heading svg{
  flex-shrink:0;
  color:var(--marca);
}

.fpg-status{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:12px;
  padding:13px 0;
  border-top:1px solid var(--linea);
  border-bottom:1px solid var(--linea);
  font-size:13px;
}

.fpg-badge{
  padding:6px 10px;
  border-radius:20px;
  font-size:11px;
  font-weight:700;
}

.fpg-badge.active{
  background:#14532D;
  color:#BBF7D0;
}

.fpg-badge.suspended{
  background:#7F1D1D;
  color:#FECACA;
}

.fpg-button{
  min-height:43px;
  display:flex;
  justify-content:center;
  align-items:center;
  gap:9px;
  font:inherit;
  font-size:13px;
  font-weight:700;
  border-radius:10px;
  padding:12px;
  cursor:pointer;
}

.fpg-button.primary{
  color:#FFFFFF;
  background:#0F766E;
  border:1px solid #0F766E;
}

.fpg-button.danger{
  color:#FFFFFF;
  background:#B91C1C;
  border:1px solid #B91C1C;
}

.fpg-button.secondary{
  background:transparent;
  border:1px solid var(--linea);
  color:var(--texto);
}

.fpg-root button:disabled{
  opacity:.45;
  cursor:not-allowed;
}

.fpg-confirm{
  display:grid;
  gap:12px;
  padding:15px;
  border:1px solid #D4A43A;
  background:#F5B94208;
  border-radius:12px;
}

.fpg-confirm-title{
  display:flex;
  align-items:center;
  gap:9px;
  color:#D4A43A;
}

.fpg-confirm p{
  font-size:13px;
  margin:0;
  line-height:1.6;
}

.fpg-name{
  font-weight:700;
  color:var(--texto);
  overflow-wrap:anywhere;
}

.fpg-label{
  font-size:13px;
  font-weight:700;
}

.fpg-confirm textarea{
  resize:vertical;
  width:100%;
  min-width:0;
  background:var(--fondo);
  color:var(--texto);
  border:1px solid var(--linea);
  padding:12px;
  border-radius:10px;
  font-family:inherit;
  font-size:16px;
}

.fpg-counter{
  font-size:11px;
  color:var(--muted);
  text-align:right;
}

.fpg-check{
  display:flex;
  align-items:flex-start;
  gap:9px;
  font-size:13px;
  line-height:1.5;
  cursor:pointer;
}

.fpg-check input{
  width:18px;
  height:18px;
  flex-shrink:0;
  accent-color:#14B8A6;
}

.fpg-actions{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:10px;
}

.fpg-message,
.fpg-warning{
  display:flex;
  align-items:flex-start;
  gap:9px;
  padding:12px;
  border-radius:10px;
  font-size:12px;
  line-height:1.5;
}

.fpg-warning{
  background:#F5B94212;
  border:1px solid #D4A43A;
  color:var(--texto);
}

.fpg-warning svg{
  color:#D4A43A;
  flex-shrink:0;
}

.fpg-message.success{
  background:#14532D;
  color:#BBF7D0;
}

.fpg-message.error{
  background:#7F1D1D;
  color:#FECACA;
}

.fpg-message svg{
  flex-shrink:0;
}

.fpg-security{
  display:flex;
  align-items:center;
  gap:9px;
  color:var(--muted);
  font-size:11px;
  line-height:1.6;
}

.fpg-security svg{
  color:var(--marca);
  flex-shrink:0;
}

.fpg-history-header{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:10px;
}

.fpg-icon-button{
  background:transparent;
  border:1px solid var(--linea);
  border-radius:9px;
  color:var(--marca);
  min-width:38px;
  min-height:38px;
  padding:8px;
  display:grid;
  place-items:center;
  cursor:pointer;
}

.fpg-muted{
  color:var(--muted);
  font-size:13px;
  margin:0;
}

.fpg-empty{
  display:grid;
  justify-items:center;
  gap:9px;
  padding:25px 12px;
  text-align:center;
  color:var(--muted);
  border:1px dashed var(--linea);
  border-radius:12px;
  font-size:12px;
}

.fpg-empty svg{
  color:var(--marca);
}

.fpg-history-list{
  display:grid;
  gap:12px;
}

.fpg-history-item{
  display:grid;
  gap:10px;
  background:var(--fondo);
  border:1px solid var(--linea);
  border-radius:12px;
  padding:14px;
  min-width:0;
}

.fpg-history-event,
.fpg-history-meta{
  display:flex;
  align-items:center;
  gap:8px;
  font-size:13px;
}

.fpg-history-event svg,
.fpg-history-meta svg{
  flex-shrink:0;
}

.fpg-history-meta{
  color:var(--muted);
  font-size:12px;
  overflow-wrap:anywhere;
}

.fpg-history-reason{
  padding-top:10px;
  border-top:1px solid var(--linea);
  overflow-wrap:anywhere;
}

.fpg-history-reason small{
  color:var(--muted);
  font-size:11px;
}

.fpg-history-reason p{
  color:var(--texto);
  font-size:13px;
  line-height:1.5;
  white-space:pre-wrap;
  margin:6px 0 0;
}

.fpg-pagination{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:15px;
  font-size:13px;
}

.fpg-root button:focus-visible,
.fpg-root input:focus-visible,
.fpg-root textarea:focus-visible{
  outline:2px solid #14B8A6;
  outline-offset:3px;
}

@media(max-width:480px){
  .fpg-card{
    padding:14px;
  }

  .fpg-actions{
    grid-template-columns:1fr;
  }

  .fpg-button{
    min-height:46px;
  }

  .fpg-heading h3{
    font-size:15px;
  }
}
`;
