"use client";
// FidelizaPRO | Orden 8.4.2.1 | app/panel/mi-negocio/proveedores/page.tsx
import {useEffect,useMemo,useRef,useState,type FormEvent} from "react";
import {Truck,PlusCircle,Search,MapPin,Phone,Eye,MessageCircle,Pencil,Trash2,ShieldCheck,Save,X,ChevronLeft,ChevronRight} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
import {normalizarTelefono,obtenerPaisesTelefono} from "@/lib/telefonia";
import {useContextoCuentaPanel,useIdiomaPanel} from "../../EstructuraPanel";
import type {NegocioCuentaPanel} from "../../AccionesCuentaPanel";
import type {IdiomaPanel} from "../../IdiomasPanel";

const LANG=["ES","EN","PT","FR","IT"] as const;
const LOCALE={ES:"es",EN:"en",PT:"pt",FR:"fr",IT:"it"} as const;
const T={
 title:["Lista de proveedores","Suppliers","Fornecedores","Fournisseurs","Fornitori"],
 intro:["Organiza tus proveedores y agiliza tus pedidos.","Organize your suppliers and simplify orders.","Organize seus fornecedores e agilize pedidos.","Organisez vos fournisseurs et facilitez les commandes.","Organizza i fornitori e velocizza gli ordini."],
 add:["Registrar proveedor","Add supplier","Cadastrar fornecedor","Ajouter un fournisseur","Registra fornitore"],
 edit:["Editar proveedor","Edit supplier","Editar fornecedor","Modifier le fournisseur","Modifica fornitore"],
 contact:["Nombre del proveedor","Contact name","Nome do contato","Nom du contact","Nome del referente"],
 company:["Nombre del negocio distribuidor","Supplier company","Empresa fornecedora","Entreprise distributrice","Azienda fornitrice"],
 country:["País e indicativo","Country and calling code","País e código","Pays et indicatif","Paese e prefisso"],
 select:["Selecciona el país","Select country","Selecione o país","Choisissez le pays","Seleziona il paese"],
 city:["Ciudad","City","Cidade","Ville","Città"],
 phone:["Teléfono","Phone","Telefone","Téléphone","Telefono"],
 hint:["Escribe solo el número, sin el indicativo.","Enter only the local number, without the country code.","Digite apenas o número, sem o código.","Saisissez seulement le numéro, sans indicatif.","Inserisci solo il numero, senza prefisso."],
 products:["Productos que distribuye","Products supplied","Produtos fornecidos","Produits distribués","Prodotti distribuiti"],
 optional:["Opcional","Optional","Opcional","Facultatif","Facoltativo"],
 search:["Buscar proveedor, empresa, ciudad o producto…","Search supplier, company, city or product…","Buscar fornecedor, empresa, cidade ou produto…","Rechercher fournisseur, entreprise, ville ou produit…","Cerca fornitore, azienda, città o prodotto…"],
 view:["Ver proveedor","View supplier","Ver fornecedor","Voir le fournisseur","Vedi fornitore"],
 message:["Contactar por WhatsApp","Contact via WhatsApp","Contatar por WhatsApp","Contacter par WhatsApp","Contatta via WhatsApp"],
 choose:["Selecciona un mensaje","Choose a message","Escolha uma mensagem","Choisissez un message","Scegli un messaggio"],
 send:["Abrir WhatsApp","Open WhatsApp","Abrir WhatsApp","Ouvrir WhatsApp","Apri WhatsApp"],
 preview:["Vista previa","Preview","Prévia","Aperçu","Anteprima"],
 review:["Revisa el mensaje y envíalo desde WhatsApp.","Review and send the message in WhatsApp.","Revise e envie pelo WhatsApp.","Vérifiez et envoyez le message dans WhatsApp.","Controlla e invia il messaggio in WhatsApp."],
 order:["Realizar pedido","Place an order","Fazer pedido","Passer commande","Fare un ordine"],
 catalog:["Solicitar catálogo","Request catalog","Solicitar catálogo","Demander le catalogue","Richiedi catalogo"],
 offers:["Promociones y novedades","Offers and new products","Promoções e novidades","Offres et nouveautés","Offerte e novità"],
 quote:["Solicitar cotización","Request a quote","Solicitar cotação","Demander un devis","Richiedi preventivo"],
 terms:["Condiciones de compra","Purchase terms","Condições de compra","Conditions d'achat","Condizioni di acquisto"],
 save:["Guardar proveedor","Save supplier","Salvar fornecedor","Enregistrer le fournisseur","Salva fornitore"],
 saved:["Proveedor guardado correctamente.","Supplier saved.","Fornecedor salvo.","Fournisseur enregistré.","Fornitore salvato."],
 saving:["Guardando…","Saving…","Salvando…","Enregistrement…","Salvataggio…"],
 cancel:["Cancelar","Cancel","Cancelar","Annuler","Annulla"],
 close:["Cerrar","Close","Fechar","Fermer","Chiudi"],
 remove:["Eliminar proveedor","Delete supplier","Excluir fornecedor","Supprimer le fournisseur","Elimina fornitore"],
 confirm:["¿Deseas eliminar este proveedor? Esta acción no se puede deshacer.","Delete this supplier? This cannot be undone.","Excluir este fornecedor? Esta ação não pode ser desfeita.","Supprimer ce fournisseur ? Cette action est irréversible.","Eliminare il fornitore? L'azione non è reversibile."],
 deleted:["Proveedor eliminado.","Supplier deleted.","Fornecedor excluído.","Fournisseur supprimé.","Fornitore eliminato."],
 duplicate:["Ya tienes un proveedor con este teléfono.","You already have a supplier with this phone number.","Já existe um fornecedor com este telefone.","Ce téléphone appartient déjà à un fournisseur.","Esiste già un fornitore con questo numero."],
 invalid:["Revisa los campos y el teléfono internacional.","Check the fields and international phone number.","Verifique os campos e o telefone internacional.","Vérifiez les champs et le numéro international.","Controlla i campi e il telefono internazionale."],
 invalidPhone:["Corrige el teléfono para habilitar WhatsApp.","Correct the phone number to enable WhatsApp.","Corrija o telefone para ativar o WhatsApp.","Corrigez le numéro pour activer WhatsApp.","Correggi il telefono per attivare WhatsApp."],
 denied:["El directorio es exclusivo del propietario de un negocio activo.","The directory is for the owner of an active business only.","Diretório exclusivo do proprietário de um negócio ativo.","Annuaire réservé au propriétaire d'un commerce actif.","Rubrica riservata al titolare di un'attività attiva."],
 business:["Selecciona tu negocio","Select your business","Selecione seu negócio","Choisissez votre commerce","Seleziona la tua attività"],
 error:["No fue posible completar la operación. Inténtalo nuevamente.","Unable to complete the operation. Try again.","Não foi possível concluir. Tente novamente.","Impossible de terminer l'opération. Réessayez.","Impossibile completare l'operazione. Riprova."],
 loading:["Cargando proveedores…","Loading suppliers…","Carregando fornecedores…","Chargement des fournisseurs…","Caricamento fornitori…"],
 empty:["Todavía no tienes proveedores registrados.","No suppliers registered yet.","Ainda não há fornecedores cadastrados.","Aucun fournisseur enregistré.","Nessun fornitore registrato."],
 noResults:["No encontramos proveedores con esa búsqueda.","No suppliers match this search.","Nenhum fornecedor corresponde à busca.","Aucun fournisseur ne correspond à la recherche.","Nessun fornitore trovato."],
 retry:["Volver a intentar","Try again","Tentar novamente","Réessayer","Riprova"],
 private:["Directorio privado de tu negocio","Private business directory","Diretório privado do negócio","Annuaire privé de votre commerce","Rubrica privata della tua attività"],
 previous:["Anterior","Previous","Anterior","Précédent","Precedente"],
 next:["Siguiente","Next","Próximo","Suivant","Successivo"],
 total:["Proveedores","Suppliers","Fornecedores","Fournisseurs","Fornitori"]
} as const;
type Key=keyof typeof T;
type Supplier={id:string;contact_name:string;supplier_name:string;country_code:string;city:string;phone_digits:string;description:string};
type Draft={id:string|null;contact:string;company:string;country:string;city:string;phone:string;description:string};
const blank=():Draft=>({id:null,contact:"",company:"",country:"",city:"",phone:"",description:""});
const countries=obtenerPaisesTelefono();
const options=["order","catalog","offers","quote","terms"] as const;
type Template=typeof options[number];
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isSupplier(v:unknown):v is Supplier{
 if(!v||typeof v!=="object"||Array.isArray(v))return false;
 const s=v as Record<string,unknown>;
 return ["id","contact_name","supplier_name","country_code","city","phone_digits","description"].every(k=>typeof s[k]==="string")&&UUID.test(String(s.id));
}
const clean=(v:string)=>v.replace(/[\r\n*_~`]/g," ").trim();
function message(s:Supplier,business:string,template:Template,lang:IdiomaPanel){
 const person=clean(s.contact_name),brand=clean(business);
 const greetings={ES:`Hola, ${person}. ¿Cómo estás?\nTe saludamos desde *${brand}*.`,EN:`Hello, ${person}! Greetings from *${brand}*.`,PT:`Olá, ${person}! Tudo bem? Aqui é da *${brand}*.`,FR:`Bonjour, ${person} ! Nous vous contactons de la part de *${brand}*.`,IT:`Ciao, ${person}! Ti contattiamo da *${brand}*.`};
 const bodies:Record<IdiomaPanel,Record<Template,string>>={
 ES:{order:"Nos gustaría realizar un nuevo pedido. ¿Nos puedes confirmar los productos disponibles y los tiempos de entrega?",catalog:"Estamos interesados en conocer tus productos. ¿Nos compartes tu catálogo actualizado y la lista de precios?",offers:"Queremos conocer las promociones, novedades y productos que tienes disponibles actualmente. ¿Nos compartes la información?",quote:"Nos interesa solicitar una cotización para una próxima compra. ¿Podemos enviarte nuestra lista de productos?",terms:"Quisiéramos conocer tus condiciones de compra, medios de pago, pedido mínimo y opciones de envío."},
 EN:{order:"We would like to place a new order. Could you confirm availability and delivery times?",catalog:"Could you share your current catalog and price list?",offers:"Could you share your current offers and new products?",quote:"We would like a quote for an upcoming purchase. Can we send you our product list?",terms:"Could you share your purchase terms, payment methods, minimum order and shipping options?"},
 PT:{order:"Gostaríamos de fazer um novo pedido. Pode confirmar a disponibilidade e o prazo de entrega?",catalog:"Pode nos enviar seu catálogo atualizado e a lista de preços?",offers:"Pode compartilhar suas promoções e novidades atuais?",quote:"Gostaríamos de solicitar uma cotação. Podemos enviar nossa lista de produtos?",terms:"Gostaríamos de saber as condições de compra, pagamentos, pedido mínimo e opções de envio."},
 FR:{order:"Nous souhaitons passer une nouvelle commande. Pouvez-vous confirmer la disponibilité et les délais ?",catalog:"Pourriez-vous partager votre catalogue et vos tarifs à jour ?",offers:"Pourriez-vous partager vos offres et nouveautés actuelles ?",quote:"Nous souhaitons obtenir un devis. Pouvons-nous vous transmettre notre liste de produits ?",terms:"Pourriez-vous préciser les conditions d'achat, modes de paiement, minimum de commande et livraison ?"},
 IT:{order:"Vorremmo fare un nuovo ordine. Puoi confermare disponibilità e tempi di consegna?",catalog:"Puoi inviarci il catalogo aggiornato e il listino prezzi?",offers:"Puoi condividere le offerte e le novità disponibili?",quote:"Vorremmo richiedere un preventivo. Possiamo inviarti la lista dei prodotti?",terms:"Vorremmo conoscere condizioni d'acquisto, pagamenti, ordine minimo e opzioni di spedizione."}
 };
 const thanks={ES:"¡Muchas gracias! Quedamos atentos.",EN:"Thank you! We look forward to hearing from you.",PT:"Muito obrigado! Aguardamos seu retorno.",FR:"Merci ! Au plaisir de vous lire.",IT:"Grazie! Attendiamo un tuo riscontro."};
 return greetings[lang]+"\n\n"+bodies[lang][template]+"\n\n"+thanks[lang];
}
function validPhone(s:Supplier){
 const p=normalizarTelefono("+"+s.phone_digits,s.country_code);
 return p.valido&&p.pais===s.country_code&&p.whatsapp===s.phone_digits?p.whatsapp:null;
}
export default function ProveedoresPage(){
 const lang=useIdiomaPanel(),cuenta=useContextoCuentaPanel();
 const [selected,setSelected]=useState("");
 const t=(k:Key)=>T[k][Math.max(0,LANG.indexOf(lang))];
 const owned=cuenta?.negocios.filter(n=>n.modo==="propietario"&&n.rol==="owner")??[];
 const business=owned.length===1?owned[0]:owned.find(n=>n.id===selected);
 return <section className="fps"><style>{CSS}</style>
  <header className="fps-head"><div className="fps-emblem"><Truck size={26}/></div><div><h1>{t("title")}</h1><p>{t("intro")}</p></div></header>
  {!owned.length?<p className="fps-card" role="status">{t("denied")}</p>:<>
   {owned.length>1&&<label className="fps-card">{t("business")}<select value={business?.id??""} onChange={e=>setSelected(e.target.value)}><option value="">{t("business")}</option>{owned.map(n=><option key={n.id} value={n.id}>{n.nombre}</option>)}</select></label>}
   {business&&<Directory key={cuenta?.usuario.id+":"+business.id} business={business} lang={lang}/>}
  </>}
 </section>;
}
function Directory({business,lang}:{business:NegocioCuentaPanel;lang:IdiomaPanel}){
 const [supabase]=useState(()=>createClient());
 const [search,setSearch]=useState(""),[offset,setOffset]=useState(0),[revision,setRevision]=useState(0);
 const [items,setItems]=useState<Supplier[]>([]),[total,setTotal]=useState(0),[loading,setLoading]=useState(true),[access,setAccess]=useState(false);
 const [draft,setDraft]=useState<Draft|null>(null),[detail,setDetail]=useState<{supplier:Supplier;mode:"view"|"message"|"delete"}|null>(null);
 const [template,setTemplate]=useState<Template>("order"),[busy,setBusy]=useState(false),[notice,setNotice]=useState<Key|null>(null),[error,setError]=useState<Key|null>(null);
 const lock=useRef(false),formRef=useRef<HTMLFormElement>(null),detailRef=useRef<HTMLElement>(null);
 const openKey=draft?"form:"+String(draft.id):detail?"detail:"+detail.supplier.id+":"+detail.mode:"";
 useEffect(()=>{if(openKey){const target=openKey.startsWith("form:")?formRef.current:detailRef.current;target?.scrollIntoView({block:"start",behavior:"auto"});target?.focus({preventScroll:true});}},[openKey]);
 const t=(k:Key)=>T[k][Math.max(0,LANG.indexOf(lang))];
 const countriesLocalized=useMemo(()=>{
  const names=new Intl.DisplayNames([LOCALE[lang]],{type:"region",fallback:"code"});
  return countries.map(c=>({...c,label:names.of(c.pais)??c.pais})).sort((a,b)=>a.label.localeCompare(b.label,LOCALE[lang]));
 },[lang]);
 const countryName=(code:string)=>countriesLocalized.find(c=>c.pais===code)?.label??code;
 const prefix=countries.find(c=>c.pais===draft?.country)?.prefijo??"";
 const normalized=draft?normalizarTelefono(draft.phone,draft.country):null;
 const international=normalized?.valido&&normalized.pais===draft?.country?normalized.whatsapp:null;
 useEffect(()=>{
  let alive=true;setLoading(true);setError(null);setItems([]);
  const timer=setTimeout(async()=>{
   try{
    const result=await supabase.rpc("fp_supplier_list",{p_business:business.id,p_search:search.trim(),p_offset:offset});
    if(!alive)return;
    if(result.error){setAccess(false);setDraft(null);setDetail(null);setTotal(0);setError(result.error.code==="42501"?"denied":"error");return;}
    const d=result.data as {items?:unknown;total?:unknown}|null;
    if(!d||!Array.isArray(d.items)||!d.items.every(isSupplier)||typeof d.total!=="number"){setAccess(false);setDraft(null);setDetail(null);setError("error");return;}
    if(offset>0&&d.total<=offset){setOffset(Math.max(0,Math.floor(Math.max(0,d.total-1)/50)*50));return;}
    setItems(d.items);setTotal(d.total);setAccess(true);
   }catch{if(alive){setError("error");setAccess(false);setDraft(null);setDetail(null);}}
   finally{if(alive)setLoading(false);}
  },search?250:0);
  return()=>{alive=false;clearTimeout(timer);};
 },[supabase,business.id,search,offset,revision]);
 function open(s:Supplier,mode:"view"|"message"|"delete"){
  setDraft(null);setNotice(null);setError(null);setDetail({supplier:s,mode});setTemplate("order");
 }
 function edit(s:Supplier){
  const phone=normalizarTelefono("+"+s.phone_digits,s.country_code);
  const p=countries.find(c=>c.pais===s.country_code)?.prefijo.replace("+","")??"";
  setDetail(null);setNotice(null);setError(null);
  setDraft({id:s.id,contact:s.contact_name,company:s.supplier_name,country:s.country_code,city:s.city,phone:phone.valido&&phone.pais===s.country_code&&phone.nacional?phone.nacional:p&&s.phone_digits.startsWith(p)?s.phone_digits.slice(p.length):s.phone_digits,description:s.description});
 }
 function field<K extends keyof Draft>(key:K,value:Draft[K]){setDraft(d=>d?{...d,[key]:value}:d);setError(null);}
 function phoneChange(value:string){
  if(/^\s*(?:\+|00)/.test(value)){
   const n=normalizarTelefono(value);
   if(n.valido&&n.pais&&n.nacional){setDraft(d=>d?{...d,country:n.pais!,phone:n.nacional!}:d);setError(null);return;}
  }
  field("phone",value);
 }
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!draft||lock.current||!access)return;
  if(draft.contact.trim().length<2||draft.company.trim().length<2||!draft.city.trim()||!international||!draft.country){setError("invalid");return;}
  lock.current=true;setBusy(true);setError(null);setNotice(null);
  try{
   const {error:err}=await supabase.rpc("fp_supplier_save",{p_business:business.id,p_id:draft.id,p_contact:draft.contact,p_supplier:draft.company,p_country:draft.country,p_city:draft.city,p_phone:international,p_description:draft.description});
   if(err){setError(err.code==="23505"?"duplicate":err.code==="42501"?"denied":"error");if(err.code==="42501"){setAccess(false);setDraft(null);setItems([]);}return;}
   setDraft(null);setDetail(null);setNotice("saved");setRevision(v=>v+1);
  }catch{setError("error");}
  finally{lock.current=false;setBusy(false);}
 }
 async function remove(){
  if(!detail||detail.mode!=="delete"||lock.current||!access)return;
  lock.current=true;setBusy(true);setError(null);setNotice(null);
  try{
   const {data,error:err}=await supabase.rpc("fp_supplier_delete",{p_business:business.id,p_id:detail.supplier.id});
   if(err||data!==true){setError(err?.code==="42501"?"denied":"error");if(err?.code==="42501"){setAccess(false);setDetail(null);setItems([]);}return;}
   setDetail(null);setNotice("deleted");setRevision(v=>v+1);
  }catch{setError("error");}
  finally{lock.current=false;setBusy(false);}
 }
 const selected=detail?.supplier,wa=selected?validPhone(selected):null,body=selected?message(selected,business.nombre,template,lang):"";
 const controlsDisabled=busy||loading||!access;
 return <>
  <div className="fps-card fps-meta"><div><strong>{business.nombre}</strong><small><ShieldCheck size={16}/>{t("private")}</small></div><div className="fps-count"><strong>{total}</strong><span>{t("total")}</span></div></div>
  <button type="button" className="fps-primary" disabled={controlsDisabled} onClick={()=>{setDetail(null);setDraft(blank());setError(null);setNotice(null);}}><PlusCircle size={21}/>{t("add")}</button>
  {notice&&<p className="fps-notice" role="status">{t(notice)}</p>}
  {error&&<div className="fps-error" role="alert">{t(error)}{!access&&<button type="button" disabled={busy} onClick={()=>setRevision(v=>v+1)}>{t("retry")}</button>}</div>}
  {draft&&access&&<form className="fps-card" ref={formRef} tabIndex={-1} onSubmit={save}>
   <div className="fps-line"><h2>{t(draft.id?"edit":"add")}</h2><button type="button" className="fps-icon" aria-label={t("close")} disabled={busy} onClick={()=>setDraft(null)}><X size={20}/></button></div>
   <fieldset disabled={busy} className="fps-fields">
    <label>{t("contact")}<input required minLength={2} maxLength={120} autoComplete="off" value={draft.contact} onChange={e=>field("contact",e.target.value)}/></label>
    <label>{t("company")}<input required minLength={2} maxLength={120} autoComplete="off" value={draft.company} onChange={e=>field("company",e.target.value)}/></label>
    <label>{t("country")}<select required value={draft.country} onChange={e=>{field("country",e.target.value);}}><option value="">{t("select")}</option>{countriesLocalized.map(c=><option key={c.pais} value={c.pais}>{c.label} ({c.prefijo})</option>)}</select></label>
    <label>{t("city")}<input required maxLength={120} value={draft.city} onChange={e=>field("city",e.target.value)}/></label>
    <label>{t("phone")}<div className="fps-phone"><span>{prefix||"—"}</span><input type="tel" inputMode="tel" required maxLength={32} value={draft.phone} onChange={e=>phoneChange(e.target.value)}/></div><small>{t("hint")}</small>{international&&<small className="fps-accent">+{international}</small>}</label>
    <label>{t("products")} · {t("optional")}<textarea maxLength={500} rows={3} value={draft.description} onChange={e=>field("description",e.target.value)}/><small>{draft.description.length}/500</small></label>
    <div className="fps-actions"><button type="button" onClick={()=>setDraft(null)}>{t("cancel")}</button><button type="submit" className="fps-primary"><Save size={18}/>{t(busy?"saving":"save")}</button></div>
   </fieldset>
  </form>}
  {detail&&selected&&access&&<article className="fps-card" ref={detailRef} tabIndex={-1}>
    <div className="fps-line"><h2>{selected.supplier_name}</h2><button type="button" className="fps-icon" aria-label={t("close")} disabled={busy} onClick={()=>setDetail(null)}><X size={20}/></button></div>
    {detail.mode==="view"&&<>
     <dl><dt>{t("contact")}</dt><dd>{selected.contact_name}</dd><dt>{t("country")}</dt><dd>{countryName(selected.country_code)}</dd><dt>{t("city")}</dt><dd>{selected.city}</dd><dt>{t("phone")}</dt><dd>+{selected.phone_digits}</dd><dt>{t("products")}</dt><dd>{selected.description||"—"}</dd></dl>
     <div className="fps-actions"><button type="button" onClick={()=>edit(selected)} disabled={busy}><Pencil size={17}/>{t("edit")}</button><button type="button" className="fps-green" disabled={!wa||busy} onClick={()=>open(selected,"message")}><MessageCircle size={17}/>WhatsApp</button></div>
     {!wa&&<small>{t("invalidPhone")}</small>}
     <button type="button" className="fps-danger" disabled={busy} onClick={()=>open(selected,"delete")}><Trash2 size={17}/>{t("remove")}</button>
    </>}
    {detail.mode==="message"&&<>
     <h3>{t("message")}</h3><label>{t("choose")}<select value={template} onChange={e=>{const v=e.target.value;if(options.includes(v as Template))setTemplate(v as Template);}}>{options.map(o=><option key={o} value={o}>{t(o)}</option>)}</select></label>
     <small>{t("preview")}</small><p className="fps-preview">{body}</p>
     {wa?<a className="fps-green fps-link" href={"https://wa.me/"+wa+"?text="+encodeURIComponent(body)} target="_blank" rel="noopener noreferrer"><MessageCircle size={20}/>{t("send")}</a>:<p role="alert">{t("invalidPhone")}</p>}
     <small>{t("review")}</small><button type="button" onClick={()=>setDetail(null)}>{t("close")}</button>
    </>}
    {detail.mode==="delete"&&<>
     <p>{t("confirm")}</p><div className="fps-actions"><button type="button" disabled={busy} onClick={()=>setDetail(null)}>{t("cancel")}</button><button type="button" className="fps-danger" disabled={busy} onClick={remove}><Trash2 size={17}/>{t("remove")}</button></div>
    </>}
  </article>}
  <label className="fps-search"><Search size={21}/><input aria-label={t("search")} placeholder={t("search")} maxLength={120} disabled={busy} value={search} onChange={e=>{setSearch(e.target.value);setOffset(0);setDraft(null);setDetail(null);setNotice(null);}}/></label>
  {loading?<p role="status">{t("loading")}</p>:access&&!items.length?<p className="fps-card">{t(search?"noResults":"empty")}</p>:null}
  <div className="fps-grid">{!loading&&access&&items.map(s=><article className="fps-card" key={s.id}>
   <div className="fps-id"><div className="fps-emblem"><Truck size={23}/></div><div><h3>{s.supplier_name}</h3><p>{s.contact_name}</p></div></div>
   <div className="fps-info"><MapPin size={17} color="#F5B942"/><span>{s.city}, {countryName(s.country_code)}</span></div>
   <div className="fps-info"><Phone size={17} color="#14B8A6"/><span>+{s.phone_digits}</span></div>
   {s.description&&<p className="fps-description">{s.description}</p>}
   <div className="fps-actions"><button className="fps-blue" disabled={busy} onClick={()=>open(s,"view")}><Eye size={18}/>{t("view")}</button><button className="fps-green" disabled={busy||!validPhone(s)} onClick={()=>open(s,"message")}><MessageCircle size={18}/>WhatsApp</button></div>
  </article>)}</div>
  {access&&total>50&&<div className="fps-line"><button type="button" disabled={busy||loading||offset===0} onClick={()=>{setOffset(v=>Math.max(0,v-50));setDetail(null);setDraft(null);}}><ChevronLeft size={17}/>{t("previous")}</button><small>{offset+1}–{Math.min(total,offset+50)} / {total}</small><button type="button" disabled={busy||loading||offset+50>=total} onClick={()=>{setOffset(v=>v+50);setDetail(null);setDraft(null);}}>{t("next")}<ChevronRight size={17}/></button></div>}
 </>;
}
const CSS=[
 ".fps{--surface:#1f2937;--bg:#111827;--line:#374151;--text:#f9fafb;--muted:#cbd5e1;--accent:#2dd4bf;color:var(--text);max-width:1100px;padding:16px 12px 32px;margin:0 auto;display:grid;gap:16px;min-width:0;overflow-wrap:anywhere}",
 ".fidelizapro-panel[data-tema=claro] .fps{--surface:#fff;--bg:#f8fafc;--line:#cbd5e1;--text:#111827;--muted:#475569;--accent:#0f766e}.fps *{box-sizing:border-box}.fps h1,.fps h2,.fps h3,.fps p,.fps dl,.fps dd{margin:0}.fps h1{font-size:clamp(22px,4vw,28px)}.fps h2{font-size:20px}.fps h3{font-size:17px;line-height:1.35}.fps p,.fps small{line-height:1.45}.fps small{color:var(--muted)}.fps-head,.fps-id,.fps-info,.fps-meta,.fps-line{display:flex;align-items:center;gap:12px;min-width:0}.fps-head p,.fps-id p{color:var(--muted);font-size:14px;margin-top:4px}.fps-emblem{display:grid;place-items:center;width:48px;height:48px;border-radius:12px;background:#14b8a624;color:var(--accent);flex-shrink:0}.fps-card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;display:grid;gap:12px;min-width:0;scroll-margin-top:100px}.fps-meta{display:flex;justify-content:space-between}.fps-meta>div{min-width:0}.fps-meta small{display:flex;gap:6px;align-items:center;margin-top:6px}.fps-meta small svg{color:var(--accent);flex-shrink:0}.fps-count{text-align:right}.fps-count strong{display:block;color:var(--accent);font-size:24px}.fps-count span{font-size:12px;color:var(--muted)}.fps-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px}.fps-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.fps-line{justify-content:space-between;flex-wrap:wrap}.fps-fields{min-width:0;display:grid;gap:11px;border:0;margin:0;padding:0}.fps label{display:grid;gap:6px;font-size:14px;font-weight:650;min-width:0}.fps button,.fps-link,.fps input,.fps textarea,.fps select{font:inherit;border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:10px;min-height:46px;padding:10px;min-width:0;max-width:100%}.fps input,.fps textarea,.fps select{width:100%;font-size:16px}.fps button,.fps-link{display:inline-flex;justify-content:center;align-items:center;gap:7px;font-weight:700;cursor:pointer;text-decoration:none;line-height:1.3}.fps button svg,.fps-link svg,.fps-info svg{flex-shrink:0}.fps button:disabled{opacity:.5;cursor:not-allowed}.fps-primary{background:#0f766e!important;color:white!important;border-color:#0f766e!important}.fps-blue{background:#2563eb!important;color:white!important;border-color:#2563eb!important}.fps-green{background:#15803d!important;color:white!important;border-color:#15803d!important}.fps-danger{color:#ef4444!important;border-color:#ef4444!important}.fps-icon{width:44px;padding:7px!important}.fps-search{display:flex!important;align-items:center;gap:10px;background:var(--surface);border:1px solid var(--line);padding:4px 12px;border-radius:12px;color:var(--muted)}.fps-search input{border:0;background:transparent}.fps-phone{display:grid;grid-template-columns:auto 1fr;gap:8px}.fps-phone>span{display:grid;place-items:center;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:0 10px}.fps-accent{color:var(--accent)!important}.fps-description{white-space:pre-wrap;color:var(--muted);font-size:14px}.fps-preview{white-space:pre-wrap;background:var(--bg);border:1px solid var(--line);padding:15px;border-radius:10px}.fps dl{display:grid;gap:5px}.fps dt{color:var(--muted);font-size:13px}.fps dd{margin-bottom:6px}.fps-error,.fps-notice{padding:12px;border:1px solid #ef4444;border-radius:10px;display:grid;gap:10px}.fps-notice{border-color:var(--accent);color:var(--accent)}.fps :focus-visible{outline:2px solid var(--accent);outline-offset:3px}@media(max-width:380px){.fps-actions{grid-template-columns:1fr}.fps-meta{flex-wrap:wrap}}"
].join("\n");
