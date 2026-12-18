"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, Search, Eye, Gift, UserPlus, ShoppingBag, CalendarDays } from "lucide-react";
import { useIdiomaPanel } from "../EstructuraPanel";
import QRPersonalCliente from "./QRPersonalCliente";
import type { ResumenActividadCliente } from "./ResumenActividadClientes";

type Cliente = {
 id: string;
 full_name: string;
 phone: string | null;
 email: string | null;
 points_balance: number | null;
};

const textos = {
 ES: ["Mis clientes","Registrar cliente","Consulta y administra los clientes de tu negocio.","Clientes registrados","Buscar por nombre, teléfono o correo…","Saldo general","Ver cliente","Gestionar puntos","Teléfono","Correo electrónico","No registrado","No se encontraron clientes.","No fue posible cargar los clientes.","No hay un único negocio autorizado.","Cerrar"],
 EN: ["My customers","Register customer","View and manage your business customers.","Registered customers","Search by name, phone or email…","General points","View customer","Manage points","Phone","Email","Not provided","No customers found.","Could not load customers.","No single authorized business.","Close"],
 PT: ["Meus clientes","Cadastrar cliente","Consulte e gerencie os clientes do seu negócio.","Clientes cadastrados","Buscar por nome, telefone ou e-mail…","Saldo geral","Ver cliente","Gerenciar pontos","Telefone","E-mail","Não informado","Nenhum cliente encontrado.","Não foi possível carregar os clientes.","Não há um único negócio autorizado.","Fechar"],
 FR: ["Mes clients","Inscrire un client","Consultez et gérez les clients de votre entreprise.","Clients inscrits","Rechercher par nom, téléphone ou e-mail…","Solde général","Voir le client","Gérer les points","Téléphone","E-mail","Non renseigné","Aucun client trouvé.","Impossible de charger les clients.","Aucune entreprise autorisée unique.","Fermer"],
 IT: ["I miei clienti","Registra cliente","Consulta e gestisci i clienti della tua attività.","Clienti registrati","Cerca per nome, telefono o e-mail…","Saldo generale","Vedi cliente","Gestisci punti","Telefono","E-mail","Non indicato","Nessun cliente trovato.","Impossibile caricare i clienti.","Nessuna attività autorizzata univoca.","Chiudi"],
};

const textosPerfil = {
 ES: ["Volver al escáner QR","Mostrar todos los clientes","El cliente solicitado no está disponible."],
 EN: ["Back to QR scanner","Show all customers","The requested customer is unavailable."],
 PT: ["Voltar ao leitor QR","Mostrar todos os clientes","O cliente solicitado não está disponível."],
 FR: ["Retour au scanner QR","Afficher tous les clients","Le client demandé est indisponible."],
 IT: ["Torna allo scanner QR","Mostra tutti i clienti","Il cliente richiesto non è disponibile."],
};

const textosActividad = {
 ES: { compras:"Compras", visitas:"Visitas", servicios:"Servicios", renovaciones:"Renovaciones", ultima:"Última compra", sinCompras:"Sin compras registradas", programas:"Progreso por programa", progreso:"Progreso registrado", recompensa:"Recompensa", ciclos:"Ciclos completados", error:"Actividad no disponible. Recarga para consultar.", puntos:"puntos" },
 EN: { compras:"Purchases", visitas:"Visits", servicios:"Services", renovaciones:"Renewals", ultima:"Last purchase", sinCompras:"No recorded purchases", programas:"Program progress", progreso:"Recorded progress", recompensa:"Reward", ciclos:"Completed cycles", error:"Activity unavailable. Reload to check.", puntos:"points" },
 PT: { compras:"Compras", visitas:"Visitas", servicios:"Serviços", renovaciones:"Renovações", ultima:"Última compra", sinCompras:"Sem compras registradas", programas:"Progresso por programa", progreso:"Progresso registrado", recompensa:"Recompensa", ciclos:"Ciclos concluídos", error:"Atividade indisponível. Recarregue para consultar.", puntos:"pontos" },
 FR: { compras:"Achats", visitas:"Visites", servicios:"Services", renovaciones:"Renouvellements", ultima:"Dernier achat", sinCompras:"Aucun achat enregistré", programas:"Progression par programme", progreso:"Progression enregistrée", recompensa:"Récompense", ciclos:"Cycles terminés", error:"Activité indisponible. Rechargez pour consulter.", puntos:"points" },
 IT: { compras:"Acquisti", visitas:"Visite", servicios:"Servizi", renovaciones:"Rinnovi", ultima:"Ultimo acquisto", sinCompras:"Nessun acquisto registrato", programas:"Progresso per programma", progreso:"Progresso registrato", recompensa:"Premio", ciclos:"Cicli completati", error:"Attività non disponibile. Ricarica per consultare.", puntos:"punti" },
};

const locales = { ES:"es-CO", EN:"en-US", PT:"pt-BR", FR:"fr-FR", IT:"it-IT" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function MisClientes({
 clientes,
 estado,
 resumen,
 zonaHoraria
}: {
 clientes: Cliente[];
 estado: "ok" | "error" | "acceso";
 resumen?: Record<string, ResumenActividadCliente> | null;
 zonaHoraria?: string | null;
}) {
 const idioma = useIdiomaPanel();
 const t = textos[idioma] ?? textos.ES;
 const tp = textosPerfil[idioma] ?? textosPerfil.ES;
 const ta = textosActividad[idioma] ?? textosActividad.ES;
 const locale = locales[idioma] ?? locales.ES;
 const numero = (n: number) => new Intl.NumberFormat(locale).format(n);
 const fecha = (v: string) => {
  try {
   return new Intl.DateTimeFormat(locale, {
    dateStyle:"medium", timeStyle:"short", timeZone:zonaHoraria || "UTC"
   }).format(new Date(v)) + (!zonaHoraria ? " UTC" : "");
  } catch {
   return new Intl.DateTimeFormat(locale, {
    dateStyle:"medium", timeStyle:"short", timeZone:"UTC"
   }).format(new Date(v)) + " UTC";
  }
 };

 const [buscar,setBuscar] = useState("");
 const [detalle,setDetalle] = useState<string|null>(null);
 const [clienteDirecto,setClienteDirecto] = useState<string|null>(null);
 const [desdeEscaner,setDesdeEscaner] = useState(false);
 const [perfilNoDisponible,setPerfilNoDisponible] = useState(false);

 useEffect(() => {
  if (estado !== "ok") return;
  const parametros = new URLSearchParams(window.location.search);
  const clienteId = parametros.get("cliente");
  const origen = parametros.get("origen");
  setDesdeEscaner(origen === "qr");
  if (!clienteId) return;
  if (!UUID.test(clienteId) || !clientes.some(c => c.id === clienteId)) {
   setPerfilNoDisponible(true);
   setClienteDirecto(null);
   setDetalle(null);
   return;
  }
  setPerfilNoDisponible(false);
  setClienteDirecto(clienteId);
  setDetalle(clienteId);
  setBuscar("");
 }, [clientes, estado]);

 function mostrarTodos() {
  setClienteDirecto(null);
  setDetalle(null);
  setBuscar("");
  setPerfilNoDisponible(false);
  const url = new URL(window.location.href);
  url.searchParams.delete("cliente");
  window.history.replaceState(window.history.state, "", url.toString());
 }

 const lista = clientes.filter(c =>
  (!clienteDirecto || c.id === clienteDirecto) &&
  normalizar([c.full_name,c.phone,c.email].join(" ")).includes(normalizar(buscar.trim()))
 );

 return <main className="clientes">
  <h1>{t[0]}</h1>
  <p className="muted">{t[2]}</p>
  <nav className="acciones">
   <span className="activo" aria-current="page">{t[0]}</span>
   <Link href="/panel/clientes/registrar"><UserPlus size={18}/>{t[1]}</Link>
   {desdeEscaner && <Link href="/panel/clientes/escanear-qr">{tp[0]}</Link>}
  </nav>

  {estado !== "ok" ? <p role="alert">{t[estado === "error" ? 12 : 13]}</p> : <>
   <section className="tarjeta resumen">
    <div><p className="muted">{t[3]}</p><strong>{numero(clientes.length)}</strong></div>
    <Users size={32}/>
   </section>

   {perfilNoDisponible && <p role="alert">{tp[2]}</p>}
   {resumen === null && <p role="alert" className="aviso">{ta.error}</p>}

   {clienteDirecto ? (
    <div className="acciones"><button type="button" onClick={mostrarTodos}><Users size={18}/>{tp[1]}</button></div>
   ) : (
    <label className="busqueda">
     <Search size={20}/>
     <input aria-label={t[4]} placeholder={t[4]} value={buscar} onChange={e=>setBuscar(e.target.value)}/>
    </label>
   )}

   <div className="lista">
    {lista.map(c => {
      const actividad = resumen?.[c.id];
      return <article className="tarjeta" key={c.id}>
       <div className="fila">
        <span className="avatar">{c.full_name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join("").toUpperCase()}</span>
        <div className="identidad"><strong>{c.full_name}</strong><p className="muted">{c.phone || t[10]}</p></div>
        <div className="saldo"><strong>{numero(c.points_balance ?? 0)}</strong><p className="muted">{t[5]}</p><small className="muted">{ta.puntos}</small></div>
       </div>

       {actividad ? (
        <div className="actividad">
         <dl className="metricas">
          <div><dt><ShoppingBag size={15}/>{ta.compras}</dt><dd>{numero(actividad.compras)}</dd></div>
          <div><dt><CalendarDays size={15}/>{ta.visitas}</dt><dd>{numero(actividad.visitas)}</dd></div>
          {actividad.servicios > 0 && <div><dt>{ta.servicios}</dt><dd>{numero(actividad.servicios)}</dd></div>}
          {actividad.renovaciones > 0 && <div><dt>{ta.renovaciones}</dt><dd>{numero(actividad.renovaciones)}</dd></div>}
         </dl>
         <p className="fecha"><span className="muted">{ta.ultima}</span><strong>{actividad.ultima_compra ? fecha(actividad.ultima_compra) : ta.sinCompras}</strong></p>
         {actividad.programas.length > 0 && <div className="programas">
          <h3>{ta.programas}</h3>
          {actividad.programas.map(p => {
           const progreso = Math.min(100, Math.max(0, p.accumulated_quantity / p.target_quantity * 100));
           return <div className="programa" key={p.program_id}>
            <div className="programaFila"><strong>{p.program_name}</strong><span className="valorProgreso">{numero(p.accumulated_quantity)}/{numero(p.target_quantity)}</span></div>
            <div className="barra" role="progressbar" aria-label={ta.progreso + ": " + p.program_name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progreso)}><span style={{width:progreso + "%"}}/></div>
            <p className="muted">{ta.recompensa}: {p.reward_name}</p>
            {p.completed_cycles > 0 && <p className="muted">{ta.ciclos}: {numero(p.completed_cycles)}</p>}
           </div>;
          })}
         </div>}
        </div>
       ) : resumen !== undefined && resumen !== null ? <p className="aviso" role="status">{ta.error}</p> : null}

       <div className="acciones">
        <button type="button" aria-expanded={detalle===c.id} onClick={()=>setDetalle(detalle===c.id?null:c.id)}><Eye size={18}/>{t[detalle===c.id?14:6]}</button>
        <Link href={`/panel/clientes/${encodeURIComponent(c.id)}/puntos`}><Gift size={18}/>{t[7]}</Link>
       </div>
       {detalle === c.id && <div className="detalle">
        <p><strong>{t[8]}:</strong>{" "}{c.phone || t[10]}</p>
        <p><strong>{t[9]}:</strong>{" "}{c.email || t[10]}</p>
        <QRPersonalCliente clienteId={c.id} clienteNombre={c.full_name} idioma={idioma}/>
       </div>}
      </article>;
    })}
   </div>
   {lista.length === 0 && <p className="muted">{t[11]}</p>}
  </>}

  <style jsx>{`
   .clientes{max-width:1100px;margin:auto;padding:16px;color:var(--fp-text);box-sizing:border-box}
   h1{margin:0 0 8px;font-size:28px}
   p{margin:4px 0;overflow-wrap:anywhere}
   .muted{color:var(--fp-muted);font-size:14px}
   .tarjeta{background:var(--fp-surface);border:1px solid var(--fp-border);border-radius:14px;padding:16px;min-width:0}
   .resumen{display:flex;align-items:center;justify-content:space-between;margin:16px 0;color:#14B8A6}
   .resumen strong{font-size:30px}
   .acciones{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
   .acciones :global(a),.acciones button,.activo{display:inline-flex;align-items:center;justify-content:center;gap:8px;flex:1;min-height:44px;padding:8px;border:1px solid var(--fp-border);border-radius:8px;color:var(--fp-text);background:var(--fp-surface);text-decoration:none;font:inherit;font-size:14px;box-sizing:border-box;text-align:center}
   .acciones button{cursor:pointer}
   .activo{background:#2563EB;color:white}
   .busqueda{display:flex;align-items:center;gap:8px;padding:0 12px;border:1px solid var(--fp-border);border-radius:10px;background:var(--fp-field);margin-bottom:16px}
   .busqueda input{width:100%;min-width:0;min-height:44px;background:transparent;color:var(--fp-text);border:0;font:inherit}
   .busqueda input::placeholder{color:var(--fp-muted)}
   .lista{display:grid;gap:12px}
   .fila{display:flex;align-items:center;gap:12px}
   .avatar{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#2563EB;color:white;flex-shrink:0}
   .identidad{flex:1;min-width:0;overflow-wrap:anywhere}
   .saldo{text-align:right;color:#14B8A6;flex-shrink:0;max-width:40%}
   .saldo p,.saldo small{font-size:12px}
   .detalle{border-top:1px solid var(--fp-border);padding-top:10px;overflow-wrap:anywhere}
   .actividad{margin-top:14px;display:grid;gap:10px}
   .metricas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0}
   .metricas div{border:1px solid var(--fp-border);border-radius:10px;padding:10px;min-width:0;background:var(--fp-field)}
   .metricas dt{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--fp-muted);overflow-wrap:anywhere}
   .metricas dt :global(svg){color:#2563EB;flex-shrink:0}
   .metricas dd{font-size:22px;font-weight:700;color:#14B8A6;margin:5px 0 0}
   .fecha{display:flex;gap:6px;flex-wrap:wrap;align-items:baseline;justify-content:space-between;font-size:12px}
   .fecha strong{font-size:12px}
   .programas{display:grid;gap:8px}
   .programas h3{font-size:13px;margin:0}
   .programa{border:1px solid #14B8A655;border-radius:10px;background:rgba(20,184,166,.06);padding:10px;min-width:0}
   .programaFila{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px}
   .programaFila strong{min-width:0;overflow-wrap:anywhere}
   .valorProgreso{color:#14B8A6;font-weight:700;white-space:nowrap}
   .barra{height:6px;border-radius:6px;background:var(--fp-border);overflow:hidden;margin:8px 0}
   .barra span{display:block;height:100%;background:#14B8A6;border-radius:6px}
   .programa p{font-size:12px}
   .aviso{border:1px solid #F5B94288;border-radius:10px;padding:10px;font-size:13px}
   @media(min-width:900px){.lista{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `}</style>
 </main>;
}



