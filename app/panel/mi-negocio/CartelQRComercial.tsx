"use client";
import { useEffect, useRef, useState } from 'react';
import { Sun, Moon, ImagePlus, ImageOff, Link2, Download, Printer, Gift, Star, Sparkles, Share2, QrCode } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useIdiomaPanel } from '../EstructuraPanel';

const textos: Record<string, readonly string[]> = {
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


type Props = { businessId: string; name: string; logoUrl: string | null; onUploadLogo: () => void };
export default function CartelQRComercial({businessId,name,logoUrl,onUploadLogo}:Props) {
 const idioma = String(useIdiomaPanel()).toUpperCase();
 const indice = Math.max(0, ["ES", "EN", "PT", "FR", "IT"].indexOf(idioma));
 const t = (clave: string) => textos[clave]?.[indice] ?? clave;
 const [dark,setDark]=useState(true);
 const [showLogo,setShowLogo]=useState(true);
 const [format,setFormat]=useState<'A4'|'A5'>('A4');
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const qr=useRef<HTMLDivElement>(null);
 const lock=useRef(false);
 const url=`https://fidelizapro.vercel.app/negocio/${encodeURIComponent(businessId)}`;
 useEffect(()=>{setShowLogo(true)},[logoUrl]);
 const bg=dark?'#111827':'#F1F5F9', fg=dark?'#FFFFFF':'#111827', accent=dark?'#5EEAD4':'#0F766E';
 function download(canvas:HTMLCanvasElement,filename:string){canvas.toBlob(blob=>{if(!blob){setMessage("No se pudo generar la imagen.");return;}const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;a.click();window.setTimeout(()=>URL.revokeObjectURL(u),10000)},'image/png')}
 async function poster(){
  const source=qr.current?.querySelector('canvas');if(!source)throw new Error("QR no disponible.");
  const c=document.createElement('canvas');c.width=format==='A4'?2480:1748;c.height=format==='A4'?3508:2480;
  const ctx=c.getContext('2d');if(!ctx)throw new Error("No se pudo crear el cartel.");ctx.scale(c.width/1000,c.height/1414);ctx.fillStyle=bg;ctx.fillRect(0,0,1000,1414);ctx.textAlign='center';ctx.textBaseline='middle';
  const text=(s:string,y:number,size:number,color=fg,bold=false)=>{ctx.fillStyle=color;ctx.font=`${bold?'bold ':''}${size}px Arial`;ctx.fillText(s,500,y,900)};
  ctx.fillStyle=accent;ctx.fillRect(0,0,1000,12);text('FidelizaPRO',85,64,accent,true);text(t("Tu fidelidad tiene recompensa"),150,30);
  if(showLogo&&logoUrl){const img=new Image();img.crossOrigin='anonymous';await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error("No se pudo cargar el logo. Actualiza la vista."));img.src=logoUrl});const scale=Math.max(184/img.width,184/img.height);ctx.save();ctx.beginPath();ctx.arc(500,255,92,0,Math.PI*2);ctx.clip();ctx.fillStyle=bg;ctx.fillRect(408,163,184,184);ctx.drawImage(img,500-img.width*scale/2,255-img.height*scale/2,img.width*scale,img.height*scale);ctx.restore();ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.beginPath();ctx.arc(500,255,94,0,Math.PI*2);ctx.stroke()}
  text(name,380,48,fg,true);text(t("¡Cada compra te acerca"),465,48,fg,true);text(t("a una recompensa!"),525,48,fg,true);text(t("Escanea, regístrate y comienza a disfrutar de tus beneficios."),590,29);
  ctx.fillStyle='#FFFFFF';ctx.fillRect(240,640,520,550);ctx.imageSmoothingEnabled=false;ctx.drawImage(source,260,650,480,480);text(t("ESCANEA AQUÍ"),1155,32,'#111827',true);
  for(const [i,label] of [t("Acumula puntos"),t("Gana premios"),t("Disfruta beneficios")].entries()){const x=200+i*300;ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.lineJoin='round';ctx.beginPath();if(i===0){for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,r=j%2?12:25;const px=x+Math.cos(a)*r,py=1220+Math.sin(a)*r;j?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()}else if(i===1){ctx.rect(x-23,1208,46,30);ctx.moveTo(x,1208);ctx.lineTo(x,1238);ctx.moveTo(x-26,1208);ctx.lineTo(x+26,1208);ctx.moveTo(x,1208);ctx.bezierCurveTo(x-40,1180,x-35,1220,x,1208);ctx.bezierCurveTo(x+40,1180,x+35,1220,x,1208)}else{ctx.moveTo(x,1194);ctx.lineTo(x+9,1211);ctx.lineTo(x+26,1220);ctx.lineTo(x+9,1229);ctx.lineTo(x,1246);ctx.lineTo(x-9,1229);ctx.lineTo(x-26,1220);ctx.lineTo(x-9,1211);ctx.closePath()}ctx.stroke();ctx.fillStyle=accent;ctx.font='bold 25px Arial';ctx.fillText(label,x,1270,280)}text(t("Tu tarjeta digital, siempre contigo."),1310,29);text(t("Powered by FidelizaPRO"),1370,24,accent);return c;
 }
 async function exportPoster(print:boolean){if(lock.current)return;lock.current=true;setBusy(true);setMessage('');const popup=print?window.open('','_blank'):null;try{if(print&&!popup)throw new Error("Permite ventanas emergentes para imprimir.");const c=await poster();if(!print){download(c,`FidelizaPRO-${businessId}-${format}.png`);return;}if(popup){const d=popup.document;d.title=t("Cartel FidelizaPRO");const style=d.createElement('style');style.textContent=`@page {size:${format} portrait;margin:0} body{margin:0} img{display:block;width:100%;height:auto}`;d.head.appendChild(style);const img=d.createElement('img');img.onload=()=>{popup.focus();popup.print()};img.src=c.toDataURL('image/png');d.body.appendChild(img)}}catch(e){popup?.close();setMessage(e instanceof Error?e.message:"No se pudo generar el cartel.")}finally{lock.current=false;setBusy(false)}}
 const button={padding:'11px 15px',border:'1px solid #3F3F46',borderRadius:12,background:'#18181B',color:'#fff',cursor:'pointer',display:'inline-flex',alignItems:'center',justifyContent:'center',gap:8,fontWeight:600,fontSize:14,textDecoration:'none'} as const;
 return <section style={{display:'grid',gap:14}}><h2 style={{display:"flex",alignItems:"center",gap:10,margin:"0 0 4px"}}><QrCode size={24}/> {t("Mi QR comercial")}</h2><p style={{margin:0,color:"#A1A1AA"}}>{t("Comparte tu enlace permanente o imprime tu cartel para el negocio.")}</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" style={{...button,borderColor:dark?"#14B8A6":"#3F3F46"}} aria-pressed={dark} onClick={()=>setDark(true)}><Moon size={17}/> {t("Oscuro")}</button><button type="button" style={{...button,borderColor:!dark?"#14B8A6":"#3F3F46"}} aria-pressed={!dark} onClick={()=>setDark(false)}><Sun size={17}/> {t("Claro")}</button><select aria-label={t("Formato de impresión")} value={format} onChange={e=>setFormat(e.target.value==='A5'?'A5':'A4')} style={button}><option>A4</option><option>A5</option></select></div>
 <div style={{background:bg,color:fg,padding:'clamp(18px, 4vw, 32px)',borderRadius:24,borderTop:`5px solid ${accent}`,boxShadow:'0 16px 40px #0003',textAlign:'center',maxWidth:600,width:'100%',boxSizing:'border-box',margin:'auto'}}><h2 style={{color:accent,margin:0,fontSize:30,letterSpacing:'-1px'}}>FidelizaPRO</h2><p>{t("Tu fidelidad tiene recompensa")}</p>{showLogo&&logoUrl?<img src={logoUrl} alt={t("Logo del negocio")} style={{width:112,height:112,objectFit:'cover',objectPosition:'center',borderRadius:'50%',background:bg,border:`3px solid ${accent}`,padding:0,boxSizing:'border-box',display:'block',margin:'16px auto'}}/>:null}<h2>{name}</h2><h2>{t(t("¡Cada compra te acerca"))} {t(t("a una recompensa!"))}</h2><p>{t("Escanea, regístrate y comienza a disfrutar de tus beneficios.")}</p><div style={{background:'#fff',color:'#111827',padding:12,borderRadius:12,display:'inline-block',maxWidth:'100%'}}><div ref={qr}><QRCodeCanvas value={url} size={1024} level="M" marginSize={4} style={{width:'100%',maxWidth:220,height:'auto'}}/></div><strong>{t("ESCANEA AQUÍ")}</strong></div><div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8,margin:'24px 0',color:accent}}>{[{Icon:Star,label:t("Acumula puntos")},{Icon:Gift,label:t("Gana premios")},{Icon:Sparkles,label:t("Disfruta beneficios")}].map(({Icon,label})=><div key={label} style={{display:'grid',justifyItems:'center',gap:8,fontSize:14,fontWeight:700}}><Icon size={30}/>{label}</div>)}</div><p>{t("Tu tarjeta digital, siempre contigo.")}</p><small>{t("Powered by FidelizaPRO")}</small></div>
 <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" style={button} onClick={onUploadLogo}><ImagePlus size={17}/> {t("Subir o elegir logo")}</button><button type="button" style={button} onClick={()=>setShowLogo(v=>!v)}><ImageOff size={17}/>{showLogo?t("Quitar logo del cartel"):t("Mostrar logo")}</button></div>
 <input aria-label={t("Enlace público")} readOnly value={url} style={{...button,display:'block',width:'100%',boxSizing:'border-box',fontWeight:400}}/><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" style={button} onClick={async()=>{try{await navigator.clipboard.writeText(url);setMessage("Enlace copiado.")}catch{setMessage("Selecciona y copia el enlace manualmente.")}}}><Link2 size={17}/> {t("Copiar enlace")}</button><a style={button} href={`https://wa.me/?text=${encodeURIComponent(name+' — '+url)}`} target="_blank" rel="noopener noreferrer"><Share2 size={17}/> {t("Compartir por WhatsApp")}</a><button type="button" style={button} onClick={()=>{const c=qr.current?.querySelector('canvas');if(c)download(c,`QR-${businessId}.png`)}}><Download size={17}/> {t("Descargar QR")}</button><button type="button" style={button} disabled={busy} onClick={()=>void exportPoster(false)}><Download size={17}/> {t("Descargar cartel")}</button><button type="button" style={button} disabled={busy} onClick={()=>void exportPoster(true)}><Printer size={17}/> {t("Imprimir cartel")}</button></div><p role="status">{message ? t(message) : ""}</p></section>;
}
