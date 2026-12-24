"use client";

import {useState} from "react";
import {MessageCircle} from "lucide-react";
import type {IdiomaCliente} from "./InterfazCliente";

const textos={

 ES:{
  title:"WhatsApp del negocio",
  reason:"¿En qué podemos ayudarte?",
  message:"Tu mensaje",
  open:"Abrir WhatsApp",
  change:"Cambiar mensaje",
  options:[
   "Consulta general",
   "Productos y servicios",
   "Disponibilidad y horarios",
   "Realizar un pedido",
   "Puntos y recompensas"
  ],
  intro:"Hola, soy",
  business:"Les escribo a",
  origin:"Desde FidelizaPRO.",
  drafts:[
   "Me gustaría recibir más información.",
   "Quisiera conocer sus productos y servicios.",
   "¿Podrían confirmarme su disponibilidad y horarios?",
   "Me gustaría realizar un pedido. ¿Me pueden ayudar?",
   "Quisiera consultar mis puntos y recompensas."
  ]
 },

 EN:{
  title:"Business WhatsApp",
  reason:"How can we help?",
  message:"Your message",
  open:"Open WhatsApp",
  change:"Change message",
  options:[
   "General inquiry",
   "Products and services",
   "Availability and hours",
   "Place an order",
   "Points and rewards"
  ],
  intro:"Hello, I'm",
  business:"I'm contacting",
  origin:"From FidelizaPRO.",
  drafts:[
   "I'd like more information.",
   "I'd like to learn about your products and services.",
   "Could you confirm your availability and opening hours?",
   "I'd like to place an order. Can you help?",
   "I'd like to ask about my points and rewards."
  ]
 },

 PT:{
  title:"WhatsApp da empresa",
  reason:"Como podemos ajudar?",
  message:"Sua mensagem",
  open:"Abrir WhatsApp",
  change:"Alterar mensagem",
  options:[
   "Consulta geral",
   "Produtos e serviços",
   "Disponibilidade e horários",
   "Fazer um pedido",
   "Pontos e recompensas"
  ],
  intro:"Olá, sou",
  business:"Estou entrando em contato com",
  origin:"Via FidelizaPRO.",
  drafts:[
   "Gostaria de receber mais informações.",
   "Gostaria de conhecer seus produtos e serviços.",
   "Podem confirmar a disponibilidade e os horários?",
   "Gostaria de fazer um pedido. Podem ajudar?",
   "Gostaria de consultar meus pontos e recompensas."
  ]
 },

 FR:{
  title:"WhatsApp du commerce",
  reason:"Comment pouvons-nous vous aider ?",
  message:"Votre message",
  open:"Ouvrir WhatsApp",
  change:"Modifier le message",
  options:[
   "Demande générale",
   "Produits et services",
   "Disponibilité et horaires",
   "Passer une commande",
   "Points et récompenses"
  ],
  intro:"Bonjour, je suis",
  business:"Je contacte",
  origin:"Via FidelizaPRO.",
  drafts:[
   "Je souhaite obtenir plus d’informations.",
   "Je souhaite découvrir vos produits et services.",
   "Pouvez-vous confirmer vos disponibilités et horaires ?",
   "Je souhaite passer une commande. Pouvez-vous m’aider ?",
   "Je souhaite consulter mes points et récompenses."
  ]
 },

 IT:{
  title:"WhatsApp dell’attività",
  reason:"Come possiamo aiutarti?",
  message:"Il tuo messaggio",
  open:"Apri WhatsApp",
  change:"Cambia messaggio",
  options:[
   "Richiesta generale",
   "Prodotti e servizi",
   "Disponibilità e orari",
   "Fare un ordine",
   "Punti e premi"
  ],
  intro:"Ciao, sono",
  business:"Sto contattando",
  origin:"Da FidelizaPRO.",
  drafts:[
   "Vorrei ricevere maggiori informazioni.",
   "Vorrei conoscere i vostri prodotti e servizi.",
   "Potreste confermare disponibilità e orari?",
   "Vorrei fare un ordine. Potete aiutarmi?",
   "Vorrei informazioni sui miei punti e premi."
  ]
 }

};

export default function WhatsAppPersonal({
 nombre,
 negocio,
 phone,
 idioma
}:{
 nombre:string;
 negocio:string;
 phone:string;
 idioma:IdiomaCliente;
}){

 const t=textos[idioma]??textos.ES;

 const [opcion,setOpcion]=useState(0);
 const [edicion,setEdicion]=useState<string|null>(null);

 const sugerido=[
  t.intro+" "+nombre+".",
  t.business+" "+negocio+".",
  t.drafts[opcion],
  t.origin
 ].join("\n");

 const mensaje=edicion??sugerido;

 const valido=/^[1-9][0-9]{6,14}$/.test(phone);

 if(!valido)return null;

 return <section className="fpc-box">

  <h2>
   <MessageCircle size={21}/>
   {t.title}
  </h2>

  <label>

   {t.reason}

   <select
    className="fpc-input"
    value={opcion}
    onChange={e=>{
     setOpcion(Number(e.target.value));
     setEdicion(null);
    }}
   >

    {t.options.map((label,i)=>

     <option key={i} value={i}>
      {label}
     </option>

    )}

   </select>

  </label>

  <label>

   {t.message}

   <textarea
    className="fpc-input"
    rows={5}
    maxLength={1200}
    value={mensaje}
    onChange={e=>setEdicion(e.target.value)}
   />

  </label>

  {mensaje.trim()?

   <a
    className="fpc-button fpc-primary"
    href={"https://wa.me/"+phone+"?text="+encodeURIComponent(mensaje)}
    target="_blank"
    rel="noopener noreferrer"
   >

    <MessageCircle size={18}/>
    {t.open}

   </a>

   :<button
     type="button"
     className="fpc-button"
     disabled
    >
     {t.open}
    </button>
  }

 </section>;
}
