"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, X, RefreshCw } from "lucide-react";

import { obtenerQRPersonal } from "./AccionesQRPersonal";
import type { IdiomaPanel } from "../IdiomasPanel";

type Props = {
  clienteId: string;
  clienteNombre: string;
  idioma: IdiomaPanel;
};

const TEXTOS = {
  ES: {
    abrir: "Ver QR personal",
    titulo: "QR personal del cliente",
    descripcion: "Presenta este código al registrar una compra o visita.",
    cargando: "Preparando código QR...",
    error: "No fue posible obtener el código QR.",
    reintentar: "Intentar nuevamente",
    cerrar: "Cerrar",
    seguridad: "Código personal. Compártelo únicamente con el cliente autorizado.",
  },
  EN: {
    abrir: "View personal QR",
    titulo: "Customer personal QR",
    descripcion: "Present this code when registering a purchase or visit.",
    cargando: "Preparing QR code...",
    error: "Unable to retrieve the QR code.",
    reintentar: "Try again",
    cerrar: "Close",
    seguridad: "Personal code. Share only with the authorized customer.",
  },
  PT: {
    abrir: "Ver QR pessoal",
    titulo: "QR pessoal do cliente",
    descripcion: "Apresente este código ao registrar uma compra ou visita.",
    cargando: "Preparando código QR...",
    error: "Não foi possível obter o código QR.",
    reintentar: "Tentar novamente",
    cerrar: "Fechar",
    seguridad: "Código pessoal. Compartilhe apenas com o cliente autorizado.",
  },
  FR: {
    abrir: "Voir le QR personnel",
    titulo: "QR personnel du client",
    descripcion: "Présentez ce code lors d'un achat ou d'une visite.",
    cargando: "Préparation du code QR...",
    error: "Impossible de récupérer le code QR.",
    reintentar: "Réessayer",
    cerrar: "Fermer",
    seguridad: "Code personnel. Partagez-le uniquement avec le client autorisé.",
  },
  IT: {
    abrir: "Mostra QR personale",
    titulo: "QR personale del cliente",
    descripcion: "Presenta questo codice durante un acquisto o una visita.",
    cargando: "Preparazione del codice QR...",
    error: "Impossibile ottenere il codice QR.",
    reintentar: "Riprova",
    cerrar: "Chiudi",
    seguridad: "Codice personale. Condividilo solo con il cliente autorizzato.",
  },
};

export default function QRPersonalCliente({
  clienteId,
  clienteNombre,
  idioma,
}: Props) {

  const t = TEXTOS[idioma] ?? TEXTOS.ES;

  const [abierto, setAbierto] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);

  const solicitud = useRef(0);
  const ocupado = useRef(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const botonAbrir = useRef<HTMLButtonElement>(null);

  useEffect(() => {

    solicitud.current += 1;
    ocupado.current = false;

    setAbierto(false);
    setCodigo("");
    setError(false);
    setCargando(false);

    return () => {
      solicitud.current += 1;
      ocupado.current = false;
    };

  }, [clienteId]);

  useEffect(() => {

    const elemento = dialogo.current;

    if (!elemento) return;

    if (abierto && !elemento.open) {
      elemento.showModal();
    }

    if (!abierto && elemento.open) {
      elemento.close();
    }

  }, [abierto]);

  function cerrar() {

    solicitud.current += 1;
    ocupado.current = false;

    setAbierto(false);
    setCodigo("");
    setError(false);
    setCargando(false);

    botonAbrir.current?.focus();

  }

  async function cargarQR() {

    if (ocupado.current) return;

    ocupado.current = true;

    const actual = ++solicitud.current;

    setAbierto(true);
    setCargando(true);
    setError(false);
    setCodigo("");

    try {

      const resultado =
        await obtenerQRPersonal(clienteId);

      if (actual !== solicitud.current) {
        return;
      }

      if (resultado.success) {
        setCodigo(resultado.codigo);
      } else {
        setError(true);
      }

    } catch {

      if (actual === solicitud.current) {
        setError(true);
      }

    } finally {

      if (actual === solicitud.current) {
        ocupado.current = false;
        setCargando(false);
      }

    }

  }

  return (
    <div className="fp-qr-personal">

      <button
        ref={botonAbrir}
        type="button"
        className="boton-qr"
        onClick={cargarQR}
        disabled={cargando}
      >
        <QrCode size={19} />
        {t.abrir}
      </button>

      <dialog
        ref={dialogo}
        className="modal-qr"
        aria-label={t.titulo}
        onCancel={(evento) => {
          evento.preventDefault();
          cerrar();
        }}
      >

        <div className="cabecera-qr">

          <h2>{t.titulo}</h2>

          <button
            type="button"
            className="cerrar-qr"
            aria-label={t.cerrar}
            onClick={cerrar}
          >
            <X size={22} />
          </button>

        </div>

        <div className="contenido-qr">

          <div className="marca">
            FidelizaPRO
          </div>

          <h3>{clienteNombre}</h3>

          <p>{t.descripcion}</p>

          {cargando && (
            <div
              className="estado-qr"
              role="status"
            >
              <RefreshCw size={28} />
              <span>{t.cargando}</span>
            </div>
          )}

          {error && (
            <div
              className="estado-qr error-qr"
              role="alert"
            >
              <p>{t.error}</p>

              <button
                type="button"
                className="boton-qr"
                onClick={cargarQR}
              >
                <RefreshCw size={17} />
                {t.reintentar}
              </button>
            </div>
          )}

          {codigo && !cargando && !error && (
            <div className="codigo-qr">

              <QRCodeSVG
                value={codigo}
                size={240}
                level="M"
                marginSize={4}
                bgColor="#FFFFFF"
                fgColor="#111827"
                title={t.titulo}
              />

            </div>
          )}

          <p className="aviso-seguridad">
            {t.seguridad}
          </p>

          <button
            type="button"
            className="boton-cerrar"
            onClick={cerrar}
          >
            {t.cerrar}
          </button>

        </div>

      </dialog>

      <style jsx>{`

        .fp-qr-personal {
          margin-top: 14px;
        }

        .boton-qr {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          width: 100%;
          min-height: 44px;
          padding: 10px 14px;
          border: 1px solid #14B8A6;
          border-radius: 9px;
          background: rgba(20, 184, 166, .08);
          color: var(--fp-text, #F8FAFC);
          font: inherit;
          cursor: pointer;
        }

        .boton-qr:disabled {
          opacity: .6;
          cursor: wait;
        }

        .modal-qr {
          box-sizing: border-box;
          position: fixed;
          inset: 0;
          margin: auto;
          width: calc(100% - 32px);
          max-width: 430px;
          max-height: calc(100dvh - 32px);
          overflow: auto;
          padding: 0;
          border: 1px solid var(--fp-border, #334155);
          border-radius: 18px;
          background: var(--fp-surface, #111827);
          color: var(--fp-text, #F8FAFC);
        }

        .modal-qr::backdrop {
          background: rgba(0, 0, 0, .72);
        }

        .cabecera-qr {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 18px 20px;
          border-bottom: 1px solid var(--fp-border, #334155);
        }

        .cabecera-qr h2 {
          margin: 0;
          font-size: 18px;
        }

        .cerrar-qr {
          display: grid;
          place-items: center;
          padding: 6px;
          border: 0;
          border-radius: 7px;
          background: transparent;
          color: inherit;
          cursor: pointer;
        }

        .contenido-qr {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          padding: 24px;
          text-align: center;
        }

        .marca {
          color: #14B8A6;
          font-size: 23px;
          font-weight: 800;
        }

        h3 {
          margin: 0;
          font-size: 20px;
          overflow-wrap: anywhere;
        }

        p {
          margin: 0;
          font-size: 14px;
          line-height: 1.5;
          color: var(--fp-muted, #94A3B8);
        }

        .codigo-qr {
          display: flex;
          justify-content: center;
          box-sizing: border-box;
          width: 100%;
          max-width: 270px;
          padding: 12px;
          background: #FFFFFF;
          border-radius: 12px;
        }

        .codigo-qr :global(svg) {
          display: block;
          max-width: 100%;
          height: auto;
        }

        .estado-qr {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 14px;
          min-height: 140px;
          width: 100%;
        }

        .error-qr p {
          color: #EF4444;
        }

        .aviso-seguridad {
          font-size: 12px;
        }

        .boton-cerrar {
          width: 100%;
          min-height: 44px;
          padding: 10px;
          border: 0;
          border-radius: 9px;
          background: #2563EB;
          color: #FFFFFF;
          font: inherit;
          font-weight: 600;
          cursor: pointer;
        }

        button:focus-visible {
          outline: 2px solid #14B8A6;
          outline-offset: 3px;
        }

        @media (max-width: 480px) {

          .contenido-qr {
            padding: 18px;
          }

          .cabecera-qr {
            padding: 14px;
          }

        }

      `}</style>

    </div>
  );

}
