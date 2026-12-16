"use client";

import {
  Gift,
  CheckCircle2,
  CalendarDays,
  Target,
  ShieldCheck,
  AlertCircle,
  ShoppingBag,
} from "lucide-react";

import type { IdiomaPanel } from "../../IdiomasPanel";

import type {
  ConfiguracionEscaner,
  ProgramaEscaner,
} from "./AccionesProgramasEscaner";

type Props = {
  idioma: IdiomaPanel;
  configuracion: ConfiguracionEscaner;
  seleccionado: string | null;
  onSeleccionar: (programa: ProgramaEscaner | null) => void;
  bloqueado?: boolean;
};

const ES = {
  titulo: "Programas disponibles",
  descripcion: "Selecciona el programa correspondiente a la compra o visita.",
  vacio: "No hay programas disponibles para este cliente.",
  meta: "Meta del programa",
  recompensa: "Recompensa",
  condicion: "Condiciones",
  minimo: "Importe mínimo",
  maximo: "Importe máximo",
  servicio: "Servicio elegible",
  continuidad: "Meses requeridos",
  gracia: "Meses de gracia",
  vigencia: "Vigente hasta",
  sinFecha: "Sin fecha de finalización",
  reclamacion: "Días para reclamar",
  seleccionar: "Seleccionar programa",
  seleccionado: "Programa seleccionado",
  quitar: "Quitar selección",
  general: "Regla general de puntos",
  puntos: "Puntos por operación",
  aviso: "La elegibilidad definitiva se comprobará con los datos de la operación.",
  motor: "El motor de fidelización todavía no está habilitado para registrar operaciones.",
};

type Textos = typeof ES;

const EN: Textos = {
  titulo: "Available programs",
  descripcion: "Select the program for this purchase or visit.",
  vacio: "No programs are available for this customer.",
  meta: "Program target",
  recompensa: "Reward",
  condicion: "Conditions",
  minimo: "Minimum amount",
  maximo: "Maximum amount",
  servicio: "Eligible service",
  continuidad: "Required months",
  gracia: "Grace months",
  vigencia: "Valid until",
  sinFecha: "No end date",
  reclamacion: "Days to claim",
  seleccionar: "Select program",
  seleccionado: "Program selected",
  quitar: "Clear selection",
  general: "General points rule",
  puntos: "Points per transaction",
  aviso: "Final eligibility will be checked using the transaction details.",
  motor: "The loyalty engine is not enabled to register transactions yet.",
};

const PT: Textos = {
  titulo: "Programas disponíveis",
  descripcion: "Selecione o programa correspondente à compra ou visita.",
  vacio: "Não há programas disponíveis para este cliente.",
  meta: "Meta do programa",
  recompensa: "Recompensa",
  condicion: "Condições",
  minimo: "Valor mínimo",
  maximo: "Valor máximo",
  servicio: "Serviço elegível",
  continuidad: "Meses necessários",
  gracia: "Meses de carência",
  vigencia: "Válido até",
  sinFecha: "Sem data de término",
  reclamacion: "Dias para resgatar",
  seleccionar: "Selecionar programa",
  seleccionado: "Programa selecionado",
  quitar: "Limpar seleção",
  general: "Regra geral de pontos",
  puntos: "Pontos por operação",
  aviso: "A elegibilidade final será verificada com os dados da operação.",
  motor: "O motor de fidelização ainda não está habilitado para registrar operações.",
};

const FR: Textos = {
  titulo: "Programmes disponibles",
  descripcion: "Sélectionnez le programme correspondant à cet achat ou à cette visite.",
  vacio: "Aucun programme disponible pour ce client.",
  meta: "Objectif du programme",
  recompensa: "Récompense",
  condicion: "Conditions",
  minimo: "Montant minimum",
  maximo: "Montant maximum",
  servicio: "Service admissible",
  continuidad: "Mois requis",
  gracia: "Mois de grâce",
  vigencia: "Valable jusqu’au",
  sinFecha: "Sans date de fin",
  reclamacion: "Jours pour réclamer",
  seleccionar: "Sélectionner le programme",
  seleccionado: "Programme sélectionné",
  quitar: "Annuler la sélection",
  general: "Règle générale de points",
  puntos: "Points par opération",
  aviso: "L’admissibilité finale sera vérifiée avec les données de l’opération.",
  motor: "Le moteur de fidélisation n’est pas encore activé pour enregistrer les opérations.",
};

const IT: Textos = {
  titulo: "Programmi disponibili",
  descripcion: "Seleziona il programma relativo all’acquisto o alla visita.",
  vacio: "Nessun programma disponibile per questo cliente.",
  meta: "Obiettivo del programma",
  recompensa: "Premio",
  condicion: "Condizioni",
  minimo: "Importo minimo",
  maximo: "Importo massimo",
  servicio: "Servizio idoneo",
  continuidad: "Mesi richiesti",
  gracia: "Mesi di tolleranza",
  vigencia: "Valido fino al",
  sinFecha: "Nessuna data di scadenza",
  reclamacion: "Giorni per riscattare",
  seleccionar: "Seleziona programma",
  seleccionado: "Programma selezionato",
  quitar: "Annulla selezione",
  general: "Regola generale dei punti",
  puntos: "Punti per operazione",
  aviso: "L’idoneità finale sarà verificata con i dati dell’operazione.",
  motor: "Il motore di fidelizzazione non è ancora abilitato per registrare operazioni.",
};

const TEXTOS: Record<IdiomaPanel, Textos> = {
  ES, EN, PT, FR, IT,
};

const LOCALES = {
  ES: "es-CO",
  EN: "en-US",
  PT: "pt-BR",
  FR: "fr-FR",
  IT: "it-IT",
};

function Fila({
  etiqueta,
  valor,
}: {
  etiqueta: string;
  valor: string | number;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 py-1.5 text-sm">
      <span className="opacity-70">
        {etiqueta}
      </span>

      <strong className="max-w-full break-words text-right font-medium">
        {valor}
      </strong>
    </div>
  );
}

export default function SelectorProgramasEscaner({
  idioma,
  configuracion,
  seleccionado,
  onSeleccionar,
  bloqueado = false,
}: Props) {
  const t = TEXTOS[idioma] ?? ES;
  const locale = LOCALES[idioma] ?? LOCALES.ES;

  const programas = configuracion.programs ?? [];
  const regla = configuracion.general_points_rule;

  function numero(valor: number) {
    return new Intl.NumberFormat(locale).format(valor);
  }

  function moneda(
    valor: number,
    codigo?: string | null
  ) {
    const divisa =
      codigo || configuracion.currency_code;

    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: divisa,
        currencyDisplay: "code",
      }).format(valor);
    } catch {
      return `${numero(valor)} ${divisa || ""}`;
    }
  }

  function fecha(valor: string) {
    const resultado = new Date(valor);

    if (Number.isNaN(resultado.getTime())) {
      return "—";
    }

    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone:
          configuracion.time_zone || "UTC",
      }).format(resultado);
    } catch {
      return "—";
    }
  }

  return (
    <section className="space-y-4">

      <header>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Gift
            size={23}
            className="shrink-0 text-amber-500"
          />
          {t.titulo}
        </h2>

        <p className="mt-2 text-sm opacity-75">
          {t.descripcion}
        </p>
      </header>

      {!configuracion.loyalty_engine_enabled && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
        >
          <AlertCircle
            size={20}
            className="shrink-0 text-amber-500"
          />
          <span>{t.motor}</span>
        </div>
      )}

      {regla && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">

          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingBag
              size={18}
              className="text-blue-500"
            />
            {t.general}
          </h3>

          <p className="mt-2 break-words font-medium">
            {regla.name}
          </p>

          <Fila
            etiqueta={t.puntos}
            valor={numero(regla.points_per_operation)}
          />

          {regla.minimum_amount != null && (
            <Fila
              etiqueta={t.minimo}
              valor={moneda(
                regla.minimum_amount,
                regla.currency_code
              )}
            />
          )}

          {regla.maximum_amount != null && (
            <Fila
              etiqueta={t.maximo}
              valor={moneda(
                regla.maximum_amount,
                regla.currency_code
              )}
            />
          )}

          {regla.service_name && (
            <Fila
              etiqueta={t.servicio}
              valor={regla.service_name}
            />
          )}

        </div>
      )}

      {programas.length === 0 && (
        <div className="rounded-xl border border-slate-500/30 p-6 text-center">

          <Gift
            size={36}
            className="mx-auto opacity-40"
          />

          <p className="mt-3 text-sm opacity-75">
            {t.vacio}
          </p>

        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">

        {programas.map(programa => {
          const activo =
            seleccionado === programa.program_id;

          return (
            <article
              key={programa.program_id}
              className={`flex min-w-0 flex-col rounded-xl border p-4 ${
                activo
                  ? "border-blue-500 bg-blue-500/5"
                  : "border-slate-500/30"
              }`}
            >

              <div className="flex items-start gap-2">

                <Gift
                  size={22}
                  className="shrink-0 text-amber-500"
                />

                <h3 className="min-w-0 flex-1 break-words font-bold">
                  {programa.name}
                </h3>

                {activo && (
                  <CheckCircle2
                    size={21}
                    className="shrink-0 text-teal-500"
                  />
                )}

              </div>

              {programa.description && (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm opacity-75">
                  {programa.description}
                </p>
              )}

              <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">

                <p className="flex items-center gap-2 text-xs opacity-80">
                  <Gift
                    size={16}
                    className="text-amber-500"
                  />
                  {t.recompensa}
                </p>

                <p className="mt-2 break-words font-semibold">
                  {programa.reward_name}
                </p>

              </div>

              <div className="mt-3 flex items-center gap-2 rounded-lg bg-blue-500/10 p-3">

                <Target
                  size={21}
                  className="shrink-0 text-blue-500"
                />

                <div>
                  <p className="text-xs opacity-75">
                    {t.meta}
                  </p>

                  <p className="text-xl font-bold">
                    {numero(programa.target_quantity)}
                  </p>
                </div>

              </div>

              <div className="my-3 border-t border-slate-500/20" />

              <h4 className="text-sm font-semibold">
                {t.condicion}
              </h4>

              <p className="my-2 break-words text-sm opacity-80">
                {programa.rule_name}
              </p>

              {programa.minimum_amount != null && (
                <Fila
                  etiqueta={t.minimo}
                  valor={moneda(
                    programa.minimum_amount,
                    programa.currency_code
                  )}
                />
              )}

              {programa.maximum_amount != null && (
                <Fila
                  etiqueta={t.maximo}
                  valor={moneda(
                    programa.maximum_amount,
                    programa.currency_code
                  )}
                />
              )}

              {programa.service_name && (
                <Fila
                  etiqueta={t.servicio}
                  valor={programa.service_name}
                />
              )}

              {programa.required_months != null && (
                <Fila
                  etiqueta={t.continuidad}
                  valor={numero(
                    programa.required_months
                  )}
                />
              )}

              {programa.grace_months != null && (
                <Fila
                  etiqueta={t.gracia}
                  valor={numero(
                    programa.grace_months
                  )}
                />
              )}

              <div className="my-3 border-t border-slate-500/20" />

              <div className="flex items-start gap-2 text-xs opacity-75">

                <CalendarDays
                  size={17}
                  className="shrink-0"
                />

                <div>
                  {programa.expires_at
                    ? `${t.vigencia}: ${fecha(
                        programa.expires_at
                      )}`
                    : t.sinFecha}
                </div>

              </div>

              <Fila
                etiqueta={t.reclamacion}
                valor={numero(
                  programa.reward_claim_days
                )}
              />

              <div className="mt-auto pt-4">

                <button
                  type="button"
                  disabled={bloqueado}
                  aria-pressed={activo}
                  onClick={() =>
                    onSeleccionar(
                      activo ? null : programa
                    )
                  }
                  className={`min-h-11 w-full rounded-lg px-3 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                    activo
                      ? "border border-teal-500 bg-teal-500/10"
                      : "bg-blue-600 text-white hover:bg-blue-700"
                  }`}
                >
                  {activo
                    ? t.seleccionado
                    : t.seleccionar}
                </button>

                {activo && (
                  <button
                    type="button"
                    disabled={bloqueado}
                    onClick={() =>
                      onSeleccionar(null)
                    }
                    className="mt-2 min-h-11 w-full rounded-lg border border-slate-500/30 px-3 py-2 text-xs disabled:opacity-50"
                  >
                    {t.quitar}
                  </button>
                )}

              </div>

            </article>
          );
        })}

      </div>

      <div className="flex items-start gap-2 rounded-xl border border-teal-500/30 bg-teal-500/5 p-3">

        <ShieldCheck
          size={21}
          className="shrink-0 text-teal-500"
        />

        <p className="text-xs leading-relaxed opacity-80">
          {t.aviso}
        </p>

      </div>

    </section>
  );
}
