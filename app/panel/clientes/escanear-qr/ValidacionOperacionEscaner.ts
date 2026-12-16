import type {
  ProgramaEscaner,
} from "./AccionesProgramasEscaner";

export type TipoOperacionEscaner =
  | "purchase"
  | "visit"
  | "service";

export type DatosOperacionEscaner = {
  operation_type: TipoOperacionEscaner;
  purchase_amount: number | null;
  currency_code: string;
  service_name: string | null;
  product_quantity: number | null;
  monthly_period: string | null;
};

export type CodigoValidacion =
  | "CONDICIONES_BASICAS_CUMPLIDAS"
  | "TIPO_OPERACION_INVALIDO"
  | "IMPORTE_INVALIDO"
  | "IMPORTE_INSUFICIENTE"
  | "IMPORTE_SUPERIOR"
  | "MONEDA_INVALIDA"
  | "SERVICIO_INVALIDO"
  | "CANTIDAD_INVALIDA"
  | "PERIODO_INVALIDO"
  | "VALIDACION_SERVIDOR_REQUERIDA"
  | "PROGRAMA_NO_DISPONIBLE";

export type ResultadoValidacionPrevia = {
  estado:
    | "compatible"
    | "incompatible"
    | "requiere_servidor";
  codigo: CodigoValidacion;
};

function incompatible(
  codigo: CodigoValidacion
): ResultadoValidacionPrevia {
  return {
    estado: "incompatible",
    codigo,
  };
}

function requiereServidor():
  ResultadoValidacionPrevia {
  return {
    estado: "requiere_servidor",
    codigo: "VALIDACION_SERVIDOR_REQUERIDA",
  };
}

function compatible():
  ResultadoValidacionPrevia {
  return {
    estado: "compatible",
    codigo: "CONDICIONES_BASICAS_CUMPLIDAS",
  };
}

function normalizar(valor: string) {
  return valor.trim().toLowerCase();
}

export function validarOperacionPrevia(
  programa: ProgramaEscaner,
  datos: DatosOperacionEscaner
): ResultadoValidacionPrevia {

  if (programa.program_status !== "active") {
    return incompatible(
      "PROGRAMA_NO_DISPONIBLE"
    );
  }

  if (
    !["purchase", "visit", "service"].includes(
      datos.operation_type
    )
  ) {
    return incompatible(
      "TIPO_OPERACION_INVALIDO"
    );
  }

  if (
    !/^[A-Z]{3}$/.test(datos.currency_code)
  ) {
    return incompatible("MONEDA_INVALIDA");
  }

  if (
    datos.purchase_amount !== null &&
    (
      !Number.isFinite(datos.purchase_amount) ||
      datos.purchase_amount < 0
    )
  ) {
    return incompatible("IMPORTE_INVALIDO");
  }

  if (
    datos.product_quantity !== null &&
    (
      !Number.isSafeInteger(
        datos.product_quantity
      ) ||
      datos.product_quantity <= 0 ||
      datos.product_quantity > 2147483647
    )
  ) {
    return incompatible("CANTIDAD_INVALIDA");
  }

  if (
    datos.monthly_period !== null &&
    !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(
      datos.monthly_period
    )
  ) {
    return incompatible("PERIODO_INVALIDO");
  }

  switch (programa.rule_type) {

    case "purchase_amount": {

      if (datos.operation_type !== "purchase") {
        return incompatible(
          "TIPO_OPERACION_INVALIDO"
        );
      }

      if (datos.purchase_amount === null) {
        return incompatible("IMPORTE_INVALIDO");
      }

      if (
        programa.currency_code !==
        datos.currency_code
      ) {
        return incompatible("MONEDA_INVALIDA");
      }

      if (
        programa.minimum_amount !== null &&
        datos.purchase_amount <
          programa.minimum_amount
      ) {
        return incompatible(
          "IMPORTE_INSUFICIENTE"
        );
      }

      if (
        programa.maximum_amount !== null &&
        datos.purchase_amount >
          programa.maximum_amount
      ) {
        return incompatible(
          "IMPORTE_SUPERIOR"
        );
      }

      return compatible();
    }

    case "eligible_service": {

      if (datos.operation_type !== "service") {
        return incompatible(
          "TIPO_OPERACION_INVALIDO"
        );
      }

      if (
        !datos.service_name ||
        !programa.service_name ||
        normalizar(datos.service_name) !==
          normalizar(programa.service_name)
      ) {
        return incompatible("SERVICIO_INVALIDO");
      }

      return compatible();
    }

    case "confirmed_purchase": {

      if (datos.operation_type !== "purchase") {
        return incompatible(
          "TIPO_OPERACION_INVALIDO"
        );
      }

      return compatible();
    }

    case "confirmed_visit": {

      if (datos.operation_type !== "visit") {
        return incompatible(
          "TIPO_OPERACION_INVALIDO"
        );
      }

      return compatible();
    }

    case "consecutive_months": {

      return requiereServidor();
    }

    default: {

      return requiereServidor();
    }
  }
}
