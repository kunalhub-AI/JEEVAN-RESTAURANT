import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, withTransaction } from "@/server/db";
import {
  createEncryptedBackup,
  getAuthenticatedSession,
  getClientIp,
  listEncryptedBackups,
  sanitizeText,
  validateEmail,
  validatePhone,
  verifyCsrf,
  verifyEncryptedBackupIntegrity,
  writeAuditLog,
} from "@/server/security";

export async function GET(req: Request) {
  const session = await getAuthenticatedSession("OWNER");
  if (!session) {
    return NextResponse.json(
      { error: "Owner authorization required." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const moduleName = searchParams.get("module") || "overview";
  const db = getDb();

  if (moduleName === "overview" || moduleName === "analytics") {
    const todayPrefix = new Date().toISOString().slice(0, 10);

    const totals = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN status NOT IN ('CANCELLED','REJECTED') THEN total_amount ELSE 0 END), 0) as totalRevenue,
           COALESCE(SUM(CASE WHEN status NOT IN ('CANCELLED','REJECTED') AND substr(created_at,1,10) = ? THEN total_amount ELSE 0 END), 0) as todaySales,
           COUNT(*) as totalOrders,
           SUM(CASE WHEN status IN ('PENDING','ACCEPTED','PREPARING','READY') THEN 1 ELSE 0 END) as pendingOrders,
           SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completedOrders,
           SUM(CASE WHEN status IN ('CANCELLED','REJECTED') THEN 1 ELSE 0 END) as cancelledOrders
         FROM orders`
      )
      .get(todayPrefix) as Record<string, number>;

    const customerCount = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'CUSTOMER'")
        .get() as { cnt: number }
    ).cnt;

    const popularProducts = db
      .prepare(
        `SELECT oi.product_id, oi.en, oi.mr, SUM(oi.quantity) as totalQty, SUM(oi.line_total) as totalSales
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE o.status NOT IN ('CANCELLED','REJECTED')
         GROUP BY oi.product_id, oi.en, oi.mr
         ORDER BY totalQty DESC
         LIMIT 8`
      )
      .all();

    const lowStock = db
      .prepare(
        `SELECT id, product_code, en, mr, stock_qty, low_stock_threshold
         FROM products
         WHERE stock_qty <= low_stock_threshold
         ORDER BY stock_qty ASC
         LIMIT 20`
      )
      .all();

    const recentTransactions = db
      .prepare(
        `SELECT p.*, o.order_number, o.customer_name
         FROM payments p
         JOIN orders o ON o.id = p.order_id
         ORDER BY p.created_at DESC
         LIMIT 12`
      )
      .all();

    const dailySeries = db
      .prepare(
        `SELECT substr(created_at, 1, 10) as period,
                COUNT(*) as ordersCount,
                COALESCE(SUM(CASE WHEN status NOT IN ('CANCELLED','REJECTED') THEN total_amount ELSE 0 END), 0) as revenue
         FROM orders
         GROUP BY substr(created_at, 1, 10)
         ORDER BY period DESC
         LIMIT 30`
      )
      .all();

    const monthlySeries = db
      .prepare(
        `SELECT substr(created_at, 1, 7) as period,
                COUNT(*) as ordersCount,
                COALESCE(SUM(CASE WHEN status NOT IN ('CANCELLED','REJECTED') THEN total_amount ELSE 0 END), 0) as revenue
         FROM orders
         GROUP BY substr(created_at, 1, 7)
         ORDER BY period DESC
         LIMIT 12`
      )
      .all();

    const yearlySeries = db
      .prepare(
        `SELECT substr(created_at, 1, 4) as period,
                COUNT(*) as ordersCount,
                COALESCE(SUM(CASE WHEN status NOT IN ('CANCELLED','REJECTED') THEN total_amount ELSE 0 END), 0) as revenue
         FROM orders
         GROUP BY substr(created_at, 1, 4)
         ORDER BY period DESC
         LIMIT 5`
      )
      .all();

    const expensesTotal = (
      db
        .prepare("SELECT COALESCE(SUM(amount), 0) as total FROM expenses")
        .get() as { total: number }
    ).total;

    return NextResponse.json({
      metrics: {
        ...totals,
        totalCustomers: customerCount,
        totalExpenses: expensesTotal,
      },
      popularProducts,
      lowStock,
      recentTransactions,
      dailySeries,
      monthlySeries,
      yearlySeries,
    });
  }

  if (moduleName === "orders" || moduleName === "kds") {
    const orders = db
      .prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 300")
      .all() as Array<Record<string, unknown>>;
    const getItems = db.prepare("SELECT * FROM order_items WHERE order_id = ?");
    return NextResponse.json({
      orders: orders.map((o) => ({
        ...o,
        items: getItems.all(String(o.id)),
      })),
    });
  }

  if (moduleName === "menu" || moduleName === "products" || moduleName === "photos") {
    const categories = db
      .prepare("SELECT * FROM categories ORDER BY sort_order ASC")
      .all();
    const products = db
      .prepare(
        `SELECT p.*, c.en as category_en, c.mr as category_mr
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ORDER BY c.sort_order ASC, p.sort_order ASC`
      )
      .all();

    // Physical disk image scan
    const imgDir = path.join(process.cwd(), "public", "images");
    const diskWebps = fs.existsSync(imgDir)
      ? fs.readdirSync(imgDir).filter((f) => f.endsWith(".webp"))
      : [];

    return NextResponse.json({
      categories,
      products,
      photoAudit: {
        totalProductsInDb: products.length,
        totalWebpFilesOnDisk: diskWebps.length,
        verifiedUniqueMatched: (products as Array<Record<string, unknown>>).filter(
          (p) => Boolean(p.image_url)
        ).length,
        missingUniquePhotos: (products as Array<Record<string, unknown>>).filter(
          (p) => !p.image_url
        ).length,
      },
    });
  }

  if (moduleName === "inventory") {
    const products = db
      .prepare(
        `SELECT p.id, p.product_code, p.en, p.mr, p.stock_qty, p.low_stock_threshold, p.available, c.en as category_en
         FROM products p
         JOIN categories c ON c.id = p.category_id
         ORDER BY p.stock_qty ASC, p.product_code ASC`
      )
      .all();
    const logs = db
      .prepare(
        `SELECT l.*, p.en as product_en, p.product_code
         FROM inventory_logs l
         JOIN products p ON p.id = l.product_id
         ORDER BY l.created_at DESC
         LIMIT 100`
      )
      .all();
    return NextResponse.json({ products, logs });
  }

  if (moduleName === "customers") {
    const customers = db
      .prepare(
        `SELECT u.id, u.email, u.phone, u.name, u.address, u.status, u.created_at,
                COUNT(o.id) as orderCount,
                COALESCE(SUM(CASE WHEN o.status NOT IN ('CANCELLED','REJECTED') THEN o.total_amount ELSE 0 END), 0) as totalSpent
         FROM users u
         LEFT JOIN orders o ON o.user_id = u.id
         WHERE u.role = 'CUSTOMER'
         GROUP BY u.id
         ORDER BY u.created_at DESC`
      )
      .all();
    return NextResponse.json({ customers });
  }

  if (moduleName === "payments") {
    const payments = db
      .prepare(
        `SELECT p.*, o.order_number, o.customer_name, o.payment_method, o.status as order_status
         FROM payments p
         JOIN orders o ON o.id = p.order_id
         ORDER BY p.created_at DESC
         LIMIT 250`
      )
      .all();
    return NextResponse.json({ payments });
  }

  if (moduleName === "reservations") {
    const reservations = db
      .prepare(
        "SELECT * FROM reservations ORDER BY reservation_date DESC, reservation_time DESC LIMIT 200"
      )
      .all();
    return NextResponse.json({ reservations });
  }

  if (moduleName === "staff") {
    const staff = db
      .prepare("SELECT * FROM staff ORDER BY created_at DESC")
      .all();
    return NextResponse.json({ staff });
  }

  if (moduleName === "qrs") {
    const qrs = db
      .prepare("SELECT * FROM table_qrs ORDER BY table_number ASC")
      .all();
    return NextResponse.json({ qrs });
  }

  if (moduleName === "website") {
    const rows = db
      .prepare("SELECT key, value FROM website_settings")
      .all() as Array<{ key: string; value: string }>;
    return NextResponse.json({
      settings: Object.fromEntries(rows.map((r) => [r.key, r.value])),
    });
  }

  if (moduleName === "offers") {
    const offers = db
      .prepare("SELECT * FROM offers ORDER BY created_at DESC")
      .all();
    return NextResponse.json({ offers });
  }

  if (moduleName === "expenses") {
    const expenses = db
      .prepare("SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC")
      .all();
    return NextResponse.json({ expenses });
  }

  if (moduleName === "backups") {
    return NextResponse.json({ backups: listEncryptedBackups() });
  }

  if (moduleName === "security") {
    const logs = db
      .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 150")
      .all();
    const sessions = db
      .prepare(
        `SELECT id, role, ip_address, user_agent, remember_me, expires_at, revoked_at, created_at
         FROM sessions
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 20`
      )
      .all(session.userId);
    return NextResponse.json({ logs, sessions });
  }

  return NextResponse.json({ error: "Unknown module." }, { status: 400 });
}

export async function POST(req: Request) {
  const session = await getAuthenticatedSession("OWNER");
  if (!session) {
    return NextResponse.json(
      { error: "Owner authentication required." },
      { status: 403 }
    );
  }
  if (!verifyCsrf(req, session)) {
    return NextResponse.json(
      { error: "Invalid CSRF token." },
      { status: 403 }
    );
  }

  const ip = getClientIp(req);
  const db = getDb();
  const now = new Date().toISOString();

  try {
    const body = await req.json();
    const action = String(body?.action || "");

    /* -------- ORDER & KDS STATUS UPDATES -------- */
    if (action === "update_order_status") {
      const orderId = sanitizeText(body?.orderId, 80);
      const status = String(body?.status || "").toUpperCase();
      const allowed = [
        "PENDING",
        "ACCEPTED",
        "PREPARING",
        "READY",
        "COMPLETED",
        "REJECTED",
        "CANCELLED",
      ];
      if (!orderId || !allowed.includes(status)) {
        return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
      }
      const kitchenMap: Record<string, string> = {
        PENDING: "QUEUED",
        ACCEPTED: "QUEUED",
        PREPARING: "IN_KITCHEN",
        READY: "READY",
        COMPLETED: "SERVED",
        REJECTED: "SERVED",
        CANCELLED: "SERVED",
      };
      db.prepare(
        "UPDATE orders SET status = ?, kitchen_status = ?, updated_at = ? WHERE id = ?"
      ).run(status, kitchenMap[status], now, orderId);

      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "ORDER_STATUS_UPDATED",
        targetType: "ORDER",
        targetId: orderId,
        ipAddress: ip,
        metadata: { status },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "update_kds_status") {
      const orderId = sanitizeText(body?.orderId, 80);
      const kStatus = String(body?.kitchenStatus || "").toUpperCase();
      if (!["QUEUED", "IN_KITCHEN", "READY", "SERVED"].includes(kStatus)) {
        return NextResponse.json({ error: "Invalid kitchen status." }, { status: 400 });
      }
      const orderStatusMap: Record<string, string> = {
        QUEUED: "ACCEPTED",
        IN_KITCHEN: "PREPARING",
        READY: "READY",
        SERVED: "COMPLETED",
      };
      db.prepare(
        "UPDATE orders SET kitchen_status = ?, status = ?, updated_at = ? WHERE id = ?"
      ).run(kStatus, orderStatusMap[kStatus], now, orderId);

      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "KDS_STATUS_UPDATED",
        targetType: "ORDER",
        targetId: orderId,
        ipAddress: ip,
        metadata: { kitchenStatus: kStatus },
      });
      return NextResponse.json({ ok: true });
    }

    /* -------- PRODUCT & CATEGORY MANAGEMENT -------- */
    if (action === "save_product") {
      const isEdit = Boolean(body?.id);
      const categoryId = sanitizeText(body?.categoryId, 60);
      const en = sanitizeText(body?.en, 120);
      const mr = sanitizeText(body?.mr, 120);
      const isMrp = Boolean(body?.isMrp);
      const numericPrice = isMrp ? null : Number(body?.price);
      if (!categoryId || !en || !mr || (!isMrp && (Number.isNaN(numericPrice) || numericPrice! <= 0))) {
        return NextResponse.json({ error: "Valid category, names, and price required." }, { status: 400 });
      }
      const priceDisplay = isMrp ? "ON MRP" : String(numericPrice);
      const portion = ["FULL", "HALF"].includes(String(body?.portion || ""))
        ? String(body.portion)
        : null;
      const dietary = body?.dietary === "NON_VEG" ? "NON_VEG" : "VEG";
      const available = body?.available === false ? 0 : 1;
      const descEn = sanitizeText(body?.descriptionEn, 300);
      const descMr = sanitizeText(body?.descriptionMr, 300);
      const variantsJson = JSON.stringify(
        Array.isArray(body?.variants) ? body.variants.slice(0, 10) : []
      );

      if (isEdit) {
        const pid = sanitizeText(body.id, 80);
        db.prepare(
          `UPDATE products
           SET category_id = ?, en = ?, mr = ?, price = ?, price_display = ?,
               portion = ?, dietary = ?, available = ?, description_en = ?,
               description_mr = ?, variants_json = ?, updated_at = ?
           WHERE id = ?`
        ).run(
          categoryId,
          en,
          mr,
          numericPrice,
          priceDisplay,
          portion,
          dietary,
          available,
          descEn,
          descMr,
          variantsJson,
          now,
          pid
        );
        writeAuditLog({
          actorUserId: session.userId,
          actorRole: "OWNER",
          action: "PRODUCT_UPDATED",
          targetType: "PRODUCT",
          targetId: pid,
          ipAddress: ip,
          metadata: { en, priceDisplay, available },
        });
      } else {
        const cnt = (
          db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number }
        ).c;
        const pid = `prod_${crypto.randomUUID().slice(0, 8)}`;
        const pCode = `product-${String(cnt + 1).padStart(3, "0")}`;
        const baseSlug = en
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        const slug = `${baseSlug}-${cnt + 1}`;
        db.prepare(
          `INSERT INTO products (
            id, product_code, category_id, sort_order, en, mr, price, price_display,
            portion, dietary, description_en, description_mr, variants_json, slug,
            expected_filename, available, stock_qty, low_stock_threshold, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 50, 10, ?, ?)`
        ).run(
          pid,
          pCode,
          categoryId,
          cnt + 1,
          en,
          mr,
          numericPrice,
          priceDisplay,
          portion,
          dietary,
          descEn,
          descMr,
          variantsJson,
          slug,
          `${slug}.webp`,
          available,
          now,
          now
        );
        writeAuditLog({
          actorUserId: session.userId,
          actorRole: "OWNER",
          action: "PRODUCT_ADDED",
          targetType: "PRODUCT",
          targetId: pid,
          ipAddress: ip,
          metadata: { en, priceDisplay },
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_product") {
      const pid = sanitizeText(body?.id, 80);
      db.prepare("DELETE FROM products WHERE id = ?").run(pid);
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "PRODUCT_DELETED",
        targetType: "PRODUCT",
        targetId: pid,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "save_category") {
      const en = sanitizeText(body?.en, 80).toUpperCase();
      const mr = sanitizeText(body?.mr, 80);
      const descEn = sanitizeText(body?.descriptionEn, 200);
      const descMr = sanitizeText(body?.descriptionMr, 200);
      if (!en || !mr) {
        return NextResponse.json({ error: "Category names required." }, { status: 400 });
      }
      const cid =
        sanitizeText(body?.id, 60) ||
        `${en.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;
      const cnt = (
        db.prepare("SELECT COUNT(*) as c FROM categories").get() as { c: number }
      ).c;

      db.prepare(
        `INSERT INTO categories (id, sort_order, en, mr, description_en, description_mr, featured, visible, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
         ON CONFLICT(id) DO UPDATE SET en=excluded.en, mr=excluded.mr, description_en=excluded.description_en, description_mr=excluded.description_mr, updated_at=excluded.updated_at`
      ).run(cid, cnt + 1, en, mr, descEn, descMr, body?.featured ? 1 : 0, now, now);

      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "CATEGORY_SAVED",
        targetType: "CATEGORY",
        targetId: cid,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    /* -------- INVENTORY STOCK ADJUSTMENT -------- */
    if (action === "adjust_inventory") {
      const pid = sanitizeText(body?.productId, 80);
      const newQty = Math.max(0, Math.floor(Number(body?.newQty || 0)));
      const threshold = Math.max(0, Math.floor(Number(body?.lowStockThreshold ?? 10)));
      const reason = sanitizeText(body?.reason, 120) || "Manual stock update";

      withTransaction((tx) => {
        const prod = tx
          .prepare("SELECT stock_qty FROM products WHERE id = ?")
          .get(pid) as { stock_qty: number } | undefined;
        if (!prod) throw new Error("Product not found.");
        const delta = newQty - prod.stock_qty;
        tx.prepare(
          "UPDATE products SET stock_qty = ?, low_stock_threshold = ?, updated_at = ? WHERE id = ?"
        ).run(newQty, threshold, now, pid);
        tx.prepare(
          `INSERT INTO inventory_logs (id, product_id, delta, previous_qty, new_qty, reason, actor_user_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          `inv_${crypto.randomUUID()}`,
          pid,
          delta,
          prod.stock_qty,
          newQty,
          reason,
          session.userId,
          now
        );
      });

      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "INVENTORY_UPDATED",
        targetType: "PRODUCT",
        targetId: pid,
        ipAddress: ip,
        metadata: { newQty, reason },
      });
      return NextResponse.json({ ok: true });
    }

    /* -------- CUSTOMER STATUS MANAGEMENT -------- */
    if (action === "set_customer_status") {
      const cid = sanitizeText(body?.customerId, 80);
      const status = body?.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE";
      // Strictly WHERE role = 'CUSTOMER' — never convert or alter OWNER role
      db.prepare(
        "UPDATE users SET status = ?, updated_at = ? WHERE id = ? AND role = 'CUSTOMER'"
      ).run(status, now, cid);
      if (status === "SUSPENDED") {
        db.prepare(
          "UPDATE sessions SET revoked_at = ? WHERE user_id = ?"
        ).run(Date.now(), cid);
      }
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "CUSTOMER_STATUS_CHANGED",
        targetType: "USER",
        targetId: cid,
        ipAddress: ip,
        metadata: { status },
      });
      return NextResponse.json({ ok: true });
    }

    /* -------- PAYMENT VERIFICATION & REFUND AUTHORIZATION -------- */
    if (action === "verify_payment" || action === "refund_payment") {
      const paymentId = sanitizeText(body?.paymentId, 80);
      const payRow = db
        .prepare("SELECT * FROM payments WHERE id = ?")
        .get(paymentId) as Record<string, unknown> | undefined;
      if (!payRow) {
        return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
      }

      if (action === "verify_payment") {
        withTransaction((tx) => {
          tx.prepare(
            "UPDATE payments SET status = 'CAPTURED', verified_by = ?, updated_at = ? WHERE id = ?"
          ).run(session.userId, now, paymentId);
          tx.prepare(
            "UPDATE orders SET payment_status = 'PAID', updated_at = ? WHERE id = ?"
          ).run(now, String(payRow.order_id));
        });
        writeAuditLog({
          actorUserId: session.userId,
          actorRole: "OWNER",
          action: "PAYMENT_MANUALLY_VERIFIED",
          targetType: "PAYMENT",
          targetId: paymentId,
          ipAddress: ip,
        });
      } else {
        const reason = sanitizeText(body?.reason, 200) || "Owner authorized refund";
        withTransaction((tx) => {
          tx.prepare(
            "UPDATE payments SET status = 'REFUNDED', refund_reason = ?, verified_by = ?, updated_at = ? WHERE id = ?"
          ).run(reason, session.userId, now, paymentId);
          tx.prepare(
            "UPDATE orders SET payment_status = 'REFUNDED', updated_at = ? WHERE id = ?"
          ).run(now, String(payRow.order_id));
        });
        writeAuditLog({
          actorUserId: session.userId,
          actorRole: "OWNER",
          action: "PAYMENT_REFUND_AUTHORIZED",
          targetType: "PAYMENT",
          targetId: paymentId,
          ipAddress: ip,
          metadata: { reason },
        });
      }
      return NextResponse.json({ ok: true });
    }

    /* -------- RESERVATIONS -------- */
    if (action === "update_reservation") {
      const rid = sanitizeText(body?.id, 80);
      const st = String(body?.status || "").toUpperCase();
      if (!["PENDING", "CONFIRMED", "SEATED", "COMPLETED", "CANCELLED"].includes(st)) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      db.prepare("UPDATE reservations SET status = ?, updated_at = ? WHERE id = ?").run(
        st,
        now,
        rid
      );
      return NextResponse.json({ ok: true });
    }

    /* -------- STAFF MANAGEMENT (NO OWNER PRIVILEGES GRANTED) -------- */
    if (action === "save_staff") {
      const fullName = sanitizeText(body?.fullName, 80);
      const roleTitle = sanitizeText(body?.roleTitle, 60);
      const phone = validatePhone(body?.phone);
      const email = validateEmail(body?.email) || "";
      const shift = sanitizeText(body?.shift, 40) || "Full Day";
      const salaryNote = sanitizeText(body?.salaryNote, 80);
      const status = ["ACTIVE", "ON_LEAVE", "INACTIVE"].includes(
        String(body?.status || "")
      )
        ? String(body.status)
        : "ACTIVE";

      if (!fullName || !roleTitle || !phone) {
        return NextResponse.json(
          { error: "Staff name, job role, and phone required." },
          { status: 400 }
        );
      }
      if (roleTitle.toUpperCase() === "OWNER") {
        return NextResponse.json(
          { error: "Cannot assign OWNER role to staff records." },
          { status: 403 }
        );
      }

      if (body?.id) {
        const sid = sanitizeText(body.id, 80);
        db.prepare(
          `UPDATE staff SET full_name=?, role_title=?, phone=?, email=?, shift=?, salary_note=?, status=?, updated_at=? WHERE id=?`
        ).run(fullName, roleTitle, phone, email, shift, salaryNote, status, now, sid);
      } else {
        const sid = `stf_${crypto.randomUUID()}`;
        db.prepare(
          `INSERT INTO staff (id, full_name, role_title, phone, email, shift, salary_note, status, joined_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          sid,
          fullName,
          roleTitle,
          phone,
          email,
          shift,
          salaryNote,
          status,
          now.slice(0, 10),
          now,
          now
        );
      }
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "STAFF_RECORD_SAVED",
        targetType: "STAFF",
        ipAddress: ip,
        metadata: { fullName, roleTitle },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_staff") {
      const sid = sanitizeText(body?.id, 80);
      db.prepare("DELETE FROM staff WHERE id = ?").run(sid);
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "STAFF_RECORD_DELETED",
        targetType: "STAFF",
        targetId: sid,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    /* -------- TABLE QR MANAGEMENT -------- */
    if (action === "create_qr") {
      const tableNumber = sanitizeText(body?.tableNumber, 30);
      const label = sanitizeText(body?.label, 60) || tableNumber;
      const capacity = Math.max(1, Math.min(30, Math.floor(Number(body?.capacity || 4))));
      if (!tableNumber) {
        return NextResponse.json({ error: "Table number required." }, { status: 400 });
      }
      const qrToken = `jvn_${tableNumber.toLowerCase().replace(/[^a-z0-9]/g, "")}_${crypto.randomBytes(8).toString("hex")}`;
      db.prepare(
        `INSERT INTO table_qrs (id, table_number, qr_token, label, capacity, is_active, scans_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?)`
      ).run(`qr_${crypto.randomUUID().slice(0, 8)}`, tableNumber, qrToken, label, capacity, now, now);
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_qr") {
      const qid = sanitizeText(body?.id, 80);
      db.prepare(
        "UPDATE table_qrs SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END, updated_at = ? WHERE id = ?"
      ).run(now, qid);
      return NextResponse.json({ ok: true });
    }

    /* -------- WEBSITE MANAGEMENT CMS -------- */
    if (action === "save_website_settings") {
      const settingsObj = body?.settings;
      if (!settingsObj || typeof settingsObj !== "object") {
        return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
      }
      const upsert = db.prepare(
        `INSERT INTO website_settings (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`
      );
      for (const [k, v] of Object.entries(settingsObj)) {
        if (/^[a-z0-9_]+$/.test(k)) {
          upsert.run(k, sanitizeText(String(v ?? ""), 1000), now);
        }
      }
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "WEBSITE_SETTINGS_UPDATED",
        targetType: "WEBSITE",
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    /* -------- OFFERS & DISCOUNTS -------- */
    if (action === "save_offer") {
      const code = sanitizeText(body?.code, 24).toUpperCase().replace(/\s+/g, "");
      const titleEn = sanitizeText(body?.titleEn, 100);
      const discountType = body?.discountType === "FLAT" ? "FLAT" : "PERCENT";
      const discountValue = Number(body?.discountValue || 0);
      const minOrder = Math.max(0, Number(body?.minOrderAmount || 0));
      if (!code || !titleEn || discountValue <= 0) {
        return NextResponse.json({ error: "Valid offer code, title, and value required." }, { status: 400 });
      }
      db.prepare(
        `INSERT INTO offers (id, code, title_en, title_mr, discount_type, discount_value, min_order_amount, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
      ).run(
        `off_${crypto.randomUUID().slice(0, 8)}`,
        code,
        titleEn,
        sanitizeText(body?.titleMr, 100),
        discountType,
        discountValue,
        minOrder,
        now
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "toggle_offer") {
      const oid = sanitizeText(body?.id, 80);
      db.prepare(
        "UPDATE offers SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?"
      ).run(oid);
      return NextResponse.json({ ok: true });
    }

    /* -------- EXPENSES -------- */
    if (action === "add_expense") {
      const title = sanitizeText(body?.title, 120);
      const category = sanitizeText(body?.category, 60) || "Ingredients";
      const amount = Number(body?.amount || 0);
      const expenseDate = sanitizeText(body?.expenseDate, 16) || now.slice(0, 10);
      const paymentMode = sanitizeText(body?.paymentMode, 30) || "CASH";
      const notes = sanitizeText(body?.notes, 200);
      if (!title || amount <= 0) {
        return NextResponse.json({ error: "Title and positive amount required." }, { status: 400 });
      }
      db.prepare(
        `INSERT INTO expenses (id, title, category, amount, expense_date, payment_mode, notes, recorded_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        `exp_${crypto.randomUUID()}`,
        title,
        category,
        amount,
        expenseDate,
        paymentMode,
        notes,
        session.userId,
        now
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_expense") {
      const eid = sanitizeText(body?.id, 80);
      db.prepare("DELETE FROM expenses WHERE id = ?").run(eid);
      return NextResponse.json({ ok: true });
    }

    /* -------- ENCRYPTED BACKUP & INTEGRITY CHECK -------- */
    if (action === "create_backup") {
      const info = createEncryptedBackup(String(body?.label || "owner-manual"));
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "ENCRYPTED_BACKUP_CREATED",
        targetType: "BACKUP",
        targetId: info.filename,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true, backup: info });
    }

    if (action === "verify_backup") {
      const filename = sanitizeText(body?.filename, 120);
      const check = verifyEncryptedBackupIntegrity(filename);
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "BACKUP_INTEGRITY_VERIFIED",
        targetType: "BACKUP",
        targetId: filename,
        ipAddress: ip,
        metadata: { valid: check.valid },
      });
      return NextResponse.json({ ok: true, verification: check });
    }

    /* -------- OWNER PROFILE UPDATE -------- */
    if (action === "update_owner_profile") {
      const name = sanitizeText(body?.name, 80);
      const phone = validatePhone(body?.phone);
      if (!name) {
        return NextResponse.json({ error: "Name required." }, { status: 400 });
      }
      db.prepare(
        "UPDATE users SET name = ?, phone = ?, updated_at = ? WHERE id = ? AND role = 'OWNER'"
      ).run(name, phone, now, session.userId);
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "OWNER_PROFILE_UPDATED",
        targetType: "USER",
        targetId: session.userId,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported management action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Operation failed." },
      { status: 400 }
    );
  }
}
