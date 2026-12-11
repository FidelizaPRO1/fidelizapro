"use client";
import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

type Props = { businessId: string; name: string; logoUrl: string | null; onUploadLogo: () => void };
export default function CartelQRComercial({businessId,name,logoUrl,onUploadLogo}:Props) {
 const [dark,setDark]=useState(true);
 const [showLogo,setShowLogo]=useState(true);
 const [format,setFormat]=useState<'A4'|'A5'>('A4');
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const qr=useRef<HTMLDivElement>(null);
 const lock=useRef(false);
 const url=`https://fidelizapro.vercel.app/negocio/${encodeURIComponent(businessId)}`;
 useEffect(()=>{setShowLogo(true)},[logoUrl]);
 const bg=dark?'#111827':'#F1F5F9', fg=dark?'#FFFFFF':'#111827';
 function download(canvas:HTMLCanvasElement,filename:string){canvas.toBlob(blob=>{if(!blob){setMessage('No se pudo generar la imagen.');return;}const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;a.click();window.setTimeout(()=>URL.revokeObjectURL(u),10000)},'image/png')}
 async function poster(){
  const source=qr.current?.querySelector('canvas');if(!source)throw new Error('QR no disponible.');
  const c=document.createElement('canvas');c.width=format==='A4'?2480:1748;c.height=format==='A4'?3508:2480;
  const ctx=c.getContext('2d');if(!ctx)throw new Error('No se pudo crear el cartel.');ctx.scale(c.width/1000,c.height/1414);ctx.fillStyle=bg;ctx.fillRect(0,0,1000,1414);ctx.textAlign='center';ctx.textBaseline='middle';
  const text=(s:string,y:number,size:number,color=fg,bold=false)=>{ctx.fillStyle=color;ctx.font=`${bold?'bold ':''}${size}px Arial`;ctx.fillText(s,500,y,900)};
  text('FidelizaPRO',85,64,'#14B8A6',true);text('Tu fidelidad tiene recompensa',150,30);
  if(showLogo&&logoUrl){const img=new Image();img.crossOrigin='anonymous';await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('No se pudo cargar el logo. Actualiza la vista.'));img.src=logoUrl});const scale=Math.min(170/img.width,170/img.height);ctx.drawImage(img,500-img.width*scale/2,255-img.height*scale/2,img.width*scale,img.height*scale)}
  text(name,380,48,fg,true);text('¡Cada compra te acerca',465,48,fg,true);text('a una recompensa!',525,48,fg,true);text('Escanea, regístrate y disfruta tus beneficios.',590,29);
  ctx.fillStyle='#FFFFFF';ctx.fillRect(240,640,520,550);ctx.imageSmoothingEnabled=false;ctx.drawImage(source,260,650,480,480);text('ESCANEA AQUÍ',1155,32,'#111827',true);
  text('Acumula puntos · Gana premios · Disfruta beneficios',1240,29,'#14B8A6',true);text('Tu tarjeta digital, siempre contigo.',1310,29);text('Powered by FidelizaPRO',1370,24,'#14B8A6');return c;
 }
 async function exportPoster(print:boolean){if(lock.current)return;lock.current=true;setBusy(true);setMessage('');const popup=print?window.open('','_blank'):null;try{if(print&&!popup)throw new Error('Permite ventanas emergentes para imprimir.');const c=await poster();if(!print){download(c,`FidelizaPRO-${businessId}-${format}.png`);return;}if(popup){const d=popup.document;d.title='Cartel FidelizaPRO';const style=d.createElement('style');style.textContent=`@page {size:${format} portrait;margin:0} body{margin:0} img{display:block;width:100%;height:auto}`;d.head.appendChild(style);const img=d.createElement('img');img.onload=()=>{popup.focus();popup.print()};img.src=c.toDataURL('image/png');d.body.appendChild(img)}}catch(e){popup?.close();setMessage(e instanceof Error?e.message:'No se pudo generar el cartel.')}finally{lock.current=false;setBusy(false)}}
 const button={padding:12,border:'1px solid #52525B',borderRadius:8,background:'#18181B',color:'#fff',cursor:'pointer'};
 return <section style={{display:'grid',gap:14}}><h2>Mi QR comercial</h2><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" style={button} onClick={()=>setDark(true)}>Oscuro</button><button type="button" style={button} onClick={()=>setDark(false)}>Claro</button><select aria-label="Formato de impresión" value={format} onChange={e=>setFormat(e.target.value==='A5'?'A5':'A4')} style={button}><option>A4</option><option>A5</option></select></div>
 <div style={{background:bg,color:fg,padding:24,borderRadius:20,textAlign:'center',maxWidth:520,width:'100%',boxSizing:'border-box',margin:'auto'}}><h2 style={{color:'#14B8A6',margin:0}}>FidelizaPRO</h2><p>Tu fidelidad tiene recompensa</p>{showLogo&&logoUrl?<img src={logoUrl} alt="Logo del negocio" style={{width:90,height:90,objectFit:'contain',borderRadius:'50%'}}/>:null}<h2>{name}</h2><h2>¡Cada compra te acerca a una recompensa!</h2><p>Escanea, regístrate y comienza a disfrutar de tus beneficios.</p><div style={{background:'#fff',color:'#111827',padding:12,borderRadius:12,display:'inline-block',maxWidth:'100%'}}><div ref={qr}><QRCodeCanvas value={url} size={1024} level="M" marginSize={4} style={{width:'100%',maxWidth:220,height:'auto'}}/></div><strong>ESCANEA AQUÍ</strong></div><p style={{color:dark?'#14B8A6':'#0F766E'}}>Acumula puntos · Gana premios · Disfruta beneficios</p><p>Tu tarjeta digital, siempre contigo.</p><small>Powered by FidelizaPRO</small></div>
 <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" style={button} onClick={onUploadLogo}>Subir o elegir logo</button><button type="button" style={button} onClick={()=>setShowLogo(v=>!v)}>{showLogo?'Quitar logo del cartel':'Mostrar logo'}</button></div>
 <input aria-label="Enlace público" readOnly value={url} style={{...button,width:'100%',boxSizing:'border-box'}}/><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" style={button} onClick={async()=>{try{await navigator.clipboard.writeText(url);setMessage('Enlace copiado.')}catch{setMessage('Selecciona y copia el enlace manualmente.')}}}>Copiar enlace</button><a style={button} href={`https://wa.me/?text=${encodeURIComponent(name+' — '+url)}`} target="_blank" rel="noopener noreferrer">Compartir por WhatsApp</a><button type="button" style={button} onClick={()=>{const c=qr.current?.querySelector('canvas');if(c)download(c,`QR-${businessId}.png`)}}>Descargar QR</button><button type="button" style={button} disabled={busy} onClick={()=>void exportPoster(false)}>Descargar cartel</button><button type="button" style={button} disabled={busy} onClick={()=>void exportPoster(true)}>Imprimir cartel</button></div><p role="status">{message}</p></section>;
}
