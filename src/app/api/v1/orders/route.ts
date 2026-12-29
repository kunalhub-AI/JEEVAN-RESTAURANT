import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, withTransaction } from "@/server/db";
import {
  checkRateLimit,
  getAuthenticatedSession,
  getClientIp,
  sanitizeText,
  validatePhone,
  verifyCsrf,
  writeAuditLog,
} from "@/server/security";
import { getMenuOverlay, mirrorOrderToSupabase } from "@/server/supabase";

export async function GET() {
  // Check Owner first, then Customer. Strict IDOR boundary: Customers ONLY see their own orders.
  const ownerSession = await getAuthenticatedSession("OWNER");
  const db = getDb();

  if (ownerSession) {
    const orders = db
      .prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 250")
      .all() as Array<Record<string, unknown>>;
    const getItems = db.prepare(
      "SELECT * FROM order_items WHERE order_id = ?"
    );
    return NextResponse.json({
      orders: orders.map((o) => ({
        ...o,
        items: getItems.all(String(o.id)),
      })),
    });
  }

  const custSession = await getAuthenticatedSession("CUSTOMER");
  if (!custSession) {
    return NextResponse.json(
      { error: "Authentication required to view order history." },
      { status: 401 }
    );
  }

  const orders = db
    .prepare(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100"
    )
    .all(custSession.userId) as Array<Record<string, unknown>>;
  const getItems = db.prepare("SELECT * FROM order_items WHERE order_id = ?");

  return NextResponse.json({
    orders: orders.map((o) => ({
      ...o,
      items: getItems.all(String(o.id)),
    })),
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`order_create:${ip}`, 20, 10 * 60 * 1000, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Retry in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const source = String(body?.source || "ONLINE").toUpperCase();
    if (!["ONLINE", "QR_TABLE", "POS", "ANDROID"].includes(source)) {
      return NextResponse.json({ error: "Invalid order source." }, { status: 400 });
    }

    const db = getDb();
    let actorUserId: string | null = null;
    let actorRole: "CUSTOMER" | "OWNER" | "ANONYMOUS" = "ANONYMOUS";

    const ownerSession = await getAuthenticatedSession("OWNER");
    const custSession = await getAuthenticatedSession("CUSTOMER");

    if (source === "POS") {
      if (!ownerSession || !verifyCsrf(req, ownerSession)) {
        return NextResponse.json(
          { error: "Owner authorization & CSRF required for POS billing." },
          { status: 403 }
        );
      }
      actorUserId = ownerSession.userId;
      actorRole = "OWNER";
    } else if (source === "ONLINE") {
      if (custSession) {
        if (!verifyCsrf(req, custSession)) {
          return NextResponse.json(
            { error: "Invalid CSRF token. Refresh and try again." },
            { status: 403 }
          );
        }
        actorUserId = custSession.userId;
        actorRole = "CUSTOMER";
      } else {
        // Direct guest checkout (no customer login required; protected by rate limit & server-side pricing)
        actorUserId = null;
        actorRole = "ANONYMOUS";
      }
    } else if (source === "QR_TABLE") {
      // Validate QR Table Token on backend!
      const qrToken = typeof body?.qrToken === "string" ? body.qrToken.trim() : "";
      const qrRow = qrToken
        ? (db
            .prepare(
              "SELECT table_number, is_active FROM table_qrs WHERE qr_token = ?"
            )
            .get(qrToken) as { table_number: string; is_active: number } | undefined)
        : undefined;
      if (!qrRow || !qrRow.is_active) {
        // Fallback: if authenticated customer is ordering at a table without QR token, allow via customer session
        if (!custSession || !verifyCsrf(req, custSession)) {
          return NextResponse.json(
            { error: "Valid active Table QR code or Customer Login required." },
            { status: 403 }
          );
        }
        actorUserId = custSession.userId;
        actorRole = "CUSTOMER";
      } else {
        body.tableNumber = qrRow.table_number;
        if (custSession) {
          actorUserId = custSession.userId;
          actorRole = "CUSTOMER";
        }
      }
    }

    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 60) {
      return NextResponse.json(
        { error: "Order must contain between 1 and 60 line items." },
        { status: 400 }
      );
    }

    const idempotencyKey =
      sanitizeText(body?.idempotencyKey, 80) || `idem_${crypto.randomUUID()}`;

    // Duplicate order / double-submit protection
    const existingPayment = db
      .prepare("SELECT order_id FROM payments WHERE idempotency_key = ?")
      .get(idempotencyKey) as { order_id: string } | undefined;
    if (existingPayment) {
      const existingOrd = db
        .prepare("SELECT * FROM orders WHERE id = ?")
        .get(existingPayment.order_id);
      return NextResponse.json({
        duplicatePrevented: true,
        order: existingOrd,
      });
    }

    const customerName =
      sanitizeText(body?.customerName, 80) ||
      custSession?.name ||
      (source === "POS" ? "Walk-in Guest" : "");
    if (!customerName) {
      return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
    }

    const customerPhone = validatePhone(body?.customerPhone || custSession?.phone || "");
    const customerEmail = custSession?.email || "";
    const orderType = ["DINE_IN", "TAKEAWAY", "DELIVERY"].includes(
      String(body?.orderType || "").toUpperCase()
    )
      ? (String(body.orderType).toUpperCase() as "DINE_IN" | "TAKEAWAY" | "DELIVERY")
      : "DINE_IN";

    const tableNumber = sanitizeText(body?.tableNumber, 30);
    const deliveryAddress = sanitizeText(body?.deliveryAddress, 300);
    const notes = sanitizeText(body?.notes, 300);
    const couponCode = sanitizeText(body?.couponCode, 30).toUpperCase();

    const paymentMethodRaw = String(body?.paymentMethod || "PAY_AT_COUNTER").toUpperCase();
    const allowedMethods =
      source === "POS"
        ? ["CASH", "UPI_QR", "CARD_POS", "PAY_AT_COUNTER"]
        : ["PAY_AT_COUNTER", "UPI_QR", "RAZORPAY"];
    const paymentMethod = allowedMethods.includes(paymentMethodRaw)
      ? paymentMethodRaw
      : "PAY_AT_COUNTER";

    // Server-side transactional calculation & inventory deduction
    const overlay = await getMenuOverlay();
    const createdOrder = withTransaction((txDb) => {
      const getProd = txDb.prepare("SELECT * FROM products WHERE id = ?");
      const updateStock = txDb.prepare(
        "UPDATE products SET stock_qty = stock_qty - ?, updated_at = ? WHERE id = ?"
      );
      const insertInvLog = txDb.prepare(
        `INSERT INTO inventory_logs (id, product_id, delta, previous_qty, new_qty, reason, actor_user_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );

      let subtotal = 0;
      let hasMrpItems = false;
      const now = new Date().toISOString();

      const verifiedItems: Array<{
        productId: string;
        en: string;
        mr: string;
        price: number | null;
        priceDisplay: string;
        quantity: number;
        lineTotal: number;
        variant: string;
      }> = [];

      for (const line of rawItems) {
        const pid = String(line?.productId || line?.id || "");
        const qty = Math.floor(Number(line?.quantity || 0));
        if (!pid || qty <= 0 || qty > 50) {
          throw new Error("Invalid item quantity.");
        }
        const prod = getProd.get(pid) as Record<string, unknown> | undefined;
        if (!prod) {
          throw new Error(`Product ${pid} not found.`);
        }
        if (!prod.available) {
          throw new Error(`${prod.en} is currently unavailable.`);
        }
        const live = overlay?.get(pid);
        if (live && !live.available) {
          throw new Error(`${prod.en} is currently unavailable.`);
        }
        const currentStock = Number(prod.stock_qty);
        if (currentStock < qty) {
          throw new Error(`Insufficient stock for ${prod.en} (available: ${currentStock}).`);
        }

        const unitPrice = live
          ? live.price
          : prod.price === null
          ? null
          : Number(prod.price);
        if (unitPrice === null) {
          hasMrpItems = true;
        }
        const lineTotal = unitPrice !== null ? unitPrice * qty : 0;
        subtotal += lineTotal;

        updateStock.run(qty, now, pid);
        insertInvLog.run(
          `inv_${crypto.randomUUID()}`,
          pid,
          -qty,
          currentStock,
          currentStock - qty,
          `Order deduction`,
          actorUserId,
          now
        );

        verifiedItems.push({
          productId: pid,
          en: String(prod.en),
          mr: String(prod.mr),
          price: unitPrice,
          priceDisplay: live ? live.priceDisplay : String(prod.price_display),
          quantity: qty,
          lineTotal,
          variant: sanitizeText(line?.variant, 40),
        });
      }

      // Server-side discount verification
      let discountAmount = 0;
      let appliedCoupon: string | null = null;
      if (couponCode) {
        const offer = txDb
          .prepare(
            "SELECT * FROM offers WHERE UPPER(code) = ? AND is_active = 1"
          )
          .get(couponCode) as Record<string, unknown> | undefined;
        if (
          offer &&
          (!offer.expires_at || String(offer.expires_at) >= now) &&
          subtotal >= Number(offer.min_order_amount || 0)
        ) {
          discountAmount =
            offer.discount_type === "PERCENT"
              ? Math.round((subtotal * Number(offer.discount_value)) / 100)
              : Number(offer.discount_value);
          if (offer.max_discount_amount) {
            discountAmount = Math.min(
              discountAmount,
              Number(offer.max_discount_amount)
            );
          }
          discountAmount = Math.min(discountAmount, subtotal);
          appliedCoupon = String(offer.code);
        }
      } else if (source === "POS" && ownerSession && Number(body?.posManualDiscount) > 0) {
        // Authorized Owner POS manual discount
        discountAmount = Math.min(
          Math.round(Number(body.posManualDiscount)),
          subtotal
        );
      }

      const totalAmount = Math.max(0, subtotal - discountAmount);
      const countRow = txDb
        .prepare("SELECT COUNT(*) as cnt FROM orders")
        .get() as { cnt: number };
      const orderNumber = `JVN-${String(1001 + countRow.cnt)}`;
      const orderId = `ord_${crypto.randomUUID()}`;

      const initialStatus = source === "POS" ? "COMPLETED" : "PENDING";
      const initialKitchen = source === "POS" ? "SERVED" : "QUEUED";
      const initialPayStatus =
        source === "POS" && ["CASH", "CARD_POS", "UPI_QR"].includes(paymentMethod)
          ? "PAID"
          : "UNPAID";

      txDb
        .prepare(
          `INSERT INTO orders (
            id, order_number, source, user_id, customer_name, customer_phone, customer_email,
            delivery_address, table_number, qr_token, order_type, status, kitchen_status,
            subtotal, discount_amount, coupon_code, tax_amount, total_amount, has_mrp_items,
            payment_method, payment_status, notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          orderId,
          orderNumber,
          source,
          actorUserId,
          customerName,
          customerPhone,
          customerEmail,
          deliveryAddress,
          tableNumber,
          sanitizeText(body?.qrToken, 80) || null,
          orderType,
          initialStatus,
          initialKitchen,
          subtotal,
          discountAmount,
          appliedCoupon,
          totalAmount,
          hasMrpItems ? 1 : 0,
          paymentMethod,
          initialPayStatus,
          notes,
          now,
          now
        );

      const insertItem = txDb.prepare(
        `INSERT INTO order_items (id, order_id, product_id, en, mr, price, price_display, quantity, line_total, variant)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const vi of verifiedItems) {
        insertItem.run(
          `oit_${crypto.randomUUID()}`,
          orderId,
          vi.productId,
          vi.en,
          vi.mr,
          vi.price,
          vi.priceDisplay,
          vi.quantity,
          vi.lineTotal,
          vi.variant
        );
      }

      const payProvider =
        paymentMethod === "RAZORPAY"
          ? "RAZORPAY"
          : source === "POS"
          ? "CASH_POS"
          : "PAY_AT_RESTAURANT";

      txDb
        .prepare(
          `INSERT INTO payments (id, order_id, idempotency_key, provider, amount, status, verified_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          `pay_${crypto.randomUUID()}`,
          orderId,
          idempotencyKey,
          payProvider,
          totalAmount,
          initialPayStatus === "PAID" ? "CAPTURED" : "CREATED",
          source === "POS" ? ownerSession?.userId || null : null,
          now,
          now
        );

      return {
        id: orderId,
        orderNumber,
        subtotal,
        discountAmount,
        totalAmount,
        hasMrpItems,
        status: initialStatus,
        kitchenStatus: initialKitchen,
        paymentStatus: initialPayStatus,
        paymentMethod,
        items: verifiedItems,
        createdAt: now,
      };
    });

    // Mirror website orders to Supabase so the admin dashboard / Android app see them.
    // Never blocks or fails the customer's order.
    if (source !== "POS") {
      const mirror = await mirrorOrderToSupabase({
        externalRef: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        customerName,
        customerPhone,
        orderType,
        tableNumber,
        notes,
        paymentMethod,
        couponCode,
        discountAmount: createdOrder.discountAmount,
        items: createdOrder.items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
      });
      if (!mirror.ok && mirror.error !== "not configured") {
        console.error("[supabase] order mirror failed:", mirror.error);
      }
    }

    writeAuditLog({
      actorUserId,
      actorRole,
      action: source === "POS" ? "POS_BILL_CREATED" : "ORDER_PLACED",
      targetType: "ORDER",
      targetId: createdOrder.orderNumber,
      ipAddress: ip,
      metadata: {
        source,
        totalAmount: createdOrder.totalAmount,
        itemCount: createdOrder.items.length,
      },
    });

    return NextResponse.json({ ok: true, order: createdOrder }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to place order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
