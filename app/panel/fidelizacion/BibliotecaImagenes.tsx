"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useIdiomaPanel } from "../EstructuraPanel";
import { obtenerLocale } from "../IdiomasPanel";
import { createClient } from "@/lib/supabase/client";
import { comprimirImagenRecompensa } from "./ImagenesRecompensa";
import { rutaImagenValida } from "./SolicitudesPrograma";
import { consultarBibliotecaAutorizada } from "./AccionesConsultasFidelizacion";

// NEG-38.4.3.4.2.4.3 — biblioteca con permiso efectivo.

const traducciones: Record<string, string[]> = {
  "Selecciona una imagen JPG, PNG o WebP de hasta 15 MB.": ["Select a JPG, PNG or WebP image up to 15 MB.", "Selecione uma imagem JPG, PNG ou WebP de até 15 MB.", "Sélectionnez une image JPG, PNG ou WebP de 15 Mo maximum.", "Seleziona un’immagine JPG, PNG o WebP fino a 15 MB."],
  "No se pudo preparar la imagen.": ["The image could not be prepared.", "Não foi possível preparar a imagem.", "Impossible de préparer l’image.", "Impossibile preparare l’immagine."],
  "No se pudo comprimir la imagen al tamaño permitido.": ["The image could not be compressed to the allowed size.", "Não foi possível comprimir a imagem até o tamanho permitido.", "Impossible de compresser l’image à la taille autorisée.", "Impossibile comprimere l’immagine alla dimensione consentita."],

  "Mis imágenes": [
    "My images",
    "Minhas imagens",
    "Mes images",
    "Le mie immagini"
  ],
  "Administra las imágenes de tus recompensas.": [
    "Manage your reward images.",
    "Gerencie as imagens das suas recompensas.",
    "Gérez les images de vos récompenses.",
    "Gestisci le immagini dei premi."
  ],
  "imágenes": [
    "images",
    "imagens",
    "images",
    "immagini"
  ],
  " disponibles": [
    " available",
    " disponíveis",
    " disponibles",
    " disponibili"
  ],
  "Almacenamiento de imágenes": [
    "Image storage",
    "Armazenamento de imagens",
    "Stockage des images",
    "Archivio immagini"
  ],
  " de ": [
    " of ",
    " de ",
    " sur ",
    " di "
  ],
  "utilizado": [
    "used",
    "utilizado",
    "utilisé",
    "utilizzato"
  ],
  "Máximo": [
    "Maximum",
    "Máximo",
    "Maximum",
    "Massimo"
  ],
  "MB por imagen · JPG, PNG y WebP": [
    "MB per image · JPG, PNG and WebP",
    "MB por imagem · JPG, PNG e WebP",
    "Mo par image · JPG, PNG et WebP",
    "MB per immagine · JPG, PNG e WebP"
  ],
  "Capacidad pendiente de verificación.": [
    "Capacity awaiting verification.",
    "Capacidade aguardando verificação.",
    "Capacité en attente de vérification.",
    "Capacità in attesa di verifica."
  ],
  "＋ Cargar nueva imagen": [
    "＋ Upload new image",
    "＋ Carregar nova imagem",
    "＋ Ajouter une image",
    "＋ Carica nuova immagine"
  ],
  "Todas": [
    "All",
    "Todas",
    "Toutes",
    "Tutte"
  ],
  "En uso": [
    "In use",
    "Em uso",
    "Utilisées",
    "In uso"
  ],
  "Disponibles": [
    "Available",
    "Disponíveis",
    "Disponibles",
    "Disponibili"
  ],
  "↻ Actualizar": [
    "↻ Refresh",
    "↻ Atualizar",
    "↻ Actualiser",
    "↻ Aggiorna"
  ],
  "Eliminaciones pendientes": [
    "Pending deletions",
    "Exclusões pendentes",
    "Suppressions en attente",
    "Eliminazioni in sospeso"
  ],
  "Reintenta las solicitudes interrumpidas, aunque la imagen ya no aparezca en la galería.": [
    "Retry interrupted requests even if the image no longer appears in the gallery.",
    "Repita as solicitações interrompidas, mesmo que a imagem não apareça mais na galeria.",
    "Réessayez les demandes interrompues, même si l’image ne figure plus dans la galerie.",
    "Riprova le richieste interrotte anche se l’immagine non appare più nella galleria."
  ],
  "Solicitud del": [
    "Request dated",
    "Solicitação de",
    "Demande du",
    "Richiesta del"
  ],
  "Reintentar eliminación": [
    "Retry deletion",
    "Repetir exclusão",
    "Réessayer la suppression",
    "Riprova eliminazione"
  ],
  "Cargando imágenes…": [
    "Loading images…",
    "Carregando imagens…",
    "Chargement des images…",
    "Caricamento immagini…"
  ],
  "No hay imágenes en esta categoría.": [
    "No images in this category.",
    "Não há imagens nesta categoria.",
    "Aucune image dans cette catégorie.",
    "Nessuna immagine in questa categoria."
  ],
  "Imagen de recompensa": [
    "Reward image",
    "Imagem da recompensa",
    "Image de récompense",
    "Immagine del premio"
  ],
  "Vista no disponible": [
    "Preview unavailable",
    "Prévia indisponível",
    "Aperçu indisponible",
    "Anteprima non disponibile"
  ],
  "Eliminación pendiente": [
    "Pending deletion",
    "Exclusão pendente",
    "Suppression en attente",
    "Eliminazione in sospeso"
  ],
  "🔒 En uso": [
    "🔒 In use",
    "🔒 Em uso",
    "🔒 Utilisée",
    "🔒 In uso"
  ],
  "● Disponible": [
    "● Available",
    "● Disponível",
    "● Disponible",
    "● Disponibile"
  ],
  "Ver imagen": [
    "View image",
    "Ver imagem",
    "Voir l’image",
    "Visualizza immagine"
  ],
  "Reutilizar": [
    "Reuse",
    "Reutilizar",
    "Réutiliser",
    "Riutilizza"
  ],
  "🔒 Protegida": [
    "🔒 Protected",
    "🔒 Protegida",
    "🔒 Protégée",
    "🔒 Protetta"
  ],
  "Eliminar": [
    "Delete",
    "Excluir",
    "Supprimer",
    "Elimina"
  ],
  "Confirmar eliminación": [
    "Confirm deletion",
    "Confirmar exclusão",
    "Confirmer la suppression",
    "Conferma eliminazione"
  ],
  "¿Eliminar esta imagen?": [
    "Delete this image?",
    "Excluir esta imagem?",
    "Supprimer cette image ?",
    "Eliminare questa immagine?"
  ],
  "La eliminación será permanente.": [
    "Deletion is permanent.",
    "A exclusão será permanente.",
    "La suppression sera définitive.",
    "L’eliminazione sarà definitiva."
  ],
  "Cancelar": [
    "Cancel",
    "Cancelar",
    "Annuler",
    "Annulla"
  ],
  "Confirmar": [
    "Confirm",
    "Confirmar",
    "Confirmer",
    "Conferma"
  ],
  "Vista previa": [
    "Preview",
    "Prévia",
    "Aperçu",
    "Anteprima"
  ],
  "✕ Cerrar": [
    "✕ Close",
    "✕ Fechar",
    "✕ Fermer",
    "✕ Chiudi"
  ],
  "Vista ampliada de la recompensa": [
    "Enlarged reward image",
    "Imagem ampliada da recompensa",
    "Image agrandie de la récompense",
    "Immagine ingrandita del premio"
  ],
  " referencias": [
    " references",
    " referências",
    " références",
    " riferimenti"
  ],
  "🔒 Eliminación temporalmente deshabilitada.": [
    "🔒 Deletion temporarily disabled.",
    "🔒 Exclusão temporariamente desativada.",
    "🔒 Suppression temporairement désactivée.",
    "🔒 Eliminazione temporaneamente disabilitata."
  ],
  "🛡 Almacenamiento seguro · FidelizaPRO": [
    "🛡 Secure storage · FidelizaPRO",
    "🛡 Armazenamento seguro · FidelizaPRO",
    "🛡 Stockage sécurisé · FidelizaPRO",
    "🛡 Archivio sicuro · FidelizaPRO"
  ],
  "Sesión no válida. Actualiza la página.": [
    "Invalid session. Refresh the page.",
    "Sessão inválida. Atualize a página.",
    "Session invalide. Actualisez la page.",
    "Sessione non valida. Aggiorna la pagina."
  ],
  "No se pudo verificar la capacidad de la membresía.": [
    "Could not verify membership capacity.",
    "Não foi possível verificar a capacidade do plano.",
    "Impossible de vérifier la capacité de l’abonnement.",
    "Impossibile verificare la capacità del piano."
  ],
  "No se pudo consultar la biblioteca.": [
    "Could not retrieve the library.",
    "Não foi possível consultar a biblioteca.",
    "Impossible de consulter la bibliothèque.",
    "Impossibile consultare la libreria."
  ],
  "No se pudieron verificar las eliminaciones pendientes.": [
    "Could not verify pending deletions.",
    "Não foi possível verificar as exclusões pendentes.",
    "Impossible de vérifier les suppressions en attente.",
    "Impossibile verificare le eliminazioni in sospeso."
  ],
  "Reserva de eliminación inválida.": [
    "Invalid deletion reservation.",
    "Reserva de exclusão inválida.",
    "Réservation de suppression invalide.",
    "Prenotazione di eliminazione non valida."
  ],
  "Ruta de imagen inválida.": [
    "Invalid image path.",
    "Caminho de imagem inválido.",
    "Chemin d’image invalide.",
    "Percorso immagine non valido."
  ],
  "Datos de imagen inválidos.": [
    "Invalid image data.",
    "Dados de imagem inválidos.",
    "Données d’image invalides.",
    "Dati immagine non validi."
  ],
  "No se pudo cargar la biblioteca.": [
    "Could not load the library.",
    "Não foi possível carregar a biblioteca.",
    "Impossible de charger la bibliothèque.",
    "Impossibile caricare la libreria."
  ],
  "La sesión cambió. Actualiza la página.": [
    "Session changed. Refresh the page.",
    "A sessão mudou. Atualize a página.",
    "La session a changé. Actualisez la page.",
    "La sessione è cambiata. Aggiorna la pagina."
  ],
  "Operación no confirmada.": [
    "Operation not confirmed.",
    "Operação não confirmada.",
    "Opération non confirmée.",
    "Operazione non confermata."
  ],
  "La imagen supera el límite de la membresía.": [
    "Image exceeds the membership limit.",
    "A imagem excede o limite do plano.",
    "L’image dépasse la limite de l’abonnement.",
    "L’immagine supera il limite del piano."
  ],
  "Ruta inválida.": [
    "Invalid path.",
    "Caminho inválido.",
    "Chemin invalide.",
    "Percorso non valido."
  ],
  "No se confirmó la carga. Revisa la capacidad y actualiza la biblioteca.": [
    "Upload not confirmed. Check capacity and refresh the library.",
    "Carga não confirmada. Verifique a capacidade e atualize a biblioteca.",
    "Chargement non confirmé. Vérifiez la capacité et actualisez la bibliothèque.",
    "Caricamento non confermato. Verifica la capacità e aggiorna la libreria."
  ],
  "Imagen cargada correctamente.": [
    "Image uploaded successfully.",
    "Imagem carregada com sucesso.",
    "Image chargée avec succès.",
    "Immagine caricata correttamente."
  ],
  "Eliminación no confirmada. Actualiza la biblioteca y revisa las eliminaciones pendientes.": [
    "Deletion not confirmed. Refresh the library and check pending deletions.",
    "Exclusão não confirmada. Atualize a biblioteca e verifique as exclusões pendentes.",
    "Suppression non confirmée. Actualisez la bibliothèque et vérifiez les suppressions en attente.",
    "Eliminazione non confermata. Aggiorna la libreria e verifica le eliminazioni in sospeso."
  ],
  "Eliminación confirmada.": [
    "Deletion confirmed.",
    "Exclusão confirmada.",
    "Suppression confirmée.",
    "Eliminazione confermata."
  ]
};

type Imagen = {
  ruta_imagen: string;
  fecha_creacion: string;
  bytes: number;
  programas_vinculados: number;
  recompensas_vinculadas: number;
  url?: string;
};

type Props = {
  negocioId: string;
  usuarioId: string;
  onSeleccionar?: (ruta: string) => void;
  rutaEnEdicion?: string | null;
  eliminacionHabilitada?: boolean;
  bloqueado?: boolean;
  onCapacidadActualizada?: (datos: { limite: number; usadas: number; maxBytes: number; bytes: number }) => void;
};

const boton: CSSProperties = {
  padding: "10px 14px",
  border: "1px solid transparent",
  borderRadius: 8,
  background: "#374151",
  color: "#FFFFFF",
  fontWeight: 600,
  fontSize: 13,
  cursor: "pointer",
};

const tarjeta: CSSProperties = {
  border: "1px solid var(--fp-border)",
  background: "var(--fp-surface-alt)",
  borderRadius: 12,
  padding: 12,
  minWidth: 0,
};

export default function BibliotecaImagenes({
  negocioId,
  usuarioId,
  onSeleccionar,
  rutaEnEdicion,
  eliminacionHabilitada: habilitacionSolicitada = false,
  bloqueado = false,
  onCapacidadActualizada,
}: Props) {
  const idioma = useIdiomaPanel();
  const locale = obtenerLocale(idioma);
  const t = (texto: string) => traducciones[texto]?.[["en", "pt", "fr", "it"].indexOf(idioma.toLowerCase())] ?? texto;
  const [supabase] = useState(() => createClient());
  const [capacidad, setCapacidad] = useState<{
    limite: number;
    usadas: number;
    maxBytes: number;
  } | null>(null);

  const limite = capacidad?.limite ?? null;
  const [imagenes, setImagenes] = useState<Imagen[]>([]);
  const [pendientes, setPendientes] = useState<{ request_id: string; image_path: string; created_at: string }[]>([]);
  const [cargando, setCargando] = useState(true);
  const [valido, setValido] = useState(false);
  const [puedeEliminarServidor, setPuedeEliminarServidor] = useState(false);
  const eliminacionHabilitada = habilitacionSolicitada && puedeEliminarServidor;
  const [ocupado, setOcupado] = useState(false);
  const [filtro, setFiltro] = useState("all");
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const operando = useRef(false);
  const secuencia = useRef(0);
  const invalidada = useRef(false);
  const archivoRef = useRef<HTMLInputElement>(null);

  const verificar = useCallback(async () => {
    const { data, error } = await supabase.auth.getUser();

    if (
      invalidada.current ||
      error ||
      data.user?.id !== usuarioId
    ) {
      throw new Error("Sesión no válida. Actualiza la página.");
    }
  }, [supabase, usuarioId]);

  const cargar = useCallback(async () => {
    const turno = ++secuencia.current;

    setCargando(true);
    setValido(false);
    setPuedeEliminarServidor(false);
    setCapacidad(null);

    try {
      await verificar();

      const consulta = await consultarBibliotecaAutorizada({ negocioId, usuarioId });
      if (!consulta.success) throw new Error("No se pudo consultar la biblioteca.");
      const { imagenes: data, capacidad, pendientes: reservasDatos, puedeEliminar } = consulta.data;
      const c = capacidad.length === 1 ? capacidad[0] : null;

      const [max, usadas, maxBytes, bytes] = [
        c?.max_imagenes,
        c?.imagenes_almacenadas,
        c?.max_bytes_por_imagen,
        c?.bytes_utilizados,
      ].map(valor => typeof valor === "number" || (typeof valor === "string" && /^\d+$/.test(valor)) ? Number(valor) : NaN);

      if (
        !c ||
        ![max, usadas, maxBytes, bytes].every(Number.isSafeInteger) ||
        bytes < 0 ||
        max <= 0 ||
        usadas < 0 ||
        maxBytes <= 0
      ) {
        throw new Error(
          "No se pudo verificar la capacidad de la membresía."
        );
      }

      if (!Array.isArray(data)) {
        throw new Error("No se pudo consultar la biblioteca.");
      }

      if (!Array.isArray(reservasDatos)) {
        throw new Error("No se pudieron verificar las eliminaciones pendientes.");
      }
      const reservas = reservasDatos.map((x) => {
        if (!x || typeof x.request_id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x.request_id) || typeof x.image_path !== "string" || !rutaImagenValida(x.image_path, negocioId) || typeof x.created_at !== "string" || !Number.isFinite(Date.parse(x.created_at))) {
          throw new Error("Reserva de eliminación inválida.");
        }
        return { request_id: x.request_id as string, image_path: x.image_path as string, created_at: x.created_at as string };
      });

      const filas = data.map((x): Imagen => {
        if (typeof x.ruta_imagen !== "string" || !rutaImagenValida(x.ruta_imagen, negocioId)) {
          throw new Error("Ruta de imagen inválida.");
        }

        const numeros = [
          x.bytes,
          x.programas_vinculados,
          x.recompensas_vinculadas,
        ].map(Number);

        if (
          numeros.some(
            n => !Number.isSafeInteger(n) || n < 0
          )
        ) {
          throw new Error("Datos de imagen inválidos.");
        }

        return {
          ruta_imagen: x.ruta_imagen,
          fecha_creacion: x.fecha_creacion,
          bytes: numeros[0],
          programas_vinculados: numeros[1],
          recompensas_vinculadas: numeros[2],
        };
      });

      const vistas = await Promise.all(
        filas.map(async x => {
          const { data } = await supabase.storage
            .from("reward-images")
            .createSignedUrl(x.ruta_imagen, 300);

          return { ...x, url: data?.signedUrl };
        })
      );

      await verificar();

      if (turno === secuencia.current) {
        setImagenes(vistas);
        setPendientes(reservas);
        setCapacidad({ limite: max, usadas, maxBytes });
        setPuedeEliminarServidor(puedeEliminar);
        setValido(true);
        onCapacidadActualizada?.({ limite: max, usadas, maxBytes, bytes });
      }
    } catch (e) {
      if (turno === secuencia.current) {
        setImagenes([]);
        setPendientes([]);
        setVistaPrevia(null);
        setConfirmar(null);
        setError(
          e instanceof Error
            ? e.message
            : "No se pudo cargar la biblioteca."
        );
      }
    } finally {
      if (turno === secuencia.current) {
        setCargando(false);
      }
    }
  }, [negocioId, usuarioId, supabase, verificar, onCapacidadActualizada]);

  useEffect(() => {
    void cargar();

    const intervalo = window.setInterval(() => {
      if (!operando.current) void cargar();
    }, 240000);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (
        evento === "SIGNED_OUT" ||
        (sesion?.user.id && sesion.user.id !== usuarioId)
      ) {
        invalidada.current = true;
        ++secuencia.current;
        setImagenes([]);
        setPendientes([]);
        setCapacidad(null);
        setValido(false);
        setPuedeEliminarServidor(false);
        setVistaPrevia(null);
        setConfirmar(null);
        setError("La sesión cambió. Actualiza la página.");
      }
    });

    return () => {
      ++secuencia.current;
      window.clearInterval(intervalo);
      subscription.unsubscribe();
    };
  }, [cargar, supabase, usuarioId]);

  const reservada = (ruta: string) => pendientes.some(p => p.image_path === ruta);

  const protegido = (x: Imagen) =>
    reservada(x.ruta_imagen) ||
    x.programas_vinculados + x.recompensas_vinculadas > 0 ||
    x.ruta_imagen === rutaEnEdicion;

  const disponible =
    valido && !cargando && !ocupado && !bloqueado;

  const puedeCargar =
    disponible &&
    capacidad !== null &&
    capacidad.usadas < capacidad.limite;

  async function operar(accion: () => Promise<void>) {
    if (operando.current || !disponible) return;

    operando.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      await verificar();
      await accion();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Operación no confirmada."
      );
    } finally {
      await cargar();
      operando.current = false;
      setOcupado(false);
    }
  }

  async function subir(archivo: File) {
    if (!puedeCargar) return;

    await operar(async () => {
      const blob = await comprimirImagenRecompensa(archivo);

      if (!capacidad || blob.size > capacidad.maxBytes) {
        throw new Error(
          "La imagen supera el límite de la membresía."
        );
      }

      await verificar();

      const ruta = `${negocioId}/${crypto.randomUUID()}.webp`;

      if (!rutaImagenValida(ruta, negocioId)) {
        throw new Error("Ruta inválida.");
      }

      const { error } = await supabase.storage
        .from("reward-images")
        .upload(ruta, blob, {
          contentType: "image/webp",
          upsert: false,
        });

      if (error) {
        throw new Error(
          "No se confirmó la carga. Revisa la capacidad y actualiza la biblioteca."
        );
      }

      await verificar();
      setMensaje("Imagen cargada correctamente.");
    });
  }

  async function eliminar(ruta: string, recuperar = false) {
    const imagen = imagenes.find(
      x => x.ruta_imagen === ruta
    );

    if (
      !eliminacionHabilitada ||
      !rutaImagenValida(ruta, negocioId) ||
      ruta === rutaEnEdicion ||
      (recuperar ? !reservada(ruta) : (!imagen || protegido(imagen)))
    ) return;

    setConfirmar(null);

    await operar(async () => {
      const respuesta = await fetch(
        "/api/fidelizacion/imagenes/eliminar",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            businessId: negocioId,
            imagePath: ruta,
          }),
        }
      );

      const resultado = await respuesta.json();

      if (
        !respuesta.ok ||
        resultado.success !== true ||
        resultado.status !== "completed"
      ) {
        throw new Error(
          "Eliminación no confirmada. Actualiza la biblioteca y revisa las eliminaciones pendientes."
        );
      }

      await verificar();
      setVistaPrevia(null);
      setMensaje("Eliminación confirmada.");
    });
  }

  const enUso = imagenes.filter(protegido).length;
  const libres = imagenes.length - enUso;

  const visibles = valido
    ? imagenes.filter(
        x =>
          filtro === "all" ||
          (filtro === "used"
            ? protegido(x)
            : !protegido(x))
      )
    : [];

  const porcentaje =
    capacidad && capacidad.limite > 0
      ? (capacidad.usadas / capacidad.limite) * 100
      : 0;

  const colorBarra =
    porcentaje >= 80
      ? "#EF4444"
      : porcentaje >= 60
        ? "#F5B942"
        : "#22C55E";

  const imagenPrevia = valido
    ? imagenes.find(x => x.ruta_imagen === vistaPrevia)
    : undefined;

  return (
    <section
      className="fp-biblioteca-imagenes"
      aria-label={t("Mis imágenes")}
      aria-busy={cargando || ocupado}
      style={{
        background: "var(--fp-surface)",
        border: "1px solid var(--fp-border)",
        borderRadius: 14,
        padding: 16,
        color: "var(--fp-text)",
        display: "grid",
        gap: 16,
      }}
    >
      <style>{`
        .fp-biblioteca-imagenes button:disabled {
          opacity: .48;
          cursor: not-allowed !important;
        }

        .fp-biblioteca-imagenes button:not(:disabled):hover {
          filter: brightness(1.12);
        }

        .fp-biblioteca-imagenes button:focus-visible {
          outline: 2px solid #5EEAD4;
          outline-offset: 3px;
        }

        .fp-biblioteca-imagenes .fp-galeria {
          display: grid;
          grid-template-columns: repeat(
            auto-fill, minmax(150px, 1fr)
          );
          gap: 12px;
        }

        @media (max-width: 600px) {
          .fp-biblioteca-imagenes .fp-galeria {
            grid-template-columns: repeat(
              2, minmax(0, 1fr)
            );
            gap: 8px;
          }
        }

        @media (max-width: 340px) {
          .fp-biblioteca-imagenes .fp-galeria {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div>
        <h2 style={{ margin: 0, fontSize: 22 }}>
          {t("Mis imágenes")}
        </h2>

        <p style={{
          margin: "6px 0 0",
          color: "var(--fp-muted)",
          fontSize: 13,
        }}>
          {t("Administra las imágenes de tus recompensas.")}
        </p>
      </div>

      <div style={tarjeta}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
        }}>
          <strong style={{ fontSize: 23 }}>
            {valido ? capacidad?.usadas ?? "—" : "—"}
            {" / "}
            {limite ?? "—"}
            <span style={{
              fontSize: 13,
              color: "var(--fp-muted)",
              marginLeft: 6,
            }}>
              {t("imágenes")}
            </span>
          </strong>

          {valido && capacidad && (
            <strong style={{ color: "light-dark(#047857, #4ADE80)", fontSize: 13 }}>
              {Math.max(0, capacidad.limite - capacidad.usadas)}
              {t(" disponibles")}
            </strong>
          )}
        </div>

        {valido && capacidad && (
          <>
            <div
              role="progressbar"
              aria-label={t("Almacenamiento de imágenes")}
              aria-valuemin={0}
              aria-valuemax={capacidad.limite}
              aria-valuenow={Math.min(
                capacidad.usadas,
                capacidad.limite
              )}
              aria-valuetext={`${capacidad.usadas}${t(" de ")}${capacidad.limite}`}
              style={{
                background: "#374151",
                borderRadius: 20,
                height: 8,
                overflow: "hidden",
                margin: "12px 0",
              }}
            >
              <div style={{
                width: `${Math.min(100, porcentaje)}%`,
                background: colorBarra,
                height: "100%",
                borderRadius: 20,
              }}/>
            </div>

            <small style={{ color: "var(--fp-muted)" }}>
              {Math.round(porcentaje)}% {t("utilizado")}
            </small>
          </>
        )}

        <p style={{
          fontSize: 12,
          color: "var(--fp-muted)",
          margin: "8px 0 0",
        }}>
          {t("Máximo")} {capacidad
            ? (capacidad.maxBytes / 1048576).toLocaleString(locale, {minimumFractionDigits: 1, maximumFractionDigits: 1})
            : "1"} {t("MB por imagen · JPG, PNG y WebP")}
        </p>

        {limite === null && (
          <p style={{ color: "light-dark(#92400E, #FBBF24)", fontSize: 13 }}>
            {t("Capacidad pendiente de verificación.")}
          </p>
        )}
      </div>

      <input
        ref={archivoRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={!puedeCargar}
        hidden
        onChange={e => {
          const archivo = e.target.files?.[0];
          e.target.value = "";
          if (archivo) void subir(archivo);
        }}
      />

      <button
        type="button"
        disabled={!puedeCargar}
        style={{
          ...boton,
          background: "#0D9488",
          width: "100%",
          padding: 13,
        }}
        onClick={() => archivoRef.current?.click()}
      >
        {t("＋ Cargar nueva imagen")}
      </button>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
      }}>
        {[
          { valor: "all", texto: t("Todas"), total: imagenes.length },
          { valor: "used", texto: t("En uso"), total: enUso },
          { valor: "free", texto: t("Disponibles"), total: libres },
        ].map(opcion => (
          <button
            key={opcion.valor}
            type="button"
            aria-pressed={filtro === opcion.valor}
            style={{
              ...boton,
              flex: "1 1 auto",
              background:
                filtro === opcion.valor
                  ? "#115E59"
                  : "#263244",
              borderColor:
                filtro === opcion.valor
                  ? "#14B8A6"
                  : "#374151",
            }}
            onClick={() => {
              setFiltro(opcion.valor);
              setConfirmar(null);
            }}
          >
            {opcion.texto} ({valido ? opcion.total : "—"})
          </button>
        ))}

        <button
          type="button"
          disabled={ocupado || cargando}
          style={{ ...boton, background: "#1E40AF" }}
          onClick={() => {
            setError("");
            void cargar();
          }}
        >
          {t("↻ Actualizar")}
        </button>
      </div>

      {error && (
        <p role="alert" style={{ color: "light-dark(#B91C1C, #FCA5A5)" }}>
          {t(error)}
        </p>
      )}

      {mensaje && (
        <p role="status" style={{ color: "light-dark(#047857, #4ADE80)" }}>
          {t(mensaje)}
        </p>
      )}

      {valido && pendientes.length > 0 && (
        <div style={{ ...tarjeta, borderColor: "#F5B942", display: "grid", gap: 10 }}>
          <strong style={{ color: "light-dark(#92400E, #FBBF24)" }}>{t("Eliminaciones pendientes")} ({pendientes.length})</strong>
          <small>{t("Reintenta las solicitudes interrumpidas, aunque la imagen ya no aparezca en la galería.")}</small>
          {pendientes.map(p => (
            <div key={p.request_id} style={{ display: "grid", gap: 8, borderTop: "1px solid var(--fp-border)", paddingTop: 8 }}>
              <small>{t("Solicitud del")} {new Date(p.created_at).toLocaleString(locale)}</small>
              <button type="button" style={{ ...boton, background: "#B91C1C" }}
                disabled={!disponible || !eliminacionHabilitada || p.image_path === rutaEnEdicion}
                onClick={() => void eliminar(p.image_path, true)}>
                {t("Reintentar eliminación")}
              </button>
            </div>
          ))}
        </div>
      )}

      {cargando && <p>{t("Cargando imágenes…")}</p>}

      {valido && visibles.length === 0 && (
        <p style={{ color: "var(--fp-muted)" }}>
          {t("No hay imágenes en esta categoría.")}
        </p>
      )}

      <div className="fp-galeria">
        {visibles.map(x => {
          const enUsoImagen = protegido(x);
          const formato =
            x.ruta_imagen.split(".").pop()?.toUpperCase() ?? "";

          return (
            <article
              key={x.ruta_imagen}
              style={{
                ...tarjeta,
                display: "grid",
                gap: 8,
                alignContent: "start",
              }}
            >
              <div style={{
                background: "var(--fp-surface)",
                borderRadius: 8,
                height: 120,
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
              }}>
                {x.url ? (
                  <img
                    src={x.url}
                    alt={t("Imagen de recompensa")}
                    style={{
                      width: "100%",
                      height: 120,
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <small>{t("Vista no disponible")}</small>
                )}
              </div>

              <small style={{ color: "var(--fp-muted)" }}>
                {(x.bytes / 1024).toLocaleString(locale, {minimumFractionDigits: 1, maximumFractionDigits: 1})} KB · {formato}
              </small>

              <strong style={{
                color: enUsoImagen ? "light-dark(#92400E, #FBBF24)" : "light-dark(#047857, #4ADE80)",
                fontSize: 12,
              }}>
                {reservada(x.ruta_imagen) ? t("Eliminación pendiente") : enUsoImagen ? t("🔒 En uso") : t("● Disponible")}
              </strong>

              <button
                type="button"
                disabled={!disponible || !x.url}
                style={{
                  ...boton,
                  background: "#2563EB",
                  padding: 9,
                }}
                onClick={() => setVistaPrevia(x.ruta_imagen)}
              >
                {t("Ver imagen")}
              </button>

              {onSeleccionar && (
                <button
                  type="button"
                  disabled={!disponible || reservada(x.ruta_imagen)}
                  style={{
                    ...boton,
                    background: "#0D9488",
                    padding: 9,
                  }}
                  onClick={() => {
                    if (disponible && !reservada(x.ruta_imagen)) {
                      onSeleccionar(x.ruta_imagen);
                    }
                  }}
                >
                  {t("Reutilizar")}
                </button>
              )}

              <button
                type="button"
                disabled={
                  !disponible ||
                  !eliminacionHabilitada ||
                  enUsoImagen
                }
                style={{
                  ...boton,
                  background: enUsoImagen
                    ? "#4B5563"
                    : "#B91C1C",
                  padding: 9,
                }}
                onClick={() => setConfirmar(x.ruta_imagen)}
              >
                {enUsoImagen ? t("🔒 Protegida") : t("Eliminar")}
              </button>

              {confirmar === x.ruta_imagen &&
                eliminacionHabilitada &&
                !enUsoImagen && (
                  <div
                    role="group"
                    aria-label={t("Confirmar eliminación")}
                    style={{
                      display: "grid",
                      gap: 8,
                      border: "1px solid #EF4444",
                      padding: 10,
                      borderRadius: 8,
                    }}
                  >
                    <strong style={{ fontSize: 13 }}>
                      {t("¿Eliminar esta imagen?")}
                    </strong>

                    <small>
                      {t("La eliminación será permanente.")}
                    </small>

                    <button
                      type="button"
                      style={boton}
                      onClick={() => setConfirmar(null)}
                    >
                      {t("Cancelar")}
                    </button>

                    <button
                      type="button"
                      style={{
                        ...boton,
                        background: "#B91C1C",
                      }}
                      disabled={
                        !disponible ||
                        protegido(x) ||
                        !eliminacionHabilitada
                      }
                      onClick={() => void eliminar(x.ruta_imagen)}
                    >
                      {t("Confirmar")}
                    </button>
                  </div>
                )}
            </article>
          );
        })}
      </div>

      {imagenPrevia && (
        <div style={{
          ...tarjeta,
          display: "grid",
          gap: 12,
        }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}>
            <strong>{t("Vista previa")}</strong>

            <button
              type="button"
              style={boton}
              onClick={() => setVistaPrevia(null)}
            >
              {t("✕ Cerrar")}
            </button>
          </div>

          {imagenPrevia.url && (
            <img
              src={imagenPrevia.url}
              alt={t("Vista ampliada de la recompensa")}
              style={{
                width: "100%",
                maxHeight: 380,
                objectFit: "contain",
                background: "var(--fp-surface)",
                borderRadius: 8,
              }}
            />
          )}

          <small style={{ color: "var(--fp-muted)" }}>
            {(imagenPrevia.bytes / 1024).toLocaleString(locale, {minimumFractionDigits: 1, maximumFractionDigits: 1})} KB
            {" · "}
            {imagenPrevia.programas_vinculados +
              imagenPrevia.recompensas_vinculadas}
            {t(" referencias")}
          </small>
        </div>
      )}

      {!eliminacionHabilitada && (
        <small style={{
          color: "light-dark(#92400E, #FBBF24)",
          fontSize: 12,
        }}>
          {t("🔒 Eliminación temporalmente deshabilitada.")}
        </small>
      )}

      <div style={{
        textAlign: "center",
        borderTop: "1px solid var(--fp-border)",
        paddingTop: 12,
        color: "var(--fp-muted)",
        fontSize: 12,
      }}>
        {t("🛡 Almacenamiento seguro · FidelizaPRO")}
      </div>
    </section>
  );
}
