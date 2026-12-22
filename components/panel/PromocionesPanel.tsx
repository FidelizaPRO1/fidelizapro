
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import {
  Tag,
  Plus,
  RefreshCw,
  Image as ImageIcon,
  Eye,
  Pencil,
  Pause,
  Play,
  Archive,
  Trash2,
  CalendarDays,
  Clock,
  MessageCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Upload,
  Search,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  obtenerResumenPromociones,
  listarPromociones,
  guardarPromocion,
  cambiarEstadoPromocion,
  listarImagenesPromociones,
  subirImagenPromocion,
  eliminarImagenPromocion,
  urlImagenPromocion,
  calcularDescuento,
  nuevaSolicitud,
  nuevaSolicitudImagen,
  nuevaSolicitudEliminacion,
} from "@/lib/promociones/acciones";

import type {
  FiltroPromocion,
  AccionPromocion,
  SolicitudImagen,
  SolicitudEliminacion,
} from "@/lib/promociones/acciones";

type Registro = Record<string, unknown>;

type Pestana = "promociones" | "imagenes" | "cliente";

type Editor = {
  id: string | null;
  title: string;
  conditions: string;
  normalPrice: string;
  offerPrice: string;
  startDate: string;
  endDate: string;
  imagenExistente: boolean;
};

type Confirmacion =
  | {
      tipo: "estado";
      item: Registro;
      accion: AccionPromocion;
      titulo: string;
      mensaje: string;
    }
  | {
      tipo: "imagen";
      item: Registro;
      titulo: string;
      mensaje: string;
    };

const FILTROS: {
  value: FiltroPromocion;
  label: string;
}[] = [
  { value: "all", label: "Todas las promociones" },
  { value: "active", label: "Activas" },
  { value: "scheduled", label: "Programadas" },
  { value: "draft", label: "Borradores" },
  { value: "paused", label: "Pausadas" },
  { value: "ended", label: "Finalizadas" },
  { value: "expired", label: "Vencidas" },
  { value: "archived", label: "Archivadas" },
];

const ESTADOS: Record<string, string> = {
  active: "Activa",
  scheduled: "Programada",
  draft: "Borrador",
  paused: "Pausada",
  ended: "Finalizada",
  expired: "Vencida",
  archived: "Archivada",
  ready: "Disponible",
  reserved: "Pendiente de carga",
  deletion_pending: "Eliminación pendiente",
  deleted: "Eliminada",
};

function registro(valor: unknown): Registro {
  return (
    valor !== null &&
    typeof valor === "object" &&
    !Array.isArray(valor)
  )
    ? (valor as Registro)
    : {};
}

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

function numero(valor: unknown): number {
  const resultado = Number(valor ?? 0);
  return Number.isFinite(resultado) ? resultado : 0;
}

function registros(valor: unknown): Registro[] {
  return Array.isArray(valor)
    ? valor.map(registro)
    : [];
}

function fechaVisible(valor: unknown): string {
  const fecha = texto(valor).slice(0, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return "Sin fecha";
  }

  const [ano, mes, dia] = fecha.split("-");
  return `${dia}/${mes}/${ano}`;
}

function fechaHoy(zona: string): string {
  try {
    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: zona || "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const parte = (tipo: string) =>
      partes.find((p) => p.type === tipo)?.value ?? "";

    return `${parte("year")}-${parte("month")}-${parte("day")}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function dinero(
  valor: unknown,
  moneda: string
): string {
  try {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: moneda || "COP",
    }).format(numero(valor));
  } catch {
    return `${moneda} ${numero(valor).toLocaleString("es-CO")}`;
  }
}

function obtenerWhatsApp(valor: unknown): string {
  const original = texto(valor).trim();

  if (!original) return "";

  let telefono = original;

  try {
    if (original.startsWith("https://")) {
      const url = new URL(original);

      if (url.hostname === "wa.me") {
        telefono = url.pathname.slice(1);
      } else if (url.hostname === "api.whatsapp.com") {
        telefono = url.searchParams.get("phone") ?? "";
      } else {
        return "";
      }
    }
  } catch {
    return "";
  }

  if (!/^[+\d\s()-]+$/.test(telefono)) {
    return "";
  }

  telefono = telefono.replace(/\D/g, "");

  return /^[1-9]\d{7,14}$/.test(telefono)
    ? telefono
    : "";
}

function mensajeError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "No fue posible completar la operación.";
}

function Estado({ valor }: { valor: string }) {
  return (
    <span className={`fp-promo-estado ${valor}`}>
      {ESTADOS[valor] || valor}
    </span>
  );
}

export default function PromocionesPanel({
  businessId,
}: {
  businessId: string;
}) {
  const [resumen, setResumen] = useState<Registro>({});
  const [promociones, setPromociones] =
    useState<Registro[]>([]);
  const [imagenes, setImagenes] =
    useState<Registro[]>([]);

  const [pestana, setPestana] =
    useState<Pestana>("promociones");

  const [filtro, setFiltro] =
    useState<FiltroPromocion>("all");

  const [busqueda, setBusqueda] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] =
    useState("");

  const [pagina, setPagina] = useState(1);
  const [paginas, setPaginas] = useState(1);
  const [total, setTotal] = useState(0);

  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const [editor, setEditor] =
    useState<Editor | null>(null);

  const [archivo, setArchivo] =
    useState<File | null>(null);

  const [vistaArchivo, setVistaArchivo] =
    useState("");

  const [confirmacion, setConfirmacion] =
    useState<Confirmacion | null>(null);

  const secuencia = useRef(0);

  const solicitudes = useRef(
    new Map<string, string>()
  );

  const solicitudesImagen = useRef(
    new Map<string, SolicitudImagen>()
  );

  const solicitudesEliminar = useRef(
    new Map<string, SolicitudEliminacion>()
  );

  const moneda = texto(resumen.currency_code) || "COP";

  const puedeGestionar =
    ["owner", "admin"].includes(texto(resumen.role));

  const imagenesUsadas = numero(resumen.images_used);
  const maxImagenes = numero(resumen.max_images);

  const disponibles = Math.max(
    0,
    maxImagenes - imagenesUsadas
  );

  function requestId(clave: string): string {
    let id = solicitudes.current.get(clave);

    if (!id) {
      id = nuevaSolicitud();
      solicitudes.current.set(clave, id);
    }

    return id;
  }

  const cargar = useCallback(async () => {
    const actual = ++secuencia.current;

    setCargando(true);

    try {
      const [datos, lista, biblioteca] =
        await Promise.all([
          obtenerResumenPromociones(businessId),

          listarPromociones(
            businessId,
            pestana === "cliente" ? "active" : filtro,
            pestana === "cliente" ? "" : busquedaAplicada,
            pagina
          ),

          listarImagenesPromociones(businessId),
        ]);

      if (actual !== secuencia.current) return;

      setResumen(datos);
      setPromociones(registros(lista.items));
      setImagenes(registros(biblioteca.items));
      setTotal(numero(lista.total));
      setPaginas(Math.max(1, numero(lista.pages)));

      const ultimaPagina = Math.max(
        1,
        numero(lista.pages)
      );

      if (pagina > ultimaPagina) {
        setPagina(ultimaPagina);
      }
    } catch (e) {
      if (actual === secuencia.current) {
        setError(mensajeError(e));
      }
    } finally {
      if (actual === secuencia.current) {
        setCargando(false);
      }
    }
  }, [
    businessId,
    pestana,
    filtro,
    pagina,
    busquedaAplicada,
  ]);

  useEffect(() => {
    void cargar();

    return () => {
      secuencia.current++;
    };
  }, [cargar]);

  useEffect(() => {
    if (!archivo) {
      setVistaArchivo("");
      return;
    }

    const url = URL.createObjectURL(archivo);
    setVistaArchivo(url);

    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  function cambiarPestana(valor: Pestana) {
    setPestana(valor);
    setPagina(1);
    setError("");
  }

  function seleccionarFiltro(valor: FiltroPromocion) {
    setPestana("promociones");
    setFiltro(valor);
    setPagina(1);
  }

  function nuevaPromocion() {
    setArchivo(null);
    setError("");
    setAviso("");

    setEditor({
      id: null,
      title: "",
      conditions: "",
      normalPrice: "",
      offerPrice: "",
      startDate: fechaHoy(texto(resumen.time_zone)),
      endDate: "",
      imagenExistente: false,
    });
  }

  function editarPromocion(item: Registro) {
    setArchivo(null);
    setError("");
    setAviso("");

    const id = texto(item.id);

    setEditor({
      id,
      title: texto(item.title),
      conditions: texto(item.conditions),
      normalPrice: String(item.normal_price ?? ""),
      offerPrice: String(item.offer_price ?? ""),
      startDate: texto(item.start_date),
      endDate: texto(item.end_date),

      imagenExistente: Boolean(
        registro(item.image).id ||
        imagenes.some(
          (imagen) =>
            imagen.promotion_id === id &&
            imagen.image_status !== "deleted"
        )
      ),
    });
  }

  function actualizarEditor(
    campo: keyof Editor,
    valor: string
  ) {
    setEditor((anterior) =>
      anterior
        ? { ...anterior, [campo]: valor }
        : null
    );
  }

  function cerrarEditor() {
    if (ocupado) return;

    setEditor(null);
    setArchivo(null);
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();

    if (!editor || ocupado || !puedeGestionar) {
      return;
    }

    const precioNormal = Number(editor.normalPrice);
    const precioOferta = Number(editor.offerPrice);

    if (!editor.title.trim()) {
      setError("Escribe el nombre del producto.");
      return;
    }

    if (
      !Number.isFinite(precioNormal) ||
      !Number.isFinite(precioOferta) ||
      precioNormal <= 0 ||
      precioOferta <= 0 ||
      precioOferta >= precioNormal
    ) {
      setError(
        "El precio de oferta debe ser mayor que cero y menor que el precio normal."
      );

      return;
    }

    if (
      !editor.startDate ||
      !editor.endDate ||
      editor.endDate < editor.startDate
    ) {
      setError("Comprueba las fechas de vigencia.");
      return;
    }

    setOcupado(true);
    setError("");
    setAviso("");

    let promocionGuardada = false;

    try {
      const datos = {
        promotionId: editor.id,
        title: editor.title,
        conditions: editor.conditions,
        normalPrice: precioNormal,
        offerPrice: precioOferta,
        startDate: editor.startDate,
        endDate: editor.endDate,
      };

      const clave = `guardar:${JSON.stringify(datos)}`;

      const resultado = await guardarPromocion(
        businessId,
        datos,
        requestId(clave)
      );

      const promotionId =
        texto(resultado.promotion_id) || editor.id;

      if (!promotionId) {
        throw new Error(
          "No se recibió el identificador de la promoción."
        );
      }

      solicitudes.current.delete(clave);
      promocionGuardada = true;

      setEditor((anterior) =>
        anterior
          ? { ...anterior, id: promotionId }
          : null
      );

      if (archivo && !editor.imagenExistente) {
        const claveImagen = [
          promotionId,
          archivo.name,
          archivo.size,
          archivo.lastModified,
        ].join(":");

        let solicitud =
          solicitudesImagen.current.get(claveImagen);

        if (!solicitud) {
          solicitud = nuevaSolicitudImagen();

          solicitudesImagen.current.set(
            claveImagen,
            solicitud
          );
        }

        await subirImagenPromocion(
          businessId,
          promotionId,
          archivo,
          solicitud
        );

        solicitudesImagen.current.delete(claveImagen);
      }

      setEditor(null);
      setArchivo(null);
      setAviso("Promoción guardada correctamente.");

      await cargar();
    } catch (e) {
      setError(
        promocionGuardada
          ? `La promoción quedó guardada. ${mensajeError(e)}`
          : mensajeError(e)
      );

      await cargar();
    } finally {
      setOcupado(false);
    }
  }

  function solicitarEstado(
    item: Registro,
    accion: AccionPromocion
  ) {
    const titulos: Record<AccionPromocion, string> = {
      publish: "Publicar promoción",
      pause: "Pausar promoción",
      end: "Finalizar promoción",
      archive: "Archivar promoción",
    };

    const mensajes: Record<AccionPromocion, string> = {
      publish:
        "La promoción estará visible durante su vigencia.",
      pause:
        "La promoción dejará de mostrarse al cliente.",
      end:
        "La promoción finalizará y dejará de estar disponible.",
      archive:
        "La promoción quedará conservada en el archivo.",
    };

    setConfirmacion({
      tipo: "estado",
      item,
      accion,
      titulo: titulos[accion],
      mensaje: mensajes[accion],
    });
  }

  function solicitarEliminarImagen(item: Registro) {
    setConfirmacion({
      tipo: "imagen",
      item,
      titulo: "Eliminar imagen",
      mensaje:
        "La imagen se eliminará del almacenamiento y el cupo se liberará cuando el sistema confirme la eliminación.",
    });
  }

  async function ejecutarConfirmacion() {
    if (!confirmacion || ocupado || !puedeGestionar) {
      return;
    }

    setOcupado(true);
    setError("");
    setAviso("");

    try {
      if (confirmacion.tipo === "estado") {
        const id = texto(confirmacion.item.id);
        const clave = `${id}:${confirmacion.accion}`;

        await cambiarEstadoPromocion(
          businessId,
          id,
          confirmacion.accion,
          requestId(clave)
        );

        solicitudes.current.delete(clave);

        setAviso(
          "Estado de la promoción actualizado."
        );
      } else {
        const id = texto(confirmacion.item.image_id);

        let solicitud =
          solicitudesEliminar.current.get(id);

        if (!solicitud) {
          solicitud = nuevaSolicitudEliminacion();

          solicitudesEliminar.current.set(
            id,
            solicitud
          );
        }

        await eliminarImagenPromocion(
          businessId,
          texto(confirmacion.item.promotion_id),
          id,
          solicitud
        );

        solicitudesEliminar.current.delete(id);

        setAviso("Imagen eliminada y cupo liberado.");
      }

      setConfirmacion(null);

      await cargar();
    } catch (e) {
      setError(mensajeError(e));
      await cargar();
    } finally {
      setOcupado(false);
    }
  }

  function abrirWhatsApp(item: Registro) {
    const telefono = obtenerWhatsApp(resumen.whatsapp);

    if (!telefono) {
      setError(
        "Configura el WhatsApp del negocio con su código internacional."
      );

      return;
    }

    const mensaje =
      `¡Hola! 👋 Me interesa el producto ` +
      `"${texto(item.title)}" que vi en las promociones de ` +
      `${texto(resumen.business_name) || "su negocio"}. ` +
      `Precio en oferta: ${dinero(
        item.offer_price,
        texto(item.currency_code) || moneda
      )}. ¿Está disponible?`;

    window.open(
      `https://wa.me/${telefono}?text=${encodeURIComponent(
        mensaje
      )}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function tarjeta(
    item: Registro,
    vistaCliente = false
  ) {
    const id = texto(item.id);
    const estado = texto(item.effective_status);
    const imagen = registro(item.image);

    const imagenDisponible =
      imagen.status === "ready" &&
      Boolean(imagen.id);

    const descuento = calcularDescuento(
      numero(item.normal_price),
      numero(item.offer_price)
    );

    const monedaItem =
      texto(item.currency_code) || moneda;

    const editable =
      ["draft", "paused"].includes(estado);

    return (
      <article key={id} className="fp-promo-card">
        <div className="fp-promo-foto">
          {imagenDisponible ? (
            <img
              src={urlImagenPromocion(
                businessId,
                texto(imagen.id)
              )}
              alt={texto(item.title)}
              loading="lazy"
            />
          ) : (
            <div className="fp-promo-sin-foto">
              <ImageIcon size={34} />
              <span>Sin imagen registrada</span>
            </div>
          )}

          {descuento > 0 && (
            <span className="fp-promo-descuento">
              -{descuento}%
            </span>
          )}

          {!vistaCliente && (
            <div className="fp-promo-foto-estado">
              <Estado valor={estado} />
            </div>
          )}
        </div>

        <div className="fp-promo-card-body">
          <h3>{texto(item.title)}</h3>

          <div className="fp-promo-precios">
            <div className="fp-promo-normal">
              {dinero(item.normal_price, monedaItem)}
            </div>

            <strong>
              {dinero(item.offer_price, monedaItem)}
            </strong>
          </div>

          <div className="fp-promo-ahorro">
            Ahorras{" "}
            {dinero(
              numero(item.normal_price) -
                numero(item.offer_price),
              monedaItem
            )}
          </div>

          <div className="fp-promo-vigencia">
            <CalendarDays size={15} />

            {fechaVisible(item.start_date)} —{" "}
            {fechaVisible(item.end_date)}
          </div>

          {texto(item.conditions) && (
            <p className="fp-promo-condiciones">
              {texto(item.conditions)}
            </p>
          )}

          {vistaCliente ? (
            <button
              className="fp-promo-btn whatsapp"
              onClick={() => abrirWhatsApp(item)}
            >
              <MessageCircle size={17} />
              Me interesa por WhatsApp
            </button>
          ) : puedeGestionar ? (
            <div className="fp-promo-card-actions">
              {editable && (
                <>
                  <button
                    className="fp-promo-btn"
                    disabled={ocupado}
                    onClick={() => editarPromocion(item)}
                  >
                    <Pencil size={15} />
                    Editar
                  </button>

                  <button
                    className="fp-promo-btn principal"
                    disabled={ocupado || !imagenDisponible}
                    onClick={() =>
                      solicitarEstado(item, "publish")
                    }
                  >
                    <Play size={15} />
                    Publicar
                  </button>
                </>
              )}

              {["active", "scheduled"].includes(estado) && (
                <button
                  className="fp-promo-btn"
                  disabled={ocupado}
                  onClick={() =>
                    solicitarEstado(item, "pause")
                  }
                >
                  <Pause size={15} />
                  Pausar
                </button>
              )}

              {["active", "scheduled", "paused"].includes(
                estado
              ) && (
                <button
                  className="fp-promo-btn advertencia"
                  disabled={ocupado}
                  onClick={() =>
                    solicitarEstado(item, "end")
                  }
                >
                  Finalizar
                </button>
              )}

              {["draft", "ended", "expired"].includes(
                estado
              ) && (
                <button
                  className="fp-promo-btn"
                  disabled={ocupado}
                  onClick={() =>
                    solicitarEstado(item, "archive")
                  }
                >
                  <Archive size={15} />
                  Archivar
                </button>
              )}
            </div>
          ) : null}
        </div>
      </article>
    );
  }

  const descuentoEditor = editor
    ? calcularDescuento(
        Number(editor.normalPrice),
        Number(editor.offerPrice)
      )
    : 0;

  return (
    <section className="fp-promo">
      <style>{CSS}</style>

      <header className="fp-promo-header">
        <div>
          <h1>
            <Tag size={28} />
            Promociones
          </h1>

          <p>
            Crea ofertas atractivas e impulsa nuevas compras.
          </p>
        </div>

        <div className="fp-promo-actions">
          <button
            className="fp-promo-btn"
            disabled={cargando || ocupado}
            onClick={() => {
              setError("");
              void cargar();
            }}
          >
            <RefreshCw size={16} />
            Actualizar
          </button>

          <button
            className="fp-promo-btn principal"
            disabled={cargando || ocupado || !puedeGestionar}
            onClick={nuevaPromocion}
          >
            <Plus size={18} />
            Nueva promoción
          </button>
        </div>
      </header>

      {error && (
        <div className="fp-promo-mensaje error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {aviso && (
        <div className="fp-promo-mensaje exito" role="status">
          <CheckCircle2 size={18} />
          <span>{aviso}</span>
          <button onClick={() => setAviso("")}>
            <X size={17} />
          </button>
        </div>
      )}

      <div className="fp-promo-kpis">
        {[
          {
            titulo: "Promociones activas",
            valor: resumen.active,
            filtro: "active",
            icono: <Tag size={20} />,
          },
          {
            titulo: "Programadas",
            valor: resumen.scheduled,
            filtro: "scheduled",
            icono: <CalendarDays size={20} />,
          },
          {
            titulo: "Borradores",
            valor: resumen.draft,
            filtro: "draft",
            icono: <Pencil size={20} />,
          },
          {
            titulo: "Próximas a vencer",
            valor: resumen.expiring_soon,
            filtro: "active",
            icono: <Clock size={20} />,
          },
        ].map((kpi) => (
          <button
            key={kpi.titulo}
            className="fp-promo-kpi"
            disabled={ocupado}
            onClick={() =>
              seleccionarFiltro(
                kpi.filtro as FiltroPromocion
              )
            }
          >
            <span className="fp-promo-kpi-icon">
              {kpi.icono}
            </span>

            <span>{kpi.titulo}</span>

            <strong>{numero(kpi.valor)}</strong>
          </button>
        ))}
      </div>

      <div className="fp-promo-cupo">
        <ImageIcon size={24} />

        <div className="fp-promo-cupo-info">
          <strong>
            Imágenes utilizadas: {imagenesUsadas} de{" "}
            {maxImagenes}
          </strong>

          <div className="fp-promo-progreso">
            <div
              style={{
                width: `${Math.min(
                  100,
                  maxImagenes
                    ? (imagenesUsadas / maxImagenes) * 100
                    : 0
                )}%`,
              }}
            />
          </div>

          <small>
            {disponibles} cupos disponibles · Optimización
            automática hasta 300 KB.
          </small>

          {maxImagenes > 0 && disponibles === 0 && (
            <small className="fp-promo-texto-rojo">
              Alcanzaste el límite. Elimina una imagen
              autorizada para liberar un cupo.
            </small>
          )}
        </div>

        <button
          className="fp-promo-btn"
          onClick={() => cambiarPestana("imagenes")}
        >
          Gestionar imágenes
        </button>
      </div>

      <nav className="fp-promo-tabs">
        <button
          className={
            pestana === "promociones" ? "seleccion" : ""
          }
          onClick={() => cambiarPestana("promociones")}
        >
          <Tag size={17} />
          Promociones
        </button>

        <button
          className={
            pestana === "imagenes" ? "seleccion" : ""
          }
          onClick={() => cambiarPestana("imagenes")}
        >
          <ImageIcon size={17} />
          Biblioteca de imágenes
        </button>

        <button
          className={
            pestana === "cliente" ? "seleccion" : ""
          }
          onClick={() => cambiarPestana("cliente")}
        >
          <Eye size={17} />
          Vista del cliente
        </button>
      </nav>

      {pestana === "promociones" && (
        <>
          <form
            className="fp-promo-filtros"
            onSubmit={(e) => {
              e.preventDefault();
              setPagina(1);
              setBusquedaAplicada(busqueda.trim());
            }}
          >
            <input
              placeholder="Buscar por nombre del producto"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />

            <select
              value={filtro}
              onChange={(e) =>
                seleccionarFiltro(
                  e.target.value as FiltroPromocion
                )
              }
            >
              {FILTROS.map((opcion) => (
                <option
                  key={opcion.value}
                  value={opcion.value}
                >
                  {opcion.label}
                </option>
              ))}
            </select>

            <button className="fp-promo-btn principal">
              <Search size={16} />
              Buscar
            </button>

            <button
              type="button"
              className="fp-promo-btn"
              onClick={() => {
                setBusqueda("");
                setBusquedaAplicada("");
                setFiltro("all");
                setPagina(1);
              }}
            >
              Restablecer filtros
            </button>
          </form>

          {cargando ? (
            <div className="fp-promo-vacio">
              Cargando promociones...
            </div>
          ) : promociones.length === 0 ? (
            <div className="fp-promo-vacio">
              <Tag size={42} />

              <strong>No hay promociones para mostrar</strong>

              <p>
                Crea una promoción o modifica los filtros.
              </p>

              {puedeGestionar && (
                <button
                  className="fp-promo-btn principal"
                  onClick={nuevaPromocion}
                >
                  <Plus size={17} />
                  Crear promoción
                </button>
              )}
            </div>
          ) : (
            <div className="fp-promo-grid">
              {promociones.map((item) => tarjeta(item))}
            </div>
          )}
        </>
      )}

      {pestana === "imagenes" && (
        <>
          <div className="fp-promo-bloque-titulo">
            <h2>Biblioteca de imágenes</h2>

            <p>
              Administra las imágenes individuales de tus
              promociones y libera cupos cuando lo necesites.
            </p>
          </div>

          {cargando ? (
            <div className="fp-promo-vacio">
              Cargando imágenes...
            </div>
          ) : imagenes.length === 0 ? (
            <div className="fp-promo-vacio">
              <ImageIcon size={42} />
              <strong>No hay imágenes registradas</strong>
              <p>
                Las imágenes aparecerán aquí después de
                incorporarlas a una promoción.
              </p>
            </div>
          ) : (
            <div className="fp-promo-grid">
              {imagenes.map((item) => (
                <article
                  key={texto(item.image_id)}
                  className="fp-promo-card"
                >
                  <div className="fp-promo-foto">
                    {item.image_status === "ready" ? (
                      <img
                        src={urlImagenPromocion(
                          businessId,
                          texto(item.image_id)
                        )}
                        alt={texto(item.title)}
                        loading="lazy"
                      />
                    ) : (
                      <div className="fp-promo-sin-foto">
                        <ImageIcon size={32} />
                      </div>
                    )}
                  </div>

                  <div className="fp-promo-card-body">
                    <h3>{texto(item.title)}</h3>

                    <Estado
                      valor={texto(item.image_status)}
                    />

                    <small>
                      {(
                        numero(item.size_bytes) / 1024
                      ).toFixed(1)}{" "}
                      KB
                    </small>

                    {puedeGestionar && (
                      <button
                        className="fp-promo-btn peligro"
                        disabled={
                          ocupado || item.can_delete !== true
                        }
                        onClick={() =>
                          solicitarEliminarImagen(item)
                        }
                      >
                        <Trash2 size={15} />
                        Eliminar imagen
                      </button>
                    )}

                    {item.can_delete !== true && (
                      <small>
                        Pausa o finaliza la promoción
                        antes de eliminar su imagen.
                      </small>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {pestana === "cliente" && (
        <>
          <div className="fp-promo-bloque-titulo">
            <h2>Vista previa del cliente</h2>

            <p>
              Solo aparecen las promociones activas
              dentro de su vigencia.
            </p>
          </div>

          {cargando ? (
            <div className="fp-promo-vacio">
              Cargando vista previa...
            </div>
          ) : promociones.length === 0 ? (
            <div className="fp-promo-vacio">
              <Tag size={42} />
              <strong>No hay promociones vigentes</strong>
            </div>
          ) : (
            <div className="fp-promo-grid">
              {promociones
                .filter(
                  (item) =>
                    item.effective_status === "active"
                )
                .map((item) => tarjeta(item, true))}
            </div>
          )}
        </>
      )}

      {pestana !== "imagenes" && total > 0 && (
        <div className="fp-promo-paginacion">
          <span>
            Registros: {total} · Página {pagina} de{" "}
            {paginas}
          </span>

          <div>
            <button
              className="fp-promo-btn"
              disabled={pagina <= 1 || cargando}
              onClick={() => setPagina((p) => p - 1)}
              aria-label="Página anterior"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              className="fp-promo-btn"
              disabled={pagina >= paginas || cargando}
              onClick={() => setPagina((p) => p + 1)}
              aria-label="Página siguiente"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {editor && (
        <div className="fp-promo-overlay">
          <section
            className="fp-promo-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Editor de promoción"
          >
            <div className="fp-promo-modal-header">
              <h2>
                {editor.id
                  ? "Editar promoción"
                  : "Nueva promoción"}
              </h2>

              <button
                type="button"
                className="fp-promo-btn"
                disabled={ocupado}
                onClick={cerrarEditor}
                aria-label="Cerrar"
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="fp-promo-editor"
              onSubmit={guardar}
            >
              <label>
                Nombre del producto *
                <input
                  required
                  value={editor.title}
                  disabled={ocupado}
                  onChange={(e) =>
                    actualizarEditor(
                      "title",
                      e.target.value
                    )
                  }
                  placeholder="Nombre del producto en oferta"
                />
              </label>

              <div className="fp-promo-form-grid">
                <label>
                  Precio normal ({moneda}) *
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    disabled={ocupado}
                    value={editor.normalPrice}
                    onChange={(e) =>
                      actualizarEditor(
                        "normalPrice",
                        e.target.value
                      )
                    }
                  />
                </label>

                <label>
                  Precio en oferta ({moneda}) *
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    disabled={ocupado}
                    value={editor.offerPrice}
                    onChange={(e) =>
                      actualizarEditor(
                        "offerPrice",
                        e.target.value
                      )
                    }
                  />
                </label>
              </div>

              <div className="fp-promo-descuento-editor">
                Descuento automático:{" "}
                <strong>{descuentoEditor}%</strong>
              </div>

              <div className="fp-promo-form-grid">
                <label>
                  Fecha de inicio *
                  <input
                    type="date"
                    required
                    disabled={ocupado}
                    value={editor.startDate}
                    onChange={(e) =>
                      actualizarEditor(
                        "startDate",
                        e.target.value
                      )
                    }
                  />
                </label>

                <label>
                  Fecha de vencimiento *
                  <input
                    type="date"
                    required
                    min={editor.startDate}
                    disabled={ocupado}
                    value={editor.endDate}
                    onChange={(e) =>
                      actualizarEditor(
                        "endDate",
                        e.target.value
                      )
                    }
                  />
                </label>
              </div>

              <small>
                La promoción dejará de estar disponible
                automáticamente al finalizar su vigencia.
              </small>

              <label>
                Condiciones de la promoción
                <textarea
                  rows={3}
                  disabled={ocupado}
                  value={editor.conditions}
                  onChange={(e) =>
                    actualizarEditor(
                      "conditions",
                      e.target.value
                    )
                  }
                  placeholder="Condiciones, disponibilidad y restricciones."
                />
              </label>

              <div className="fp-promo-upload">
                <strong>Imagen del producto</strong>

                {vistaArchivo && (
                  <div className="fp-promo-vista-archivo">
                    <img
                      src={vistaArchivo}
                      alt="Vista previa del encuadre de la promoción"
                    />
                  </div>
                )}

                {editor.imagenExistente ? (
                  <small>
                    La promoción ya tiene una imagen
                    asignada. Para cambiarla, elimina
                    primero la anterior desde la biblioteca.
                  </small>
                ) : (
                  <>
                    <label className="fp-promo-file">
                      <Upload size={22} />

                      {archivo
                        ? archivo.name
                        : "Seleccionar imagen"}

                      <small className="fp-promo-dimension">
                        1200 × 900 px · Formato horizontal recomendado (4:3)
                      </small>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={
                          ocupado ||
                          (disponibles === 0 && !archivo)
                        }
                        onChange={(e) =>
                          setArchivo(
                            e.target.files?.[0] ?? null
                          )
                        }
                      />
                    </label>

                    <small>
                      JPG, PNG o WebP. Hasta 10 MB
                      originales. Optimización automática
                      hasta 300 KB. Las imágenes de otras
                      proporciones se ajustan al cuadro sin
                      deformarse y pueden recortarse en los bordes.
                    </small>

                    {disponibles === 0 && !archivo && (
                      <small className="fp-promo-texto-rojo">
                        No hay cupos disponibles.
                      </small>
                    )}
                  </>
                )}
              </div>

              {error && (
                <div className="fp-promo-mensaje error">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <div className="fp-promo-actions">
                <button
                  type="button"
                  className="fp-promo-btn"
                  disabled={ocupado}
                  onClick={cerrarEditor}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="fp-promo-btn principal"
                  disabled={ocupado}
                >
                  {ocupado
                    ? "Guardando y procesando..."
                    : "Guardar promoción"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {confirmacion && (
        <div className="fp-promo-overlay">
          <section
            className="fp-promo-modal pequeno"
            role="dialog"
            aria-modal="true"
            aria-label={confirmacion.titulo}
          >
            <h2>{confirmacion.titulo}</h2>

            <p>{texto(confirmacion.item.title)}</p>

            <p>{confirmacion.mensaje}</p>

            {error && (
              <div className="fp-promo-mensaje error">
                {error}
              </div>
            )}

            <div className="fp-promo-actions">
              <button
                className="fp-promo-btn"
                disabled={ocupado}
                onClick={() => setConfirmacion(null)}
              >
                Cancelar
              </button>

              <button
                className={`fp-promo-btn ${
                  confirmacion.tipo === "imagen"
                    ? "peligro"
                    : "principal"
                }`}
                disabled={ocupado}
                onClick={() => void ejecutarConfirmacion()}
              >
                {ocupado ? "Procesando..." : "Confirmar"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

const CSS = `
.fp-promo {
  max-width: 1450px;
  margin: 0 auto;
  padding: 20px 0 40px;
  color: var(--fp-text, #f3f4f6);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.fp-promo * {
  box-sizing: border-box;
}

.fp-promo h1,
.fp-promo h2,
.fp-promo h3,
.fp-promo p {
  margin: 0;
}

.fp-promo h1 {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 28px;
  font-weight: 750;
}

.fp-promo h1 svg {
  color: #14b8a6;
}

.fp-promo h2 {
  font-size: 20px;
  font-weight: 700;
}

.fp-promo h3 {
  font-size: 18px;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.fp-promo p,
.fp-promo small {
  color: var(--fp-muted, #a3adbd);
}

.fp-promo-header,
.fp-promo-actions,
.fp-promo-modal-header,
.fp-promo-paginacion {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.fp-promo-header p {
  margin-top: 7px;
  font-size: 14px;
}

.fp-promo-actions {
  justify-content: flex-end;
}

.fp-promo-btn,
.fp-promo-tabs button {
  border: 1px solid var(--fp-border, #374151);
  background: var(--fp-surface, #111827);
  color: var(--fp-text, #f3f4f6);
  padding: 11px 15px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 42px;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
}

.fp-promo-btn:hover:not(:disabled),
.fp-promo-tabs button:hover {
  border-color: #60a5fa;
}

.fp-promo-btn:disabled,
.fp-promo input:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.fp-promo-btn.principal,
.fp-promo-tabs .seleccion {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}

.fp-promo-btn.principal:hover:not(:disabled) {
  background: #1d4ed8;
  color: #fff;
}

.fp-promo-btn.whatsapp {
  background: #047857;
  color: #fff;
  border-color: #047857;
  width: 100%;
}

.fp-promo-btn.whatsapp:hover {
  background: #065f46;
  color: #fff;
}

.fp-promo-btn.advertencia {
  border-color: #d97706;
}

.fp-promo-btn.peligro {
  background: #b91c1c;
  color: #fff;
  border-color: #b91c1c;
}

.fp-promo-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.fp-promo-kpi {
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: left;
  color: inherit;
  border: 1px solid var(--fp-border, #374151);
  background: var(--fp-surface, #111827);
  padding: 18px;
  border-radius: 12px;
  cursor: pointer;
}

.fp-promo-kpi strong {
  font-size: 28px;
}

.fp-promo-kpi-icon {
  color: #14b8a6;
  background: rgba(20,184,166,.12);
  padding: 10px;
  border-radius: 9px;
  width: fit-content;
}

.fp-promo-cupo {
  display: flex;
  align-items: center;
  gap: 17px;
  border: 1px solid rgba(20,184,166,.35);
  background: rgba(20,184,166,.07);
  padding: 18px;
  border-radius: 12px;
}

.fp-promo-cupo > svg {
  color: #14b8a6;
  flex-shrink: 0;
}

.fp-promo-cupo-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fp-promo-progreso {
  height: 7px;
  overflow: hidden;
  border-radius: 10px;
  background: var(--fp-border, #374151);
}

.fp-promo-progreso div {
  height: 100%;
  background: #14b8a6;
  border-radius: 10px;
}

.fp-promo-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--fp-border, #374151);
}

.fp-promo-filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}

.fp-promo input:not([type=file]),
.fp-promo select,
.fp-promo textarea {
  width: 100%;
  min-width: 0;
  color: var(--fp-text, #f3f4f6);
  background: var(--fp-field, #111827);
  border: 1px solid var(--fp-border, #374151);
  border-radius: 8px;
  padding: 11px;
  font: inherit;
  outline-offset: 3px;
}

.fp-promo-filtros input {
  flex: 1;
  min-width: 220px !important;
}

.fp-promo-filtros select {
  width: auto;
}

.fp-promo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.fp-promo-card {
  display: flex;
  flex-direction: column;
  border-radius: 13px;
  background: var(--fp-surface, #111827);
  border: 1px solid var(--fp-border, #374151);
  overflow: hidden;
  min-width: 0;
}

.fp-promo-foto {
  aspect-ratio: 4 / 3;
  position: relative;
  background: var(--fp-surface-alt, #1f2937);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.fp-promo-foto img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.fp-promo-sin-foto {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--fp-muted, #9ca3af);
  font-size: 12px;
}

.fp-promo-descuento {
  position: absolute;
  top: 12px;
  left: 12px;
  color: #fff;
  background: #b91c1c;
  font-size: 20px;
  font-weight: 800;
  padding: 8px 12px;
  border-radius: 8px;
}

.fp-promo-foto-estado {
  position: absolute;
  top: 12px;
  right: 12px;
}

.fp-promo-estado {
  width: fit-content;
  border-radius: 20px;
  font-weight: 650;
  font-size: 11px;
  padding: 6px 10px;
  background: #374151;
  color: white;
}

.fp-promo-estado.active,
.fp-promo-estado.ready {
  background: #047857;
  color: white;
}

.fp-promo-estado.scheduled {
  background: #1d4ed8;
  color: white;
}

.fp-promo-estado.paused,
.fp-promo-estado.reserved,
.fp-promo-estado.deletion_pending {
  background: #92400e;
  color: white;
}

.fp-promo-card-body {
  flex: 1;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.fp-promo-precios {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.fp-promo-normal {
  font-size: 14px;
  text-decoration: line-through;
  color: var(--fp-muted, #9ca3af);
}

.fp-promo-precios strong {
  font-size: 26px;
  overflow-wrap: anywhere;
}

.fp-promo-ahorro {
  color: var(--fp-text, #f3f4f6);
  background: rgba(20,184,166,.11);
  border: 1px solid rgba(20,184,166,.3);
  width: fit-content;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}

.fp-promo-vigencia {
  color: var(--fp-muted, #9ca3af);
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
}

.fp-promo-condiciones {
  font-size: 13px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.5;
}

.fp-promo-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: auto;
  border-top: 1px solid var(--fp-border, #374151);
  padding-top: 12px;
}

.fp-promo-bloque-titulo {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.fp-promo-vacio {
  min-height: 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  border: 1px solid var(--fp-border, #374151);
  border-radius: 12px;
  background: var(--fp-surface, #111827);
  padding: 25px;
  text-align: center;
}

.fp-promo-vacio > svg {
  color: #14b8a6;
}

.fp-promo-paginacion {
  font-size: 13px;
}

.fp-promo-paginacion > div {
  display: flex;
  gap: 10px;
}

.fp-promo-mensaje {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  border: 1px solid;
  border-radius: 9px;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.fp-promo-mensaje.exito {
  border-color: #14b8a6;
  background: rgba(20,184,166,.09);
}

.fp-promo-mensaje.error {
  border-color: #dc2626;
  background: rgba(220,38,38,.09);
}

.fp-promo-mensaje button {
  color: inherit;
  margin-left: auto;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.fp-promo-overlay {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(0,0,0,.65);
}

.fp-promo-modal {
  width: 100%;
  max-width: 650px;
  max-height: 90vh;
  overflow-y: auto;
  border: 1px solid var(--fp-border, #374151);
  border-radius: 15px;
  padding: 24px;
  background: var(--fp-surface, #111827);
  color: var(--fp-text, #f3f4f6);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.fp-promo-modal.pequeno {
  max-width: 460px;
}

.fp-promo-editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.fp-promo-editor label {
  display: flex;
  flex-direction: column;
  font-size: 13px;
  font-weight: 600;
  gap: 7px;
  min-width: 0;
}

.fp-promo-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.fp-promo-descuento-editor {
  border: 1px solid rgba(20,184,166,.35);
  background: rgba(20,184,166,.08);
  border-radius: 9px;
  padding: 14px;
}

.fp-promo-descuento-editor strong {
  color: #14b8a6;
  font-size: 21px;
}

.fp-promo-upload {
  border: 1px dashed var(--fp-border, #374151);
  border-radius: 10px;
  padding: 15px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: center;
}

.fp-promo-vista-archivo {
  width: 100%;
  max-width: 320px;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  align-self: center;
  border-radius: 7px;
  background: var(--fp-surface-alt, #1f2937);
}

.fp-promo-vista-archivo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.fp-promo-file {
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 14px;
  border-radius: 8px;
  background: var(--fp-surface-alt, #1f2937);
  overflow-wrap: anywhere;
}

.fp-promo-file input {
  max-width: 100%;
  font-size: 12px;
}

.fp-promo-file .fp-promo-dimension {
  color: var(--fp-muted, #9ca3af);
  font-size: 12px;
  font-weight: 500;
  text-align: center;
  line-height: 1.45;
}

.fp-promo-texto-rojo {
  color: #ef4444 !important;
}

@media(max-width: 1024px) {
  .fp-promo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .fp-promo-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media(max-width: 600px) {
  .fp-promo {
    gap: 13px;
  }

  .fp-promo-header {
    align-items: flex-start;
  }

  .fp-promo-header h1 {
    font-size: 24px;
  }

  .fp-promo-header .fp-promo-actions {
    width: 100%;
  }

  .fp-promo-header .fp-promo-actions button {
    flex: 1;
  }

  .fp-promo-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .fp-promo-kpi {
    padding: 12px;
    font-size: 12px;
  }

  .fp-promo-cupo {
    flex-wrap: wrap;
    padding: 12px;
  }

  .fp-promo-cupo > button {
    width: 100%;
  }

  .fp-promo-tabs button {
    flex-direction: column;
    font-size: 10px;
    padding: 10px 4px;
  }

  .fp-promo-filtros > * {
    width: 100% !important;
  }

  .fp-promo-modal {
    padding: 16px;
  }

  .fp-promo-overlay {
    padding: 10px;
  }

  .fp-promo-form-grid {
    grid-template-columns: 1fr;
  }

  .fp-promo-card-body {
    padding: 15px;
  }
}
`;
