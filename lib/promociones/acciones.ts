
"use client";

import { createClient } from "@/lib/supabase/client";
import { ejecutarPromocionAutorizada } from "./acciones-autorizadas";

// NEG-38.4.3.4.3.2 — operaciones comerciales con permiso efectivo.

const BUCKET = "promotion-images";
const MAX_ORIGINAL = 10 * 1024 * 1024;
const MAX_ENTRADA = 3 * 1024 * 1024;
const MAX_OPTIMIZADA = 307200;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type FiltroPromocion =
  | "all"
  | "active"
  | "scheduled"
  | "draft"
  | "paused"
  | "ended"
  | "expired"
  | "archived";

export type AccionPromocion =
  | "publish"
  | "pause"
  | "end"
  | "archive";

export type DatosPromocion = {
  promotionId?: string | null;
  title: string;
  conditions: string;
  normalPrice: number;
  offerPrice: number;
  startDate: string;
  endDate: string;
};

export type SolicitudImagen = {
  reserva: string;
  confirmacion: string;
};

export type SolicitudEliminacion = {
  preparacion: string;
  confirmacion: string;
};

type Resultado = Record<string, unknown>;
type Sesion = {
  supabase: ReturnType<typeof createClient>;
  userId: string;
};

export class ErrorImagenPromocion extends Error {
  constructor(
    mensaje: string,
    public readonly imageId: string,
    public readonly fase: "upload" | "confirm" | "delete"
  ) {
    super(mensaje);
    this.name = "ErrorImagenPromocion";
  }
}

function esRegistro(valor: unknown): valor is Resultado {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function validarUUID(valor: string): string {
  if (!UUID.test(valor)) {
    throw new Error("Identificador inválido.");
  }

  return valor.toLowerCase();
}

export function nuevaSolicitud(): string {
  return crypto.randomUUID();
}

export function nuevaSolicitudImagen(): SolicitudImagen {
  return {
    reserva: nuevaSolicitud(),
    confirmacion: nuevaSolicitud(),
  };
}

export function nuevaSolicitudEliminacion():
  SolicitudEliminacion {
  return {
    preparacion: nuevaSolicitud(),
    confirmacion: nuevaSolicitud(),
  };
}

async function obtenerSesion(): Promise<Sesion> {
  const supabase = createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error(
      "Tu sesión ha finalizado. Inicia sesión nuevamente."
    );
  }

  return {
    supabase,
    userId: user.id,
  };
}

async function ejecutarRPC(
  sesion: Sesion,
  funcion: string,
  parametros: Record<string, unknown>
): Promise<Resultado> {
  const { data, error } = await ejecutarPromocionAutorizada(
    funcion,
    {
      ...parametros,
      p_expected_user_id: sesion.userId,
    }
  );

  if (error) {
    throw new Error(error.message);
  }

  if (!esRegistro(data)) {
    throw new Error("Respuesta del sistema no válida.");
  }

  if (data.ok === false) {
    throw new Error(
      typeof data.message === "string"
        ? data.message
        : "La operación no fue autorizada."
    );
  }

  return data;
}

export async function obtenerResumenPromociones(
  businessId: string
) {
  const sesion = await obtenerSesion();

  return ejecutarRPC(sesion, "fp_promo_resumen", {
    p_business_id: validarUUID(businessId),
  });
}

export async function listarPromociones(
  businessId: string,
  filtro: FiltroPromocion = "all",
  busqueda = "",
  pagina = 1
) {
  const sesion = await obtenerSesion();

  return ejecutarRPC(sesion, "fp_promo_listar", {
    p_business_id: validarUUID(businessId),
    p_filter: filtro,
    p_search: busqueda.trim(),
    p_page: Math.max(1, Math.trunc(pagina)),
  });
}

export async function guardarPromocion(
  businessId: string,
  datos: DatosPromocion,
  requestId: string
) {
  const sesion = await obtenerSesion();

  return ejecutarRPC(sesion, "fp_promo_guardar", {
    p_business_id: validarUUID(businessId),
    p_request_id: validarUUID(requestId),

    p_promotion_id: datos.promotionId
      ? validarUUID(datos.promotionId)
      : null,

    p_title: datos.title.trim(),
    p_conditions: datos.conditions.trim(),
    p_normal_price: datos.normalPrice,
    p_offer_price: datos.offerPrice,
    p_start_date: datos.startDate,
    p_end_date: datos.endDate,
  });
}

export async function cambiarEstadoPromocion(
  businessId: string,
  promotionId: string,
  accion: AccionPromocion,
  requestId: string
) {
  const sesion = await obtenerSesion();

  return ejecutarRPC(
    sesion,
    "fp_promo_cambiar_estado",
    {
      p_business_id: validarUUID(businessId),
      p_request_id: validarUUID(requestId),
      p_promotion_id: validarUUID(promotionId),
      p_action: accion,
    }
  );
}

export async function listarImagenesPromociones(
  businessId: string
) {
  const sesion = await obtenerSesion();

  return ejecutarRPC(
    sesion,
    "fp_promo_listar_imagenes",
    {
      p_business_id: validarUUID(businessId),
    }
  );
}

export function urlImagenPromocion(
  businessId: string,
  imageId: string
): string {
  const parametros = new URLSearchParams({
    businessId: validarUUID(businessId),
    imageId: validarUUID(imageId),
  });

  return `/api/promociones/imagen?${parametros}`;
}

async function detectarMime(
  archivo: Blob
): Promise<string> {
  const datos = new Uint8Array(
    await archivo.slice(0, 12).arrayBuffer()
  );

  if (
    datos[0] === 255 &&
    datos[1] === 216 &&
    datos[2] === 255
  ) {
    return "image/jpeg";
  }

  const firmaPNG = [
    137, 80, 78, 71, 13, 10, 26, 10,
  ];

  if (
    firmaPNG.every(
      (valor, indice) => datos[indice] === valor
    )
  ) {
    return "image/png";
  }

  const texto = String.fromCharCode(...datos);

  if (
    texto.startsWith("RIFF") &&
    texto.slice(8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  throw new Error(
    "Selecciona una imagen JPG, PNG o WebP válida."
  );
}

function canvasBlob(
  canvas: HTMLCanvasElement,
  tipo: string,
  calidad: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, tipo, calidad);
  });
}

async function reducirAntesDeEnviar(
  archivo: Blob
): Promise<Blob> {
  if (archivo.size <= MAX_ENTRADA) {
    return archivo;
  }

  const objetoURL = URL.createObjectURL(archivo);

  try {
    const imagen = new Image();
    imagen.src = objetoURL;

    await imagen.decode();

    if (
      !imagen.naturalWidth ||
      !imagen.naturalHeight ||
      imagen.naturalWidth * imagen.naturalHeight >
        24_000_000
    ) {
      throw new Error(
        "La imagen tiene dimensiones demasiado grandes."
      );
    }

    const escala = Math.min(
      1,
      1600 / imagen.naturalWidth,
      1600 / imagen.naturalHeight
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(
      1,
      Math.round(imagen.naturalWidth * escala)
    );

    canvas.height = Math.max(
      1,
      Math.round(imagen.naturalHeight * escala)
    );

    const contexto = canvas.getContext("2d");

    if (!contexto) {
      throw new Error(
        "No se pudo preparar la imagen."
      );
    }

    contexto.drawImage(
      imagen,
      0,
      0,
      canvas.width,
      canvas.height
    );

    for (const calidad of [0.85, 0.7, 0.55]) {
      const blob = await canvasBlob(
        canvas,
        "image/webp",
        calidad
      );

      if (
        blob &&
        blob.size > 0 &&
        blob.size <= MAX_ENTRADA
      ) {
        return blob;
      }
    }

    throw new Error(
      "No fue posible reducir la imagen."
    );
  } finally {
    URL.revokeObjectURL(objetoURL);
  }
}

export async function optimizarImagenPromocion(
  businessId: string,
  archivo: File
): Promise<Blob> {
  validarUUID(businessId);

  if (
    archivo.size <= 0 ||
    archivo.size > MAX_ORIGINAL
  ) {
    throw new Error(
      "Selecciona una imagen de máximo 10 MB."
    );
  }

  await detectarMime(archivo);

  const entrada =
    await reducirAntesDeEnviar(archivo);

  const mime = await detectarMime(entrada);

  const respuesta = await fetch(
    `/api/promociones/imagen?businessId=${encodeURIComponent(
      businessId
    )}`,
    {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": mime,
      },
      body: entrada,
    }
  );

  if (!respuesta.ok) {
    throw new Error(
      "La imagen no pudo ser validada u optimizada."
    );
  }

  const resultado = await respuesta.blob();

  if (
    resultado.type !== "image/webp" ||
    resultado.size <= 0 ||
    resultado.size > MAX_OPTIMIZADA ||
    (await detectarMime(resultado)) !== "image/webp"
  ) {
    throw new Error(
      "La imagen optimizada no cumple las condiciones."
    );
  }

  return resultado;
}

async function gestionarImagen(
  sesion: Sesion,
  businessId: string,
  promotionId: string,
  accion:
    | "reserve"
    | "confirm"
    | "prepare_delete"
    | "confirm_delete",
  requestId: string,
  imageId: string | null = null,
  mime: string | null = null,
  bytes: number | null = null
) {
  return ejecutarRPC(
    sesion,
    "fp_promo_gestionar_imagen",
    {
      p_business_id: validarUUID(businessId),
      p_request_id: validarUUID(requestId),
      p_action: accion,
      p_promotion_id: validarUUID(promotionId),
      p_image_id: imageId
        ? validarUUID(imageId)
        : null,
      p_mime_type: mime,
      p_size_bytes: bytes,
    }
  );
}

function verificarRuta(
  resultado: Resultado,
  businessId: string,
  imageId: string
): string {
  const ruta = resultado.object_path;

  const base =
    `${validarUUID(businessId)}/${validarUUID(imageId)}`;

  if (
    resultado.bucket !== BUCKET ||
    typeof ruta !== "string" ||
    ![
      `${base}.webp`,
      `${base}.png`,
      `${base}.jpg`,
      `${base}.jpeg`,
    ].includes(ruta)
  ) {
    throw new Error(
      "La ruta de almacenamiento no está autorizada."
    );
  }

  return ruta;
}

export async function confirmarImagenPromocion(
  businessId: string,
  promotionId: string,
  imageId: string,
  requestId: string
) {
  const sesion = await obtenerSesion();

  return gestionarImagen(
    sesion,
    businessId,
    promotionId,
    "confirm",
    requestId,
    imageId
  );
}

export async function subirImagenPromocion(
  businessId: string,
  promotionId: string,
  archivo: File,
  solicitud: SolicitudImagen
) {
  const sesion = await obtenerSesion();

  const optimizada =
    await optimizarImagenPromocion(
      businessId,
      archivo
    );

  const reserva = await gestionarImagen(
    sesion,
    businessId,
    promotionId,
    "reserve",
    solicitud.reserva,
    null,
    "image/webp",
    optimizada.size
  );

  if (typeof reserva.image_id !== "string") {
    throw new Error(
      "No fue posible reservar el cupo de imagen."
    );
  }

  const imageId = validarUUID(reserva.image_id);

  const ruta = verificarRuta(
    reserva,
    businessId,
    imageId
  );

  if (
    ruta !==
    `${validarUUID(businessId)}/${imageId}.webp`
  ) {
    throw new Error(
      "El formato de la reserva no es válido."
    );
  }

  const carga = await sesion.supabase.storage
    .from(BUCKET)
    .upload(ruta, optimizada, {
      contentType: "image/webp",
      cacheControl: "0",
      upsert: false,
    });

  try {
    // Supabase verifica la existencia del archivo
    // antes de confirmar la reserva.
    const confirmacion = await gestionarImagen(
      sesion,
      businessId,
      promotionId,
      "confirm",
      solicitud.confirmacion,
      imageId
    );

    if (confirmacion.status !== "ready") {
      throw new Error(
        "La imagen continúa pendiente de confirmación."
      );
    }

    return confirmacion;
  } catch {
    throw new ErrorImagenPromocion(
      carga.error
        ? "La carga no pudo completarse. Puedes reintentar."
        : "La imagen está pendiente de confirmación.",
      imageId,
      carga.error ? "upload" : "confirm"
    );
  }
}

export async function eliminarImagenPromocion(
  businessId: string,
  promotionId: string,
  imageId: string,
  solicitud: SolicitudEliminacion
) {
  const sesion = await obtenerSesion();

  const preparada = await gestionarImagen(
    sesion,
    businessId,
    promotionId,
    "prepare_delete",
    solicitud.preparacion,
    imageId
  );

  if (preparada.status === "deleted") {
    return preparada;
  }

  const ruta = verificarRuta(
    preparada,
    businessId,
    imageId
  );

  await sesion.supabase.storage
    .from(BUCKET)
    .remove([ruta]);

  try {
    const resultado = await gestionarImagen(
      sesion,
      businessId,
      promotionId,
      "confirm_delete",
      solicitud.confirmacion,
      imageId
    );

    if (resultado.status !== "deleted") {
      throw new Error(
        "La eliminación continúa pendiente."
      );
    }

    return resultado;
  } catch {
    throw new ErrorImagenPromocion(
      "No se pudo confirmar la eliminación. Reintenta.",
      imageId,
      "delete"
    );
  }
}

export function calcularDescuento(
  precioNormal: number,
  precioOferta: number
): number {
  if (
    !Number.isFinite(precioNormal) ||
    !Number.isFinite(precioOferta) ||
    precioNormal <= 0 ||
    precioOferta <= 0 ||
    precioOferta >= precioNormal
  ) {
    return 0;
  }

  return Math.round(
    ((precioNormal - precioOferta) /
      precioNormal) *
      100
  );
}
