"use client";

// FidelizaPRO | Orden 8.3.2.1 | app/panel/preferencias/page.tsx
import {useEffect,useState,type FormEvent,type CSSProperties} from "react";
import {UserRound,Palette,BellRing,ShieldCheck,LockKeyhole,Save} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
import {useIdiomaPanel,useContextoCuentaPanel} from "../EstructuraPanel";
import {CLAVE_IDIOMA,CLAVE_TEMA,IDIOMAS,esIdiomaPanel,type IdiomaPanel} from "../IdiomasPanel";

const KEY="fp_panel_preferences_v1";
const LANGS=["ES","EN","PT","FR","IT"] as const;
type Tema="claro"|"oscuro";
type Preferencias={idioma:IdiomaPanel;tema:Tema;sonido:boolean;actividad:boolean;agenda:boolean;novedades:boolean};
type Perfil={id:string;correo:string;nombre:string;preferencias:Preferencias};
const T={
 titulo:["Mis preferencias","My preferences","Minhas preferências","Mes préférences","Le mie preferenze"],
 intro:["Personaliza tu experiencia en FidelizaPRO.","Personalize your FidelizaPRO experience.","Personalize sua experiência no FidelizaPRO.","Personnalisez votre expérience FidelizaPRO.","Personalizza la tua esperienza FidelizaPRO."],
 perfil:["Mi perfil","My profile","Meu perfil","Mon profil","Il mio profilo"],
 nombre:["Nombre personal","Personal name","Nome pessoal","Nom personnel","Nome personale"],
 correo:["Correo de acceso","Sign-in email","E-mail de acesso","E-mail de connexion","E-mail di accesso"],
 apariencia:["Apariencia e idioma","Appearance and language","Aparência e idioma","Apparence et langue","Aspetto e lingua"],
 claro:["Claro","Light","Claro","Clair","Chiaro"],
 oscuro:["Oscuro","Dark","Escuro","Sombre","Scuro"],
 idioma:["Idioma preferido","Preferred language","Idioma preferido","Langue préférée","Lingua preferita"],
 avisos:["Mis notificaciones","My notifications","Minhas notificações","Mes notifications","Le mie notifiche"],
 actividad:["Actividad comercial y fidelización","Business and loyalty activity","Atividade comercial e fidelização","Activité commerciale et fidélité","Attività commerciale e fedeltà"],
 agenda:["Recordatorios de Agenda","Agenda reminders","Lembretes da agenda","Rappels de l’agenda","Promemoria agenda"],
 novedades:["Novedades de FidelizaPRO","FidelizaPRO updates","Novidades do FidelizaPRO","Actualités FidelizaPRO","Novità di FidelizaPRO"],
 sonido:["Sonido de notificaciones","Notification sound","Som das notificações","Son des notifications","Suono delle notifiche"],
 seguridad:["Seguridad de la cuenta","Account security","Segurança da conta","Sécurité du compte","Sicurezza dell’account"],
 alertas:["Las alertas críticas de seguridad no se desactivan aquí.","Critical security alerts cannot be disabled here.","Alertas críticos de segurança não são desativados aqui.","Les alertes critiques de sécurité ne se désactivent pas ici.","Gli avvisi critici di sicurezza non si disattivano qui."],
 preparar:["Preferencias guardadas para su conexión con el sistema de avisos. No activan notificaciones push ni autorizan mensajes comerciales.","Preferences are saved for notification integration. They do not enable push or authorize marketing messages.","Preferências salvas para integração dos avisos. Não ativam push nem autorizam mensagens comerciais.","Préférences enregistrées pour les notifications. Elles n’activent pas le push ni le marketing.","Preferenze salvate per l’integrazione degli avvisi. Non attivano push né autorizzano messaggi commerciali."],
 clave:["Cambio de contraseña: conexión pendiente","Password change: pending integration","Alteração de senha: integração pendente","Changement de mot de passe : intégration en attente","Cambio password: integrazione in attesa"],
 guardar:["Guardar preferencias","Save preferences","Salvar preferências","Enregistrer les préférences","Salva preferenze"],
 guardando:["Guardando…","Saving…","Salvando…","Enregistrement…","Salvataggio…"],
 listo:["Preferencias guardadas correctamente.","Preferences saved.","Preferências salvas.","Préférences enregistrées.","Preferenze salvate."],
 error:["No fue posible guardar o consultar tu cuenta. Inténtalo nuevamente.","Could not load or save your account. Try again.","Não foi possível consultar ou salvar sua conta. Tente novamente.","Impossible de consulter ou modifier votre compte. Réessayez.","Impossibile consultare o salvare il tuo account. Riprova."],
 invalido:["Escribe un nombre válido de 2 a 120 caracteres.","Enter a valid name of 2–120 characters.","Informe um nome válido de 2 a 120 caracteres.","Saisissez un nom valide de 2 à 120 caractères.","Inserisci un nome valido di 2–120 caratteri."],
 cargar:["Consultando tu cuenta…","Loading your account…","Consultando sua conta…","Chargement du compte…","Caricamento account…"],
 recargar:["Recargar","Reload","Recarregar","Recharger","Ricarica"],
 local:["Datos guardados en tu cuenta. El navegador no permitió aplicar el tema o idioma.","Account saved. The browser could not apply the theme or language.","Conta salva. O navegador não permitiu aplicar o tema ou idioma.","Compte enregistré. Le navigateur n’a pas appliqué le thème ou la langue.","Account salvato. Il browser non ha applicato tema o lingua."]
} as const;
const obj=(v:unknown):Record<string,unknown>=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const texto=(v:unknown)=>typeof v==="string"?v.trim().slice(0,120):"";
const esTema=(v:unknown):v is Tema=>v==="claro"||v==="oscuro";
const bool=(v:unknown)=>typeof v==="boolean"?v:true;
function leerPreferencias(raw:unknown,idioma:IdiomaPanel):Preferencias{
 const p=obj(raw);let i=esIdiomaPanel(p.idioma)?p.idioma:idioma;
 let tema:Tema=esTema(p.tema)?p.tema:"oscuro";
 // Preservar las elecciones locales ya realizadas desde la cabecera.
 try{const a=localStorage.getItem(CLAVE_IDIOMA),b=localStorage.getItem(CLAVE_TEMA);if(esIdiomaPanel(a))i=a;if(esTema(b))tema=b;}catch{}
 return {idioma:i,tema,sonido:bool(p.sonido),actividad:bool(p.actividad),agenda:bool(p.agenda),novedades:bool(p.novedades)};
}
const controles=["actividad","agenda","novedades","sonido"] as const;
export default function PreferenciasPage(){
 const idioma=useIdiomaPanel(); const cuenta=useContextoCuentaPanel();
 const [supabase]=useState(()=>createClient());
 const [perfil,setPerfil]=useState<Perfil|null>(null);
 const [cargando,setCargando]=useState(true),[ocupado,setOcupado]=useState(false);
 const [estado,setEstado]=useState<""|"listo"|"error"|"invalido"|"local">("");
 const [intento,setIntento]=useState(0);
 const t=(k:keyof typeof T)=>T[k][Math.max(0,LANGS.indexOf(idioma))];
 useEffect(()=>{
  let vivo=true;setCargando(true);setEstado("");
  async function cargar(){
   try{
    const {data:{user},error}=await supabase.auth.getUser();
    if(!vivo)return;
    if(error||!user){setPerfil(null);setEstado("error");return;}
    setPerfil({id:user.id,correo:user.email??"",nombre:texto(user.user_metadata?.full_name)||texto(user.user_metadata?.name)||texto(user.email?.split("@")[0]),preferencias:leerPreferencias(user.user_metadata?.[KEY],idioma)});
   }catch{if(vivo){setPerfil(null);setEstado("error");}}
   finally{if(vivo)setCargando(false);}
  }
  void cargar();return()=>{vivo=false;};
 },[supabase,intento,idioma]);
 const cambiar=<K extends keyof Preferencias>(k:K,v:Preferencias[K])=>{setPerfil(p=>p?{...p,preferencias:{...p.preferencias,[k]:v}}:p);setEstado("");};
 async function guardar(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!perfil||ocupado)return;
  const nombre=perfil.nombre.trim();const p=perfil.preferencias;
  if(nombre.length<2||nombre.length>120||/[\u0000-\u001f\u007f]/.test(nombre)){setEstado("invalido");return;}
  if(!esIdiomaPanel(p.idioma)||!esTema(p.tema)||!controles.every(k=>typeof p[k]==="boolean")){setEstado("error");return;}
  setOcupado(true);setEstado("");
  try{
   const {data:{user},error}=await supabase.auth.getUser();
   if(error||!user||user.id!==perfil.id){setPerfil(null);setEstado("error");return;}
   // Solo metadatos personales. Nunca roles, permisos, correo ni datos del negocio.
   const resultado=await supabase.auth.updateUser({data:{full_name:nombre,[KEY]:{idioma:p.idioma,tema:p.tema,actividad:p.actividad,agenda:p.agenda,novedades:p.novedades,sonido:p.sonido}}});
   if(resultado.error||resultado.data.user?.id!==perfil.id){setEstado("error");return;}
   setPerfil(v=>v?{...v,nombre}:v);setEstado("listo");
   window.dispatchEvent(new Event("fp-identidad-comercial-actualizada"));
   try{
    const temaActual=document.querySelector(".fidelizapro-panel")?.getAttribute("data-tema");
    const cambio=p.idioma!==idioma||p.tema!==temaActual;
    localStorage.setItem(CLAVE_IDIOMA,p.idioma);localStorage.setItem(CLAVE_TEMA,p.tema);
    if(cambio)window.location.reload();
   }catch{setEstado("local");}
  }catch{setEstado("error");}finally{setOcupado(false);}
 }
 const caja:CSSProperties={background:"var(--pref-card)",border:"1px solid var(--pref-border)",borderRadius:16,padding:18,display:"grid",gap:13,minWidth:0};
 const fila:CSSProperties={display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"};
 const campo:CSSProperties={width:"100%",boxSizing:"border-box",border:"1px solid var(--pref-border)",borderRadius:9,padding:12,fontSize:16,background:"var(--pref-bg)",color:"inherit",minWidth:0};
 const btn:CSSProperties={border:0,borderRadius:10,padding:"13px 16px",background:"#0F766E",color:"white",fontSize:16,fontWeight:700,cursor:"pointer"};
 const negocio=cuenta?.usuario.id===perfil?.id?cuenta?.negocio:null;
 return <section className="fp-preferencias" style={{maxWidth:850,margin:"0 auto",padding:"16px 12px 28px",display:"grid",gap:16}}>
  <style jsx>{`
   .fp-preferencias{--pref-card:#1F2937;--pref-bg:#111827;--pref-border:#374151;--pref-muted:#CBD5E1;color:#F9FAFB;overflow-wrap:anywhere}
   :global(.fidelizapro-panel[data-tema="claro"]) .fp-preferencias{--pref-card:#FFFFFF;--pref-bg:#F8FAFC;--pref-border:#CBD5E1;--pref-muted:#475569;color:#111827}
   .fp-preferencias h1,.fp-preferencias h2,.fp-preferencias p{margin:0}
   .fp-preferencias button:focus-visible,.fp-preferencias input:focus-visible,.fp-preferencias select:focus-visible{outline:2px solid #14B8A6;outline-offset:3px}
  `}</style>
  <div><h1 style={{fontSize:26}}>{t("titulo")}</h1><p style={{color:"var(--pref-muted)",marginTop:6}}>{t("intro")}</p></div>
  {cargando?<p role="status">{t("cargar")}</p>:!perfil?<div style={caja}><p role="alert">{t("error")}</p><button style={btn} onClick={()=>setIntento(v=>v+1)}>{t("recargar")}</button></div>:<form onSubmit={guardar} style={{display:"grid",gap:16}}>
   <fieldset disabled={ocupado} style={{display:"grid",gap:16,border:0,padding:0,margin:0,minWidth:0}}>
    <article style={caja}>
     <div style={fila}><UserRound color="#14B8A6"/><h2 style={{fontSize:19}}>{t("perfil")}</h2></div>
     {negocio&&<p style={{color:"var(--pref-muted)"}}>{negocio.nombre}</p>}
     <label style={{display:"grid",gap:6}}>{t("nombre")}<input style={campo} value={perfil.nombre} maxLength={120} minLength={2} required autoComplete="name" onChange={e=>{setPerfil(v=>v?{...v,nombre:e.target.value}:v);setEstado("");}}/></label>
     <label style={{display:"grid",gap:6}}>{t("correo")}<input style={campo} value={perfil.correo} readOnly autoComplete="email"/></label>
     <div style={{...fila,color:"var(--pref-muted)",fontSize:14}}><LockKeyhole size={18}/>{t("clave")}</div>
    </article>
    <article style={caja}>
     <div style={fila}><Palette color="#F5B942"/><h2 style={{fontSize:19}}>{t("apariencia")}</h2></div>
     <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>{(["oscuro","claro"] as const).map(tema=><button key={tema} type="button" aria-pressed={perfil.preferencias.tema===tema} onClick={()=>cambiar("tema",tema)} style={{...campo,cursor:"pointer",borderColor:perfil.preferencias.tema===tema?"#14B8A6":"var(--pref-border)",background:perfil.preferencias.tema===tema?"#0F766E":"var(--pref-bg)",color:perfil.preferencias.tema===tema?"white":"inherit"}}>{t(tema)}</button>)}</div>
     <label style={{display:"grid",gap:6}}>{t("idioma")}<select style={campo} value={perfil.preferencias.idioma} onChange={e=>{if(esIdiomaPanel(e.target.value))cambiar("idioma",e.target.value);}}>{IDIOMAS.map(i=><option key={i.codigo} value={i.codigo}>{i.nombre}</option>)}</select></label>
    </article>
    <article style={caja}>
     <div style={fila}><BellRing color="#60A5FA"/><h2 style={{fontSize:19}}>{t("avisos")}</h2></div>
     {controles.map(k=><label key={k} style={{...fila,justifyContent:"space-between",borderBottom:"1px solid var(--pref-border)",padding:"8px 0",cursor:"pointer"}}><span>{t(k)}</span><input aria-label={t(k)} type="checkbox" checked={perfil.preferencias[k]} onChange={e=>cambiar(k,e.target.checked)} style={{width:20,height:20,accentColor:"#14B8A6"}}/></label>)}
     <p style={{color:"var(--pref-muted)",fontSize:13,lineHeight:1.5}}>{t("preparar")}</p>
     <div style={{...fila,fontSize:13}}><ShieldCheck color="#14B8A6" size={22}/><div><strong>{t("seguridad")}</strong><p style={{color:"var(--pref-muted)"}}>{t("alertas")}</p></div></div>
    </article>
    <button type="submit" style={{...btn,opacity:ocupado ? 0.6 : 1,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}><Save size={19}/>{t(ocupado?"guardando":"guardar")}</button>
   </fieldset>
   {estado&&<p role={estado==="listo"||estado==="local"?"status":"alert"} style={{...caja,color:estado==="listo"?"#14B8A6":estado==="local"?"var(--pref-muted)":"#F87171",fontWeight:600}}>{t(estado)}</p>}
  </form>}
 </section>;
}
