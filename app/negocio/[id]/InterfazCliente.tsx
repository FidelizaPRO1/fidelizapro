"use client";

/**
 * FidelizaPRO — NEG-25.2.5.2.1
 * Estructura visual del cliente. No consulta BD ni modifica motores existentes.
 * Montar exclusivamente desde una ruta que valide sesión y pertenencia al negocio.
 * Cada sección recibe el componente real conectado al contexto del cliente.
 */
import { useEffect, useState, useRef, type CSSProperties, type ReactNode } from "react";
import {
  Menu, X, Bell, Moon, Sun, UserRound, Home, QrCode, Gift, History,
  Users, Megaphone, MapPin, MessageCircle, Share2, LogOut, ChevronRight,
  Headphones, TicketCheck, Store, CalendarDays, Globe, Instagram, Facebook, Youtube, Music2, Linkedin, Phone, Mail
} from "lucide-react";

// Identidad institucional: mismo color que CabeceraPanel, independiente del negocio.
export const COLOR_FIDELIZAPRO = "#14B8A6";
export function MarcaFidelizaPRO() {
  return <span style={{color:COLOR_FIDELIZAPRO}}>FidelizaPRO</span>;
}

export type IdiomaCliente = "ES" | "EN" | "PT" | "FR" | "IT";
type Seccion = "inicio" | "perfil" | "qr" | "promociones" | "referidos" | "recompensas" | "historial" | "canjes" | "visitas" | "ayuda" | "notificaciones" | "whatsapp";
const ICONOS = { inicio: Home, perfil: UserRound, qr: QrCode, promociones: Megaphone,
  referidos: Users, recompensas: Gift, historial: History, canjes: TicketCheck,
  visitas: CalendarDays, ayuda: Headphones, notificaciones: Bell, whatsapp: MessageCircle };

const textos = {
 ES: ["Mi tarjeta","Mi perfil","Mi código QR","Promociones y ofertas","Mis referidos","Recompensas","Historial de puntos","Mis canjes","Mis visitas","Ayuda y soporte","Notificaciones","WhatsApp","Cómo llegar","Redes sociales","Cerrar sesión","Menú","Cerrar","Idioma","Cambiar tema","Mi cuenta","Novedad","Ver promoción","Bienvenido"],
 EN: ["My card","My profile","My QR code","Offers and promotions","My referrals","Rewards","Points history","My redemptions","My visits","Help and support","Notifications","WhatsApp","Directions","Social media","Sign out","Menu","Close","Language","Change theme","My account","What's new","View offer","Welcome"],
 PT: ["Meu cartão","Meu perfil","Meu código QR","Promoções e ofertas","Minhas indicações","Recompensas","Histórico de pontos","Meus resgates","Minhas visitas","Ajuda e suporte","Notificações","WhatsApp","Como chegar","Redes sociais","Sair","Menu","Fechar","Idioma","Alterar tema","Minha conta","Novidade","Ver promoção","Bem-vindo"],
 FR: ["Ma carte","Mon profil","Mon code QR","Promotions et offres","Mes parrainages","Récompenses","Historique des points","Mes échanges","Mes visites","Aide et assistance","Notifications","WhatsApp","Itinéraire","Réseaux sociaux","Se déconnecter","Menu","Fermer","Langue","Changer de thème","Mon compte","Nouveauté","Voir l'offre","Bienvenue"],
 IT: ["La mia carta","Il mio profilo","Il mio codice QR","Promozioni e offerte","I miei inviti","Premi","Storico punti","I miei riscatti","Le mie visite","Aiuto e assistenza","Notifiche","WhatsApp","Indicazioni","Social network","Esci","Menu","Chiudi","Lingua","Cambia tema","Il mio account","Novità","Vedi offerta","Benvenuto"]
} as const;
const orden: Seccion[] = ["inicio","perfil","qr","promociones","referidos","recompensas","historial","canjes","visitas","ayuda","notificaciones","whatsapp"];
const tabs: Seccion[] = ["inicio","referidos","qr","recompensas","historial"];
// Etiquetas breves en la barra móvil; los nombres completos se conservan en el menú.
const navTextos={
 ES:{inicio:"Inicio",tabs:["Mi tarjeta","Referir","Mi QR","Premios","Historial"],pendiente:"En conexión",noConfig:"No configurado",navegacion:"Navegación principal",negocio:"Contacto del negocio"},
 EN:{inicio:"Home",tabs:["My card","Refer","My QR","Rewards","History"],pendiente:"Coming soon",noConfig:"Not configured",navegacion:"Main navigation",negocio:"Business contact"},
 PT:{inicio:"Início",tabs:["Meu cartão","Indicar","Meu QR","Prêmios","Histórico"],pendiente:"Em conexão",noConfig:"Não configurado",navegacion:"Navegação principal",negocio:"Contato do negócio"},
 FR:{inicio:"Accueil",tabs:["Ma carte","Parrainer","Mon QR","Récompenses","Historique"],pendiente:"En préparation",noConfig:"Non configuré",navegacion:"Navigation principale",negocio:"Contact du commerce"},
 IT:{inicio:"Inizio",tabs:["La mia carta","Invita","Il mio QR","Premi","Cronologia"],pendiente:"In preparazione",noConfig:"Non configurato",navegacion:"Navigazione principale",negocio:"Contatti attività"}
} as const;


export type AvisoCliente = {
  id: string;
  tipo: "lanzamiento" | "promocion";
  titulo: string;
  detalle?: string;
  inicio: string; // ISO 8601 con zona horaria, suministrado por el servidor
  fin: string;
  destino: "notificaciones" | "promociones";
};
const DIAS_CONTACTO=["lunes","martes","miércoles","jueves","viernes","sábado","domingo"] as const;
export type DiaContacto=typeof DIAS_CONTACTO[number];
export type ContactoComercial={
  direccion?:string; ciudad?:string; telefono?:string; correo?:string;
  horarios?:Partial<Record<DiaContacto,{open:boolean;from?:string;to?:string}>>;
};
const contactoTextos={
 ES:{contact:"Contacto del negocio",address:"Dirección",phone:"Llamar",email:"Correo comercial",hours:"Horarios de atención",closed:"Cerrado",empty:"El negocio todavía no ha publicado datos de contacto.",days:["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"]},
 EN:{contact:"Business contact",address:"Address",phone:"Call",email:"Business email",hours:"Opening hours",closed:"Closed",empty:"The business has not published contact information yet.",days:["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"]},
 PT:{contact:"Contato do estabelecimento",address:"Endereço",phone:"Ligar",email:"E-mail comercial",hours:"Horário de atendimento",closed:"Fechado",empty:"O estabelecimento ainda não publicou dados de contato.",days:["Segunda","Terça","Quarta","Quinta","Sexta","Sábado","Domingo"]},
 FR:{contact:"Contacter le commerce",address:"Adresse",phone:"Appeler",email:"E-mail professionnel",hours:"Horaires d’ouverture",closed:"Fermé",empty:"Le commerce n’a pas encore publié ses coordonnées.",days:["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"]},
 IT:{contact:"Contatti dell’attività",address:"Indirizzo",phone:"Chiama",email:"E-mail commerciale",hours:"Orari di apertura",closed:"Chiuso",empty:"L’attività non ha ancora pubblicato i recapiti.",days:["Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato","Domenica"]}
} as const;
export type MarcaCliente = {
  nombre: string; logo?: string | null; banner?: string | null;
  principal?: string | null; fondo?: string | null; texto?: string | null;
  maps?: string | null; redes?: { nombre: string; url: string }[]; contacto?:ContactoComercial;
};
export type InterfazClienteProps = {
  marca: MarcaCliente;
  cliente: { nombre: string; avatar?: string | null };
  idioma: IdiomaCliente;
  oscuro: boolean;
  logoFideliza?: string | null;
  cambiarIdioma: (idioma: IdiomaCliente) => void;
  cambiarTema: () => void;
  cerrarSesion: () => void | Promise<void>;
  cerrandoSesion?: boolean;
  notificacionesPendientes: number;
  bannerOficial?: ReactNode;
  avisos: AvisoCliente[]; // únicamente avisos autorizados y habilitados para este cliente
  secciones: Partial<Record<Seccion, ReactNode>> & Record<"inicio" | "perfil" | "notificaciones", ReactNode>;
};

function colorHex(v: string | null | undefined, alternativo: string) {
  return v && /^#[a-f0-9]{6}$/i.test(v) ? v : alternativo;
}
function seguro(url?: string | null) {
  if (!url) return null;
  try { const u = new URL(url); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; }
  catch { return null; }
}
function imagen(url?: string | null) {
  if (url && /^\/(?!\/)[^\\\s]+$/.test(url)) return url;
  return seguro(url);
}
function contraste(hex: string) {
  const n = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)
    .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return (.2126*n[0]+.7152*n[1]+.0722*n[2] > .179) ? "#111827" : "#ffffff";
}
function IconoRed({nombre}: {nombre:string}) {
  const n=nombre.toLowerCase();
  const red=n.includes("instagram")?"instagram":n.includes("facebook")?"facebook":n.includes("youtube")?"youtube":n.includes("tiktok")?"tiktok":n.includes("linkedin")?"linkedin":n.includes("google")?"google":n.includes("web")?"web":"otra";
  const I=red==="instagram"?Instagram:red==="facebook"?Facebook:red==="youtube"?Youtube:red==="tiktok"?Music2:red==="linkedin"?Linkedin:red==="google"?Store:red==="web"?Globe:Share2;
  return <I className="fc-social-icon" data-network={red} size={19} aria-hidden="true"/>;
}
function ContactoNegocio({marca,idioma,whatsapp,abrirWhatsApp}:{marca:MarcaCliente;idioma:IdiomaCliente;whatsapp:boolean;abrirWhatsApp:()=>void}){
  const c=marca.contacto??{};
  const t=contactoTextos[idioma]??contactoTextos.ES;
  const nav=textos[idioma]??textos.ES;
  const direccion=[c.direccion,c.ciudad].map(v=>v?.trim()).filter(Boolean).join(", ");
  const tel=(c.telefono??"").trim();
  const telLimpio=tel.replace(/[\s().-]/g,"");
  const telValido=/^\+?[0-9]{5,15}$/.test(telLimpio);
  const correo=(c.correo??"").trim();
  const emailValido=/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(correo)&&correo.length<=254;
  const maps=seguro(marca.maps);
  const hora=(v:unknown)=>typeof v==="string"&&/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(v);
  const horarios=DIAS_CONTACTO.flatMap((dia,i)=>{
    const h=c.horarios?.[dia];
    if(!h)return [];
    if(h.open===false)return [{dia,titulo:t.days[i],valor:t.closed}];
    return h.open===true&&hora(h.from)&&hora(h.to)?[{dia,titulo:t.days[i],valor:h.from+" – "+h.to}]:[];
  });
  const tieneContacto=Boolean(direccion||telValido||emailValido||maps||whatsapp);
  return <div className="fc-contacto">
    <section className="fc-contacto-box" aria-label={t.contact}>
      <h2><Store size={21} aria-hidden="true"/>{marca.nombre}</h2>
      {direccion&&<div className="fc-contacto-direccion"><MapPin size={20} aria-hidden="true"/><div><small>{t.address}</small><strong>{direccion}</strong></div></div>}
      {tieneContacto&&<div className="fc-contacto-actions">
        {whatsapp&&<button type="button" className="fc-contacto-wa" onClick={abrirWhatsApp}><MessageCircle size={20} aria-hidden="true"/><span>{nav[11]}</span><ChevronRight size={16} aria-hidden="true"/></button>}
        {maps&&<a className="fc-contacto-maps" href={maps} target="_blank" rel="noopener noreferrer"><MapPin size={20} aria-hidden="true"/><span>{nav[12]}</span><ChevronRight size={16} aria-hidden="true"/></a>}
        {telValido&&<a href={"tel:"+telLimpio}><Phone size={20} aria-hidden="true"/><span>{t.phone}<small>{tel}</small></span><ChevronRight size={16} aria-hidden="true"/></a>}
        {emailValido&&<a href={"mailto:"+encodeURIComponent(correo).replace(/%40/g,"@")}><Mail size={20} aria-hidden="true"/><span>{t.email}<small>{correo}</small></span><ChevronRight size={16} aria-hidden="true"/></a>}
      </div>}
      {!tieneContacto&&<p>{t.empty}</p>}
    </section>
    {horarios.length>0&&<section className="fc-contacto-box" aria-label={t.hours}><h2><CalendarDays size={21} aria-hidden="true"/>{t.hours}</h2><dl className="fc-contacto-horas">{horarios.map(h=><div key={h.dia}><dt>{h.titulo}</dt><dd>{h.valor}</dd></div>)}</dl></section>}
  </div>;
}
function Foto({url, tipo, clase}: {url?: string|null; tipo:"persona"|"negocio"; clase:string}) {
  const src = imagen(url);
  const [fallo,setFallo] = useState<string|null>(null);
  const Icono = tipo==="persona"?UserRound:Store;
  return <span className={clase}>{src && fallo!==src ? <img src={src} alt="" referrerPolicy="no-referrer" onError={()=>setFallo(src)}/> : <Icono aria-hidden="true"/>}</span>;
}
export default function InterfazCliente(p: InterfazClienteProps) {
  const t = textos[p.idioma] ?? textos.ES;
  const nt = navTextos[p.idioma] ?? navTextos.ES;
  const menuRef=useRef<HTMLButtonElement>(null);
  const drawerRef=useRef<HTMLDivElement>(null);
  const [seccion,setSeccion] = useState<Seccion>("inicio");
  const [abierto,setAbierto] = useState<"menu"|"cuenta"|null>(null);
  const [hora,setHora] = useState(0);
  const [ocultos,setOcultos] = useState<string[]>([]);
  useEffect(()=>{
    const actualizar=()=>setHora(Date.now());
    actualizar(); const timer=window.setInterval(actualizar,15000);
    return ()=>window.clearInterval(timer);
  },[]);
  useEffect(()=>{
    const cerrar=(e:KeyboardEvent)=>{if(e.key==="Escape")setAbierto(null);};
    window.addEventListener("keydown",cerrar); return ()=>window.removeEventListener("keydown",cerrar);
  },[]);
  useEffect(()=>{
    if(abierto!=="menu")return;
    const drawer=drawerRef.current;
    if(!drawer)return;
    const prev=document.body.style.overflow;
    document.body.style.overflow="hidden";
    drawer.querySelector<HTMLElement>("button.fc-drawer-close")?.focus();
    const trap=(e:KeyboardEvent)=>{
      if(e.key!=="Tab")return;
      const elems=Array.from(drawer.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],summary')).filter(el=>!el.closest('details:not([open])')||el.tagName==="SUMMARY");
      if(!elems.length)return;
      const first=elems[0],last=elems[elems.length-1];
      if(e.shiftKey&&(document.activeElement===first||!drawer.contains(document.activeElement))){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&(document.activeElement===last||!drawer.contains(document.activeElement))){e.preventDefault();first.focus();}
    };
    document.addEventListener("keydown",trap);
    return()=>{document.removeEventListener("keydown",trap);document.body.style.overflow=prev;menuRef.current?.focus();};
  },[abierto]);
  const disponible=(s:Seccion)=>(p.secciones[s]!==undefined && p.secciones[s]!==null)||(s==="ayuda"&&p.marca.contacto!==undefined);
  const ir=(s:Seccion)=>{if(disponible(s)){setSeccion(s);setAbierto(null);window.scrollTo({top:0,behavior:"auto"});}};
  const actual=disponible(seccion)?seccion:"inicio";
  const etiqueta=(s:Seccion)=>t[orden.indexOf(s)];
  const acento=colorHex(p.marca.principal,"#14B8A6");
  const fondo=p.oscuro?colorHex(p.marca.fondo,"#111827"):"#f4f6fa";
  const texto=contraste(fondo);
  const marcaTexto=colorHex(p.marca.texto,texto);
  const variables={"--fc-acento":acento,"--fc-acento-text":contraste(acento),"--fc-fondo":fondo,"--fc-texto":texto,"--fc-marca-texto":marcaTexto} as CSSProperties;
  const redes=(p.marca.redes??[]).flatMap(r=>{const u=seguro(r.url);return u?[{...r,url:u}]:[]});
  const maps=seguro(p.marca.maps);
  const banner=imagen(p.marca.banner);
  const aviso=hora ? p.avisos.filter(a=>{
    const inicio=Date.parse(a.inicio),fin=Date.parse(a.fin);
    return Number.isFinite(inicio)&&Number.isFinite(fin)&&inicio<=hora&&hora<fin&&!ocultos.includes(a.id)&&disponible(a.destino);
  }).sort((a,b)=>Number(b.tipo==="lanzamiento")-Number(a.tipo==="lanzamiento")||Date.parse(b.inicio)-Date.parse(a.inicio))[0] : undefined;
  const pendientes=Number.isFinite(p.notificacionesPendientes)?Math.max(0,Math.floor(p.notificacionesPendientes)):0;
  const logoFp=imagen(p.logoFideliza);
  const boton=(s:Seccion,clase="",mostrarPendiente=false,etiquetaCorta?:string)=>{
    const habilitado=disponible(s);
    if(!habilitado&&!mostrarPendiente)return null;
    const Icono=ICONOS[s],nombre=etiquetaCorta??etiqueta(s);
    const estado=s==="whatsapp"?nt.noConfig:nt.pendiente;
    return <button key={s} type="button" className={clase} data-section={s} disabled={!habilitado} title={!habilitado?estado:undefined} aria-label={nombre+(!habilitado?", "+estado:"")} aria-current={actual===s&&habilitado?"page":undefined} onClick={()=>ir(s)}><Icono size={20} aria-hidden="true"/><span>{nombre}</span>{!habilitado&&clase==="fc-drawer-item"&&<small className="fc-nav-pending">{estado}</small>}</button>;
  };
  const mapa=(clase:string)=>maps?<a className={clase} data-commercial="maps" href={maps} target="_blank" rel="noopener noreferrer" onClick={()=>setAbierto(null)}><MapPin size={22}/><span>{t[12]}</span>{clase==="fc-drawer-item"&&<ChevronRight size={15}/>}</a>:<button type="button" className={clase} data-commercial="maps" disabled title={nt.noConfig} aria-label={t[12]+", "+nt.noConfig}><MapPin size={22}/><span>{t[12]}</span>{clase==="fc-drawer-item"&&<small className="fc-nav-pending">{nt.noConfig}</small>}</button>;
  return <div className="fc" data-dark={p.oscuro} style={variables} lang={p.idioma.toLowerCase()}>
    <style>{CSS}</style>
    <header className="fc-header">
      <div className="fc-toolbar">
        <button ref={menuRef} type="button" className="fc-icon" aria-label={t[15]} aria-expanded={abierto==="menu"} onClick={()=>setAbierto(abierto==="menu"?null:"menu")}><Menu size={23}/></button>
        <button type="button" className="fc-brand" onClick={()=>ir("inicio")} aria-label="FidelizaPRO">
          {logoFp?<img src={logoFp} alt="FidelizaPRO"/>:<MarcaFidelizaPRO/>}
        </button>
        <div className="fc-tools">
          <label className="fc-lang"><Globe size={16}/><select aria-label={t[17]} value={p.idioma} onChange={e=>p.cambiarIdioma(e.target.value as IdiomaCliente)}>{(["ES","EN","PT","FR","IT"] as const).map(i=><option key={i}>{i}</option>)}</select></label>
          <button className="fc-icon" type="button" aria-label={t[18]} onClick={p.cambiarTema}>{p.oscuro?<Sun size={19}/>:<Moon size={19}/>}</button>
          <button className="fc-icon fc-bell" type="button" aria-label={t[10]+(pendientes?" "+pendientes:"")} onClick={()=>ir("notificaciones")}><Bell size={21}/>{pendientes>0&&<b>{pendientes>99?"99+":pendientes}</b>}</button>
          <button className="fc-icon" type="button" aria-label={t[19]} aria-expanded={abierto==="cuenta"} onClick={()=>setAbierto(abierto==="cuenta"?null:"cuenta")}><Foto url={p.cliente.avatar} tipo="persona" clase="fc-avatar"/></button>
        </div>
      </div>
      {p.bannerOficial ?? (aviso&&<div className="fc-alert" role="status">
        <Megaphone size={19}/><button type="button" className="fc-alert-text" onClick={()=>ir(aviso.destino)}><strong>{aviso.titulo}</strong>{aviso.detalle&&<small>{aviso.detalle}</small>}</button>
        <button type="button" aria-label={t[16]} className="fc-icon" onClick={()=>setOcultos(a=>a.includes(aviso.id)?a:[...a,aviso.id])}><X size={18}/></button>
      </div>)}
      {abierto==="cuenta"&&<nav className="fc-account" aria-label={t[19]}>
        <div className="fc-person"><Foto url={p.cliente.avatar} tipo="persona" clase="fc-avatar"/><strong>{p.cliente.nombre}</strong></div>
        {boton("perfil")}{boton("notificaciones")}
        <button type="button" disabled={p.cerrandoSesion} onClick={()=>{setAbierto(null);void p.cerrarSesion();}}><LogOut size={20}/>{t[14]}</button>
      </nav>}
    </header>
    {abierto==="menu"&&<div className="fc-overlay">
      <button type="button" className="fc-backdrop" aria-label={t[16]} onClick={()=>setAbierto(null)}/>
      <div ref={drawerRef} className="fc-drawer" role="dialog" aria-modal="true" aria-label={t[15]}>
        <div className="fc-drawer-title"><span className="fc-brand"><MarcaFidelizaPRO/></span><button type="button" className="fc-icon fc-drawer-close" aria-label={t[16]} onClick={()=>setAbierto(null)}><X/></button></div>
        <div className="fc-drawer-person"><Foto url={p.cliente.avatar} tipo="persona" clase="fc-avatar"/><div><strong>{p.cliente.nombre}</strong><small>{p.marca.nombre}</small></div></div>
        <nav aria-label={nt.navegacion} className="fc-drawer-links">
          {boton("inicio","fc-drawer-item",true,nt.inicio)}
          {boton("perfil","fc-drawer-item",true)}
          {boton("qr","fc-drawer-item",true)}
          {mapa("fc-drawer-item")}
          {boton("whatsapp","fc-drawer-item",true)}
          {redes.length>0&&<details className="fc-drawer-social"><summary><Share2 size={20}/><span>{t[13]}</span><ChevronRight className="fc-expand" size={17}/></summary>{redes.map(r=><a key={r.nombre+"|"+r.url} href={r.url} target="_blank" rel="noopener noreferrer" onClick={()=>setAbierto(null)}><IconoRed nombre={r.nombre}/><span>{r.nombre}</span><ChevronRight size={16}/></a>)}</details>}
          {(["promociones","referidos","recompensas","visitas","historial","canjes","notificaciones","ayuda"] as const).map(s=>boton(s,"fc-drawer-item",true))}
          <div className="fc-drawer-separator"/>
          <button type="button" className="fc-drawer-item fc-logout" disabled={p.cerrandoSesion} onClick={()=>{setAbierto(null);void p.cerrarSesion();}}><LogOut size={20}/><span>{t[14]}</span></button>
        </nav>
      </div>
    </div>}
    <main className="fc-main">
      {actual==="inicio"?<>
        <section className="fc-business" aria-label={p.marca.nombre}>
          {banner&&<img className="fc-banner" src={banner} alt="" referrerPolicy="no-referrer"/>}
          <div className={banner?"fc-business-info fc-has-banner":"fc-business-info"}>
            <Foto url={p.marca.logo} tipo="negocio" clase="fc-business-logo"/>
            <h1>{p.marca.nombre}</h1>
          </div>
        </section>
        <button type="button" className="fc-person fc-profile" onClick={()=>ir("perfil")}>
          <Foto url={p.cliente.avatar} tipo="persona" clase="fc-avatar"/><span><small>{t[22]}</small><strong>{p.cliente.nombre}</strong></span><ChevronRight size={20}/>
        </button>
        <section className="fc-content">{p.secciones.inicio}</section>
        <div className="fc-actions">
          {boton("promociones","fc-action-promos",true)}{boton("whatsapp","fc-action-whatsapp",true)}
          {mapa("fc-action-maps")}
        </div>
        {redes.length>0&&<section className="fc-social"><h2>{t[13]}</h2><div>{redes.map(r=><a key={r.nombre+"|"+r.url} href={r.url} target="_blank" rel="noopener noreferrer"><IconoRed nombre={r.nombre}/><span>{r.nombre}</span></a>)}</div></section>}
      </>:<section className="fc-content"><h1 className="fc-page-title">{etiqueta(actual)}</h1>{actual==="ayuda"&&p.secciones.ayuda==null&&p.marca.contacto!==undefined?<ContactoNegocio marca={p.marca} idioma={p.idioma} whatsapp={disponible("whatsapp")} abrirWhatsApp={()=>ir("whatsapp")}/>:p.secciones[actual]}</section>}
    </main>
    <nav className="fc-bottom" aria-label={nt.navegacion}>{tabs.map((s,i)=>boton(s,s==="qr"?"fc-bottom-qr":"",true,nt.tabs[i]))}</nav>
  </div>;
}

const CSS = `
.fc{--fc-line:color-mix(in srgb,var(--fc-texto) 18%,transparent);--fc-card:color-mix(in srgb,var(--fc-fondo) 92%,var(--fc-texto));background:var(--fc-fondo);color:var(--fc-texto);min-height:100dvh;font:inherit;padding-bottom:calc(86px + env(safe-area-inset-bottom));}
.fc *{box-sizing:border-box}.fc button,.fc select,.fc summary{font:inherit;color:inherit;cursor:pointer}.fc button,.fc a{ -webkit-tap-highlight-color:transparent}.fc button:disabled{opacity:.6;cursor:wait}.fc a{color:inherit;text-decoration:none}.fc button:focus-visible,.fc a:focus-visible,.fc select:focus-visible,.fc summary:focus-visible{outline:2px solid var(--fc-acento);outline-offset:3px}.fc button{border:0;background:none} 
.fc-header{position:sticky;top:0;z-index:20;background:var(--fc-fondo);border-bottom:1px solid var(--fc-line);padding:env(safe-area-inset-top) 12px 8px}.fc-toolbar{display:flex;align-items:center;gap:5px;max-width:900px;margin:auto;min-height:62px}.fc-tools{margin-left:auto;display:flex;align-items:center;gap:2px}.fc-icon{display:grid;place-items:center;min-width:34px;min-height:44px;padding:3px;position:relative}.fc-brand{font-weight:850!important;font-size:clamp(14px,3.8vw,21px)!important;letter-spacing:-.6px;white-space:nowrap;color:#14B8A6!important;padding:0!important}.fc-brand span{color:#14B8A6!important}.fc[data-dark=false] .fc-brand{background:#111827!important;border-radius:6px;padding:4px 6px!important}.fc-brand img{display:block;max-width:105px;max-height:34px;object-fit:contain}.fc-lang{display:flex;align-items:center;gap:1px}.fc-lang select{background:var(--fc-card);border:1px solid var(--fc-line);border-radius:6px;padding:4px 0;font-size:12px;color:var(--fc-texto)}.fc-bell b{position:absolute;top:0;right:-4px;background:#dc2626;color:white;font-size:9px;min-width:16px;border-radius:10px;padding:2px}
.fc-alert{display:flex;gap:10px;align-items:center;background:var(--fc-card);border:1px solid var(--fc-line);border-left:4px solid var(--fc-acento);border-radius:12px;max-width:900px;margin:auto;padding:4px 8px 4px 12px}.fc-alert-text{text-align:left;flex:1;min-width:0;padding:6px 0;overflow-wrap:anywhere}.fc-alert-text small{display:block;opacity:.82}
.fc-main{max-width:850px;margin:auto;padding:16px;display:flex;flex-direction:column;gap:14px}.fc-business{background:var(--fc-card);border:1px solid var(--fc-line);border-radius:18px;overflow:hidden;text-align:center}.fc-banner{display:block;width:100%;aspect-ratio:3/1;object-fit:contain;background:var(--fc-fondo)}.fc-business-info{padding:16px;position:relative}.fc-business-info.fc-has-banner{margin-top:-32px;padding-top:0}.fc-business-logo,.fc-avatar{display:inline-grid;place-items:center;overflow:hidden;border-radius:50%;background:var(--fc-card);flex:none}.fc-business-logo{width:76px;height:76px;border:3px solid var(--fc-acento);background:var(--fc-fondo)}.fc-avatar{width:36px;height:36px;border:1px solid var(--fc-line)}.fc-business-logo img,.fc-avatar img{width:100%;height:100%;object-fit:cover}.fc-business h1{font-size:22px;margin:7px 0 0;font-weight:800}.fc-person{display:flex;align-items:center;gap:10px;min-width:0;overflow-wrap:anywhere}.fc-profile{border:1px solid var(--fc-line)!important;border-radius:14px;padding:12px!important;background:var(--fc-card)!important;text-align:left}.fc-profile .fc-avatar{width:48px;height:48px}.fc-profile>span:nth-child(2){flex:1}.fc-profile small,.fc-profile strong{display:block}.fc-profile small{opacity:.75}.fc-content{min-width:0}.fc-page-title{font-size:22px;margin:0 0 14px}.fc-actions{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}.fc-actions button,.fc-actions a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;min-height:82px;text-align:center;font-size:12px;font-weight:650;border:1px solid var(--fc-line);border-radius:13px;background:var(--fc-card);padding:8px;overflow-wrap:anywhere}.fc-actions svg{color:var(--fc-texto)}.fc-social{border:1px solid var(--fc-line);background:var(--fc-card);border-radius:14px;padding:13px}.fc-social h2{font-size:14px;margin:0 0 10px}.fc-social>div{display:flex;gap:8px;flex-wrap:wrap}.fc-social a{display:flex;gap:6px;align-items:center;border:1px solid var(--fc-line);border-radius:10px;padding:9px;font-size:13px}
.fc-overlay{position:fixed;inset:0;z-index:40}.fc-backdrop{position:absolute;inset:0;background:#0009!important;width:100%;height:100%}.fc-drawer,.fc-account{color:var(--fc-texto);background:var(--fc-fondo);border:1px solid var(--fc-line);padding:12px;box-shadow:0 12px 40px #0005}.fc-drawer{position:absolute;inset:0 auto 0 0;width:min(88vw,330px);overflow:auto;padding-top:calc(12px + env(safe-area-inset-top));padding-bottom:calc(12px + env(safe-area-inset-bottom))}.fc-drawer-title{display:flex;align-items:center;justify-content:space-between;padding:8px}.fc-drawer button:not(.fc-icon),.fc-account button,.fc-drawer a,.fc-drawer summary{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px;border-radius:9px;min-height:44px}.fc-drawer button[aria-current],.fc-bottom button[aria-current]{background:var(--fc-acento);color:var(--fc-acento-text);font-weight:700}.fc-drawer details a{padding-left:35px}.fc-account{position:absolute;right:12px;top:calc(100% + 5px);width:min(290px,90vw);border-radius:14px}.fc-account .fc-person{padding:10px 8px;border-bottom:1px solid var(--fc-line)}.fc-bottom{position:fixed;z-index:15;bottom:0;left:0;right:0;display:flex;justify-content:center;gap:4px;padding:7px 8px calc(7px + env(safe-area-inset-bottom));background:var(--fc-fondo);border-top:1px solid var(--fc-line)}.fc-bottom button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;flex:1;max-width:135px;min-width:0;min-height:52px;padding:4px;border-radius:10px;font-size:10px;text-align:center;overflow-wrap:anywhere}.fc-bottom svg{flex-shrink:0}
@media(min-width:640px){.fc-main{padding:22px}.fc-toolbar{gap:12px}.fc-tools{gap:10px}.fc-brand img{max-width:145px}.fc-brand{font-size:22px!important}.fc-business-logo{width:92px;height:92px}.fc-business-info.fc-has-banner{margin-top:-40px}.fc-bottom button{font-size:12px}}
@media(max-width:360px){.fc-header{padding-left:5px;padding-right:5px}.fc-toolbar{gap:1px}.fc-icon{min-width:29px}.fc-lang svg{display:none}.fc-avatar{width:29px;height:29px}.fc-tools{gap:0}.fc-brand img{max-width:83px}}

/* Menú completo, con opciones pendientes identificadas y sin enlaces ficticios. */
.fc-drawer{width:min(90vw,350px);overscroll-behavior:contain;border-right:1px solid var(--fc-line)}
.fc-drawer-title{padding:4px 4px 10px;position:sticky;top:0;background:var(--fc-fondo);z-index:1}
.fc-drawer-person{display:flex;gap:10px;align-items:center;padding:12px 8px;margin-bottom:8px;border:1px solid var(--fc-line);border-radius:13px;background:var(--fc-card)}
.fc-drawer-person .fc-avatar{width:42px;height:42px}.fc-drawer-person>div{min-width:0;overflow-wrap:anywhere}.fc-drawer-person strong,.fc-drawer-person small{display:block}.fc-drawer-person small{opacity:.8;font-size:12px;margin-top:3px}
.fc-drawer-links{display:grid;gap:3px}.fc-drawer .fc-drawer-item,.fc-drawer summary{font-size:14px;gap:10px;min-height:46px;padding:9px 10px}
.fc-drawer-item svg,.fc-drawer summary svg{flex-shrink:0}.fc-drawer-item>span,.fc-drawer summary>span{flex:1;min-width:0;overflow-wrap:anywhere}
.fc-drawer .fc-drawer-item[aria-current]{background:color-mix(in srgb,var(--fc-acento) 20%,var(--fc-card));color:var(--fc-texto);border-left:3px solid var(--fc-acento);padding-left:7px}
.fc-drawer .fc-drawer-item:disabled,.fc-bottom button:disabled,.fc-actions button:disabled{opacity:.55;cursor:not-allowed}
.fc-nav-pending{font-size:9px;max-width:65px;text-align:right;line-height:1.2}
.fc-drawer-social summary{list-style:none;cursor:pointer}.fc-drawer-social summary::-webkit-details-marker{display:none}.fc-expand{transition:transform .15s}.fc-drawer-social[open] .fc-expand{transform:rotate(90deg)}
.fc-drawer-social[open]{background:var(--fc-card);border-radius:10px}.fc-drawer-social a{min-height:40px;font-size:13px}.fc-drawer-social a>span{flex:1;min-width:0;overflow-wrap:anywhere}
.fc-drawer-separator{height:1px;background:var(--fc-line);margin:9px 0}
.fc-bottom{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));width:100%;max-width:850px;margin:auto;gap:2px;align-items:end}
.fc-bottom button{width:100%;max-width:none;min-height:54px;line-height:1.15;font-size:clamp(9px,2.5vw,12px)}
.fc-bottom button.fc-bottom-qr svg{width:29px;height:29px;padding:4px;box-sizing:content-box;border-radius:13px;background:var(--fc-card);border:1px solid var(--fc-acento);color:var(--fc-texto)}
.fc-bottom button.fc-bottom-qr[aria-current] svg{background:var(--fc-acento);color:var(--fc-acento-text);border-color:currentColor}
.fc-actions{grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-flow:row;grid-auto-columns:auto}
.fc-actions button,.fc-actions a{min-height:80px;gap:7px;font-size:11px}
/* NEG-25.2.5.1: identidad visual de acciones, independiente de la tarjeta del negocio.
   Solo las acciones conectadas reciben color; no se modifica su disponibilidad. */
.fc :is(.fc-action-whatsapp,.fc-drawer-item[data-section="whatsapp"]){--fc-commercial:#15803d}
.fc :is(.fc-action-maps,.fc-drawer-item[data-commercial="maps"]){--fc-commercial:#dc2626}
.fc :is(.fc-action-promos,.fc-drawer-item[data-section="promociones"]){--fc-commercial:#2563eb}
.fc-actions :is(button:not(:disabled),a):is(.fc-action-whatsapp,.fc-action-maps,.fc-action-promos){
  background:var(--fc-commercial);border-color:var(--fc-commercial);color:#fff;font-weight:700;
}
.fc-actions :is(button:not(:disabled),a):is(.fc-action-whatsapp,.fc-action-maps,.fc-action-promos) svg{color:#fff;flex-shrink:0}
.fc-actions :is(button:not(:disabled),a):is(.fc-action-whatsapp,.fc-action-maps,.fc-action-promos):active{box-shadow:inset 0 0 0 2px #ffffffa6}
.fc-drawer :is(button:not(:disabled),a).fc-drawer-item:is([data-section="whatsapp"],[data-section="promociones"],[data-commercial="maps"])>svg:first-child{
  color:#fff;background:var(--fc-commercial);border-radius:8px;padding:5px;width:30px;height:30px;flex-shrink:0;
}
/* Iconos de redes: las etiquetas y enlaces conservan los colores y reglas del tema. */
.fc .fc-social-icon{box-sizing:border-box;width:30px;height:30px;padding:5px;border-radius:8px;flex-shrink:0;background:#475569;color:#fff}
.fc .fc-social-icon[data-network="facebook"]{background:#1877f2}
.fc .fc-social-icon[data-network="instagram"]{background:linear-gradient(140deg,#833ab4 0%,#c13584 42%,#e1306c 66%,#b45309 100%)}
.fc .fc-social-icon[data-network="youtube"]{background:#d81920}
.fc .fc-social-icon[data-network="tiktok"]{background:#111827;filter:none;stroke:#fff;box-shadow:inset 2px 0 #25f4ee,inset -2px 0 #fe2c55}
.fc .fc-social-icon[data-network="linkedin"]{background:#0a66c2}
.fc .fc-social-icon[data-network="google"]{background:#2563eb}
.fc .fc-social-icon[data-network="web"]{background:#0f766e}

.fc-social>div{justify-content:flex-start}.fc-social a{min-height:44px;max-width:100%;overflow-wrap:anywhere}
@media(min-width:640px){.fc-actions button,.fc-actions a{font-size:13px}.fc-bottom button{font-size:12px}}
@media(prefers-reduced-motion:reduce){.fc-expand{transition:none}}

/* Datos comerciales publicados; no existe acceso a la configuración del negocio. */
.fc-contacto{display:grid;gap:12px;min-width:0}
.fc-contacto-box{border:1px solid var(--fc-line);background:var(--fc-card);border-radius:15px;padding:15px;display:grid;gap:12px;min-width:0;overflow-wrap:anywhere}
.fc-contacto-box h2{display:flex;align-items:center;gap:8px;font-size:17px;margin:0}
.fc-contacto-box h2 svg,.fc-contacto-direccion svg{flex-shrink:0}
.fc-contacto-direccion{display:flex;gap:10px;align-items:flex-start}
.fc-contacto-direccion small,.fc-contacto-direccion strong,.fc-contacto-actions small{display:block}
.fc-contacto-direccion small,.fc-contacto-actions small{font-size:12px;opacity:.85}
.fc-contacto-actions{display:grid;gap:8px}
.fc-contacto-actions:empty{display:none}
.fc-contacto-actions :is(a,button){display:flex;align-items:center;gap:10px;min-height:48px;padding:10px;border:1px solid var(--fc-line);border-radius:10px;text-align:left;color:var(--fc-texto);background:var(--fc-fondo);font-weight:650}
.fc-contacto-actions :is(a,button)>span{flex:1;min-width:0;overflow-wrap:anywhere}
.fc-contacto-actions svg{flex-shrink:0}
.fc-contacto-actions .fc-contacto-wa{background:#15803d;color:#fff;border-color:#15803d}
.fc-contacto-actions .fc-contacto-maps{background:#dc2626;color:#fff;border-color:#dc2626}
.fc-contacto-horas{margin:0;display:grid;gap:0;font-size:14px}
.fc-contacto-horas>div{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--fc-line)}
.fc-contacto-horas>div:last-child{border:0}
.fc-contacto-horas dd{margin:0;text-align:right;white-space:nowrap}
`;
