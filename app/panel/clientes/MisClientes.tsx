"use client";
// FidelizaPRO | NEG-38.4.3.3.4.3.3.2 | app/panel/clientes/MisClientes.tsx

import { useEffect, useId, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { Users, Search, Eye, Gift, UserPlus, ShoppingBag, CalendarDays, LockKeyhole, ChevronDown, CheckCircle2, Copy, ExternalLink, ClipboardList } from "lucide-react";
import { useIdiomaPanel,useContextoCuentaPanel } from "../EstructuraPanel";
import {consultarFechaFicha,guardarFechaFicha,consultarEstadoAccesoFicha,generarAccesoFicha,cancelarAccesoFicha} from "./AccionesFichaCliente";
import type { AmbitoOperativo,PermisoOperativo } from "@/lib/contexto-operativo";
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

// NEG-25.2.4.2.5.5.2: acceso a la bandeja protegida de autorregistro.
const textosRegistroManual = {
 ES:"Registrar compra o visita",
 EN:"Record purchase or visit",
 PT:"Registrar compra ou visita",
 FR:"Enregistrer un achat ou une visite",
 IT:"Registra acquisto o visita",
} as const;

const textosGestionFicha = {
 ES:{canjes:"Canjear recompensa",historial:"Consultar historial",reversion:"Historial y reversiones",varios:"Gestionar fidelización"},
 EN:{canjes:"Redeem reward",historial:"View history",reversion:"History and reversals",varios:"Manage loyalty"},
 PT:{canjes:"Resgatar recompensa",historial:"Consultar histórico",reversion:"Histórico e estornos",varios:"Gerenciar fidelização"},
 FR:{canjes:"Échanger une récompense",historial:"Consulter l’historique",reversion:"Historique et annulations",varios:"Gérer la fidélisation"},
 IT:{canjes:"Riscatta premio",historial:"Consulta cronologia",reversion:"Cronologia e storni",varios:"Gestisci fidelizzazione"},
} as const;

const textosSolicitudes = {
 ES: "Solicitudes de registro",
 EN: "Registration requests",
 PT: "Solicitações de cadastro",
 FR: "Demandes d’inscription",
 IT: "Richieste di iscrizione",
} as const;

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

const locales = {
 ES:"es-CO",
 EN:"en-US",
 PT:"pt-BR",
 FR:"fr-FR",
 IT:"it-IT"
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const normalizar = (s: string) =>
 s.normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase();

const textosFecha = {
 ES: {
  titulo:"Fecha de tu cumpleaños (opcional)",
  invitacion:"¡Celebra con nosotros, premiamos tu día!",
  obsequio:"Comparte la fecha de tu cumpleaños y, si realizas una compra durante ese mes, no olvides consultar tu obsequio especial.",
  condiciones:"Obsequios sujetos a las políticas, condiciones y disponibilidad del negocio.",
  sinFecha:"No registrada",
  cargando:"Consultando fecha…",
  editar:"Editar fecha",
  guardar:"Guardar fecha",
  cancelar:"Cancelar",
  quitar:"Quitar fecha",
  ayuda:"Día, mes y año. Es un dato voluntario.",
  retirar:"Guarda el campo vacío para retirar la fecha de nacimiento.",
  invalida:"Ingresa una fecha válida desde 1900, que no sea futura.",
  error:"No se pudo consultar la fecha.",
  reintentar:"Consultar de nuevo",
  guardando:"Guardando…",
  exito:"Fecha actualizada correctamente.",
  retirada:"Fecha retirada correctamente.",
  errorGuardar:"No se pudo guardar. Vuelve a intentarlo.",
  incierto:"No se pudo confirmar el cambio. Consulta de nuevo antes de editar."
 },
 EN: {
  titulo:"Your birthday (optional)",
  invitacion:"Celebrate with us — we reward your special day!",
  obsequio:"Share your birthday and, if you make a purchase during that month, ask about your special gift.",
  condiciones:"Gifts are subject to the business’s policies, conditions and availability.",
  sinFecha:"Not provided",
  cargando:"Loading date…",
  editar:"Edit date",
  guardar:"Save date",
  cancelar:"Cancel",
  quitar:"Clear date",
  ayuda:"Day, month and year. Providing this information is voluntary.",
  retirar:"Save the empty field to remove the date of birth.",
  invalida:"Enter a valid date from 1900 that is not in the future.",
  error:"Could not load the date.",
  reintentar:"Check again",
  guardando:"Saving…",
  exito:"Date updated successfully.",
  retirada:"Date removed successfully.",
  errorGuardar:"Could not save. Please try again.",
  incierto:"The change could not be confirmed. Check again before editing."
 },
 PT: {
  titulo:"Data do seu aniversário (opcional)",
  invitacion:"Celebre conosco, premiamos o seu dia!",
  obsequio:"Compartilhe a data do seu aniversário e, se realizar uma compra durante esse mês, consulte seu presente especial.",
  condiciones:"Presentes sujeitos às políticas, condições e disponibilidade do negócio.",
  sinFecha:"Não informada",
  cargando:"Consultando data…",
  editar:"Editar data",
  guardar:"Salvar data",
  cancelar:"Cancelar",
  quitar:"Remover data",
  ayuda:"Dia, mês e ano. O fornecimento deste dado é voluntário.",
  retirar:"Salve o campo vazio para remover a data de nascimento.",
  invalida:"Informe uma data válida a partir de 1900, que não seja futura.",
  error:"Não foi possível consultar a data.",
  reintentar:"Consultar novamente",
  guardando:"Salvando…",
  exito:"Data atualizada com sucesso.",
  retirada:"Data removida com sucesso.",
  errorGuardar:"Não foi possível salvar. Tente novamente.",
  incierto:"Não foi possível confirmar a alteração. Consulte novamente antes de editar."
 },
 FR: {
  titulo:"Date de votre anniversaire (facultative)",
  invitacion:"Fêtez avec nous, nous récompensons votre journée !",
  obsequio:"Indiquez votre date d’anniversaire et, si vous effectuez un achat durant ce mois, renseignez-vous sur votre cadeau spécial.",
  condiciones:"Cadeaux soumis aux politiques, conditions et disponibilités de l’entreprise.",
  sinFecha:"Non renseignée",
  cargando:"Consultation de la date…",
  editar:"Modifier la date",
  guardar:"Enregistrer la date",
  cancelar:"Annuler",
  quitar:"Effacer la date",
  ayuda:"Jour, mois et année. Cette information est facultative.",
  retirar:"Enregistrez le champ vide pour retirer la date de naissance.",
  invalida:"Saisissez une date valide à partir de 1900, non future.",
  error:"Impossible de consulter la date.",
  reintentar:"Consulter à nouveau",
  guardando:"Enregistrement…",
  exito:"Date mise à jour.",
  retirada:"Date retirée.",
  errorGuardar:"Impossible d’enregistrer. Réessayez.",
  incierto:"Modification non confirmée. Consultez à nouveau avant de modifier."
 },
 IT: {
  titulo:"Data del tuo compleanno (facoltativa)",
  invitacion:"Festeggia con noi, premiamo il tuo giorno speciale!",
  obsequio:"Condividi la data del tuo compleanno e, se effettui un acquisto durante quel mese, chiedi del tuo regalo speciale.",
  condiciones:"Regali soggetti alle politiche, alle condizioni e alla disponibilità dell’attività.",
  sinFecha:"Non indicata",
  cargando:"Consultazione della data…",
  editar:"Modifica data",
  guardar:"Salva data",
  cancelar:"Annulla",
  quitar:"Rimuovi data",
  ayuda:"Giorno, mese e anno. Questa informazione è facoltativa.",
  retirar:"Salva il campo vuoto per rimuovere la data di nascita.",
  invalida:"Inserisci una data valida a partire dal 1900, non futura.",
  error:"Impossibile consultare la data.",
  reintentar:"Consulta di nuovo",
  guardando:"Salvataggio…",
  exito:"Data aggiornata correttamente.",
  retirada:"Data rimossa correttamente.",
  errorGuardar:"Impossibile salvare. Riprova.",
  incierto:"Modifica non confermata. Consulta nuovamente prima di modificare."
 },
};

const MIN_NACIMIENTO = "1900-01-01";

function fechaCivilValida(valor: unknown): valor is string {
 if (
  typeof valor !== "string" ||
  !/^\d{4}-\d{2}-\d{2}$/.test(valor)
 ) {
  return false;
 }

 const [a,m,d] = valor.split("-").map(Number);

 if (a < 1900) return false;

 const date = new Date(Date.UTC(a,m-1,d));

 return (
  date.getUTCFullYear() === a &&
  date.getUTCMonth() === m-1 &&
  date.getUTCDate() === d
 );
}

function leerFechaCliente(
 data: unknown,
 clienteId: string
) {
 if (
  typeof data !== "object" ||
  data === null ||
  Array.isArray(data)
 ) {
  return null;
 }

 const r = data as Record<string,unknown>;

 if (
  r.customer_id !== clienteId ||
  !fechaCivilValida(r.local_date)
 ) {
  return null;
 }

 if (
  r.birth_date !== null &&
  (
   !fechaCivilValida(r.birth_date) ||
   r.birth_date > r.local_date
  )
 ) {
  return null;
 }

 return {
  fecha: r.birth_date as string | null,
  hoy: r.local_date,
  success: r.success === true
 };
}

function formatoNacimiento(
 valor: string,
 locale: string
) {
 return new Intl.DateTimeFormat(locale,{
  day:"2-digit",
  month:"2-digit",
  year:"numeric",
  timeZone:"UTC"
 }).format(new Date(valor+"T00:00:00Z"));
}

function EditorFechaNacimiento({
 clienteId,ambitoEsperado
}:{
 clienteId:string;
 ambitoEsperado:AmbitoOperativo;
}) {
 const idioma = useIdiomaPanel();
 const t = textosFecha[idioma] ?? textosFecha.ES;
 const locale = locales[idioma] ?? locales.ES;

 const [estado,setEstado] =
  useState<"cargando"|"listo"|"error"|"incierto">("cargando");

 const [contexto,setContexto] =
  useState<{
   usuarioId:string;
   negocioId:string;
  }|null>(null);

 const [fecha,setFecha] = useState("");
 const [original,setOriginal] = useState("");
 const [hoy,setHoy] = useState("");
 const [editando,setEditando] = useState(false);
 const [guardando,setGuardando] = useState(false);
 const [revision,setRevision] = useState(0);

 const [aviso,setAviso] =
  useState<"exito"|"retirada"|"errorGuardar"|"invalida"|null>(null);

 const bloqueo = useRef(false);
 const inputId = useId();

 useEffect(()=>{
  let vigente = true;

  setEstado("cargando");
  setContexto(null);
  setFecha("");
  setOriginal("");
  setHoy("");
  setEditando(false);
  setAviso(null);

  async function cargar() {
   try {
    if (!UUID.test(clienteId)) {
     throw new Error("cliente");
    }

    const {data,error}=await consultarFechaFicha(ambitoEsperado,clienteId);

    const resultado =
     leerFechaCliente(data,clienteId);

    if (error || !resultado) {
     throw new Error("fecha");
    }

    if (vigente) {
     setContexto(ambitoEsperado);

     setFecha(resultado.fecha ?? "");
     setOriginal(resultado.fecha ?? "");
     setHoy(resultado.hoy);
     setEstado("listo");
    }
   } catch {
    if (vigente) setEstado("error");
   }
  }

  void cargar();

  return () => {
   vigente = false;
  };
 },[clienteId,revision,ambitoEsperado.usuarioId,ambitoEsperado.negocioId]);

 const valida =
  fecha === "" ||
  (
   fechaCivilValida(fecha) &&
   fecha >= MIN_NACIMIENTO &&
   !!hoy &&
   fecha <= hoy
  );

 const cambio = fecha !== original;

 async function guardar() {
  if (
   bloqueo.current ||
   estado !== "listo" ||
   !contexto ||
   !editando ||
   !valida ||
   !cambio
  ) {
   return;
  }

  bloqueo.current = true;
  setGuardando(true);
  setAviso(null);

  const solicitada = fecha || null;

  try {
   const {data,error}=await guardarFechaFicha(contexto,clienteId,solicitada);

   if (error) {
    if (error.code === "22023") {
     setAviso("invalida");
     return;
    }

    if (
     [
      "42501",
      "23514",
      "23503",
      "23505",
      "22P02",
      "P0001",
      "40001",
      "40P01"
     ].includes(error.code)
    ) {
     setAviso("errorGuardar");
     return;
    }

    setEstado("incierto");
    setEditando(false);
    return;
   }

   const resultado =
    leerFechaCliente(data,clienteId);

   if (
    !resultado ||
    !resultado.success ||
    resultado.fecha !== solicitada
   ) {
    setEstado("incierto");
    setEditando(false);
    return;
   }

   setFecha(resultado.fecha ?? "");
   setOriginal(resultado.fecha ?? "");
   setHoy(resultado.hoy);
   setEditando(false);
   setAviso(solicitada ? "exito" : "retirada");

  } catch {
   setEstado("incierto");
   setEditando(false);
  } finally {
   bloqueo.current = false;
   setGuardando(false);
  }
 }

 return (
  <div className="nacimiento">
   <h3>
    <CalendarDays size={17} aria-hidden="true"/>
    {t.titulo}
   </h3>

   {estado === "cargando" ? (
    <p className="ayuda" role="status">
     {t.cargando}
    </p>
   ) : estado === "error" || estado === "incierto" ? (
    <>
     <p className="error" role="alert">
      {estado === "error" ? t.error : t.incierto}
     </p>

     <button
      type="button"
      disabled={guardando}
      onClick={() => setRevision(n=>n+1)}
     >
      {t.reintentar}
     </button>
    </>
   ) : editando ? (
    <form
     onSubmit={e=>{
      e.preventDefault();
      void guardar();
     }}
    >
     <label htmlFor={inputId}>
      {t.titulo}
     </label>

     <input
      id={inputId}
      type="date"
      value={fecha}
      min={MIN_NACIMIENTO}
      max={hoy}
      disabled={guardando}
      aria-invalid={!valida}
      aria-describedby={inputId+"-ayuda"}
      onChange={e=>{
       setFecha(e.target.value);
       setAviso(null);
      }}
     />

     <p id={inputId+"-ayuda"} className="ayuda">
      {t.ayuda}
     </p>

     {!valida &&
      <p className="error" role="alert">
       {t.invalida}
      </p>
     }

     {original && !fecha &&
      <p className="ayuda">{t.retirar}</p>
     }

     <div className="botones">
      {fecha &&
       <button
        type="button"
        disabled={guardando}
        onClick={()=>{
         setFecha("");
         setAviso(null);
        }}
       >
        {t.quitar}
       </button>
      }

      <button
       type="button"
       disabled={guardando}
       onClick={()=>{
        setFecha(original);
        setEditando(false);
        setAviso(null);
       }}
      >
       {t.cancelar}
      </button>

      <button
       type="submit"
       className="guardar"
       disabled={guardando || !valida || !cambio}
      >
       {guardando ? t.guardando : t.guardar}
      </button>
     </div>
    </form>
   ) : (
    <div className="fila-fecha">
     <strong>
      {original
       ? formatoNacimiento(original,locale)
       : t.sinFecha}
     </strong>

     <button
      type="button"
      onClick={()=>{
       setFecha(original);
       setAviso(null);
       setEditando(true);
      }}
     >
      {t.editar}
     </button>
    </div>
   )}

   {estado === "listo" && (!original || editando) &&
    <div className="invitacion-cumpleanos">
     <Gift size={18} aria-hidden="true"/>

     <div>
      <strong>{t.invitacion}</strong>
      <p>{t.obsequio}</p>
      <small>{t.condiciones}</small>
     </div>
    </div>
   }

   {aviso &&
    <p
     role={
      aviso==="exito" || aviso==="retirada"
       ? "status"
       : "alert"
     }
     className={
      aviso==="exito" || aviso==="retirada"
       ? "exito"
       : "error"
     }
    >
     {t[aviso]}
    </p>
   }

   <style jsx>{`
    .invitacion-cumpleanos {
     display:flex;
     align-items:flex-start;
     gap:10px;
     margin-top:10px;
     padding:10px;
     border:1px solid #14B8A655;
     border-radius:8px;
     background:rgba(20,184,166,.06);
    }

    .invitacion-cumpleanos :global(svg) {
     color:#F5B942;
     flex-shrink:0;
     margin-top:2px;
    }

    .invitacion-cumpleanos strong {
     font-size:13px;
     color:var(--fp-text);
    }

    .invitacion-cumpleanos p {
     font-size:12px;
     line-height:1.5;
     color:var(--fp-muted);
     margin:4px 0;
    }

    .invitacion-cumpleanos small {
     display:block;
     font-size:11px;
     line-height:1.4;
     color:var(--fp-muted);
    }

    .nacimiento {
     margin:12px 0;
     padding:12px;
     border:1px solid var(--fp-border);
     border-radius:10px;
     background:var(--fp-field);
     min-width:0;
     color:var(--fp-text);
    }

    h3 {
     display:flex;
     align-items:center;
     gap:8px;
     font-size:14px;
     margin:0 0 10px;
    }

    h3 :global(svg) {
     flex-shrink:0;
     color:#F5B942;
    }

    form {
     display:grid;
     gap:8px;
    }

    label {
     font-size:13px;
    }

    input {
     width:100%;
     min-width:0;
     max-width:100%;
     min-height:44px;
     padding:8px 10px;
     border:1px solid var(--fp-border);
     border-radius:8px;
     background:var(--fp-surface);
     color:var(--fp-text);
     box-sizing:border-box;
     font:inherit;
    }

    .fila-fecha,.botones {
     display:flex;
     align-items:center;
     gap:8px;
     flex-wrap:wrap;
     justify-content:space-between;
    }

    .fila-fecha strong {
     font-size:14px;
    }

    button {
     min-height:40px;
     padding:8px 12px;
     border:1px solid var(--fp-border);
     border-radius:8px;
     background:var(--fp-surface);
     color:var(--fp-text);
     font:inherit;
     font-size:13px;
     cursor:pointer;
    }

    button:hover:not(:disabled) {
     border-color:#14B8A6;
    }

    button:disabled {
     cursor:not-allowed;
     opacity:.55;
    }

    .guardar {
     background:#14B8A6;
     color:#111827;
     border-color:#14B8A6;
     font-weight:600;
    }

    .guardar:hover:not(:disabled) {
     background:#0F9D90;
     color:#111827;
    }

    .ayuda {
     font-size:12px;
     color:var(--fp-muted);
     margin:4px 0;
    }

    .error {
     color:light-dark(#B91C1C,#FCA5A5);
     font-size:13px;
     margin:8px 0 0;
    }

    .exito {
     color:light-dark(#047857,#5EEAD4);
     font-size:13px;
     margin:8px 0 0;
    }
   `}</style>
  </div>
 );
}

// NEG-25.2.4.2.3.5 — Activación del portal personal desde la ficha existente.
// El código de invitación solo vive en memoria; no es el QR personal del cliente.
const textosAcceso = {
 ES: ["Activar acceso personal","Genera una invitación para que el cliente consulte su tarjeta, sin crear otra ficha.","Correo de acceso","Este correo solo se usa para activar la cuenta; no cambia el correo comercial.","Confirmo la identidad del titular y su autorización para activar su cuenta.","Generar invitación","Generando…","Invitación preparada","Válida durante 24 horas. Compártela únicamente con el titular de esta ficha.","Copiar código","Copiar mensaje y enlace","Abrir portal personal","Copiado","No se pudo copiar. Selecciona el texto y cópialo manualmente.","No se pudo generar la invitación. Comprueba los permisos y los datos.","La ficha ya tiene una cuenta vinculada.","Ocultar código","Hola. Activa tu cuenta personal de FidelizaPRO desde este enlace:","Inicia sesión con el correo acordado y pega este código:","Es de un solo uso y vence en 24 horas.","Generar otra invitación invalida la anterior.","Invitación vencida. Genera una nueva.","Correo registrado","No se modifica el QR ni el historial de fidelización."],
 EN: ["Activate personal access","Create an invitation so the customer can view their card without creating a duplicate record.","Access email","This email is only for account activation; it does not change the business contact email.","I confirm the account holder’s identity and authorization to activate their account.","Create invitation","Creating…","Invitation ready","Valid for 24 hours. Share it only with the holder of this record.","Copy code","Copy message and link","Open personal portal","Copied","Could not copy. Select the text and copy it manually.","Could not create the invitation. Check permissions and details.","The record already has a linked account.","Hide code","Hello. Activate your FidelizaPRO account from this link:","Sign in using the agreed email and paste this code:","Single use, expires in 24 hours.","Creating another invitation invalidates the previous one.","Invitation expired. Create a new one.","Registered email","The QR and loyalty history are unchanged."],
 PT: ["Ativar acesso pessoal","Crie um convite para que o cliente consulte seu cartão sem duplicar o cadastro.","E-mail de acesso","O e-mail serve apenas para ativar a conta; não altera o contato comercial.","Confirmo a identidade do titular e sua autorização para ativar a conta.","Gerar convite","Gerando…","Convite preparado","Válido por 24 horas. Compartilhe apenas com o titular.","Copiar código","Copiar mensagem e link","Abrir portal pessoal","Copiado","Não foi possível copiar. Selecione e copie o texto.","Não foi possível gerar o convite. Confira as permissões e os dados.","O cadastro já possui uma conta vinculada.","Ocultar código","Olá. Ative sua conta FidelizaPRO neste link:","Entre com o e-mail combinado e cole este código:","Uso único, válido por 24 horas.","Gerar outro convite invalida o anterior.","Convite vencido. Gere um novo.","E-mail cadastrado","O QR e o histórico de fidelidade não mudam."],
 FR: ["Activer l’accès personnel","Créez une invitation pour consulter la carte sans dupliquer la fiche.","E-mail d’accès","Cet e-mail sert uniquement à activer le compte et ne modifie pas le contact commercial.","Je confirme l’identité du titulaire et son autorisation d’activer le compte.","Créer l’invitation","Création…","Invitation prête","Valable 24 heures. Partagez-la uniquement avec le titulaire.","Copier le code","Copier le message et le lien","Ouvrir le portail personnel","Copié","Impossible de copier. Sélectionnez et copiez le texte.","Impossible de créer l’invitation. Vérifiez les droits et les données.","La fiche possède déjà un compte associé.","Masquer le code","Bonjour. Activez votre compte FidelizaPRO via ce lien :","Connectez-vous avec l’e-mail convenu et collez ce code :","Usage unique, valable 24 heures.","Une nouvelle invitation invalide la précédente.","Invitation expirée. Créez-en une nouvelle.","E-mail enregistré","Le QR et l’historique de fidélité restent inchangés."],
 IT: ["Attiva accesso personale","Crea un invito per consultare la carta senza duplicare la scheda.","E-mail di accesso","L’e-mail serve solo per attivare l’account; non cambia il contatto commerciale.","Confermo l’identità del titolare e la sua autorizzazione ad attivare l’account.","Crea invito","Creazione…","Invito pronto","Valido 24 ore. Condividilo solo con il titolare.","Copia codice","Copia messaggio e link","Apri portale personale","Copiato","Impossibile copiare. Seleziona e copia il testo.","Impossibile creare l’invito. Controlla permessi e dati.","La scheda ha già un account associato.","Nascondi codice","Ciao. Attiva il tuo account FidelizaPRO da questo link:","Accedi con l’e-mail concordata e incolla questo codice:","Monouso, scade tra 24 ore.","Un nuovo invito annulla quello precedente.","Invito scaduto. Creane uno nuovo.","E-mail registrata","QR e storico fedeltà non cambiano."]
} as const;

// NEG-25.2.4.2.3.11.5 — Acceso personal simplificado desde la misma ficha.
const textosDispositivo = {
 ES:{device:"Celular y PIN (sin correo)",email:"Acceso por correo",pending:"Invitación de dispositivo pendiente",cancel:"Cancelar invitación",cancelled:"Invitación cancelada.",loading:"Consultando estado del acceso…",retry:"Consultar de nuevo",notRegistered:"Sin acceso activado",registered:"Dispositivo registrado",active:"Sesión activa",inactive:"Sin sesión vigente",locked:"PIN bloqueado. Usa la recuperación asistida.",initial:"Primera activación",transfer:"Cambiar de celular",reset:"Recuperar PIN olvidado",transferHelp:"El cliente debe usar su PIN actual. Al activar el nuevo dispositivo, el anterior queda revocado.",resetHelp:"Confirma la identidad por un canal conocido antes de generar el enlace de recuperación. El cliente creará un nuevo PIN; al activarlo, se revocará la sesión anterior.",deviceHelp:"Comparte el enlace privado con el titular. No necesita correo; creará su PIN de cuatro dígitos.",phoneMissing:"Registra un teléfono de contacto válido para usar esta modalidad.",emailLinked:"Cuenta por correo vinculada. Se conserva su acceso actual.",copyLink:"Copiar enlace privado",copyMessage:"Copiar mensaje para WhatsApp",hide:"Ocultar invitación",share:"Hola. Tu acceso personal a FidelizaPRO está listo. Abre este enlace privado desde tu celular:",oneUse:"No compartas este enlace. Es de un solo uso y vence en 24 horas.",confirm:"Confirmo que verifiqué la identidad y autorización del titular y le entregaré el enlace solo a él.",emailBlocked:"Cancela primero la invitación pendiente de dispositivo para utilizar el correo.",newMode:"El nuevo enlace reemplaza cualquier invitación anterior.",errorState:"No se pudo consultar el estado del acceso. Intenta de nuevo."},
 EN:{device:"Phone and PIN (no email)",email:"Email access",pending:"Device invitation pending",cancel:"Cancel invitation",cancelled:"Invitation cancelled.",loading:"Checking access status…",retry:"Check again",notRegistered:"Access not activated",registered:"Registered device",active:"Active session",inactive:"No valid session",locked:"PIN locked. Use assisted recovery.",initial:"First activation",transfer:"Change phone",reset:"Recover forgotten PIN",transferHelp:"The customer must use their current PIN. Activating the new device revokes the previous one.",resetHelp:"Verify identity through a known channel before creating the recovery link. The customer creates a new PIN; the previous session is revoked upon activation.",deviceHelp:"Share the private link with its owner. No email needed; they create a four-digit PIN.",phoneMissing:"Register a valid contact phone to use this option.",emailLinked:"Email account linked. Current access is preserved.",copyLink:"Copy private link",copyMessage:"Copy WhatsApp message",hide:"Hide invitation",share:"Hello. Your personal FidelizaPRO access is ready. Open this private link on your phone:",oneUse:"Do not share this link. It is single-use and expires in 24 hours.",confirm:"I confirm that I verified the holder’s identity and authorization and will share the link only with them.",emailBlocked:"Cancel the pending device invitation before using email.",newMode:"The new link replaces any previous invitation.",errorState:"Could not check access status. Try again."},
 PT:{device:"Celular e PIN (sem e-mail)",email:"Acesso por e-mail",pending:"Convite de dispositivo pendente",cancel:"Cancelar convite",cancelled:"Convite cancelado.",loading:"Consultando acesso…",retry:"Consultar novamente",notRegistered:"Acesso não ativado",registered:"Dispositivo cadastrado",active:"Sessão ativa",inactive:"Sem sessão vigente",locked:"PIN bloqueado. Use a recuperação assistida.",initial:"Primeira ativação",transfer:"Trocar de celular",reset:"Recuperar PIN esquecido",transferHelp:"O cliente usa o PIN atual. Ao ativar o novo dispositivo, o anterior é revogado.",resetHelp:"Verifique a identidade por um canal conhecido antes de criar o link de recuperação. O cliente cria um novo PIN e a sessão anterior é revogada na ativação.",deviceHelp:"Compartilhe o link privado com o titular. Sem e-mail; ele cria um PIN de quatro dígitos.",phoneMissing:"Cadastre um telefone de contato válido para usar esta modalidade.",emailLinked:"Conta por e-mail vinculada. O acesso atual é preservado.",copyLink:"Copiar link privado",copyMessage:"Copiar mensagem para WhatsApp",hide:"Ocultar convite",share:"Olá. Seu acesso pessoal ao FidelizaPRO está pronto. Abra este link privado no seu celular:",oneUse:"Não compartilhe este link. É de uso único e vence em 24 horas.",confirm:"Confirmo que verifiquei a identidade e autorização do titular e entregarei o link somente a ele.",emailBlocked:"Cancele o convite de dispositivo pendente antes de usar e-mail.",newMode:"O novo link substitui qualquer convite anterior.",errorState:"Não foi possível consultar o acesso. Tente novamente."},
 FR:{device:"Téléphone et PIN (sans e-mail)",email:"Accès par e-mail",pending:"Invitation d’appareil en attente",cancel:"Annuler l’invitation",cancelled:"Invitation annulée.",loading:"Vérification de l’accès…",retry:"Vérifier à nouveau",notRegistered:"Accès non activé",registered:"Appareil enregistré",active:"Session active",inactive:"Aucune session valide",locked:"PIN bloqué. Utilisez la récupération assistée.",initial:"Première activation",transfer:"Changer de téléphone",reset:"Récupérer un PIN oublié",transferHelp:"Le client utilise son PIN actuel. L’activation du nouvel appareil révoque l’ancien.",resetHelp:"Vérifiez l’identité par un canal connu avant de créer le lien de récupération. Le client crée un nouveau PIN; l’ancienne session est révoquée à l’activation.",deviceHelp:"Partagez le lien privé avec le titulaire. Aucun e-mail requis; il crée un PIN à quatre chiffres.",phoneMissing:"Enregistrez un numéro de téléphone valide pour cette option.",emailLinked:"Compte e-mail associé. L’accès actuel est conservé.",copyLink:"Copier le lien privé",copyMessage:"Copier le message WhatsApp",hide:"Masquer l’invitation",share:"Bonjour. Votre accès personnel FidelizaPRO est prêt. Ouvrez ce lien privé sur votre téléphone :",oneUse:"Ne partagez pas ce lien. Usage unique, valable 24 heures.",confirm:"Je confirme avoir vérifié l’identité et l’autorisation du titulaire et lui remettrai seul le lien.",emailBlocked:"Annulez l’invitation d’appareil en attente avant d’utiliser l’e-mail.",newMode:"Le nouveau lien remplace toute invitation précédente.",errorState:"Impossible de vérifier l’accès. Réessayez."},
 IT:{device:"Telefono e PIN (senza e-mail)",email:"Accesso via e-mail",pending:"Invito dispositivo in attesa",cancel:"Annulla invito",cancelled:"Invito annullato.",loading:"Verifica accesso…",retry:"Verifica di nuovo",notRegistered:"Accesso non attivato",registered:"Dispositivo registrato",active:"Sessione attiva",inactive:"Nessuna sessione valida",locked:"PIN bloccato. Usa il recupero assistito.",initial:"Prima attivazione",transfer:"Cambia telefono",reset:"Recupera PIN dimenticato",transferHelp:"Il cliente usa il PIN attuale. L’attivazione del nuovo dispositivo revoca quello precedente.",resetHelp:"Verifica l’identità tramite un canale noto prima di creare il link di recupero. Il cliente crea un nuovo PIN e la sessione precedente viene revocata all’attivazione.",deviceHelp:"Condividi il link privato con il titolare. Nessuna e-mail; crea un PIN di quattro cifre.",phoneMissing:"Registra un numero di telefono valido per questa modalità.",emailLinked:"Account e-mail associato. L’accesso attuale è conservato.",copyLink:"Copia link privato",copyMessage:"Copia messaggio WhatsApp",hide:"Nascondi invito",share:"Ciao. Il tuo accesso personale FidelizaPRO è pronto. Apri questo link privato dal tuo telefono:",oneUse:"Non condividere il link. Monouso, scade tra 24 ore.",confirm:"Confermo di avere verificato identità e autorizzazione del titolare e gli consegnerò il link in privato.",emailBlocked:"Annulla l’invito dispositivo in attesa prima di usare l’e-mail.",newMode:"Il nuovo link sostituisce ogni invito precedente.",errorState:"Impossibile verificare l’accesso. Riprova."},
} as const;

type EstadoDispositivo = {email_linked:boolean;device_registered:boolean;device_active:boolean;pin_locked:boolean;invite_pending:boolean};
type ModalidadInvitacion = "initial"|"transfer"|"reset";
type InvitacionPersonal = {token:string;businessId:string;vence:string;tipo:"device"|"email"};
type AmbitoAcceso = {userId:string;businessId:string};
function validarEstadoDispositivo(v:unknown):v is EstadoDispositivo{
 if(!v||typeof v!=="object"||Array.isArray(v))return false;
 const d=v as Record<string,unknown>;
 return ["email_linked","device_registered","device_active","pin_locked","invite_pending"].every(k=>typeof d[k]==="boolean");
}

function ActivarAccesoPersonal({cliente,ambitoEsperado}:{cliente:Cliente;ambitoEsperado:AmbitoOperativo}) {
 const idioma=useIdiomaPanel(), t=textosAcceso[idioma]??textosAcceso.ES, d=textosDispositivo[idioma]??textosDispositivo.ES;
 const [abierto,setAbierto]=useState(false);
 const [email,setEmail]=useState("");
 const [tipo,setTipo]=useState<"device"|"email">(cliente.phone?.trim()?"device":"email");
 const [modo,setModo]=useState<ModalidadInvitacion>("initial");
 const [confirmado,setConfirmado]=useState(false);
 const [ocupado,setOcupado]=useState(false);
 const [cargando,setCargando]=useState(false);
 const [estadoAcceso,setEstadoAcceso]=useState<EstadoDispositivo|null>(null);
 const [errorEstado,setErrorEstado]=useState(false);
 const [revision,setRevision]=useState(0);
 const [invitacion,setInvitacion]=useState<InvitacionPersonal|null>(null);
 const [aviso,setAviso]=useState<"copiado"|"errorCopiar"|"error"|"vinculado"|"vencido"|"cancelado"|null>(null);
 const bloqueo=useRef(false), vigente=useRef(false);
 const ambito=useRef<AmbitoAcceso|null>(null);
 const generacion=useRef(0);
 const inputId=useId();
 const correoRegistrado=cliente.email?.trim()??"";
 const correo=(correoRegistrado||email.trim()).toLowerCase();
 const correoValido=correo.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
 const telefono=!!cliente.phone?.trim();
 const modoValidado:ModalidadInvitacion=estadoAcceso?.device_registered?(modo==="reset"?"reset":"transfer"):"initial";
 const tipoValidado: "device"|"email"=estadoAcceso?.device_registered?"device":tipo;
 const permitido=!!estadoAcceso&&!estadoAcceso.email_linked&&confirmado&&!cargando&&!ocupado&&
  (tipoValidado==="device"?(telefono&&(!estadoAcceso.pin_locked||modoValidado==="reset")):
   (!estadoAcceso.device_registered&&!estadoAcceso.invite_pending&&correoValido));

 useEffect(()=>{vigente.current=true;return()=>{vigente.current=false;generacion.current++;ambito.current=null;};},[]);
 useEffect(()=>{
  if(!abierto)return;
  const actual=++generacion.current;
  let activo=true;
  const supabase=createClient();
  setCargando(true);setErrorEstado(false);setEstadoAcceso(null);ambito.current=null;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   if(event==="SIGNED_OUT"||(ambito.current&&session?.user?.id&&session.user.id!==ambito.current.userId)){
    generacion.current++;ambito.current=null;setInvitacion(null);setConfirmado(false);setEmail("");setAbierto(false);
   }
  });
  void(async()=>{
   try{
    if(!UUID.test(cliente.id))throw new Error("cliente");
    const {data:st,error:stError}=await consultarEstadoAccesoFicha(ambitoEsperado,cliente.id);
    if(stError||!validarEstadoDispositivo(st))throw new Error("estado");
    if(!activo||generacion.current!==actual)return;
    ambito.current={businessId:ambitoEsperado.negocioId,userId:ambitoEsperado.usuarioId};setEstadoAcceso(st);
    if(st.device_registered){setTipo("device");setModo(st.pin_locked?"reset":"transfer");}
   }catch{if(activo&&generacion.current===actual)setErrorEstado(true);}
   finally{if(activo&&generacion.current===actual)setCargando(false);}
  })();
  return()=>{activo=false;generacion.current++;ambito.current=null;subscription.unsubscribe();};
 },[abierto,cliente.id,revision,ambitoEsperado.usuarioId,ambitoEsperado.negocioId]);
 useEffect(()=>{
  if(!invitacion)return;
  const timer=window.setTimeout(()=>{setInvitacion(null);setAviso("vencido");setRevision(x=>x+1);},
   Math.max(0,Date.parse(invitacion.vence)-Date.now()));
  return()=>window.clearTimeout(timer);
 },[invitacion]);

 function cerrar(){
  if(bloqueo.current)return;
  generacion.current++;ambito.current=null;setInvitacion(null);setConfirmado(false);setEmail("");setAviso(null);setAbierto(false);
  setTipo(telefono?"device":"email");setModo("initial");
 }
 function cambiarTipo(v:"device"|"email"){setTipo(v);setConfirmado(false);setAviso(null);}
 function cambiarModo(v:ModalidadInvitacion){setModo(v);setConfirmado(false);setAviso(null);}
 async function generar(){
  const scope=ambito.current, actual=generacion.current;
  if(bloqueo.current||!permitido||!scope)return;
  bloqueo.current=true;setOcupado(true);setAviso(null);setInvitacion(null);
  try{
   const supabase=createClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||user?.id!==scope.userId||generacion.current!==actual)throw new Error("sesion");
   const {data,error}=await generarAccesoFicha(
    {usuarioId:scope.userId,negocioId:scope.businessId},cliente.id,
    {tipo:tipoValidado,modo:modoValidado,correo:correo||null,asistido:!correoRegistrado,confirmado:confirmado});
   if(!vigente.current||generacion.current!==actual)return;
   if(error){setAviso(error.code==="23505"?"vinculado":"error");return;}
   if(!data||data.business_id!==scope.businessId||typeof data.token!=="string"||!/^[0-9a-f]{64}$/.test(data.token)
    ||typeof data.expires_at!=="string"||!Number.isFinite(Date.parse(data.expires_at))||Date.parse(data.expires_at)<=Date.now()
    ||(tipoValidado==="device"&&data.mode!==modoValidado))throw new Error("respuesta");
   const {data:{user:usuarioActual},error:usuarioError}=await supabase.auth.getUser();
   if(!vigente.current||generacion.current!==actual||usuarioError||usuarioActual?.id!==scope.userId)return;
   setInvitacion({token:data.token,businessId:scope.businessId,vence:data.expires_at,tipo:tipoValidado});
   if(tipoValidado==="device")setEstadoAcceso(s=>s?{...s,invite_pending:true}:s);
   setConfirmado(false);
  }catch{if(vigente.current&&generacion.current===actual)setAviso("error");}
  finally{bloqueo.current=false;if(vigente.current)setOcupado(false);}
 }
 async function cancelar(){
  const scope=ambito.current, actual=generacion.current;
  if(!scope||!estadoAcceso?.invite_pending||bloqueo.current)return;
  bloqueo.current=true;setOcupado(true);
  try{
   const supabase=createClient();
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError||user?.id!==scope.userId||generacion.current!==actual)throw new Error("sesion");
   const {error}=await cancelarAccesoFicha({usuarioId:scope.userId,negocioId:scope.businessId},cliente.id);
   if(error)throw error;
   if(!vigente.current||generacion.current!==actual)return;
   setInvitacion(null);setConfirmado(false);setAviso("cancelado");setRevision(x=>x+1);
  }catch{if(vigente.current&&generacion.current===actual)setAviso("error");}
  finally{bloqueo.current=false;if(vigente.current)setOcupado(false);}
 }
 const portal=invitacion?`https://fidelizapro.vercel.app/negocio/${encodeURIComponent(invitacion.businessId)}/cliente`:"";
 const enlace=invitacion?.tipo==="device"?`${portal}#device=${invitacion.token}`:portal;
 const mensaje=invitacion?(invitacion.tipo==="device"?`${d.share}\n${enlace}\n\n${d.oneUse}`:
  `${t[17]}\n${portal}\n\n${t[18]}\n${invitacion.token}\n\n${t[19]}`):"";
 async function copiar(texto:string){
  if(!invitacion||Date.parse(invitacion.vence)<=Date.now())return;
  try{await navigator.clipboard.writeText(texto);setAviso("copiado");}
  catch{setAviso("errorCopiar");}
 }
 const mensajeAviso=aviso==="copiado"?t[12]:aviso==="errorCopiar"?t[13]:aviso==="vinculado"?t[15]:aviso==="vencido"?t[21]:aviso==="cancelado"?d.cancelled:t[14];

 return <section className="fp-acceso-personal">
  <button type="button" className="fp-acceso-titulo" aria-expanded={abierto} onClick={()=>abierto?cerrar():setAbierto(true)} disabled={ocupado}>
   <LockKeyhole size={18} aria-hidden="true"/>{t[0]}<ChevronDown size={16} aria-hidden="true" style={{transform:abierto?"rotate(180deg)":undefined}}/>
  </button>
  {abierto&&<div className="fp-acceso-cuerpo">
   <p>{t[1]}</p>
   {cargando?<p role="status">{d.loading}</p>:errorEstado?<><p role="alert">{d.errorState}</p><button type="button" onClick={()=>setRevision(x=>x+1)}>{d.retry}</button></>:estadoAcceso&&<>
    <p className="fp-acceso-estado" role="status">{estadoAcceso.email_linked?d.emailLinked:estadoAcceso.device_registered?`${d.registered} · ${estadoAcceso.device_active?d.active:d.inactive}`:d.notRegistered}</p>
    {!estadoAcceso.email_linked&&(!invitacion?<form onSubmit={e=>{e.preventDefault();void generar();}}>
     {!estadoAcceso.device_registered&&<div className="fp-acceso-botones">
      <button type="button" aria-pressed={tipoValidado==="device"} onClick={()=>cambiarTipo("device")} disabled={ocupado}>{d.device}</button>
      <button type="button" aria-pressed={tipoValidado==="email"} onClick={()=>cambiarTipo("email")} disabled={ocupado}>{d.email}</button>
     </div>}
     {tipoValidado==="device"?<>
      {estadoAcceso.device_registered?<div className="fp-acceso-botones">
       <button type="button" aria-pressed={modoValidado==="transfer"} onClick={()=>cambiarModo("transfer")} disabled={ocupado||estadoAcceso.pin_locked}>{d.transfer}</button>
       <button type="button" aria-pressed={modoValidado==="reset"} onClick={()=>cambiarModo("reset")} disabled={ocupado}>{d.reset}</button>
      </div>:<strong>{d.initial}</strong>}
      <small>{modoValidado==="reset"?d.resetHelp:modoValidado==="transfer"?d.transferHelp:d.deviceHelp}</small>
      {estadoAcceso.pin_locked&&<p role="alert">{d.locked}</p>}
      {!telefono&&<p role="alert">{d.phoneMissing}</p>}
     </>:<>
      <label htmlFor={inputId}>{correoRegistrado?t[22]:t[2]}</label>
      <input id={inputId} type="email" autoComplete="off" maxLength={254} required readOnly={!!correoRegistrado} value={correoRegistrado||email} disabled={ocupado} onChange={e=>{setEmail(e.target.value);setConfirmado(false);setAviso(null);}}/>
      {!correoRegistrado&&<small>{t[3]}</small>}
      {estadoAcceso.invite_pending&&<p role="alert">{d.emailBlocked}</p>}
     </>}
     {estadoAcceso.invite_pending&&<div className="fp-acceso-botones"><small>{d.pending}</small><button type="button" onClick={()=>void cancelar()} disabled={ocupado}>{d.cancel}</button></div>}
     <label className="fp-acceso-check"><input type="checkbox" checked={confirmado} disabled={ocupado} onChange={e=>setConfirmado(e.target.checked)}/><span>{d.confirm}</span></label>
     <small>{d.newMode}</small>
     <button type="submit" className="fp-acceso-principal" disabled={!permitido}>{ocupado?t[6]:t[5]}</button>
    </form>:<div className="fp-acceso-resultado">
     <strong><CheckCircle2 size={19} aria-hidden="true"/>{t[7]}</strong><small>{t[8]}</small>
     <textarea aria-label={d.copyMessage} value={mensaje} readOnly rows={7} onFocus={e=>e.target.select()}/>
     <div className="fp-acceso-botones">
      <button type="button" onClick={()=>void copiar(invitacion.tipo==="device"?enlace:invitacion.token)}><Copy size={16}/>{invitacion.tipo==="device"?d.copyLink:t[9]}</button>
      <button type="button" onClick={()=>void copiar(mensaje)}><Copy size={16}/>{d.copyMessage}</button>
      <a href={portal} target="_blank" rel="noopener noreferrer"><ExternalLink size={16}/>{t[11]}</a>
      {invitacion.tipo==="device"&&<button type="button" onClick={()=>void cancelar()} disabled={ocupado}>{d.cancel}</button>}
      <button type="button" onClick={()=>{setInvitacion(null);setAviso(null);setConfirmado(false);setRevision(x=>x+1);}} disabled={ocupado}>{d.hide}</button>
     </div>
    </div>)}
   </>}
   {aviso&&<p role={aviso==="copiado"||aviso==="cancelado"?"status":"alert"}>{mensajeAviso}</p>}
   <small>{t[23]}</small>
  </div>}
  <style jsx>{`
   .fp-acceso-personal{margin:12px 0;border:1px solid #14B8A655;border-radius:10px;background:var(--fp-field);color:var(--fp-text);min-width:0}
   .fp-acceso-titulo{display:flex;align-items:center;gap:9px;width:100%;padding:12px;text-align:left;border:0;border-radius:10px;font:inherit;font-weight:650;background:transparent;color:var(--fp-text);cursor:pointer}
   .fp-acceso-titulo :global(svg:first-child){color:#14B8A6}.fp-acceso-titulo :global(svg:last-child){margin-left:auto}
   .fp-acceso-cuerpo,.fp-acceso-cuerpo form,.fp-acceso-resultado{display:grid;gap:9px;min-width:0}
   .fp-acceso-cuerpo{padding:0 12px 12px;font-size:13px}.fp-acceso-cuerpo p{margin:0;line-height:1.5}.fp-acceso-cuerpo small{line-height:1.45;color:var(--fp-muted);overflow-wrap:anywhere}
   .fp-acceso-estado{padding:8px;border:1px solid #14B8A655;border-radius:8px;color:var(--fp-text);font-weight:600}
   .fp-acceso-cuerpo input:not([type=checkbox]),.fp-acceso-cuerpo textarea{width:100%;box-sizing:border-box;min-width:0;min-height:44px;padding:9px;border:1px solid var(--fp-border);border-radius:8px;background:var(--fp-surface);color:var(--fp-text);font:inherit;overflow-wrap:anywhere}
   .fp-acceso-cuerpo textarea{resize:vertical;white-space:pre-wrap}
   .fp-acceso-check{display:flex;align-items:flex-start;gap:8px;line-height:1.4}.fp-acceso-check input{width:19px;height:19px;flex-shrink:0;accent-color:#14B8A6}
   .fp-acceso-botones{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:7px}
   .fp-acceso-cuerpo button,.fp-acceso-cuerpo a{display:flex;align-items:center;justify-content:center;gap:7px;min-height:42px;padding:8px;border:1px solid var(--fp-border);border-radius:8px;background:var(--fp-surface);color:var(--fp-text);font:inherit;text-align:center;text-decoration:none;cursor:pointer;overflow-wrap:anywhere}
   .fp-acceso-cuerpo button[aria-pressed=true]{border-color:#14B8A6;background:#14B8A620;color:var(--fp-text);font-weight:700}
   .fp-acceso-cuerpo .fp-acceso-principal{background:#0F766E;color:#fff;border-color:#0F766E;font-weight:700}
   .fp-acceso-personal button:disabled{opacity:.5;cursor:not-allowed}
   .fp-acceso-resultado strong{display:flex;align-items:center;gap:7px;color:var(--fp-text)}.fp-acceso-resultado strong :global(svg){color:#14B8A6;flex-shrink:0}
   .fp-acceso-personal :is(button,a,input,textarea):focus-visible{outline:2px solid #14B8A6;outline-offset:2px}
  `}</style>
 </section>;
}

function ResponsableRegistro({clienteId,ambito,idioma,zonaHoraria}:{
 clienteId:string;ambito:AmbitoOperativo;idioma:keyof typeof textos;zonaHoraria?:string|null
}){
 const etiquetas={
 ES:["Registro de la ficha","Registrado por","Fecha de registro","Responsable no identificado","Consultando registro…","Registro no disponible"],
 EN:["Customer registration","Registered by","Registration date","Unknown responsible person","Loading registration…","Registration unavailable"],
 PT:["Cadastro do cliente","Cadastrado por","Data do cadastro","Responsável não identificado","Consultando cadastro…","Cadastro indisponível"],
 FR:["Inscription du client","Inscrit par","Date d'inscription","Responsable non identifié","Chargement…","Inscription indisponible"],
 IT:["Registrazione cliente","Registrato da","Data di registrazione","Responsabile non identificato","Caricamento…","Registrazione non disponibile"]
 }[idioma];
 const [estado,setEstado]=useState<"cargando"|"ok"|"error">("cargando");
 const [registro,setRegistro]=useState<{fecha:string|null;nombre:string|null;actor:string|null}|null>(null);
 useEffect(()=>{
  let activo=true;
  setEstado("cargando");setRegistro(null);
  void (async()=>{
   try{
    const {data,error}=await createClient().rpc("fp_customer_registration_detail",{
     p_business_id:ambito.negocioId,p_expected_user_id:ambito.usuarioId,p_customer_id:clienteId
    });
    if(!activo)return;
    if(error||!data||data.customer_id!==clienteId){setEstado("error");return;}
    setRegistro({
     fecha:typeof data.registered_at==="string"?data.registered_at:null,
     nombre:typeof data.name==="string"&&data.name.trim()?data.name.trim():null,
     actor:typeof data.actor_id==="string"&&UUID.test(data.actor_id)?data.actor_id:null
    });
    setEstado("ok");
   }catch{if(activo)setEstado("error");}
  })();
  return()=>{activo=false;};
 },[clienteId,ambito.negocioId,ambito.usuarioId]);
 let fechaVisible="—";
 if(registro?.fecha&&Number.isFinite(Date.parse(registro.fecha))){
  try{fechaVisible=new Intl.DateTimeFormat(locales[idioma]??locales.ES,{
   dateStyle:"medium",timeStyle:"short",timeZone:zonaHoraria||"UTC"
  }).format(new Date(registro.fecha))+(zonaHoraria?"":" UTC");}catch{fechaVisible=new Date(registro.fecha).toISOString();}
 }
 return <section className="mt-3 rounded-xl border border-teal-500/30 p-3 space-y-1">
  <p className="font-semibold flex items-center gap-2"><ClipboardList size={17} className="text-teal-500"/>{etiquetas[0]}</p>
  {estado!=="ok"?<p role="status" className="text-sm">{etiquetas[estado==="cargando"?4:5]}</p>:<>
   <p className="text-sm"><strong>{etiquetas[1]}:</strong> {registro?.nombre??registro?.actor??etiquetas[3]}</p>
   <p className="text-sm"><strong>{etiquetas[2]}:</strong> {fechaVisible}</p>
  </>}
 </section>;
}

export default function MisClientes({
 clientes,
 estado,
 resumen,
 zonaHoraria,
 ambito
}: {
 clientes: Cliente[];
 estado: "ok" | "error" | "acceso";
 resumen?: Record<string, ResumenActividadCliente> | null;
 zonaHoraria?: string | null;
 ambito?: AmbitoOperativo;
}) {
 const idioma = useIdiomaPanel();
 const t = textos[idioma] ?? textos.ES;
 const tp = textosPerfil[idioma] ?? textosPerfil.ES;
 const ta = textosActividad[idioma] ?? textosActividad.ES;
 const locale = locales[idioma] ?? locales.ES;

 // El contenido ya fue autorizado en el servidor. La siguiente comprobacion
 // evita mostrar datos o accesos de otro contexto si cambia la sesion o el rol.
 const cuenta=useContextoCuentaPanel();
 const negocio=cuenta?.estado==="unico"&&cuenta.negocios.length===1?cuenta.negocio:null;
 const coincide=!!negocio&&!!cuenta&&
  (ambito?cuenta.usuario.id===ambito.usuarioId&&negocio.id===ambito.negocioId:
   negocio.modo==="propietario"||negocio.modo==="legado");
 const permite=(p:PermisoOperativo)=>!!negocio&&coincide&&(
  negocio.enforcement===true?negocio.permisos?.[p]===true:
  negocio.enforcement===false&&(negocio.modo==="propietario"||negocio.modo==="legado")
 );
 const estadoVista=estado==="ok"&&!permite("clientes")?"acceso":estado;
 // Los submodulos que aun usan el antiguo contexto quedan restringidos hasta
 // su propia integracion. No mostrar acciones de escritura sin compatibilidad.
 const legado=!!negocio&&coincide&&(negocio.modo==="propietario"||negocio.modo==="legado");
 const compraFicha=permite("compras");
 const canjeFicha=permite("canjes");
 const historialFicha=permite("historial");
 const accesoFicha=permite("clientes")&&(compraFicha||canjeFicha||historialFicha);
 const variasFunciones=Number(compraFicha)+Number(canjeFicha)+Number(historialFicha)>1;
 const tg=textosGestionFicha[idioma]??textosGestionFicha.ES;
 const etiquetaFicha=legado?t[7]:variasFunciones?tg.varios:
  compraFicha?(textosRegistroManual[idioma]??textosRegistroManual.ES):
  canjeFicha?tg.canjes:permite("reversion")?tg.reversion:tg.historial;



 const numero = (n:number) =>
  new Intl.NumberFormat(locale).format(n);

 const fecha = (v:string) => {
  try {
   return new Intl.DateTimeFormat(locale,{
    dateStyle:"medium",
    timeStyle:"short",
    timeZone:zonaHoraria || "UTC"
   }).format(new Date(v)) + (!zonaHoraria ? " UTC" : "");
  } catch {
   return new Intl.DateTimeFormat(locale,{
    dateStyle:"medium",
    timeStyle:"short",
    timeZone:"UTC"
   }).format(new Date(v)) + " UTC";
  }
 };

 const [buscar,setBuscar] = useState("");
 const [detalle,setDetalle] = useState<string|null>(null);
 const [clienteDirecto,setClienteDirecto] = useState<string|null>(null);
 const [desdeEscaner,setDesdeEscaner] = useState(false);
 const [perfilNoDisponible,setPerfilNoDisponible] = useState(false);

 useEffect(()=>{
  if (estadoVista !== "ok") return;

  const parametros =
   new URLSearchParams(window.location.search);

  const clienteId = parametros.get("cliente");
  const origen = parametros.get("origen");

  setDesdeEscaner(origen === "qr");

  if (!clienteId) return;

  if (
   !UUID.test(clienteId) ||
   !clientes.some(c=>c.id===clienteId)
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
 },[clientes,estadoVista]);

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

 const lista = clientes.filter(c=>
  (!clienteDirecto || c.id===clienteDirecto) &&
  normalizar(
   [c.full_name,c.phone,c.email].join(" ")
  ).includes(normalizar(buscar.trim()))
 );

 return (
  <main className="clientes">
   <h1>{t[0]}</h1>
   <p className="muted">{t[2]}</p>

   <nav className="acciones">
    <span
     className="activo"
     aria-current="page"
    >
     {t[0]}
    </span>

    {permite("registro")&&<Link href="/panel/clientes/registrar">
     <UserPlus size={18}/>
     {t[1]}
    </Link>}

    {estadoVista === "ok" && permite("registro") &&
     <Link href="/panel/clientes/solicitudes" className="solicitudes-registro">
      <ClipboardList size={18} aria-hidden="true"/>
      {textosSolicitudes[idioma] ?? textosSolicitudes.ES}
     </Link>
    }

    {desdeEscaner && permite("compras") &&
     <Link href="/panel/clientes/escanear-qr">
      {tp[0]}
     </Link>
    }
   </nav>

   {estadoVista !== "ok" ? (
    <p role="alert">
     {t[estadoVista==="error" ? 12 : 13]}
    </p>
   ) : (
    <>
     <section className="tarjeta resumen">
      <div>
       <p className="muted">{t[3]}</p>
       <strong>{numero(clientes.length)}</strong>
      </div>
      <Users size={32}/>
     </section>

     {perfilNoDisponible &&
      <p role="alert">{tp[2]}</p>
     }

     {resumen === null &&
      <p role="alert" className="aviso">
       {ta.error}
      </p>
     }

     {clienteDirecto ? (
      <div className="acciones">
       <button
        type="button"
        onClick={mostrarTodos}
       >
        <Users size={18}/>
        {tp[1]}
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
      {lista.map(c=>{
       const actividad = resumen?.[c.id];

       return (
        <article
         className="tarjeta"
         key={c.id}
        >
         <div className="fila">
          <span className="avatar">
           {c.full_name
            .trim()
            .split(/\s+/)
            .slice(0,2)
            .map(n=>n[0])
            .join("")
            .toUpperCase()}
          </span>

          <div className="identidad">
           <strong>{c.full_name}</strong>
           <p className="muted">
            {c.phone || t[10]}
           </p>
          </div>

          <div className="saldo">
           <strong>
            {numero(c.points_balance ?? 0)}
           </strong>
           <p className="muted">{t[5]}</p>
           <small className="muted">
            {ta.puntos}
           </small>
          </div>
         </div>

         {actividad ? (
          <div className="actividad">
           <dl className="metricas">
            <div>
             <dt>
              <ShoppingBag size={15}/>
              {ta.compras}
             </dt>
             <dd>{numero(actividad.compras)}</dd>
            </div>

            <div>
             <dt>
              <CalendarDays size={15}/>
              {ta.visitas}
             </dt>
             <dd>{numero(actividad.visitas)}</dd>
            </div>

            {actividad.servicios > 0 &&
             <div>
              <dt>{ta.servicios}</dt>
              <dd>{numero(actividad.servicios)}</dd>
             </div>
            }

            {actividad.renovaciones > 0 &&
             <div>
              <dt>{ta.renovaciones}</dt>
              <dd>{numero(actividad.renovaciones)}</dd>
             </div>
            }
           </dl>

           <p className="fecha">
            <span className="muted">
             {ta.ultima}
            </span>

            <strong>
             {actividad.ultima_compra
              ? fecha(actividad.ultima_compra)
              : ta.sinCompras}
            </strong>
           </p>

           {actividad.programas.length > 0 &&
            <div className="programas">
             <h3>{ta.programas}</h3>

             {actividad.programas.map(p=>{
              const progreso = Math.min(
               100,
               Math.max(
                0,
                p.accumulated_quantity /
                p.target_quantity * 100
               )
              );

              return (
               <div
                className="programa"
                key={p.program_id}
               >
                <div className="programaFila">
                 <strong>{p.program_name}</strong>

                 <span className="valorProgreso">
                  {numero(p.accumulated_quantity)}/
                  {numero(p.target_quantity)}
                 </span>
                </div>

                <div
                 className="barra"
                 role="progressbar"
                 aria-label={
                  ta.progreso + ": " + p.program_name
                 }
                 aria-valuemin={0}
                 aria-valuemax={100}
                 aria-valuenow={Math.round(progreso)}
                >
                 <span
                  style={{width:progreso+"%"}}
                 />
                </div>

                <p className="muted">
                 {ta.recompensa}: {p.reward_name}
                </p>

                {p.completed_cycles > 0 &&
                 <p className="muted">
                  {ta.ciclos}: {numero(p.completed_cycles)}
                 </p>
                }
               </div>
              );
             })}
            </div>
           }
          </div>
         ) : resumen !== undefined && resumen !== null ? (
          <p className="aviso" role="status">
           {ta.error}
          </p>
         ) : null}

         <div className="acciones">
          <button
           type="button"
           aria-expanded={detalle===c.id}
           onClick={()=>
            setDetalle(
             detalle===c.id ? null : c.id
            )
           }
          >
           <Eye size={18}/>
           {t[detalle===c.id ? 14 : 6]}
          </button>

          {accesoFicha&&<Link href={`/panel/clientes/${encodeURIComponent(c.id)}/puntos`}>
           {legado||canjeFicha||variasFunciones?<Gift size={18}/>:compraFicha?<ShoppingBag size={18}/>:<ClipboardList size={18}/>}
           {etiquetaFicha}
          </Link>}
         </div>

         {detalle === c.id &&
          <div className="detalle">
           {ambito&&coincide&&negocio?.modo==="propietario"&&<ResponsableRegistro key={ambito.negocioId+":"+c.id} clienteId={c.id} ambito={ambito} idioma={idioma} zonaHoraria={zonaHoraria}/>}
           <p>
            <strong>{t[8]}:</strong>
            {" "}{c.phone || t[10]}
           </p>

           <p>
            <strong>{t[9]}:</strong>
            {" "}{c.email || t[10]}
           </p>

           {ambito&&permite("accesos_clientes")&&<ActivarAccesoPersonal key={"acceso-"+ambito.negocioId+"-"+c.id} cliente={c} ambitoEsperado={ambito}/>} 

           {ambito&&permite("cumpleanos")&&<EditorFechaNacimiento
            key={ambito.negocioId+"-"+c.id}
            clienteId={c.id}
            ambitoEsperado={ambito}
           />}

           {(legado||ambito)&&permite("clientes")&&<QRPersonalCliente
            key={negocio!.id+":"+c.id}
            clienteId={c.id}
            clienteNombre={c.full_name}
            idioma={idioma}
           />}
          </div>
         }
        </article>
       );
      })}
     </div>

     {lista.length === 0 &&
      <p className="muted">{t[11]}</p>
     }
    </>
   )}

   <style jsx>{`
    .clientes {
     max-width:1100px;
     margin:auto;
     padding:16px;
     color:var(--fp-text);
     box-sizing:border-box;
    }

    h1 {
     margin:0 0 8px;
     font-size:28px;
    }

    p {
     margin:4px 0;
     overflow-wrap:anywhere;
    }

    .muted {
     color:var(--fp-muted);
     font-size:14px;
    }

    .tarjeta {
     background:var(--fp-surface);
     border:1px solid var(--fp-border);
     border-radius:14px;
     padding:16px;
     min-width:0;
    }

    .resumen {
     display:flex;
     align-items:center;
     justify-content:space-between;
     margin:16px 0;
     color:#14B8A6;
    }

    .resumen strong {
     font-size:30px;
    }

    .acciones {
     display:flex;
     gap:8px;
     flex-wrap:wrap;
     margin:12px 0;
    }

    .acciones :global(a),
    .acciones button,
    .activo {
     display:inline-flex;
     align-items:center;
     justify-content:center;
     gap:8px;
     flex:1;
     min-height:44px;
     padding:8px;
     border:1px solid var(--fp-border);
     border-radius:8px;
     color:var(--fp-text);
     background:var(--fp-surface);
     text-decoration:none;
     font:inherit;
     font-size:14px;
     box-sizing:border-box;
     text-align:center;
    }

    .acciones button {
     cursor:pointer;
    }

    .acciones :global(a.solicitudes-registro) {
     border-color:#14B8A6;
    }

    .acciones :global(a.solicitudes-registro svg) {
     color:#14B8A6;
     flex-shrink:0;
    }

    .activo {
     background:#2563EB;
     color:white;
    }

    .busqueda {
     display:flex;
     align-items:center;
     gap:8px;
     padding:0 12px;
     border:1px solid var(--fp-border);
     border-radius:10px;
     background:var(--fp-field);
     margin-bottom:16px;
    }

    .busqueda input {
     width:100%;
     min-width:0;
     min-height:44px;
     background:transparent;
     color:var(--fp-text);
     border:0;
     font:inherit;
    }

    .busqueda input::placeholder {
     color:var(--fp-muted);
    }

    .lista {
     display:grid;
     gap:12px;
    }

    .fila {
     display:flex;
     align-items:center;
     gap:12px;
    }

    .avatar {
     display:grid;
     place-items:center;
     width:42px;
     height:42px;
     border-radius:50%;
     background:#2563EB;
     color:white;
     flex-shrink:0;
    }

    .identidad {
     flex:1;
     min-width:0;
     overflow-wrap:anywhere;
    }

    .saldo {
     text-align:right;
     color:#14B8A6;
     flex-shrink:0;
     max-width:40%;
    }

    .saldo p,.saldo small {
     font-size:12px;
    }

    .detalle {
     border-top:1px solid var(--fp-border);
     padding-top:10px;
     overflow-wrap:anywhere;
    }

    .actividad {
     margin-top:14px;
     display:grid;
     gap:10px;
    }

    .metricas {
     display:grid;
     grid-template-columns:repeat(2,minmax(0,1fr));
     gap:8px;
     margin:0;
    }

    .metricas div {
     border:1px solid var(--fp-border);
     border-radius:10px;
     padding:10px;
     min-width:0;
     background:var(--fp-field);
    }

    .metricas dt {
     display:flex;
     align-items:center;
     gap:6px;
     font-size:12px;
     color:var(--fp-muted);
     overflow-wrap:anywhere;
    }

    .metricas dt :global(svg) {
     color:#2563EB;
     flex-shrink:0;
    }

    .metricas dd {
     font-size:22px;
     font-weight:700;
     color:#14B8A6;
     margin:5px 0 0;
    }

    .fecha {
     display:flex;
     gap:6px;
     flex-wrap:wrap;
     align-items:baseline;
     justify-content:space-between;
     font-size:12px;
    }

    .fecha strong {
     font-size:12px;
    }

    .programas {
     display:grid;
     gap:8px;
    }

    .programas h3 {
     font-size:13px;
     margin:0;
    }

    .programa {
     border:1px solid #14B8A655;
     border-radius:10px;
     background:rgba(20,184,166,.06);
     padding:10px;
     min-width:0;
    }

    .programaFila {
     display:flex;
     justify-content:space-between;
     align-items:center;
     gap:8px;
     font-size:13px;
    }

    .programaFila strong {
     min-width:0;
     overflow-wrap:anywhere;
    }

    .valorProgreso {
     color:#14B8A6;
     font-weight:700;
     white-space:nowrap;
    }

    .barra {
     height:6px;
     border-radius:6px;
     background:var(--fp-border);
     overflow:hidden;
     margin:8px 0;
    }

    .barra span {
     display:block;
     height:100%;
     background:#14B8A6;
     border-radius:6px;
    }

    .programa p {
     font-size:12px;
    }

    .aviso {
     border:1px solid #F5B94288;
     border-radius:10px;
     padding:10px;
     font-size:13px;
    }

    @media(min-width:900px) {
     .lista {
      grid-template-columns:repeat(2,minmax(0,1fr));
     }
    }
   `}</style>
  </main>
 );
}
