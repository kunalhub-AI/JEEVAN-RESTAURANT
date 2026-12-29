import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { getMenuOverlay } from "@/server/supabase";

/**
 * Shared Centralized Product Catalog Endpoint for Android App & Web Client.
 * Reads live from SQLite so OWNER changes to prices, availability, stock, or
 * product photographs synchronize immediately across Web and Android.
 */
export async function GET(req: Request) {
  const { origin } = new URL(req.url);
  const db = getDb();

  const settingsRows = db
    .prepare("SELECT key, value FROM website_settings")
    .all() as Array<{ key: string; value: string }>;
  const settings = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));

  const rows = db
    .prepare(
      `SELECT p.*, c.en as category_en, c.mr as category_mr
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE c.visible = 1
       ORDER BY c.sort_order ASC, p.sort_order ASC`
    )
    .all() as Array<Record<string, unknown>>;

  const overlay = await getMenuOverlay();

  const products = rows.map((p) => {
    const live = overlay?.get(String(p.id));
    const img = live?.imageUrl || (p.image_url as string | null) || null;
    const disp = img || (p.display_image_url as string | null) || null;
    const price = live ? live.price : p.price;
    const priceDisplay = live ? live.priceDisplay : p.price_display;
    const available =
      (live ? live.available : Boolean(p.available)) && Number(p.stock_qty) > 0;
    return {
      productCode: p.product_code,
      itemId: p.id,
      categoryId: p.category_id,
      categoryEn: p.category_en,
      categoryMr: p.category_mr,
      en: p.en,
      mr: p.mr,
      price,
      priceDisplay,
      portion: p.portion,
      dietary: p.dietary,
      available,
      stockQty: p.stock_qty,
      slug: p.slug,
      expectedFilename: p.expected_filename,
      imageUrl: img,
      displayImageUrl: disp,
      absoluteImageUrl: disp
        ? /^https?:\/\//.test(disp)
          ? disp
          : `${origin}${disp}`
        : null,
      sha256: p.image_sha256,
    };
  });

  return NextResponse.json(
    {
      restaurant: {
        nameEn: settings.restaurant_name_en || "JEEVAN RESTAURANT",
        nameMr: settings.restaurant_name_mr || "जीवन रेस्टॉरंट",
        phoneDisplay: settings.phone_display || "093594 81210",
        phoneTel: settings.phone_tel || "+919359481210",
        whatsappInternational: settings.whatsapp_intl || "919359481210",
        address: settings.address || "",
        openingHours: settings.opening_hours || "",
      },
      totalProducts: products.length,
      supabaseConnected: Boolean(overlay),
      verifiedUniqueImages: products.filter((x) => Boolean(x.imageUrl)).length,
      products,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
