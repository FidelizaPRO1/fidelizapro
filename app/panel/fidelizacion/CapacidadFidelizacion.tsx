"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useIdiomaPanel } from "../EstructuraPanel";
import { obtenerLocale } from "../IdiomasPanel";
import BibliotecaImagenes from "./BibliotecaImagenes";

const textosCapacidad: Record<string, string[]> = {
  "Programas de fidelización activos": [
    "Active loyalty programs",
    "Programas de fidelidade ativos",
    "Programmes de fidélité actifs",
    "Programmi fedeltà attivi"
  ],
  "Programas que puedes mantener activos al mismo tiempo.": [
    "Programs you can keep active at the same time.",
    "Programas que você pode manter ativos ao mesmo tempo.",
    "Programmes pouvant rester actifs simultanément.",
    "Programmi che puoi mantenere attivi contemporaneamente."
  ],
  "Borradores de programas": [
    "Program drafts",
    "Rascunhos de programas",
    "Brouillons de programmes",
    "Bozze dei programmi"
  ],
  "Programas que puedes guardar sin publicar.": [
    "Programs you can save without publishing.",
    "Programas que você pode salvar sem publicar.",
    "Programmes pouvant être enregistrés sans publication.",
    "Programmi che puoi salvare senza pubblicare."
  ],
  "Creación de programas por mes": [
    "Monthly program creation",
    "Criação mensal de programas",
    "Création mensuelle de programmes",
    "Creazione mensile di programmi"
  ],
  "Cantidad de programas nuevos que puedes crear cada mes.": [
    "Number of new programs you can create each month.",
    "Quantidade de novos programas que você pode criar por mês.",
    "Nombre de nouveaux programmes pouvant être créés chaque mois.",
    "Numero di nuovi programmi che puoi creare ogni mese."
  ],
  "Almacenamiento de imágenes": [
    "Image storage",
    "Armazenamento de imagens",
    "Stockage des images",
    "Archiviazione immagini"
  ],
  "Imágenes de recompensas que puedes guardar y reutilizar.": [
    "Reward images you can save and reuse.",
    "Imagens de recompensas que você pode salvar e reutilizar.",
    "Images de récompenses pouvant être enregistrées et réutilisées.",
    "Immagini dei premi che puoi salvare e riutilizzare."
  ],
  "Consumo y límites de mi plan": [
    "My plan usage and limits",
    "Consumo e limites do meu plano",
    "Utilisation et limites de mon forfait",
    "Utilizzo e limiti del mio piano"
  ],
  "Consulta cuánto has utilizado y cuánto tienes disponible según tu membresía.": [
    "Check your usage and remaining capacity under your membership.",
    "Consulte o consumo e a capacidade disponível no seu plano.",
    "Consultez votre utilisation et la capacité restante de votre abonnement.",
    "Controlla l'utilizzo e la capacità residua del tuo abbonamento."
  ],
  "Actualizar": [
    "Refresh",
    "Atualizar",
    "Actualiser",
    "Aggiorna"
  ],
  "Consultando consumo y límites…": [
    "Checking usage and limits…",
    "Consultando consumo e limites…",
    "Consultation de l'utilisation et des limites…",
    "Verifica di utilizzo e limiti…"
  ],
  "No se pudo verificar tu capacidad. Actualiza o vuelve a iniciar sesión.": [
    "Unable to verify your capacity. Refresh or sign in again.",
    "Não foi possível verificar sua capacidade. Atualize ou entre novamente.",
    "Impossible de vérifier votre capacité. Actualisez ou reconnectez-vous.",
    "Impossibile verificare la capacità. Aggiorna o accedi di nuovo."
  ],
  "de": [
    "of",
    "de",
    "sur",
    "di"
  ],
  "disponibles": [
    "available",
    "disponíveis",
    "disponibles",
    "disponibili"
  ],
  "utilizado": [
    "used",
    "utilizado",
    "utilisé",
    "utilizzato"
  ],
  "Límite alcanzado": [
    "Limit reached",
    "Limite atingido",
    "Limite atteinte",
    "Limite raggiunto"
  ],
  "Cerrar biblioteca ↑": [
    "Close library ↑",
    "Fechar biblioteca ↑",
    "Fermer la bibliothèque ↑",
    "Chiudi libreria ↑"
  ],
  "Ver y administrar mis imágenes →": [
    "View and manage my images →",
    "Ver e gerenciar minhas imagens →",
    "Voir et gérer mes images →",
    "Visualizza e gestisci le mie immagini →"
  ],
  "Detalles de almacenamiento": [
    "Storage details",
    "Detalhes de armazenamento",
    "Détails du stockage",
    "Dettagli di archiviazione"
  ],
  "Espacio utilizado": [
    "Space used",
    "Espaço utilizado",
    "Espace utilisé",
    "Spazio utilizzato"
  ],
  "Tamaño máximo por imagen": [
    "Maximum size per image",
    "Tamanho máximo por imagem",
    "Taille maximale par image",
    "Dimensione massima per immagine"
  ],
  "Eliminar un borrador libera un espacio de borradores, pero no recupera una creación mensual.": [
    "Deleting a draft frees a draft slot but does not restore a monthly creation.",
    "Excluir um rascunho libera uma vaga, mas não recupera uma criação mensal.",
    "Supprimer un brouillon libère une place, mais ne restitue pas une création mensuelle.",
    "Eliminare una bozza libera uno spazio, ma non ripristina una creazione mensile."
  ],
  "Las creaciones se contabilizan cada mes según la zona horaria del negocio.": [
    "Creations are counted monthly according to the business time zone.",
    "As criações são contabilizadas mensalmente conforme o fuso horário do negócio.",
    "Les créations sont comptabilisées chaque mois selon le fuseau horaire de l'entreprise.",
    "Le creazioni sono conteggiate ogni mese secondo il fuso orario dell'attività."
  ],
  "● Normal: menos del 60%": [
    "● Normal: below 60%",
    "● Normal: abaixo de 60%",
    "● Normal : moins de 60 %",
    "● Normale: meno del 60%"
  ],
  "● Atención: desde el 60%": [
    "● Warning: from 60%",
    "● Atenção: a partir de 60%",
    "● Attention : dès 60 %",
    "● Attenzione: dal 60%"
  ],
  "● Próximo al límite: desde el 80%": [
    "● Near limit: from 80%",
    "● Próximo do limite: a partir de 80%",
    "● Proche de la limite : dès 80 %",
    "● Vicino al limite: dall'80%"
  ]
};

type Props = {
  negocioId: string;
  usuarioId: string;
};

type Indicador = {
  nombre: string;
  descripcion: string;
  usado: number;
  limite: number;
  imagenes?: boolean;
};

type Datos = {
  indicadores: Indicador[];
  bytes: number;
  maxBytes: number;
};

function entero(valor: unknown): number {
  if (
    typeof valor !== "number" &&
    typeof valor !== "string"
  ) {
    throw new Error("Dato inválido");
  }

  if (
    typeof valor === "string" &&
    !/^\d+$/.test(valor)
  ) {
    throw new Error("Dato inválido");
  }

  const n = Number(valor);

  if (!Number.isSafeInteger(n) || n < 0) {
    throw new Error("Dato inválido");
  }

  return n;
}

function fila(valor: unknown): Record<string, unknown> {
  if (
    !Array.isArray(valor) ||
    valor.length !== 1 ||
    !valor[0] ||
    typeof valor[0] !== "object"
  ) {
    throw new Error("Respuesta inválida");
  }

  return valor[0] as Record<string, unknown>;
}

export default function CapacidadFidelizacion({
  negocioId,
  usuarioId,
}: Props) {
  const idioma = useIdiomaPanel();
  const t = (texto: string) => textosCapacidad[texto]?.[["en", "pt", "fr", "it"].indexOf(idioma.toLowerCase())] ?? texto;
  const numero = (valor: number) => valor.toLocaleString(obtenerLocale(idioma));
  const mb = (valor: number) => (valor / 1048576).toLocaleString(obtenerLocale(idioma), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const [revision, setRevision] = useState(0);

  const [verImagenes, setVerImagenes] =
    useState(false);

  const [resultado, setResultado] = useState<{
    clave: string;
    datos: Datos | null;
  } | null>(null);

  const clave =
    `${negocioId}:${usuarioId}:${revision}`;

  useEffect(() => {
    let vigente = true;
    const supabase = createClient();

    const invalidar = () => {
      vigente = false;
      setVerImagenes(false);
      setResultado({ clave, datos: null });
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (evento, sesion) => {
        if (
          evento === "SIGNED_OUT" ||
          (sesion && sesion.user.id !== usuarioId)
        ) {
          invalidar();
        }
      }
    );

    async function consultar() {
      try {
        const inicial = await supabase.auth.getUser();

        if (
          inicial.error ||
          inicial.data.user?.id !== usuarioId
        ) {
          throw new Error("Sesión inválida");
        }

        const [programas, imagenes] =
          await Promise.all([
            supabase.rpc(
              "consultar_capacidad_programas_fidelizacion",
              {
                p_business_id: negocioId,
              }
            ),
            supabase.rpc(
              "consultar_capacidad_imagenes_fidelizacion",
              {
                p_business_id: negocioId,
              }
            ),
          ]);

        if (programas.error || imagenes.error) {
          throw new Error("Consulta fallida");
        }

        const p = fila(programas.data);
        const i = fila(imagenes.data);

        const datos: Datos = {
          indicadores: [
            {
              nombre: "Programas de fidelización activos",
              descripcion:
                "Programas que puedes mantener activos al mismo tiempo.",
              usado: entero(p.programas_activos),
              limite: entero(p.max_programas_activos),
            },
            {
              nombre: "Borradores de programas",
              descripcion:
                "Programas que puedes guardar sin publicar.",
              usado: entero(p.borradores),
              limite: entero(p.max_borradores),
            },
            {
              nombre: "Creación de programas por mes",
              descripcion:
                "Cantidad de programas nuevos que puedes crear cada mes.",
              usado: entero(p.creaciones_mes),
              limite: entero(p.max_creaciones_mensuales),
            },
            {
              nombre: "Almacenamiento de imágenes",
              descripcion:
                "Imágenes de recompensas que puedes guardar y reutilizar.",
              usado: entero(i.imagenes_almacenadas),
              limite: entero(i.max_imagenes),
              imagenes: true,
            },
          ],
          bytes: entero(i.bytes_utilizados),
          maxBytes: entero(i.max_bytes_por_imagen),
        };

        if (
          datos.indicadores.some(x => x.limite === 0) ||
          datos.maxBytes === 0
        ) {
          throw new Error("Límites inválidos");
        }

        const final = await supabase.auth.getUser();

        if (
          final.error ||
          final.data.user?.id !== usuarioId
        ) {
          throw new Error("Sesión inválida");
        }

        if (vigente) {
          setResultado({ clave, datos });
        }
      } catch {
        if (vigente) {
          setVerImagenes(false);
          setResultado({ clave, datos: null });
        }
      }
    }

    void consultar();

    return () => {
      vigente = false;
      subscription.unsubscribe();
    };
  }, [negocioId, usuarioId, revision, clave]);

  const actual =
    resultado?.clave === clave ? resultado : null;

  const datos = actual?.datos;

  const actualizarCapacidadImagenes = useCallback((consumo: {
    limite: number;
    usadas: number;
    maxBytes: number;
    bytes: number;
  }) => {
    const { limite, usadas, maxBytes, bytes } = consumo;
    if (![limite, usadas, maxBytes, bytes].every(Number.isSafeInteger) ||
        limite <= 0 || maxBytes <= 0 || usadas < 0 || bytes < 0) return;

    setResultado(anterior => {
      if (anterior?.clave !== clave || !anterior.datos) return anterior;
      return {
        clave,
        datos: {
          ...anterior.datos,
          indicadores: anterior.datos.indicadores.map(x =>
            x.imagenes ? { ...x, usado: usadas, limite } : x
          ),
          bytes,
          maxBytes,
        },
      };
    });
  }, [clave]);

  function cerrarImagenes() {
    setVerImagenes(false);
    setRevision(n => n + 1);
  }

  return (
    <section className="fp-capacidad">
      <style>{`
        .fp-capacidad {
          display: grid;
          gap: 18px;
          padding: 20px;
          background: var(--fp-surface);
          color: var(--fp-text);
          border: 1px solid var(--fp-border);
          border-radius: 16px;
          min-width: 0;
        }

        .fp-capacidad * {
          box-sizing: border-box;
        }

        .fp-capacidad h2,
        .fp-capacidad h3,
        .fp-capacidad p {
          margin: 0;
        }

        .fp-capacidad-cabecera {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }

        .fp-capacidad-cabecera h2 {
          font-size: 23px;
          margin-bottom: 8px;
        }

        .fp-capacidad-descripcion {
          color: var(--fp-muted);
          font-size: 14px;
          line-height: 1.6;
        }

        .fp-capacidad-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 14px;
        }

        .fp-capacidad-tarjeta {
          display: grid;
          align-content: start;
          gap: 12px;
          padding: 18px;
          background: var(--fp-surface-alt);
          border: 1px solid var(--fp-border);
          border-radius: 12px;
          min-width: 0;
        }

        .fp-capacidad-tarjeta h3 {
          font-size: 17px;
        }

        .fp-capacidad-numero {
          font-size: 30px;
          font-weight: 700;
        }

        .fp-capacidad-limite {
          font-size: 17px;
          color: var(--fp-muted);
          font-weight: 400;
        }

        .fp-capacidad-barra {
          height: 10px;
          background: var(--fp-border);
          border-radius: 20px;
          overflow: hidden;
        }

        .fp-capacidad-progreso {
          height: 100%;
          border-radius: 20px;
          transition: width 0.25s ease;
        }

        .fp-capacidad-consumo {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 8px;
          font-size: 13px;
        }

        .fp-capacidad-boton {
          padding: 11px 16px;
          color: #5EEAD4;
          background: #134E4A;
          border: 1px solid #14B8A6;
          border-radius: 9px;
          cursor: pointer;
          font: inherit;
          font-size: 14px;
          font-weight: 600;
        }

        .fp-capacidad-boton:hover:not(:disabled) {
          background: #115E59;
        }

        .fp-capacidad-boton:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .fp-capacidad button:focus-visible {
          outline: 2px solid #14B8A6;
          outline-offset: 3px;
        }

        .fp-capacidad-biblioteca {
          display: grid;
          gap: 14px;
          grid-column: 1 / -1;
          min-width: 0;
        }

        .fp-capacidad-detalles {
          display: grid;
          gap: 12px;
          padding: 16px;
          border: 1px solid var(--fp-border);
          border-radius: 12px;
          background: var(--fp-surface-alt);
        }

        .fp-capacidad-fila {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 8px;
          font-size: 14px;
        }

        .fp-capacidad-leyenda {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          font-size: 12px;
        }

        @media (max-width: 600px) {
          .fp-capacidad {
            padding: 12px;
          }

          .fp-capacidad-grid {
            grid-template-columns: 1fr;
          }

          .fp-capacidad-tarjeta {
            padding: 14px;
          }
        }
      `}</style>

      <header className="fp-capacidad-cabecera">
        <div>
          <h2>{t("Consumo y límites de mi plan")}</h2>

          <p className="fp-capacidad-descripcion">{t("Consulta cuánto has utilizado y cuánto tienes disponible según tu membresía.")}</p>
        </div>

        <button
          type="button"
          className="fp-capacidad-boton"
          disabled={!actual || verImagenes}
          onClick={() => setRevision(n => n + 1)}
        >{t("Actualizar")}</button>
      </header>

      {!actual ? (
        <p role="status">{t("Consultando consumo y límites…")}</p>
      ) : !datos ? (
        <p role="alert" style={{ color: "light-dark(#92400E, #F5B942)" }}>{t("No se pudo verificar tu capacidad. Actualiza o vuelve a iniciar sesión.")}</p>
      ) : (
        <>
          <div className="fp-capacidad-grid">
            {datos.indicadores.map(x => {
              const consumo =
                x.usado / x.limite * 100;

              const porcentaje =
                Math.round(consumo);

              const color =
                consumo >= 80
                  ? "light-dark(#B91C1C, #F87171)"
                  : consumo >= 60
                    ? "light-dark(#92400E, #F5B942)"
                    : "light-dark(#047857, #22C55E)";

              return (
                <article
                  key={x.nombre}
                  className="fp-capacidad-tarjeta"
                >
                  <h3>{t(x.nombre)}</h3>

                  <p className="fp-capacidad-descripcion">
                    {t(x.descripcion)}
                  </p>

                  <p className="fp-capacidad-numero">
                    {numero(x.usado)}
                    <span className="fp-capacidad-limite">
                      {" "}{t("de")} {numero(x.limite)}
                    </span>
                  </p>

                  <div
                    role="progressbar"
                    aria-label={t(x.nombre)}
                    aria-valuemin={0}
                    aria-valuemax={x.limite}
                    aria-valuenow={
                      Math.min(x.usado, x.limite)
                    }
                    aria-valuetext={
                      `${numero(x.usado)} de ${x.limite}`
                    }
                    className="fp-capacidad-barra"
                  >
                    <div
                      className="fp-capacidad-progreso"
                      style={{
                        width:
                          `${Math.min(100, consumo)}%`,
                        background: color,
                      }}
                    />
                  </div>

                  <div className="fp-capacidad-consumo">
                    <span style={{ color }}>
                      {numero(Math.max(0, x.limite - x.usado))}
                      {" "}{t("disponibles")}
                    </span>

                    <span style={{ color: "var(--fp-muted)" }}>
                      {numero(porcentaje)}% {t("utilizado")}
                    </span>
                  </div>

                  {x.usado >= x.limite && (
                    <p style={{ color: "light-dark(#B91C1C, #F87171)" }}>{t("Límite alcanzado")}</p>
                  )}

                  {x.imagenes && (
                    <button
                      type="button"
                      className="fp-capacidad-boton"
                      aria-expanded={verImagenes}
                      onClick={() => {
                        if (verImagenes) {
                          cerrarImagenes();
                        } else {
                          setVerImagenes(true);
                        }
                      }}
                    >
                      {verImagenes
                        ? t("Cerrar biblioteca ↑")
                        : t("Ver y administrar mis imágenes →")}
                    </button>
                  )}
                </article>
              );
            })}

            {verImagenes && (
              <div className="fp-capacidad-biblioteca">
                <BibliotecaImagenes
                  key={`${negocioId}-${usuarioId}`}
                  negocioId={negocioId}
                  usuarioId={usuarioId}
                  onCapacidadActualizada={actualizarCapacidadImagenes}
                  eliminacionHabilitada={
  negocioId === "1e77ea26-d0b4-48a9-bb7d-d1b4d98724dd"
}
                />
              </div>
            )}
          </div>

          <div className="fp-capacidad-detalles">
            <h3>{t("Detalles de almacenamiento")}</h3>

            <div className="fp-capacidad-fila">
              <span>{t("Espacio utilizado")}</span>

              <strong>
                {mb(datos.bytes)} MB
              </strong>
            </div>

            <div className="fp-capacidad-fila">
              <span>{t("Tamaño máximo por imagen")}</span>

              <strong>
                {mb(datos.maxBytes)} MB
              </strong>
            </div>

            <p className="fp-capacidad-descripcion">{t("Eliminar un borrador libera un espacio de borradores, pero no recupera una creación mensual.")}</p>

            <p className="fp-capacidad-descripcion">{t("Las creaciones se contabilizan cada mes según la zona horaria del negocio.")}</p>
          </div>

          <div className="fp-capacidad-leyenda">
            <span style={{ color: "light-dark(#047857, #22C55E)" }}>{t("● Normal: menos del 60%")}</span>

            <span style={{ color: "light-dark(#92400E, #F5B942)" }}>{t("● Atención: desde el 60%")}</span>

            <span style={{ color: "light-dark(#B91C1C, #F87171)" }}>{t("● Próximo al límite: desde el 80%")}</span>
          </div>
        </>
      )}
    </section>
  );
}
