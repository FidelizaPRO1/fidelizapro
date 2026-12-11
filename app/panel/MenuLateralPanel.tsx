"use client";

import { useState } from "react";
import Link from "next/link";
import { Home, Users, Gift, ChartNoAxesColumn, Store, CreditCard, CircleHelp, Settings, ShoppingBag, ChevronDown, X } from "lucide-react";

const menus = [
  { nombre: "Inicio", Icono: Home, href: "/panel" },
  { nombre: "Clientes", Icono: Users, hijos: ["Mis clientes", "Registrar cliente", "CRM y seguimiento", "Agenda comercial", "Escanear QR", "Tarjetas digitales", "Referidos", "Cumpleaños", "Clientes inactivos"] },
  { nombre: "Fidelización", Icono: Gift, hijos: ["Registrar compra o visita", "Gestión de Fidelización", "Promociones", "Historial de movimientos y canjes"] },
  { nombre: "Estadísticas", Icono: ChartNoAxesColumn },
  { nombre: "Mi negocio", Icono: Store, hijos: ["Configuración comercial", "Enlace y QR del negocio", "Vista pública"] },
  { nombre: "Mi membresía", Icono: CreditCard },
  { nombre: "Centro de ayuda", Icono: CircleHelp, hijos: ["Academia", "Preguntas frecuentes", "Soporte y sugerencias", "Valorar FidelizaPRO"] },
  { nombre: "Configuración", Icono: Settings, hijos: ["Personal autorizado", "Roles y permisos", "Preferencias"] },
  { nombre: "Catálogo", Icono: ShoppingBag },
];

export default function MenuLateralPanel({ oscuro, cerrar, nombreNegocio, plan, logoUrl }: { oscuro: boolean; cerrar: () => void; nombreNegocio?: string; plan?: string; logoUrl?: string }) {
  const [abiertos, setAbiertos] = useState<string[]>([]);
  return <aside className="fp-lateral" data-tema={oscuro ? "oscuro" : "claro"} aria-label="Menú principal" onKeyDown={e => { if (e.key === "Escape") cerrar(); }}>
    <div className="fp-cierre"><button type="button" aria-label="Cerrar menú" onClick={cerrar}><X size={20}/></button></div>
    <div className="fp-identidad">{logoUrl ? <img src={logoUrl} alt="Logo del negocio"/> : <span className="fp-logo"><Store size={22}/></span>}<div><strong>{nombreNegocio || "Mi negocio"}</strong>{plan && <small>{plan}</small>}</div></div>
    <nav>{menus.map(({nombre, Icono, href, hijos}) => <div key={nombre}>
      {href ? <Link className="fp-item fp-inicio" href={href} onClick={cerrar}><Icono size={19}/><span>{nombre}</span></Link> : hijos ? <button className="fp-item" type="button" aria-expanded={abiertos.includes(nombre)} onClick={() => setAbiertos(a => a.includes(nombre) ? a.filter(n => n !== nombre) : [...a,nombre])}><Icono size={19}/><span>{nombre}</span><ChevronDown size={15} style={{transform: abiertos.includes(nombre) ? "rotate(180deg)" : undefined}}/></button> : <button className="fp-item" type="button" disabled><Icono size={19}/><span>{nombre}</span>{nombre === "Catálogo" && <small>Próximamente</small>}</button>}
      {hijos && abiertos.includes(nombre) && <div className="fp-sub">{hijos.map(h => <button type="button" disabled key={h}>{h}</button>)}</div>}
    </div>)}</nav>
    <style jsx>{`
      .fp-lateral { width: min(290px, 88vw); box-sizing:border-box; background:#1F2937; color:#F9FAFB; border-right:1px solid #374151; padding:12px; overflow-y:auto; font-family:Arial,sans-serif; }
      .fp-lateral[data-tema=claro] { background:#fff; color:#111827; border-color:#E5E7EB; }
      .fp-cierre { display:flex; justify-content:flex-end; }
      button { font:inherit; color:inherit; background:transparent; border:0; cursor:pointer; }
      button:focus-visible { outline:2px solid #14B8A6; outline-offset:2px; }
      .fp-identidad { display:flex; align-items:center; gap:10px; padding:8px 4px 20px; overflow-wrap:anywhere; }
      .fp-identidad img,.fp-logo { width:42px; height:42px; border-radius:50%; object-fit:cover; flex-shrink:0; }
      .fp-logo { display:grid; place-items:center; background:#374151; color:white; }
      small { display:block; font-size:11px; opacity:.8; }
      .fp-item, nav :global(.fp-item) { display:flex; width:100%; box-sizing:border-box; align-items:center; gap:10px; padding:12px 9px; border-radius:8px; text-decoration:none; color:inherit; text-align:left; font-size:14px; }
      .fp-item span, nav :global(.fp-item span) { flex:1; }
      nav :global(.fp-inicio) { background:#2563EB; color:#fff; }
      button:disabled { cursor:default; opacity:.65; }
      .fp-item:not(:disabled):hover { background:#64748B33; }
      .fp-sub { padding:2px 0 8px 28px; }
      .fp-sub button { display:block; text-align:left; padding:9px 4px; font-size:13px; width:100%; }
    `}</style>
  </aside>;
}
