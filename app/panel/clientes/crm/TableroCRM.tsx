
"use client";

import { useState } from "react";
import {
  Users,
  Phone,
  CalendarClock,
  ShoppingBag,
  MessageCircle,
  Search,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Cliente = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  points_balance: number;
  contactado: boolean;
  seguimientos_pendientes: number;
  seguimiento_id: string | null;
  seguimiento_motivo: string | null;
  seguimiento_fecha: string | null;
  estado_seguimiento: string;
  tiene_compras_visitas: boolean;
  columna_personalizada: string | null;
};

type Columna = {
  id: string;
  key: string;
  name: string;
  color: string;
  icon: string;
};

type Tablero = {
  clientes: Cliente[];
  columnas_personalizadas: Columna[];
  orden: string[];
  indicadores: {
    total_clientes: number;
    sin_contactar: number;
    seguimiento_pendiente: number;
    compras_visitas: number;
    periodo_desde: string;
    periodo_hasta: string;
  };
  total_filtrados: number;
  has_more: boolean;
  time_zone: string;
};

type Props = {
  businessId: string;
  datosIniciales: Tablero | null;
};

const BASE = [
  {
    key: "sin_contactar",
    name: "Sin contactar",
    color: "#64748B",
  },
  {
    key: "contactados",
    name: "Contactados",
    color: "#16A34A",
  },
  {
    key: "seguimiento",
    name: "Seguimiento pendiente",
    color: "#D97706",
  },
  {
    key: "compras",
    name: "Compras y visitas",
    color: "#0D9488",
  },
];

const ESTADOS: Record<
  string,
  { texto: string; color: string }
> = {
  vencido: {
    texto: "Vencido",
    color: "#F87171",
  },
  hoy: {
    texto: "Hoy",
    color: "#FBBF24",
  },
  proximo: {
    texto: "Próximo",
    color: "#60A5FA",
  },
  completado: {
    texto: "Completado",
    color: "#4ADE80",
  },
  sin_fecha: {
    texto: "Sin fecha",
    color: "#94A3B8",
  },
  sin_seguimiento: {
    texto: "Sin seguimiento",
    color: "#94A3B8",
  },
};

function pertenece(
  cliente: Cliente,
  columna: string
) {
  if (columna === "compras") {
    return cliente.tiene_compras_visitas;
  }

  if (columna === "seguimiento") {
    return cliente.seguimientos_pendientes > 0;
  }

  if (columna.startsWith("custom:")) {
    return (
      cliente.columna_personalizada ===
      columna.slice(7)
    );
  }

  if (cliente.columna_personalizada) {
    return false;
  }

  if (columna === "sin_contactar") {
    return !cliente.contactado;
  }

  if (columna === "contactados") {
    return cliente.contactado;
  }

  return false;
}

export default function TableroCRM({
  businessId,
  datosIniciales,
}: Props) {
  const [supabase] = useState(() => createClient());

  const [datos, setDatos] =
    useState<Tablero | null>(datosIniciales);

  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(
    datosIniciales ? "" : "No se pudo cargar el CRM."
  );

  const [seleccionado, setSeleccionado] =
    useState<Cliente | null>(null);

  async function consultar(
    nuevoFiltro = filtro,
    agregar = false
  ) {
    if (cargando) return;

    setCargando(true);
    setError("");

    try {
      const { data, error: rpcError } =
        await supabase.rpc(
          "crm_consultar_tablero",
          {
            p_business_id: businessId,
            p_desde:
              datos?.indicadores.periodo_desde ??
              null,
            p_hasta:
              datos?.indicadores.periodo_hasta ??
              null,
            p_busqueda: busqueda || null,
            p_filtro: nuevoFiltro,
            p_limit: 100,
            p_offset: agregar
              ? datos?.clientes.length ?? 0
              : 0,
          }
        );

      if (rpcError || !data) {
        throw new Error("Consulta no disponible");
      }

      const resultado = data as Tablero;

      setDatos((anterior) => ({
        ...resultado,
        clientes:
          agregar && anterior
            ? Array.from(
                new Map(
                  [
                    ...anterior.clientes,
                    ...resultado.clientes,
                  ].map((c) => [c.id, c])
                ).values()
              )
            : resultado.clientes,
      }));

      setFiltro(nuevoFiltro);
    } catch {
      setError(
        "No se pudo actualizar el tablero."
      );
    } finally {
      setCargando(false);
    }
  }

  const columnasDisponibles = [
    ...BASE,
    ...(datos?.columnas_personalizadas ?? []),
  ];

  const columnas = (
    datos?.orden ?? BASE.map((c) => c.key)
  )
    .map((key) =>
      columnasDisponibles.find(
        (c) => c.key === key
      )
    )
    .filter(
      (
        c
      ): c is (typeof columnasDisponibles)[number] =>
        Boolean(c)
    );

  const indicadores = [
    {
      nombre: "Total clientes",
      valor: datos?.indicadores.total_clientes,
      filtro: "todos",
      color: "#2563EB",
      Icono: Users,
    },
    {
      nombre: "Sin contactar",
      valor: datos?.indicadores.sin_contactar,
      filtro: "sin_contactar",
      color: "#64748B",
      Icono: Phone,
    },
    {
      nombre: "Seguimiento pendiente",
      valor:
        datos?.indicadores.seguimiento_pendiente,
      filtro: "seguimiento",
      color: "#D97706",
      Icono: CalendarClock,
    },
    {
      nombre: "Compras y visitas",
      valor: datos?.indicadores.compras_visitas,
      filtro: "compras",
      color: "#0D9488",
      Icono: ShoppingBag,
    },
  ];

  function fecha(valor: string | null) {
    if (!valor) return "Sin fecha programada";

    return new Intl.DateTimeFormat("es-CO", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: datos?.time_zone ?? "UTC",
    }).format(new Date(valor));
  }

  function tarjeta(cliente: Cliente) {
    const estado =
      ESTADOS[cliente.estado_seguimiento] ??
      ESTADOS.sin_seguimiento;

    const iniciales = cliente.full_name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p.charAt(0).toUpperCase())
      .join("");

    const telefono = (cliente.phone ?? "")
      .replace(/\D/g, "");

    const whatsappValido =
      telefono.length >= 11 &&
      telefono.length <= 15;

    return (
      <article
        className="crm-card"
        key={cliente.id}
      >
        <div className="crm-identidad">
          <span className="crm-avatar">
            {iniciales}
          </span>

          <div className="crm-nombre">
            <strong>{cliente.full_name}</strong>
            <small>Cliente registrado</small>
          </div>

          <div className="crm-puntos">
            <strong>
              {cliente.points_balance}
            </strong>
            <small>Puntos</small>
          </div>
        </div>

        <div className="crm-seguimiento">
          <strong style={{ color: estado.color }}>
            {estado.texto}
          </strong>

          {cliente.seguimiento_id && (
            <>
              <b>
                {fecha(cliente.seguimiento_fecha)}
              </b>
              <span>
                {cliente.seguimiento_motivo}
              </span>
            </>
          )}
        </div>

        <div className="crm-acciones">
          <button
            type="button"
            className="crm-azul"
            onClick={() =>
              setSeleccionado(cliente)
            }
          >
            <CalendarClock size={15} />
            Seguimiento
          </button>

          {whatsappValido ? (
            <a
              className="crm-verde"
              href={`https://wa.me/${telefono}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={15} />
              WhatsApp
            </a>
          ) : (
            <button
              type="button"
              className="crm-verde"
              disabled
              title="Se requiere teléfono internacional"
            >
              <MessageCircle size={15} />
              WhatsApp
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <section className="crm">
      <header className="crm-header">
        <div>
          <h1>CRM y seguimiento</h1>
          <p>
            Gestiona tus clientes y oportunidades.
          </p>
        </div>

        <button
          className="crm-control"
          disabled={cargando}
          onClick={() => void consultar()}
        >
          <RefreshCw size={17} />
          Actualizar
        </button>
      </header>

      <div className="crm-indicadores">
        {indicadores.map(
          ({ nombre, valor, color, Icono, filtro: f }) => (
            <button
              key={f}
              type="button"
              disabled={cargando}
              aria-pressed={filtro === f}
              className="crm-indicador"
              style={{ background: color }}
              onClick={() => void consultar(f)}
            >
              <Icono size={23} />
              <strong>{valor ?? "—"}</strong>
              <span>{nombre}</span>
            </button>
          )
        )}
      </div>

      <div className="crm-herramientas">
        <form
          className="crm-busqueda"
          onSubmit={(e) => {
            e.preventDefault();
            void consultar();
          }}
        >
          <input
            value={busqueda}
            maxLength={150}
            placeholder="Buscar nombre, teléfono o correo"
            onChange={(e) =>
              setBusqueda(e.target.value)
            }
          />

          <button
            className="crm-control"
            disabled={cargando}
            type="submit"
            aria-label="Buscar"
          >
            <Search size={18} />
          </button>
        </form>

        <select
          value={filtro}
          disabled={cargando}
          onChange={(e) =>
            void consultar(e.target.value)
          }
        >
          <option value="todos">Todos</option>
          <option value="sin_contactar">
            Sin contactar
          </option>
          <option value="contactados">
            Contactados
          </option>
          <option value="seguimiento">
            Seguimiento pendiente
          </option>
          <option value="hoy">Hoy</option>
          <option value="vencidos">
            Vencidos
          </option>
          <option value="proximos">
            Próximos
          </option>
          <option value="compras">
            Compras y visitas
          </option>
        </select>
      </div>

      {error && (
        <p role="alert" className="crm-error">
          {error}
        </p>
      )}

      {cargando && (
        <p role="status">Actualizando tablero...</p>
      )}

      <div className="crm-tablero">
        {columnas.map((columna) => {
          const clientes = (
            datos?.clientes ?? []
          ).filter((c) =>
            pertenece(c, columna.key)
          );

          return (
            <section
              className="crm-columna"
              key={columna.key}
            >
              <header
                className="crm-columna-header"
                style={{
                  borderTopColor: columna.color,
                }}
              >
                <strong>{columna.name}</strong>
                <span>{clientes.length}</span>
              </header>

              <div className="crm-tarjetas">
                {clientes.map(tarjeta)}

                {clientes.length === 0 && (
                  <p className="crm-vacio">
                    Sin clientes visibles
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {datos?.has_more && (
        <button
          className="crm-control"
          disabled={cargando}
          onClick={() =>
            void consultar(filtro, true)
          }
        >
          Cargar más clientes
        </button>
      )}

      {seleccionado && (
        <div
          className="crm-overlay"
          onClick={() => setSeleccionado(null)}
        >
          <section
            className="crm-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Detalle de seguimiento"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>{seleccionado.full_name}</h2>
            <p>
              Seguimientos pendientes:{" "}
              {seleccionado.seguimientos_pendientes}
            </p>
            <p>
              {seleccionado.seguimiento_motivo ??
                "Sin seguimiento programado"}
            </p>
            <p>
              {fecha(
                seleccionado.seguimiento_fecha
              )}
            </p>
            <button
              className="crm-control"
              onClick={() =>
                setSeleccionado(null)
              }
            >
              Cerrar
            </button>
          </section>
        </div>
      )}

      <style jsx global>{`
        .crm {
          width: 100%;
          min-width: 0;
          padding: 16px;
          color: var(--fp-text);
        }

        .crm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }

        .crm-header h1 {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
        }

        .crm-header p {
          margin: 5px 0 0;
          color: var(--fp-muted);
          font-size: 14px;
        }

        .crm-indicadores {
          display: grid;
          grid-template-columns:
            repeat(4, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 18px;
        }

        .crm-indicador {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
          color: white;
          border: 2px solid transparent;
          border-radius: 10px;
          padding: 15px;
          cursor: pointer;
          text-align: left;
        }

        .crm-indicador[aria-pressed="true"] {
          border-color: #2dd4bf;
        }

        .crm-indicador strong {
          font-size: 27px;
        }

        .crm-indicador span {
          font-size: 13px;
        }

        .crm-herramientas {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 18px;
        }

        .crm-busqueda {
          display: flex;
          flex: 1 1 260px;
          gap: 6px;
        }

        .crm input,
        .crm select,
        .crm-control {
          min-height: 42px;
          border: 1px solid var(--fp-border);
          background: var(--fp-field);
          color: var(--fp-text);
          border-radius: 8px;
          padding: 8px 12px;
          font-size: 13px;
        }

        .crm input {
          width: 100%;
          min-width: 0;
        }

        .crm-control {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
        }

        .crm-tablero {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          align-items: stretch;
          padding-bottom: 14px;
          min-height: 440px;
        }

        .crm-columna {
          flex: 1 0 270px;
          min-width: 270px;
          border: 1px solid var(--fp-border);
          background: var(--fp-surface);
          border-radius: 10px;
          overflow: hidden;
        }

        .crm-columna-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 6px;
          padding: 14px 10px;
          border-top: 4px solid;
          border-bottom: 1px solid var(--fp-border);
          font-size: 13px;
        }

        .crm-columna-header span {
          background: var(--fp-surface-alt);
          border-radius: 6px;
          padding: 3px 7px;
        }

        .crm-tarjetas {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 9px;
        }

        .crm-card {
          background: var(--fp-field);
          border: 1px solid var(--fp-border);
          border-radius: 10px;
          padding: 11px;
        }

        .crm-identidad {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
        }

        .crm-avatar {
          flex: 0 0 36px;
          height: 36px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: #2563eb;
          color: white;
          font-size: 13px;
          font-weight: 700;
        }

        .crm-nombre {
          flex: 1;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .crm-nombre strong {
          font-size: 13px;
        }

        .crm-card small {
          display: block;
          font-size: 10px;
          color: var(--fp-muted);
        }

        .crm-puntos {
          text-align: right;
          color: #14b8a6;
          font-size: 18px;
        }

        .crm-seguimiento {
          display: flex;
          flex-direction: column;
          gap: 5px;
          background: var(--fp-surface-alt);
          border-radius: 7px;
          padding: 10px;
          min-height: 65px;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .crm-acciones {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          margin-top: 10px;
        }

        .crm-acciones button,
        .crm-acciones a {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border: 0;
          border-radius: 6px;
          min-height: 40px;
          font-size: 11px;
          color: white;
          text-decoration: none;
          cursor: pointer;
        }

        .crm-azul {
          background: #2563eb;
        }

        .crm-verde {
          background: #15803d;
        }

        .crm button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .crm-vacio {
          padding: 15px 5px;
          text-align: center;
          font-size: 12px;
          color: var(--fp-muted);
        }

        .crm-error {
          color: #ef4444;
          padding: 10px;
        }

        .crm-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(0, 0, 0, 0.65);
          display: grid;
          place-items: center;
          padding: 16px;
        }

        .crm-modal {
          width: 100%;
          max-width: 440px;
          background: var(--fp-surface);
          border: 1px solid var(--fp-border);
          border-radius: 12px;
          padding: 20px;
          color: var(--fp-text);
        }

        .crm :focus-visible {
          outline: 2px solid #14b8a6;
          outline-offset: 2px;
        }

        @media (max-width: 760px) {
          .crm {
            padding: 10px;
          }

          .crm-indicadores {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }

          .crm-columna {
            flex: 0 0 285px;
          }
        }
      `}</style>
    </section>
  );
}
