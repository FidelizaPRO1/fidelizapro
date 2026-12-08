export type SolicitudBase = {
  p_business_id: string;
  p_expected_user_id: string;
  p_request_id: string;
};

export type SolicitudGuardado = SolicitudBase & {
  p_rule_id: string;
  p_name: string;
  p_description: string;
  p_target_quantity: number;
  p_reward_name: string;
  p_expiration_date: string | null;
  p_reward_claim_days: number;
  p_publish: boolean;
  p_program_id: string | null;
  p_transition_days: number;
};

export type SolicitudVersion = SolicitudBase & {
  p_previous_program_id: string;
};

export type SolicitudCierre = SolicitudBase & {
  p_program_id: string;
  p_transition_days: number;
};

export type SolicitudPrograma =
  | SolicitudGuardado
  | SolicitudVersion
  | SolicitudCierre;

export function esUUID(
  valor: unknown
): valor is string {
  return (
    typeof valor === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      valor
    )
  );
}

export function enteroPositivo(
  valor: unknown
): valor is number {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor > 0 &&
    valor <= 2147483647
  );
}

export function fechaCorrecta(
  valor: unknown
): valor is string {
  if (
    typeof valor !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(valor)
  ) {
    return false;
  }

  const tiempo = Date.parse(
    `${valor}T00:00:00Z`
  );

  return (
    Number.isFinite(tiempo) &&
    new Date(tiempo)
      .toISOString()
      .slice(0, 10) === valor
  );
}

function textoValido(
  valor: unknown,
  maximo: number,
  obligatorio = true
): valor is string {
  return (
    typeof valor === "string" &&
    valor.length <= maximo &&
    (!obligatorio || valor.trim().length > 0)
  );
}

function clavesExactas(
  valor: Record<string, unknown>,
  claves: string[]
): boolean {
  const actuales = Object.keys(valor);

  return (
    actuales.length === claves.length &&
    claves.every((clave) =>
      Object.prototype.hasOwnProperty.call(
        valor,
        clave
      )
    )
  );
}

const clavesBase = [
  "p_business_id",
  "p_expected_user_id",
  "p_request_id",
];

export function solicitudValida(
  valor: unknown,
  negocioId: string,
  usuarioId: string
): valor is SolicitudPrograma {
  if (
    !valor ||
    typeof valor !== "object" ||
    Array.isArray(valor)
  ) {
    return false;
  }

  const s = valor as Record<string, unknown>;

  if (
    !esUUID(s.p_business_id) ||
    !esUUID(s.p_expected_user_id) ||
    !esUUID(s.p_request_id) ||
    s.p_business_id !== negocioId ||
    s.p_expected_user_id !== usuarioId
  ) {
    return false;
  }

  if ("p_rule_id" in s) {
    return (
      clavesExactas(s, [
        ...clavesBase,
        "p_rule_id",
        "p_name",
        "p_description",
        "p_target_quantity",
        "p_reward_name",
        "p_expiration_date",
        "p_reward_claim_days",
        "p_publish",
        "p_program_id",
        "p_transition_days",
      ]) &&
      esUUID(s.p_rule_id) &&
      textoValido(s.p_name, 120) &&
      textoValido(
        s.p_description,
        1000,
        false
      ) &&
      enteroPositivo(s.p_target_quantity) &&
      textoValido(s.p_reward_name, 120) &&
      (
        s.p_expiration_date === null ||
        fechaCorrecta(s.p_expiration_date)
      ) &&
      enteroPositivo(s.p_reward_claim_days) &&
      typeof s.p_publish === "boolean" &&
      (
        s.p_program_id === null ||
        esUUID(s.p_program_id)
      ) &&
      enteroPositivo(s.p_transition_days)
    );
  }

  if ("p_previous_program_id" in s) {
    return (
      clavesExactas(s, [
        ...clavesBase,
        "p_previous_program_id",
      ]) &&
      esUUID(s.p_previous_program_id)
    );
  }

  return (
    clavesExactas(s, [
      ...clavesBase,
      "p_program_id",
      "p_transition_days",
    ]) &&
    esUUID(s.p_program_id) &&
    enteroPositivo(s.p_transition_days)
  );
}

export function funcionSolicitud(
  solicitud: SolicitudPrograma
):
  | "guardar_programa_fidelizacion_seguro"
  | "crear_version_programa_fidelizacion_segura"
  | "iniciar_cierre_programa_fidelizacion_seguro" {
  if ("p_rule_id" in solicitud) {
    return "guardar_programa_fidelizacion_seguro";
  }

  if ("p_previous_program_id" in solicitud) {
    return "crear_version_programa_fidelizacion_segura";
  }

  return "iniciar_cierre_programa_fidelizacion_seguro";
}

export function nombreOperacion(
  solicitud: SolicitudPrograma
): string {
  if ("p_rule_id" in solicitud) {
    if (solicitud.p_publish) {
      return solicitud.p_program_id
        ? "Guardar cambios o publicar programa existente"
        : "Guardar y publicar programa";
    }

    return solicitud.p_program_id
      ? "Actualizar borrador"
      : "Crear borrador";
  }

  if ("p_previous_program_id" in solicitud) {
    return "Crear nueva versión";
  }

  return "Iniciar cierre del programa";
}

export function validarResultado(
  resultado: unknown,
  solicitud: SolicitudPrograma
):
  | "saved"
  | "cancelled"
  | "already_cancelled"
  | "not_found" {
  if (
    !resultado ||
    typeof resultado !== "object" ||
    Array.isArray(resultado)
  ) {
    throw new Error(
      "No se recibió una respuesta válida."
    );
  }

  const datos =
    resultado as Record<string, unknown>;

  if (
    datos.request_id !==
      solicitud.p_request_id ||
    datos.business_id !==
      solicitud.p_business_id
  ) {
    throw new Error(
      "La respuesta no corresponde a la solicitud."
    );
  }

  if (
    datos.status === "cancelled" ||
    datos.status === "already_cancelled" ||
    datos.status === "not_found"
  ) {
    return datos.status;
  }

  if (
    datos.status !== "saved" ||
    !esUUID(datos.program_id)
  ) {
    throw new Error(
      "No se pudo confirmar la operación."
    );
  }

  if ("p_rule_id" in solicitud) {
    if (
      (
        solicitud.p_program_id !== null &&
        datos.program_id !==
          solicitud.p_program_id
      ) ||
      datos.rule_id !== solicitud.p_rule_id ||
      datos.is_active !== solicitud.p_publish ||
      datos.target_quantity !==
        solicitud.p_target_quantity ||
      datos.reward_claim_days !==
        solicitud.p_reward_claim_days ||
      datos.transition_days !==
        solicitud.p_transition_days
    ) {
      throw new Error(
        "El programa guardado no coincide con la solicitud."
      );
    }

    if (
      solicitud.p_publish &&
      (
        typeof datos.published_at !== "string" ||
        !Number.isFinite(
          Date.parse(datos.published_at)
        )
      )
    ) {
      throw new Error(
        "No se pudo confirmar la publicación."
      );
    }
  } else if (
    "p_previous_program_id" in solicitud
  ) {
    if (
      datos.action !== "create_version" ||
      datos.previous_program_id !==
        solicitud.p_previous_program_id ||
      datos.program_id ===
        solicitud.p_previous_program_id ||
      datos.is_active !== false ||
      datos.published_at !== null
    ) {
      throw new Error(
        "No se pudo confirmar la nueva versión."
      );
    }
  } else {
    if (
      datos.action !== "start_closing" ||
      datos.program_id !==
        solicitud.p_program_id ||
      datos.closing_transition_days !==
        solicitud.p_transition_days ||
      typeof datos.closing_at !== "string" ||
      typeof datos.closing_deadline_at !== "string" ||
      !Number.isFinite(
        Date.parse(datos.closing_at)
      ) ||
      !Number.isFinite(
        Date.parse(datos.closing_deadline_at)
      ) ||
      Date.parse(datos.closing_deadline_at) <=
        Date.parse(datos.closing_at)
    ) {
      throw new Error(
        "No se pudo confirmar el cierre del programa."
      );
    }
  }

  return "saved";
}
