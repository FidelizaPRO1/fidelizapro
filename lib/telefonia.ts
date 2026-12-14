import {
  parsePhoneNumberFromString,
  isSupportedCountry,
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js/max";

export type TelefonoNormalizado = {
  valido: boolean;
  internacional: string | null;
  whatsapp: string | null;
  nacional: string | null;
  pais: CountryCode | null;
};

export function obtenerPaisTelefono(
  pais?: string | null
): CountryCode | undefined {
  const codigo = pais?.trim().toUpperCase();

  if (!codigo || !isSupportedCountry(codigo)) {
    return undefined;
  }

  return codigo as CountryCode;
}

export function obtenerPaisesTelefono() {
  return getCountries().map((pais) => ({
    pais,
    prefijo: `+${getCountryCallingCode(pais)}`,
  }));
}

export function normalizarTelefono(
  valor?: string | null,
  paisPredeterminado?: string | null
): TelefonoNormalizado {
  const invalido: TelefonoNormalizado = {
    valido: false,
    internacional: null,
    whatsapp: null,
    nacional: null,
    pais: null,
  };

  if (!valor?.trim()) return invalido;

  let entrada = valor.trim();

  if (!/^[+\d\s().-]+$/.test(entrada)) {
    return invalido;
  }

  entrada = entrada.replace(/[\s().-]/g, "");

  if (entrada.startsWith("00")) {
    entrada = `+${entrada.slice(2)}`;
  }

  const pais = obtenerPaisTelefono(paisPredeterminado);

  try {
    const telefono = parsePhoneNumberFromString(
      entrada,
      {
        defaultCountry: pais,
        extract: false,
      }
    );

    if (!telefono || !telefono.isValid()) {
      return invalido;
    }

    return {
      valido: true,
      internacional: telefono.number,
      whatsapp: telefono.number.replace(/\D/g, ""),
      nacional: telefono.nationalNumber,
      pais: telefono.country ?? null,
    };
  } catch {
    return invalido;
  }
}

export function obtenerEnlaceWhatsApp(
  valor?: string | null,
  paisPredeterminado?: string | null
): string | null {
  const telefono = normalizarTelefono(
    valor,
    paisPredeterminado
  );

  if (!telefono.valido || !telefono.whatsapp) {
    return null;
  }

  return `https://wa.me/${telefono.whatsapp}`;
}
