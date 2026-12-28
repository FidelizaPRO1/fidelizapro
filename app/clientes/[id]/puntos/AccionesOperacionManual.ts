"use server";

// FidelizaPRO | NEG-38.4.3.3.4.1.3

import {createClient} from "@/lib/supabase/server";
import {resolverContextoOperativo} from "@/lib/contexto-operativo";

type Ambito = {
  p_business_id:string;
  p_customer_id:string;
  p_expected_user_id:string;
};

type Referencia = Ambito & {
  p_request_id:string;
};

type Solicitud = Referencia & {
  p_operation_type:"purchase"|"visit"|"service"|"monthly_renewal";
  p_purchase_amount:number|null;
  p_currency_code:string|null;
  p_service_name:string|null;
  p_product_quantity:number|null;
  p_monthly_period:string|null;
  p_program_ids:string[];
};

type Accion =
  "configuracion"|"estado"|"registro"|"cancelacion";

const uuid=(v:unknown):v is string=>
  typeof v==="string"&&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

const objeto=(v:unknown):v is Record<string,unknown>=>
  !!v&&typeof v==="object"&&!Array.isArray(v);

function ambitoValido(v:unknown):v is Ambito {
  return objeto(v)
    &&uuid(v.p_business_id)
    &&uuid(v.p_customer_id)
    &&uuid(v.p_expected_user_id);
}

function referenciaValida(v:unknown):v is Referencia {
  return ambitoValido(v)
    &&uuid((v as Referencia).p_request_id);
}

function solicitudValida(v:unknown):v is Solicitud {

  if(!referenciaValida(v))return false;

  const s=v as Solicitud;

  return ["purchase","visit","service","monthly_renewal"]
    .includes(s.p_operation_type)

    &&Array.isArray(s.p_program_ids)

    &&s.p_program_ids.every(uuid)

    &&new Set(
      s.p_program_ids.map(id=>id.toLowerCase())
    ).size===s.p_program_ids.length

    &&(
      s.p_purchase_amount===null||
      (
        typeof s.p_purchase_amount==="number"&&
        Number.isFinite(s.p_purchase_amount)&&
        s.p_purchase_amount>=0
      )
    )

    &&(
      s.p_currency_code===null||
      (
        typeof s.p_currency_code==="string"&&
        /^[A-Z]{3}$/.test(s.p_currency_code)
      )
    )

    &&(
      s.p_service_name===null||
      (
        typeof s.p_service_name==="string"&&
        s.p_service_name.trim().length>0&&
        s.p_service_name.length<=120
      )
    )

    &&(
      s.p_product_quantity===null||
      (
        Number.isSafeInteger(s.p_product_quantity)&&
        s.p_product_quantity>0&&
        s.p_product_quantity<=2147483647
      )
    )

    &&(
      s.p_monthly_period===null||
      (
        typeof s.p_monthly_period==="string"&&
        /^\d{4}-(0[1-9]|1[0-2])-01$/.test(
          s.p_monthly_period
        )
      )
    );
}

function fallo(code:string){
  return {data:null,error:{code}};
}

async function ejecutar(
  accion:Accion,
  entrada:unknown
){

  try{

    if(!ambitoValido(entrada))
      return fallo("SOLICITUD_INVALIDA");

    if(
      accion!=="configuracion"&&
      !referenciaValida(entrada)
    )
      return fallo("SOLICITUD_INVALIDA");

    if(
      accion==="registro"&&
      !solicitudValida(entrada)
    )
      return fallo("SOLICITUD_INVALIDA");

    const supabase=await createClient();

    const acceso=await resolverContextoOperativo(
      supabase,
      ["clientes","compras"],
      {
        usuarioId:entrada.p_expected_user_id,
        negocioId:entrada.p_business_id
      }
    );

    if(!acceso.success)
      return fallo(acceso.code);

    const ambito={
      p_business_id:acceso.contexto.negocioId,
      p_customer_id:entrada.p_customer_id,
      p_expected_user_id:acceso.contexto.usuarioId,
    };

    const {data:ficha,error:eFicha}=await supabase
      .from("customers")
      .select("id,business_id")
      .eq("id",ambito.p_customer_id)
      .eq("business_id",ambito.p_business_id)
      .maybeSingle();

    if(eFicha)
      return fallo("ERROR_SERVIDOR");

    if(
      !ficha||
      ficha.id!==ambito.p_customer_id||
      ficha.business_id!==ambito.p_business_id
    )
      return fallo("ACCESO_DENEGADO");

    if(accion==="configuracion"){

      const {data,error}=await supabase.rpc(
        "consultar_configuracion_operacion_fidelizacion",
        ambito
      );

      return error
        ?fallo("RESULTADO_NO_CONFIRMADO")
        :{data,error:null};
    }

    const referencia={
      ...ambito,
      p_request_id:(entrada as Referencia).p_request_id
    };

    if(accion==="estado"){

      const {data,error}=await supabase.rpc(
        "consultar_estado_operacion_fidelizacion",
        referencia
      );

      return error
        ?fallo("RESULTADO_NO_CONFIRMADO")
        :{data,error:null};
    }

    if(accion==="cancelacion"){

      const {data,error}=await supabase.rpc(
        "cancelar_solicitud_operacion_fidelizacion",
        {
          ...referencia,
          p_reason:"Cancelacion solicitada desde el formulario"
        }
      );

      return error
        ?fallo("RESULTADO_NO_CONFIRMADO")
        :{data,error:null};
    }

    const s=entrada as Solicitud;

    const {data,error}=await supabase.rpc(
      "registrar_operacion_desde_panel",
      {
        ...referencia,
        p_operation_type:s.p_operation_type,
        p_purchase_amount:s.p_purchase_amount,
        p_currency_code:s.p_currency_code,
        p_service_name:s.p_service_name,
        p_product_quantity:s.p_product_quantity,
        p_monthly_period:s.p_monthly_period,
        p_program_ids:s.p_program_ids,
      }
    );

    return error
      ?fallo("RESULTADO_NO_CONFIRMADO")
      :{data,error:null};

  }catch{

    return fallo("RESULTADO_NO_CONFIRMADO");

  }
}

export async function consultarConfiguracionOperacionManual(
  entrada:Ambito
){
  return ejecutar("configuracion",entrada);
}

export async function consultarEstadoOperacionManual(
  entrada:Referencia
){
  return ejecutar("estado",entrada);
}

export async function registrarOperacionManual(
  entrada:Solicitud
){
  return ejecutar("registro",entrada);
}

export async function cancelarOperacionManual(
  entrada:Referencia
){
  return ejecutar("cancelacion",entrada);
}
