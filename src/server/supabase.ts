/**
 * Server-only bridge between the customer website and the shared Supabase
 * project (jeevan-rms). Uses only the publishable key plus a shared order
 * secret that is verified inside the `place_web_order` database function.
 * Every call fails soft: the website keeps working from its local data if
 * Supabase is unreachable or not configured.
 */

export interface MenuOverlayEntry {
  price: number | null; // null => printed "ON MRP"
  priceDisplay: string;
  available: boolean;
  imageUrl?: string; // only absolute URLs uploaded via the admin dashboard
}

const URL_BASE = process.env.SUPABASE_URL || "";
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY || "";
const ORDER_SECRET = process.env.SUPABASE_WEB_ORDER_SECRET || "";

export function supabaseConfigured(): boolean {
  return Boolean(URL_BASE && KEY);
}

async function sbFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    return await fetch(`${URL_BASE}${path}`, {
      ...init,
      cache: "no-store",
      signal: ctrl.signal,
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

let overlayCache: { at: number; data: Map<string, MenuOverlayEntry> } | null = null;

/** Live menu data managed from the admin dashboard, keyed by website product id. */
export async function getMenuOverlay(): Promise<Map<string, MenuOverlayEntry> | null> {
  if (!supabaseConfigured()) return null;
  if (overlayCache && Date.now() - overlayCache.at < 15_000) return overlayCache.data;
  try {
    const res = await sbFetch(
      "/rest/v1/menu_items?select=external_id,price,price_display,is_mrp,is_available,is_out_of_stock,image_url&external_id=not.is.null&limit=1000"
    );
    if (!res.ok) return overlayCache?.data ?? null;
    const rows = (await res.json()) as Array<{
      external_id: string;
      price: number | string;
      price_display: string | null;
      is_mrp: boolean;
      is_available: boolean;
      is_out_of_stock: boolean;
      image_url: string | null;
    }>;
    const map = new Map<string, MenuOverlayEntry>();
    for (const r of rows) {
      const price = r.is_mrp ? null : Number(r.price);
      map.set(r.external_id, {
        price,
        priceDisplay: r.is_mrp ? r.price_display || "ON MRP" : String(price),
        available: r.is_available && !r.is_out_of_stock,
        imageUrl: r.image_url && /^https?:\/\//.test(r.image_url) ? r.image_url : undefined,
      });
    }
    overlayCache = { at: Date.now(), data: map };
    return map;
  } catch {
    return overlayCache?.data ?? null;
  }
}

export interface MirrorOrderInput {
  externalRef: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  orderType: string;
  tableNumber: string;
  notes: string;
  paymentMethod: string;
  couponCode: string;
  discountAmount: number;
  items: Array<{ productId: string; quantity: number }>;
}

/** Copy a website order into Supabase so it shows up in the admin dashboard / Android app. */
export async function mirrorOrderToSupabase(
  o: MirrorOrderInput
): Promise<{ ok: boolean; error?: string }> {
  if (!supabaseConfigured() || !ORDER_SECRET) return { ok: false, error: "not configured" };
  try {
    const res = await sbFetch("/rest/v1/rpc/place_web_order", {
      method: "POST",
      body: JSON.stringify({
        p: {
          secret: ORDER_SECRET,
          external_ref: o.externalRef,
          order_number: o.orderNumber,
          customer_name: o.customerName,
          customer_phone: o.customerPhone,
          order_type: o.orderType,
          table_number: o.tableNumber,
          notes: o.notes,
          payment_method: o.paymentMethod,
          coupon_code: o.couponCode,
          discount_amount: o.discountAmount,
          items: o.items.map((i) => ({ external_id: i.productId, quantity: i.quantity })),
        },
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: txt.slice(0, 200) };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "network error" };
  }
}
