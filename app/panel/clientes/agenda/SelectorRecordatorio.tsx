"use client";

import { useEffect, useState } from "react";

type Props = {
  opciones: { valor: string; etiqueta: string }[];
  actual: string;
  instante: number | null;
  campo: string;
  boton: string;
  guardar: string;
  aviso: string;
  incompatible: string;
  zonaNoDisponible: string;
  seleccionar: string;
};

export default function SelectorRecordatorio(p: Props) {
  const [ahora, setAhora] = useState<number | null>(null);
  const [valor, setValor] = useState(p.actual);

  useEffect(() => {
    const actualizar = () => setAhora(Date.now());
    actualizar();
    const timer = window.setInterval(actualizar, 1000);
    window.addEventListener("focus", actualizar);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", actualizar);
    };
  }, []);

  useEffect(() => setValor(p.actual), [p.actual, p.instante]);

  function disponible(v: string, tiempo = ahora) {
    if (v === "") return true;
    return tiempo !== null && p.instante !== null &&
      p.instante - Number(v) * 60000 > tiempo;
  }

  const valido = disponible(valor);
  const hayBloqueadas = ahora !== null && p.opciones.some(o => !disponible(o.valor));

  return (
    <div className="space-y-2">
      <select
        name="minutes"
        className={p.campo}
        value={valor}
        onChange={e => setValor(e.target.value)}
        aria-label={p.seleccionar}
      >
        {p.opciones.map(o => (
          <option key={o.valor} value={o.valor} disabled={!disponible(o.valor)}>
            {!disponible(o.valor) ? "🔒 " : ""}{o.etiqueta}
          </option>
        ))}
      </select>
      {p.instante === null && valor !== "" && <p role="alert" className="text-xs text-red-500">{p.zonaNoDisponible}</p>}
      {p.instante !== null && hayBloqueadas && (
        <p role={!valido ? "alert" : undefined} className={!valido ? "text-xs text-red-500" : "text-xs opacity-70"}>{p.incompatible}</p>
      )}
      <button type="submit" className={p.boton} disabled={!valido}
        onClick={e => {
          if (!disponible(valor, Date.now())) {
            e.preventDefault();
            setAhora(Date.now());
          }
        }}>
        {p.guardar}
      </button>
    </div>
  );
}
