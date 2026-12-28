"use client";
// FidelizaPRO | NEG-38.4.2.4.2 | app/login/page.tsx
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Mail, LockKeyhole, ArrowRight, ShieldCheck, Sun, Moon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CLAVE_IDIOMA, CLAVE_TEMA, IDIOMAS, esIdiomaPanel, type IdiomaPanel } from "../panel/IdiomasPanel";

type Mode = "password" | "email";
type Message = "password_error" | "send_info" | "send_error" | "otp_error" | null;
type Translation = readonly [string,string,string,string,string];

const textos:Record<string,Translation> = {
  title:["Iniciar sesión","Sign in","Entrar","Se connecter","Accedi"],
  subtitle:["Ingresa a la plataforma de tu negocio.","Sign in to your business platform.","Entre na plataforma do seu negócio.","Accédez à la plateforme de votre entreprise.","Accedi alla piattaforma della tua attività."],
  passwordMode:["Con contraseña","With password","Com senha","Avec mot de passe","Con password"],
  emailMode:["Con enlace al correo","With email link","Com link por e-mail","Avec lien e-mail","Con link email"],
  email:["Correo electrónico","Email address","E-mail","Adresse e-mail","Indirizzo email"],
  emailPlaceholder:["correo@ejemplo.com","name@example.com","nome@exemplo.com","nom@exemple.com","nome@esempio.com"],
  password:["Contraseña","Password","Senha","Mot de passe","Password"],
  passwordPlaceholder:["Tu contraseña","Your password","Sua senha","Votre mot de passe","La tua password"],
  enter:["Entrar a mi cuenta","Sign in to my account","Entrar na minha conta","Accéder à mon compte","Accedi al mio account"],
  send:["Enviar enlace seguro","Send secure link","Enviar link seguro","Envoyer un lien sécurisé","Invia link sicuro"],
  resend:["Reenviar enlace","Resend link","Reenviar link","Renvoyer le lien","Invia di nuovo"],
  processing:["Procesando…","Processing…","Processando…","Traitement…","Elaborazione…"],
  hint:["Para cuentas existentes, incluidos los colaboradores autorizados. No necesitas volver a registrarte.","For existing accounts, including authorized staff. No need to register again.","Para contas existentes, incluindo colaboradores autorizados. Não é necessário se cadastrar novamente.","Pour les comptes existants, y compris le personnel autorisé. Il n'est pas nécessaire de se réinscrire.","Per gli account esistenti, incluso il personale autorizzato. Non devi registrarti di nuovo."],
  invitation:["¿Es tu primera vez como colaborador? Abre la invitación privada que te envió tu negocio.","First time as a team member? Open the private invitation sent by your business.","É sua primeira vez como colaborador? Abra o convite privado enviado pela empresa.","Première connexion comme collaborateur ? Ouvrez l'invitation privée envoyée par votre entreprise.","Prima volta come collaboratore? Apri l'invito privato inviato dalla tua attività."],
  send_info:["Si tienes una cuenta con este correo, revisa tu bandeja de entrada. Abre el enlace en este mismo navegador o escribe el código recibido.","If you have an account with this email, check your inbox. Open the link in this browser or enter the code you received.","Se você tem uma conta com este e-mail, verifique sua caixa de entrada. Abra o link neste navegador ou digite o código recebido.","Si vous avez un compte avec cette adresse, consultez votre boîte de réception. Ouvrez le lien dans ce navigateur ou saisissez le code reçu.","Se hai un account con questa email, controlla la posta. Apri il link in questo browser o inserisci il codice ricevuto."],
  send_error:["No se pudo completar la solicitud. Espera un momento e inténtalo nuevamente.","Unable to complete the request. Wait a moment and try again.","Não foi possível concluir a solicitação. Aguarde e tente novamente.","Impossible de terminer la demande. Patientez et réessayez.","Impossibile completare la richiesta. Attendi e riprova."],
  password_error:["No se pudo iniciar sesión. Revisa tu correo y contraseña.","Unable to sign in. Check your email and password.","Não foi possível entrar. Verifique seu e-mail e senha.","Connexion impossible. Vérifiez votre adresse et votre mot de passe.","Accesso non riuscito. Controlla email e password."],
  otp_error:["No se pudo verificar el código. Revisa los datos o solicita otro enlace.","Unable to verify the code. Check your details or request another link.","Não foi possível verificar o código. Confira os dados ou solicite outro link.","Code non vérifié. Vérifiez vos données ou demandez un autre lien.","Impossibile verificare il codice. Controlla i dati o richiedi un altro link."],
  otp:["Código del correo (si lo recibiste)","Email code (if received)","Código do e-mail (se recebeu)","Code reçu par e-mail (si reçu)","Codice email (se ricevuto)"],
  verify:["Verificar código","Verify code","Verificar código","Vérifier le code","Verifica codice"],
  registerPrompt:["¿Todavía no tienes cuenta?","Don't have an account yet?","Ainda não tem conta?","Vous n'avez pas encore de compte ?","Non hai ancora un account?"],
  register:["Regístrate aquí","Register here","Cadastre-se aqui","Inscrivez-vous ici","Registrati qui"],
  secure:["Acceso protegido por FidelizaPRO","Secure access by FidelizaPRO","Acesso protegido por FidelizaPRO","Accès sécurisé par FidelizaPRO","Accesso protetto da FidelizaPRO"],
  language:["Idioma","Language","Idioma","Langue","Lingua"],
  theme:["Cambiar tema","Change theme","Alterar tema","Changer de thème","Cambia tema"]
};

const CSS=[
  ".fpl{--bg:#111827;--card:#1f2937;--field:#111827;--line:#4b5563;--text:#f9fafb;--muted:#9ca3af;--accent:#14b8a6;--blue:#2563eb;min-height:100dvh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--text);padding:24px 14px;font-family:Arial,sans-serif}",
  ".fpl[data-theme=light]{--bg:#f1f5f9;--card:#fff;--field:#f8fafc;--line:#cbd5e1;--text:#111827;--muted:#475569;--accent:#0f766e}",
  ".fpl *{box-sizing:border-box}.fpl-card{width:100%;max-width:420px;padding:clamp(16px,5vw,32px);border-radius:18px;background:var(--card);border:1px solid var(--line);display:grid;gap:16px;overflow-wrap:anywhere}",
  ".fpl-head{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}.fpl h1,.fpl h2,.fpl p{margin:0}.fpl h1{font-size:28px;letter-spacing:-.8px;text-align:center}.fpl h2{font-size:22px;text-align:center}.fpl p{line-height:1.5}.fpl-muted{color:var(--muted);font-size:14px;line-height:1.45}.fpl-center{text-align:center}",
  ".fpl-tools{display:flex;gap:6px;align-items:center;justify-content:center}.fpl-tools button,.fpl-tools select{min-width:44px;width:auto;min-height:44px;padding:7px}",
  ".fpl button,.fpl input,.fpl select{font:inherit;color:var(--text);border:1px solid var(--line);border-radius:9px;background:var(--field);min-height:46px;padding:11px 12px;max-width:100%}.fpl input{width:100%}.fpl button{display:inline-flex;justify-content:center;align-items:center;gap:8px;font-weight:700;cursor:pointer;width:100%}.fpl button:disabled{opacity:.6;cursor:not-allowed}.fpl button:focus-visible,.fpl input:focus-visible,.fpl select:focus-visible,.fpl a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
  ".fpl-form{display:grid;gap:13px}.fpl label{display:grid;gap:7px;font-size:14px;font-weight:600}.fpl-primary{background:#2563eb!important;border-color:#2563eb!important;color:white!important}.fpl-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.fpl-tabs button{font-size:13px;padding:9px;line-height:1.25}.fpl-tabs button[aria-pressed=true]{background:#2563eb22;border-color:#2563eb}.fpl-note{border:1px solid var(--accent);border-radius:10px;padding:11px;font-size:14px;line-height:1.5}.fpl-error{border-color:#ef4444}.fpl-otp{text-align:center;letter-spacing:.2em;font-size:20px!important}.fpl-link{color:var(--accent);font-weight:650}.fpl-footer{display:flex;gap:6px;align-items:center;justify-content:center;font-size:12px;color:var(--muted)}.fpl-footer svg{color:var(--accent);flex-shrink:0}"
].join("\n");

export default function LoginPage(){
  const supabase=useMemo(()=>createClient(),[]);
  const [idioma,setIdioma]=useState<IdiomaPanel>("ES");
  const [oscuro,setOscuro]=useState(true);
  const [mode,setMode]=useState<Mode>("password");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [otp,setOtp]=useState("");
  const [message,setMessage]=useState<Message>(null);
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [cooldown,setCooldown]=useState(0);
  const lock=useRef(false);
  const sentTo=useRef("");

  const lang=Math.max(0,["ES","EN","PT","FR","IT"].indexOf(idioma));
  const t=(k:string)=>textos[k]?.[lang]??textos[k]?.[0]??k;

  useEffect(()=>{
    try{
      const l=localStorage.getItem(CLAVE_IDIOMA);
      if(esIdiomaPanel(l))setIdioma(l);
      const th=localStorage.getItem(CLAVE_TEMA);
      if(th==="claro"||th==="oscuro")setOscuro(th==="oscuro");
    }catch{}
  },[]);
  const cooling=cooldown>0;
  useEffect(()=>{
    if(!cooling)return;
    const timer=setInterval(()=>setCooldown(v=>Math.max(0,v-1)),1000);
    return()=>clearInterval(timer);
  },[cooling]);

  function setLanguage(l:IdiomaPanel){
    setIdioma(l);
    try{localStorage.setItem(CLAVE_IDIOMA,l);}catch{}
  }
  function toggleTheme(){
    const next=!oscuro;
    setOscuro(next);
    try{localStorage.setItem(CLAVE_TEMA,next?"oscuro":"claro");}catch{}
  }
  function setMethod(next:Mode){
    if(lock.current)return;
    setMode(next);setPassword("");setOtp("");setMessage(null);
  }
  function updateEmail(value:string){
    setEmail(value);setSent(false);setOtp("");setMessage(null);sentTo.current="";
  }
  async function run(fn:()=>Promise<void>,failure:Message){
    if(lock.current)return;
    lock.current=true;setBusy(true);setMessage(null);
    try{await fn();}
    catch{setMessage(failure);}
    finally{lock.current=false;setBusy(false);}
  }
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const address=email.trim().toLowerCase();
    if(!address)return;
    if(mode==="password"){
      void run(async()=>{
        const {data,error}=await supabase.auth.signInWithPassword({email:address,password});
        setPassword("");
        if(error||!data.session||!data.user){setMessage("password_error");return;}
        // Conserva el retorno original del inicio de sesion.
        window.location.replace("/panel");
      },"password_error");
      return;
    }
    if(cooldown>0)return;
    void run(async()=>{
      const {error}=await supabase.auth.signInWithOtp({
        email:address,
        options:{
          shouldCreateUser:false,
          emailRedirectTo:window.location.origin+"/equipo/aceptar"
        }
      });
      setCooldown(60);
      if(error){
        // No revelar si la direccion pertenece a una cuenta registrada.
        setMessage("send_info");setSent(true);sentTo.current=address;setOtp("");
        return;
      }
      sentTo.current=address;setSent(true);setOtp("");setMessage("send_info");
    },"send_error");
  }
  function verify(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!sentTo.current||!/^\d{6,10}$/.test(otp))return;
    void run(async()=>{
      const {data,error}=await supabase.auth.verifyOtp({
        email:sentTo.current,token:otp,type:"email"
      });
      setOtp("");
      if(error||!data.session||!data.user){setMessage("otp_error");return;}
      window.location.replace("/panel");
    },"otp_error");
  }

  return <main className="fpl" data-theme={oscuro?"dark":"light"}>
    <style>{CSS}</style>
    <section className="fpl-card" aria-busy={busy}>
      <div className="fpl-head">
        <h1><span style={{color:"#2563EB"}}>Fideliza</span><span style={{color:"var(--accent)"}}>PRO</span></h1>
        <div className="fpl-tools">
          <select aria-label={t("language")} value={idioma} onChange={e=>setLanguage(e.target.value as IdiomaPanel)}>
            {IDIOMAS.map(i=><option value={i.codigo} key={i.codigo}>{i.codigo}</option>)}
          </select>
          <button type="button" aria-label={t("theme")} onClick={toggleTheme}>{oscuro?<Sun size={20}/>:<Moon size={20}/>}</button>
        </div>
      </div>
      <h2>{t("title")}</h2>
      <p className="fpl-center fpl-muted">{t("subtitle")}</p>
      <div className="fpl-tabs" role="group" aria-label={t("title")}>
        <button type="button" aria-pressed={mode==="password"} disabled={busy} onClick={()=>setMethod("password")}>
          <LockKeyhole size={17}/>{t("passwordMode")}
        </button>
        <button type="button" aria-pressed={mode==="email"} disabled={busy} onClick={()=>setMethod("email")}>
          <Mail size={17}/>{t("emailMode")}
        </button>
      </div>
      {mode==="email"&&<p className="fpl-muted">{t("hint")}</p>}
      <form className="fpl-form" onSubmit={submit}>
        <label htmlFor="email">{t("email")}
          <input id="email" type="email" required autoComplete="email" maxLength={254} value={email} disabled={busy} onChange={e=>updateEmail(e.target.value)} placeholder={t("emailPlaceholder")}/>
        </label>
        {mode==="password"&&<label htmlFor="password">{t("password")}
          <input id="password" type="password" required autoComplete="current-password" value={password} disabled={busy} onChange={e=>setPassword(e.target.value)} placeholder={t("passwordPlaceholder")}/>
        </label>}
        <button type="submit" className="fpl-primary" disabled={busy||(mode==="email"&&cooldown>0)}>
          {mode==="password"?<ArrowRight size={18}/>:<Mail size={18}/>}
          {busy?t("processing"):mode==="password"?t("enter"):cooldown>0?t("resend")+" ("+cooldown+"s)":sent?t("resend"):t("send")}
        </button>
      </form>
      {message&&<p className={"fpl-note "+(message==="send_info"?"":"fpl-error")} role="status">{t(message)}</p>}
      {mode==="email"&&sent&&<form className="fpl-form" onSubmit={verify}>
        <label htmlFor="otp">{t("otp")}
          <input id="otp" className="fpl-otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} required value={otp} disabled={busy} onChange={e=>setOtp(e.target.value.replace(/[^0-9]/g,""))}/>
        </label>
        <button type="submit" disabled={busy||!/^[0-9]{6,10}$/.test(otp)}>{t("verify")}</button>
      </form>}
      {mode==="email"&&<p className="fpl-muted">{t("invitation")}</p>}
      <p className="fpl-center fpl-muted">{t("registerPrompt")}{" "}<Link href="/registro" className="fpl-link">{t("register")}</Link></p>
      <div className="fpl-footer"><ShieldCheck size={16}/>{t("secure")}</div>
    </section>
  </main>;
}
