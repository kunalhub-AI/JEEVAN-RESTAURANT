import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { getMenuOverlay } from "@/server/supabase";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const qrToken = searchParams.get("qr")?.trim() || "";
  const db = getDb();

  const settingsRows = db
    .prepare("SELECT key, value FROM website_settings")
    .all() as Array<{ key: string; value: string }>;
  const settings = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));

  const catRows = db
    .prepare(
      "SELECT * FROM categories WHERE visible = 1 ORDER BY sort_order ASC"
    )
    .all() as Array<Record<string, unknown>>;

  const prodRows = db
    .prepare("SELECT * FROM products ORDER BY sort_order ASC")
    .all() as Array<Record<string, unknown>>;

  const overlay = await getMenuOverlay();

  const categories = catRows.map((c) => ({
    id: String(c.id),
    en: String(c.en),
    mr: String(c.mr),
    descriptionEn: String(c.description_en || ""),
    descriptionMr: String(c.description_mr || ""),
    featured: Boolean(c.featured),
    items: prodRows
      .filter((p) => p.category_id === c.id)
      .map((p) => {
        // Live price / availability / photo managed from the Supabase admin dashboard
        const live = overlay?.get(String(p.id));
        const price = live ? live.price : p.price === null ? null : Number(p.price);
        return {
        id: String(p.id),
        productCode: String(p.product_code),
        en: String(p.en),
        mr: String(p.mr),
        price,
        priceDisplay: live ? live.priceDisplay : String(p.price_display),
        portion: (p.portion as "FULL" | "HALF" | undefined) || undefined,
        dietary: p.dietary === "NON_VEG" ? "non-veg" : "veg",
        available:
          (live ? live.available : Boolean(p.available)) && Number(p.stock_qty) > 0,
        stockQty: Number(p.stock_qty),
        customImage:
          live?.imageUrl ||
          (p.image_url as string | null) ||
          (p.display_image_url as string | null) ||
          undefined,
        customDescriptionEn: (p.description_en as string) || undefined,
        customDescriptionMr: (p.description_mr as string) || undefined,
        variants: JSON.parse(String(p.variants_json || "[]")),
        };
      }),
  }));

  const activeOffers = db
    .prepare(
      `SELECT code, title_en, title_mr, discount_type, discount_value, min_order_amount
       FROM offers
       WHERE is_active = 1 AND (expires_at IS NULL OR expires_at = '' OR expires_at > ?)`
    )
    .all(new Date().toISOString());

  let validatedTable: { tableNumber: string; label: string; qrToken: string } | null =
    null;
  if (qrToken) {
    const qrRow = db
      .prepare(
        "SELECT id, table_number, label, qr_token FROM table_qrs WHERE qr_token = ? AND is_active = 1"
      )
      .get(qrToken) as
      | { id: string; table_number: string; label: string; qr_token: string }
      | undefined;
    if (qrRow) {
      db.prepare(
        "UPDATE table_qrs SET scans_count = scans_count + 1 WHERE id = ?"
      ).run(qrRow.id);
      validatedTable = {
        tableNumber: qrRow.table_number,
        label: qrRow.label,
        qrToken: qrRow.qr_token,
      };
    }
  }

  return NextResponse.json({
    supabaseConnected: Boolean(overlay),
    settings,
    categories,
    offers: activeOffers,
    validatedTable,
  });
}

export async function POST(req: Request) {
  // Validate promo/offer code server-side
  try {
    const body = await req.json();
    const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
    const subtotal = Number(body?.subtotal || 0);
    if (!code) {
      return NextResponse.json({ valid: false, error: "Enter a coupon code." }, { status: 400 });
    }
    const db = getDb();
    const offer = db
      .prepare(
        `SELECT * FROM offers WHERE UPPER(code) = ? AND is_active = 1`
      )
      .get(code) as Record<string, unknown> | undefined;

    if (!offer) {
      return NextResponse.json(
        { valid: false, error: "Invalid or inactive offer code." },
        { status: 404 }
      );
    }
    if (offer.expires_at && String(offer.expires_at) < new Date().toISOString()) {
      return NextResponse.json(
        { valid: false, error: "This offer code has expired." },
        { status: 400 }
      );
    }
    const minAmt = Number(offer.min_order_amount || 0);
    if (subtotal < minAmt) {
      return NextResponse.json(
        {
          valid: false,
          error: `Minimum order of ₹${minAmt} required for ${code}.`,
        },
        { status: 400 }
      );
    }
    let discount =
      offer.discount_type === "PERCENT"
        ? Math.round((subtotal * Number(offer.discount_value)) / 100)
        : Number(offer.discount_value);
    if (offer.max_discount_amount) {
      discount = Math.min(discount, Number(offer.max_discount_amount));
    }
    discount = Math.min(discount, subtotal);

    return NextResponse.json({
      valid: true,
      code: String(offer.code),
      titleEn: String(offer.title_en),
      discountAmount: discount,
    });
  } catch {
    return NextResponse.json({ valid: false, error: "Invalid request." }, { status: 400 });
  }
}
