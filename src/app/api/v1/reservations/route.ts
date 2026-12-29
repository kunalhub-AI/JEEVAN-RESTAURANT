import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import {
  checkRateLimit,
  getAuthenticatedSession,
  getClientIp,
  sanitizeText,
  validateEmail,
  validatePhone,
  writeAuditLog,
} from "@/server/security";

export async function GET() {
  const custSession = await getAuthenticatedSession("CUSTOMER");
  if (!custSession) {
    return NextResponse.json({ reservations: [] });
  }
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM reservations WHERE user_id = ? ORDER BY reservation_date DESC, reservation_time DESC"
    )
    .all(custSession.userId);
  return NextResponse.json({ reservations: rows });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`resv:${ip}`, 10, 15 * 60 * 1000, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const custSession = await getAuthenticatedSession("CUSTOMER");

    const name = sanitizeText(body?.customerName || custSession?.name, 80);
    const phone = validatePhone(body?.customerPhone || custSession?.phone);
    const email = validateEmail(body?.customerEmail || custSession?.email) || "";
    const partySize = Math.floor(Number(body?.partySize || 0));
    const date = sanitizeText(body?.reservationDate, 16);
    const time = sanitizeText(body?.reservationTime, 16);
    const requests = sanitizeText(body?.specialRequests, 300);

    if (!name || !phone || phone.length < 8) {
      return NextResponse.json(
        { error: "Valid name and phone number are required." },
        { status: 400 }
      );
    }
    if (partySize < 1 || partySize > 50) {
      return NextResponse.json(
        { error: "Party size must be between 1 and 50 guests." },
        { status: 400 }
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !time) {
      return NextResponse.json(
        { error: "Select a valid reservation date and time." },
        { status: 400 }
      );
    }

    const db = getDb();
    const cnt = (
      db.prepare("SELECT COUNT(*) as c FROM reservations").get() as { c: number }
    ).c;
    const code = `RES-${101 + cnt}`;
    const id = `res_${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO reservations (
        id, reservation_code, user_id, customer_name, customer_phone, customer_email,
        party_size, reservation_date, reservation_time, special_requests, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`
    ).run(
      id,
      code,
      custSession?.userId || null,
      name,
      phone,
      email,
      partySize,
      date,
      time,
      requests,
      now,
      now
    );

    writeAuditLog({
      actorUserId: custSession?.userId || null,
      actorRole: custSession ? "CUSTOMER" : "ANONYMOUS",
      action: "RESERVATION_CREATED",
      targetType: "RESERVATION",
      targetId: code,
      ipAddress: ip,
      metadata: { partySize, date, time },
    });

    return NextResponse.json(
      {
        ok: true,
        reservation: {
          id,
          reservationCode: code,
          customerName: name,
          partySize,
          reservationDate: date,
          reservationTime: time,
          status: "PENDING",
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid reservation request." },
      { status: 400 }
    );
  }
}
