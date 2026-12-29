"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";
import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck, Smartphone, KeyRound, Plus, RefreshCw, LockKeyhole, Trash2 } from "lucide-react";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Factor = { id: string; nombre: string };
type Pedido = { id: string; uri: string; secreto: string };
type Operacion = "agregar" | "retirar" | null;

export default function AutenticadoresMaestro({ idioma }: { idioma: Idioma }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [supabase] = useState(() => createMasterBrowserClient());
  const usuario = useRef("");
  const bloqueo = useRef(false);
  const secuencia = useRef(0);
  const [factores, setFactores] = useState<Factor[]>([]);
  const [cargando, setCargando] = useState(true);
  const [disponible, setDisponible] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [operacion, setOperacion] = useState<Operacion>(null);
  const [conservar, setConservar] = useState("");
  const [retirar, setRetirar] = useState("");
  const [codigo, setCodigo] = useState("");
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [codigoNuevo, setCodigoNuevo] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; clave: string } | null>(null);

  const comprobar = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user || (usuario.current && usuario.current !== data.user.id)) {
      throw new Error("denegado");
    }
    const permiso = await supabase.rpc("fp_master_access_v1");
    if (permiso.error || permiso.data !== "authorized") throw new Error("denegado");
    usuario.current = data.user.id;
    const respuesta = await supabase.auth.mfa.listFactors();
    if (respuesta.error) throw new Error("no_disponible");
    const verificados = respuesta.data.totp
      .filter(f => f.status === "verified")
      .map((f, i) => ({ id: f.id, nombre: f.friendly_name || "Autenticador " + (i + 1) }));
    return { verificados, todos: respuesta.data.all };
  }, [supabase]);

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true);
    setDisponible(false);
    try {
      const datos = await comprobar();
      if (turno !== secuencia.current) return;
      setFactores(datos.verificados);
      setDisponible(true);
    } catch {
      if (turno === secuencia.current) {
        setFactores([]); setMensaje({ ok: false, clave: "denegado" });
      }
    } finally {
      if (turno === secuencia.current) setCargando(false);
    }
  }, [comprobar]);

  useEffect(() => {
    void cargar();
    return () => { secuencia.current++; };
  }, [cargar]);

  function texto(clave: string) {
    switch (clave) {
      case "agregado": return t("Autenticador de respaldo verificado. Puedes usarlo para iniciar sesión.|Backup authenticator verified. You can use it to sign in.|Autenticador de backup verificado. Você pode usá-lo para entrar.|Authentificateur de secours vérifié. Vous pouvez l'utiliser pour vous connecter.|Autenticatore di riserva verificato. Puoi usarlo per accedere.");
      case "retirado": return t("Autenticador retirado. Conservas los demás factores verificados.|Authenticator removed. Other verified factors remain.|Autenticador removido. Os outros fatores verificados permanecem.|Authentificateur retiré. Les autres facteurs vérifiés restent.|Autenticatore rimosso. Gli altri fattori verificati rimangono.");
      case "cancelado": return t("Configuración cancelada.|Enrollment canceled.|Configuração cancelada.|Configuration annulée.|Configurazione annullata.");
      case "codigo": return t("Código incorrecto o vencido. Utiliza el código actual.|Invalid or expired code. Use the current code.|Código inválido ou expirado. Use o atual.|Code incorrect ou expiré. Utilisez le code actuel.|Codice errato o scaduto. Usa quello attuale.");
      case "minimo": return t("Debes conservar otro autenticador verificado. No se retiró el factor.|Keep another verified authenticator. No factor was removed.|Mantenha outro autenticador verificado. Nenhum fator foi removido.|Conservez un autre authentificateur vérifié. Aucun facteur retiré.|Mantieni un altro autenticatore verificato. Nessun fattore rimosso.");
      case "denegado": return t("No se pudo verificar la sesión maestra. Vuelve a ingresar si es necesario.|Master session could not be verified. Sign in again if needed.|Não foi possível verificar a sessão mestre. Entre novamente.|Session principale non vérifiée. Reconnectez-vous si nécessaire.|Sessione principale non verificata. Accedi di nuovo se necessario.");
      default: return t("No se pudo completar la operación. Actualiza la lista antes de reintentar.|Operation unavailable. Refresh the list before retrying.|Operação indisponível. Atualize a lista antes de tentar.|Opération indisponible. Actualisez la liste avant de réessayer.|Operazione non disponibile. Aggiorna la lista prima di riprovare.");
    }
  }

  function limpiar() {
    setOperacion(null); setConservar(""); setRetirar(""); setCodigo("");
    setPedido(null); setCodigoNuevo(""); setConfirmar(false);
  }

  async function ejecutar(accion: () => Promise<void>) {
    if (bloqueo.current || !disponible) return;
    bloqueo.current = true; setOcupado(true); setMensaje(null);
    try { await accion(); }
    catch (error) {
      setMensaje({ ok: false, clave: error instanceof Error ? error.message : "no_disponible" });
    } finally { bloqueo.current = false; setOcupado(false); }
  }

  function iniciar(tipo: "agregar" | "retirar", id = "") {
    limpiar();
    setOperacion(tipo); setRetirar(id); setConservar(factores.find(f => f.id !== id)?.id ?? "");
    setMensaje(null);
  }

  async function pasoActual(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await ejecutar(async () => {
      const datos = await comprobar();
      if (!datos.verificados.some(f => f.id === conservar) || !/^\d{6}$/.test(codigo)) throw new Error("codigo");
      if (!operacion || (operacion === "retirar" &&
          (!confirmar || retirar === conservar || datos.verificados.length < 2 ||
            !datos.verificados.some(f => f.id === retirar)))) throw new Error("minimo");
      const verificacion = await supabase.auth.mfa.challengeAndVerify({ factorId: conservar, code: codigo });
      setCodigo("");
      if (verificacion.error) throw new Error("codigo");

      const revisado = await comprobar();

      if (operacion === "agregar") {
        const nuevo = await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "FidelizaPRO respaldo " + crypto.randomUUID().slice(0, 8),
        });
        if (nuevo.error || !nuevo.data?.totp?.uri) throw new Error("no_disponible");
        setPedido({ id: nuevo.data.id, uri: nuevo.data.totp.uri, secreto: nuevo.data.totp.secret });
        setCodigoNuevo("");
        return;
      }

      // Se verifica el factor que se conserva antes de retirar otro.
      // No hay opción para retirar el último factor verificado.
      if (revisado.verificados.length < 2 || retirar === conservar ||
          !revisado.verificados.some(f => f.id === conservar) ||
          !revisado.verificados.some(f => f.id === retirar)) throw new Error("minimo");
      const salida = await supabase.auth.mfa.unenroll({ factorId: retirar });
      if (salida.error) throw new Error("no_disponible");
      limpiar(); setMensaje({ ok: true, clave: "retirado" });
      await cargar();
    });
  }

  async function verificarNuevo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await ejecutar(async () => {
      if (!pedido || !/^\d{6}$/.test(codigoNuevo)) throw new Error("codigo");
      const datos = await comprobar();
      const factor = datos.todos.find(f => f.id === pedido.id && f.factor_type === "totp");
      if (!factor) throw new Error("no_disponible");
      if (factor.status !== "verified") {
        const resultado = await supabase.auth.mfa.challengeAndVerify({ factorId: pedido.id, code: codigoNuevo });
        setCodigoNuevo("");
        if (resultado.error) throw new Error("codigo");
      }
      limpiar(); setMensaje({ ok: true, clave: "agregado" });
      await cargar();
    });
  }

  async function cancelarPedido() {
    await ejecutar(async () => {
      if (pedido) {
        const datos = await comprobar();
        const pendiente = datos.todos.find(f => f.id === pedido.id && f.status === "unverified");
        if (pendiente) {
          const r = await supabase.auth.mfa.unenroll({ factorId: pendiente.id });
          if (r.error) throw new Error("no_disponible");
        }
      }
      limpiar(); setMensaje({ ok: true, clave: "cancelado" });
      await cargar();
    });
  }

  return (
    <div className="fpmfa">
      <div className="fpmfa-box fpmfa-intro"><ShieldCheck size={30}/><div><h2>{t("Doble autenticación obligatoria|Two-factor authentication required|Autenticação de dois fatores obrigatória|Double authentification obligatoire|Autenticazione a due fattori obbligatoria")}</h2><p>{t("Mantén al menos dos autenticadores en dispositivos seguros distintos, para recuperar el acceso si pierdes uno.|Keep two authenticators on separate secure devices to recover access if one is lost.|Mantenha dois autenticadores em dispositivos seguros distintos.|Conservez deux authentificateurs sur des appareils sûrs distincts.|Mantieni due autenticatori su dispositivi sicuri distinti.")}</p></div></div>

      <div className="fpmfa-toolbar">
        <h2>{t("Autenticadores verificados|Verified authenticators|Autenticadores verificados|Authentificateurs vérifiés|Autenticatori verificati")}</h2>
        <button type="button" className="fpmfa-btn" disabled={ocupado || cargando || !!pedido} onClick={() => { limpiar(); setMensaje(null); void cargar(); }}><RefreshCw size={16}/>{t("Actualizar|Refresh|Atualizar|Actualiser|Aggiorna")}</button>
      </div>
      {mensaje && <div role={mensaje.ok ? "status" : "alert"} className={"fpmfa-msg "+(mensaje.ok ? "ok" : "error")}>{texto(mensaje.clave)}</div>}
      {cargando && <p role="status">{t("Verificando sesión...|Verifying session...|Verificando sessão...|Vérification de session...|Verifica sessione...")}</p>}
      {disponible && <>
        <div className="fpmfa-box">
          {factores.map(f => <div className="fpmfa-factor" key={f.id}>
            <Smartphone size={24}/><div><strong>{f.nombre}</strong><span className="fpmfa-chip">{t("Verificado|Verified|Verificado|Vérifié|Verificato")}</span></div>
            <button type="button" className="fpmfa-btn danger" disabled={ocupado || !!pedido || !!operacion || factores.length < 2} onClick={() => iniciar("retirar", f.id)}><Trash2 size={15}/>{t("Retirar|Remove|Remover|Retirer|Rimuovi")}</button>
          </div>)}
          <p className="fpmfa-note">{factores.length >= 2 ? t("Hay al menos dos factores verificados.|At least two verified factors are configured.|Há pelo menos dois fatores verificados.|Au moins deux facteurs vérifiés.|Almeno due fattori verificati.") : t("Conserva el autenticador actual mientras configuras el de respaldo.|Keep the current authenticator while setting up the backup.|Mantenha o autenticador atual ao configurar o backup.|Gardez l'authentificateur actuel pendant la configuration.|Mantieni l'autenticatore attuale mentre configuri quello di riserva.")}</p>
          <button type="button" className="fpmfa-btn primary" disabled={ocupado || !!operacion || !!pedido || !factores.length || factores.length >= 10} onClick={() => iniciar("agregar")}><Plus size={18}/>{t("Agregar autenticador de respaldo|Add backup authenticator|Adicionar autenticador de backup|Ajouter un authentificateur de secours|Aggiungi autenticatore di riserva")}</button>
        </div>
        {operacion && !pedido && <form className="fpmfa-box" onSubmit={pasoActual}>
          <h2>{operacion === "agregar" ? t("Confirma tu identidad|Confirm your identity|Confirme sua identidade|Confirmez votre identité|Conferma identità") : t("Retirar un autenticador|Remove an authenticator|Remover autenticador|Retirer un authentificateur|Rimuovi autenticatore")}</h2>
          <p>{operacion === "agregar" ? t("Verifica primero un autenticador existente. Al confirmar el nuevo, pueden cerrarse otras sesiones de esta cuenta maestra.|Verify an existing authenticator first. Confirming a new one can sign out other sessions of this master account.|Verifique um autenticador existente. Confirmar o novo pode encerrar outras sessões da conta mestre.|Vérifiez un authentificateur existant. La confirmation peut déconnecter les autres sessions du compte principal.|Verifica un autenticatore esistente. La conferma può disconnettere altre sessioni dell'account principale.") : t("Usa el código de un autenticador diferente del que vas a retirar.|Use the code from a different authenticator than the one you remove.|Use o código de outro autenticador.|Utilisez le code d'un autre authentificateur.|Usa il codice di un autenticatore diverso.")}</p>
          <label>{t("Autenticador que conservarás|Authenticator to keep|Autenticador a manter|Authentificateur à conserver|Autenticatore da mantenere")}<select value={conservar} disabled={ocupado} onChange={e => { setConservar(e.target.value); setCodigo(""); }}>
            {factores.filter(f => f.id !== retirar).map(f => <option key={f.id} value={f.id}>{f.nombre}</option>)}
          </select></label>
          <label>{t("Código de seis dígitos|Six-digit code|Código de seis dígitos|Code à six chiffres|Codice a sei cifre")}<input className="fpmfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={codigo} disabled={ocupado} onChange={e => setCodigo(e.target.value.replace(/\D/g,"").slice(0,6))}/></label>
          {operacion === "retirar" && <label className="fpmfa-check"><input type="checkbox" checked={confirmar} disabled={ocupado} onChange={e => setConfirmar(e.target.checked)}/>{t("Confirmo que quiero retirar el autenticador seleccionado.|I confirm removal of the selected authenticator.|Confirmo a remoção do autenticador selecionado.|Je confirme le retrait de l'authentificateur sélectionné.|Confermo la rimozione dell'autenticatore selezionato.")}</label>}
          <div className="fpmfa-actions">
            <button type="button" className="fpmfa-btn" disabled={ocupado} onClick={limpiar}>{t("Cancelar|Cancel|Cancelar|Annuler|Annulla")}</button>
            <button type="submit" className="fpmfa-btn primary" disabled={ocupado || codigo.length !== 6 || !conservar || (operacion === "retirar" && !confirmar)}>{t("Verificar y continuar|Verify and continue|Verificar e continuar|Vérifier et continuer|Verifica e continua")}</button>
          </div>
        </form>}
        {pedido && <form className="fpmfa-box" onSubmit={verificarNuevo}>
          <h2>{t("Configurar el respaldo|Set up backup|Configurar backup|Configurer le secours|Configura riserva")}</h2>
          <p>{t("Escanea el QR con la aplicación de autenticación de tu otro dispositivo seguro. No compartas ni envíes esta imagen.|Scan the QR using the authenticator on your other secure device. Do not share this image.|Escaneie o QR no outro dispositivo seguro. Não compartilhe a imagem.|Scannez le QR avec votre autre appareil sûr. Ne partagez pas cette image.|Scansiona il QR con l'altro dispositivo sicuro. Non condividere l'immagine.")}</p>
          <div className="fpmfa-qr"><QRCodeSVG value={pedido.uri} size={190} marginSize={4}/></div>
          <details><summary>{t("Configuración manual|Manual setup|Configuração manual|Configuration manuelle|Configurazione manuale")}</summary><code>{pedido.secreto}</code><small>{t("Clave privada. No la compartas.|Private key. Do not share.|Chave privada. Não compartilhe.|Clé privée. Ne partagez pas.|Chiave privata. Non condividere.")}</small></details>
          <label>{t("Código del nuevo autenticador|New authenticator code|Código do novo autenticador|Code du nouvel authentificateur|Codice nuovo autenticatore")}<input className="fpmfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={codigoNuevo} disabled={ocupado} onChange={e => setCodigoNuevo(e.target.value.replace(/\D/g,"").slice(0,6))}/></label>
          <div className="fpmfa-actions"><button type="button" className="fpmfa-btn" disabled={ocupado} onClick={() => void cancelarPedido()}>{t("Cancelar|Cancel|Cancelar|Annuler|Annulla")}</button><button type="submit" className="fpmfa-btn primary" disabled={ocupado || codigoNuevo.length !== 6}>{t("Verificar respaldo|Verify backup|Verificar backup|Vérifier le secours|Verifica riserva")}</button></div>
        </form>}
      </>}
      <div className="fpmfa-box fpmfa-intro"><LockKeyhole size={24}/><div><h2>{t("Recuperación de emergencia|Emergency recovery|Recuperação de emergência|Récupération d'urgence|Recupero di emergenza")}</h2><p>{t("Si pierdes ambos factores, utiliza la recuperación administrativa protegida desde el proyecto de Supabase. No hay una opción pública para saltar o desactivar la doble autenticación.|If both factors are lost, use protected administrative recovery from the Supabase project. No public MFA bypass is available.|Se perder ambos os fatores, use a recuperação administrativa protegida no Supabase. Não há atalho público.|Si les deux facteurs sont perdus, utilisez la récupération administrative protégée dans Supabase. Aucun contournement public.|Se perdi entrambi i fattori, usa il recupero amministrativo protetto in Supabase. Nessun bypass pubblico.")}</p></div></div>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.fpmfa{display:grid;gap:15px;color:var(--texto);min-width:0;overflow-wrap:anywhere}
.fpmfa h2,.fpmfa p{margin:0}.fpmfa h2{font-size:18px}.fpmfa p,.fpmfa small{color:var(--muted);line-height:1.5}
.fpmfa-box{background:var(--superficie);border:1px solid var(--linea);border-radius:14px;padding:16px;display:grid;gap:14px;min-width:0}
.fpmfa-intro{display:flex;gap:12px;align-items:flex-start}.fpmfa-intro svg{color:var(--marca);flex-shrink:0}.fpmfa-intro>div{display:grid;gap:6px}
.fpmfa-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.fpmfa-factor{display:flex;align-items:flex-start;gap:10px;border-bottom:1px solid var(--linea);padding-bottom:13px}.fpmfa-factor>svg{color:var(--marca);flex-shrink:0}.fpmfa-factor>div{flex:1;min-width:0;display:grid;gap:6px}
.fpmfa-chip{justify-self:start;background:#DCFCE7;color:#166534;border-radius:20px;padding:4px 8px;font-size:12px}
.fpmfa-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
.fpmfa-btn{display:flex;align-items:center;justify-content:center;gap:7px;min-height:42px;padding:10px 12px;border:1px solid var(--linea);color:var(--texto);background:var(--superficie);border-radius:9px;font-size:13px;font-weight:650}
.fpmfa-btn.primary{background:#14B8A6;color:#111827;border-color:#14B8A6}.fpmfa-btn.danger{background:#FEE2E2;color:#991B1B;border-color:#FECACA}
.fpmfa-btn:disabled{opacity:.5;cursor:not-allowed}
.fpmfa label{display:grid;gap:8px;font-size:14px;font-weight:600}
.fpmfa select,.fpmfa input:not([type=checkbox]){padding:11px;border:1px solid var(--linea);border-radius:8px;background:var(--fondo);color:var(--texto);width:100%;min-width:0;font:inherit}
.fpmfa input.fpmfa-code{letter-spacing:7px;font-size:22px;text-align:center;font-variant-numeric:tabular-nums}
.fpmfa label.fpmfa-check{display:flex;align-items:center;gap:9px}.fpmfa-check input{accent-color:#14B8A6}
.fpmfa-qr{justify-self:center;background:white;padding:12px;border-radius:12px;max-width:100%}.fpmfa-qr svg{max-width:100%;height:auto}
.fpmfa details{background:var(--fondo);border:1px solid var(--linea);border-radius:8px;padding:12px;min-width:0}.fpmfa details code,.fpmfa details small{display:block;margin-top:8px;overflow-wrap:anywhere}.fpmfa summary{cursor:pointer}
.fpmfa-note{font-size:13px}.fpmfa-msg{background:var(--superficie);border:1px solid var(--linea);padding:12px;border-radius:9px;font-size:14px}.fpmfa-msg.ok{border-color:#14B8A6}.fpmfa-msg.error{border-color:#EF4444}
@media(max-width:560px){.fpmfa-box{padding:12px}.fpmfa-actions>.fpmfa-btn{flex:1}.fpmfa-factor{gap:7px}.fpmfa-factor>.fpmfa-btn{padding:8px}}
`;
