import "server-only";

// FidelizaPRO | Hotmart API oficial, exclusivamente en el servidor.
// Nunca se devuelven credenciales, tokens ni cuerpos de error al navegador.

const TOKEN_ENDPOINT = "https://api-sec-vlc.hotmart.com/security/oauth/token";
const API_ORIGIN = "https://developers.hotmart.com";
const REQUEST_TIMEOUT_MS = 12000;

export class HotmartApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly status?: number,
  ) {
    super(code);
    this.name = "HotmartApiError";
  }
}

type Token = { value: string; expiresAt: number };
let tokenCache: Token | null = null;
let inFlight: Promise<Token> | null = null;

function asObject(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function credentials() {
  const clientId = process.env.HOTMART_CLIENT_ID?.trim();
  const clientSecret = process.env.HOTMART_CLIENT_SECRET?.trim();
  const basic = process.env.HOTMART_BASIC_TOKEN?.trim().replace(/^Basic\s+/i, "");

  if (!clientId || !clientSecret || !basic || !/^[A-Za-z0-9+/]+={0,2}$/.test(basic)) {
    throw new HotmartApiError("credentials_missing_or_invalid");
  }
  return { clientId, clientSecret, basic };
}

async function requestToken(): Promise<Token> {
  const { clientId, clientSecret, basic } = credentials();
  const url = new URL(TOKEN_ENDPOINT);
  // Formato de autenticacion client_credentials documentado por Hotmart.
  url.searchParams.set("grant_type", "client_credentials");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("client_secret", clientSecret);

  let result: Response;
  try {
    result = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Basic " + basic, "Content-Type": "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    // No conservar el error bruto: puede contener la URL de autenticacion.
    throw new HotmartApiError("authentication_unavailable");
  }
  if (!result.ok) throw new HotmartApiError("authentication_rejected", result.status);

  let data: Record<string, unknown> | null;
  try {
    data = asObject(await result.json());
  } catch {
    throw new HotmartApiError("authentication_invalid_response");
  }

  const accessToken = data?.access_token;
  const expiresIn = Number(data?.expires_in);
  if (typeof accessToken !== "string" || !accessToken || /[\r\n]/.test(accessToken) ||
      !Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new HotmartApiError("authentication_invalid_response");
  }

  const token: Token = { value: accessToken, expiresAt: Date.now() + expiresIn * 1000 };
  tokenCache = token;
  return token;
}

async function getToken(): Promise<Token> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60000) return tokenCache;
  if (inFlight) return inFlight;
  const pending = requestToken();
  inFlight = pending;
  try {
    return await pending;
  } finally {
    if (inFlight === pending) inFlight = null;
  }
}

function invalidateToken(token: Token) {
  if (tokenCache === token) tokenCache = null;
}

// Solo rutas internas de lectura de Hotmart; no acepta destinos externos.
// La llamada no cambia precios, productos, ventas ni suscripciones.
export async function hotmartGetJson(
  path: string,
  params: Record<string, string> = {},
): Promise<unknown> {
  const allowed = /^\/(?:products\/api\/v1\/products(?:\/[A-Za-z0-9-]+\/(?:plans|offers))?|payments\/api\/v1\/(?:sales\/history|subscriptions(?:\/[A-Za-z0-9._:-]+\/purchases)?))$/;
  if (!allowed.test(path)) throw new HotmartApiError("invalid_api_path");

  const url = new URL(path, API_ORIGIN);
  if (url.origin !== API_ORIGIN) throw new HotmartApiError("invalid_api_path");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getToken();
    let result: Response;
    try {
      result = await fetch(url, {
        method: "GET",
        headers: { Authorization: "Bearer " + token.value, Accept: "application/json" },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new HotmartApiError("api_unavailable");
    }
    if (result.status === 401 && attempt === 0) {
      invalidateToken(token);
      continue;
    }
    if (!result.ok) throw new HotmartApiError("api_rejected", result.status);
    try {
      return await result.json();
    } catch {
      throw new HotmartApiError("api_invalid_response");
    }
  }
  throw new HotmartApiError("authentication_rejected", 401);
}
