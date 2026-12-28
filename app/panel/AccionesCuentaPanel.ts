
"use server";
// FidelizaPRO | Orden 8.5.1.1 | app/panel/AccionesCuentaPanel.ts
import { createClient } from "@/lib/supabase/server";

const CLAVES = [
  "clientes","registro","compras","canjes","reversion","programas","agenda",
  "estadisticas","exportar","negocio","crm","contactos","cumpleanos",
  "inactivos","referidos","accesos_clientes","historial"
] as const;

export type PermisoEquipo = typeof CLAVES[number];
export type PermisosEquipo = Record<PermisoEquipo,boolean>;
export type RolCuentaPanel = "owner"|"admin"|"employee";
export type ModoCuentaPanel = "propietario"|"legado"|"individual";
export type NegocioCuentaPanel = {
  id:string;
  nombre:string;
  rol:RolCuentaPanel;
  logo:string|null;
  modo:ModoCuentaPanel;
  permisos:PermisosEquipo|null;
  enforcement:boolean|null;
};

export type CuentaPanel = {
  usuario:{id:string;nombre:string;correo:string};
  negocio:NegocioCuentaPanel|null;
  negocios:NegocioCuentaPanel[];
  estado:"unico"|"varios"|"sin-negocio"|"no-disponible";
};

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Obj=Record<string,unknown>;

const record=(v:unknown):Obj =>
  v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Obj:{};

function texto(valor:unknown,maximo:number){
  return typeof valor==="string"?valor.trim().slice(0,maximo):"";
}

function rolValido(v:unknown):v is RolCuentaPanel{
  return v==="owner"||v==="admin"||v==="employee";
}

function uuid(v:unknown):v is string{
  return typeof v==="string"&&UUID.test(v);
}

function interpretarAcceso(raw:unknown,id:string,rol:RolCuentaPanel){
  const d=record(raw);

  if(
    d.business_id!==id||
    d.role!==rol||
    typeof d.enforcement_enabled!=="boolean"
  ){
    return null;
  }

  const p=record(d.permissions);

  if(!CLAVES.every(k=>typeof p[k]==="boolean"))return null;

  const permisos=Object.fromEntries(
    CLAVES.map(k=>[k,p[k]])
  ) as PermisosEquipo;

  return {
    enforcement:d.enforcement_enabled,
    permisos
  };
}

async function leerCuentaPanel():Promise<CuentaPanel|null>{
  const supabase=await createClient();

  const {
    data:{user},
    error:authError
  }=await supabase.auth.getUser();

  if(authError||!user)return null;

  const correo=texto(user.email,254);

  const usuario={
    id:user.id,
    nombre:texto(user.user_metadata?.full_name,120)
      ||texto(user.user_metadata?.name,120)
      ||correo.split("@")[0].slice(0,120),
    correo
  };

  const base:CuentaPanel={
    usuario,
    negocio:null,
    negocios:[],
    estado:"no-disponible"
  };

  try{
    const {data:miembros,error:errorMiembros}=await supabase
      .from("business_members")
      .select("business_id,role")
      .eq("user_id",user.id)
      .eq("is_active",true)
      .in("role",["owner","admin","employee"]);

    if(errorMiembros||!Array.isArray(miembros))return base;

    const roles=new Map<string,RolCuentaPanel>();
    const ambiguos=new Set<string>();

    for(const m of miembros){
      if(!uuid(m.business_id)||!rolValido(m.role))return base;

      const anterior=roles.get(m.business_id);

      if(anterior&&anterior!==m.role){
        ambiguos.add(m.business_id);
      }

      roles.set(m.business_id,m.role);
    }

    for(const id of ambiguos)roles.delete(id);

    const ids=[...roles.keys()];

    if(!ids.length){
      return {
        ...base,
        estado:ambiguos.size?"no-disponible":"sin-negocio"
      };
    }

    // RLS permanece activa. No se usa una clave de servicio.
    const {data:negocios,error:errorNegocios}=await supabase
      .from("businesses")
      .select("id,name,logo_url,owner_id")
      .in("id",ids)
      .eq("active",true)
      .order("name");

    if(errorNegocios||!Array.isArray(negocios))return base;

    const autorizados:NegocioCuentaPanel[]=[];
    const rutasLogo=new Map<string,string>();

    let fallo=ambiguos.size>0;

    // Consultas por negocio sin combinar permisos.
    for(let i=0;i<negocios.length;i+=4){
      const lote=negocios.slice(i,i+4);

      const results=await Promise.all(lote.map(async n=>{

        if(
          !uuid(n.id)||
          !roles.has(n.id)||
          !uuid(n.owner_id)
        ){
          return {
            negocio:null,
            error:true,
            ruta:null
          };
        }

        const rol=roles.get(n.id)!;

        const propietarioReal=
          rol==="owner"&&n.owner_id===user.id;

        if(
          (rol==="owner"&&!propietarioReal)||
          (rol!=="owner"&&n.owner_id===user.id)
        ){
          return {
            negocio:null,
            error:true,
            ruta:null
          };
        }

        let acceso:ReturnType<typeof interpretarAcceso>=null;

        try{
          const r=await supabase.rpc(
            "fp_team_my_access",
            {p_business:n.id}
          );

          if(!r.error){
            acceso=interpretarAcceso(r.data,n.id,rol);
          }

        }catch{
          // Un error no concede permisos individuales.
        }

        let modo:ModoCuentaPanel;

        if(propietarioReal){

          // Propietario confirmado por membresia y titularidad.
          modo="propietario";

        }else{

          if(!acceso){
            return {
              negocio:null,
              error:true,
              ruta:null
            };
          }

          if(!acceso.enforcement){

            // Conservar exclusivamente al administrador legado.
            if(rol!=="admin"){
              return {
                negocio:null,
                error:false,
                ruta:null
              };
            }

            modo="legado";

          }else{

            if(!CLAVES.some(k=>acceso!.permisos[k]===true)){
              return {
                negocio:null,
                error:false,
                ruta:null
              };
            }

            modo="individual";
          }
        }

        const negocio:NegocioCuentaPanel={
          id:n.id,
          nombre:texto(n.name,120),
          rol,
          logo:null,
          modo,
          permisos:modo==="legado"
            ?null
            :acceso?.permisos??null,
          enforcement:acceso?.enforcement??null
        };

        const ruta=typeof n.logo_url==="string"
          ?n.logo_url
          :null;

        return {
          negocio,
          error:false,
          ruta
        };
      }));

      for(const r of results){

        if(r.error)fallo=true;

        if(!r.negocio)continue;

        autorizados.push(r.negocio);

        if(r.ruta){
          rutasLogo.set(r.negocio.id,r.ruta);
        }
      }
    }

    // No publicar una lista parcial como cambio de rol.
    if(fallo)return base;

    if(!autorizados.length){
      return {
        ...base,
        estado:"sin-negocio"
      };
    }

    // No asignar una marca o un rol arbitrario.
    if(autorizados.length!==1){
      return {
        ...base,
        negocios:autorizados,
        estado:"varios"
      };
    }

    let negocio=autorizados[0];

    const ruta=rutasLogo.get(negocio.id);
    const prefijo=negocio.id+"/logos/";

    if(
      ruta&&
      ruta.startsWith(prefijo)&&
      /^[0-9a-f-]{36}\.webp$/.test(ruta.slice(prefijo.length))&&
      (
        negocio.modo!=="individual"||
        negocio.permisos?.negocio===true
      )
    ){
      try{
        const {data,error}=await supabase.storage
          .from("business-brand-images")
          .createSignedUrl(ruta,300);

        if(!error&&typeof data?.signedUrl==="string"){
          negocio={
            ...negocio,
            logo:data.signedUrl
          };
        }

      }catch{
        // La falta de logo nunca cambia el rol.
      }
    }

    return {
      usuario,
      negocio,
      negocios:[negocio],
      estado:"unico"
    };

  }catch{
    return base;
  }
}

// Cada intento verifica nuevamente la sesion y sus permisos.
// No reutilizar permisos anteriores ni conceder privilegios
// basados solamente en el estado de la interfaz.
export async function consultarCuentaPanel():Promise<CuentaPanel|null>{

  const pausas=[0,300,900];

  let ultima:CuentaPanel|null=null;

  for(const pausa of pausas){

    if(pausa){
      await new Promise<void>(
        resolver=>setTimeout(resolver,pausa)
      );
    }

    try{
      ultima=await leerCuentaPanel();
    }catch{
      ultima=null;
    }

    if(
      ultima?.estado==="unico"||
      ultima?.estado==="varios"
    ){
      return ultima;
    }
  }

  return ultima;
}
