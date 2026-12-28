"use client";

import { useId } from "react";
import { useFormStatus } from "react-dom";
import { Search, ShieldCheck } from "lucide-react";
import {
  useIdiomaPanel,
  useContextoCuentaPanel
} from "../EstructuraPanel";

import type {
  AmbitoOperativo
} from "@/lib/contexto-operativo";

const textos = {
  ES: ["Buscar cliente existente","Celular completo","Escribe el número nacional o internacional con +.","Buscar cliente","Buscando…","Consulta individual protegida","Número de celular no válido.","No encontramos una coincidencia única.","Has alcanzado el límite de consultas. Inténtalo más tarde.","No fue posible completar la consulta."],
  EN: ["Find existing customer","Full phone number","Enter a national number or international number with +.","Find customer","Searching…","Protected individual lookup","Invalid phone number.","No unique match found.","Lookup limit reached. Try again later.","Could not complete the lookup."],
  PT: ["Buscar cliente existente","Celular completo","Digite o número nacional ou internacional com +.","Buscar cliente","Buscando…","Consulta individual protegida","Número de celular inválido.","Não encontramos uma correspondência única.","Limite de consultas atingido. Tente mais tarde.","Não foi possível concluir a consulta."],
  FR: ["Rechercher un client existant","Numéro de téléphone complet","Saisissez le numéro national ou international avec +.","Rechercher","Recherche…","Recherche individuelle protégée","Numéro de téléphone invalide.","Aucune correspondance unique.","Limite de recherches atteinte. Réessayez plus tard.","Impossible de terminer la recherche."],
  IT: ["Cerca cliente esistente","Numero di telefono completo","Inserisci il numero nazionale o internazionale con +.","Cerca cliente","Ricerca…","Ricerca individuale protetta","Numero di telefono non valido.","Nessuna corrispondenza univoca.","Limite di ricerche raggiunto. Riprova più tardi.","Impossibile completare la ricerca."],
} as const;

function Boton({
  texto,
  cargando
}: {
  texto: string;
  cargando: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        border: 0,
        borderRadius: 10,
        padding: "11px 16px",
        fontSize: 14,
        fontWeight: 650,
        color: "#fff",
        background: "#2563EB",
        opacity: pending ? 0.6 : 1,
        cursor: pending ? "wait" : "pointer",
        minHeight: 44
      }}
    >
      <Search size={18}/>
      {pending ? cargando : texto}
    </button>
  );
}

export default function BuscarClienteProtegido({
  ambito,
  prefijo,
  consulta,
  action
}: {
  ambito: AmbitoOperativo;
  prefijo: string;
  consulta?: string;
  action: (formulario: FormData) => Promise<void>;
}) {
  const idioma = useIdiomaPanel();
  const t = textos[idioma] ?? textos.ES;
  const id = useId();

  const cuenta = useContextoCuentaPanel();

  const negocio =
    cuenta?.estado === "unico" &&
    cuenta.negocios.length === 1
      ? cuenta.negocio
      : null;

  if (
    !cuenta ||
    !negocio ||
    cuenta.usuario.id !== ambito.usuarioId ||
    negocio.id !== ambito.negocioId ||
    negocio.enforcement !== true ||
    negocio.modo === "propietario" ||
    negocio.permisos?.clientes !== true ||
    (
      negocio.permisos?.compras !== true &&
      negocio.permisos?.canjes !== true
    )
  ) return null;

  const aviso =
    consulta === "telefono" ? t[6] :
    consulta === "no-disponible" ? t[7] :
    consulta === "limite" ? t[8] :
    consulta === "error" ? t[9] : null;

  return (
    <section
      aria-labelledby={id + "-titulo"}
      style={{
        boxSizing: "border-box",
        maxWidth: 768,
        width: "100%",
        margin: "0 auto 16px",
        padding: 16,
        border: "1px solid var(--fp-border,#475569)",
        borderRadius: 16,
        background: "var(--fp-surface,#1F2937)",
        color: "var(--fp-text,#F9FAFB)"
      }}
    >
      <h2
        id={id + "-titulo"}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 18,
          margin: "0 0 14px",
          fontWeight: 650
        }}
      >
        <Search size={20} color="#14B8A6"/>
        {t[0]}
      </h2>

      <form
        action={action}
        style={{display:"grid",gap:10}}
      >
        <label
          htmlFor={id}
          style={{fontSize:14,fontWeight:600}}
        >
          {t[1]}
        </label>

        <div style={{
          display:"flex",
          minWidth:0,
          gap:8
        }}>
          {prefijo && (
            <span style={{
              display:"flex",
              flexShrink:0,
              alignItems:"center",
              border:"1px solid var(--fp-border,#475569)",
              borderRadius:10,
              padding:"0 12px",
              fontWeight:600,
              fontSize:14
            }}>
              {prefijo}
            </span>
          )}

          <input
            id={id}
            name="telefono"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            required
            maxLength={40}
            aria-describedby={id+"-ayuda"}
            style={{
              flex:1,
              minWidth:0,
              width:"100%",
              border:"1px solid var(--fp-border,#475569)",
              borderRadius:10,
              background:"transparent",
              color:"inherit",
              font:"inherit",
              padding:"12px",
              outlineColor:"#14B8A6"
            }}
          />
        </div>

        <p
          id={id+"-ayuda"}
          style={{
            fontSize:12,
            opacity:.85,
            margin:0
          }}
        >
          {t[2]}
        </p>

        <Boton texto={t[3]} cargando={t[4]}/>
      </form>

      {aviso && (
        <p
          role="alert"
          style={{
            margin:"12px 0 0",
            border:"1px solid #D97706",
            borderRadius:8,
            padding:10,
            fontSize:14
          }}
        >
          {aviso}
        </p>
      )}

      <p style={{
        margin:"12px 0 0",
        display:"flex",
        alignItems:"center",
        gap:8,
        fontSize:12,
        opacity:.85
      }}>
        <ShieldCheck size={16} color="#14B8A6"/>
        {t[5]}
      </p>
    </section>
  );
}
