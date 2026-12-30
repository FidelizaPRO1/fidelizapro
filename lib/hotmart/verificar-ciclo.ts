import "server-only";
import { createClient } from "@supabase/supabase-js";
import { hotmartGetJson } from "./servidor";

// FidelizaPRO | Verificador del ciclo de membresias Hotmart.
// Solo servidor. No conceder acceso a partir del contenido de un webhook.
const PRODUCT_ID = "9006223";
const DAY = 86_400_000;
const RULES = {
  bjwvxupv: { min: 25, max: 40, periods: [30] },
  u1lu71k6: { min: 350, max: 400, periods: [360, 365, 366] },
} as const;

const EXPECTED_STATUS: Readonly<Record<string, readonly string[]>> = {
  PURCHASE_APPROVED: ["APPROVED", "COMPLETE"],
  PURCHASE_COMPLETE: ["APPROVED", "COMPLETE"],
  PURCHASE_CANCELED: ["CANCELLED"],
  PURCHASE_REFUNDED: ["REFUNDED"],
  PURCHASE_CHARGEBACK: ["CHARGEBACK"],
  PURCHASE_PROTEST: ["PROTESTED"],
  PURCHASE_DELAYED: ["OVERDUE"],
  PURCHASE_EXPIRED: ["EXPIRED"],
  PURCHASE_BILLET_PRINTED: ["PRINTED_BILLET", "WAITING_PAYMENT"],
};

const CANCELLED = ["CANCELLED_BY_CUSTOMER", "CANCELLED_BY_SELLER", "CANCELLED_BY_ADMIN"];
type Dict = Record<string, unknown>;
export type HotmartLifecycleResult = {
  ok: boolean;
  code: string;
  retryable: boolean;
};

function obj(value: unknown): Dict {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Dict : {};
}

function rows(value: unknown): Dict[] | null {
  const items = obj(value).items;
  return Array.isArray(items) ? items.map(obj) : null;
}

function purchaseRows(value: unknown): Dict[] | null {
  // El endpoint de compras de suscriptor devuelve una lista de compras.
  if (Array.isArray(value)) return value.map(obj);
  return rows(value);
}

function identifier(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max &&
    /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
}

function providerDate(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return null;
  if (value >= 1_000_000_000 && value <= 9_999_999_999) return value * 1000;
  if (value >= 1_000_000_000_000 && value <= 9_999_999_999_999) return value;
  return null;
}

function positivePrice(value: unknown): boolean {
  const price = obj(value);
  return typeof price.value === "number" && Number.isFinite(price.value) &&
    price.value > 0 && typeof price.currency_code === "string" &&
    /^[A-Z]{3}$/.test(price.currency_code);
}

function result(ok: boolean, code: string, retryable = false): HotmartLifecycleResult {
  return { ok, code, retryable };
}

export async function verifyHotmartLifecycle(sourceEventId: string): Promise<HotmartLifecycleResult> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sourceEventId)) {
    return result(false, "invalid_source_event");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return result(false, "server_not_configured", true);

  try {
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    // Solo se verifica un evento previamente guardado y autenticado.
    // El motor SQL excluye pruebas, licencias vitalicias y vinculos ausentes.
    const contextResult = await db.rpc("fp_hotmart_lifecycle_context_v1", {
      p_source_event_id: sourceEventId,
    });
    if (contextResult.error) return result(false, "lifecycle_context_failed", true);

    const context = obj(contextResult.data);
    if (context.ok === true && context.code === "already_processed") {
      return result(true, "already_processed");
    }
    if (context.ok !== true || context.code !== "verification_required") {
      const known = ["event_not_eligible", "subscription_not_linked", "protected_membership", "review_required"];
      const code = typeof context.code === "string" && known.includes(context.code)
        ? context.code : "lifecycle_context_rejected";
      return result(false, code);
    }

    const event = context.event;
    const subscriber = context.subscriber_code;
    const transaction = context.transaction_code;
    const offer = context.offer_code;

    if (context.product_id !== PRODUCT_ID || typeof event !== "string" ||
      !identifier(subscriber, 200)) return result(false, "event_data_mismatch");

    const cancellation = event === "SUBSCRIPTION_CANCELLATION";
    const expected = EXPECTED_STATUS[event];
    if (!cancellation && !Array.isArray(expected)) return result(false, "review_required");

    if (!cancellation && (!identifier(transaction, 120) ||
      (offer !== "bjwvxupv" && offer !== "u1lu71k6"))) {
      return result(false, "event_data_mismatch");
    }

    // La suscripcion actual se consulta por identificador, no por correo.
    // Una persona puede tener varias suscripciones.
    const subsRequest = hotmartGetJson("/payments/api/v1/subscriptions", {
      subscriber_code: subscriber, product_id: PRODUCT_ID, max_results: "50",
    });

    let saleStatus: string | null = null;
    let subscriptionStatus: string | null = null;
    let start: number | null = null;
    let end: number | null = null;

    if (cancellation) {
      if (transaction !== null || offer !== null) {
        // Esperar el resultado de la llamada iniciada antes de finalizar.
        await subsRequest;
        return result(false, "event_data_mismatch");
      }
      const subs = rows(await subsRequest);
      if (!subs) return result(false, "invalid_subscription_response", true);
      const matching = subs.filter(s => s.subscriber_code === subscriber
        && String(obj(s.product).id) === PRODUCT_ID);
      if (matching.length !== 1) return result(false, "subscription_not_confirmed", true);
      const sub = matching[0];
      if (typeof sub.status !== "string" || !CANCELLED.includes(sub.status)) {
        return result(false, "provider_not_confirmed", true);
      }
      subscriptionStatus = sub.status;
      // No acortar ni ampliar el periodo abonado solo por una cancelacion.
    } else {
      // Validado antes de iniciar la consulta. Repetir el estrechamiento
      // de tipos para TypeScript sin aceptar valores arbitrarios.
      if (!identifier(transaction, 120) ||
          (offer !== "bjwvxupv" && offer !== "u1lu71k6")) {
        await subsRequest;
        return result(false, "event_data_mismatch");
      }

      const [subResponse, saleResponse, purchasesResponse] = await Promise.all([
        subsRequest,
        hotmartGetJson("/payments/api/v1/sales/history", {
          transaction, product_id: PRODUCT_ID, max_results: "50",
          ...(expected.length === 1 ? { transaction_status: expected[0] } : {}),
        }),
        hotmartGetJson("/payments/api/v1/subscriptions/" +
          subscriber + "/purchases"),
      ]);

      const subs = rows(subResponse);
      const sales = rows(saleResponse);
      const purchases = purchaseRows(purchasesResponse);
      if (!subs || !sales || !purchases) {
        return result(false, "invalid_provider_response", true);
      }

      const matchingSubs = subs.filter(s => s.subscriber_code === subscriber
        && String(obj(s.product).id) === PRODUCT_ID);
      const matchingSales = sales.filter(s => obj(s.purchase).transaction === transaction);
      const matchingPurchases = purchases.filter(p => p.transaction === transaction);
      if (matchingSubs.length !== 1 || matchingSales.length !== 1 ||
          matchingPurchases.length !== 1) {
        return result(false, "transaction_not_confirmed", true);
      }

      const sub = matchingSubs[0];
      const sale = matchingSales[0];
      const paid = obj(sale.purchase);
      const recurrence = matchingPurchases[0];

      if (String(obj(sale.product).id) !== PRODUCT_ID ||
        obj(paid.offer).code !== offer || paid.is_subscription !== true ||
        recurrence.purchase_subscription !== true ||
        typeof paid.status !== "string" || typeof recurrence.status !== "string" ||
        typeof sub.status !== "string") {
        return result(false, "provider_data_mismatch");
      }

      if (!expected.includes(paid.status) || !expected.includes(recurrence.status)) {
        return result(false, "provider_not_confirmed", true);
      }

      saleStatus = paid.status;
      subscriptionStatus = sub.status;

      if (event === "PURCHASE_APPROVED" || event === "PURCHASE_COMPLETE") {
        const rule = RULES[offer];
        const period = obj(sub.plan).recurrency_period;
        if (sub.status !== "ACTIVE" || sub.trial !== false ||
          typeof period !== "number" || !(rule.periods as readonly number[]).includes(period) ||
          !positivePrice(paid.price)) {
          return result(false, "renewal_data_mismatch");
        }

        // No convertir una primera compra en una renovacion.
        if (typeof paid.recurrency_number !== "number" ||
          !Number.isSafeInteger(paid.recurrency_number) || paid.recurrency_number < 2 ||
          recurrence.recurrency_number !== paid.recurrency_number) {
          return result(false, "first_purchase_or_review_required");
        }

        start = providerDate(paid.approved_date);
        end = providerDate(sub.date_next_charge);
        const confirmedStart = providerDate(recurrence.approved_date);
        if (start === null || end === null || confirmedStart === null ||
          start !== confirmedStart || start > Date.now() || end <= Date.now() ||
          end - start < rule.min * DAY || end - start > rule.max * DAY) {
          return result(false, "period_requires_review");
        }

        // Un evento antiguo no puede usar la fecha de cobro de otra renovacion.
        // Si existe un pago posterior o con la misma fecha, no ampliar a ciegas.
        if (purchases.some(p => {
          if (p.transaction === transaction ||
            (p.status !== "APPROVED" && p.status !== "COMPLETE")) return false;
          const date = providerDate(p.approved_date);
          return date === null || date >= start! ||
            (typeof p.recurrency_number === "number" &&
              p.recurrency_number > Number(paid.recurrency_number));
        })) return result(false, "newer_payment_review_required");

        // Si el proveedor indica mas paginas, el historial parcial no permite
        // probar que este sea el ultimo pago. Revisar en lugar de conceder acceso.
        if (obj(obj(purchasesResponse).page_info).next_page_token) {
          return result(false, "purchase_history_requires_review");
        }
      }
      // Estados adversos no requieren una suscripcion activa: solo una
      // transaccion vinculada y el mismo estado confirmado por ambas APIs.
    }

    const saved = await db.rpc("fp_hotmart_apply_lifecycle_v1", {
      p_source_event_id: sourceEventId,
      p_subscriber_code: subscriber,
      p_product_id: PRODUCT_ID,
      p_transaction_code: cancellation ? null : transaction,
      p_offer_code: cancellation ? null : offer,
      p_sale_status: saleStatus,
      p_subscription_status: subscriptionStatus,
      p_period_start: start === null ? null : new Date(start).toISOString(),
      p_period_end: end === null ? null : new Date(end).toISOString(),
    });

    if (saved.error) return result(false, "lifecycle_storage_failed", true);
    const applied = obj(saved.data);
    if (applied.ok === true && typeof applied.code === "string") {
      return result(true, applied.code);
    }
    if (applied.code === "provider_not_confirmed") {
      return result(false, "provider_not_confirmed", true);
    }
    return result(false, "lifecycle_storage_rejected");
  } catch {
    // No devolver tokens, correos ni datos brutos de ventas.
    return result(false, "lifecycle_temporarily_unavailable", true);
  }
}
