"use client";
// FidelizaPRO | NEG-38.4.3.2.4.2 | app/panel/InicioEquipo.tsx
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
 ArrowRight,UserRound,UserPlus,Users,ScanLine,CreditCard,CalendarDays,
 Gift,ChartNoAxesColumn,Store,Share2,Clock3,ContactRound,
 MessageCircle,Tag,Cake,ShieldCheck,LockKeyhole,RefreshCw
} from "lucide-react";
import { useIdiomaPanel,useContextoCuentaPanel } from "./EstructuraPanel";
import { traducir,type IdiomaPanel } from "./IdiomasPanel";
import { permiteNavegacionPanel } from "./MenuLateralPanel";
import type { CuentaPanel,NegocioCuentaPanel } from "./AccionesCuentaPanel";

const STRINGS={
 ES:{work:"Tu espacio de trabajo",allowed:"Accesos autorizados",intro:"Tus accesos se ajustan a los permisos que te asigna el negocio.",owner:"Propietario",admin:"Administrador",employee:"Colaborador",multiple:"Tienes acceso a varios negocios. Los accesos operativos requieren identificar un único negocio.",unavailable:"No se ha confirmado un acceso activo. Si el problema continúa, contacta al propietario.",checking:"Comprobando el acceso…",retry:"Volver a comprobar",empty:"No hay accesos directos disponibles para los permisos actuales.",contact:"Respaldo de contactos",updated:"Actualizando tu espacio de trabajo…"},
 EN:{work:"Your workspace",allowed:"Authorized access",intro:"Your shortcuts follow the permissions assigned by the business.",owner:"Owner",admin:"Administrator",employee:"Collaborator",multiple:"You have access to several businesses. Operational shortcuts require identifying one business.",unavailable:"Active access could not be confirmed. If the issue persists, contact the owner.",checking:"Checking access…",retry:"Check again",empty:"No shortcuts are available for the current permissions.",contact:"Contact backup",updated:"Updating your workspace…"},
 PT:{work:"Seu espaço de trabalho",allowed:"Acessos autorizados",intro:"Seus atalhos seguem as permissões atribuídas pelo negócio.",owner:"Proprietário",admin:"Administrador",employee:"Colaborador",multiple:"Você tem acesso a vários negócios. Os atalhos operacionais exigem identificar um único negócio.",unavailable:"Não foi possível confirmar um acesso ativo. Se o problema continuar, fale com o proprietário.",checking:"Verificando o acesso…",retry:"Verificar novamente",empty:"Não há atalhos disponíveis para as permissões atuais.",contact:"Backup de contatos",updated:"Atualizando seu espaço de trabalho…"},
 FR:{work:"Votre espace de travail",allowed:"Accès autorisés",intro:"Vos raccourcis suivent les autorisations attribuées par l'entreprise.",owner:"Propriétaire",admin:"Administrateur",employee:"Collaborateur",multiple:"Vous avez accès à plusieurs entreprises. Les raccourcis opérationnels nécessitent d'identifier une seule entreprise.",unavailable:"L'accès actif n'a pas pu être confirmé. Si le problème persiste, contactez le propriétaire.",checking:"Vérification de l'accès…",retry:"Vérifier à nouveau",empty:"Aucun raccourci n'est disponible pour les autorisations actuelles.",contact:"Sauvegarde des contacts",updated:"Mise à jour de votre espace de travail…"},
 IT:{work:"Il tuo spazio di lavoro",allowed:"Accessi autorizzati",intro:"I collegamenti seguono le autorizzazioni assegnate dall'attività.",owner:"Titolare",admin:"Amministratore",employee:"Collaboratore",multiple:"Hai accesso a più attività. I collegamenti operativi richiedono di identificare una sola attività.",unavailable:"Non è stato possibile confermare un accesso attivo. Se il problema persiste, contatta il titolare.",checking:"Verifica dell'accesso…",retry:"Verifica di nuovo",empty:"Non ci sono collegamenti per le autorizzazioni attuali.",contact:"Backup dei contatti",updated:"Aggiornamento dello spazio di lavoro…"}
} satisfies Record<IdiomaPanel,Record<string,string>>;

const ACCESOS=[
 {clave:"escanearQR",href:"/panel/clientes/escanear-qr",Icon:ScanLine,color:"#14B8A6"},
 {clave:"registrarCliente",href:"/panel/clientes/registrar",Icon:UserPlus,color:"#60A5FA"},
 {clave:"misClientes",href:"/panel/clientes",Icon:Users,color:"#60A5FA"},
 {clave:"tarjetas",href:"/panel/clientes/tarjetas",Icon:CreditCard,color:"#A78BFA"},
 {clave:"agenda",href:"/panel/clientes/agenda",Icon:CalendarDays,color:"#14B8A6"},
 {clave:"crm",href:"/panel/clientes/crm",Icon:MessageCircle,color:"#60A5FA"},
 {clave:"referidos",href:"/panel/clientes/referidos",Icon:Share2,color:"#A78BFA"},
 {clave:"cumpleanos",href:"/panel/clientes/cumpleanos",Icon:Cake,color:"#F5B942"},
 {clave:"inactivos",href:"/panel/clientes/inactivos",Icon:Clock3,color:"#F5B942"},
 {clave:"respaldoContactos",href:"/panel/clientes/respaldo-contactos",Icon:ContactRound,color:"#14B8A6"},
 {clave:"gestionFidelizacion",href:"/panel/fidelizacion",Icon:Gift,color:"#F5B942"},
 {clave:"promociones",href:"/panel/fidelizacion/promociones",Icon:Tag,color:"#A78BFA"},
 {clave:"historial",href:"/panel/fidelizacion/historial",Icon:Clock3,color:"#60A5FA"},
 {clave:"estadisticas",href:"/panel/estadisticas",Icon:ChartNoAxesColumn,color:"#14B8A6"},
 {clave:"configuracionComercial",href:"/panel/mi-negocio",Icon:Store,color:"#60A5FA"},
 {clave:"enlaceQR",href:"/panel/mi-negocio/enlace-qr",Icon:Share2,color:"#A78BFA"}
] as const;

export function esPanelCompleto(cuenta:CuentaPanel|null):boolean{
 return !!cuenta?.negocios.length&&cuenta.negocios.every(n=>
  n.modo==="propietario"||n.modo==="legado"
 );
}

function firmaCompleta(cuenta:CuentaPanel){
 return JSON.stringify([cuenta.usuario.id,
  cuenta.negocios.map(n=>[n.id,n.rol,n.modo].join(":")).sort()]);
}

// No usar la union de permisos. Las rutas operativas existentes exigen un solo negocio.
export function accesosInicioEquipo(cuenta:CuentaPanel|null){
 if(!cuenta||cuenta.estado!=="unico"||cuenta.negocios.length!==1||
    cuenta.negocio?.id!==cuenta.negocios[0].id)return [];
 return ACCESOS.filter(a=>permiteNavegacionPanel(cuenta,a.clave));
}

function NombreNegocio({negocio,idioma}:{negocio:NegocioCuentaPanel;idioma:IdiomaPanel}){
 const t=STRINGS[idioma]??STRINGS.ES;
 return <div className="fpi-negocio"><span className="fpi-icon"><Store size={21} aria-hidden="true"/></span>
  <div className="fpi-grow"><strong>{negocio.nombre}</strong><small>{t[negocio.rol]}</small></div>
 </div>;
}

export default function InicioEquipo({
 cuentaServidor,panelCompleto,children
}:{cuentaServidor:CuentaPanel;panelCompleto:boolean;children?:ReactNode}){
 const idioma=useIdiomaPanel();
 const t=STRINGS[idioma]??STRINGS.ES;
 const actual=useContextoCuentaPanel();
 const router=useRouter();
 const ultimo=useRef("");
 // Nunca mezclar datos de sesiones diferentes. El layout ya oculta una sesion interrumpida.
 const cuenta=actual?.usuario.id===cuentaServidor.usuario.id?actual:null;
 const mostrarCompleto=!!cuenta&&panelCompleto&&esPanelCompleto(cuenta)&&
  esPanelCompleto(cuentaServidor)&&firmaCompleta(cuenta)===firmaCompleta(cuentaServidor);
 const necesitaCompleto=!!cuenta&&esPanelCompleto(cuenta)&&!mostrarCompleto;
 const firma=necesitaCompleto&&cuenta?firmaCompleta(cuenta):"";
 useEffect(()=>{
  if(!firma){ultimo.current="";return;}
  if(ultimo.current!==firma){ultimo.current=firma;router.refresh();}
 },[firma,router]);

 // El contenido del propietario permanece intacto cuando sus accesos se confirman.
 // Si cambia el rol, los datos completos dejan de mostrarse y se usa el contexto actual.
 if(mostrarCompleto)return <>{children}</>;

 const accesos=accesosInicioEquipo(cuenta);
 const titulo=cuenta?.usuario.nombre||traducir(idioma,"inicio");
 const volver=<a className="fpi-retry" href="/panel"><RefreshCw size={17} aria-hidden="true"/>{t.retry}</a>;

 return <main className="fpi">
  <section className="fpi-hero">
   <div className="fpi-head"><div className="fpi-avatar"><UserRound size={28} aria-hidden="true"/></div>
    <div className="fpi-grow"><small>FidelizaPRO</small><h1>{titulo}</h1><p>{t.work}</p></div>
   </div>
   {cuenta?.negocio&&<NombreNegocio negocio={cuenta.negocio} idioma={idioma}/>}
   {cuenta?.negocio&&<div className="fpi-badge"><ShieldCheck size={17} aria-hidden="true"/>{t[cuenta.negocio.rol]}</div>}
  </section>
  {!cuenta||!cuenta.negocios.length?
   <section className="fpi-card" role="status">
    <LockKeyhole size={26} color="#F5B942" aria-hidden="true"/>
    <p>{!cuenta?t.checking:t.unavailable}</p>{!cuenta&&<small>{t.unavailable}</small>}{volver}
   </section>:
   necesitaCompleto?<section className="fpi-card" role="status"><RefreshCw size={24} color="#14B8A6" aria-hidden="true"/><p>{t.updated}</p>{volver}</section>:
   cuenta.estado!=="unico"||cuenta.negocios.length!==1?
   <section className="fpi-card"><h2>{t.allowed}</h2><p>{t.multiple}</p>
    {cuenta.negocios.map(n=><NombreNegocio key={n.id} negocio={n} idioma={idioma}/>)}
   </section>:
   <section className="fpi-inicio-accesos"><h2>{t.allowed}</h2><p className="fpi-muted">{t.intro}</p>
    {accesos.length===0?<div className="fpi-card"><LockKeyhole size={24} color="#F5B942" aria-hidden="true"/><p>{t.empty}</p></div>:
    <div className="fpi-grid">{accesos.map(({clave,href,Icon,color})=>
     <Link key={clave} href={href} prefetch={false} className="fpi-link">
      <span className="fpi-icon" style={{background:color+"25",color}}><Icon size={25} aria-hidden="true"/></span>
      <span className="fpi-label">{clave==="respaldoContactos"?t.contact:traducir(idioma,clave)}</span>
      <ArrowRight size={17} className="fpi-arrow" aria-hidden="true"/>
     </Link>
    )}</div>}
   </section>}
  <style jsx>{`
   .fpi{width:100%;max-width:940px;margin:0 auto;padding:clamp(14px,3vw,28px);box-sizing:border-box;display:grid;gap:22px;color:var(--fp-text);min-width:0}
   .fpi *{box-sizing:border-box}.fpi h1,.fpi h2,.fpi p{margin:0;overflow-wrap:anywhere}.fpi h1{font-size:clamp(23px,4vw,30px);line-height:1.25}.fpi h2{font-size:20px;line-height:1.35}.fpi p{line-height:1.5}.fpi :global(small),.fpi-muted{font-size:13px;color:var(--fp-muted)}
   .fpi-hero,.fpi-card{display:grid;gap:15px;padding:clamp(16px,3vw,24px);border:1px solid var(--fp-border);border-radius:18px;background:var(--fp-surface);min-width:0}
   .fpi-hero{border-top:3px solid #14B8A6;background:linear-gradient(135deg,#14B8A615,transparent 70%),var(--fp-surface)}
   .fpi-head,.fpi :global(.fpi-negocio){display:flex;align-items:center;gap:12px;min-width:0}.fpi :global(.fpi-negocio){padding:12px;border:1px solid var(--fp-border);border-radius:13px;background:var(--fp-surface-alt)}.fpi :global(.fpi-grow){flex:1;min-width:0;display:grid;gap:5px;overflow-wrap:anywhere}
   .fpi-avatar,.fpi :global(.fpi-icon){display:grid;place-items:center;flex-shrink:0;width:48px;height:48px;border-radius:13px;background:#14B8A622;color:#14B8A6}.fpi-avatar{width:62px;height:62px;border-radius:50%}
   .fpi-badge{display:inline-flex;align-items:center;gap:7px;justify-self:start;border:1px solid #14B8A655;border-radius:999px;padding:6px 10px;color:var(--fp-text);font-size:13px;background:#14B8A614}.fpi-badge :global(svg){color:#14B8A6}
   .fpi-inicio-accesos{display:grid;gap:12px;min-width:0}.fpi-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
   .fpi :global(.fpi-link){display:flex;align-items:center;gap:10px;padding:14px;min-height:90px;min-width:0;border-radius:15px;border:1px solid var(--fp-border);background:var(--fp-surface);color:var(--fp-text);text-decoration:none;transition:border-color .18s,background .18s}
   .fpi :global(.fpi-link:hover){border-color:#14B8A6;background:var(--fp-surface-alt)}.fpi :global(.fpi-link:focus-visible),.fpi-retry:focus-visible{outline:2px solid #14B8A6;outline-offset:3px}
   .fpi-label{flex:1;min-width:0;font-size:14px;font-weight:650;line-height:1.3;overflow-wrap:anywhere}.fpi-arrow{color:var(--fp-muted);flex-shrink:0}
   .fpi-retry{display:inline-flex;align-items:center;gap:8px;justify-content:center;padding:10px 14px;min-height:44px;max-width:100%;justify-self:start;border:1px solid #14B8A666;border-radius:10px;color:var(--fp-text);text-decoration:none;background:var(--fp-surface-alt);font-size:14px}
   @media(max-width:560px){.fpi :global(.fpi-link){flex-direction:column;align-items:flex-start;gap:9px;min-height:116px;padding:12px}.fpi-arrow{display:none}.fpi-label{flex:0}.fpi :global(.fpi-icon){width:42px;height:42px}}
   @media(max-width:320px){.fpi-grid{grid-template-columns:minmax(0,1fr)}}
  `}</style>
 </main>;
}
