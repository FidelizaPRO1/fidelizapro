"use client";
// FidelizaPRO | NEG-38.4.1 | app/panel/personal/page.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldCheck, Users, UserPlus, Mail, LockKeyhole, RefreshCw, Copy, CheckCircle2, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useIdiomaPanel } from "../EstructuraPanel";

type Role = "admin" | "employee";
type Business = {id:string;name:string;active:boolean};
type Permission = {permission_key:string;sensitive:boolean;annual_only:boolean;employee_default:boolean;admin_default:boolean};
type Member = {id:string;name:string;email:string|null;role:string;active:boolean;permissions:Record<string,boolean>};
type Invite = {id:string;name:string;email:string;role:Role;status:string;expires_at:string;version:number;permissions:Record<string,boolean>};
type Config = {user_id:string;requested_role:string;effective_role:string;version:number;permissions_applied:boolean;active:boolean};
type Snapshot = {business_id:string;permissions_enforced:boolean;catalog:Permission[];members:Member[];invitations:Invite[];member_configs:Config[]};
type Editor = {kind:"new"|"member"|"invite";id:string;version:number;name:string;email:string;role:Role;keys:string[]};
type Revocation = {id:string;name:string;version:number};

const labels:Record<string,string[]> = {
  clientes:["Clientes","Customers","Clientes","Clients","Clienti"],
  registro:["Registrar clientes","Register customers","Cadastrar clientes","Inscrire les clients","Registrare clienti"],
  compras:["Registrar compras y visitas","Record purchases and visits","Registrar compras e visitas","Enregistrer achats et visites","Registrare acquisti e visite"],
  canjes:["Canjear recompensas","Redeem rewards","Resgatar recompensas","Échanger les récompenses","Riscattare premi"],
  reversion:["Revertir operaciones","Reverse transactions","Reverter operações","Annuler les opérations","Stornare operazioni"],
  programas:["Programas de fidelización","Loyalty programs","Programas de fidelidade","Programmes de fidélité","Programmi fedeltà"],
  agenda:["Agenda comercial","Business calendar","Agenda comercial","Agenda commerciale","Agenda commerciale"],
  estadisticas:["Estadísticas","Analytics","Estatísticas","Statistiques","Statistiche"],
  exportar:["Exportar datos","Export data","Exportar dados","Exporter les données","Esportare dati"],
  negocio:["Configuración comercial","Business settings","Configuração comercial","Paramètres commerciaux","Impostazioni aziendali"],
  crm:["CRM","CRM","CRM","CRM","CRM"],
  contactos:["Contactos","Contacts","Contatos","Contacts","Contatti"],
  cumpleanos:["Cumpleaños","Birthdays","Aniversários","Anniversaires","Compleanni"],
  inactivos:["Clientes inactivos","Inactive customers","Clientes inativos","Clients inactifs","Clienti inattivi"],
  referidos:["Referidos","Referrals","Indicações","Parrainages","Referral"],
  accesos_clientes:["Accesos de clientes","Customer access","Acessos de clientes","Accès clients","Accessi clienti"],
  historial:["Historial","History","Histórico","Historique","Cronologia"]
};
const statuses:Record<string,string[]> = {
  pending:["Pendiente","Pending","Pendente","En attente","In attesa"],
  verified:["Verificada","Verified","Verificada","Vérifiée","Verificato"],
  activated:["Activada","Activated","Ativada","Activée","Attivato"],
  cancelled:["Cancelada","Cancelled","Cancelada","Annulée","Annullato"],
  expired:["Vencida","Expired","Expirada","Expirée","Scaduto"]
};

const CSS=[
".fpt{max-width:960px;margin:0 auto;padding:18px 12px 36px;display:grid;gap:16px;color:var(--fp-text);min-width:0;overflow-wrap:anywhere}",
".fpt *{box-sizing:border-box}.fpt h1,.fpt h2,.fpt p{margin:0}.fpt h1{font-size:27px;line-height:1.2}.fpt h2{font-size:19px}.fpt small{color:var(--fp-muted);line-height:1.45}.fpt p{line-height:1.5}",
".fpt-card{background:var(--fp-surface);border:1px solid var(--fp-border);border-radius:18px;padding:16px;display:grid;gap:14px;min-width:0}",
".fpt-head{border-top:3px solid #14b8a6}.fpt-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.fpt-row>div{min-width:0}.fpt-grow{flex:1;min-width:0}.fpt-icon{display:grid;place-items:center;background:#14b8a622;color:#14b8a6;border-radius:14px;width:48px;height:48px;flex-shrink:0}",
".fpt-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.fpt-stat{background:var(--fp-surface-alt);border:1px solid var(--fp-border);border-radius:13px;padding:12px;display:grid;gap:5px}.fpt-stat strong{font-size:26px;font-variant-numeric:tabular-nums}",
".fpt button,.fpt input,.fpt select,.fpt textarea{font:inherit;color:inherit;border:1px solid var(--fp-border);border-radius:10px;background:var(--fp-field);min-height:44px;padding:9px 12px;max-width:100%}.fpt input:not([type=checkbox]),.fpt select,.fpt textarea{width:100%}.fpt button{display:inline-flex;align-items:center;justify-content:center;gap:7px;font-weight:650;cursor:pointer}.fpt button:disabled{opacity:.48;cursor:not-allowed}.fpt button:focus-visible,.fpt input:focus-visible,.fpt select:focus-visible,.fpt textarea:focus-visible{outline:2px solid #14b8a6;outline-offset:2px}.fpt .fpt-primary{background:#2563eb;color:#fff;border-color:#2563eb}.fpt .fpt-danger{background:#991b1b;color:#fff;border-color:#991b1b}",
".fpt-note{padding:12px;border:1px solid #d6a43a;border-radius:12px;background:#f5b94215;display:flex;align-items:flex-start;gap:9px}.fpt-note svg{flex-shrink:0;color:#d6a43a}.fpt-item{border-top:1px solid var(--fp-border);padding-top:12px;display:grid;gap:9px}.fpt-badge{display:inline-flex;align-items:center;gap:5px;border:1px solid currentColor;border-radius:99px;padding:4px 9px;font-size:12px;font-weight:700}.fpt-green{color:var(--fp-text);border-color:#14b8a6}.fpt-gold{color:var(--fp-text);border-color:#d6a43a}.fpt-red{color:var(--fp-text);border-color:#ef4444}",
".fpt-form{display:grid;gap:12px}.fpt-form label{display:grid;gap:5px;font-weight:600}.fpt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.fpt-grid label{display:flex;align-items:center;gap:8px;min-height:55px;padding:10px;border:1px solid var(--fp-border);border-radius:10px}.fpt-grid input{width:19px;height:19px;min-height:0;accent-color:#14b8a6;flex-shrink:0}.fpt-grid small{display:block;font-weight:400}.fpt-actions{display:flex;gap:8px;flex-wrap:wrap}.fpt-feedback{padding:12px;border:1px solid #14b8a6;border-radius:12px}.fpt-error{border-color:#ef4444}.fpt-secret{border-color:#14b8a6}.fpt-link{display:block;overflow-wrap:anywhere;user-select:all;font-size:13px}",
"@media(max-width:540px){.fpt{padding:12px 8px 28px}.fpt-card{padding:13px}.fpt-grid{grid-template-columns:1fr}.fpt-stat{padding:9px}.fpt-stat strong{font-size:22px}.fpt-stat small{font-size:12px}.fpt h1{font-size:23px}}"
].join("\n");

export default function PersonalPage(){
  const idioma=useIdiomaPanel();
  const lang=Math.max(0,["ES","EN","PT","FR","IT"].indexOf(idioma));
  const L=(es:string,en:string,pt:string,fr:string,it:string)=>[es,en,pt,fr,it][lang];
  const title=L("Personal autorizado","Authorized staff","Pessoal autorizado","Personnel autorisé","Personale autorizzato");
  const roleLabel=(r:string)=>r==="owner"?L("Propietario","Owner","Proprietário","Propriétaire","Proprietario"):r==="admin"?L("Administrador","Administrator","Administrador","Administrateur","Amministratore"):L("Colaborador","Employee","Colaborador","Collaborateur","Collaboratore");
  const supabase=useMemo(()=>createClient(),[]);
  const [businesses,setBusinesses]=useState<Business[]>([]);
  const [business,setBusiness]=useState("");
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [plan,setPlan]=useState<"annual"|"monthly"|null>(null);
  const [loading,setLoading]=useState(true);
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState(false);
  const [editor,setEditor]=useState<Editor|null>(null);
  const [revoke,setRevoke]=useState<Revocation|null>(null);
  const [reason,setReason]=useState("");
  const [link,setLink]=useState("");
  const [notice,setNotice]=useState<"ok"|"error"|"conflict"|"copied"|null>(null);
  const [contextError,setContextError]=useState(false);
  const locked=useRef(false);
  const identity=useRef("");
  const epoch=useRef(0);
  const editorRef=useRef<HTMLElement|null>(null);
  const revokeRef=useRef<HTMLElement|null>(null);
  useEffect(()=>{if(editor)editorRef.current?.scrollIntoView({block:"start"});},[editor?.kind,editor?.id]);
  useEffect(()=>{if(revoke)revokeRef.current?.scrollIntoView({block:"start"});},[revoke?.id]);

  useEffect(()=>{
    let alive=true;
    const init=async()=>{
      try{
        const auth=await supabase.auth.getUser();
        if(!alive)return;
        if(auth.error||!auth.data.user){setLoading(false);return;}
        identity.current=auth.data.user.id;
        const r=await supabase.rpc("fp_team_context");
        if(!alive||identity.current!==auth.data.user.id)return;
        if(r.error||!Array.isArray(r.data))throw new Error("context");
        const options=(r.data as Business[]).filter(x=>typeof x.id==="string"&&typeof x.name==="string");
        setBusinesses(options);
        if(options.length===1)setBusiness(options[0].id);
        else setLoading(false);
      }catch{if(alive){setContextError(true);setLoading(false);}}
    };
    void init();
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      if(event==="SIGNED_OUT"||(identity.current&&session?.user.id&&session.user.id!==identity.current)){
        identity.current="";epoch.current++;setBusinesses([]);setBusiness("");setSnapshot(null);setPlan(null);setEditor(null);setRevoke(null);setLink("");setNotice(null);setLoading(false);
      }
    });
    return()=>{alive=false;epoch.current++;subscription.unsubscribe();};
  },[supabase]);

  useEffect(()=>{
    if(!business)return;
    const seq=++epoch.current;
    setLoading(true);setSnapshot(null);setPlan(null);
    void (async()=>{
      try{
        const [r,m]=await Promise.all([
          supabase.rpc("fp_team_manage_snapshot",{p_business:business}),
          supabase.rpc("fp_negocio_mi_membresia",{p_business_id:business})
        ]);
        if(seq!==epoch.current)return;
        const x=r.data as Snapshot|null;
        if(r.error||!x||x.business_id!==business||typeof x.permissions_enforced!=="boolean"
          ||!Array.isArray(x.catalog)||!Array.isArray(x.members)||!Array.isArray(x.invitations)||!Array.isArray(x.member_configs))throw new Error("snapshot");
        setSnapshot(x);
        if(!m.error&&m.data?.business_id===business&&m.data?.status==="active"&&["annual","monthly"].includes(m.data.benefits_plan))setPlan(m.data.benefits_plan);
      }catch{if(seq===epoch.current)setNotice("error");}
      finally{if(seq===epoch.current)setLoading(false);}
    })();
    return()=>{if(epoch.current===seq)epoch.current++;};
  },[supabase,business,revision]);

  const live=!!snapshot&&snapshot.business_id===business&&!loading;
  const canWrite=live&&!!plan;
  const canInvite=canWrite&&snapshot?.permissions_enforced===true;
  const staff=snapshot?.members.filter(m=>m.role!=="owner")??[];
  const invites=snapshot?.invitations??[];
  const config=(id:string)=>snapshot?.member_configs.find(c=>c.user_id===id);
  const allowed=(p:Permission)=>!p.annual_only||plan==="annual";
  const defaults=(role:Role)=>(snapshot?.catalog??[]).filter(p=>allowed(p)&&(role==="admin"?p.admin_default:p.employee_default)).map(p=>p.permission_key);
  const safeKeys=(permissions:Record<string,boolean>)=>(snapshot?.catalog??[]).filter(p=>allowed(p)&&permissions[p.permission_key]===true).map(p=>p.permission_key);
  const openNew=()=>{setRevoke(null);setEditor({kind:"new",id:"",version:0,name:"",email:"",role:"employee",keys:defaults("employee")});};
  const openMember=(m:Member,c:Config)=>{
    if(c.requested_role!=="admin"&&c.requested_role!=="employee")return;
    setRevoke(null);setEditor({kind:"member",id:m.id,version:c.version,name:m.name,email:m.email??"",role:c.requested_role,keys:safeKeys(m.permissions)});
  };
  const openInvite=(i:Invite)=>{setRevoke(null);setEditor({kind:"invite",id:i.id,version:i.version,name:i.name,email:i.email,role:i.role,keys:safeKeys(i.permissions)});};
  const mutate=async(name:string,args:Record<string,unknown>,makeLink=false)=>{
    if(!live||locked.current||!identity.current)return;
    locked.current=true;setBusy(true);setNotice(null);setLink("");
    const seq=epoch.current;
    try{
      const r=await supabase.rpc(name,{p_business:business,...args});
      if(seq!==epoch.current)return;
      if(r.error){setNotice(r.error.code==="40001"?"conflict":"error");if(r.error.code==="40001"){setEditor(null);setRevoke(null);setRevision(v=>v+1);}return;}
      if(makeLink){
        const token=r.data?.token;
        if(typeof token!=="string"||!/^[a-f0-9]{64}$/.test(token)){setNotice("error");setRevision(v=>v+1);return;}
        setLink(window.location.origin+"/equipo/aceptar#token="+token);
      }
      setEditor(null);setRevoke(null);setReason("");setNotice("ok");setRevision(v=>v+1);
    }catch{if(seq===epoch.current)setNotice("error");}
    finally{locked.current=false;setBusy(false);}
  };
  const save=()=>{
    if(!editor||!canWrite||busy)return;
    const common={p_role:editor.role,p_permissions:editor.keys};
    if(editor.kind==="new"){
      if(!canInvite)return;
      void mutate("fp_team_invite_create",{...common,p_name:editor.name.trim(),p_email:editor.email.trim()},true);
    }else if(editor.kind==="member"){
      void mutate("fp_team_member_configure",{...common,p_user:editor.id,p_expected_version:editor.version});
    }else void mutate("fp_team_invite_configure",{...common,p_invitation:editor.id,p_expected_version:editor.version});
  };
  const confirm=L("¿Confirmas esta acción?","Confirm this action?","Confirma esta ação?","Confirmer cette action ?","Confermi questa azione?");
  const cancel=L("Cancelar","Cancel","Cancelar","Annuler","Annulla");
  const edit=L("Editar permisos","Edit permissions","Editar permissões","Modifier les droits","Modifica permessi");
  const date=(v:string)=>{try{return new Intl.DateTimeFormat(["es-CO","en-US","pt-BR","fr-FR","it-IT"][lang],{dateStyle:"medium",timeStyle:"short"}).format(new Date(v));}catch{return "—";}};
  const copy=async()=>{try{await navigator.clipboard.writeText(link);setNotice("copied");}catch{setNotice("error");}};

  return <main className="fpt">
    <style>{CSS}</style>
    <section className="fpt-card fpt-head">
      <div className="fpt-row"><span className="fpt-icon"><ShieldCheck size={27}/></span><div className="fpt-grow"><h1>{title}</h1><small>{L("Roles, permisos y accesos de tu equipo","Team roles, permissions and access","Funções, permissões e acessos da equipe","Rôles, droits et accès de votre équipe","Ruoli, permessi e accessi del team")}</small></div>
      <button type="button" disabled={!business||loading||busy} aria-label={L("Actualizar","Refresh","Atualizar","Actualiser","Aggiorna")} onClick={()=>{setEditor(null);setRevoke(null);setLink("");setRevision(v=>v+1);}}><RefreshCw size={19}/></button></div>
      {businesses.length>1&&<select aria-label={L("Negocio","Business","Negócio","Entreprise","Attività")} value={business} disabled={busy} onChange={e=>{epoch.current++;setSnapshot(null);setPlan(null);setEditor(null);setRevoke(null);setLink("");setNotice(null);setBusiness(e.target.value);setLoading(!!e.target.value);}}><option value="">{L("Selecciona tu negocio","Select your business","Selecione seu negócio","Choisir votre entreprise","Seleziona la tua attività")}</option>{businesses.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>}
      {business&&<strong>{businesses.find(b=>b.id===business)?.name}</strong>}
      {live&&<div className="fpt-stats">
        <div className="fpt-stat"><Users size={19} color="#14b8a6"/><strong>{staff.filter(m=>m.active).length}</strong><small>{L("Activos","Active","Ativos","Actifs","Attivi")}</small></div>
        <div className="fpt-stat"><Mail size={19} color="#d6a43a"/><strong>{invites.filter(i=>["pending","verified"].includes(i.status)).length}</strong><small>{L("Invitaciones pendientes","Pending invitations","Convites pendentes","Invitations en attente","Inviti in attesa")}</small></div>
        <div className="fpt-stat"><XCircle size={19} color="#ef4444"/><strong>{staff.filter(m=>!m.active).length}</strong><small>{L("Revocados","Revoked","Revogados","Révoqués","Revocati")}</small></div>
      </div>}
    </section>
    {loading&&<p role="status">{L("Cargando…","Loading…","Carregando…","Chargement…","Caricamento…")}</p>}
    {!loading&&!business&&!businesses.length&&<section className="fpt-card">{contextError?L("No pudimos consultar tus negocios.","Unable to load your businesses.","Não foi possível consultar seus negócios.","Impossible de charger vos entreprises.","Impossibile caricare le attività."):L("Disponible únicamente para propietarios autorizados.","Available only to authorized owners.","Disponível apenas para proprietários autorizados.","Réservé aux propriétaires autorisés.","Disponibile solo per proprietari autorizzati.")}</section>}
    {notice&&<div className={"fpt-feedback "+(["error","conflict"].includes(notice)?"fpt-error":"")} role="status">{notice==="ok"?L("Cambios guardados.","Changes saved.","Alterações salvas.","Modifications enregistrées.","Modifiche salvate."):notice==="copied"?L("Enlace copiado.","Link copied.","Link copiado.","Lien copié.","Link copiato."):notice==="conflict"?L("La configuración cambió. Revisa los datos actualizados.","Configuration changed. Review updated data.","A configuração mudou. Confira os dados.","La configuration a changé. Vérifiez les données.","Configurazione modificata. Controlla i dati."):L("No se pudo completar la operación. Actualiza e inténtalo nuevamente.","Operation failed. Refresh and try again.","Não foi possível concluir. Atualize e tente novamente.","Échec de l'opération. Actualisez et réessayez.","Operazione non riuscita. Aggiorna e riprova.")}</div>}
    {link&&<section className="fpt-card fpt-secret"><strong>{L("Enlace privado de invitación","Private invitation link","Link privado de convite","Lien privé d'invitation","Link privato di invito")}</strong><small>{L("Compártelo solo con el destinatario. No se guardará en esta pantalla.","Share only with the recipient. It is not stored on this screen.","Compartilhe apenas com o destinatário. Não será salvo nesta tela.","Partagez uniquement avec le destinataire. Il ne sera pas conservé ici.","Condividi solo con il destinatario. Non verrà salvato qui.")}</small><span className="fpt-link">{link}</span><div className="fpt-actions"><button className="fpt-primary" type="button" onClick={copy}><Copy size={17}/>{L("Copiar enlace","Copy link","Copiar link","Copier le lien","Copia link")}</button><button type="button" onClick={()=>setLink("")}>{L("Ocultar","Hide","Ocultar","Masquer","Nascondi")}</button></div></section>}
    {live&&snapshot&&<>
      {!snapshot.permissions_enforced&&<div className="fpt-note"><LockKeyhole size={19}/><p>{L("Activación segura pendiente. Puedes preparar permisos; los nuevos accesos aún no se habilitan.","Secure activation pending. You can prepare permissions; new access remains disabled.","Ativação segura pendente. Prepare permissões; novos acessos ainda estão desativados.","Activation sécurisée en attente. Préparez les droits ; les nouveaux accès restent bloqués.","Attivazione sicura in attesa. Prepara i permessi; i nuovi accessi restano disattivati.")}</p></div>}
      {!plan&&<div className="fpt-note"><LockKeyhole size={19}/><p>{L("No se verificó una membresía activa. Solo puedes consultar y revocar accesos.","Active membership not verified. Read and revoke only.","Assinatura ativa não verificada. Apenas consulte e revogue.","Abonnement actif non vérifié. Consultation et révocation uniquement.","Abbonamento attivo non verificato. Solo lettura e revoca.")}</p></div>}
      <section className="fpt-card">
        <div className="fpt-row"><div className="fpt-grow"><h2>{L("Mi equipo","My team","Minha equipe","Mon équipe","Il mio team")}</h2></div><button className="fpt-primary" type="button" disabled={!canWrite||busy} onClick={openNew}><UserPlus size={18}/>{L("Invitar personal","Invite staff","Convidar equipe","Inviter du personnel","Invita personale")}</button></div>
        {snapshot.members.map(m=>{const c=config(m.id);return <article className="fpt-item" key={m.id}>
          <div className="fpt-row"><span className="fpt-icon"><Users size={22}/></span><div className="fpt-grow"><strong>{m.name}</strong><br/><small>{m.email??"—"}</small></div><span className={"fpt-badge "+(m.active?"fpt-green":"fpt-red")}>{roleLabel(m.role)}</span></div>
          {m.role==="owner"?<small><ShieldCheck size={15}/> {L("Acceso protegido del propietario","Protected owner access","Acesso protegido do proprietário","Accès propriétaire protégé","Accesso proprietario protetto")}</small>:<>
            <small>{m.active?L("Miembro activo","Active member","Membro ativo","Membre actif","Membro attivo"):L("Acceso revocado","Access revoked","Acesso revogado","Accès révoqué","Accesso revocato")}{m.active&&c&&!c.permissions_applied?" · "+L("Permisos por aplicar","Permissions not applied","Permissões a aplicar","Droits à appliquer","Permessi da applicare"):""}</small>
            {m.active&&c&&<div className="fpt-actions"><button type="button" disabled={!canWrite||busy} onClick={()=>openMember(m,c)}>{edit}</button><button type="button" disabled={busy} onClick={()=>{setEditor(null);setReason("");setRevoke({id:m.id,name:m.name,version:c.version});}}>{L("Revocar acceso","Revoke access","Revogar acesso","Révoquer l'accès","Revoca accesso")}</button></div>}
          </>}
        </article>;})}
      </section>
      <section className="fpt-card"><h2>{L("Invitaciones","Invitations","Convites","Invitations","Inviti")}</h2>
        {!invites.length&&<small>{L("No hay invitaciones registradas.","No invitations yet.","Nenhum convite registrado.","Aucune invitation.","Nessun invito registrato.")}</small>}
        {invites.map(i=><article className="fpt-item" key={i.id}><div className="fpt-row"><div className="fpt-grow"><strong>{i.name}</strong><br/><small>{i.email} · {roleLabel(i.role)}</small></div><span className="fpt-badge fpt-gold">{statuses[i.status]?.[lang]??i.status}</span></div><small>{L("Vencimiento","Expiration","Vencimento","Expiration","Scadenza")}: {date(i.expires_at)}</small>
          {["pending","verified","expired"].includes(i.status)&&<div className="fpt-actions">
            {i.status!=="expired"&&<button type="button" disabled={!canWrite||busy} onClick={()=>openInvite(i)}>{edit}</button>}
            {i.status!=="verified"&&<button type="button" disabled={!canInvite||busy} onClick={()=>{if(window.confirm(confirm))void mutate("fp_team_invite_rotate",{p_invitation:i.id},true);}}>{L("Renovar enlace","Renew link","Renovar link","Renouveler le lien","Rinnova link")}</button>}
            <button type="button" disabled={busy} onClick={()=>{if(window.confirm(confirm))void mutate("fp_team_invite_cancel",{p_invitation:i.id});}}>{cancel}</button>
          </div>}
        </article>)}
      </section>
      {editor&&<section ref={editorRef} className="fpt-card"><h2>{editor.kind==="new"?L("Nueva invitación","New invitation","Novo convite","Nouvelle invitation","Nuovo invito"):edit}</h2>
        <form className="fpt-form" onSubmit={e=>{e.preventDefault();save();}}>
          <label>{L("Nombre","Name","Nome","Nom","Nome")}<input required={editor.kind==="new"} maxLength={120} value={editor.name} readOnly={editor.kind!=="new"} disabled={busy} onChange={e=>setEditor({...editor,name:e.target.value})}/></label>
          <label>{L("Correo electrónico","Email","E-mail","E-mail","Email")}<input type="email" required={editor.kind==="new"} maxLength={254} value={editor.email} readOnly={editor.kind!=="new"} disabled={busy} onChange={e=>setEditor({...editor,email:e.target.value})}/></label>
          <label>{L("Rol","Role","Função","Rôle","Ruolo")}<select value={editor.role} disabled={busy} onChange={e=>{const role=e.target.value as Role;setEditor({...editor,role,keys:editor.kind==="new"?defaults(role):editor.keys});}}><option value="employee">{roleLabel("employee")}</option><option value="admin">{roleLabel("admin")}</option></select></label>
          <div className="fpt-row"><strong className="fpt-grow">{L("Permisos por módulo","Module permissions","Permissões por módulo","Droits par module","Permessi per modulo")}</strong><button type="button" disabled={busy} onClick={()=>setEditor({...editor,keys:defaults(editor.role)})}>{L("Restablecer sugeridos","Reset defaults","Restaurar sugestões","Rétablir les valeurs","Ripristina suggeriti")}</button></div>
          <div className="fpt-grid">{snapshot.catalog.map(p=><label key={p.permission_key}><input type="checkbox" disabled={busy||!allowed(p)} checked={editor.keys.includes(p.permission_key)} onChange={e=>setEditor({...editor,keys:e.target.checked?[...editor.keys,p.permission_key]:editor.keys.filter(k=>k!==p.permission_key)})}/><span>{labels[p.permission_key]?.[lang]??p.permission_key}{p.sensitive&&<small>{L("Sensible","Sensitive","Sensível","Sensible","Sensibile")}</small>}{p.annual_only&&<small>{L("Beneficio anual","Annual benefit","Benefício anual","Avantage annuel","Vantaggio annuale")}</small>}</span></label>)}</div>
          <div className="fpt-actions"><button type="submit" className="fpt-primary" disabled={busy||!canWrite||(editor.kind==="new"&&!canInvite)}><CheckCircle2 size={18}/>{editor.kind==="new"?L("Generar enlace","Generate link","Gerar link","Générer le lien","Genera link"):L("Guardar permisos","Save permissions","Salvar permissões","Enregistrer les droits","Salva permessi")}</button><button type="button" disabled={busy} onClick={()=>setEditor(null)}>{cancel}</button></div>
        </form>
      </section>}
      {revoke&&<section ref={revokeRef} className="fpt-card"><h2>{L("Revocar acceso","Revoke access","Revogar acesso","Révoquer l'accès","Revoca accesso")}</h2><p>{revoke.name}</p><form className="fpt-form" onSubmit={e=>{e.preventDefault();if(reason.trim()&&window.confirm(confirm))void mutate("fp_team_member_revoke",{p_user:revoke.id,p_expected_version:revoke.version,p_reason:reason.trim()});}}><label>{L("Motivo","Reason","Motivo","Motif","Motivo")}<textarea required maxLength={300} value={reason} disabled={busy} onChange={e=>setReason(e.target.value)}/></label><div className="fpt-actions"><button className="fpt-danger" type="submit" disabled={busy||!reason.trim()}>{L("Confirmar revocación","Confirm revocation","Confirmar revogação","Confirmer la révocation","Conferma revoca")}</button><button type="button" disabled={busy} onClick={()=>setRevoke(null)}>{cancel}</button></div></form></section>}
    </>}
  </main>;
}
