import { Buffer } from "node:buffer";
import { deflateRawSync } from "node:zlib";
import { createClient } from "@/lib/supabase/server";
import { normalizarTelefono } from "@/lib/telefonia";

// FidelizaPRO | NEG-35.2.3.1
// Archivo: app/api/respaldo-contactos/route.ts
// Generador protegido XLSX/VCF. Requiere RPC de NEG-35.2.2.3.
// No instala dependencias, no usa service_role, no guarda archivos en servidor,
// no envia WhatsApp y no importa contactos sin la intervencion del usuario.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const MAX_BODY = 4096;
const MAX_ROWS = 10000;
const MAX_FILE = 4 * 1024 * 1024;
const MAX_XML = 32 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FINGERPRINT = /^[0-9a-f]{64}$/;
const E164 = /^\+[1-9][0-9]{6,14}$/;
const LANGS = ["ES","EN","PT","FR","IT"] as const;
type Lang = typeof LANGS[number];
type Format = "xlsx" | "vcf";
type Mode = "individual" | "masivo";
type Input = {
  negocioId: string; usuarioEsperadoId: string; idioma: Lang; modo: Mode;
  formato: Format; clienteId?: string; solicitudId?: string;
};
type Contact = { customer_id: string; full_name: string | null; phone_raw: string | null; email: string | null };
type PhoneStatus = "valid" | "review" | "missing";
type Phone = { status: PhoneStatus; international: string | null };
type PreparedContact = Contact & { phone: Phone; displayName: string };
type Counts = { valid: number; review: number; missing: number };
type TextKey = keyof typeof TEXT;
type T = (key: TextKey) => string;

const TEXT = {
  title: ["Respaldo de contactos","Contact backup","Backup de contatos","Sauvegarde des contacts","Backup contatti"],
  sheet: ["Contactos","Contacts","Contatos","Contacts","Contatti"],
  name: ["Nombre del cliente","Customer name","Nome do cliente","Nom du client","Nome cliente"],
  display: ["Nombre en agenda","Contact display name","Nome na agenda","Nom dans les contacts","Nome in rubrica"],
  phone: ["Teléfono / WhatsApp internacional","International phone / WhatsApp","Telefone / WhatsApp internacional","Téléphone / WhatsApp international","Telefono / WhatsApp internazionale"],
  original: ["Teléfono registrado (original)","Stored phone (original)","Telefone cadastrado (original)","Téléphone enregistré (original)","Telefono registrato (originale)"],
  email: ["Correo electrónico","Email","E-mail","E-mail","E-mail"],
  state: ["Estado del teléfono","Phone status","Estado do telefone","État du téléphone","Stato del telefono"],
  label: ["Cliente","Customer","Cliente","Client","Cliente"],
  unnamed: ["Cliente sin nombre","Unnamed customer","Cliente sem nome","Client sans nom","Cliente senza nome"],
  valid: ["Formato validado","Format validated","Formato validado","Format validé","Formato verificato"],
  review: ["Revisar número","Review number","Revisar número","Numéro à vérifier","Numero da verificare"],
  missing: ["Sin teléfono","No phone","Sem telefone","Sans téléphone","Senza telefono"],
  reviewNote: [
    "Teléfono no incluido: requiere revisión en FidelizaPRO.",
    "Phone omitted: review it in FidelizaPRO.",
    "Telefone não incluído: precisa de revisão no FidelizaPRO.",
    "Téléphone non inclus : à vérifier dans FidelizaPRO.",
    "Telefono non incluso: da verificare in FidelizaPRO."
  ],
  emailNote: [
    "Correo no incluido: requiere revisión en FidelizaPRO.",
    "Email omitted: review it in FidelizaPRO.",
    "E-mail não incluído: precisa de revisão no FidelizaPRO.",
    "E-mail non inclus : à vérifier dans FidelizaPRO.",
    "E-mail non inclusa: da verificare in FidelizaPRO."
  ],
  total: ["Contactos","Contacts","Contatos","Contacts","Contatti"],
  generated: ["Fecha del respaldo","Backup date","Data do backup","Date de sauvegarde","Data del backup"],
  confidential: [
    "Datos privados del negocio. Los teléfonos con indicativo dudoso quedan en la columna original; revisarlos antes de contactar.",
    "Private business data. Uncertain phone codes are retained in the original column; review before contacting.",
    "Dados privados da empresa. Telefones com indicativo duvidoso ficam na coluna original; revise antes de contatar.",
    "Données privées de l’entreprise. Les numéros incertains sont conservés dans la colonne d’origine ; vérifiez-les avant tout contact.",
    "Dati privati dell’attività. I numeri dubbi restano nella colonna originale; verificarli prima del contatto."
  ],
} as const;

const PRIVATE_HEADERS: Record<string,string> = {
  "Cache-Control":"private, no-store, max-age=0",
  "Pragma":"no-cache",
  "X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer",
  "Vary":"Cookie",
};
const MIME: Record<Format,string> = {
  xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  vcf:"text/vcard; charset=utf-8",
};
class RequestError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}
function errorResponse(status:number,code:string) {
  return new Response(JSON.stringify({ok:false,error:code}),{
    status,headers:{...PRIVATE_HEADERS,"Content-Type":"application/json; charset=utf-8"},
  });
}
function record(x:unknown):x is Record<string,unknown>{
  return typeof x==="object"&&x!==null&&!Array.isArray(x);
}
function uuid(x:unknown):x is string{return typeof x==="string"&&UUID.test(x);}
function language(x:unknown):x is Lang{return typeof x==="string"&&(LANGS as readonly string[]).includes(x);}
function count(x:unknown):x is number{return typeof x==="number"&&Number.isInteger(x)&&x>=0&&x<=MAX_ROWS;}
function stringOrNull(x:unknown):x is string|null{return x===null||typeof x==="string";}
function parseTimestamp(value:unknown):string{
  if(typeof value!=="string"||!Number.isFinite(Date.parse(value)))throw new RequestError(502,"INVALID_EXPORT_DATA");
  return new Date(value).toISOString();
}
function safeBusiness(value:unknown):string{
  if(typeof value!=="string"||!value.trim()||value.length>32767)
    throw new RequestError(502,"INVALID_EXPORT_DATA");
  return value;
}
function safeCountry(value:unknown):string|null{
  if(value===null||value==="")return null;
  if(typeof value==="string"&&/^[A-Za-z]{2}$/.test(value))return value.toUpperCase();
  // No inventar el indicativo cuando no se reconoce el pais del negocio.
  return null;
}
function readContact(value:unknown):Contact{
  if(!record(value)||!uuid(value.customer_id)||!stringOrNull(value.full_name)
      ||!stringOrNull(value.phone_raw)||!stringOrNull(value.email))
    throw new RequestError(502,"INVALID_EXPORT_DATA");
  return {customer_id:value.customer_id.toLowerCase(),full_name:value.full_name,phone_raw:value.phone_raw,email:value.email};
}
function translator(lang:Lang):T{
  const i=LANGS.indexOf(lang);
  return key=>TEXT[key][i];
}

async function requestData(request:Request):Promise<Input>{
  const origin=request.headers.get("origin");
  if((origin!==null&&origin!==new URL(request.url).origin)
     ||request.headers.get("sec-fetch-site")==="cross-site")
    throw new RequestError(403,"ORIGIN_DENIED");
  if((request.headers.get("content-type")??"").split(";")[0].trim().toLowerCase()!=="application/json")
    throw new RequestError(415,"JSON_REQUIRED");
  const length=request.headers.get("content-length");
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY))
    throw new RequestError(413,"REQUEST_TOO_LARGE");
  if(!request.body)throw new RequestError(400,"INVALID_REQUEST");
  const reader=request.body.getReader();
  const chunks:Uint8Array[]=[];
  let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>MAX_BODY){await reader.cancel().catch(()=>{});throw new RequestError(413,"REQUEST_TOO_LARGE");}
      chunks.push(value);
    }
  }finally{reader.releaseLock();}
  let body:unknown;
  try{body=JSON.parse(Buffer.concat(chunks).toString("utf8"));}
  catch{throw new RequestError(400,"INVALID_REQUEST");}
  if(!record(body)||!uuid(body.negocioId)||!uuid(body.usuarioEsperadoId)||!language(body.idioma)
      ||(body.modo!=="individual"&&body.modo!=="masivo")||(body.formato!=="xlsx"&&body.formato!=="vcf"))
    throw new RequestError(400,"INVALID_REQUEST");
  const common=["negocioId","usuarioEsperadoId","idioma","modo","formato"];
  const permitted=new Set([...common,body.modo==="individual"?"clienteId":"solicitudId"]);
  if(Object.keys(body).some(k=>!permitted.has(k)))throw new RequestError(400,"INVALID_REQUEST");
  if(body.modo==="individual"){
    if(body.formato!=="vcf"||!uuid(body.clienteId))throw new RequestError(400,"INVALID_REQUEST");
    return {negocioId:body.negocioId.toLowerCase(),usuarioEsperadoId:body.usuarioEsperadoId.toLowerCase(),idioma:body.idioma,
      modo:"individual",formato:"vcf",clienteId:body.clienteId.toLowerCase()};
  }
  if(!uuid(body.solicitudId))throw new RequestError(400,"INVALID_REQUEST");
  return {negocioId:body.negocioId.toLowerCase(),usuarioEsperadoId:body.usuarioEsperadoId.toLowerCase(),idioma:body.idioma,
    modo:"masivo",formato:body.formato,solicitudId:body.solicitudId.toLowerCase()};
}

// MISMA normalizacion que el registro y el CRM.
// Los registros recientes conservan el prefijo, aunque no incluyan "+".
// Los antiguos pueden ser ambiguos. Nunca escoger entre DOS numeros
// validos distintos; no anteponer +57 ni usar el idioma como pais.
function phoneFor(rawValue:string|null,country:string|null):Phone{
  const raw=(rawValue??"").trim();
  if(!raw)return {status:"missing",international:null};
  if(raw.length>60||!/^[+0-9 ().-]+$/.test(raw))
    return {status:"review",international:null};
  if(raw.includes("+")&&!raw.startsWith("+"))return {status:"review",international:null};
  if((raw.match(/\+/g)??[]).length>1)return {status:"review",international:null};
  const evaluate=(text:string,region:string|null):string|null=>{
    const parsed=normalizarTelefono(text,region);
    if(!parsed.valido||typeof parsed.whatsapp!=="string")return null;
    const international="+"+parsed.whatsapp;
    return E164.test(international)?international:null;
  };
  try{
    let result:string|null;
    if(raw.startsWith("+")||raw.startsWith("00"))result=evaluate(raw,null);
    else{
      // Sin pais y sin prefijo explicito, un numero legado es ambiguo.
      if(!country)return {status:"review",international:null};
      const digits=raw.replace(/[^0-9]/g,"");
      const international=evaluate("+"+digits,null);
      const local=country?evaluate(raw,country):null;
      if(local&&international&&local!==international)return {status:"review",international:null};
      result=international??local;
    }
    return result?{status:"valid",international:result}:{status:"review",international:null};
  }catch{return {status:"review",international:null};}
}
function preparedContacts(contacts:Contact[],country:string|null,business:string,t:T){
  if(contacts.length>MAX_ROWS)throw new RequestError(413,"EXPORT_TOO_LARGE");
  const ids=new Set<string>();
  const counts:Counts={valid:0,review:0,missing:0};
  const rows=contacts.map(c=>{
    if(ids.has(c.customer_id))throw new RequestError(502,"INVALID_EXPORT_DATA");
    ids.add(c.customer_id);
    const phone=phoneFor(c.phone_raw,country);
    counts[phone.status]++;
    const name=c.full_name?.trim()||t("unnamed");
    return {...c,phone,displayName:name+" - "+t("label")+" "+business} satisfies PreparedContact;
  });
  if(counts.valid+counts.review+counts.missing!==rows.length)throw new RequestError(502,"INVALID_EXPORT_DATA");
  return {rows,counts};
}

// XLSX: todas las celdas de clientes son TEXTO (inlineStr). Se conservan
// ceros, +, tildes y valores originales; nunca se evalua una formula.
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const SS="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG="http://schemas.openxmlformats.org/package/2006/relationships";
function escXml(s:string){
  if(s.length>32767)throw new RequestError(422,"EXPORT_CELL_TOO_LARGE");
  return Array.from(s).map(ch=>{
    const cp=ch.codePointAt(0)!;
    return cp===9||cp===10||cp===13||(cp>=32&&cp<=0xd7ff)||(cp>=0xe000&&cp<=0xfffd)
      ||(cp>=0x10000&&cp<=0x10ffff)?ch:"\ufffd";
  }).join("").replace(/_x([0-9a-f]{4})_/gi,"_x005F_x$1_")
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;").replace(/'/g,"&apos;");
}
function column(i:number){return String.fromCharCode(65+i);}
function xrow(n:number,values:(string|null)[],styles:number[],height:number){
  return `<row r="${n}" ht="${height}" customHeight="1">${values.map((value,i)=>
    value===null?`<c r="${column(i)}${n}" s="${styles[i]??4}"/>`:
      `<c r="${column(i)}${n}" s="${styles[i]??4}" t="inlineStr"><is><t xml:space="preserve">${escXml(value)}</t></is></c>`
    ).join("")}</row>`;
}
function sheetXml(rows:PreparedContact[],business:string,localDate:string,counts:Counts,t:T){
  const last=5+rows.length;
  const titles=[t("title")+" | "+business,
    t("generated")+": "+localDate+"  ·  "+t("total")+": "+rows.length+"  ·  "+t("valid")+": "+counts.valid+"  ·  "+t("review")+": "+counts.review+"  ·  "+t("missing")+": "+counts.missing,
    t("confidential"),""];
  const widths=[31,43,31,29,36,24];
  return XML+`<worksheet xmlns="${SS}" xmlns:r="${REL}">
  <dimension ref="A1:F${last}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="5" topLeftCell="A6" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A6" sqref="A6"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="21"/><cols>${widths.map((n,i)=>`<col min="${i+1}" max="${i+1}" width="${n}" customWidth="1"/>`).join("")}</cols>
  <sheetData>${titles.map((v,i)=>xrow(i+1,[v,null,null,null,null,null],Array(6).fill(i===0?1:2),i===0?32:i===2?31:23)).join("")}
  ${xrow(5,[t("name"),t("display"),t("phone"),t("original"),t("email"),t("state")],Array(6).fill(3),35)}
  ${rows.map((c,i)=>xrow(i+6,[c.full_name,c.displayName,c.phone.international,c.phone_raw,c.email,t(c.phone.status)],[4,4,4,4,4,c.phone.status==="valid"?5:c.phone.status==="review"?6:4],26)).join("")}</sheetData>
  ${rows.length?`<autoFilter ref="A5:F${last}"/>`:""}
  <mergeCells count="4"><mergeCell ref="A1:F1"/><mergeCell ref="A2:F2"/><mergeCell ref="A3:F3"/><mergeCell ref="A4:F4"/></mergeCells></worksheet>`;
}
function stylesXml(){
  const font=(color:string,size:number,bold=false)=>`<font>${bold?"<b/>":""}<sz val="${size}"/><color rgb="FF${color}"/><name val="Calibri"/><family val="2"/></font>`;
  const fill=(color:string)=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf=(fontId:number,fillId:number,borderId:number,wrap=true)=>
    `<xf numFmtId="49" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="${wrap?1:0}"/></xf>`;
  return XML+`<styleSheet xmlns="${SS}"><fonts count="5">${font("111827",11)}${font("FFFFFF",17,true)}${font("FFFFFF",11,true)}${font("0F766E",11,true)}${font("92400E",11,true)}</fonts>
  <fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("111827")}${fill("2563EB")}${fill("E6F7F4")}${fill("DCFCE7")}${fill("FEF3C7")}</fills>
  <borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="hair"><color rgb="FFD9E2EC"/></bottom><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="7">${xf(0,0,0)}${xf(1,2,0)}${xf(0,4,0)}${xf(2,3,0)}${xf(0,0,1)}${xf(3,5,1)}${xf(4,6,1)}</cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}
const CRC_TABLE=Uint32Array.from({length:256},(_,i)=>{
  let c=i;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;
});
function crc32(data:Buffer){
  let c=0xffffffff;for(const b of data)c=(c>>>8)^CRC_TABLE[(c^b)&255];return(c^0xffffffff)>>>0;
}
function zip(entries:{name:string;xml:string}[]):Buffer{
  const locals:Buffer[]=[],central:Buffer[]=[];
  let offset=0,centralSize=0,uncompressed=0;
  for(const item of entries){
    const name=Buffer.from(item.name,"utf8"),raw=Buffer.from(item.xml,"utf8");
    uncompressed+=raw.length;
    if(uncompressed>MAX_XML)throw new RequestError(413,"EXPORT_TOO_LARGE");
    const data=deflateRawSync(raw,{level:6}),crc=crc32(raw);
    const local=Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(8,8);
    local.writeUInt16LE(0x21,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(data.length,18);
    local.writeUInt32LE(raw.length,22);local.writeUInt16LE(name.length,26);
    const dir=Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50,0);dir.writeUInt16LE(20,4);dir.writeUInt16LE(20,6);
    dir.writeUInt16LE(0x800,8);dir.writeUInt16LE(8,10);dir.writeUInt16LE(0x21,14);
    dir.writeUInt32LE(crc,16);dir.writeUInt32LE(data.length,20);dir.writeUInt32LE(raw.length,24);
    dir.writeUInt16LE(name.length,28);dir.writeUInt32LE(offset,42);
    locals.push(local,name,data);central.push(dir,name);
    offset+=local.length+name.length+data.length;centralSize+=dir.length+name.length;
    if(offset+centralSize+22>MAX_FILE)throw new RequestError(413,"EXPORT_TOO_LARGE");
  }
  const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);
  end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);
  end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...locals,...central,end],offset+centralSize+end.length);
}
function workbook(rows:PreparedContact[],business:string,date:string,counts:Counts,t:T){
  const types="http://schemas.openxmlformats.org/package/2006/content-types";
  const base="application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zip([
    {name:"[Content_Types].xml",xml:XML+`<Types xmlns="${types}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${base}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${base}.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${base}.worksheet+xml"/></Types>`},
    {name:"_rels/.rels",xml:XML+`<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:"xl/workbook.xml",xml:XML+`<workbook xmlns="${SS}" xmlns:r="${REL}"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="${escXml(t("sheet"))}" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {name:"xl/_rels/workbook.xml.rels",xml:XML+`<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`},
    {name:"xl/styles.xml",xml:stylesXml()},
    {name:"xl/worksheets/sheet1.xml",xml:sheetXml(rows,business,date,counts,t)},
  ]);
}

// VCF 3.0 UTF-8, CRLF, escaping y plegado a 75 OCTETOS sin romper Unicode.
// FN y N contienen el nombre comercial para sistemas que usan uno u otro.
// UID estable por cliente ayuda a apps que lo respetan; no garantiza dedup.
function vtext(s:string){
  return s.replace(/\r\n|\r/g,"\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"\ufffd")
    .replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
}
function folded(line:string):string{
  const chunks:string[]=[];let current="",size=0;
  for(const ch of line){
    const n=Buffer.byteLength(ch,"utf8");
    if(size+n>75){chunks.push(current);current=" ";size=1;}
    current+=ch;size+=n;
  }
  chunks.push(current);
  return chunks.join("\r\n");
}
function validEmail(email:string|null):string|null{
  const value=(email??"").trim();
  return value.length<=254&&/^[^\s@;,:<>\x00-\x1f\x7f]+@[^\s@;,:<>\x00-\x1f\x7f]+\.[^\s@;,:<>\x00-\x1f\x7f]+$/.test(value)?value:null;
}
function cardText(row:PreparedContact,business:string,t:T){
  const name=vtext(row.displayName);
  const lines=["BEGIN:VCARD","VERSION:3.0","FN:"+name,"N:;"+name+";;;",
    "ORG:"+vtext(business),"UID:urn:uuid:"+row.customer_id];
  const notes:string[]=[];
  if(row.phone.international)lines.push("TEL;TYPE=VOICE:"+row.phone.international);
  else if(row.phone.status==="review")notes.push(t("reviewNote"));
  if(row.email){
    const email=validEmail(row.email);
    if(email)lines.push("EMAIL;TYPE=INTERNET:"+vtext(email));
    else notes.push(t("emailNote"));
  }
  if(notes.length)lines.push("NOTE:"+vtext(notes.join(" ")));
  lines.push("END:VCARD");
  return lines.map(folded).join("\r\n")+"\r\n";
}
function vcard(rows:PreparedContact[],business:string,t:T){
  if(rows.length===0)throw new RequestError(422,"NO_CONTACTS");
  const parts:Buffer[]=[];let bytes=0;
  for(const row of rows){
    const part=Buffer.from(cardText(row,business,t),"utf8");bytes+=part.length;
    if(bytes>MAX_FILE)throw new RequestError(413,"EXPORT_TOO_LARGE");
    parts.push(part);
  }
  return Buffer.concat(parts,bytes);
}
function localDate(timestamp:string,zone:unknown):string{
  if(typeof zone!=="string"||!zone)throw new RequestError(502,"INVALID_BUSINESS_TIME_ZONE");
  try{
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(timestamp));
    const at=(type:string)=>parts.find(p=>p.type===type)?.value??"";
    const value=at("year")+"-"+at("month")+"-"+at("day");
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error();
    return value;
  }catch{throw new RequestError(502,"INVALID_BUSINESS_TIME_ZONE");}
}
function rpcFailure(error:unknown):never{
  const code=record(error)&&typeof error.code==="string"?error.code:"";
  if(code==="42501"||code==="PGRST301"||code==="PGRST302")throw new RequestError(403,"ACCESS_DENIED");
  if(code==="54000")throw new RequestError(413,"EXPORT_TOO_LARGE");
  if(code==="40001"||code==="22023")throw new RequestError(409,"EXPORT_REQUEST_CHANGED");
  // No mostrar ni registrar mensajes internos, nombres, telefonos o payloads.
  throw new RequestError(502,"EXPORT_UNAVAILABLE");
}

export async function POST(request:Request):Promise<Response>{
  try{
    const input=await requestData(request);
    const supabase=await createClient();
    const assertSession=async()=>{
      const {data:{user},error}=await supabase.auth.getUser();
      if(error||!user||user.id!==input.usuarioEsperadoId)
        throw new RequestError(401,"SESSION_REQUIRED");
    };
    await assertSession();
    const identity={p_business_id:input.negocioId,p_expected_user_id:input.usuarioEsperadoId};
    const t=translator(input.idioma);
    let bytes:Buffer,counts:Counts,contactsCount:number,filename:string;
    let generatedAt:string|null=null;
    if(input.modo==="individual"){
      const args={...identity,p_customer_id:input.clienteId!};
      const result=await supabase.rpc("fp_contactos_tarjeta",args);
      if(result.error)rpcFailure(result.error);
      const data:unknown=result.data;
      if(!record(data)||data.ok!==true||data.format!=="vcf"||data.mode!=="individual"
        ||data.import_confirmation_required!==true)
        throw new RequestError(502,"INVALID_EXPORT_DATA");
      const contact=readContact(data.contact);
      if(contact.customer_id!==input.clienteId)throw new RequestError(502,"INVALID_EXPORT_DATA");
      const business=safeBusiness(data.business_name),country=safeCountry(data.business_country);
      const prepared=preparedContacts([contact],country,business,t);
      counts=prepared.counts;contactsCount=1;
      // No crear una tarjeta individual incorrecta. En masivo se conserva
      // el cliente (incluso si no tiene telefono) y se omite el numero dudoso.
      if(counts.valid!==1)throw new RequestError(422,counts.missing?"PHONE_MISSING":"PHONE_REVIEW_REQUIRED");
      bytes=vcard(prepared.rows,business,t);
      filename="FidelizaPRO-Contacto.vcf";
      // Verificar sesion, licencia y que el cliente no cambio mientras se preparo.
      await assertSession();
      const latest=await supabase.rpc("fp_contactos_tarjeta",args);
      if(latest.error)rpcFailure(latest.error);
      const current:unknown=latest.data;
      if(!record(current)||current.ok!==true||current.mode!=="individual"||current.format!=="vcf"
        ||JSON.stringify(readContact(current.contact))!==JSON.stringify(contact)
        ||safeBusiness(current.business_name)!==business||safeCountry(current.business_country)!==country)
        throw new RequestError(409,"EXPORT_REQUEST_CHANGED");
    }else{
      // La RPC aplica los limites anuales/vitalicios con la membresia REAL.
      const args={...identity,p_request_id:input.solicitudId!,p_format:input.formato};
      const result=await supabase.rpc("fp_contactos_preparar_exportacion",args);
      if(result.error)rpcFailure(result.error);
      const data:unknown=result.data;
      if(!record(data)||data.ok!==true||data.status!=="prepared"||data.format!==input.formato
        ||data.request_id!==input.solicitudId||!uuid(data.export_id)
        ||(data.plan!=="annual"&&data.plan!=="lifetime")
        ||data.source!=="customers"||!count(data.contact_count)||!Array.isArray(data.contacts)
        ||data.contacts.length!==data.contact_count||typeof data.snapshot_token!=="string"
        ||!FINGERPRINT.test(data.snapshot_token))
        throw new RequestError(502,"INVALID_EXPORT_DATA");
      const business=safeBusiness(data.business_name),country=safeCountry(data.business_country);
      const requested=parseTimestamp(data.requested_at),date=localDate(requested,data.time_zone);
      const prepared=preparedContacts(data.contacts.map(readContact),country,business,t);
      counts=prepared.counts;contactsCount=prepared.rows.length;
      bytes=input.formato==="xlsx"?workbook(prepared.rows,business,date,counts,t):vcard(prepared.rows,business,t);
      if(!bytes.length||bytes.length>MAX_FILE)throw new RequestError(413,"EXPORT_TOO_LARGE");
      filename=`FidelizaPRO-Contactos-${date}.${input.formato}`;
      await assertSession();
      // Registra la generacion SOLO despues de construir el archivo completo.
      // Revalida membresia, negocio, actor, solicitud y datos de la instantanea.
      const confirmed=await supabase.rpc("fp_contactos_confirmar_exportacion",{
        ...args,p_snapshot_token:data.snapshot_token,p_contact_count:contactsCount,p_file_bytes:bytes.length,
        p_phone_valid_count:counts.valid,p_phone_review_count:counts.review,p_phone_missing_count:counts.missing,
      });
      if(confirmed.error)rpcFailure(confirmed.error);
      const c:unknown=confirmed.data;
      if(!record(c)||c.ok!==true||c.status!=="generated"||c.export_id!==data.export_id
        ||c.format!==input.formato||c.contact_count!==contactsCount||c.file_bytes!==bytes.length
        ||c.phone_valid_count!==counts.valid||c.phone_review_count!==counts.review||c.phone_missing_count!==counts.missing
        ||c.download_verified!==false||c.import_verified!==false)
        throw new RequestError(502,"INVALID_EXPORT_DATA");
      generatedAt=parseTimestamp(c.generated_at);
    }
    if(!bytes.length||bytes.length>MAX_FILE)throw new RequestError(413,"EXPORT_TOO_LARGE");
    return new Response(Uint8Array.from(bytes),{
      status:200,headers:{...PRIVATE_HEADERS,"Content-Type":MIME[input.formato],
        "Content-Disposition":`attachment; filename="${filename}"`,"Content-Length":String(bytes.length),
        "X-FP-Contact-Count":String(contactsCount),"X-FP-Phone-Valid":String(counts.valid),
        "X-FP-Phone-Review":String(counts.review),"X-FP-Phone-Missing":String(counts.missing),
        ...(generatedAt?{"X-FP-Generated-At":generatedAt}:{}),
      },
    });
  }catch(e){
    if(e instanceof RequestError)return errorResponse(e.status,e.code);
    return errorResponse(500,"EXPORT_UNAVAILABLE");
  }
}
