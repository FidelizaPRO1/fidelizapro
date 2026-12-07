
"use client";

import { useState, type CSSProperties } from "react";

type Regla = {
  id: string;
  name: string;
  rule_type: string;
  is_active: boolean;
  required_months: number | null;
  grace_months: number;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  reglas: Regla[];
  nombreNegocio: string;
};

const colores = {
  fondo: "#111827",
  tarjeta: "#1F2937",
  turquesa: "#14B8A6",
  claro: "#5EEAD4",
  dorado: "#F5B942",
  texto: "#F9FAFB",
  secundario: "#9CA3AF",
  borde: "#374151",
  verde: "#34D399",
  rojo: "#FCA5A5",
};

const ejemplos: Record<
  string,
  {
    unidad: string;
    meta: string;
    nombre: string;
    descripcion: string;
    recompensa: string;
  }
> = {
  purchase_amount: {
    unidad: "compras elegibles",
    meta: "Ej. 5",
    nombre: "Ej. Compradores VIP",
    descripcion:
      "Ej. Completa cinco compras elegibles y recibe un descuento.",
    recompensa: "Ej. Un descuento del 20 %",
  },
  eligible_service: {
    unidad: "servicios elegibles",
    meta: "Ej. 5",
    nombre: "Ej. Cortes VIP",
    descripcion:
      "Ej. Realiza cinco cortes y recibe uno gratis.",
    recompensa: "Ej. Un corte de cabello gratis",
  },
  confirmed_purchase: {
    unidad: "compras confirmadas",
    meta: "Ej. 10",
    nombre: "Ej. Almuerzos premiados",
    descripcion:
      "Ej. Compra diez almuerzos y recibe uno gratis.",
    recompensa: "Ej. Un almuerzo gratis",
  },
  confirmed_visit: {
    unidad: "visitas confirmadas",
    meta: "Ej. 8",
    nombre: "Ej. Clientes frecuentes",
    descripcion:
      "Ej. Completa ocho visitas y recibe una sesión gratis.",
    recompensa: "Ej. Una sesión gratis",
  },
  consecutive_months: {
    unidad: "mensualidades",
    meta: "Según la regla seleccionada",
    nombre: "Ej. Socios VIP",
    descripcion:
      "Ej. Completa seis mensualidades y recibe un mes gratis.",
    recompensa: "Ej. Un mes de gimnasio gratis",
  },
  product_quantity: {
    unidad: "productos",
    meta: "Ej. 10",
    nombre: "Ej. Clientes VIP Templo Barber",
    descripcion:
      "Ej. Compra diez productos y recibe una cuchilla gratis.",
    recompensa: "Ej. Una cuchilla gratis",
  },
};

const secciones = [
  {
    titulo: "Información del programa",
    descripcion: "Dale identidad a tu programa",
    icono: "✦",
  },
  {
    titulo: "Condiciones de acumulación",
    descripcion: "Define cómo avanzarán tus clientes",
    icono: "◎",
  },
  {
    titulo: "Recompensa del cliente",
    descripcion: "Premia la fidelidad de tus clientes",
    icono: "🎁",
  },
  {
    titulo: "Vigencia del programa",
    descripcion: "Establece la duración del programa",
    icono: "◷",
  },
  {
    titulo: "Vista previa del programa",
    descripcion: "Revisa el resultado final",
    icono: "◉",
  },
];

const campo: CSSProperties = {
  width: "100%",
  minHeight: 46,
  boxSizing: "border-box",
  border: `1px solid ${colores.borde}`,
  borderRadius: 10,
  padding: "12px 14px",
  background: colores.fondo,
  color: colores.texto,
  fontSize: 14,
  outlineColor: colores.turquesa,
  colorScheme: "dark",
};

const etiqueta: CSSProperties = {
  display: "block",
  fontSize: 14,
  fontWeight: 600,
  color: colores.texto,
  marginBottom: 8,
};

const ayuda: CSSProperties = {
  fontSize: 12,
  lineHeight: 1.6,
  color: colores.secundario,
  margin: "7px 0 0",
};

const boton: CSSProperties = {
  minHeight: 44,
  padding: "12px 18px",
  border: 0,
  borderRadius: 10,
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
};

const grupo: CSSProperties = {
  display: "grid",
  gap: 18,
};

function Obligatorio() {
  return (
    <span
      style={{
        color: colores.rojo,
        marginLeft: 4,
      }}
    >
      *
    </span>
  );
}

function Validacion({
  correcto,
  mostrar,
  mensaje,
}: {
  correcto: boolean;
  mostrar: boolean;
  mensaje: string;
}) {
  if (!correcto && !mostrar) return null;

  return (
    <p
      aria-live="polite"
      style={{
        fontSize: 12,
        lineHeight: 1.5,
        margin: "7px 0 0",
        color: correcto
          ? colores.verde
          : colores.rojo,
      }}
    >
      {correcto
        ? "✓ Campo completado correctamente."
        : mensaje}
    </p>
  );
}

export default function FormularioProgramas({
  negocioId,
  usuarioId,
  reglas,
  nombreNegocio,
}: Props) {
  const [seccionAbierta, setSeccionAbierta] =
    useState<number | null>(0);

  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] =
    useState("");
  const [reglaId, setReglaId] = useState("");
  const [meta, setMeta] = useState("");
  const [recompensa, setRecompensa] =
    useState("");
  const [dias, setDias] = useState("30");
  const [vigencia, setVigencia] = useState<
    "" | "con_fecha" | "sin_fecha"
  >("");
  const [fecha, setFecha] = useState("");

  const [tocados, setTocados] = useState<
    Record<string, boolean>
  >({});

  const reglasActivas = reglas.filter(
    (regla) => regla.is_active
  );

  const reglaSeleccionada = reglasActivas.find(
    (regla) => regla.id === reglaId
  );

  const ejemplo =
    ejemplos[reglaSeleccionada?.rule_type || ""] ||
    ejemplos.product_quantity;

  const esMensual =
    reglaSeleccionada?.rule_type ===
    "consecutive_months";

  const metaReal = esMensual
    ? reglaSeleccionada?.required_months || 0
    : Number(meta);

  const nombreValido =
    nombre.trim().length > 0 &&
    nombre.trim().length <= 120;

  const descripcionValida =
    descripcion.length <= 1000;

  const metaValida =
    Number.isInteger(metaReal) &&
    metaReal > 0 &&
    metaReal <= 2147483647;

  const recompensaValida =
    recompensa.trim().length > 0 &&
    recompensa.trim().length <= 120;

  const diasValidos =
    Number.isInteger(Number(dias)) &&
    Number(dias) > 0 &&
    Number(dias) <= 2147483647;

  const fechaValida =
    /^\d{4}-\d{2}-\d{2}$/.test(fecha) &&
    Number.isFinite(
      Date.parse(`${fecha}T00:00:00Z`)
    );

  const vigenciaValida =
    vigencia === "sin_fecha" ||
    (vigencia === "con_fecha" && fechaValida);

  const completas = [
    nombreValido && descripcionValida,
    Boolean(reglaSeleccionada) && metaValida,
    recompensaValida && diasValidos,
    vigenciaValida,
  ];

  const cantidadCompletas =
    completas.filter(Boolean).length;

  const porcentaje = cantidadCompletas * 25;

  const configuracionCompleta =
    completas.every(Boolean);

  const prefijo = `programa-${negocioId}`;

  function marcarCampo(nombreCampo: string) {
    setTocados((anterior) => ({
      ...anterior,
      [nombreCampo]: true,
    }));
  }

  function continuar(indice: number) {
    const camposPorSeccion = [
      ["nombre", "descripcion"],
      ["regla", "meta"],
      ["recompensa", "dias"],
      ["vigencia", "fecha"],
    ];

    const nuevos: Record<string, boolean> = {};

    for (const nombreCampo of
      camposPorSeccion[indice] || []) {
      nuevos[nombreCampo] = true;
    }

    setTocados((anterior) => ({
      ...anterior,
      ...nuevos,
    }));

    if (completas[indice]) {
      setSeccionAbierta(indice + 1);
    }
  }

  function limpiarFormulario() {
    if (
      !window.confirm(
        "¿Deseas limpiar la información del formulario?"
      )
    ) {
      return;
    }

    setNombre("");
    setDescripcion("");
    setReglaId("");
    setMeta("");
    setRecompensa("");
    setDias("30");
    setVigencia("");
    setFecha("");
    setTocados({});
    setSeccionAbierta(0);
  }

  function renderizarSeccion(indice: number) {
    switch (indice) {
      case 0:
        return (
          <div style={grupo}>
            <div>
              <label
                htmlFor={`${prefijo}-nombre`}
                style={etiqueta}
              >
                Nombre del programa
                <Obligatorio />
              </label>

              <input
                id={`${prefijo}-nombre`}
                style={campo}
                value={nombre}
                maxLength={120}
                placeholder={ejemplo.nombre}
                onChange={(e) =>
                  setNombre(e.target.value)
                }
                onBlur={() =>
                  marcarCampo("nombre")
                }
                required
                aria-invalid={
                  tocados.nombre && !nombreValido
                }
              />

              <p style={ayuda}>
                Escribe un nombre atractivo y fácil
                de reconocer para tus clientes.
              </p>

              <Validacion
                correcto={nombreValido}
                mostrar={!!tocados.nombre}
                mensaje="Debes escribir el nombre del programa."
              />
            </div>

            <div>
              <label
                htmlFor={`${prefijo}-descripcion`}
                style={etiqueta}
              >
                Descripción (opcional)
              </label>

              <textarea
                id={`${prefijo}-descripcion`}
                style={{
                  ...campo,
                  minHeight: 100,
                  resize: "vertical",
                }}
                value={descripcion}
                maxLength={1000}
                placeholder={ejemplo.descripcion}
                onChange={(e) =>
                  setDescripcion(e.target.value)
                }
              />

              <p style={ayuda}>
                Explica brevemente cómo funciona
                el programa y qué beneficio ofrece.
              </p>

              <p
                style={{
                  ...ayuda,
                  textAlign: "right",
                }}
              >
                {descripcion.length}/1000
              </p>
            </div>
          </div>
        );

      case 1:
        return (
          <div style={grupo}>
            <div>
              <label
                htmlFor={`${prefijo}-regla`}
                style={etiqueta}
              >
                Regla de fidelización
                <Obligatorio />
              </label>

              <select
                id={`${prefijo}-regla`}
                style={campo}
                value={reglaId}
                onChange={(e) => {
                  setReglaId(e.target.value);
                  setMeta("");
                  setTocados((anterior) => ({
                    ...anterior,
                    regla: true,
                    meta: false,
                  }));
                }}
                required
              >
                <option value="">
                  Selecciona una regla activa
                </option>

                {reglasActivas.map((regla) => (
                  <option
                    key={regla.id}
                    value={regla.id}
                  >
                    {regla.name}
                  </option>
                ))}
              </select>

              {reglasActivas.length === 0 && (
                <p
                  style={{
                    ...ayuda,
                    color: colores.dorado,
                  }}
                >
                  Primero debes crear y activar
                  una regla de fidelización en
                  la sección correspondiente.
                </p>
              )}

              <Validacion
                correcto={!!reglaSeleccionada}
                mostrar={!!tocados.regla}
                mensaje="Selecciona una regla de fidelización."
              />
            </div>

            {reglaSeleccionada && (
              <>
                <div>
                  <label
                    htmlFor={`${prefijo}-meta`}
                    style={etiqueta}
                  >
                    Cantidad de {ejemplo.unidad}
                    <Obligatorio />
                  </label>

                  <input
                    id={`${prefijo}-meta`}
                    style={campo}
                    type="number"
                    min={1}
                    max={2147483647}
                    step={1}
                    value={
                      esMensual
                        ? metaReal || ""
                        : meta
                    }
                    readOnly={esMensual}
                    placeholder={ejemplo.meta}
                    onChange={(e) =>
                      setMeta(e.target.value)
                    }
                    onBlur={() =>
                      marcarCampo("meta")
                    }
                    required
                  />

                  <p style={ayuda}>
                    {esMensual
                      ? "La meta se obtiene automáticamente de la regla mensual seleccionada."
                      : `Indica cuántas unidades de ${ejemplo.unidad} debe completar el cliente para obtener su recompensa.`}
                  </p>

                  <Validacion
                    correcto={metaValida}
                    mostrar={
                      !!tocados.meta || esMensual
                    }
                    mensaje="La meta debe ser un número entero mayor que cero."
                  />
                </div>

                {esMensual && (
                  <div
                    style={{
                      background: "#123333",
                      border:
                        "1px solid #23504F",
                      borderRadius: 12,
                      padding: 16,
                    }}
                  >
                    <strong
                      style={{
                        color: colores.claro,
                      }}
                    >
                      Condiciones mensuales
                    </strong>

                    <p style={ayuda}>
                      Mensualidades requeridas:{" "}
                      {metaReal}
                    </p>

                    <p style={ayuda}>
                      Meses de gracia:{" "}
                      {
                        reglaSeleccionada.grace_months
                      }
                    </p>

                    <p style={ayuda}>
                      Los meses de gracia se
                      toman de la regla existente.
                    </p>
                  </div>
                )}

                <div
                  style={{
                    background: "#0B1120",
                    border:
                      "1px solid #23504F",
                    borderRadius: 12,
                    padding: 16,
                  }}
                >
                  <strong
                    style={{
                      color: colores.dorado,
                    }}
                  >
                    ✦ Así funcionará
                  </strong>

                  <p
                    style={{
                      ...ayuda,
                      color: "#CBD5E1",
                    }}
                  >
                    El cliente deberá completar{" "}
                    {metaValida ? metaReal : "—"}{" "}
                    {ejemplo.unidad} para alcanzar
                    su recompensa.
                  </p>

                  <div
                    style={{
                      display: "flex",
                      gap: 5,
                      marginTop: 14,
                    }}
                  >
                    {Array.from({
                      length: Math.min(
                        10,
                        metaValida ? metaReal : 10
                      ),
                    }).map((_, i) => (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          height: 8,
                          background:
                            colores.borde,
                          borderRadius: 20,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        );

      case 2:
        return (
          <div style={grupo}>
            <div>
              <label
                htmlFor={`${prefijo}-recompensa`}
                style={etiqueta}
              >
                Nombre de la recompensa
                <Obligatorio />
              </label>

              <input
                id={`${prefijo}-recompensa`}
                style={campo}
                value={recompensa}
                maxLength={120}
                placeholder={ejemplo.recompensa}
                onChange={(e) =>
                  setRecompensa(e.target.value)
                }
                onBlur={() =>
                  marcarCampo("recompensa")
                }
                required
              />

              <p style={ayuda}>
                Describe el beneficio que
                recibirá el cliente al completar
                la meta.
              </p>

              <Validacion
                correcto={recompensaValida}
                mostrar={!!tocados.recompensa}
                mensaje="Debes escribir la recompensa."
              />
            </div>

            <div>
              <span style={etiqueta}>
                Plazo de reclamación
                <Obligatorio />
              </span>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(65px, 1fr))",
                  gap: 8,
                }}
              >
                {[7, 15, 30, 60, 90].map(
                  (cantidad) => (
                    <button
                      key={cantidad}
                      type="button"
                      aria-pressed={
                        dias === String(cantidad)
                      }
                      onClick={() =>
                        setDias(String(cantidad))
                      }
                      style={{
                        ...boton,
                        background:
                          dias === String(cantidad)
                            ? "#164E4A"
                            : colores.tarjeta,
                        color:
                          dias === String(cantidad)
                            ? colores.claro
                            : colores.texto,
                        border: `1px solid ${
                          dias === String(cantidad)
                            ? colores.turquesa
                            : colores.borde
                        }`,
                        padding: "12px 6px",
                      }}
                    >
                      <div
                        style={{ fontSize: 20 }}
                      >
                        {cantidad}
                      </div>

                      <div
                        style={{ fontSize: 11 }}
                      >
                        días
                      </div>
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={`${prefijo}-dias`}
                style={etiqueta}
              >
                Personalizar cantidad de días
              </label>

              <input
                id={`${prefijo}-dias`}
                style={campo}
                type="number"
                min={1}
                max={2147483647}
                step={1}
                value={dias}
                placeholder="Ej. 45"
                onChange={(e) =>
                  setDias(e.target.value)
                }
                onBlur={() =>
                  marcarCampo("dias")
                }
                required
              />

              <p style={ayuda}>
                El plazo comienza cuando el
                cliente obtiene su recompensa,
                no cuando inicia el programa.
              </p>

              <Validacion
                correcto={diasValidos}
                mostrar={!!tocados.dias}
                mensaje="Ingresa una cantidad válida de días."
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                background:
                  "linear-gradient(135deg, #30291B, #191C25)",
                border: "1px solid #78602F",
                borderRadius: 14,
                padding: 18,
              }}
            >
              <span
                aria-hidden="true"
                style={{ fontSize: 36 }}
              >
                🎁
              </span>

              <div>
                <p style={ayuda}>
                  Tu próxima recompensa
                </p>

                <strong
                  style={{
                    display: "block",
                    color: colores.dorado,
                    fontSize: 18,
                    marginTop: 5,
                    overflowWrap: "anywhere",
                  }}
                >
                  {recompensa ||
                    ejemplo.recompensa.replace(
                      "Ej. ",
                      ""
                    )}
                </strong>

                <p style={ayuda}>
                  Disponible durante{" "}
                  {diasValidos ? dias : "—"} días
                  desde su obtención.
                </p>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div style={grupo}>
            <span style={etiqueta}>
              Selecciona la vigencia
              <Obligatorio />
            </span>

            {[
              {
                valor: "con_fecha" as const,
                icono: "◷",
                titulo: "Con fecha de vencimiento",
                detalle:
                  "Ideal para campañas temporales.",
              },
              {
                valor: "sin_fecha" as const,
                icono: "∞",
                titulo: "Sin fecha de vencimiento",
                detalle:
                  "Ideal para programas permanentes.",
              },
            ].map((opcion) => (
              <button
                key={opcion.valor}
                type="button"
                aria-pressed={
                  vigencia === opcion.valor
                }
                onClick={() => {
                  setVigencia(opcion.valor);
                  marcarCampo("vigencia");
                }}
                style={{
                  ...boton,
                  display: "flex",
                  alignItems: "center",
                  textAlign: "left",
                  gap: 12,
                  padding: 16,
                  background:
                    vigencia === opcion.valor
                      ? "#123333"
                      : colores.tarjeta,
                  color: colores.texto,
                  border: `1px solid ${
                    vigencia === opcion.valor
                      ? colores.turquesa
                      : colores.borde
                  }`,
                }}
              >
                <span
                  style={{
                    color: colores.claro,
                    fontSize: 28,
                  }}
                >
                  {opcion.icono}
                </span>

                <span style={{ flex: 1 }}>
                  {opcion.titulo}

                  <span
                    style={{
                      ...ayuda,
                      display: "block",
                      fontWeight: 400,
                    }}
                  >
                    {opcion.detalle}
                  </span>
                </span>

                <span
                  style={{
                    color:
                      vigencia === opcion.valor
                        ? colores.verde
                        : colores.secundario,
                    fontSize: 20,
                  }}
                >
                  {vigencia === opcion.valor
                    ? "✓"
                    : "○"}
                </span>
              </button>
            ))}

            {vigencia === "con_fecha" && (
              <div>
                <label
                  htmlFor={`${prefijo}-fecha`}
                  style={etiqueta}
                >
                  Fecha de finalización
                  <Obligatorio />
                </label>

                <input
                  id={`${prefijo}-fecha`}
                  type="date"
                  style={campo}
                  value={fecha}
                  onChange={(e) =>
                    setFecha(e.target.value)
                  }
                  onBlur={() =>
                    marcarCampo("fecha")
                  }
                  required
                />

                <p style={ayuda}>
                  Selecciona el último día de
                  vigencia del programa.
                </p>

                <Validacion
                  correcto={fechaValida}
                  mostrar={!!tocados.fecha}
                  mensaje="Debes seleccionar una fecha válida."
                />
              </div>
            )}

            <Validacion
              correcto={vigenciaValida}
              mostrar={!!tocados.vigencia}
              mensaje="Completa la vigencia del programa."
            />

            <div
              style={{
                background: "#25231B",
                border: "1px solid #78602F",
                borderRadius: 12,
                padding: 15,
                color: colores.dorado,
                fontSize: 13,
                lineHeight: 1.7,
              }}
            >
              Las recompensas ya obtenidas
              conservarán su propio plazo de
              reclamación. El vencimiento del
              programa no elimina el historial.
            </div>
          </div>
        );

      case 4:
        return (
          <div style={grupo}>
            <p style={ayuda}>
              Vista ilustrativa de cómo se
              presentará el programa al cliente.
            </p>

            <div
              style={{
                background:
                  "linear-gradient(145deg, #080D17, #1F2937)",
                border: "1px solid #78602F",
                borderRadius: 18,
                padding: 22,
                overflowWrap: "anywhere",
              }}
            >
              <div
                style={{
                  textAlign: "center",
                  color: colores.dorado,
                  fontSize: 17,
                  fontWeight: 800,
                  letterSpacing: 1,
                }}
              >
                ♛ {nombreNegocio}
              </div>

              <div
                style={{
                  borderTop:
                    "1px solid #374151",
                  margin: "18px 0",
                }}
              />

              <h3
                style={{
                  color: colores.texto,
                  fontSize: 20,
                  margin: "0 0 8px",
                  textAlign: "center",
                }}
              >
                {nombre || "Nombre del programa"}
              </h3>

              <p
                style={{
                  ...ayuda,
                  textAlign: "center",
                }}
              >
                {descripcion ||
                  "Programa de fidelización"}
              </p>

              <div
                style={{
                  width: 136,
                  height: 136,
                  margin: "24px auto",
                  border: "9px solid #374151",
                  borderTopColor:
                    colores.turquesa,
                  borderRadius: "50%",
                  boxSizing: "border-box",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <strong
                  style={{
                    fontSize: 24,
                    color: colores.texto,
                  }}
                >
                  0/{metaValida ? metaReal : "—"}
                </strong>

                <span
                  style={{
                    color: colores.secundario,
                    fontSize: 11,
                    textAlign: "center",
                  }}
                >
                  {ejemplo.unidad}
                </span>
              </div>

              <div
                style={{
                  height: 8,
                  borderRadius: 20,
                  background: colores.borde,
                  marginBottom: 20,
                }}
              />

              <div
                style={{
                  background: "#25231B",
                  border:
                    "1px solid #78602F",
                  borderRadius: 12,
                  padding: 16,
                }}
              >
                <p style={ayuda}>
                  🎁 Próxima recompensa
                </p>

                <strong
                  style={{
                    display: "block",
                    color: colores.dorado,
                    fontSize: 18,
                    marginTop: 6,
                  }}
                >
                  {recompensa ||
                    "Recompensa pendiente"}
                </strong>

                <p style={ayuda}>
                  Plazo de reclamación:{" "}
                  {diasValidos ? dias : "—"} días.
                </p>
              </div>

              <p style={ayuda}>
                Vigencia:{" "}
                {vigencia === "sin_fecha"
                  ? "Sin fecha de vencimiento"
                  : fecha ||
                    "Pendiente de configurar"}
              </p>
            </div>

            <p
              aria-live="polite"
              style={{
                fontSize: 13,
                color: configuracionCompleta
                  ? colores.verde
                  : colores.rojo,
              }}
            >
              {configuracionCompleta
                ? "✓ Todos los campos obligatorios están completos."
                : `Faltan ${
                    4 - cantidadCompletas
                  } secciones por completar.`}
            </p>
          </div>
        );

      default:
        return null;
    }
  }

  return (
    <section
      aria-label="Programas de fidelización"
      data-business-id={negocioId}
      data-user-id={usuarioId}
      style={{
        background: "#0B1120",
        color: colores.texto,
        border: "1px solid #334155",
        borderRadius: 20,
        padding: "clamp(12px, 3vw, 24px)",
        display: "grid",
        gap: 18,
        boxSizing: "border-box",
        width: "100%",
      }}
    >
      <div
        style={{
          background:
            "linear-gradient(125deg, #164E63, #111827 85%)",
          border: "1px solid #23504F",
          borderRadius: 16,
          padding: "24px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <span
            style={{
              color: colores.claro,
              fontSize: 11,
              letterSpacing: 2,
              fontWeight: 800,
            }}
          >
            FIDELIZAPRO
          </span>

          <h2
            style={{
              fontSize: "clamp(20px, 4vw, 28px)",
              lineHeight: 1.25,
              margin: "10px 0",
              color: colores.texto,
            }}
          >
            Programas de fidelización
          </h2>

          <p
            style={{
              ...ayuda,
              color: "#CBD5E1",
            }}
          >
            Convierte cada compra en una
            oportunidad para premiar a tus
            clientes.
          </p>
        </div>

        <span
          aria-hidden="true"
          style={{
            fontSize: 42,
            color: colores.dorado,
          }}
        >
          🎁
        </span>
      </div>

      <div
        style={{
          background: colores.tarjeta,
          borderRadius: 14,
          padding: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <strong>
              Progreso de configuración
            </strong>

            <p style={ayuda}>
              {cantidadCompletas} de 4 secciones
              completadas
            </p>
          </div>

          <strong
            style={{
              color: colores.claro,
              fontSize: 26,
            }}
          >
            {porcentaje}%
          </strong>
        </div>

        <div
          role="progressbar"
          aria-label="Progreso de configuración"
          aria-valuenow={porcentaje}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{
            display: "flex",
            gap: 5,
            marginTop: 14,
          }}
        >
          {completas.map((completa, indice) => (
            <div
              key={indice}
              style={{
                flex: 1,
                height: 7,
                borderRadius: 20,
                background: completa
                  ? colores.turquesa
                  : colores.borde,
                transition:
                  "background 180ms ease",
              }}
            />
          ))}
        </div>
      </div>

      {secciones.map((seccion, indice) => {
        const abierta =
          seccionAbierta === indice;

        const completada =
          indice < 4
            ? completas[indice]
            : configuracionCompleta;

        return (
          <div
            key={seccion.titulo}
            style={{
              background: abierta
                ? "#12252F"
                : colores.fondo,
              border: `1px solid ${
                abierta
                  ? colores.turquesa
                  : "#334155"
              }`,
              borderRadius: 14,
              overflow: "hidden",
              transition:
                "border-color 180ms ease",
            }}
          >
            <button
              type="button"
              id={`${prefijo}-titulo-${indice}`}
              aria-expanded={abierta}
              aria-controls={`${prefijo}-contenido-${indice}`}
              onClick={() =>
                setSeccionAbierta(
                  abierta ? null : indice
                )
              }
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                textAlign: "left",
                gap: 12,
                padding: 15,
                border: 0,
                background: "transparent",
                color: colores.texto,
                cursor: "pointer",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  flexShrink: 0,
                  width: 44,
                  height: 44,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: 12,
                  background: abierta
                    ? "#164E4A"
                    : colores.tarjeta,
                  color:
                    indice === 2
                      ? colores.dorado
                      : colores.claro,
                  fontSize: 24,
                }}
              >
                {seccion.icono}
              </span>

              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                }}
              >
                <strong
                  style={{
                    display: "block",
                    color: abierta
                      ? colores.claro
                      : colores.texto,
                    fontSize: 14,
                  }}
                >
                  {indice + 1}. {seccion.titulo}
                </strong>

                <span
                  style={{
                    ...ayuda,
                    display: "block",
                    marginTop: 4,
                  }}
                >
                  {seccion.descripcion}
                </span>

                <span
                  style={{
                    display: "block",
                    marginTop: 5,
                    fontSize: 11,
                    color: completada
                      ? colores.verde
                      : colores.rojo,
                  }}
                >
                  {completada
                    ? "✓ Completado"
                    : indice === 4
                    ? "Pendiente de revisión"
                    : "Pendiente de completar"}
                </span>
              </span>

              {completada && (
                <span
                  aria-hidden="true"
                  style={{
                    color: colores.verde,
                    fontSize: 20,
                  }}
                >
                  ✓
                </span>
              )}

              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke={colores.turquesa}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  flexShrink: 0,
                  transform: abierta
                    ? "rotate(180deg)"
                    : "rotate(0deg)",
                  transition:
                    "transform 180ms ease",
                }}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {abierta && (
              <div
                id={`${prefijo}-contenido-${indice}`}
                role="region"
                aria-labelledby={`${prefijo}-titulo-${indice}`}
                style={{
                  borderTop:
                    "1px solid #23504F",
                  padding: 18,
                  display: "grid",
                  gap: 18,
                }}
              >
                <span
                  style={{
                    color: colores.claro,
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: 1,
                  }}
                >
                  {indice < 4
                    ? `PASO 0${indice + 1} / 04`
                    : "RESUMEN DEL PROGRAMA"}
                </span>

                {renderizarSeccion(indice)}

                {indice < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      continuar(indice)
                    }
                    style={{
                      ...boton,
                      width: "100%",
                      background:
                        completas[indice]
                          ? colores.turquesa
                          : "#334155",
                      color:
                        completas[indice]
                          ? "#071D1B"
                          : colores.texto,
                    }}
                  >
                    {completas[indice]
                      ? "Continuar →"
                      : "Revisar campos pendientes"}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={limpiarFormulario}
          style={{
            ...boton,
            background: colores.tarjeta,
            border:
              "1px solid #475569",
            color: colores.texto,
          }}
        >
          Limpiar formulario
        </button>

        <button
          type="button"
          disabled
          style={{
            ...boton,
            background: "#334155",
            color: colores.secundario,
            cursor: "not-allowed",
          }}
        >
          Guardar borrador
        </button>

        <button
          type="button"
          disabled
          style={{
            ...boton,
            background: "#334155",
            color: colores.secundario,
            cursor: "not-allowed",
          }}
        >
          Guardar y publicar
        </button>
      </div>

      <p style={ayuda}>
        <span style={{ color: colores.rojo }}>
          *
        </span>{" "}
        Campos obligatorios.
      </p>

      <p
        style={{
          ...ayuda,
          color: colores.dorado,
        }}
      >
        El guardado y la publicación estarán
        disponibles cuando finalice la conexión
        segura con el motor de fidelización.
      </p>
    </section>
  );
}
