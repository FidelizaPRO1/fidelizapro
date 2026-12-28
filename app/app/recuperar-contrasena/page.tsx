"use client";
// FidelizaPRO | Orden 8.3.2.3.1 | app/recuperar-contrasena/page.tsx
import {useEffect,useRef,useState,type FormEvent} from "react";
import Link from "next/link";
import {createClient as createIsolatedClient} from "@supabase/supabase-js";
import {createClient} from "@/lib/supabase/client";
import {CLAVE_IDIOMA,CLAVE_TEMA,IDIOMAS,esIdiomaPanel,type IdiomaPanel} from "../panel/IdiomasPanel";
import {LockKeyhole,Mail,ShieldCheck,Sun,Moon,Eye,EyeOff} from "lucide-react";

const T={
 title:["Seguridad de tu cuenta","Account security","Segurança da conta","Sécurité du compte","Sicurezza dell'account"],
 recover:["Recuperar contraseña","Reset password","Recuperar senha","Réinitialiser le mot de passe","Reimposta password"],
 change:["Cambiar contraseña","Change password","Alterar senha","Changer le mot de passe","Cambia password"],
 description:["Te enviaremos un enlace privado a tu correo de acceso.","We will send a private link to your sign-in email.","Enviaremos um link privado ao seu e-mail de acesso.","Nous enverrons un lien privé à votre adresse de connexion.","Invieremo un link privato alla tua email di accesso."],
 email:["Correo electrónico","Email address","E-mail","Adresse e-mail","Email"],
 send:["Enviar enlace seguro","Send secure link","Enviar link seguro","Envoyer le lien sécurisé","Invia link sicuro"],
 sent:["Si existe una cuenta con ese correo, recibirás un enlace. Revisa también el correo no deseado.","If an account exists, you will receive a link. Check your spam folder too.","Se a conta existir, você receberá um link. Verifique também o spam.","Si un compte existe, vous recevrez un lien. Vérifiez aussi les indésirables.","Se esiste un account, riceverai un link. Controlla anche lo spam."],
 newPassword:["Nueva contraseña","New password","Nova senha","Nouveau mot de passe","Nuova password"],
 repeat:["Confirma tu contraseña","Confirm password","Confirme a senha","Confirmer le mot de passe","Conferma password"],
 help:["Usa al menos 12 caracteres y un máximo de 72 bytes. No reutilices una contraseña de otra cuenta.","Use at least 12 characters and at most 72 bytes. Do not reuse another account's password.","Use pelo menos 12 caracteres e até 72 bytes. Não reutilize a senha de outra conta.","Utilisez au moins 12 caractères et au plus 72 octets. Ne réutilisez pas un autre mot de passe.","Usa almeno 12 caratteri e al massimo 72 byte. Non riutilizzare altre password."],
 save:["Guardar nueva contraseña","Save new password","Salvar nova senha","Enregistrer le nouveau mot de passe","Salva nuova password"],
 invalid:["Revisa la longitud y confirma que las contraseñas coincidan.","Check the length and ensure passwords match.","Verifique o tamanho e se as senhas coincidem.","Vérifiez la longueur et la concordance des mots de passe.","Controlla la lunghezza e che le password coincidano."],
 expired:["No pudimos completar el cambio con este enlace. Solicita uno nuevo.","We could not complete the reset with this link. Request a new one.","Não foi possível alterar com este link. Solicite outro.","Impossible de terminer avec ce lien. Demandez-en un nouveau.","Impossibile completare con questo link. Richiedine uno nuovo."],
 success:["Tu contraseña se cambió correctamente. Ingresa nuevamente con tu nueva contraseña.","Your password was changed. Sign in again with your new password.","Sua senha foi alterada. Entre novamente com a nova senha.","Votre mot de passe a été modifié. Reconnectez-vous.","Password modificata. Accedi di nuovo con la nuova password."],
 revokeError:["Contraseña cambiada. No pudimos confirmar el cierre de todas las sesiones. Intenta cerrarlas nuevamente.","Password changed. We could not confirm all sessions were signed out. Try again.","Senha alterada. Não foi possível confirmar o encerramento de todas as sessões. Tente novamente.","Mot de passe modifié. Impossible de confirmer la fermeture de toutes les sessions. Réessayez.","Password modificata. Impossibile confermare la chiusura di tutte le sessioni. Riprova."],
 retryLogout:["Cerrar sesiones","Sign out sessions","Encerrar sessões","Fermer les sessions","Chiudi sessioni"],
 login:["Ir a iniciar sesión","Go to sign in","Ir para login","Se connecter","Vai al login"],
 back:["Volver a preferencias","Back to preferences","Voltar às preferências","Retour aux préférences","Torna alle preferenze"],
 retry:["Solicitar otro enlace","Request another link","Solicitar outro link","Demander un autre lien","Richiedi un altro link"],
 unavailable:["No pudimos verificar tu cuenta. Inicia sesión nuevamente o solicita la recuperación.","We could not verify your account. Sign in again or request recovery.","Não foi possível verificar sua conta. Entre novamente ou solicite recuperação.","Impossible de vérifier votre compte. Reconnectez-vous ou demandez une récupération.","Impossibile verificare il tuo account. Accedi o richiedi il recupero."],
 processing:["Procesando…","Processing…","Processando…","Traitement…","Elaborazione…"],
 show:["Mostrar contraseña","Show password","Mostrar senha","Afficher le mot de passe","Mostra password"],
 hide:["Ocultar contraseña","Hide password","Ocultar senha","Masquer le mot de passe","Nascondi password"],
 language:["Idioma","Language","Idioma","Langue","Lingua"],
 theme:["Cambiar tema","Change theme","Alterar tema","Changer le thème","Cambia tema"],
 safety:["El enlace es personal y de un solo uso. No lo compartas.","The link is personal and single-use. Do not share it.","O link é pessoal e de uso único. Não compartilhe.","Le lien est personnel et à usage unique. Ne le partagez pas.","Il link è personale e monouso. Non condividerlo."]
} as const;
type Stage="loading"|"request"|"reset"|"expired"|"success"|"revokeError"|"unavailable";
function isolated(){
 return createIsolatedClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,flowType:"implicit"}});
}
export default function RecuperarContrasena(){
 const [idioma,setIdioma]=useState<IdiomaPanel>("ES"),[oscuro,setOscuro]=useState(true);
 const [stage,setStage]=useState<Stage>("loading"),[account,setAccount]=useState(false);
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[repeat,setRepeat]=useState("");
 const [show,setShow]=useState(false),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[invalid,setInvalid]=useState(false),[cooldown,setCooldown]=useState(0);
 const token=useRef(""),lock=useRef(false),loaded=useRef(false),accountId=useRef(""),recovery=useRef<ReturnType<typeof isolated>|null>(null),resetId=useRef(""),globalClosed=useRef(false);
 const t=(k:keyof typeof T)=>T[k][Math.max(0,["ES","EN","PT","FR","IT"].indexOf(idioma))];
 useEffect(()=>{
  if(loaded.current)return; loaded.current=true;
  try{const l=localStorage.getItem(CLAVE_IDIOMA);if(esIdiomaPanel(l))setIdioma(l);setOscuro(localStorage.getItem(CLAVE_TEMA)!=="claro");}catch{}
  const hash=new URLSearchParams(window.location.hash.slice(1)),query=new URLSearchParams(window.location.search);
  const incoming=hash.get("token_hash");
  if(window.location.hash)window.history.replaceState(null,"",window.location.pathname+window.location.search);
  if(incoming!==null){
   if(!/^[a-zA-Z0-9_-]{20,256}$/.test(incoming)){setStage("expired");return;}
   token.current=incoming;setStage("reset");return;
  }
  if(hash.has("error")||query.has("error")){setStage("expired");return;}
  if(query.get("cuenta")==="1"){
   setAccount(true);
   void (async()=>{try{const {data:{user},error}=await createClient().auth.getUser();if(error||!user?.email||!user.email_confirmed_at){setStage("unavailable");return;}accountId.current=user.id;setEmail(user.email);setStage("request");}catch{setStage("unavailable");}})();
  }else setStage("request");
 },[]);
 const cooling=cooldown>0;
 useEffect(()=>{if(!cooling)return;const timer=setInterval(()=>setCooldown(v=>Math.max(0,v-1)),1000);return()=>clearInterval(timer);},[cooling]);
 function language(l:IdiomaPanel){setIdioma(l);try{localStorage.setItem(CLAVE_IDIOMA,l);}catch{}}
 function theme(){setOscuro(!oscuro);try{localStorage.setItem(CLAVE_TEMA,oscuro?"claro":"oscuro");}catch{}}
 async function request(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(lock.current||cooldown>0)return;
  lock.current=true;setBusy(true);
  try{
   let address=email.trim();
   if(account){const {data:{user},error}=await createClient().auth.getUser();if(error||user?.id!==accountId.current||!user.email||!user.email_confirmed_at){setStage("unavailable");return;}address=user.email;}
   // Same response for unknown accounts and delivery errors: no account enumeration.
   await isolated().auth.resetPasswordForEmail(address,{redirectTo:window.location.origin+"/recuperar-contrasena"});
   setSent(true);setCooldown(60);
  }catch{setSent(true);setCooldown(60);}
  finally{lock.current=false;setBusy(false);}
 }
 async function closeSessions(){
  const client=recovery.current;if(!client)return;
  try{
   if(!globalClosed.current){
    const {error}=await client.auth.signOut({scope:"global"});
    if(error){setStage("revokeError");return;}
    globalClosed.current=true;
   }
   // Clear the ordinary browser session only when it belongs to the recovered account.
   const browser=createClient();
   const {data:{session}}=await browser.auth.getSession();
   if(session?.user.id===resetId.current){
    const result=await browser.auth.signOut({scope:"local"});
    if(result.error){setStage("revokeError");return;}
   }
   recovery.current=null;setStage("success");
  }catch{setStage("revokeError");}
 }
 async function reset(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(lock.current)return;setInvalid(false);
  if(password.length<12||new TextEncoder().encode(password).length>72||password!==repeat){setInvalid(true);return;}
  if(!token.current){setStage("expired");return;}
  lock.current=true;setBusy(true);
  const hash=token.current;token.current="";
  try{
   const client=isolated();
   const {data,error}=await client.auth.verifyOtp({token_hash:hash,type:"recovery"});
   if(error||!data.user||!data.session||data.session.user.id!==data.user.id){setStage("expired");return;}
   const changed=await client.auth.updateUser({password});
   if(changed.error||changed.data.user?.id!==data.user.id){await client.auth.signOut({scope:"local"}).catch(()=>{});setStage("expired");return;}
   resetId.current=data.user.id;recovery.current=client;
   await closeSessions();
  }catch{setStage("expired");}
  finally{setPassword("");setRepeat("");setBusy(false);lock.current=false;}
 }
 async function retryClose(){if(lock.current)return;lock.current=true;setBusy(true);try{await closeSessions();}finally{lock.current=false;setBusy(false);}}
 return <main className="fprc" data-theme={oscuro?"dark":"light"}>
  <style>{CSS}</style>
  <section className="fprc-card">
   <header><strong>FidelizaPRO</strong><div className="fprc-tools"><select aria-label={t("language")} value={idioma} onChange={e=>{if(esIdiomaPanel(e.target.value))language(e.target.value);}}>{IDIOMAS.map(i=><option key={i.codigo} value={i.codigo}>{i.codigo}</option>)}</select><button type="button" aria-label={t("theme")} onClick={theme}>{oscuro?<Sun size={20}/>:<Moon size={20}/>}</button></div></header>
   <div className="fprc-symbol"><LockKeyhole size={28}/></div>
   <h1>{t(stage==="reset"?"newPassword":account?"change":"recover")}</h1>
   {stage==="loading"&&<p role="status">{t("processing")}</p>}
   {stage==="request"&&<><p>{t("description")}</p><form onSubmit={request}><label>{t("email")}<input type="email" required autoComplete="email" value={email} readOnly={account} disabled={busy} onChange={e=>setEmail(e.target.value)} /></label><button className="fprc-primary" disabled={busy||cooldown>0}><Mail size={18}/>{busy?t("processing"):t("send")+(cooldown>0?" ("+cooldown+"s)":"")}</button></form>{sent&&<p className="fprc-note" role="status">{t("sent")}</p>}{account&&<Link href="/panel/preferencias">{t("back")}</Link>}</>}
   {stage==="reset"&&<form onSubmit={reset}><p>{t("help")}</p><label>{t("newPassword")}<input type={show?"text":"password"} autoComplete="new-password" required value={password} disabled={busy} onChange={e=>setPassword(e.target.value)}/></label><label>{t("repeat")}<input type={show?"text":"password"} autoComplete="new-password" required value={repeat} disabled={busy} onChange={e=>setRepeat(e.target.value)}/></label><button type="button" onClick={()=>setShow(v=>!v)} disabled={busy}>{show?<EyeOff size={17}/>:<Eye size={17}/>} {t(show?"hide":"show")}</button>{invalid&&<p className="fprc-error" role="alert">{t("invalid")}</p>}<button className="fprc-primary" disabled={busy}><ShieldCheck size={18}/>{t(busy?"processing":"save")}</button></form>}
   {(stage==="expired"||stage==="unavailable")&&<><p className="fprc-error" role="alert">{t(stage)}</p><a className="fprc-action" href="/recuperar-contrasena">{t("retry")}</a></>}
   {stage==="success"&&<p className="fprc-note" role="status">{t("success")}</p>}
   {stage==="revokeError"&&<><p className="fprc-error" role="alert">{t("revokeError")}</p><button disabled={busy} onClick={retryClose}>{t(busy?"processing":"retryLogout")}</button></>}
   {stage!=="reset"&&stage!=="loading"&&<Link href="/login">{t("login")}</Link>}
   <footer><ShieldCheck size={18}/><span>{t("safety")}</span></footer>
  </section>
 </main>;
}
const CSS=[
 ".fprc{--bg:#111827;--card:#1f2937;--field:#111827;--text:#f9fafb;--muted:#cbd5e1;--line:#4b5563;--accent:#14b8a6;min-height:100dvh;display:grid;place-items:center;padding:20px 14px;background:var(--bg);color:var(--text);font-family:Arial,sans-serif}",
 ".fprc[data-theme=light]{--bg:#f1f5f9;--card:#fff;--field:#f8fafc;--text:#111827;--muted:#475569;--line:#cbd5e1;--accent:#0f766e}.fprc *{box-sizing:border-box}.fprc-card{display:grid;gap:16px;width:100%;max-width:460px;padding:clamp(18px,5vw,30px);background:var(--card);border:1px solid var(--line);border-radius:18px;overflow-wrap:anywhere}.fprc header,.fprc-tools,.fprc footer{display:flex;align-items:center;gap:10px}.fprc header{justify-content:space-between;flex-wrap:wrap}.fprc header strong{color:var(--accent);font-size:25px}.fprc-tools select,.fprc-tools button{width:auto;min-width:44px}.fprc-symbol{display:grid;place-items:center;margin:0 auto;background:#14b8a622;color:var(--accent);border-radius:50%;width:58px;height:58px}.fprc h1,.fprc p{margin:0}.fprc h1{font-size:24px;text-align:center}.fprc p{line-height:1.5;color:var(--muted)}.fprc form,.fprc label{display:grid;gap:9px;min-width:0}.fprc form{gap:14px}.fprc input,.fprc button,.fprc select{font:inherit;border:1px solid var(--line);border-radius:9px;background:var(--field);color:var(--text);min-height:46px;padding:10px;width:100%;min-width:0}.fprc button,.fprc-action{display:flex;gap:8px;align-items:center;justify-content:center;cursor:pointer;font-weight:700}.fprc button:disabled{opacity:.55;cursor:not-allowed}.fprc-primary,.fprc-action{background:#0f766e!important;color:white!important;border-color:#0f766e!important;border-radius:9px;padding:13px}.fprc a{color:var(--accent);text-align:center;font-weight:650}.fprc-note,.fprc-error{border:1px solid var(--accent);border-radius:10px;padding:12px}.fprc-error{border-color:#ef4444}.fprc footer{font-size:13px;color:var(--muted);border-top:1px solid var(--line);padding-top:14px}.fprc footer svg{color:var(--accent);flex-shrink:0}.fprc :focus-visible{outline:2px solid var(--accent);outline-offset:3px}"
].join("\n");
