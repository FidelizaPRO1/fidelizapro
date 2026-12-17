"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, Search, Eye, Gift, UserPlus } from "lucide-react";
import { useIdiomaPanel } from "../EstructuraPanel";
import QRPersonalCliente from "./QRPersonalCliente";

type Cliente = {
 id: string;
 full_name: string;
 phone: string | null;
 email: string | null;
 points_balance: number | null;
};

const textos = {
 ES: ["Mis clientes","Registrar cliente","Consulta y administra los clientes de tu negocio.","Clientes registrados","Buscar por nombre, teléfono o correo…","Puntos","Ver cliente","Gestionar puntos","Teléfono","Correo electrónico","No registrado","No se encontraron clientes.","No fue posible cargar los clientes.","No hay un único negocio autorizado.","Cerrar"],
 EN: ["My customers","Register customer","View and manage your business customers.","Registered customers","Search by name, phone or email…","Points","View customer","Manage points","Phone","Email","Not provided","No customers found.","Could not load customers.","No single authorized business.","Close"],
 PT: ["Meus clientes","Cadastrar cliente","Consulte e gerencie os clientes do seu negócio.","Clientes cadastrados","Buscar por nome, telefone ou e-mail…","Pontos","Ver cliente","Gerenciar pontos","Telefone","E-mail","Não informado","Nenhum cliente encontrado.","Não foi possível carregar os clientes.","Não há um único negócio autorizado.","Fechar"],
 FR: ["Mes clients","Inscrire un client","Consultez et gérez les clients de votre entreprise.","Clients inscrits","Rechercher par nom, téléphone ou e-mail…","Points","Voir le client","Gérer les points","Téléphone","E-mail","Non renseigné","Aucun client trouvé.","Impossible de charger les clients.","Aucune entreprise autorisée unique.","Fermer"],
 IT: ["I miei clienti","Registra cliente","Consulta e gestisci i clienti della tua attività.","Clienti registrati","Cerca per nome, telefono o e-mail…","Punti","Vedi cliente","Gestisci punti","Telefono","E-mail","Non indicato","Nessun cliente trovato.","Impossibile caricare i clienti.","Nessuna attività autorizzata univoca.","Chiudi"],
};

const textosPerfil = {
 ES: ["Volver al escáner QR","Mostrar todos los clientes","El cliente solicitado no está disponible."],
 EN: ["Back to QR scanner","Show all customers","The requested customer is unavailable."],
 PT: ["Voltar ao leitor QR","Mostrar todos os clientes","O cliente solicitado não está disponível."],
 FR: ["Retour au scanner QR","Afficher tous les clients","Le client demandé est indisponible."],
 IT: ["Torna allo scanner QR","Mostra tutti i clienti","Il cliente richiesto non è disponibile."],
};

const UUID =
 /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const normalizar = (s: string) =>
 s.normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase();

export default function MisClientes({
 clientes,
 estado
}: {
 clientes: Cliente[];
 estado: "ok" | "error" | "acceso";
}) {

 const idioma = useIdiomaPanel();
 const t = textos[idioma] ?? textos.ES;
 const tp = textosPerfil[idioma] ?? textosPerfil.ES;
 const [buscar,setBuscar] = useState("");
 const [detalle,setDetalle] = useState<string|null>(null);
 const [clienteDirecto,setClienteDirecto] = useState<string|null>(null);
 const [desdeEscaner,setDesdeEscaner] = useState(false);
 const [perfilNoDisponible,setPerfilNoDisponible] = useState(false);

 useEffect(() => {

  if (estado !== "ok") return;

  const parametros = new URLSearchParams(
   window.location.search
  );

  const clienteId = parametros.get("cliente");
  const origen = parametros.get("origen");

  setDesdeEscaner(origen === "qr");

  if (!clienteId) return;

  if (
   !UUID.test(clienteId) ||
   !clientes.some(c => c.id === clienteId)
  ) {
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

  window.history.replaceState(
   window.history.state,
   "",
   url.toString()
  );

 }

 const lista = clientes.filter(c =>
  (!clienteDirecto || c.id === clienteDirecto) &&
  normalizar(
   [c.full_name,c.phone,c.email].join(" ")
  ).includes(normalizar(buscar.trim()))
 );

 return <main className="clientes">

  <h1>{t[0]}</h1>
  <p className="muted">{t[2]}</p>

  <nav className="acciones">

   <span className="activo" aria-current="page">
    {t[0]}
   </span>

   <Link href="/panel/clientes/registrar">
    <UserPlus size={18}/>{t[1]}
   </Link>

   {desdeEscaner &&
    <Link href="/panel/clientes/escanear-qr">
     {tp[0]}
    </Link>
   }

  </nav>

  {estado !== "ok" ?
   <p role="alert">
    {t[estado === "error" ? 12 : 13]}
   </p>
  : <>

   <section className="tarjeta resumen">

    <div>
     <p className="muted">{t[3]}</p>
     <strong>{clientes.length.toLocaleString()}</strong>
    </div>

    <Users size={32}/>

   </section>

   {perfilNoDisponible &&
    <p role="alert">{tp[2]}</p>
   }

   {clienteDirecto ? (
    <div className="acciones">
     <button type="button" onClick={mostrarTodos}>
      <Users size={18}/>{tp[1]}
     </button>
    </div>
   ) : (
    <label className="busqueda">
     <Search size={20}/>
     <input
      aria-label={t[4]}
      placeholder={t[4]}
      value={buscar}
      onChange={e=>setBuscar(e.target.value)}
     />
    </label>
   )}

   <div className="lista">

    {lista.map(c=>
     <article className="tarjeta" key={c.id}>

      <div className="fila">

       <span className="avatar">
        {c.full_name.trim().split(/\s+/)
         .slice(0,2).map(n=>n[0])
         .join("").toUpperCase()}
       </span>

       <div className="identidad">
        <strong>{c.full_name}</strong>
        <p className="muted">
         {c.phone || t[10]}
        </p>
       </div>

       <div className="saldo">
        <strong>{c.points_balance ?? 0}</strong>
        <p className="muted">{t[5]}</p>
       </div>

      </div>

      <div className="acciones">

       <button
        type="button"
        aria-expanded={detalle===c.id}
        onClick={()=>setDetalle(
         detalle===c.id ? null : c.id
        )}
       >
        <Eye size={18}/>
        {t[detalle===c.id ? 14 : 6]}
       </button>

       <Link href={`/panel/clientes/${encodeURIComponent(c.id)}/puntos`}>
        <Gift size={18}/>{t[7]}
       </Link>

      </div>

      {detalle===c.id &&
       <div className="detalle">

        <p>
         <strong>{t[8]}:</strong>{" "}
         {c.phone || t[10]}
        </p>

        <p>
         <strong>{t[9]}:</strong>{" "}
         {c.email || t[10]}
        </p>

        <QRPersonalCliente
         clienteId={c.id}
         clienteNombre={c.full_name}
         idioma={idioma}
        />

       </div>
      }

     </article>
    )}

   </div>

   {lista.length===0 &&
    <p className="muted">{t[11]}</p>
   }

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
  .saldo{text-align:right;color:#14B8A6}
  .detalle{border-top:1px solid var(--fp-border);padding-top:10px;overflow-wrap:anywhere}
  @media(min-width:900px){
   .lista{grid-template-columns:repeat(2,minmax(0,1fr))}
  }
  `}</style>

 </main>;

}
