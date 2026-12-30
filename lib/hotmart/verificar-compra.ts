import "server-only";
import { createClient } from "@supabase/supabase-js";
import { hotmartGetJson } from "./servidor";

// FidelizaPRO. Verificacion inicial de compras desde la API oficial.
// No crea negocios ni cambia membresias. La activacion permanece bloqueada
// por fp_master_private.hotmart_activation_control.

const PRODUCT_ID = "9006223";
const DAY = 86_400_000;
const OFFERS = {
  bjwvxupv: { minDays: 25, maxDays: 40, recurrenceDays: [30] },
  u1lu71k6: { minDays: 350, maxDays: 400, recurrenceDays: [360, 365, 366] },
} as const;

type Dict = Record<string, unknown>;
type Verification = { ok: boolean; code: string };

function obj(value: unknown): Dict {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Dict) : {};
}

function list(value: unknown): Dict[] | null {
  const items = obj(value).items;
  return Array.isArray(items) ? items.map(obj) : null;
}

function identifier(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max
    && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
}

function email(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  return normalized.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
    ? normalized : null;
}

function providerDate(value: unknown): number | null {
  // La documentacion contiene fechas tanto de 10 como de 13 digitos.
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return null;
  if (value >= 1_000_000_000 && value <= 9_999_999_999) return value * 1000;
  if (value >= 1_000_000_000_000 && value <= 9_999_999_999_999) return value;
  return null;
}

function positivePrice(value: unknown): boolean {
  const price = obj(value);
  return typeof price.value === "number" && Number.isFinite(price.value) && price.value > 0
    && typeof price.currency_code === "string" && /^[A-Z]{3}$/.test(price.currency_code);
}

function reject(code: string): Verification {
  return { ok: false, code };
}

export async function verifyHotmartPurchase(sourceEventId: string): Promise<Verification> {
  // Exclusivamente para un controlador servidor que haya autenticado la
  // notificacion y guardado su evento. Nunca recibe datos del comprador como
  // prueba de pago; usa el evento almacenado y la respuesta oficial.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sourceEventId)) {
    return reject("invalid_source_event");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return reject("server_not_configured");

  try {
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

    const result = await db.from("payment_events")
      .select("id,provider,event,payload,transaction_id,hotmart_event_kind")
      .eq("id", sourceEventId)
      .maybeSingle();

    if (result.error) return reject("event_read_failed");
    const event = result.data;
    if (!event || event.provider !== "hotmart" || event.event !== "PURCHASE_APPROVED"
      || event.hotmart_event_kind !== "purchase_identified") {
      return reject("event_not_eligible");
    }

    const payload = obj(event.payload);
    const data = obj(payload.data);
    const purchase = obj(data.purchase);
    const product = obj(data.product);
    const subscription = obj(data.subscription);
    const transaction = purchase.transaction;
    const subscriber = obj(subscription.subscriber).code;
    const offer = obj(purchase.offer).code;
    const webhookEmail = email(obj(data.buyer).email);

    if (payload.version !== "2.0.0" || payload.event !== "PURCHASE_APPROVED"
      || String(product.id) !== PRODUCT_ID
      || (offer !== "bjwvxupv" && offer !== "u1lu71k6")
      || !identifier(transaction, 120) || !identifier(subscriber, 200)
      || !webhookEmail || (event.transaction_id != null && event.transaction_id !== transaction)) {
      return reject("event_data_mismatch");
    }

    const rules = OFFERS[offer];

    // 1. La API de ventas debe devolver la misma transaccion y oferta.
    const sales = list(await hotmartGetJson("/payments/api/v1/sales/history", {
      transaction, product_id: PRODUCT_ID, max_results: "50",
    }));
    if (!sales) return reject("invalid_sales_response");
    const exactSales = sales.filter(s => obj(s.purchase).transaction === transaction);
    if (exactSales.length !== 1) return reject("sale_not_confirmed");

    const sale = exactSales[0];
    const paid = obj(sale.purchase);
    const buyerEmail = email(obj(sale.buyer).email);
    const saleStatus = paid.status;

    if (String(obj(sale.product).id) !== PRODUCT_ID
      || obj(paid.offer).code !== offer
      || (saleStatus !== "APPROVED" && saleStatus !== "COMPLETE")
      || paid.is_subscription !== true
      || !positivePrice(paid.price)
      || !buyerEmail || buyerEmail !== webhookEmail) {
      return reject("sale_data_mismatch");
    }

    // Solo primera compra; las renovaciones y cambios de plan tendran
    // su procesador separado, sin poder crear un segundo negocio.
    if (paid.recurrency_number !== 1) return reject("renewal_requires_separate_flow");

    // 2. Suscripcion vigente e identidad ligada a la transaccion.
    const subs = list(await hotmartGetJson("/payments/api/v1/subscriptions", {
      transaction, subscriber_code: subscriber, product_id: PRODUCT_ID, max_results: "50",
    }));
    if (!subs) return reject("invalid_subscription_response");
    const exactSubs = subs.filter(s => s.subscriber_code === subscriber
      && s.transaction === transaction && String(obj(s.product).id) === PRODUCT_ID);
    if (exactSubs.length !== 1) return reject("subscription_not_confirmed");

    const sub = exactSubs[0];
    const plan = obj(sub.plan);
    const subscriberEmail = email(obj(sub.subscriber).email);
    if (sub.status !== "ACTIVE" || sub.trial !== false
      || !subscriberEmail || subscriberEmail !== buyerEmail
      || typeof plan.recurrency_period !== "number"
      || !(rules.recurrenceDays as readonly number[]).includes(plan.recurrency_period)) {
      return reject("subscription_data_mismatch");
    }

    const webhookPlanId = obj(subscription.plan).id;
    if (webhookPlanId != null && String(webhookPlanId) !== String(plan.id)) {
      return reject("subscription_plan_mismatch");
    }

    // 3. No inventar vigencia: usar fecha aprobada y siguiente cobro de API.
    // Una fecha faltante, vencida o inusual pasa a revision; nunca habilita.
    const start = providerDate(paid.approved_date);
    const end = providerDate(sub.date_next_charge);
    const now = Date.now();
    if (start === null || end === null || start > now || end <= now
      || end - start < rules.minDays * DAY || end - start > rules.maxDays * DAY) {
      return reject("period_requires_review");
    }

    // 4. Registrar prueba en el motor SQL privado. La RPC vuelve a comprobar
    // el evento original, el proveedor, la oferta y los limites del periodo.
    const saved = await db.rpc("fp_hotmart_record_verified_purchase_v1", {
      p_source_event_id: sourceEventId,
      p_transaction_code: transaction,
      p_subscriber_code: subscriber,
      p_product_id: PRODUCT_ID,
      p_offer_code: offer,
      p_buyer_email: buyerEmail,
      p_sale_status: saleStatus,
      p_subscription_status: "ACTIVE",
      p_period_start: new Date(start).toISOString(),
      p_period_end: new Date(end).toISOString(),
    });

    if (saved.error) return reject("verification_storage_failed");
    const record = obj(saved.data);
    if (record.ok === true && record.code === "verified_pending_claim") {
      return { ok: true, code: "verified_pending_claim" };
    }
    if (record.code === "already_claimed_or_conflicting") {
      return reject("already_claimed_or_conflicting");
    }
    return reject("verification_storage_rejected");
  } catch {
    // Sin tokens, PII ni mensajes brutos del proveedor en logs/respuestas.
    return reject("verification_temporarily_unavailable");
  }
}
