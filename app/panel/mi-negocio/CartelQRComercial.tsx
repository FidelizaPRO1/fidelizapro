"use client";
import { useEffect, useRef, useState } from 'react';
import { Sun, Moon, ImagePlus, ImageOff, Link2, Download, Printer, Gift, Star, Sparkles, Share2, QrCode, Palette, LockKeyhole, Eye, Save, Undo2 } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useIdiomaPanel } from '../EstructuraPanel';
import { createClient } from '@/lib/supabase/client';

const textos: Record<string, readonly string[]> = {
  "Formato de descarga PNG": ["Formato de descarga PNG", "PNG download format", "Formato de download PNG", "Format de téléchargement PNG", "Formato di download PNG"],
  "Presentación de impresión": ["Presentación de impresión", "Print layout", "Apresentação da impressão", "Mise en page d’impression", "Layout di stampa"],
  "Media carta (recomendado)": ["Media carta (recomendado)", "Half letter (recommended)", "Meia carta (recomendado)", "Demi-lettre (recommandé)", "Mezza lettera (consigliato)"],
  "Dos carteles por hoja carta": ["Dos carteles por hoja carta", "Two posters per letter sheet", "Dois cartazes por folha carta", "Deux affiches par feuille lettre", "Due poster per foglio lettera"],
  "Tarjeta de mesa": ["Tarjeta de mesa", "Table display card", "Cartão de mesa", "Carte de table", "Cartoncino da tavolo"],
  "Tamaño A4/A5 seleccionado": ["Tamaño A4/A5 seleccionado", "Selected A4/A5 size", "Tamanho A4/A5 selecionado", "Format A4/A5 sélectionné", "Formato A4/A5 selezionato"],
  "Para imprimir en papel carta, selecciona Carta, orientación indicada y escala 100 %. Desactiva ajustar a página.": ["Para imprimir en papel carta, selecciona Carta, orientación indicada y escala 100 %. Desactiva ajustar a página.", "For letter paper, select Letter, the indicated orientation and 100% scale. Turn off fit to page.", "Para imprimir em papel carta, selecione Carta, a orientação indicada e escala de 100%. Desative ajustar à página.", "Pour imprimer sur papier lettre, sélectionnez Lettre, l’orientation indiquée et une échelle de 100 %. Désactivez l’ajustement à la page.", "Per stampare su carta lettera, seleziona Lettera, l’orientamento indicato e scala 100%. Disattiva adatta alla pagina."],
  "Carta horizontal": ["Carta horizontal", "Letter landscape", "Carta horizontal", "Lettre paysage", "Lettera orizzontale"],
  "Carta vertical": ["Carta vertical", "Letter portrait", "Carta vertical", "Lettre portrait", "Lettera verticale"],
  "Tamaño aproximado por cartel": ["Tamaño aproximado por cartel", "Approximate size per poster", "Tamanho aproximado por cartaz", "Taille approximative par affiche", "Dimensione approssimativa per poster"],
  "La presentación de impresión no modifica el diseño guardado.": ["La presentación de impresión no modifica el diseño guardado.", "Print layout does not change the saved design.", "A apresentação de impressão não altera o design salvo.", "La mise en page d’impression ne modifie pas le design enregistré.", "Il layout di stampa non modifica il design salvato."],
  "Selecciona el tamaño de papel indicado y escala 100 %.": ["Selecciona el tamaño de papel indicado y escala 100 %.", "Select the indicated paper size and 100% scale.", "Selecione o tamanho de papel indicado e escala de 100%.", "Sélectionnez le format de papier indiqué et une échelle de 100 %.", "Seleziona il formato carta indicato e scala 100%."],

  "QR permanente": ["QR permanente", "Permanent QR", "QR permanente", "QR permanent", "QR permanente"],
  "Diseñador del cartel": ["Diseñador del cartel", "Poster designer", "Designer do cartaz", "Créateur d’affiche", "Editor del poster"],
  "Fondo del cartel": ["Fondo del cartel", "Poster background", "Fundo do cartaz", "Fond de l’affiche", "Sfondo del poster"],
  "Texto del cartel": ["Texto del cartel", "Poster text", "Texto do cartaz", "Texte de l’affiche", "Testo del poster"],
  "Líneas y bordes": ["Líneas y bordes", "Lines and borders", "Linhas e bordas", "Lignes et bordures", "Linee e bordi"],
  "Iconos y acentos": ["Iconos y acentos", "Icons and accents", "Ícones e detalhes", "Icônes et accents", "Icone e accenti"],
  "Marco del logo": ["Marco del logo", "Logo frame", "Moldura do logotipo", "Cadre du logo", "Cornice del logo"],
  "Mi marca automática": ["Mi marca automática", "My brand automatically", "Minha marca automática", "Ma marque automatique", "Il mio marchio automatico"],
  "Los colores automáticos siguen la identidad comercial guardada. Personaliza solo lo que quieras.": ["Los colores automáticos siguen la identidad comercial guardada. Personaliza solo lo que quieras.", "Automatic colors follow your saved business identity. Customize only what you want.", "As cores automáticas seguem a identidade comercial salva. Personalize apenas o que quiser.", "Les couleurs automatiques suivent l’identité commerciale enregistrée. Personnalisez uniquement ce que vous souhaitez.", "I colori automatici seguono l’identità commerciale salvata. Personalizza solo ciò che desideri."],
  "Automático": ["Automático", "Automatic", "Automático", "Automatique", "Automatico"],
  "Usar automático": ["Usar automático", "Use automatic", "Usar automático", "Utiliser l’automatique", "Usa automatico"],
  "FidelizaPRO mantiene su color original. El QR y su enlace no cambian.": ["FidelizaPRO mantiene su color original. El QR y su enlace no cambian.", "FidelizaPRO keeps its original color. The QR and its link do not change.", "FidelizaPRO mantém sua cor original. O QR e seu link não mudam.", "FidelizaPRO conserve sa couleur d’origine. Le QR et son lien ne changent pas.", "FidelizaPRO mantiene il colore originale. Il QR e il suo link non cambiano."],
  "Se ajustó el contraste de un color automático para mejorar la lectura.": ["Se ajustó el contraste de un color automático para mejorar la lectura.", "An automatic color was adjusted for better readability.", "O contraste de uma cor automática foi ajustado para melhorar a leitura.", "Le contraste d’une couleur automatique a été ajusté pour améliorer la lisibilité.", "Il contrasto di un colore automatico è stato regolato per migliorare la leggibilità."],
  "Aumenta el contraste del texto y los iconos antes de guardar o exportar.": ["Aumenta el contraste del texto y los iconos antes de guardar o exportar.", "Increase text and icon contrast before saving or exporting.", "Aumente o contraste do texto e dos ícones antes de salvar ou exportar.", "Augmentez le contraste du texte et des icônes avant d’enregistrer ou d’exporter.", "Aumenta il contrasto del testo e delle icone prima di salvare o esportare."],
  "Guardar diseño del cartel": ["Guardar diseño del cartel", "Save poster design", "Salvar design do cartaz", "Enregistrer le design de l’affiche", "Salva il design del poster"],
  "Restaurar diseño original": ["Restaurar diseño original", "Restore original design", "Restaurar design original", "Restaurer le design original", "Ripristina design originale"],
  "Descartar cambios del cartel": ["Descartar cambios del cartel", "Discard poster changes", "Descartar alterações do cartaz", "Annuler les modifications de l’affiche", "Annulla modifiche al poster"],
  "Cargando diseño…": ["Cargando diseño…", "Loading design…", "Carregando design…", "Chargement du design…", "Caricamento design…"],
  "No se pudo cargar el diseño.": ["No se pudo cargar el diseño.", "Could not load the design.", "Não foi possível carregar o design.", "Impossible de charger le design.", "Impossibile caricare il design."],
  "No se pudo guardar el diseño.": ["No se pudo guardar el diseño.", "Could not save the design.", "Não foi possível salvar o design.", "Impossible d’enregistrer le design.", "Impossibile salvare il design."],
  "Diseño guardado correctamente.": ["Diseño guardado correctamente.", "Design saved successfully.", "Design salvo com sucesso.", "Design enregistré avec succès.", "Design salvato correttamente."],
  "Guardado del diseño pendiente de conexión.": ["Guardado del diseño pendiente de conexión.", "Design saving is awaiting connection.", "O salvamento do design aguarda conexão.", "L’enregistrement du design est en attente de connexion.", "Il salvataggio del design è in attesa della connessione."],
  "Cambios del cartel sin guardar": ["Cambios del cartel sin guardar", "Unsaved poster changes", "Alterações do cartaz não salvas", "Modifications de l’affiche non enregistrées", "Modifiche al poster non salvate"],
  "Sin cambios del cartel pendientes": ["Sin cambios del cartel pendientes", "No pending poster changes", "Sem alterações pendentes no cartaz", "Aucune modification de l’affiche en attente", "Nessuna modifica al poster in sospeso"],
  "Reintentar": ["Reintentar", "Retry", "Tentar novamente", "Réessayer", "Riprova"],
  "Vista previa del cartel": ["Vista previa del cartel", "Poster preview", "Prévia do cartaz", "Aperçu de l’affiche", "Anteprima del poster"],
  "La sesión cambió. Actualiza la página.": ["La sesión cambió. Actualiza la página.", "The session changed. Refresh the page.", "A sessão mudou. Atualize a página.", "La session a changé. Actualisez la page.", "La sessione è cambiata. Aggiorna la pagina."],

  "No se pudo generar la imagen.": [
    "No se pudo generar la imagen.",
    "Could not generate the image.",
    "Não foi possível gerar a imagem.",
    "Impossible de générer l’image.",
    "Impossibile generare l’immagine."
  ],
  "QR no disponible.": [
    "QR no disponible.",
    "QR unavailable.",
    "QR indisponível.",
    "QR indisponible.",
    "QR non disponibile."
  ],
  "No se pudo crear el cartel.": [
    "No se pudo crear el cartel.",
    "Could not create the poster.",
    "Não foi possível criar o cartaz.",
    "Impossible de créer l’affiche.",
    "Impossibile creare il poster."
  ],
  "Tu fidelidad tiene recompensa": [
    "Tu fidelidad tiene recompensa",
    "Your loyalty is rewarded",
    "Sua fidelidade tem recompensa",
    "Votre fidélité est récompensée",
    "La tua fedeltà viene premiata"
  ],
  "No se pudo cargar el logo. Actualiza la vista.": [
    "No se pudo cargar el logo. Actualiza la vista.",
    "Could not load the logo. Refresh the view.",
    "Não foi possível carregar o logotipo. Atualize a página.",
    "Impossible de charger le logo. Actualisez la page.",
    "Impossibile caricare il logo. Aggiorna la pagina."
  ],
  "¡Cada compra te acerca": [
    "¡Cada compra te acerca",
    "Every purchase brings you",
    "Cada compra aproxima você",
    "Chaque achat vous rapproche",
    "Ogni acquisto ti avvicina"
  ],
  "a una recompensa!": [
    "a una recompensa!",
    "closer to a reward!",
    "de uma recompensa!",
    "d’une récompense !",
    "a una ricompensa!"
  ],
  "Escanea, regístrate y comienza a disfrutar de tus beneficios.": [
    "Escanea, regístrate y comienza a disfrutar de tus beneficios.",
    "Scan, sign up and start enjoying your benefits.",
    "Escaneie, cadastre-se e aproveite seus benefícios.",
    "Scannez, inscrivez-vous et profitez de vos avantages.",
    "Scansiona, registrati e approfitta dei tuoi vantaggi."
  ],
  "ESCANEA AQUÍ": [
    "ESCANEA AQUÍ",
    "SCAN HERE",
    "ESCANEIE AQUI",
    "SCANNEZ ICI",
    "SCANSIONA QUI"
  ],
  "Acumula puntos": [
    "Acumula puntos",
    "Earn points",
    "Acumule pontos",
    "Cumulez des points",
    "Accumula punti"
  ],
  "Gana premios": [
    "Gana premios",
    "Earn rewards",
    "Ganhe prêmios",
    "Gagnez des récompenses",
    "Ottieni premi"
  ],
  "Disfruta beneficios": [
    "Disfruta beneficios",
    "Enjoy benefits",
    "Aproveite benefícios",
    "Profitez des avantages",
    "Goditi i vantaggi"
  ],
  "Tu tarjeta digital, siempre contigo.": [
    "Tu tarjeta digital, siempre contigo.",
    "Your digital card, always with you.",
    "Seu cartão digital, sempre com você.",
    "Votre carte numérique, toujours avec vous.",
    "La tua carta digitale, sempre con te."
  ],
  "Powered by FidelizaPRO": [
    "Powered by FidelizaPRO",
    "Powered by FidelizaPRO",
    "Tecnologia FidelizaPRO",
    "Propulsé par FidelizaPRO",
    "Powered by FidelizaPRO"
  ],
  "Permite ventanas emergentes para imprimir.": [
    "Permite ventanas emergentes para imprimir.",
    "Allow pop-ups to print.",
    "Permita pop-ups para imprimir.",
    "Autorisez les fenêtres contextuelles pour imprimer.",
    "Consenti le finestre popup per stampare."
  ],
  "Cartel FidelizaPRO": [
    "Cartel FidelizaPRO",
    "FidelizaPRO poster",
    "Cartaz FidelizaPRO",
    "Affiche FidelizaPRO",
    "Poster FidelizaPRO"
  ],
  "No se pudo generar el cartel.": [
    "No se pudo generar el cartel.",
    "Could not generate the poster.",
    "Não foi possível gerar o cartaz.",
    "Impossible de générer l’affiche.",
    "Impossibile generare il poster."
  ],
  "Mi QR comercial": [
    "Mi QR comercial",
    "My business QR",
    "Meu QR comercial",
    "Mon QR commercial",
    "Il mio QR commerciale"
  ],
  "Comparte tu enlace permanente o imprime tu cartel para el negocio.": [
    "Comparte tu enlace permanente o imprime tu cartel para el negocio.",
    "Share your permanent link or print your business poster.",
    "Compartilhe seu link permanente ou imprima seu cartaz comercial.",
    "Partagez votre lien permanent ou imprimez votre affiche commerciale.",
    "Condividi il tuo link permanente o stampa il poster per la tua attività."
  ],
  "Oscuro": [
    "Oscuro",
    "Dark",
    "Escuro",
    "Sombre",
    "Scuro"
  ],
  "Claro": [
    "Claro",
    "Light",
    "Claro",
    "Clair",
    "Chiaro"
  ],
  "Formato de impresión": [
    "Formato de impresión",
    "Print format",
    "Formato de impressão",
    "Format d’impression",
    "Formato di stampa"
  ],
  "Logo del negocio": [
    "Logo del negocio",
    "Business logo",
    "Logotipo da empresa",
    "Logo de l’entreprise",
    "Logo dell’attività"
  ],
  "Subir o elegir logo": [
    "Subir o elegir logo",
    "Upload or choose logo",
    "Enviar ou escolher logotipo",
    "Importer ou choisir un logo",
    "Carica o scegli il logo"
  ],
  "Quitar logo del cartel": [
    "Quitar logo del cartel",
    "Remove logo from poster",
    "Remover logotipo do cartaz",
    "Retirer le logo de l’affiche",
    "Rimuovi logo dal poster"
  ],
  "Mostrar logo": [
    "Mostrar logo",
    "Show logo",
    "Mostrar logotipo",
    "Afficher le logo",
    "Mostra logo"
  ],
  "Enlace público": [
    "Enlace público",
    "Public link",
    "Link público",
    "Lien public",
    "Link pubblico"
  ],
  "Enlace copiado.": [
    "Enlace copiado.",
    "Link copied.",
    "Link copiado.",
    "Lien copié.",
    "Link copiato."
  ],
  "Selecciona y copia el enlace manualmente.": [
    "Selecciona y copia el enlace manualmente.",
    "Select and copy the link manually.",
    "Selecione e copie o link manualmente.",
    "Sélectionnez et copiez le lien manuellement.",
    "Seleziona e copia il link manualmente."
  ],
  "Copiar enlace": [
    "Copiar enlace",
    "Copy link",
    "Copiar link",
    "Copier le lien",
    "Copia link"
  ],
  "Compartir por WhatsApp": [
    "Compartir por WhatsApp",
    "Share via WhatsApp",
    "Compartilhar pelo WhatsApp",
    "Partager via WhatsApp",
    "Condividi su WhatsApp"
  ],
  "Descargar QR": [
    "Descargar QR",
    "Download QR",
    "Baixar QR",
    "Télécharger le QR",
    "Scarica QR"
  ],
  "Descargar cartel": [
    "Descargar cartel",
    "Download poster",
    "Baixar cartaz",
    "Télécharger l’affiche",
    "Scarica poster"
  ],
  "Imprimir cartel": [
    "Imprimir cartel",
    "Print poster",
    "Imprimir cartaz",
    "Imprimer l’affiche",
    "Stampa poster"
  ]
};


type PrintLayout = "half" | "double" | "table" | "original";
type PrintSpec = { paper: "letter" | "A4" | "A5"; orientation: "landscape" | "portrait"; widthMm: number; count: number };
function printSpec(layout:PrintLayout, format:"A4"|"A5"):PrintSpec {
  if(layout==="original")return {paper:format,orientation:"portrait",widthMm:format==="A4"?198:136,count:1};
  if(layout==="table")return {paper:"letter",orientation:"portrait",widthMm:90,count:1};
  return {paper:"letter",orientation:"landscape",widthMm:130,count:layout==="double"?2:1};
}

type ColorKey = "background_color" | "text_color" | "border_color" | "accent_color" | "logo_frame_color";
type Design = Record<ColorKey, string | null> & { print_format: "A4" | "A5"; show_logo: boolean };
type Props = {
  businessId: string;
  name: string;
  logoUrl: string | null;
  onUploadLogo: () => void;
  userId?: string;
  brandColors?: { primary: string; background: string; text: string };
};

const colorKeys: readonly ColorKey[] = ["background_color", "text_color", "border_color", "accent_color", "logo_frame_color"];
const colorLabels: Record<ColorKey, string> = {
  background_color: "Fondo del cartel", text_color: "Texto del cartel", border_color: "Líneas y bordes",
  accent_color: "Iconos y acentos", logo_frame_color: "Marco del logo"
};
const BRAND_COLOR = "#5EEAD4"; // Identidad original del cartel, no editable.
const BRAND_SURFACE = "#111827"; // Contraste fijo incluso en fondos claros.
const originalDark = { background_color: "#111827", text_color: "#FFFFFF", border_color: BRAND_COLOR, accent_color: BRAND_COLOR, logo_frame_color: BRAND_COLOR };
const originalLight = { background_color: "#F1F5F9", text_color: "#111827", border_color: "#0F766E", accent_color: "#0F766E", logo_frame_color: "#0F766E" };
const inheritedColors: Record<ColorKey, null> = { background_color:null, text_color:null, border_color:null, accent_color:null, logo_frame_color:null };
const defaults: Design = { ...inheritedColors, print_format:"A4", show_logo:true };
const validHex = (v:unknown): v is string => typeof v === "string" && /^#[0-9A-Fa-f]{6}$/.test(v);
const hex = (v:unknown, fallback:string) => validHex(v) ? v.toUpperCase() : fallback;
function luminance(c:string) {
  const channels = [1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return channels[0]*0.2126+channels[1]*0.7152+channels[2]*0.0722;
}
function contrast(a:string,b:string) {
  const x=luminance(a), y=luminance(b);
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}
function readableColor(color:string,background:string) {
  return contrast(color,background)>=4.5 ? color : contrast("#FFFFFF",background)>=contrast("#000000",background) ? "#FFFFFF" : "#000000";
}
function parseDesign(value:unknown): Design {
  if(!value || typeof value!=="object" || Array.isArray(value)) throw new Error("No se pudo cargar el diseño.");
  const d=value as Record<string,unknown>;
  const out={...defaults};
  for(const k of colorKeys) {
    if(d[k]!==null && !validHex(d[k])) throw new Error("No se pudo cargar el diseño.");
    out[k]=d[k]===null?null:hex(d[k],"#000000");
  }
  if((d.print_format!=="A4"&&d.print_format!=="A5")||typeof d.show_logo!=="boolean") throw new Error("No se pudo cargar el diseño.");
  out.print_format=d.print_format;
  out.show_logo=d.show_logo;
  return out;
}

export default function CartelQRComercial({businessId,name,logoUrl,onUploadLogo,userId,brandColors}:Props) {
 const idioma = String(useIdiomaPanel()).toUpperCase();
 const indice = Math.max(0, ["ES", "EN", "PT", "FR", "IT"].indexOf(idioma));
 const t = (clave:string) => textos[clave]?.[indice] ?? clave;
 const [supabase]=useState(()=>createClient());
 const [design,setDesign]=useState<Design>(()=>({...defaults}));
 const [saved,setSaved]=useState<Design>(()=>({...defaults}));
 const [loading,setLoading]=useState(Boolean(userId));
 const [loadFailed,setLoadFailed]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [printLayout,setPrintLayout]=useState<PrintLayout>("half");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const qr=useRef<HTMLDivElement>(null);
 const lock=useRef(false);
 const url=`https://fidelizapro.vercel.app/negocio/${encodeURIComponent(businessId)}`;

 useEffect(()=>{
   let live=true;
   setLoading(Boolean(userId));
   setLoadFailed(false);
   setMessage("");
   setDesign({...defaults});
   setSaved({...defaults});
   if (!userId) return ()=>{live=false};
   (async()=>{
     try{
       const {data:{user},error:authError}=await supabase.auth.getUser();
       if(authError||user?.id!==userId) throw new Error("La sesión cambió. Actualiza la página.");
       const {data,error}=await supabase.rpc("consultar_diseno_cartel_qr_seguro",{p_business_id:businessId,p_expected_user_id:userId});
       if(error) throw new Error("No se pudo cargar el diseño.");
       const next=parseDesign(data);
       if(live){setDesign(next);setSaved({...next});}
     } catch(e){
       if(live){setLoadFailed(true);setMessage(e instanceof Error?e.message:"No se pudo cargar el diseño.");}
     } finally { if(live) setLoading(false); }
   })();
   return ()=>{live=false};
 },[businessId,userId,supabase,attempt]);

 const brandPrimary=hex(brandColors?.primary,BRAND_COLOR);
 const brandBg=hex(brandColors?.background,"#111827");
 const brandText=hex(brandColors?.text,"#FFFFFF");
 const bg=design.background_color??brandBg;
 const fg=design.text_color??readableColor(brandText,bg);
 const border=design.border_color??brandPrimary;
 const accent=design.accent_color??readableColor(brandPrimary,bg);
 const rim=design.logo_frame_color??brandPrimary;
 const effective:Record<ColorKey,string>={background_color:bg,text_color:fg,border_color:border,accent_color:accent,logo_frame_color:rim};
 const format=design.print_format,showLogo=design.show_logo;
 const printSettings=printSpec(printLayout,format);
 const printPaper=printSettings.paper==="letter"?t(printSettings.orientation==="landscape"?"Carta horizontal":"Carta vertical"):`${printSettings.paper} · ${printSettings.orientation==="portrait"?"↕":""}`;
 const printHeightMm=Math.round(printSettings.widthMm*(format==="A4"?3508/2480:2480/1748));
 const autoContrast=(design.text_color===null&&fg!==brandText)||(design.accent_color===null&&accent!==brandPrimary);
 const contrastOk=contrast(bg,fg)>=4.5&&contrast(bg,accent)>=4.5;
 const dirty=JSON.stringify(design)!==JSON.stringify(saved);
 const controlsDisabled=loading||busy;
 const choose=(key:ColorKey,value:string|null)=>{
   if(lock.current||loading)return;
   setDesign(prev=>({...prev,[key]:value===null?null:hex(value,effective[key])}));
   setMessage("");
 };
 const preset=(values:Record<ColorKey,string|null>)=>{
   if(lock.current||loading)return;
   setDesign(prev=>({...prev,...values}));setMessage("");
 };
 const matches=(values:Record<ColorKey,string|null>)=>colorKeys.every(k=>design[k]===values[k]);

 async function saveDesign(){
   if(!userId||lock.current||loading||loadFailed||!dirty||!contrastOk)return;
   lock.current=true;setBusy(true);setMessage("");
   const snapshot={...design};
   try{
     const {data:{user},error:authError}=await supabase.auth.getUser();
     if(authError||user?.id!==userId)throw new Error("La sesión cambió. Actualiza la página.");
     const {data,error}=await supabase.rpc("guardar_diseno_cartel_qr_seguro",{p_business_id:businessId,p_expected_user_id:userId,p_design:snapshot});
     if(error||data!==true)throw new Error("No se pudo guardar el diseño.");
     setSaved(snapshot);setMessage("Diseño guardado correctamente.");
   }catch(e){setMessage(e instanceof Error?e.message:"No se pudo guardar el diseño.");}
   finally{lock.current=false;setBusy(false);}
 }

 function download(canvas:HTMLCanvasElement,filename:string){
   try{canvas.toBlob(blob=>{if(!blob){setMessage("No se pudo generar la imagen.");return;}const u=URL.createObjectURL(blob);const a=document.createElement("a");a.href=u;a.download=filename;a.click();window.setTimeout(()=>URL.revokeObjectURL(u),10000)},"image/png")}
   catch{setMessage("No se pudo generar la imagen.");}
 }
 async function poster(){
  const source=qr.current?.querySelector("canvas");if(!source)throw new Error("QR no disponible.");
  const c=document.createElement("canvas");c.width=format==="A4"?2480:1748;c.height=format==="A4"?3508:2480;
  const ctx=c.getContext("2d");if(!ctx)throw new Error("No se pudo crear el cartel.");
  // Escala uniforme: los módulos del QR permanecen cuadrados en ambos tamaños.
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
  const scale=c.width/1000;
  ctx.scale(scale,scale);ctx.textAlign="center";ctx.textBaseline="middle";
  const text=(s:string,y:number,size:number,color=fg,bold=false)=>{ctx.fillStyle=color;ctx.font=`${bold?"bold ":""}${size}px Arial`;ctx.fillText(s,500,y,900)};
  ctx.fillStyle=border;ctx.fillRect(0,0,1000,12);ctx.strokeStyle=border;ctx.lineWidth=2;ctx.strokeRect(1,1,998,c.height/scale-2);
  // Marca FidelizaPRO con fondo propio, color fijo y contraste constante.
  ctx.fillStyle=BRAND_SURFACE;ctx.fillRect(270,37,460,80);text("FidelizaPRO",77,60,BRAND_COLOR,true);
  text(t("Tu fidelidad tiene recompensa"),149,27);
  if(showLogo&&logoUrl){
    const img=new Image();img.crossOrigin="anonymous";
    await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error("No se pudo cargar el logo. Actualiza la vista."));img.src=logoUrl});
    const logoScale=Math.max(160/img.width,160/img.height);ctx.save();ctx.beginPath();ctx.arc(500,270,80,0,Math.PI*2);ctx.clip();ctx.fillStyle=bg;ctx.fillRect(420,190,160,160);ctx.drawImage(img,500-img.width*logoScale/2,270-img.height*logoScale/2,img.width*logoScale,img.height*logoScale);ctx.restore();ctx.strokeStyle=rim;ctx.lineWidth=4;ctx.beginPath();ctx.arc(500,270,82,0,Math.PI*2);ctx.stroke();
  }
  text(name,399,46,fg,true);text(t("¡Cada compra te acerca"),474,43,fg,true);text(t("a una recompensa!"),526,43,fg,true);text(t("Escanea, regístrate y comienza a disfrutar de tus beneficios."),582,27);
  // QR original en negro sobre blanco, sin superposiciones ni cambios de destino.
  ctx.fillStyle="#FFFFFF";ctx.fillRect(266,628,468,482);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(source,292,646,416,416);
  text(t("ESCANEA AQUÍ"),1082,29,"#111827",true);
  for(const [i,label] of [t("Acumula puntos"),t("Gana premios"),t("Disfruta beneficios")].entries()){
    const x=200+i*300;ctx.save();ctx.translate(0,-42);ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.lineJoin="round";ctx.beginPath();
    if(i===0){for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,r=j%2?12:25;const px=x+Math.cos(a)*r,py=1220+Math.sin(a)*r;j?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()}
    else if(i===1){ctx.rect(x-23,1208,46,30);ctx.moveTo(x,1208);ctx.lineTo(x,1238);ctx.moveTo(x-26,1208);ctx.lineTo(x+26,1208);ctx.moveTo(x,1208);ctx.bezierCurveTo(x-40,1180,x-35,1220,x,1208);ctx.bezierCurveTo(x+40,1180,x+35,1220,x,1208)}
    else{ctx.moveTo(x,1194);ctx.lineTo(x+9,1211);ctx.lineTo(x+26,1220);ctx.lineTo(x+9,1229);ctx.lineTo(x,1246);ctx.lineTo(x-9,1229);ctx.lineTo(x-26,1220);ctx.lineTo(x-9,1211);ctx.closePath()}
    ctx.stroke();ctx.fillStyle=accent;ctx.font="bold 25px Arial";ctx.fillText(label,x,1270,280);ctx.restore();
  }
  text(t("Tu tarjeta digital, siempre contigo."),1282,28);
  ctx.fillStyle=BRAND_SURFACE;ctx.fillRect(225,1330,550,50);text(t("Powered by FidelizaPRO"),1355,24,BRAND_COLOR);
  return c;
 }

 async function exportPoster(print:boolean){
  if(lock.current||loading||!contrastOk)return;
  lock.current=true;setBusy(true);setMessage("");
  const popup=print?window.open("","_blank"):null;
  try{
    if(print&&!popup)throw new Error("Permite ventanas emergentes para imprimir.");
    const c=await poster();
    if(!print){download(c,`FidelizaPRO-${businessId}-${format}.png`);return;}
    if(popup){
      // El tamaño físico en mm no depende del ancho de la ventana ni del papel oficio.
      const settings=printSpec(printLayout,format);
      const d=popup.document;
      d.title=t("Cartel FidelizaPRO");
      const style=d.createElement("style");
      style.textContent=`
        @page {size: ${settings.paper} ${settings.orientation}; margin: 6mm;}
        html,body{margin:0;padding:0;background:#fff;}
        .fp-print-sheet{display:flex;align-items:flex-start;justify-content:flex-start;gap:7mm;break-inside:avoid;page-break-inside:avoid;}
        .fp-print-image{display:block;width:${settings.widthMm}mm!important;height:auto!important;max-width:none!important;flex:0 0 ${settings.widthMm}mm;object-fit:contain;break-inside:avoid;page-break-inside:avoid;image-rendering:pixelated;}
        *{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
      `;
      d.head.appendChild(style);
      const sheet=d.createElement("div");sheet.className="fp-print-sheet";d.body.appendChild(sheet);
      const imageUrl=c.toDataURL("image/png");
      await Promise.all(Array.from({length:settings.count},()=>new Promise<void>((resolve,reject)=>{
        const img=d.createElement("img");img.className="fp-print-image";img.alt=t("Cartel FidelizaPRO");
        img.onload=()=>resolve();img.onerror=()=>reject(new Error("No se pudo generar el cartel."));
        sheet.appendChild(img);img.src=imageUrl;
      })));
      popup.focus();popup.print();
    }
  }catch(e){popup?.close();setMessage(e instanceof Error?e.message:"No se pudo generar el cartel.");}
  finally{lock.current=false;setBusy(false);}
 }

 const button={padding:"10px 12px",border:"1px solid var(--fp-border, #475569)",borderRadius:10,background:"var(--fp-surface, #1E293B)",color:"var(--fp-text, #F8FAFC)",cursor:"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:7,fontWeight:600,fontSize:13,textDecoration:"none"} as const;
 const panel={minWidth:0,padding:14,border:"1px solid var(--fp-border, #334155)",borderRadius:14,background:"var(--fp-surface, #1E293B)"} as const;
 const brandPlate={display:"inline-block",padding:"6px 16px",borderRadius:9,background:BRAND_SURFACE,color:BRAND_COLOR} as const;
 const shareButton={...button,flex:"0 1 auto"} as const;
 const selected=(active:boolean)=>({...button,borderColor:active?"#14B8A6":"var(--fp-border, #475569)",opacity:controlsDisabled?0.6:1});
 return <section className="fp-qr-designer" style={{display:"grid",gap:14,minWidth:0}}>
   <style>{`
     .fp-qr-designer .fp-qr-grid {display:grid;gap:14px;grid-template-columns:minmax(0,1fr);}
     @container (min-width: 680px) {.fp-qr-designer .fp-qr-grid {grid-template-columns:minmax(0, .9fr) minmax(0,1.1fr);}}
     .fp-qr-designer {container-type:inline-size;}
     .fp-qr-designer button:disabled {cursor:not-allowed;opacity:.55;}
     .fp-qr-designer button:focus-visible,.fp-qr-designer input:focus-visible,.fp-qr-designer select:focus-visible {outline:2px solid #14B8A6;outline-offset:2px;}
     .fp-qr-designer .fp-qr-color-row {display:grid;gap:6px;padding:9px 0;border-bottom:1px solid var(--fp-border,#334155);}
     .fp-qr-designer .fp-qr-color-tools {display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
   `}</style>
   <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
     <h2 style={{display:"flex",alignItems:"center",gap:8,margin:0}}><QrCode size={23} aria-hidden="true"/>{t("Mi QR comercial")}</h2>
     <span style={{display:"inline-flex",alignItems:"center",gap:6,color:"var(--fp-text,#F8FAFC)",fontSize:12}}><LockKeyhole size={15} aria-hidden="true"/>{t("QR permanente")}</span>
   </div>
   <p style={{margin:0,color:"var(--fp-muted, #94A3B8)"}}>{t("Comparte tu enlace permanente o imprime tu cartel para el negocio.")}</p>
   <div className="fp-qr-grid">
     <div style={panel}>
       <h3 style={{display:"flex",alignItems:"center",gap:8,marginTop:0}}><Palette size={18} aria-hidden="true"/>{t("Diseñador del cartel")}</h3>
       <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
         <button type="button" disabled={controlsDisabled} style={selected(matches(inheritedColors))} aria-pressed={matches(inheritedColors)} onClick={()=>preset(inheritedColors)}><Palette size={15}/>{t("Mi marca automática")}</button>
         <button type="button" disabled={controlsDisabled} style={selected(matches(originalDark))} aria-pressed={matches(originalDark)} onClick={()=>preset(originalDark)}><Moon size={15}/>{t("Oscuro")}</button>
         <button type="button" disabled={controlsDisabled} style={selected(matches(originalLight))} aria-pressed={matches(originalLight)} onClick={()=>preset(originalLight)}><Sun size={15}/>{t("Claro")}</button>
       </div>
       <p style={{fontSize:12,color:"var(--fp-muted,#94A3B8)"}}>{t("Los colores automáticos siguen la identidad comercial guardada. Personaliza solo lo que quieras.")}</p>
       {colorKeys.map(k=><div key={k} className="fp-qr-color-row">
         <span style={{fontSize:13,fontWeight:600}}>{t(colorLabels[k])}</span>
         <div className="fp-qr-color-tools">
           <input type="color" aria-label={t(colorLabels[k])} value={effective[k]} disabled={controlsDisabled} onChange={e=>choose(k,e.target.value)} style={{width:40,height:34,padding:2,background:"transparent",border:"1px solid var(--fp-border,#475569)",borderRadius:5}}/>
           <code style={{fontSize:12}}>{effective[k]}</code>
           <button type="button" style={{...button,padding:"6px 8px",fontSize:11,borderColor:design[k]===null?"#14B8A6":"var(--fp-border,#475569)"}} disabled={controlsDisabled||design[k]===null} aria-label={`${t("Automático")}: ${t(colorLabels[k])}`} onClick={()=>choose(k,null)}>{design[k]===null?t("Automático"):t("Usar automático")}</button>
         </div>
       </div>)}
       <label style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap",marginTop:14,fontSize:13}}>
         {t("Formato de descarga PNG")}
         <select value={format} disabled={controlsDisabled} onChange={e=>{setDesign(d=>({...d,print_format:e.target.value==="A5"?"A5":"A4"}));setMessage("");}} style={button}><option value="A4">A4 · 210 × 297 mm</option><option value="A5">A5 · 148 × 210 mm</option></select>
       </label>
       <div style={{marginTop:14,padding:"12px 0",borderTop:"1px solid var(--fp-border,#334155)"}}>
         <label style={{display:"grid",gap:8,fontSize:13,fontWeight:600}}>
           <span style={{display:"inline-flex",alignItems:"center",gap:7}}><Printer size={16} aria-hidden="true"/>{t("Presentación de impresión")}</span>
           <select aria-label={t("Presentación de impresión")} value={printLayout} disabled={controlsDisabled} onChange={e=>{const v=e.target.value;setPrintLayout(v==="double"||v==="table"||v==="original"?v:"half");}} style={{...button,width:"100%",minWidth:0}}>
             <option value="half">{t("Media carta (recomendado)")}</option>
             <option value="double">{t("Dos carteles por hoja carta")}</option>
             <option value="table">{t("Tarjeta de mesa")}</option>
             <option value="original">{t("Tamaño A4/A5 seleccionado")}</option>
           </select>
         </label>
         <p style={{fontSize:12,margin:"8px 0",color:"var(--fp-muted,#94A3B8)"}}>{printPaper} · {t("Tamaño aproximado por cartel")}: {printSettings.widthMm} × {printHeightMm} mm · {printSettings.count}×</p>
         <p style={{fontSize:12,margin:"5px 0",color:"var(--fp-muted,#94A3B8)"}}>{t(printSettings.paper==="letter"?"Para imprimir en papel carta, selecciona Carta, orientación indicada y escala 100 %. Desactiva ajustar a página.":"Selecciona el tamaño de papel indicado y escala 100 %.")}</p>
         <p style={{fontSize:12,margin:"5px 0",color:"var(--fp-muted,#94A3B8)"}}>{t("La presentación de impresión no modifica el diseño guardado.")}</p>
       </div>
       <p style={{fontSize:12,color:"var(--fp-muted,#94A3B8)"}}>{t("FidelizaPRO mantiene su color original. El QR y su enlace no cambian.")}</p>
       {autoContrast&&<p style={{fontSize:12,color:"var(--fp-muted,#94A3B8)"}}>{t("Se ajustó el contraste de un color automático para mejorar la lectura.")}</p>}
       {!contrastOk&&<p role="alert" style={{fontSize:12,color:"var(--fp-text,#F8FAFC)",borderLeft:"3px solid #F5B942",paddingLeft:8}}>{t("Aumenta el contraste del texto y los iconos antes de guardar o exportar.")}</p>}
       <div style={{display:"grid",gap:7}}>
         <button type="button" disabled={controlsDisabled||loadFailed||!userId||!dirty||!contrastOk} style={{...button,background:"#0F766E",color:"#FFFFFF",borderColor:"#14B8A6"}} onClick={()=>void saveDesign()}><Save size={16}/>{t("Guardar diseño del cartel")}</button>
         <button type="button" disabled={controlsDisabled} style={button} onClick={()=>preset(originalDark)}><Undo2 size={16}/>{t("Restaurar diseño original")}</button>
         {dirty&&<button type="button" disabled={controlsDisabled} style={button} onClick={()=>{setDesign({...saved});setMessage("");}}><Undo2 size={15}/>{t("Descartar cambios del cartel")}</button>}
       </div>
       <div role="status" style={{fontSize:12,marginTop:10,color:"var(--fp-muted,#94A3B8)"}}>{loading?t("Cargando diseño…"):loadFailed?t("No se pudo cargar el diseño."):!userId?t("Guardado del diseño pendiente de conexión."):dirty?t("Cambios del cartel sin guardar"):t("Sin cambios del cartel pendientes")}</div>
       {loadFailed&&<button type="button" style={{...button,marginTop:8}} disabled={busy} onClick={()=>setAttempt(n=>n+1)}>{t("Reintentar")}</button>}
     </div>
     <div style={panel}>
       <h3 style={{display:"flex",alignItems:"center",gap:8,marginTop:0}}><Eye size={18}/>{t("Vista previa del cartel")} · {format}</h3>
       <div style={{background:bg,color:fg,padding:"clamp(16px, 3vw, 28px)",borderRadius:18,border:`1px solid ${border}`,borderTop:`5px solid ${border}`,boxShadow:"0 12px 28px #0003",textAlign:"center",maxWidth:600,width:"100%",boxSizing:"border-box",margin:"auto",overflowWrap:"anywhere"}}>
         <h2 style={{...brandPlate,margin:0,fontSize:"clamp(19px, 4vw, 30px)",letterSpacing:"-0.5px"}}>FidelizaPRO</h2>
         <p>{t("Tu fidelidad tiene recompensa")}</p>
         {showLogo&&logoUrl?<img src={logoUrl} alt={t("Logo del negocio")} style={{width:112,height:112,objectFit:"cover",objectPosition:"center",borderRadius:"50%",background:bg,border:`3px solid ${rim}`,padding:0,boxSizing:"border-box",display:"block",margin:"16px auto"}}/>:null}
         <h2>{name}</h2><h2>{t("¡Cada compra te acerca")} {t("a una recompensa!")}</h2>
         <p>{t("Escanea, regístrate y comienza a disfrutar de tus beneficios.")}</p>
         <div style={{background:"#FFFFFF",color:"#111827",padding:12,borderRadius:12,display:"inline-block",maxWidth:"100%"}}>
           <div ref={qr}><QRCodeCanvas value={url} size={1024} level="M" marginSize={4} bgColor="#FFFFFF" fgColor="#000000" style={{width:"100%",maxWidth:220,height:"auto"}}/></div>
           <strong>{t("ESCANEA AQUÍ")}</strong>
         </div>
         <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,margin:"30px 0 24px",color:accent}}>
           {[{Icon:Star,label:t("Acumula puntos")},{Icon:Gift,label:t("Gana premios")},{Icon:Sparkles,label:t("Disfruta beneficios")}].map(({Icon,label})=><div key={label} style={{display:"grid",justifyItems:"center",gap:8,fontSize:12,fontWeight:700}}><Icon size={26} aria-hidden="true"/>{label}</div>)}
         </div>
         <p>{t("Tu tarjeta digital, siempre contigo.")}</p>
         <small style={brandPlate}>{t("Powered by FidelizaPRO")}</small>
       </div>
       <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:14}}>
         <button type="button" disabled={controlsDisabled} style={button} onClick={onUploadLogo}><ImagePlus size={17}/>{t("Subir o elegir logo")}</button>
         <button type="button" disabled={controlsDisabled} style={button} onClick={()=>{setDesign(d=>({...d,show_logo:!d.show_logo}));setMessage("");}}><ImageOff size={17}/>{showLogo?t("Quitar logo del cartel"):t("Mostrar logo")}</button>
       </div>
     </div>
   </div>
   <label style={{display:"grid",gap:6,fontSize:13,fontWeight:600}}><span style={{display:"inline-flex",alignItems:"center",gap:6}}><LockKeyhole size={15}/>{t("Enlace público")}</span>
     <input aria-label={t("Enlace público")} readOnly value={url} style={{...button,display:"block",width:"100%",boxSizing:"border-box",fontWeight:400}}/>
   </label>
   <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
     <button type="button" style={shareButton} onClick={async()=>{try{await navigator.clipboard.writeText(url);setMessage("Enlace copiado.");}catch{setMessage("Selecciona y copia el enlace manualmente.");}}}><Link2 size={17}/>{t("Copiar enlace")}</button>
     <a style={shareButton} href={`https://wa.me/?text=${encodeURIComponent(name+" — "+url)}`} target="_blank" rel="noopener noreferrer"><Share2 size={17}/>{t("Compartir por WhatsApp")}</a>
     <button type="button" style={shareButton} onClick={()=>{const c=qr.current?.querySelector("canvas");if(c)download(c,`QR-${businessId}.png`);else setMessage("QR no disponible.");}}><Download size={17}/>{t("Descargar QR")}</button>
     <button type="button" style={shareButton} disabled={controlsDisabled||!contrastOk} onClick={()=>void exportPoster(false)}><Download size={17}/>{t("Descargar cartel")}</button>
     <button type="button" style={shareButton} disabled={controlsDisabled||!contrastOk} onClick={()=>void exportPoster(true)}><Printer size={17}/>{t("Imprimir cartel")}</button>
   </div>
   <p role="status" style={{margin:0,minHeight:18}}>{message?t(message):""}</p>
 </section>;
}
