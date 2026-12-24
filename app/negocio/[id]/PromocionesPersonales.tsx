"use client";

import {useEffect,useState} from "react";
import {Tag,RefreshCw,MessageCircle,CalendarDays,ChevronLeft,ChevronRight,ImageOff} from "lucide-react";
import type {IdiomaCliente} from "./InterfazCliente";

type Props={
 business:string;
 customer:string;
 source:"device"|"email"|null;
 idioma:IdiomaCliente;
 nombre:string;
 negocio:string;
 phone?:string|null;
};

const labels={
 ES:["Promociones y ofertas","Actualizar","Cargando ofertas…","No pudimos consultar las promociones.","Por ahora no hay promociones vigentes.","Precio normal","Precio en oferta","Válida hasta","Condiciones","Consultar por WhatsApp","Anterior","Siguiente","Página","Hola, soy","Me interesa la promoción","de","¿Está disponible?","de descuento"],
 EN:["Promotions and offers","Refresh","Loading offers…","Couldn't load the promotions.","No active offers right now.","Regular price","Offer price","Valid until","Terms","Ask on WhatsApp","Previous","Next","Page","Hello, I'm","I'm interested in the offer","from","Is it available?","off"],
 PT:["Promoções e ofertas","Atualizar","Carregando ofertas…","Não foi possível consultar as promoções.","Nenhuma oferta vigente por enquanto.","Preço normal","Preço promocional","Válida até","Condições","Consultar pelo WhatsApp","Anterior","Próxima","Página","Olá, sou","Tenho interesse na promoção","de","Está disponível?","de desconto"],
 FR:["Promotions et offres","Actualiser","Chargement des offres…","Impossible de consulter les promotions.","Aucune offre en cours.","Prix normal","Prix promotionnel","Valable jusqu’au","Conditions","Contacter sur WhatsApp","Précédent","Suivant","Page","Bonjour, je suis","Je suis intéressé par l’offre","de","Est-elle disponible ?","de réduction"],
 IT:["Promozioni e offerte","Aggiorna","Caricamento offerte…","Impossibile caricare le promozioni.","Nessuna offerta attiva al momento.","Prezzo normale","Prezzo in offerta","Valida fino al","Condizioni","Chiedi su WhatsApp","Precedente","Successivo","Pagina","Ciao, sono","Mi interessa l’offerta","di","È disponibile?","di sconto"]
} as const;

const locales={ES:"es-CO",EN:"en-US",PT:"pt-BR",FR:"fr-FR",IT:"it-IT"};
type Offer={
 id:string;title:string;conditions:string;currency_code:string;
 normal_price:string;offer_price:string;start_date:string;end_date:string;
 starts_at:string;ends_at:string;time_zone:string;image_id:string|null;
};
type Data={business_id:string;customer_id:string;server_time:string;page:number;total_pages:number;items:Offer[]};
type Obj=Record<string,unknown>;
const obj=(x:unknown):Obj=>x&&typeof x==="object"&&!Array.isArray(x)?x as Obj:{};
const text=(x:unknown):x is string=>typeof x==="string";
const uuid=(x:unknown):x is string=>text(x)&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x);
const count=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
const date=(x:unknown):x is string=>text(x)&&Number.isFinite(Date.parse(x));
const day=(x:unknown):x is string=>text(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&date(x);
const price=(x:unknown):x is string=>text(x)&&/^\d{1,14}(?:\.\d{1,4})?$/.test(x);
function units(v:string){
 const [whole,fraction=""]=v.split(".");
 return BigInt(whole+fraction.padEnd(4,"0"));
}

function parse(value:unknown,business:string,customer:string,pagina:number):Data{
 const d=obj(value);

 if(d.business_id!==business||d.customer_id!==customer||
 !uuid(business)||!uuid(customer)||!date(d.server_time)||
 d.page_size!==10||!count(d.total_records)||!count(d.total_pages)||
 d.total_pages!==Math.max(1,Math.ceil(d.total_records/10))||
 !count(d.page)||d.page!==Math.min(pagina,d.total_pages)||
 !Array.isArray(d.items)||d.items.length!==Math.min(10,Math.max(0,d.total_records-(d.page-1)*10)))throw new Error("Scope");

 const ids=new Set<string>();
 const now=Date.parse(d.server_time);
 const items=d.items.map(raw=>{
  const o=obj(raw);
  if(!uuid(o.id)||ids.has(o.id)||!text(o.title)||!o.title.trim()||o.title.length>160||
   !text(o.conditions)||o.conditions.length>600||
   !text(o.currency_code)||!/^[A-Z]{3}$/.test(o.currency_code)||
   !price(o.normal_price)||!price(o.offer_price)||
   units(o.offer_price)<=BigInt(0)||units(o.offer_price)>=units(o.normal_price)||
   !day(o.start_date)||!day(o.end_date)||o.start_date>o.end_date||
   !date(o.starts_at)||!date(o.ends_at)||Date.parse(o.starts_at)>now||Date.parse(o.ends_at)<=now||
   !text(o.time_zone)||!o.time_zone||o.time_zone.length>100||
   (o.image_id!==null&&!uuid(o.image_id)))throw new Error("Offer");
  ids.add(o.id);
  return {id:o.id,title:o.title,conditions:o.conditions,currency_code:o.currency_code,
   normal_price:o.normal_price,offer_price:o.offer_price,start_date:o.start_date,end_date:o.end_date,
   starts_at:o.starts_at,ends_at:o.ends_at,time_zone:o.time_zone,image_id:o.image_id} as Offer;
 });
 return {business_id:business,customer_id:customer,server_time:d.server_time,page:d.page,total_pages:d.total_pages,items};
}

function money(v:string,currency:string,idioma:IdiomaCliente){
 const n=Number(v);
 // Para cantidades grandes se conserva el valor decimal exacto.
 try{return Number.isFinite(n)&&Math.abs(n)<1e11?
  new Intl.NumberFormat(locales[idioma],{style:"currency",currency,maximumFractionDigits:4}).format(n):v+" "+currency;}
 catch{return v+" "+currency;}
}
function endDate(v:string,idioma:IdiomaCliente){
 // end_date es una fecha comercial, no un instante UTC.
 try{return new Intl.DateTimeFormat(locales[idioma],{dateStyle:"long",timeZone:"UTC"}).format(new Date(v+"T12:00:00Z"));}
 catch{return v;}
}

function Foto({url,title}:{url:string|null;title:string}){
 const [failed,setFailed]=useState(false);
 return url&&!failed?
  <img className="fpp-image" src={url} alt={title} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:
  <div className="fpp-placeholder" aria-hidden="true"><ImageOff size={35}/></div>;
}

export default function PromocionesPersonales({business,customer,source,idioma,nombre,negocio,phone}:Props){
 const t=labels[idioma];
 const [pagina,setPagina]=useState(1);
 const [revision,setRevision]=useState(0);
 const [clock,setClock]=useState(0);
 const key=[business,customer,source,pagina,revision].join(":");
 const [state,setState]=useState<{key:string;data?:Data;error?:boolean;received?:number}|null>(null);
 const current=state?.key===key?state:null;
 const d=current?.data;

 const base="/api/cliente/dispositivo/"+encodeURIComponent(business)+"/promociones";
 const now=()=>d&&current?.received!==undefined?Date.parse(d.server_time)+Math.max(0,performance.now()-current.received):0;
 const visible=d?.items.filter(o=>Date.parse(o.starts_at)<=now()&&now()<Date.parse(o.ends_at))??[];
 const number=(n:number)=>new Intl.NumberFormat(locales[idioma]).format(n);
 const whatsapp=typeof phone==="string"&&/^[1-9][0-9]{6,14}$/.test(phone)?phone:null;

 useEffect(()=>{
  let alive=true;
  const controller=new AbortController();
  void(async()=>{
   try{
    if(!source)throw new Error("Session");
    const res=await fetch(base+"?"+new URLSearchParams({modo:source,pagina:String(pagina)}).toString(),{
     cache:"no-store",credentials:"same-origin",signal:controller.signal
    });
    const raw=await res.json();
    if(!res.ok||raw?.ok!==true)throw new Error("Promotions");
    const data=parse(raw.promociones,business,customer,pagina);
    if(alive)setState({key,data,received:performance.now()});
   }catch{if(alive)setState({key,error:true});}
  })();
  return()=>{alive=false;controller.abort();};
 },[base,business,customer,source,pagina,revision,key]);

 useEffect(()=>{
  const refresh=()=>{if(document.visibilityState==="visible")setRevision(n=>n+1);};
  const timer=window.setInterval(refresh,60000);
  const ticker=window.setInterval(()=>setClock(n=>n+1),1000);
  window.addEventListener("focus",refresh);
  document.addEventListener("visibilitychange",refresh);
  return()=>{
   window.clearInterval(timer);window.clearInterval(ticker);
   window.removeEventListener("focus",refresh);
   document.removeEventListener("visibilitychange",refresh);
  };
 },[]);

 // El reloj vuelve a renderizar para ocultar ofertas expiradas.
 void clock;

 return <section className="fpp">
  <style>{CSS}</style>
  <div className="fpp-head">
   <h2><Tag size={22}/>{t[0]}</h2>
   <button type="button" className="fpp-button" aria-label={t[1]} onClick={()=>setRevision(n=>n+1)}><RefreshCw size={18}/></button>
  </div>

  {!current?<p role="status">{t[2]}</p>:current.error?<p role="alert">{t[3]}</p>:d&&<>
   {visible.length===0?<div className="fpp-empty"><Tag size={32}/><p>{t[4]}</p></div>:<div className="fpp-grid">
    {visible.map(o=>{
     const normal=units(o.normal_price),offer=units(o.offer_price);
     const discount=Number((normal-offer)*BigInt(100)/normal);
     const offerFormatted=money(o.offer_price,o.currency_code,idioma);
     const image=o.image_id&&source?base+"?"+new URLSearchParams({modo:source,imagen:o.image_id}).toString():null;
     // El saludo y la conversación se generan con los datos reales.
     // Se conservan las cinco variantes estables por promoción.
     const destacado=(valor:string)=>{
      const limpio=valor.replace(/[\r\n]+/g," ").trim();
      // No se alteran los nombres si ya incluyen un asterisco literal.
      return limpio&&!limpio.includes("*")?"*"+limpio+"*":limpio;
     };
     const marcaTexto=destacado(negocio),clienteTexto=destacado(nombre),ofertaTexto=destacado(o.title);
     const importe=offerFormatted.includes(o.currency_code)
       ?offerFormatted:offerFormatted+" "+o.currency_code;
     const pedidos={
      ES:{
       boton:"Pedir por WhatsApp",saludo:"¡Hola, "+marcaTexto+"!",
       inicio:[
        "Soy "+clienteTexto+" y me gustaría aprovechar una de sus promociones.",
        "Soy "+clienteTexto+" y quisiera aprovechar la oferta que publicaron.",
        "Les saluda "+clienteTexto+". Vi su catálogo y quisiera hacer un pedido.",
        "Soy "+clienteTexto+" y estoy interesado en una de sus ofertas.",
        "Soy "+clienteTexto+". Estuve revisando sus promociones y quisiera solicitar una."
       ],
       producto:"Me interesa la oferta de "+ofertaTexto+".",
       precio:"Precio promocional",
       cierre:[
        "¿Podrían ayudarme a realizar mi pedido? ¡Muchas gracias! 😊",
        "¿Me confirman si está disponible y cómo puedo pedirlo? ¡Gracias! 😊",
        "¿Me pueden orientar para solicitar esta oferta? ¡Muchas gracias! 😊",
        "¿Podrían indicarme cómo puedo hacer el pedido? ¡Gracias por su ayuda! 😊",
        "¿Me ayudan a confirmar la disponibilidad y el pedido? ¡Muchas gracias! 😊"
       ],
       origen:"Pedido desde el catálogo de promociones de FidelizaPRO."
      },
      EN:{
       boton:"Order on WhatsApp",saludo:"Hello, "+marcaTexto+"!",
       inicio:[
        "I'm "+clienteTexto+" and I'd like to take advantage of one of your promotions.",
        "I'm "+clienteTexto+" and I'd love to take advantage of the offer you posted.",
        "This is "+clienteTexto+". I saw your catalog and would like to place an order.",
        "I'm "+clienteTexto+" and I'm interested in one of your offers.",
        "I'm "+clienteTexto+". I've been browsing your promotions and would like to request one."
       ],
       producto:"I'm interested in the offer on "+ofertaTexto+".",precio:"Offer price",
       cierre:[
        "Could you help me place my order? Thank you so much! 😊",
        "Could you confirm availability and how to order? Thank you! 😊",
        "Could you guide me through claiming this offer? Thank you! 😊",
        "Could you tell me how to order? Thanks for your help! 😊",
        "Could you help me confirm availability and place my order? Thanks! 😊"
       ],
       origen:"Order from the FidelizaPRO promotions catalog."
      },
      PT:{
       boton:"Pedir pelo WhatsApp",saludo:"Olá, "+marcaTexto+"!",
       inicio:[
        "Sou "+clienteTexto+" e gostaria de aproveitar uma de suas promoções.",
        "Sou "+clienteTexto+" e gostaria de aproveitar a oferta que publicaram.",
        "Aqui é "+clienteTexto+". Vi o catálogo e gostaria de fazer um pedido.",
        "Sou "+clienteTexto+" e tenho interesse em uma de suas ofertas.",
        "Sou "+clienteTexto+". Estive vendo suas promoções e gostaria de solicitar uma."
       ],
       producto:"Tenho interesse na oferta de "+ofertaTexto+".",precio:"Preço promocional",
       cierre:[
        "Podem me ajudar a fazer meu pedido? Muito obrigado! 😊",
        "Podem confirmar a disponibilidade e como pedir? Agradeço! 😊",
        "Podem me orientar para aproveitar esta oferta? Muito obrigado! 😊",
        "Podem me dizer como fazer o pedido? Obrigado pela ajuda! 😊",
        "Podem me ajudar a confirmar a disponibilidade e o pedido? Agradeço! 😊"
       ],
       origen:"Pedido pelo catálogo de promoções do FidelizaPRO."
      },
      FR:{
       boton:"Commander sur WhatsApp",saludo:"Bonjour, "+marcaTexto+" !",
       inicio:[
        "Je suis "+clienteTexto+" et j’aimerais profiter de l’une de vos promotions.",
        "Je suis "+clienteTexto+" et j’aimerais profiter de votre offre publiée.",
        "Ici "+clienteTexto+". J’ai vu votre catalogue et j’aimerais commander.",
        "Je suis "+clienteTexto+" et l’une de vos offres m’intéresse.",
        "Je suis "+clienteTexto+". J’ai consulté vos promotions et j’aimerais en profiter."
       ],
       producto:"Votre offre sur "+ofertaTexto+" m’intéresse.",precio:"Prix promotionnel",
       cierre:[
        "Pourriez-vous m’aider à passer ma commande ? Merci beaucoup ! 😊",
        "Pourriez-vous confirmer la disponibilité et comment commander ? Merci ! 😊",
        "Pourriez-vous m’indiquer comment profiter de cette offre ? Merci beaucoup ! 😊",
        "Pourriez-vous m’indiquer comment commander ? Merci pour votre aide ! 😊",
        "Pourriez-vous m’aider à confirmer la disponibilité et commander ? Merci ! 😊"
       ],
       origen:"Commande depuis le catalogue de promotions FidelizaPRO."
      },
      IT:{
       boton:"Ordina su WhatsApp",saludo:"Ciao, "+marcaTexto+"!",
       inicio:[
        "Sono "+clienteTexto+" e mi piacerebbe approfittare di una delle vostre promozioni.",
        "Sono "+clienteTexto+" e vorrei approfittare dell’offerta che avete pubblicato.",
        "Sono "+clienteTexto+". Ho visto il catalogo e vorrei fare un ordine.",
        "Sono "+clienteTexto+" e mi interessa una delle vostre offerte.",
        "Sono "+clienteTexto+". Ho visto le vostre promozioni e vorrei richiederne una."
       ],
       producto:"Mi interessa l’offerta su "+ofertaTexto+".",precio:"Prezzo promozionale",
       cierre:[
        "Potreste aiutarmi a effettuare l’ordine? Grazie mille! 😊",
        "Potreste confermare la disponibilità e come ordinare? Grazie! 😊",
        "Potreste spiegarmi come approfittare dell’offerta? Grazie mille! 😊",
        "Potreste indicarmi come fare l’ordine? Grazie per l’aiuto! 😊",
        "Potreste aiutarmi a confermare la disponibilità e l’ordine? Grazie! 😊"
       ],
       origen:"Ordine dal catalogo delle promozioni FidelizaPRO."
      }
     }[idioma];
     const variante=parseInt(o.id.slice(-2),16)%5;
     const message=[
      "👋 "+pedidos.saludo,
      "",
      pedidos.inicio[variante],
      "",
      "🛍️ "+pedidos.producto,
      "",
      "💰 *"+pedidos.precio+": "+importe+"*",
      "",
      pedidos.cierre[variante],
      "",
      "📲 _"+pedidos.origen+"_"
     ].join("\n");
     return <article className="fpp-card" key={o.id}>
      <div className="fpp-picture">
       <Foto key={image??o.id} url={image} title={o.title}/>
       {discount>0&&<span className="fpp-discount">-{discount}%</span>}
      </div>
      <div className="fpp-body">
       <h3>{o.title}</h3>
       <div className="fpp-prices">
        <div><small>{t[5]}</small><s>{money(o.normal_price,o.currency_code,idioma)}</s></div>
        <div><small>{t[6]}</small><strong>{offerFormatted}</strong></div>
       </div>
       <p className="fpp-date"><CalendarDays size={17}/>{t[7]}: {endDate(o.end_date,idioma)}</p>
       {o.conditions&&<details><summary>{t[8]}</summary><p>{o.conditions}</p></details>}
       {whatsapp&&<a className="fpp-contact" href={"https://wa.me/"+whatsapp+"?text="+encodeURIComponent(message)}
        target="_blank" rel="noopener noreferrer"
        onClick={e=>{if(now()>=Date.parse(o.ends_at)){e.preventDefault();setRevision(n=>n+1);}}}>
        <MessageCircle size={20}/>{pedidos.boton}
       </a>}
      </div>
     </article>;
    })}
   </div>}
   {d.total_pages>1&&<nav className="fpp-head" aria-label={t[12]}>
    <button type="button" className="fpp-button" aria-label={t[10]} disabled={d.page<=1} onClick={()=>setPagina(d.page-1)}><ChevronLeft size={20}/></button>
    <small>{t[12]} {number(d.page)} / {number(d.total_pages)}</small>
    <button type="button" className="fpp-button" aria-label={t[11]} disabled={d.page>=d.total_pages} onClick={()=>setPagina(d.page+1)}><ChevronRight size={20}/></button>
   </nav>}
  </>}
 </section>;
}

const CSS=`
.fpp{color:var(--fc-texto);display:grid;gap:12px;min-width:0;overflow-wrap:anywhere}
.fpp p,.fpp h2,.fpp h3{margin:0}
.fpp-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.fpp-head h2{display:flex;align-items:center;gap:8px;font-size:1.08rem}
.fpp-head h2 svg{color:var(--fc-acento);flex-shrink:0}
.fpp-grid{display:grid;grid-template-columns:1fr;gap:14px}
.fpp-card{border:1px solid var(--fc-line);border-radius:16px;background:var(--fc-card);overflow:hidden;min-width:0}
.fpp-picture{position:relative;aspect-ratio:4/3;background:var(--fc-fondo)}
.fpp-image{display:block;width:100%;height:100%;object-fit:contain}
.fpp-placeholder{display:grid;place-items:center;height:100%;opacity:.65}
.fpp-discount{position:absolute;top:10px;right:10px;background:var(--fc-acento);color:var(--fc-acento-text);border-radius:9px;padding:6px 10px;font-weight:800}
.fpp-body{padding:14px;display:grid;gap:12px}.fpp-body h3{font-size:1.1rem}
.fpp-prices{display:grid;gap:7px}.fpp-prices>div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px;align-items:center}
.fpp-prices small,.fpp-date{opacity:.82;font-size:.85rem}.fpp-prices s{opacity:.75}
.fpp-prices strong{font-size:1.4rem;color:var(--fc-texto);font-variant-numeric:tabular-nums}
.fpp-date{display:flex;gap:6px;align-items:center}
.fpp details summary{cursor:pointer;font-weight:600}.fpp details p{margin-top:9px;white-space:pre-wrap}
.fpp-button,.fpp-contact{border:1px solid var(--fc-line);background:var(--fc-card);color:inherit;border-radius:10px;min-height:44px;padding:8px 12px;display:flex;align-items:center;justify-content:center;gap:8px;font:inherit;cursor:pointer;text-decoration:none}
.fpp-contact{background:#25D366;color:#06351C;border-color:#21C063;font-weight:700}.fpp-contact:hover{background:#1FBE5B}.fpp-contact:focus-visible{outline:2px solid #25D366;outline-offset:3px}
.fpp-button:disabled{opacity:.45;cursor:default}
.fpp-button:focus-visible,.fpp summary:focus-visible{outline:2px solid var(--fc-acento);outline-offset:3px}
.fpp-empty{border:1px solid var(--fc-line);border-radius:15px;padding:24px;background:var(--fc-card);display:grid;justify-items:center;text-align:center;gap:10px}
.fpp [role=alert]{border:1px solid #b45309;padding:12px;border-radius:10px}
@media(min-width:600px){.fpp-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
