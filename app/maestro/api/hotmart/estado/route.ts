import { NextResponse } from "next/server";
import { createMasterServerClient } from "@/lib/maestro/supabase-servidor";
import { HotmartApiError, hotmartGetJson } from "@/lib/hotmart/servidor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRODUCT_ID = "9006223";
const EXPECTED = [
  { plan: "monthly", code: "bjwvxupv", value: 17, periodicity: "MONTHLY" },
  { plan: "annual", code: "u1lu71k6", value: 149, periodicity: "ANNUAL" },
] as const;

const headers = { "Cache-Control": "private, no-store, max-age=0" };

function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers });
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function items(value: unknown): Record<string, unknown>[] {
  const list = object(value)?.items;
  if (!Array.isArray(list)) throw new HotmartApiError("api_invalid_response");
  return list.map(object).filter((x): x is Record<string, unknown> => x !== null);
}

export async function GET() {
  // Proteccion independiente del panel: utiliza sesion maestra y la RPC
  // existente que exige propietario autorizado y autenticacion de dos pasos.
  try {
    const supabase = await createMasterServerClient();
    const auth = await supabase.auth.getUser();
    if (auth.error || !auth.data.user) return reply({ ok: false, code: "unauthorized" }, 401);
    const access = await supabase.rpc("fp_master_plan_prices_overview_v1");
    if (access.error || !access.data || access.data.owner_id !== auth.data.user.id) {
      return reply({ ok: false, code: "forbidden" }, 403);
    }
  } catch {
    return reply({ ok: false, code: "forbidden" }, 403);
  }

  let stage = "products";
  let apiConnected = false;
  try {
    const productResult = await hotmartGetJson("/products/api/v1/products", {
      id: PRODUCT_ID, max_results: "50",
    });
    apiConnected = true;

    const product = items(productResult).find((p) => String(p.id) === PRODUCT_ID);
    if (!product) {
      return reply({
        ok: false, api_connected: true, product_found: false,
        code: "product_not_returned", product_id: PRODUCT_ID,
      }, 404);
    }

    const ucode = product.ucode;
    if (typeof ucode !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ucode)) {
      return reply({ ok: false, api_connected: true, product_found: true, code: "product_identifier_unavailable" }, 502);
    }

    stage = "plans";
    const plansResult = await hotmartGetJson("/products/api/v1/products/" + ucode + "/plans", {
      max_results: "50",
    });
    const list = items(plansResult);
    const plans = EXPECTED.map((expected) => {
      const matched = list.filter((p) => p.code === expected.code);
      const plan = matched.length === 1 ? matched[0] : null;
      const price = object(plan?.price);
      const periodicity = typeof plan?.periodicity === "string" ? plan.periodicity : null;
      const value = typeof price?.value === "number" && Number.isFinite(price.value) ? price.value : null;
      const currency = typeof price?.currency_code === "string" ? price.currency_code : null;
      const periodMatches = periodicity === expected.periodicity;

      return {
        plan: expected.plan,
        code: expected.code,
        found: !!plan,
        name: typeof plan?.name === "string" ? plan.name : null,
        price: value,
        currency,
        periodicity,
        matches: !!plan && value === expected.value && currency === "USD" && periodMatches,
      };
    });

    const allMatch = plans.every((plan) => plan.matches);
    return reply({
      ok: allMatch && product.is_subscription === true,
      api_connected: true,
      product_found: true,
      product: {
        id: PRODUCT_ID,
        name: typeof product.name === "string" ? product.name : null,
        status: typeof product.status === "string" ? product.status : null,
        is_subscription: product.is_subscription === true,
      },
      plans,
      prices_and_periods_match: allMatch,
      scope: "read_only_no_sales_or_membership_changes",
    });
  } catch (error) {
    const known = error instanceof HotmartApiError;
    return reply({
      ok: false,
      api_connected: apiConnected,
      stage,
      code: known ? error.code : "service_unavailable",
      provider_status: known ? error.status ?? null : null,
    }, 502);
  }
}
