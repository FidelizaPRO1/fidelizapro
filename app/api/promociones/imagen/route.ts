
import { Buffer } from "node:buffer";
import sharp from "sharp";
import { createClient } from "@/lib/supabase/server";
import { resolverContextoOperativo } from "@/lib/contexto-operativo";

// NEG-38.4.3.4.3.3 — imagenes de promociones con permiso efectivo.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ENTRADA = 3 * 1024 * 1024;
const MAX_SALIDA = 307200;
const MAX_PIXELES = 24_000_000;
const BUCKET = "promotion-images";
const FIRMA_SEGUNDOS = 60;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MIME_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

type MimePermitido = (typeof MIME_PERMITIDOS)[number];

class ImagenError extends Error {
  constructor(
    public readonly status: number,
    public readonly codigo: string
  ) {
    super(codigo);
  }
}

function esRegistro(
  valor: unknown
): valor is Record<string, unknown> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function esMime(valor: unknown): valor is MimePermitido {
  return (
    typeof valor === "string" &&
    MIME_PERMITIDOS.some((mime) => mime === valor)
  );
}

function responderError(error: unknown) {
  const conocido = error instanceof ImagenError;

  return Response.json(
    {
      ok: false,
      error: conocido
        ? error.codigo
        : "ERROR_INTERNO_IMAGEN",
    },
    {
      status: conocido ? error.status : 500,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}

function responderImagen(imagen: Buffer) {
  return new Response(new Uint8Array(imagen), {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(imagen.length),
      "Content-Disposition":
        'inline; filename="promocion.webp"',
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

function validarUUID(valor: string | null): string {
  if (!valor || !UUID.test(valor)) {
    throw new ImagenError(
      400,
      "IDENTIFICADOR_INVALIDO"
    );
  }

  return valor.toLowerCase();
}

function validarFirma(
  imagen: Buffer,
  mime: MimePermitido
) {
  let valida = false;

  if (mime === "image/jpeg") {
    valida =
      imagen.length >= 3 &&
      imagen[0] === 0xff &&
      imagen[1] === 0xd8 &&
      imagen[2] === 0xff;
  }

  if (mime === "image/png") {
    valida =
      imagen.length >= 8 &&
      imagen
        .subarray(0, 8)
        .equals(
          Buffer.from([
            137, 80, 78, 71, 13, 10, 26, 10,
          ])
        );
  }

  if (mime === "image/webp") {
    valida =
      imagen.length >= 12 &&
      imagen.toString("ascii", 0, 4) === "RIFF" &&
      imagen.toString("ascii", 8, 12) === "WEBP";
  }

  if (!valida) {
    throw new ImagenError(
      422,
      "FORMATO_REAL_INVALIDO"
    );
  }
}

async function leerImagen(
  request: Request
): Promise<Buffer> {
  const longitud =
    request.headers.get("content-length");

  if (longitud !== null) {
    const bytes = Number(longitud);

    if (!Number.isSafeInteger(bytes) || bytes < 0) {
      throw new ImagenError(
        400,
        "TAMANO_INVALIDO"
      );
    }

    if (bytes > MAX_ENTRADA) {
      throw new ImagenError(
        413,
        "IMAGEN_DEMASIADO_GRANDE"
      );
    }
  }

  if (!request.body) {
    throw new ImagenError(
      400,
      "IMAGEN_NO_RECIBIDA"
    );
  }

  const lector = request.body.getReader();
  const bloques: Buffer[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await lector.read();

      if (done) break;
      if (!value) continue;

      total += value.byteLength;

      if (total > MAX_ENTRADA) {
        await lector.cancel().catch(() => undefined);

        throw new ImagenError(
          413,
          "IMAGEN_DEMASIADO_GRANDE"
        );
      }

      bloques.push(Buffer.from(value));
    }
  } finally {
    lector.releaseLock();
  }

  if (total === 0) {
    throw new ImagenError(
      400,
      "IMAGEN_VACIA"
    );
  }

  return Buffer.concat(bloques, total);
}

async function optimizarImagen(
  original: Buffer,
  mime: MimePermitido
): Promise<Buffer> {
  validarFirma(original, mime);

  const opciones = {
    limitInputPixels: MAX_PIXELES,
    failOn: "warning" as const,
    animated: false,
  };

  try {
    const metadata = await sharp(
      original,
      opciones
    ).metadata();

    const formatoEsperado = {
      "image/jpeg": "jpeg",
      "image/png": "png",
      "image/webp": "webp",
    }[mime];

    if (
      metadata.format !== formatoEsperado ||
      !metadata.width ||
      !metadata.height ||
      metadata.width * metadata.height > MAX_PIXELES
    ) {
      throw new ImagenError(
        422,
        "DIMENSIONES_O_FORMATO_INVALIDOS"
      );
    }

    if ((metadata.pages ?? 1) > 1) {
      throw new ImagenError(
        422,
        "IMAGEN_ANIMADA_NO_PERMITIDA"
      );
    }

    const configuraciones = [
      { dimension: 1440, calidad: 84 },
      { dimension: 1440, calidad: 72 },
      { dimension: 1080, calidad: 72 },
      { dimension: 900, calidad: 65 },
      { dimension: 720, calidad: 58 },
      { dimension: 560, calidad: 48 },
    ];

    for (const config of configuraciones) {
      const resultado = await sharp(
        original,
        opciones
      )
      .rotate()
      .resize({
        width: config.dimension,
        height: config.dimension,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({
        quality: config.calidad,
        effort: 3,
      })
      .toBuffer();

      if (
        resultado.length > 0 &&
        resultado.length <= MAX_SALIDA
      ) {
        return resultado;
      }
    }

    throw new ImagenError(
      422,
      "NO_SE_PUDO_OPTIMIZAR_IMAGEN"
    );
  } catch (error) {
    if (error instanceof ImagenError) {
      throw error;
    }

    throw new ImagenError(
      422,
      "IMAGEN_DANADA_O_INVALIDA"
    );
  }
}

async function obtenerSesion(businessId: string) {
  const supabase = await createClient();

  const acceso = await resolverContextoOperativo(
    supabase,
    ["programas"]
  );

  if (!acceso.success) {
    if (acceso.code === "SESION_REQUERIDA") {
      throw new ImagenError(
        401,
        "SESION_NO_AUTORIZADA"
      );
    }

    if (acceso.code === "ERROR_SERVIDOR") {
      throw new ImagenError(
        503,
        "VERIFICACION_NO_DISPONIBLE"
      );
    }

    throw new ImagenError(
      403,
      "OPERACION_NO_AUTORIZADA"
    );
  }

  const contexto = acceso.contexto;

  if (contexto.negocioId !== businessId) {
    throw new ImagenError(
      403,
      "OPERACION_NO_AUTORIZADA"
    );
  }

  return { supabase, contexto };
}

async function descargarImagenFirmada(
  enlace: string,
  ruta: string,
  pesoEsperado: number
): Promise<Buffer> {
  const configuracion =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!configuracion) {
    throw new ImagenError(
      500,
      "CONFIGURACION_STORAGE_NO_DISPONIBLE"
    );
  }

  let url: URL;
  let origen: URL;

  try {
    url = new URL(enlace);
    origen = new URL(configuracion);
  } catch {
    throw new ImagenError(
      502,
      "FIRMA_STORAGE_INVALIDA"
    );
  }

  const rutaCodificada = ruta
    .split("/")
    .map(encodeURIComponent)
    .join("/");

  const rutaEsperada =
    `/storage/v1/object/sign/${BUCKET}/${rutaCodificada}`;

  if (
    url.protocol !== "https:" ||
    url.origin !== origen.origin ||
    url.pathname !== rutaEsperada ||
    url.username ||
    url.password ||
    !url.searchParams.get("token")
  ) {
    throw new ImagenError(
      403,
      "ENLACE_TEMPORAL_NO_AUTORIZADO"
    );
  }

  let respuesta: Response;

  try {
    respuesta = await fetch(url, {
      method: "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new ImagenError(
      502,
      "ERROR_CONEXION_STORAGE_FIRMADO"
    );
  }

  if (!respuesta.ok) {
    throw new ImagenError(
      502,
      `DESCARGA_FIRMADA_HTTP_${respuesta.status}`
    );
  }

  if (!respuesta.body) {
    throw new ImagenError(
      502,
      "ARCHIVO_STORAGE_VACIO"
    );
  }

  const lector = respuesta.body.getReader();
  const bloques: Buffer[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await lector.read();

      if (done) break;
      if (!value) continue;

      total += value.byteLength;

      if (
        total > MAX_SALIDA ||
        total > pesoEsperado
      ) {
        await lector.cancel().catch(() => undefined);

        throw new ImagenError(
          422,
          "PESO_IMAGEN_INVALIDO"
        );
      }

      bloques.push(Buffer.from(value));
    }
  } finally {
    lector.releaseLock();
  }

  if (
    total <= 0 ||
    total !== pesoEsperado
  ) {
    throw new ImagenError(
      422,
      "PESO_IMAGEN_NO_COINCIDE"
    );
  }

  return Buffer.concat(bloques, total);
}

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);

    const businessId = validarUUID(
      url.searchParams.get("businessId")
    );

    const { supabase, contexto } =
      await obtenerSesion(businessId);

    const { data, error } = await supabase.rpc(
      "fp_promo_resumen",
      {
        p_business_id: businessId,
        p_expected_user_id: contexto.usuarioId,
      }
    );

    if (
      error ||
      !esRegistro(data) ||
      data.ok === false ||
      data.role !== contexto.rol
    ) {
      throw new ImagenError(
        403,
        "OPERACION_NO_AUTORIZADA"
      );
    }

    const mime = request.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();

    if (!esMime(mime)) {
      throw new ImagenError(
        415,
        "FORMATO_NO_PERMITIDO"
      );
    }

    const original =
      await leerImagen(request);

    const optimizada =
      await optimizarImagen(original, mime);

    return responderImagen(optimizada);
  } catch (error) {
    return responderError(error);
  }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);

    const businessId = validarUUID(
      url.searchParams.get("businessId")
    );

    const imageId = validarUUID(
      url.searchParams.get("imageId")
    );

    const { supabase, contexto } =
      await obtenerSesion(businessId);

    const { data, error } = await supabase.rpc(
      "fp_promo_listar_imagenes",
      {
        p_business_id: businessId,
        p_expected_user_id: contexto.usuarioId,
      }
    );

    if (
      error ||
      !esRegistro(data) ||
      data.ok === false ||
      !Array.isArray(data.items)
    ) {
      throw new ImagenError(
        403,
        "CONSULTA_NO_AUTORIZADA"
      );
    }

    const imagen = data.items.find(
      (item: unknown) =>
        esRegistro(item) &&
        item.image_id === imageId &&
        item.image_status === "ready"
    );

    if (!esRegistro(imagen)) {
      throw new ImagenError(
        404,
        "IMAGEN_NO_REGISTRADA_O_NO_AUTORIZADA"
      );
    }

    const mime = imagen.mime_type;
    const ruta = imagen.object_path;
    const peso = Number(imagen.size_bytes);

    if (
      !esMime(mime) ||
      typeof ruta !== "string" ||
      !Number.isInteger(peso) ||
      peso <= 0 ||
      peso > MAX_SALIDA
    ) {
      throw new ImagenError(
        422,
        "REGISTRO_IMAGEN_INVALIDO"
      );
    }

    const extensiones = {
      "image/jpeg": ["jpg", "jpeg"],
      "image/png": ["png"],
      "image/webp": ["webp"],
    }[mime];

    const rutaValida = extensiones.some(
      (extension) =>
        ruta === `${businessId}/${imageId}.${extension}`
    );

    if (!rutaValida) {
      throw new ImagenError(
        403,
        "RUTA_NO_AUTORIZADA"
      );
    }

    const {
      data: { session },
      error: errorSesion,
    } = await supabase.auth.getSession();

    if (
      errorSesion ||
      !session ||
      !session.access_token ||
      session.user.id !== contexto.usuarioId
    ) {
      throw new ImagenError(
        401,
        "SESION_DESCARGA_NO_AUTORIZADA"
      );
    }

    // Firma temporal con la sesion autorizada.
    const {
      data: firma,
      error: errorFirma,
    } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(ruta, FIRMA_SEGUNDOS);

    if (
      errorFirma ||
      !firma ||
      !firma.signedUrl
    ) {
      throw new ImagenError(
        502,
        "FIRMA_TEMPORAL_NO_DISPONIBLE"
      );
    }

    // El enlace firmado permanece dentro del servidor.
    const contenido =
      await descargarImagenFirmada(
        firma.signedUrl,
        ruta,
        peso
      );

    const imagenSegura =
      await optimizarImagen(contenido, mime);

    return responderImagen(imagenSegura);
  } catch (error) {
    return responderError(error);
  }
}
