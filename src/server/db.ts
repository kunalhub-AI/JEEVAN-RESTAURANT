import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.JEEVAN_DB_PATH || path.join(DATA_DIR, "jeevan-enterprise.sqlite");

declare global {
  // eslint-disable-next-line no-var
  var __jeevanSqliteDb: DatabaseSync | undefined;
}

function initializeSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK (role IN ('OWNER', 'CUSTOMER')),
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      phone TEXT,
      name TEXT NOT NULL,
      address TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED')),
      mfa_enabled INTEGER NOT NULL DEFAULT 0,
      mfa_secret TEXT,
      recovery_token_hash TEXT,
      recovery_expires_at INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    -- Enforce AT MOST ONE OWNER account at the database constraint level
    CREATE UNIQUE INDEX IF NOT EXISTS idx_single_owner ON users(role) WHERE role = 'OWNER';
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('OWNER', 'CUSTOMER')),
      csrf_token TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      remember_me INTEGER NOT NULL DEFAULT 0,
      expires_at INTEGER NOT NULL,
      revoked_at INTEGER,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      attempts INTEGER NOT NULL DEFAULT 0,
      window_start INTEGER NOT NULL,
      locked_until INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      sort_order INTEGER NOT NULL DEFAULT 0,
      en TEXT NOT NULL,
      mr TEXT NOT NULL,
      description_en TEXT NOT NULL DEFAULT '',
      description_mr TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      visible INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      product_code TEXT NOT NULL UNIQUE,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      en TEXT NOT NULL,
      mr TEXT NOT NULL,
      price REAL,
      price_display TEXT NOT NULL,
      portion TEXT,
      dietary TEXT NOT NULL DEFAULT 'VEG' CHECK (dietary IN ('VEG', 'NON_VEG')),
      description_en TEXT NOT NULL DEFAULT '',
      description_mr TEXT NOT NULL DEFAULT '',
      variants_json TEXT NOT NULL DEFAULT '[]',
      slug TEXT NOT NULL UNIQUE,
      expected_filename TEXT NOT NULL UNIQUE,
      image_url TEXT,
      display_image_url TEXT,
      image_sha256 TEXT,
      available INTEGER NOT NULL DEFAULT 1,
      stock_qty INTEGER NOT NULL DEFAULT 50,
      low_stock_threshold INTEGER NOT NULL DEFAULT 10,
      verification_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_available ON products(available);

    CREATE TABLE IF NOT EXISTS inventory_logs (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      delta INTEGER NOT NULL,
      previous_qty INTEGER NOT NULL,
      new_qty INTEGER NOT NULL,
      reason TEXT NOT NULL,
      actor_user_id TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS table_qrs (
      id TEXT PRIMARY KEY,
      table_number TEXT NOT NULL UNIQUE,
      qr_token TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 4,
      is_active INTEGER NOT NULL DEFAULT 1,
      scans_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS offers (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      title_en TEXT NOT NULL,
      title_mr TEXT NOT NULL DEFAULT '',
      discount_type TEXT NOT NULL CHECK (discount_type IN ('PERCENT', 'FLAT')),
      discount_value REAL NOT NULL CHECK (discount_value > 0),
      min_order_amount REAL NOT NULL DEFAULT 0,
      max_discount_amount REAL,
      is_active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      source TEXT NOT NULL CHECK (source IN ('ONLINE', 'QR_TABLE', 'POS', 'ANDROID')),
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL DEFAULT '',
      customer_email TEXT NOT NULL DEFAULT '',
      delivery_address TEXT NOT NULL DEFAULT '',
      table_number TEXT NOT NULL DEFAULT '',
      qr_token TEXT,
      order_type TEXT NOT NULL CHECK (order_type IN ('DINE_IN', 'TAKEAWAY', 'DELIVERY')),
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'REJECTED', 'CANCELLED')),
      kitchen_status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (kitchen_status IN ('QUEUED', 'IN_KITCHEN', 'READY', 'SERVED')),
      subtotal REAL NOT NULL CHECK (subtotal >= 0),
      discount_amount REAL NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
      coupon_code TEXT,
      tax_amount REAL NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
      total_amount REAL NOT NULL CHECK (total_amount >= 0),
      has_mrp_items INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL CHECK (payment_method IN ('PAY_AT_COUNTER', 'UPI_QR', 'RAZORPAY', 'CASH', 'CARD_POS')),
      payment_status TEXT NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PENDING_VERIFICATION', 'PAID', 'REFUNDED', 'FAILED')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      en TEXT NOT NULL,
      mr TEXT NOT NULL,
      price REAL,
      price_display TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      line_total REAL NOT NULL CHECK (line_total >= 0),
      variant TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      idempotency_key TEXT NOT NULL UNIQUE,
      provider TEXT NOT NULL CHECK (provider IN ('RAZORPAY', 'CASH_POS', 'UPI_VERIFIED', 'PAY_AT_RESTAURANT')),
      provider_order_id TEXT,
      provider_payment_id TEXT UNIQUE,
      amount REAL NOT NULL CHECK (amount >= 0),
      status TEXT NOT NULL CHECK (status IN ('CREATED', 'CAPTURED', 'FAILED', 'REFUNDED')),
      refund_reason TEXT,
      verified_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      reservation_code TEXT NOT NULL UNIQUE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      party_size INTEGER NOT NULL CHECK (party_size >= 1 AND party_size <= 50),
      reservation_date TEXT NOT NULL,
      reservation_time TEXT NOT NULL,
      special_requests TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      shift TEXT NOT NULL DEFAULT 'Full Day',
      salary_note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ON_LEAVE', 'INACTIVE')),
      joined_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL CHECK (amount > 0),
      expense_date TEXT NOT NULL,
      payment_mode TEXT NOT NULL DEFAULT 'CASH',
      notes TEXT NOT NULL DEFAULT '',
      recorded_by TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS website_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
  `);
}

function seedFromOriginalMenu(db: DatabaseSync) {
  const existingCount = db
    .prepare("SELECT COUNT(*) as cnt FROM products")
    .get() as { cnt: number };

  if (existingCount.cnt > 0) return;

  const menuPath = path.join(process.cwd(), "src", "data", "menu.json");
  const manifestPath = path.join(
    process.cwd(),
    "src",
    "data",
    "verifiedWebpManifest.json"
  );

  const menu = JSON.parse(fs.readFileSync(menuPath, "utf8"));
  const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
    : { products: [] };

  const manifestByItemId = new Map<string, Record<string, unknown>>(
    (manifest.products || []).map((p: Record<string, unknown>) => [
      String(p.itemId),
      p,
    ])
  );

  const now = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE TRANSACTION");
  try {
    const insertCat = db.prepare(`
      INSERT INTO categories (id, sort_order, en, mr, description_en, description_mr, featured, visible, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    const insertProd = db.prepare(`
      INSERT INTO products (
        id, product_code, category_id, sort_order, en, mr, price, price_display,
        portion, dietary, description_en, description_mr, variants_json, slug,
        expected_filename, image_url, display_image_url, image_sha256,
        available, stock_qty, low_stock_threshold, verification_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'VEG', ?, ?, '[]', ?, ?, ?, ?, ?, 1, 50, 10, ?, ?, ?)
    `);

    let globalIdx = 1;
    menu.categories.forEach((cat: Record<string, unknown>, catIdx: number) => {
      insertCat.run(
        String(cat.id),
        catIdx + 1,
        String(cat.en),
        String(cat.mr),
        String(cat.descriptionEn || ""),
        String(cat.descriptionMr || ""),
        cat.featured ? 1 : 0,
        now,
        now
      );

      const items = (cat.items as Array<Record<string, unknown>>) || [];
      items.forEach((item, itemIdx) => {
        const mRec = manifestByItemId.get(String(item.id));
        const productCode =
          (mRec?.productCode as string) ||
          `product-${String(globalIdx).padStart(3, "0")}`;
        const slug =
          (mRec?.slug as string) ||
          String(item.en)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
        const expectedFilename =
          (mRec?.expectedFilename as string) || `${slug}.webp`;

        insertProd.run(
          String(item.id),
          productCode,
          String(cat.id),
          itemIdx + 1,
          String(item.en),
          String(item.mr),
          item.price === null || item.price === undefined
            ? null
            : Number(item.price),
          String(item.priceDisplay),
          item.portion ? String(item.portion) : null,
          String(cat.descriptionEn || ""),
          String(cat.descriptionMr || ""),
          slug,
          expectedFilename,
          mRec?.imageUrl ? String(mRec.imageUrl) : null,
          mRec?.displayImageUrl ? String(mRec.displayImageUrl) : null,
          mRec?.sha256 ? String(mRec.sha256) : null,
          item.verificationNote ? String(item.verificationNote) : null,
          now,
          now
        );
        globalIdx++;
      });
    });

    // Seed default Table QR tokens (Tables 1..10) with opaque non-guessable tokens
    const insertQr = db.prepare(`
      INSERT INTO table_qrs (id, table_number, qr_token, label, capacity, is_active, scans_count, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?)
    `);
    for (let t = 1; t <= 10; t++) {
      const token = `jvn_tbl_${t}_${crypto.randomBytes(8).toString("hex")}`;
      insertQr.run(
        `qr-${t}`,
        `Table ${t}`,
        token,
        `Dining Table ${t}`,
        t <= 6 ? 4 : 6,
        now,
        now
      );
    }

    // Seed default Website Settings from original restaurant data
    const defaultSettings: Record<string, string> = {
      restaurant_name_en: String(menu.restaurant.nameEn),
      restaurant_name_mr: String(menu.restaurant.nameMr),
      phone_display: String(menu.restaurant.phoneDisplay),
      phone_tel: String(menu.restaurant.phoneTel),
      whatsapp_intl: String(menu.restaurant.whatsappInternational),
      tagline_en: "Pure Veg • Authentic Maharashtrian, Punjabi & Indo-Chinese Cuisine",
      tagline_mr: "शुद्ध शाकाहारी • अस्सल महाराष्ट्रीयन, पंजाबी आणि चायनीज चव",
      announcement_en: "Welcome to Jeevan Restaurant — Scan Table QR or Order Online!",
      announcement_mr: "जीवन रेस्टॉरंटमध्ये आपले स्वागत आहे — क्यूआर स्कॅन करा किंवा ऑनलाइन ऑर्डर करा!",
      about_en:
        "Jeevan Restaurant brings together authentic homestyle Maharashtrian specialties, royal North Indian Punjabi paneer curries, freshly baked tandoori breads, and crisp Indo-Chinese favourites prepared fresh in a 100% pure vegetarian kitchen.",
      about_mr:
        "जीवन रेस्टॉरंटमध्ये अस्सल घरगुती महाराष्ट्रीयन पदार्थ, रॉयल पंजाबी पनीर डिशेस, गरमागरम रोटी-पराठा आणि कुरकुरीत चायनीज स्टार्टर्स १००% शुद्ध शाकाहारी स्वयंपाकघरात ताजे तयार केले जातात.",
      address: "",
      opening_hours: "",
      google_maps_url: "",
      instagram_url: "",
      facebook_url: "",
      menu_visible: "true",
      online_ordering_enabled: "true",
      reservations_enabled: "true",
    };

    const insertSetting = db.prepare(`
      INSERT INTO website_settings (key, value, updated_at) VALUES (?, ?, ?)
    `);
    for (const [k, v] of Object.entries(defaultSettings)) {
      insertSetting.run(k, v, now);
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getDb(): DatabaseSync {
  if (!global.__jeevanSqliteDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    initializeSchema(db);
    seedFromOriginalMenu(db);
    global.__jeevanSqliteDb = db;
  }
  return global.__jeevanSqliteDb;
}

export function getDbPath(): string {
  return DB_PATH;
}

export function withTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE TRANSACTION");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
