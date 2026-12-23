"use client";

/** FidelizaPRO · NEG-25.2.4.2.3.1
 * Conector del portal personal. No usa service_role ni consulta saldos por id de cliente.
 * La ruta servidor suministra exclusivamente la marca pública.
 */
import {useCallback,useEffect,useRef,useState,useMemo,type FormEvent,type ReactNode} from "react";
import {Bell, BellRing, Gift, LockKeyhole, RefreshCw, Volume2, VolumeX, MessageCircle, UserRound} from "lucide-react";
import {createClient} from "../../../lib/supabase/client";
import InterfazCliente,{MarcaFidelizaPRO,type IdiomaCliente,type MarcaCliente,type InterfazClienteProps} from "./InterfazCliente";

type Evento={id:string;event_type:string;title:string;body:string;created_at:string;read_at:string|null};
type Contexto={business_id:string;cliente:{id:string;nombre:string;puntos:string};qr_token:string|null;sonido:boolean;notificaciones_pendientes:number;notificaciones:Evento[]};
type Props={businessId:string;marca:MarcaCliente;whatsapp?:string|null;logoFideliza?:string|null};
const texto={
 ES:["Accede a tu tarjeta","Correo electrónico","Contraseña","Iniciar sesión","Cargando…","No se pudo completar la solicitud. Inténtalo nuevamente.","Vincula tu cuenta","Introduce el código de invitación de tu negocio.","Código de invitación","Vincular","Vincular mi propia ficha como administrador","Cerrar sesión","Puntos disponibles","Saldo general de fidelización","Mi perfil","Sonido de notificaciones","Probar sonido","Marcar como leído","No tienes notificaciones.","Actualiza tus datos con el negocio mientras habilitamos la edición personal.","Actualizar","WhatsApp del negocio","Escribe o modifica tu mensaje","Abrir WhatsApp","Hola, soy","Me interesa conocer los productos y promociones de","¿Podrían darme más información?","No encontramos una única ficha con tu correo verificado. Solicita una invitación al negocio.","No se pudo reproducir el sonido. Revisa el volumen y vuelve a intentarlo.","Avisos recientes","No leído","Leído","Tu acceso está protegido. Usa el mismo correo registrado en el negocio."],
 EN:["Access your card","Email","Password","Sign in","Loading…","Couldn't complete the request. Please try again.","Link your account","Enter the invitation code from your business.","Invitation code","Link","Link my own record as administrator","Sign out","Available points","General loyalty balance","My profile","Notification sound","Test sound","Mark as read","You have no notifications.","Update your details with the business until personal editing is available.","Refresh","Business WhatsApp","Write or edit your message","Open WhatsApp","Hello, I'm","I'd like to know about the products and offers at","Could you give me more information?","We couldn't find a single record with your verified email. Ask the business for an invitation.","Couldn't play the sound. Check your volume and try again.","Recent notifications","Unread","Read","Your access is protected. Use the email registered with the business."],
 PT:["Acesse seu cartão","E-mail","Senha","Entrar","Carregando…","Não foi possível concluir. Tente novamente.","Vincule sua conta","Digite o código de convite do negócio.","Código de convite","Vincular","Vincular meu cadastro como administrador","Sair","Pontos disponíveis","Saldo geral de fidelidade","Meu perfil","Som das notificações","Testar som","Marcar como lida","Você não tem notificações.","Atualize seus dados com o negócio até habilitarmos a edição pessoal.","Atualizar","WhatsApp do negócio","Escreva ou edite sua mensagem","Abrir WhatsApp","Olá, sou","Gostaria de conhecer os produtos e promoções de","Poderiam me dar mais informações?","Não encontramos um único cadastro com seu e-mail verificado. Peça um convite ao negócio.","Não foi possível reproduzir o som. Verifique o volume.","Avisos recentes","Não lida","Lida","Seu acesso é protegido. Use o e-mail cadastrado no negócio."],
 FR:["Accédez à votre carte","E-mail","Mot de passe","Se connecter","Chargement…","Impossible de terminer. Réessayez.","Associez votre compte","Saisissez le code d’invitation du commerce.","Code d’invitation","Associer","Associer ma fiche en tant qu’administrateur","Se déconnecter","Points disponibles","Solde général de fidélité","Mon profil","Son des notifications","Tester le son","Marquer comme lu","Vous n’avez pas de notifications.","Mettez vos données à jour auprès du commerce en attendant la modification personnelle.","Actualiser","WhatsApp du commerce","Écrivez ou modifiez votre message","Ouvrir WhatsApp","Bonjour, je suis","Je souhaite découvrir les produits et offres de","Pourriez-vous me donner plus d’informations ?","Aucune fiche unique ne correspond à votre e-mail vérifié. Demandez une invitation.","Impossible de jouer le son. Vérifiez le volume.","Notifications récentes","Non lu","Lu","Votre accès est protégé. Utilisez l’e-mail enregistré auprès du commerce."],
 IT:["Accedi alla tua carta","E-mail","Password","Accedi","Caricamento…","Impossibile completare la richiesta. Riprova.","Collega il tuo account","Inserisci il codice di invito dell’attività.","Codice di invito","Collega","Collega la mia scheda come amministratore","Esci","Punti disponibili","Saldo generale fedeltà","Il mio profilo","Suono delle notifiche","Prova suono","Segna come letto","Non hai notifiche.","Aggiorna i tuoi dati presso l’attività finché la modifica personale non sarà disponibile.","Aggiorna","WhatsApp dell’attività","Scrivi o modifica il messaggio","Apri WhatsApp","Ciao, sono","Vorrei conoscere i prodotti e le promozioni di","Potreste darmi maggiori informazioni?","Non abbiamo trovato una sola scheda con la tua e-mail verificata. Chiedi un invito.","Impossibile riprodurre il suono. Controlla il volume.","Avvisi recenti","Non letto","Letto","Il tuo accesso è protetto. Usa l’e-mail registrata presso l’attività."]
} as const;
const locales={ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const safePhone=(v?:string|null)=>{const n=(v??"").replace(/[\s()+-]/g,"");return /^[1-9]\d{6,14}$/.test(n)?n:"";};
function parse(v:unknown,businessId:string):Contexto|null {
 if(v===null)return null;
 if(!v||typeof v!=="object")throw new Error("Invalid response");
 const d=v as Contexto;
 if(d.business_id!==businessId||!d.cliente||!UUID.test(d.cliente.id)||typeof d.cliente.nombre!=="string"||!/^[-]?\d+$/.test(d.cliente.puntos)||typeof d.sonido!=="boolean"||!Array.isArray(d.notificaciones)||!Number.isSafeInteger(d.notificaciones_pendientes)||d.notificaciones_pendientes<0)throw new Error("Invalid response");
 return d;
}
export default function ClienteConectado(p:Props) {
 const supabase=useMemo(()=>createClient(),[]);
 const [idioma,setIdioma]=useState<IdiomaCliente>("ES");
 const [oscuro,setOscuro]=useState(true);
 const [fase,setFase]=useState<"cargando"|"login"|"vincular"|"listo"|"error">("cargando");
 const [ctx,setCtx]=useState<Contexto|null>(null);
 const [correo,setCorreo]=useState("");
 const [clave,setClave]=useState("");
 const [token,setToken]=useState("");
 const [puedeVincular,setPuedeVincular]=useState(false);
 const [ocupado,setOcupado]=useState(false);
 const [error,setError]=useState("");
 const [mensaje,setMensaje]=useState<string|null>(null);
 const [audioError,setAudioError]=useState(false);
 const mounted=useRef(false);
 const generation=useRef(0);
 const owner=useRef<string|null>(null);
 const snapshot=useRef<{ids:Set<string>;latest:number}|null>(null);
 const audio=useRef<AudioContext|null>(null);
 const updating=useRef(false);
 const t=texto[idioma];
 const phone=safePhone(p.whatsapp);

 useEffect(()=>{
   try {const i=localStorage.getItem("fp-idioma-cliente");if(i&&Object.hasOwn(texto,i))setIdioma(i as IdiomaCliente);
   const tema=localStorage.getItem("fp-tema-cliente");if(tema==="claro")setOscuro(false);}catch{}
 },[]);
 function cambiarIdioma(i:IdiomaCliente){setIdioma(i);try{localStorage.setItem("fp-idioma-cliente",i);}catch{}}
 function cambiarTema(){setOscuro(v=>{try{localStorage.setItem("fp-tema-cliente",v?"claro":"oscuro");}catch{}return !v;});}
 const desbloquear=useCallback(async()=>{
   try{
     const C=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
     if(!C)return false;
     if(!audio.current||audio.current.state==="closed")audio.current=new C();
     if(audio.current.state!=="running")await audio.current.resume();
     return audio.current.state==="running";
   }catch{return false;}
 },[]);
 const sonar=useCallback(()=>{
   try{
     const a=audio.current;if(!a||a.state!=="running")return false;
     const ahora=a.currentTime;
     [523.25,659.25].forEach((f,i)=>{
       const o=a.createOscillator(),g=a.createGain(),inicio=ahora+i*.12;
       o.type="sine";o.frequency.value=f;
       g.gain.setValueAtTime(.0001,inicio);
       g.gain.exponentialRampToValueAtTime(.032,inicio+.025);
       g.gain.exponentialRampToValueAtTime(.0001,inicio+.19);
       o.connect(g);g.connect(a.destination);o.start(inicio);o.stop(inicio+.21);
     });
     return true;
   }catch{return false;}
 },[]);
 // Los avisos anteriores no suenan al acceder. Solo eventos nuevos posteriores
 // a la primera lectura, una vez por lote, mientras la pantalla está visible.
 const aplicar=useCallback((d:Contexto)=>{
   const old=snapshot.current;
   const ids=new Set(d.notificaciones.map(n=>n.id));
   const latest=Math.max(old?.latest??0,...d.notificaciones.map(n=>Date.parse(n.created_at)).filter(Number.isFinite));
   if(old&&d.sonido&&document.visibilityState==="visible"&&d.notificaciones.some(n=>!n.read_at&&!old.ids.has(n.id)&&Date.parse(n.created_at)>=old.latest))sonar();
   snapshot.current={ids,latest};setCtx(d);setFase("listo");
 },[sonar]);
 const load=useCallback(async(init=false)=>{
   if(updating.current&&!init)return;
   const seq=++generation.current;
   updating.current=true;
   try{
     const {data:{user},error:authError}=await supabase.auth.getUser();
     if(!mounted.current||seq!==generation.current)return;
     if(!user){
       owner.current=null;snapshot.current=null;setCtx(null);
       setPuedeVincular(false);setFase("login");return;
     }
     if(authError)throw authError;
     if(owner.current!==user.id){owner.current=user.id;snapshot.current=null;setCtx(null);}
     const {data,error:rpcError}=await supabase.rpc("fp_cliente_mi_contexto",{p_business_id:p.businessId});
     if(!mounted.current||seq!==generation.current)return;
     if(rpcError)throw rpcError;
     const d=parse(data,p.businessId);
     if(d){setError("");aplicar(d);return;}
     setCtx(null);snapshot.current=null;setFase("vincular");
     // Solo muestra el atajo para la propia cuenta administrativa autorizada.
     const {data:membership}=await supabase.from("business_members")
       .select("role").eq("business_id",p.businessId).eq("user_id",user.id)
       .eq("is_active",true).in("role",["owner","admin"]).maybeSingle();
     if(mounted.current&&seq===generation.current)setPuedeVincular(!!membership&&!!user.email_confirmed_at);
   }catch{
      if(mounted.current&&seq===generation.current){setCtx(null);setFase("error");}
   }finally{if(seq===generation.current)updating.current=false;}
 },[supabase,p.businessId,aplicar]);
 useEffect(()=>{
   mounted.current=true;setCtx(null);setFase("cargando");void load(true);
   const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
     if(event==="SIGNED_OUT"||(!session&&event!=="INITIAL_SESSION")){
       ++generation.current;updating.current=false;owner.current=null;snapshot.current=null;setCtx(null);setPuedeVincular(false);setFase("login");
     }else if(event==="SIGNED_IN"&&session&&owner.current!==session.user.id){
       ++generation.current;setCtx(null);snapshot.current=null;setFase("cargando");window.setTimeout(()=>{if(mounted.current)void load(true);},0);
     }
   });
   const refrescar=()=>{if(document.visibilityState==="visible"&&owner.current)void load();};
   const timer=window.setInterval(refrescar,30000);
   window.addEventListener("focus",refrescar);document.addEventListener("visibilitychange",refrescar);
   return ()=>{mounted.current=false;++generation.current;updating.current=false;subscription.unsubscribe();window.clearInterval(timer);window.removeEventListener("focus",refrescar);document.removeEventListener("visibilitychange",refrescar);};
 },[supabase,load]);
 useEffect(()=>{
   if(fase!=="listo"||!ctx?.sonido)return;
   const activar=()=>{void desbloquear();};
   document.addEventListener("pointerdown",activar,{once:true});
   document.addEventListener("keydown",activar,{once:true});
   return()=>{document.removeEventListener("pointerdown",activar);document.removeEventListener("keydown",activar);};
 },[fase,ctx?.sonido,desbloquear]);
 useEffect(()=>()=>{if(audio.current){void audio.current.close().catch(()=>{});audio.current=null;}},[]);
 async function entrar(e:FormEvent){e.preventDefault();if(ocupado)return;setOcupado(true);setError("");
   try{const {error}=await supabase.auth.signInWithPassword({email:correo.trim(),password:clave});setClave("");if(error)throw error;await load(true);}
   catch{setError(t[5]);}finally{setOcupado(false);}
 }
 async function aceptar(codigo:string){
   const {data,error}=await supabase.rpc("fp_cliente_aceptar_acceso",{p_business_id:p.businessId,p_token:codigo});
   if(error||!data?.success)throw new Error("Access denied");
   setToken("");await load(true);
 }
 async function vincular(e:FormEvent){e.preventDefault();if(ocupado)return;setOcupado(true);setError("");
   try{await aceptar(token.trim().toLowerCase());}catch{setError(t[5]);}finally{setOcupado(false);}
 }
 async function autoVincular(){
   if(ocupado||!puedeVincular)return;setOcupado(true);setError("");
   try{
     const {data:{user},error}=await supabase.auth.getUser();
     if(error||!user?.email||!user.email_confirmed_at)throw new Error("No verified account");
     // La búsqueda se limita al correo propio, al negocio y a un máximo de dos
     // resultados; el RPC administrador y la aceptación verifican la autorización.
     const {data:clientes,error:customerError}=await supabase.from("customers").select("id")
       .eq("business_id",p.businessId).eq("email",user.email.trim()).limit(2);
     if(customerError||clientes?.length!==1){setError(t[27]);return;}
     const {data:inv,error:invError}=await supabase.rpc("fp_cliente_invitar_acceso",{p_business_id:p.businessId,p_customer_id:clientes[0].id});
     if(invError||typeof inv?.token!=="string")throw new Error("Invite failed");
     await aceptar(inv.token);
   }catch{setError(t[5]);}finally{setOcupado(false);}
 }
 async function salir(){if(ocupado)return;setOcupado(true);setError("");
   try{const {error}=await supabase.auth.signOut({scope:"local"});if(error)throw error;
     ++generation.current;owner.current=null;updating.current=false;snapshot.current=null;
     setCtx(null);setMensaje(null);setPuedeVincular(false);setFase("login");
   }catch{setError(t[5]);}finally{setOcupado(false);}
 }
 async function sonido(v:boolean){if(ocupado)return;setOcupado(true);setError("");
   if(v)void desbloquear();
   try{const {data,error}=await supabase.rpc("fp_cliente_preferencia_sonido",{p_business_id:p.businessId,p_enabled:v});
       if(error||data!==true)throw new Error();await load(true);}
   catch{setError(t[5]);}finally{setOcupado(false);}
 }
 async function leer(eventId:string){if(ocupado)return;setOcupado(true);setError("");
   try{const {data,error}=await supabase.rpc("fp_cliente_marcar_aviso_leido",{p_business_id:p.businessId,p_event_id:eventId});
     if(error||data!==true)throw new Error();await load(true);}
   catch{setError(t[5]);}finally{setOcupado(false);}
 }
 function fecha(s:string){try{return new Intl.DateTimeFormat(locales[idioma],{dateStyle:"medium",timeStyle:"short"}).format(new Date(s));}catch{return "";}}
 function puntos(s:string){try{return BigInt(s).toLocaleString(locales[idioma]);}catch{return s;}}
 const controlIdioma=<select className="fpc-input" aria-label="Idioma / Language" value={idioma} onChange={e=>cambiarIdioma(e.target.value as IdiomaCliente)}>{Object.keys(texto).map(i=><option key={i}>{i}</option>)}</select>;
 const marca=<><div className="fpc-top"><strong className="fpc-brand"><MarcaFidelizaPRO/></strong>{controlIdioma}</div>{p.marca.logo&&<img className="fpc-logo" src={p.marca.logo} alt="" referrerPolicy="no-referrer"/>}<h1>{p.marca.nombre}</h1></>;
 if(fase!=="listo"||!ctx){
   return <main className="fpc-gate"><style>{CSS}</style><div className="fpc-form">{marca}
      {fase==="cargando"?<p role="status">{t[4]}</p>:fase==="error"?<><p role="alert">{t[5]}</p><button className="fpc-button" onClick={()=>void load(true)}>{t[20]}</button></>:fase==="login"?<form onSubmit={entrar}>
        <h2><LockKeyhole size={20}/>{t[0]}</h2><p>{t[32]}</p>
        <label>{t[1]}<input className="fpc-input" type="email" autoComplete="email" value={correo} onChange={e=>setCorreo(e.target.value)} required/></label>
        <label>{t[2]}<input className="fpc-input" type="password" autoComplete="current-password" value={clave} onChange={e=>setClave(e.target.value)} required/></label>
        <button className="fpc-button fpc-primary" disabled={ocupado}>{ocupado?t[4]:t[3]}</button>
      </form>:<><form onSubmit={vincular}><h2>{t[6]}</h2><p>{t[7]}</p>
        <label>{t[8]}<input className="fpc-input" autoComplete="off" value={token} onChange={e=>setToken(e.target.value)} pattern="[0-9a-fA-F]{64}" maxLength={64} required/></label>
        <button className="fpc-button fpc-primary" disabled={ocupado}>{t[9]}</button></form>
        {puedeVincular&&<button className="fpc-button" disabled={ocupado} onClick={()=>void autoVincular()}>{t[10]}</button>}
        <button className="fpc-button" disabled={ocupado} onClick={()=>void salir()}>{t[11]}</button></>}
      {error&&<p role="alert" className="fpc-error">{error}</p>}
      <a className="fpc-back" href={`/negocio/${p.businessId}`}>{p.marca.nombre}</a>
   </div></main>;
 }
 const sugerido=`${t[24]} ${ctx.cliente.nombre}. ${t[25]} ${p.marca.nombre}. ${t[26]}`;
 const preferencias=<div className="fpc-box">
   <label className="fpc-row"><span>{ctx.sonido?<Volume2 size={20}/>:<VolumeX size={20}/>} {t[15]}</span><input type="checkbox" checked={ctx.sonido} disabled={ocupado} onChange={e=>void sonido(e.target.checked)}/></label>
   <button className="fpc-button" onClick={()=>{void (async()=>{const ok=await desbloquear();setAudioError(!ok||!sonar());})();}}><Volume2 size={17}/>{t[16]}</button>
   {audioError&&<p role="status">{t[28]}</p>}
 </div>;
 const panel=(child:ReactNode)=><div className="fpc-section">{child}</div>;
 const secciones:InterfazClienteProps["secciones"]={
   inicio:panel(<div className="fpc-box fpc-points">
     <div className="fpc-row"><Gift size={25}/><strong>{t[12]}</strong><button className="fpc-button fpc-refresh" disabled={ocupado} onClick={()=>void load(true)} aria-label={t[20]}><RefreshCw size={18}/></button></div>
     <div className="fpc-number">{puntos(ctx.cliente.puntos)}</div><p>{t[13]}</p>
   </div>),
   perfil:panel(<><div className="fpc-box"><UserRound size={26}/><h2>{ctx.cliente.nombre}</h2><p>{t[19]}</p></div>{preferencias}</>),
   notificaciones:panel(<>{preferencias}<div className="fpc-box"><div className="fpc-row"><Bell size={20}/><h2>{t[29]}</h2><button className="fpc-button fpc-refresh" onClick={()=>void load(true)} aria-label={t[20]}><RefreshCw size={18}/></button></div>
     {ctx.notificaciones.length===0?<p>{t[18]}</p>:ctx.notificaciones.map(n=><article key={n.id} className="fpc-event" data-unread={!n.read_at}>
       <div className="fpc-row">{!n.read_at&&<BellRing size={18}/>}<strong>{n.title}</strong><small>{n.read_at?t[31]:t[30]}</small></div><p>{n.body}</p><small>{fecha(n.created_at)}</small>
       {!n.read_at&&<button className="fpc-button" disabled={ocupado} onClick={()=>void leer(n.id)}>{t[17]}</button>}
     </article>)}
   </div></>)
 };
 if(phone)secciones.whatsapp=panel(<div className="fpc-box"><h2><MessageCircle size={21}/>{t[21]}</h2>
   <label>{t[22]}<textarea className="fpc-input" rows={5} maxLength={1200} value={mensaje??sugerido} onChange={e=>setMensaje(e.target.value)}/></label>
   <a className="fpc-button fpc-primary" href={`https://wa.me/${phone}?text=${encodeURIComponent(mensaje??sugerido)}`} target="_blank" rel="noopener noreferrer">{t[23]}</a></div>);
 return <><style>{CSS}</style>{error&&<div role="alert" className="fpc-fixed-error">{error}</div>}<InterfazCliente key={ctx.cliente.id} marca={p.marca} cliente={{nombre:ctx.cliente.nombre}} idioma={idioma} oscuro={oscuro} logoFideliza={p.logoFideliza} cambiarIdioma={cambiarIdioma} cambiarTema={cambiarTema} cerrarSesion={salir} cerrandoSesion={ocupado} notificacionesPendientes={ctx.notificaciones_pendientes} avisos={[]} secciones={secciones}/></>;
}

const CSS=`
.fpc-gate{min-height:100dvh;background:#111827;color:#f8fafc;display:grid;place-items:center;padding:24px 14px;font-family:inherit}.fpc-form{width:min(100%,440px);background:#1b2535;border:1px solid #334155;border-radius:20px;padding:24px;display:grid;gap:14px;text-align:center}.fpc-form h1{margin:0;font-size:24px}.fpc-form h2,.fpc-section h2{display:flex;align-items:center;gap:8px;font-size:17px;margin:0}.fpc-form p,.fpc-section p{margin:6px 0;line-height:1.5}.fpc-form form{display:grid;gap:14px;text-align:left}.fpc-form label,.fpc-section label{display:grid;gap:7px;text-align:left;font-size:14px}.fpc-top{display:flex;align-items:center;justify-content:space-between;gap:12px}.fpc-top select{width:auto}.fpc-brand{font-weight:850;color:#14b8a6;font-size:23px;letter-spacing:-.6px}.fpc-brand span{color:#14B8A6}.fpc-logo{width:82px;height:82px;object-fit:cover;border:2px solid #14b8a6;border-radius:50%;margin:auto}.fpc-input{box-sizing:border-box;width:100%;border:1px solid #64748b;border-radius:9px;background:transparent;color:inherit;font:inherit;padding:10px;min-height:44px}.fpc-input option{background:#111827;color:white}.fpc-button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:9px 12px;border:1px solid currentColor!important;background:transparent;color:inherit;border-radius:10px;text-decoration:none;font:inherit;font-weight:600;cursor:pointer}.fpc-button:disabled{opacity:.55;cursor:wait}.fpc-primary{background:#0f766e!important;color:white!important;border-color:#0f766e!important}.fpc-back{color:#5eead4}.fpc-error,.fpc-fixed-error{background:#7f1d1d;color:white;border-radius:8px;padding:10px;overflow-wrap:anywhere}.fpc-fixed-error{position:fixed;bottom:90px;left:12px;right:12px;z-index:50;max-width:600px;margin:auto}.fpc-section{display:grid;gap:12px;min-width:0}.fpc-box{border:1px solid var(--fc-line);background:var(--fc-card);border-radius:15px;padding:15px;display:grid;gap:12px;min-width:0;overflow-wrap:anywhere}.fpc-row{display:flex!important;align-items:center;gap:8px;flex-wrap:wrap}.fpc-row>span{display:flex;align-items:center;gap:7px;flex:1}.fpc-row>small{margin-left:auto}.fpc-row input[type=checkbox]{width:22px;height:22px;accent-color:#14b8a6}.fpc-refresh{margin-left:auto;min-height:36px;padding:6px!important}.fpc-number{font-size:clamp(38px,10vw,64px);font-weight:800;line-height:1;text-align:center;font-variant-numeric:tabular-nums}.fpc-points{text-align:center;border-top:3px solid var(--fc-acento)}.fpc-event{display:grid;gap:8px;padding:12px;border:1px solid var(--fc-line);border-radius:9px}.fpc-event[data-unread=true]{border-left:3px solid #14b8a6}.fpc-event p{white-space:pre-wrap}.fpc-section :is(button,input,a,textarea):focus-visible,.fpc-gate :is(button,input,a,select):focus-visible{outline:2px solid #14b8a6;outline-offset:3px}
`;
