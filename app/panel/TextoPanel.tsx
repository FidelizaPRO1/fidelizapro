
"use client";

import { useIdiomaPanel } from "./EstructuraPanel";
import { traducir, obtenerLocale } from "./IdiomasPanel";

export function TextoPanel({ clave }: { clave: string }) {
  const idioma = useIdiomaPanel();
  return <>{traducir(idioma, clave)}</>;
}

export function NumeroPanel({
  valor,
}: {
  valor: number | null;
}) {
  const idioma = useIdiomaPanel();

  return (
    <>
      {valor === null
        ? "—"
        : valor.toLocaleString(obtenerLocale(idioma))}
    </>
  );
}

export function FechaPanel({ fecha }: { fecha: string }) {
  const idioma = useIdiomaPanel();
  const valor = new Date(fecha);

  if (!Number.isFinite(valor.getTime())) return <>—</>;

  return (
    <time
      dateTime={fecha}
      style={{ fontSize: 12, opacity: 0.8 }}
    >
      {new Intl.DateTimeFormat(obtenerLocale(idioma), {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "America/Bogota",
      }).format(valor)}
    </time>
  );
}
