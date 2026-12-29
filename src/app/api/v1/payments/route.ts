import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, withTransaction } from "@/server/db";
import {
  getAuthenticatedSession,
  getClientIp,
  sanitizeText,
  writeAuditLog,
} from "@/server/security";

export async function GET() {
  const configured = Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );
  return NextResponse.json({
    gatewayConfigured: configured,
    provider: "RAZORPAY",
    publicKeyId: configured ? process.env.RAZORPAY_KEY_ID : null,
    supportedOfflineMethods: ["PAY_AT_COUNTER", "UPI_QR"],
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const db = getDb();

  try {
    // Signed Razorpay Webhook Verification
    const webhookSignature = req.headers.get("x-razorpay-signature");
    if (webhookSignature) {
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      if (!webhookSecret) {
        return NextResponse.json(
          { error: "Webhook secret not configured." },
          { status: 503 }
        );
      }
      const rawBody = await req.text();
      const expected = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

      const sigBuf = Buffer.from(webhookSignature);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        writeAuditLog({
          actorRole: "ANONYMOUS",
          action: "PAYMENT_WEBHOOK_FORGERY_BLOCKED",
          targetType: "PAYMENT",
          ipAddress: ip,
        });
        return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
      }

      const event = JSON.parse(rawBody);
      if (event?.event === "payment.captured") {
        const entity = event?.payload?.payment?.entity;
        const rzpOrderId = String(entity?.order_id || "");
        const rzpPaymentId = String(entity?.id || "");
        const amountInr = Number(entity?.amount || 0) / 100;

        withTransaction((tx) => {
          const payRow = tx
            .prepare("SELECT * FROM payments WHERE provider_order_id = ?")
            .get(rzpOrderId) as Record<string, unknown> | undefined;
          if (!payRow) throw new Error("Unknown provider order ID.");
          if (payRow.status === "CAPTURED") return; // Idempotent replay safe
          if (Math.abs(Number(payRow.amount) - amountInr) > 0.01) {
            throw new Error("Amount mismatch in webhook.");
          }
          const now = new Date().toISOString();
          tx.prepare(
            "UPDATE payments SET provider_payment_id = ?, status = 'CAPTURED', updated_at = ? WHERE id = ?"
          ).run(rzpPaymentId, now, String(payRow.id));
          tx.prepare(
            "UPDATE orders SET payment_status = 'PAID', updated_at = ? WHERE id = ?"
          ).run(now, String(payRow.order_id));
        });
      }

      return NextResponse.json({ received: true });
    }

    const body = await req.json();
    const action = String(body?.action || "");

    /* -------- CREATE SERVER-SIDE RAZORPAY ORDER -------- */
    if (action === "create_gateway_order") {
      const custSession = await getAuthenticatedSession("CUSTOMER");
      if (!custSession) {
        return NextResponse.json({ error: "Customer login required." }, { status: 401 });
      }

      const keyId = process.env.RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (!keyId || !keySecret) {
        return NextResponse.json(
          {
            error:
              "Online payment gateway credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured in this environment. Choose Pay at Counter or UPI at Restaurant.",
            gatewayConfigured: false,
          },
          { status: 503 }
        );
      }

      const orderNumber = sanitizeText(body?.orderNumber, 30);
      const ord = db
        .prepare("SELECT * FROM orders WHERE order_number = ? AND user_id = ?")
        .get(orderNumber, custSession.userId) as Record<string, unknown> | undefined;

      if (!ord) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }
      if (ord.payment_status === "PAID") {
        return NextResponse.json({ error: "Order is already paid." }, { status: 409 });
      }

      const amountPaise = Math.round(Number(ord.total_amount) * 100);
      const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: String(ord.order_number),
        }),
      });

      if (!rzpRes.ok) {
        return NextResponse.json(
          { error: "Unable to initialize gateway order." },
          { status: 502 }
        );
      }
      const rzpOrder = await rzpRes.json();
      db.prepare(
        "UPDATE payments SET provider = 'RAZORPAY', provider_order_id = ?, updated_at = ? WHERE order_id = ?"
      ).run(String(rzpOrder.id), new Date().toISOString(), String(ord.id));

      return NextResponse.json({
        keyId,
        razorpayOrderId: rzpOrder.id,
        amountPaise,
        orderNumber: ord.order_number,
      });
    }

    /* -------- VERIFY SIGNED RAZORPAY CHECKOUT CALLBACK -------- */
    if (action === "verify_razorpay") {
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (!keySecret) {
        return NextResponse.json(
          { error: "Payment gateway secret is not configured." },
          { status: 503 }
        );
      }

      const rzpOrderId = sanitizeText(body?.razorpayOrderId, 80);
      const rzpPaymentId = sanitizeText(body?.razorpayPaymentId, 80);
      const rzpSignature = sanitizeText(body?.razorpaySignature, 160);

      if (!rzpOrderId || !rzpPaymentId || !rzpSignature) {
        return NextResponse.json(
          { error: "Missing payment verification fields." },
          { status: 400 }
        );
      }

      const expectedSig = crypto
        .createHmac("sha256", keySecret)
        .update(`${rzpOrderId}|${rzpPaymentId}`)
        .digest("hex");

      const a = Buffer.from(rzpSignature);
      const b = Buffer.from(expectedSig);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        writeAuditLog({
          actorRole: "CUSTOMER",
          action: "PAYMENT_SIGNATURE_FORGERY_BLOCKED",
          targetType: "PAYMENT",
          targetId: rzpOrderId,
          ipAddress: ip,
        });
        return NextResponse.json(
          { error: "Payment signature verification failed." },
          { status: 400 }
        );
      }

      // Duplicate transaction check
      const dup = db
        .prepare("SELECT id FROM payments WHERE provider_payment_id = ?")
        .get(rzpPaymentId);
      if (dup) {
        return NextResponse.json(
          { error: "Duplicate payment ID already processed." },
          { status: 409 }
        );
      }

      const payRow = db
        .prepare("SELECT * FROM payments WHERE provider_order_id = ?")
        .get(rzpOrderId) as Record<string, unknown> | undefined;
      if (!payRow) {
        return NextResponse.json({ error: "Payment order record not found." }, { status: 404 });
      }

      const now = new Date().toISOString();
      withTransaction((tx) => {
        tx.prepare(
          "UPDATE payments SET provider_payment_id = ?, status = 'CAPTURED', updated_at = ? WHERE id = ?"
        ).run(rzpPaymentId, now, String(payRow.id));
        tx.prepare(
          "UPDATE orders SET payment_status = 'PAID', updated_at = ? WHERE id = ?"
        ).run(now, String(payRow.order_id));
      });

      writeAuditLog({
        actorRole: "CUSTOMER",
        action: "PAYMENT_CAPTURED_VERIFIED",
        targetType: "ORDER",
        targetId: String(payRow.order_id),
        ipAddress: ip,
        metadata: { amount: payRow.amount },
      });

      return NextResponse.json({ ok: true, paymentStatus: "PAID" });
    }

    return NextResponse.json({ error: "Unsupported payment action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid payment request." }, { status: 400 });
  }
}
