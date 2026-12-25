"use client";

import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Copy,
  Download,
  Share2,
  QrCode
} from "lucide-react";

import { useIdiomaPanel } from "../../EstructuraPanel";

const textos = {
  ES: [
    "Enlace de registro",
    "Copiar enlace",
    "Compartir enlace",
    "Descargar QR",
    "Compartir QR",
    "Enlace copiado.",
    "Imagen descargada. Puedes enviarla desde WhatsApp.",
    "Selecciona el enlace y cópialo manualmente.",
    "No se pudo compartir. Inténtalo nuevamente.",
    "QR permanente"
  ],
  EN: [
    "Registration link",
    "Copy link",
    "Share link",
    "Download QR",
    "Share QR",
    "Link copied.",
    "Image downloaded. You can send it via WhatsApp.",
    "Select and copy the link manually.",
    "Unable to share. Please try again.",
    "Permanent QR"
  ],
  PT: [
    "Link de cadastro",
    "Copiar link",
    "Compartilhar link",
    "Baixar QR",
    "Compartilhar QR",
    "Link copiado.",
    "Imagem baixada. Envie pelo WhatsApp.",
    "Selecione e copie o link manualmente.",
    "Não foi possível compartilhar. Tente novamente.",
    "QR permanente"
  ],
  FR: [
    "Lien d'inscription",
    "Copier le lien",
    "Partager le lien",
    "Télécharger le QR",
    "Partager le QR",
    "Lien copié.",
    "Image téléchargée. Vous pouvez l'envoyer sur WhatsApp.",
    "Sélectionnez et copiez le lien manuellement.",
    "Impossible de partager. Réessayez.",
    "QR permanent"
  ],
  IT: [
    "Link di registrazione",
    "Copia link",
    "Condividi link",
    "Scarica QR",
    "Condividi QR",
    "Link copiato.",
    "Immagine scaricata. Puoi inviarla su WhatsApp.",
    "Seleziona e copia il link manualmente.",
    "Impossibile condividere. Riprova.",
    "QR permanente"
  ]
} as const;

const boton = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  minHeight: 46,
  padding: 10,
  borderRadius: 10,
  border: "1px solid var(--fp-border, #475569)",
  background: "var(--fp-surface, #1E293B)",
  color: "var(--fp-text, #F8FAFC)",
  font: "inherit",
  fontWeight: 600,
  cursor: "pointer"
} as const;

export default function CompartirQR({
  id,
  nombre
}: {
  id: string;
  nombre: string;
}) {
  const idioma = String(
    useIdiomaPanel()
  ).toUpperCase();

  const t =
    textos[idioma as keyof typeof textos] ??
    textos.ES;

  const qr = useRef<HTMLDivElement>(null);

  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const url =
    "https://fidelizapro.vercel.app/negocio/" +
    encodeURIComponent(id);

  function archivoQR() {
    const canvas =
      qr.current?.querySelector("canvas");

    if (!canvas) throw new Error();

    const base64 = canvas
      .toDataURL("image/png")
      .split(",")[1];

    const binario = atob(base64);

    const bytes = new Uint8Array(
      binario.length
    );

    for (let i = 0; i < binario.length; i++) {
      bytes[i] = binario.charCodeAt(i);
    }

    return new File(
      [bytes],
      "FidelizaPRO-QR-" + id + ".png",
      { type: "image/png" }
    );
  }

  function descargar() {
    try {
      const archivo = archivoQR();

      const enlace =
        URL.createObjectURL(archivo);

      const a = document.createElement("a");

      a.href = enlace;
      a.download = archivo.name;

      document.body.appendChild(a);
      a.click();
      a.remove();

      window.setTimeout(
        () => URL.revokeObjectURL(enlace),
        30000
      );

      setMensaje(t[6]);
    } catch {
      setMensaje(t[8]);
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url);

      setMensaje(t[5]);
    } catch {
      setMensaje(t[7]);
    }
  }

  function cancelado(error: unknown) {
    return (
      error instanceof Error &&
      error.name === "AbortError"
    );
  }

  async function compartir(imagen: boolean) {
    if (ocupado) return;

    setOcupado(true);
    setMensaje("");

    try {
      if (imagen) {
        const archivo = archivoQR();

        const datos = {
          files: [archivo]
        };

        if (
          navigator.share &&
          navigator.canShare?.(datos)
        ) {
          await navigator.share(datos);
        } else {
          descargar();
        }
      } else if (navigator.share) {
        await navigator.share({
          title: nombre,
          url
        });
      } else {
        window.open(
          "https://wa.me/?text=" +
            encodeURIComponent(
              nombre + " — " + url
            ),
          "_blank",
          "noopener,noreferrer"
        );
      }
    } catch (error) {
      if (!cancelado(error)) {
        setMensaje(t[8]);
      }
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section
      style={{
        padding: 20,
        borderRadius: 16,
        border:
          "1px solid var(--fp-border, #334155)",
        background:
          "var(--fp-surface, #1E293B)",
        display: "grid",
        gap: 16,
        minWidth: 0
      }}
    >
      <h2
        style={{
          margin: 0,
          overflowWrap: "anywhere",
          textAlign: "center"
        }}
      >
        {nombre}
      </h2>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          color: "#14B8A6"
        }}
      >
        <QrCode
          size={19}
          aria-hidden="true"
        />

        <span>{t[9]}</span>
      </div>

      <div
        ref={qr}
        style={{
          width: "min(100%, 240px)",
          margin: "0 auto",
          background: "#FFFFFF",
          borderRadius: 12,
          padding: 8,
          boxSizing: "border-box"
        }}
      >
        <QRCodeCanvas
          value={url}
          size={1024}
          level="M"
          marginSize={4}
          bgColor="#FFFFFF"
          fgColor="#000000"
          style={{
            display: "block",
            width: "100%",
            height: "auto"
          }}
        />
      </div>

      <label
        style={{
          display: "grid",
          gap: 6
        }}
      >
        {t[0]}

        <input
          readOnly
          value={url}
          onFocus={e =>
            e.currentTarget.select()
          }
          style={{
            ...boton,
            width: "100%",
            boxSizing: "border-box",
            fontWeight: 400
          }}
        />
      </label>

      <div
        style={{
          display: "grid",
          gap: 10,
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 180px), 1fr))"
        }}
      >
        <button
          type="button"
          style={{
            ...boton,
            background: "#2563EB",
            color: "#FFFFFF"
          }}
          onClick={() => void copiar()}
        >
          <Copy size={18} />
          {t[1]}
        </button>

        <button
          type="button"
          style={{
            ...boton,
            background: "#16A34A",
            color: "#FFFFFF"
          }}
          disabled={ocupado}
          onClick={() => void compartir(false)}
        >
          <Share2 size={18} />
          {t[2]}
        </button>

        <button
          type="button"
          style={boton}
          onClick={descargar}
        >
          <Download size={18} />
          {t[3]}
        </button>

        <button
          type="button"
          style={{
            ...boton,
            background: "#0F766E",
            color: "#FFFFFF"
          }}
          disabled={ocupado}
          onClick={() => void compartir(true)}
        >
          <Share2 size={18} />
          {t[4]}
        </button>
      </div>

      <p
        role="status"
        aria-live="polite"
        style={{
          margin: 0,
          minHeight: 18
        }}
      >
        {mensaje}
      </p>
    </section>
  );
}
