"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mail, ShieldCheck, LockKeyhole, RefreshCw, CircleAlert } from "lucide-react";
import { createMasterBrowserClient } from "@/lib/maestro/supabase-cliente";
import { consultarCorreoRespaldo, guardarCorreoRespaldo, enviarCodigoCorreoRespaldo, verificarCodigoCorreoRespaldo } from "./AccionesCorreoRespaldoMaestro";

type Idioma = 0 | 1 | 2 | 3 | 4;
type Vista = { verified_email: string | null; verified_at: string | null; pending_email: string | null; challenge_active: boolean };
type Operacion = "pending" | "cancelled" | "removed" | "send" | "verify";
type Factor = { id: string; nombre: string };

export default function CorreoRespaldoMaestro({ idioma }: { idioma: Idioma }) {
  const t = (s: string) => s.split("|")[idioma] ?? s.split("|")[0];
  const [supabase] = useState(() => createMasterBrowserClient());
  const [datos, setDatos] = useState<Vista | null>(null);
  const [envio, setEnvio] = useState(false);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [codigo, setCodigo] = useState("");
  const [factores, setFactores] = useState<Factor[]>([]);
  const [factor, setFactor] = useState("");
  const [operacion, setOperacion] = useState<Operacion | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; estado: string } | null>(null);
  const bloqueo = useRef(false);
  const secuencia = useRef(0);
  const cuenta = useRef("");

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;
    setCargando(true);
    try {
      const usuario = await supabase.auth.getUser();
      if (usuario.error || !usuario.data.user || (cuenta.current && cuenta.current !== usuario.data.user.id)) throw new Error();
      const r = await consultarCorreoRespaldo();
      const f = await supabase.auth.mfa.listFactors();
      if (turno !== secuencia.current) return;
      if (!r.ok || f.error) throw new Error();
      cuenta.current = usuario.data.user.id;
      setDatos(r.datos); setEnvio(r.envio);
      const lista = f.data.totp.filter(x => x.status === "verified").map((x,i) => ({id:x.id,nombre:x.friendly_name || "TOTP "+(i+1)}));
      setFactores(lista); setFactor(lista[0]?.id ?? "");
    } catch {
      if (turno === secuencia.current) { setDatos(null); setEnvio(false); setMensaje({ok:false,estado:"denegado"}); }
    } finally { if (turno === secuencia.current) setCargando(false); }
  }, [supabase]);

  useEffect(() => { void cargar(); return () => { secuencia.current++; }; }, [cargar]);

  function iniciar(op: Operacion) {
    setOperacion(op); setOtp(""); setCodigo(""); setConfirmar(false); setMensaje(null);
  }
  function cancelar() { setOperacion(null); setOtp(""); setCodigo(""); setConfirmar(false); }
  function texto(estado: string) {
    switch (estado) {
      case "pending": return t("Correo guardado, pendiente de verificar.|Email saved, verification pending.|E-mail salvo, verificação pendente.|E-mail enregistré, vérification en attente.|Email salvata, verifica in sospeso.");
      case "cancelled": return t("Cambio pendiente cancelado.|Pending change cancelled.|Alteração pendente cancelada.|Modification en attente annulée.|Modifica in sospeso annullata.");
      case "removed": return t("Correo de respaldo retirado.|Backup email removed.|E-mail de backup removido.|E-mail de secours retiré.|Email di riserva rimossa.");
      case "sent": return t("Código enviado. Revisa el correo de respaldo.|Code sent. Check your backup email.|Código enviado. Verifique o e-mail de backup.|Code envoyé. Vérifiez votre e-mail de secours.|Codice inviato. Controlla l'email di riserva.");
      case "verified": return t("Correo de respaldo verificado.|Backup email verified.|E-mail de backup verificado.|E-mail de secours vérifié.|Email di riserva verificata.");
      case "sin_correo": return t("El servicio de correo aún no está configurado.|Email delivery is not yet configured.|Envio de e-mail ainda não configurado.|Service d'e-mail non configuré.|Invio email non ancora configurato.");
      case "invalid_email": return t("Usa un correo válido, diferente al principal y al ya verificado.|Use a valid email different from the main and verified address.|Use um e-mail válido diferente do principal e do verificado.|Utilisez un e-mail valide différent de l'adresse principale et vérifiée.|Usa un'email valida diversa da quella principale e verificata.");
      case "rate_limit": return t("Espera antes de solicitar otro código. Máximo cinco envíos cada 24 h.|Wait before requesting another code. Five sends per 24 h.|Aguarde antes de pedir outro código. Cinco envios por 24 h.|Patientez avant de redemander un code. Cinq envois par 24 h.|Attendi prima di richiedere un altro codice. Cinque invii ogni 24 h.");
      case "delivery_failed": return t("No se pudo enviar el código. Revisa la configuración de correo.|Delivery failed. Check email configuration.|Falha no envio. Verifique a configuração.|Envoi impossible. Vérifiez la configuration.|Invio non riuscito. Controlla la configurazione.");
      case "expired": return t("Código vencido o sin intentos restantes. Solicita otro.|Code expired or no attempts left. Request another.|Código expirado ou sem tentativas. Solicite outro.|Code expiré ou tentatives épuisées. Demandez-en un autre.|Codice scaduto o tentativi esauriti. Richiedine un altro.");
      case "invalid": return t("Código de correo incorrecto.|Incorrect email code.|Código de e-mail incorreto.|Code e-mail incorrect.|Codice email errato.");
      case "totp": return t("Código del autenticador incorrecto o vencido.|Invalid or expired authenticator code.|Código do autenticador inválido ou expirado.|Code authentificateur incorrect ou expiré.|Codice autenticatore errato o scaduto.");
      default: return t("No se pudo completar la operación. Verifica tu sesión y vuelve a intentar.|Operation unavailable. Verify your session and retry.|Operação indisponível. Verifique a sessão.|Opération indisponible. Vérifiez votre session.|Operazione non disponibile. Verifica la sessione.");
    }
  }

  async function ejecutar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (bloqueo.current || !operacion || !factor || otp.length !== 6 || !datos ||
       (operacion === "removed" && !confirmar) ||
       (operacion === "verify" && codigo.length !== 8)) return;
    bloqueo.current = true; setOcupado(true); setMensaje(null);
    try {
      const u = await supabase.auth.getUser();
      if (u.error || !u.data.user || u.data.user.id !== cuenta.current) throw new Error();
      const v = await supabase.auth.mfa.challengeAndVerify({ factorId: factor, code: otp });
      setOtp("");
      if (v.error) { setMensaje({ok:false,estado:"totp"}); return; }
      const r = operacion === "send" ? await enviarCodigoCorreoRespaldo() :
        operacion === "verify" ? await verificarCodigoCorreoRespaldo(codigo) :
        await guardarCorreoRespaldo(operacion === "pending" ? email.trim() : null, operacion);
      setCodigo("");
      setMensaje(r);
      if (r.ok) { setEmail(""); cancelar(); }
      await cargar();
    } catch { setMensaje({ok:false,estado:"denegado"}); }
    finally { setOcupado(false); bloqueo.current = false; }
  }

  return <div className="fprec">
    <div className="fprec-card fprec-intro"><ShieldCheck size={26}/><div><h2>{t("Correo de respaldo|Backup email|E-mail de backup|E-mail de secours|Email di riserva")}</h2><p>{t("Contacto privado para recuperación asistida y futuras alertas. No cambia tu correo de inicio de sesión ni reemplaza la doble autenticación.|Private contact for assisted recovery and future alerts. It does not change your login or replace MFA.|Contato privado para recuperação assistida e alertas. Não altera o login nem substitui o MFA.|Contact privé pour récupération assistée et alertes. Ne modifie pas la connexion ni le MFA.|Contatto privato per recupero assistito e avvisi. Non modifica l'accesso né sostituisce il MFA.")}</p></div></div>
    {mensaje && <div className={"fprec-msg "+(mensaje.ok?"ok":"error")} role={mensaje.ok?"status":"alert"}>{texto(mensaje.estado)}</div>}
    {cargando && <p role="status">{t("Consultando seguridad...|Checking security...|Consultando segurança...|Vérification...|Verifica sicurezza...")}</p>}
    {!cargando && !datos && <button className="fprec-btn" onClick={() => void cargar()}><RefreshCw size={16}/>{t("Reintentar|Retry|Tentar novamente|Réessayer|Riprova")}</button>}
    {datos && <>
      <div className="fprec-card">
        <div className="fprec-row"><Mail size={25}/><div><strong>{t("Correo de respaldo verificado|Verified backup email|E-mail de backup verificado|E-mail de secours vérifié|Email di riserva verificata")}</strong><p>{datos.verified_email || t("Sin configurar|Not configured|Não configurado|Non configuré|Non configurata")}</p></div><span className={"fprec-chip "+(datos.verified_email?"ok":"pending")}>{datos.verified_email?t("Verificado|Verified|Verificado|Vérifié|Verificato"):t("Pendiente|Pending|Pendente|En attente|In sospeso")}</span></div>
        {datos.verified_email && <button className="fprec-btn danger" disabled={ocupado||cargando||!!operacion} onClick={()=>iniciar("removed")}>{t("Retirar correo|Remove email|Remover e-mail|Retirer e-mail|Rimuovi email")}</button>}
        {datos.pending_email && <div className="fprec-pending"><strong>{t("Correo pendiente de verificación|Email awaiting verification|E-mail aguardando verificação|E-mail en attente de vérification|Email in attesa di verifica")}</strong><p>{datos.pending_email}</p>
          <div className="fprec-actions">
            <button className="fprec-btn" disabled={ocupado||cargando||!!operacion} onClick={()=>iniciar("cancelled")}>{t("Cancelar cambio|Cancel change|Cancelar alteração|Annuler modification|Annulla modifica")}</button>
            <button className="fprec-btn primary" disabled={!envio||ocupado||cargando||!!operacion} onClick={()=>iniciar("send")}>{t("Enviar código|Send code|Enviar código|Envoyer le code|Invia codice")}</button>
            {datos.challenge_active && <button className="fprec-btn" disabled={!envio||ocupado||cargando||!!operacion} onClick={()=>iniciar("verify")}>{t("Verificar código|Verify code|Verificar código|Vérifier le code|Verifica codice")}</button>}
          </div>
        </div>}
        {!operacion && <><label>{t("Correo personal de respaldo|Personal backup email|E-mail pessoal de backup|E-mail personnel de secours|Email personale di riserva")}<input type="email" autoComplete="off" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="nombre@ejemplo.com" disabled={ocupado||cargando}/></label>
        <button className="fprec-btn primary" disabled={ocupado||cargando||!email.trim()||!factores.length} onClick={()=>iniciar("pending")}>{t("Guardar correo de respaldo|Save backup email|Salvar e-mail de backup|Enregistrer l'e-mail de secours|Salva email di riserva")}</button></>}
        {!envio && <div className="fprec-notice"><CircleAlert size={19}/><p>{t("El envío del código se habilitará al conectar el servicio de correo. Puedes guardar tu dirección ahora; no estará verificada hasta confirmar el código.|Code delivery will be enabled when email service is connected. You can save your address now; verification requires the code.|O envio será habilitado ao conectar o serviço de e-mail. Salve o endereço agora; a verificação exige o código.|L'envoi sera activé lors de la connexion du service e-mail. Enregistrez l'adresse maintenant; le code est requis.|L'invio sarà attivato collegando il servizio email. Salva ora l'indirizzo; la verifica richiede il codice.")}</p></div>}
      </div>
      {operacion && <form className="fprec-card" onSubmit={ejecutar}>
        <h2>{t("Confirma tu identidad|Confirm your identity|Confirme sua identidade|Confirmez votre identité|Conferma identità")}</h2>
        {operacion==="pending" && <p>{email}</p>}
        {operacion==="removed" && <label className="fprec-check"><input type="checkbox" checked={confirmar} onChange={e=>setConfirmar(e.target.checked)} required/>{t("Confirmo retirar el correo verificado y cualquier cambio pendiente.|I confirm removal of the verified email and pending changes.|Confirmo remover o e-mail verificado e alterações pendentes.|Je confirme le retrait de l'e-mail vérifié et des modifications.|Confermo la rimozione dell'email verificata e delle modifiche.")}</label>}
        <label>{t("Autenticador verificado|Verified authenticator|Autenticador verificado|Authentificateur vérifié|Autenticatore verificato")}<select value={factor} onChange={e=>{setFactor(e.target.value);setOtp("");}} disabled={ocupado}>{factores.map(f=><option key={f.id} value={f.id}>{f.nombre}</option>)}</select></label>
        <label>{t("Código del autenticador (6 dígitos)|Authenticator code (6 digits)|Código do autenticador (6 dígitos)|Code authentificateur (6 chiffres)|Codice autenticatore (6 cifre)")}<input className="fprec-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} required disabled={ocupado}/></label>
        {operacion==="verify" && <label>{t("Código recibido por correo (8 dígitos)|Email code (8 digits)|Código de e-mail (8 dígitos)|Code e-mail (8 chiffres)|Codice email (8 cifre)")}<input className="fprec-code" inputMode="numeric" autoComplete="off" maxLength={8} value={codigo} onChange={e=>setCodigo(e.target.value.replace(/\D/g,"").slice(0,8))} required disabled={ocupado}/></label>}
        <div className="fprec-actions"><button type="button" className="fprec-btn" disabled={ocupado} onClick={cancelar}>{t("Cancelar|Cancel|Cancelar|Annuler|Annulla")}</button><button type="submit" className="fprec-btn primary" disabled={ocupado||cargando||!factor||otp.length!==6||(operacion==="removed"&&!confirmar)||(operacion==="verify"&&codigo.length!==8)}>{t("Confirmar|Confirm|Confirmar|Confirmer|Conferma")}</button></div>
      </form>}
    </>}
    <div className="fprec-card fprec-intro"><LockKeyhole size={23}/><div><h2>{t("Recuperación protegida|Protected recovery|Recuperação protegida|Récupération protégée|Recupero protetto")}</h2><p>{t("Si olvidas tu contraseña, usa la recuperación del correo principal. Si pierdes ambos autenticadores, utiliza la recuperación administrativa de Supabase. El correo de respaldo es información de contacto verificada, no una llave de acceso.|If you forget your password, use primary email recovery. If both authenticators are lost, use Supabase administrative recovery. Backup email is verified contact information, not an access key.|Use o e-mail principal para senha e recuperação administrativa do Supabase se perder ambos os autenticadores. O e-mail de backup não é chave de acesso.|Utilisez l'e-mail principal pour le mot de passe et la récupération administrative Supabase si les deux facteurs sont perdus. L'e-mail de secours n'est pas une clé d'accès.|Usa l'email principale per la password e il recupero amministrativo Supabase se perdi entrambi i fattori. L'email di riserva non è una chiave d'accesso.")}</p></div></div>
    <style>{CSS}</style>
  </div>;
}

const CSS = `
.fprec{display:grid;gap:14px;min-width:0;color:var(--texto);overflow-wrap:anywhere}
.fprec h2,.fprec p{margin:0}.fprec h2{font-size:18px}.fprec p{color:var(--muted);line-height:1.5;font-size:14px}
.fprec-card{background:var(--superficie);border:1px solid var(--linea);border-radius:14px;padding:16px;display:grid;gap:14px;min-width:0}
.fprec-intro,.fprec-row,.fprec-notice{display:flex;align-items:flex-start;gap:10px}.fprec-intro>svg,.fprec-row>svg{color:var(--marca);flex-shrink:0}.fprec-intro>div,.fprec-row>div{flex:1;display:grid;gap:5px;min-width:0}
.fprec-chip{font-size:12px;border-radius:20px;padding:5px 8px;white-space:nowrap}.fprec-chip.ok{color:#166534;background:#DCFCE7}.fprec-chip.pending{color:#92400E;background:#FEF3C7}
.fprec-pending{background:var(--fondo);border:1px solid var(--linea);border-radius:10px;padding:12px;display:grid;gap:10px}
.fprec-notice{color:#F5B942;border:1px solid #B8863080;border-radius:10px;padding:10px}.fprec-notice>svg{flex-shrink:0}
.fprec label{display:grid;gap:7px;font-size:14px;font-weight:600}.fprec input:not([type=checkbox]),.fprec select{width:100%;min-width:0;padding:11px;border:1px solid var(--linea);border-radius:9px;background:var(--fondo);color:var(--texto);font:inherit;box-sizing:border-box}
.fprec input.fprec-code{letter-spacing:6px;text-align:center;font-size:20px}.fprec label.fprec-check{display:flex;align-items:flex-start;gap:8px}.fprec-check input{accent-color:#14B8A6}
.fprec-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}.fprec-btn{display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:9px 12px;border:1px solid var(--linea);border-radius:9px;background:var(--superficie);color:var(--texto);font-size:13px;font-weight:650;cursor:pointer}
.fprec-btn.primary{background:#14B8A6;border-color:#14B8A6;color:#111827}.fprec-btn.danger{background:#FEE2E2;border-color:#FECACA;color:#991B1B}.fprec-btn:disabled{opacity:.45;cursor:not-allowed}
.fprec-msg{border:1px solid var(--linea);background:var(--superficie);padding:12px;border-radius:10px;font-size:14px}.fprec-msg.ok{border-color:#14B8A6}.fprec-msg.error{border-color:#EF4444}
@media(max-width:560px){.fprec-card{padding:12px}.fprec-actions>.fprec-btn{flex:1}.fprec-row{flex-wrap:wrap}}
`;
