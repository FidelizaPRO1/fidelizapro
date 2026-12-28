"use server";
// FidelizaPRO | NEG-38.4.3.3.2.1 | app/panel/clientes/AccionesFichaCliente.ts
import {createClient} from "@/lib/supabase/server";
import {normalizarTelefono} from "@/lib/telefonia";
import {
  resolverContextoOperativo,
  permisoOperativo,
  type AmbitoOperativo,
  type PermisoOperativo
} from "@/lib/contexto-operativo";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const esUUID=(s:unknown):s is string=>
  typeof s==="string"&&UUID.test(s);

function ambitoValido(a:unknown):a is AmbitoOperativo{
  if(!a||typeof a!=="object"||Array.isArray(a))return false;
  const r=a as Record<string,unknown>;
  return esUUID(r.usuarioId)&&esUUID(r.negocioId);
}

function errorSeguro(code:string){
  return {data:null,error:{code}};
}

function codigo(e:unknown):string{
  if(!e||typeof e!=="object")return "ERROR_SERVIDOR";
  const c=(e as Record<string,unknown>).code;
  return typeof c==="string"&&/^[A-Z0-9_]{1,40}$/.test(c)
    ?c:"ERROR_SERVIDOR";
}

async function autorizado(
  permisos:readonly PermisoOperativo[],
  esperado?:AmbitoOperativo
){
  const supabase=await createClient();
  const acceso=await resolverContextoOperativo(
    supabase,permisos,esperado
  );
  return {supabase,acceso};
}

function fechaCivil(s:unknown):s is string{
  if(
    typeof s!=="string"||
    !/^\d{4}-\d{2}-\d{2}$/.test(s)||
    s<"1900-01-01"
  )return false;

  const d=new Date(s+"T00:00:00Z");

  return Number.isFinite(d.getTime())&&
    d.toISOString().slice(0,10)===s;
}

function hoy(zona:unknown):string|null{
  if(typeof zona!=="string"||!zona)return null;

  try{
    const p=new Intl.DateTimeFormat("en-CA",{
      timeZone:zona,
      year:"numeric",
      month:"2-digit",
      day:"2-digit",
      calendar:"gregory",
      numberingSystem:"latn"
    }).formatToParts(new Date());

    return ["year","month","day"]
      .map(k=>p.find(x=>x.type===k)?.value??"")
      .join("-");
  }catch{
    return null;
  }
}

export async function contextoRegistroCliente(){
  try{
    const {supabase,acceso}=await autorizado(["registro"]);

    if(!acceso.success)
      return {success:false as const,code:acceso.code};

    const c=acceso.contexto;

    const {data,error}=await supabase
      .from("businesses")
      .select("id,country_code,time_zone")
      .eq("id",c.negocioId)
      .eq("active",true)
      .maybeSingle();

    if(error||!data||data.id!==c.negocioId)
      return {
        success:false as const,
        code:"ERROR_SERVIDOR"
      };

    return {
      success:true as const,
      ambito:{
        usuarioId:c.usuarioId,
        negocioId:c.negocioId
      },
      pais:typeof data.country_code==="string"
        ?data.country_code:null,
      zona:typeof data.time_zone==="string"
        ?data.time_zone:null,
      verClientes:permisoOperativo(c,"clientes")
    };

  }catch{
    return {
      success:false as const,
      code:"ERROR_SERVIDOR"
    };
  }
}

type Registro={
  nombre:string;
  telefono:string;
  correo:string|null;
  nacimiento:string|null;
};

export async function registrarClienteProtegido(
  esperado:AmbitoOperativo,
  datos:Registro
){
  let enviado=false;

  try{
    if(
      !ambitoValido(esperado)||
      !datos||
      typeof datos.nombre!=="string"||
      !datos.nombre.trim()||
      datos.nombre.length>150||
      typeof datos.telefono!=="string"||
      !/^\d{7,15}$/.test(datos.telefono)||
      (
        datos.correo!==null&&(
          typeof datos.correo!=="string"||
          datos.correo.length>254||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)
        )
      )||
      (
        datos.nacimiento!==null&&
        !fechaCivil(datos.nacimiento)
      )
    ){
      return {success:false as const,code:"INVALIDO"};
    }

    const telefono=normalizarTelefono("+"+datos.telefono);

    if(!telefono.valido||telefono.whatsapp!==datos.telefono)
      return {success:false as const,code:"INVALIDO"};

    const {supabase,acceso}=await autorizado(
      ["registro"],esperado
    );

    if(!acceso.success)
      return {success:false as const,code:acceso.code};

    const c=acceso.contexto;

    const {data:n,error:e}=await supabase
      .from("businesses")
      .select("id,time_zone")
      .eq("id",c.negocioId)
      .eq("active",true)
      .maybeSingle();

    if(e||!n||n.id!==c.negocioId)
      return {
        success:false as const,
        code:"ERROR_SERVIDOR"
      };

    const nacimiento=datos.nacimiento;

    if(nacimiento){

      const fechaMax=hoy(n.time_zone);

      if(!fechaMax||nacimiento>fechaMax)
        return {success:false as const,code:"FECHA"};

      enviado=true;

      const {data,error}=await supabase.rpc(
        "fp_birthday_registrar_cliente",{
          p_business_id:c.negocioId,
          p_expected_user_id:c.usuarioId,
          p_full_name:datos.nombre.trim(),
          p_phone:datos.telefono,
          p_email:datos.correo,
          p_birth_date:nacimiento
        }
      );

      if(error){
        const code=codigo(error);

        if([
          "23505","23514","23502","23503",
          "42501","22023","22P02","P0001",
          "40001","40P01"
        ].includes(code)){
          return {
            success:false as const,
            code:code==="22023"?"FECHA":"RECHAZADO"
          };
        }

        return {success:false as const,code:"INCIERTO"};
      }

      if(
        !data||
        typeof data!=="object"||
        Array.isArray(data)||
        data.success!==true||
        !esUUID(data.customer_id)||
        data.birth_date!==nacimiento
      ){
        return {success:false as const,code:"INCIERTO"};
      }

    }else{

      enviado=true;

      const {error}=await supabase.from("customers").insert({
        business_id:c.negocioId,
        full_name:datos.nombre.trim(),
        phone:datos.telefono,
        email:datos.correo
      });

      if(error){
        const code=codigo(error);

        return {
          success:false as const,
          code:[
            "23505","23514","23502","23503",
            "42501","22023","22P02","P0001",
            "40001","40P01"
          ].includes(code)?"RECHAZADO":"INCIERTO"
        };
      }
    }

    return {success:true as const};

  }catch{
    return {
      success:false as const,
      code:enviado?"INCIERTO":"ERROR_SERVIDOR"
    };
  }
}

export async function contextoSolicitudesCliente(){
  try{
    const {acceso}=await autorizado(["registro"]);

    if(!acceso.success)
      return {success:false as const,code:acceso.code};

    const c=acceso.contexto;

    return {
      success:true as const,
      ambito:{
        usuarioId:c.usuarioId,
        negocioId:c.negocioId
      },
      verClientes:permisoOperativo(c,"clientes"),
      aprobar:
        permisoOperativo(c,"clientes")&&
        permisoOperativo(c,"accesos_clientes")
    };

  }catch{
    return {
      success:false as const,
      code:"ERROR_SERVIDOR"
    };
  }
}

export async function listarSolicitudesCliente(
  a:AmbitoOperativo,
  offset:number
){
  try{
    if(
      !ambitoValido(a)||
      !Number.isSafeInteger(offset)||
      offset<0||
      offset>1000000
    )return errorSeguro("22023");

    const {supabase,acceso}=await autorizado(["registro"],a);

    if(!acceso.success)return errorSeguro(acceso.code);

    const c=acceso.contexto;

    const {data,error}=await supabase.rpc(
      "fp_autoregistro_listar",{
        p_business_id:c.negocioId,
        p_expected_user_id:c.usuarioId,
        p_limit:25,
        p_offset:offset
      }
    );

    return error
      ?errorSeguro(codigo(error))
      :{data,error:null};

  }catch{
    return errorSeguro("ERROR_SERVIDOR");
  }
}

export async function resolverSolicitudCliente(
  a:AmbitoOperativo,
  id:string,
  accion:"approve"|"reject",
  confirmado:boolean
){
  try{
    if(
      !ambitoValido(a)||
      !esUUID(id)||
      (accion!=="approve"&&accion!=="reject")||
      typeof confirmado!=="boolean"||
      (accion==="approve"&&!confirmado)
    )return errorSeguro("22023");

    const permisos:PermisoOperativo[]=
      accion==="approve"
        ?["registro","clientes","accesos_clientes"]
        :["registro"];

    const {supabase,acceso}=await autorizado(permisos,a);

    if(!acceso.success)return errorSeguro(acceso.code);

    const c=acceso.contexto;

    const {data,error}=await supabase.rpc(
      "fp_autoregistro_resolver",{
        p_business_id:c.negocioId,
        p_expected_user_id:c.usuarioId,
        p_solicitud_id:id,
        p_accion:accion,
        p_identidad_confirmada:
          accion==="approve"&&confirmado
      }
    );

    return error
      ?errorSeguro(codigo(error))
      :{data,error:null};

  }catch{
    return errorSeguro("ERROR_SERVIDOR");
  }
}

export async function consultarFechaFicha(
  a:AmbitoOperativo,
  id:string
){
  try{
    if(!ambitoValido(a)||!esUUID(id))
      return errorSeguro("22023");

    const {supabase,acceso}=await autorizado(
      ["clientes","cumpleanos"],a
    );

    if(!acceso.success)return errorSeguro(acceso.code);

    const c=acceso.contexto;

    const {data,error}=await supabase.rpc(
      "fp_birthday_consultar_fecha",{
        p_business_id:c.negocioId,
        p_expected_user_id:c.usuarioId,
        p_customer_id:id
      }
    );

    return error
      ?errorSeguro(codigo(error))
      :{data,error:null};

  }catch{
    return errorSeguro("ERROR_SERVIDOR");
  }
}

export async function guardarFechaFicha(
  a:AmbitoOperativo,
  id:string,
  fecha:string|null
){
  try{
    if(
      !ambitoValido(a)||
      !esUUID(id)||
      (fecha!==null&&!fechaCivil(fecha))
    )return errorSeguro("22023");

    const {supabase,acceso}=await autorizado(
      ["clientes","cumpleanos"],a
    );

    if(!acceso.success)return errorSeguro(acceso.code);

    const c=acceso.contexto;

    const {data,error}=await supabase.rpc(
      "fp_birthday_guardar_fecha",{
        p_business_id:c.negocioId,
        p_expected_user_id:c.usuarioId,
        p_customer_id:id,
        p_birth_date:fecha
      }
    );

    return error
      ?errorSeguro(codigo(error))
      :{data,error:null};

  }catch{
    return errorSeguro("ERROR_SERVIDOR");
  }
}

export async function consultarEstadoAccesoFicha(
  a:AmbitoOperativo,
  id:string
){
  try{
    if(!ambitoValido(a)||!esUUID(id))
      return errorSeguro("22023");

    const {supabase,acceso}=await autorizado(
      ["clientes","accesos_clientes"],a
    );

    if(!acceso.success)return errorSeguro(acceso.code);

    const {data,error}=await supabase.rpc(
      "fp_cliente_estado_dispositivo",{
        p_business_id:acceso.contexto.negocioId,
        p_customer_id:id
      }
    );

    return error
      ?errorSeguro(codigo(error))
      :{data,error:null};

  }catch{
    return errorSeguro("ERROR_SERVIDOR");
  }
}

type Invitacion={
  tipo:"device"|"email";
  modo:"initial"|"transfer"|"reset";
  correo:string|null;
  asistido:boolean;
  confirmado:boolean;
};

export async function generarAccesoFicha(
  a:AmbitoOperativo,
  id:string,
  p:Invitacion
){
  try{
    if(
      !ambitoValido(a)||
      !esUUID(id)||
      !p||
      p.confirmado!==true||
      (p.tipo!=="device"&&p.tipo!=="email")||
      !["initial","transfer","reset"].includes(p.modo)||
      typeof p.asistido!=="boolean"||
      (
        p.asistido&&p.tipo==="email"&&(
          typeof p.correo!=="string"||
          p.correo.length>254||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.correo)
        )
      )
    )return errorSeguro("22023");

    const {supabase,acceso}=await autorizado(
      ["clientes","accesos_clientes"],a
    );

    if(!acceso.success)return errorSeguro(acceso.code);

    const base={
      p_business_id:acceso.contexto.negocioId,
      p_customer_id:id
    };

    const {data,error}=p.tipo==="device"
      ?await supabase.rpc(
        "fp_cliente_invitar_dispositivo",{
          ...base,
          p_mode:p.modo,
          p_identidad_confirmada:true
        }
      )
      :p.asistido
        ?await supabase.rpc(
          "fp_cliente_invitar_acceso_asistido",{
            ...base,
            p_email_acceso:p.correo,
            p_identidad_confirmada:true
          }
        )
        :await supabase.rpc(
          "fp_cliente_invitar_acceso",base
        );

    return error
      ?errorSeguro(codigo(error))
      :{data,error:null};

  }catch{
    return errorSeguro("ERROR_SERVIDOR");
  }
}

export async function cancelarAccesoFicha(
  a:AmbitoOperativo,
  id:string
){
  try{
    if(!ambitoValido(a)||!esUUID(id))
      return errorSeguro("22023");

    const {supabase,acceso}=await autorizado(
      ["clientes","accesos_clientes"],a
    );

    if(!acceso.success)return errorSeguro(acceso.code);

    const {data,error}=await supabase.rpc(
      "fp_cliente_cancelar_invitacion_dispositivo",{
        p_business_id:acceso.contexto.negocioId,
        p_customer_id:id
      }
    );

    return error
      ?errorSeguro(codigo(error))
      :{data,error:null};

  }catch{
    return errorSeguro("ERROR_SERVIDOR");
  }
}
