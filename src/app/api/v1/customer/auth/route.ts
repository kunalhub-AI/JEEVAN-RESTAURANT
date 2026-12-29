import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import {
  attachSessionCookie,
  checkRateLimit,
  clearRateLimit,
  clearSessionCookie,
  createSession,
  getAuthenticatedSession,
  getClientIp,
  hashPassword,
  revokeAllUserSessions,
  revokeSessionById,
  sanitizeText,
  validateEmail,
  validatePasswordStrength,
  validatePhone,
  verifyCsrf,
  verifyPassword,
  writeAuditLog,
} from "@/server/security";

export async function GET() {
  const session = await getAuthenticatedSession("CUSTOMER");
  if (!session) {
    return NextResponse.json({ authenticated: false, customer: null });
  }
  const db = getDb();
  const user = db
    .prepare(
      "SELECT id, email, phone, name, address, created_at FROM users WHERE id = ? AND role = 'CUSTOMER'"
    )
    .get(session.userId) as Record<string, unknown> | undefined;

  return NextResponse.json({
    authenticated: true,
    csrfToken: session.csrfToken,
    customer: user || null,
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ua = req.headers.get("user-agent") || "";
  const db = getDb();

  try {
    const body = await req.json();
    const action = String(body?.action || "login");

    /* -------- REGISTER (STRICTLY CUSTOMER ROLE ONLY) -------- */
    if (action === "register") {
      const rl = checkRateLimit(`cust_reg:${ip}`, 8, 15 * 60 * 1000, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Too many attempts. Try again in ${rl.retryAfterSec}s.` },
          { status: 429 }
        );
      }

      // Reject privilege escalation attempts if payload tries to request OWNER/ADMIN role
      if (body?.role && String(body.role).toUpperCase() !== "CUSTOMER") {
        writeAuditLog({
          actorRole: "ANONYMOUS",
          action: "SUSPICIOUS_PRIVILEGE_ESCALATION_ATTEMPT",
          targetType: "AUTH_REGISTER",
          ipAddress: ip,
          metadata: { attemptedRole: String(body.role) },
        });
        return NextResponse.json(
          { error: "Forbidden role specification." },
          { status: 403 }
        );
      }

      const email = validateEmail(body?.email);
      const name = sanitizeText(body?.name, 80);
      const phone = validatePhone(body?.phone);
      const password = typeof body?.password === "string" ? body.password : "";

      if (!email) {
        return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      }
      if (!name || name.length < 2) {
        return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
      }
      const pwErr = validatePasswordStrength(password);
      if (pwErr) {
        return NextResponse.json({ error: pwErr }, { status: 400 });
      }

      const exists = db
        .prepare("SELECT id FROM users WHERE email = ?")
        .get(email);
      if (exists) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }

      const userId = `usr_cust_${crypto.randomUUID()}`;
      const pwHash = await hashPassword(password);
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO users (id, role, email, phone, name, address, password_hash, status, created_at, updated_at)
         VALUES (?, 'CUSTOMER', ?, ?, ?, '', ?, 'ACTIVE', ?, ?)`
      ).run(userId, email, phone, name, pwHash, now, now);

      const sess = createSession({
        userId,
        role: "CUSTOMER",
        ip,
        userAgent: ua,
      });

      writeAuditLog({
        actorUserId: userId,
        actorRole: "CUSTOMER",
        action: "CUSTOMER_REGISTERED",
        targetType: "USER",
        targetId: userId,
        ipAddress: ip,
        metadata: { email },
      });

      const res = NextResponse.json({
        authenticated: true,
        csrfToken: sess.csrfToken,
        customer: { id: userId, email, name, phone, address: "" },
      });
      attachSessionCookie(res, "CUSTOMER", sess.rawToken, sess.expiresAt);
      return res;
    }

    /* -------- LOGIN -------- */
    if (action === "login") {
      const email = validateEmail(body?.email) || "";
      const rlKey = `cust_login:${ip}:${email}`;
      const rl = checkRateLimit(rlKey, 6, 15 * 60 * 1000, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Too many failed attempts. Locked for ${rl.retryAfterSec}s.` },
          { status: 429 }
        );
      }

      const password = typeof body?.password === "string" ? body.password : "";
      const user = db
        .prepare(
          "SELECT id, role, email, phone, name, address, password_hash, status FROM users WHERE email = ? AND role = 'CUSTOMER'"
        )
        .get(email) as
        | {
            id: string;
            role: "CUSTOMER";
            email: string;
            phone: string;
            name: string;
            address: string;
            password_hash: string;
            status: string;
          }
        | undefined;

      if (!user || !(await verifyPassword(password, user.password_hash))) {
        writeAuditLog({
          actorRole: "ANONYMOUS",
          action: "CUSTOMER_LOGIN_FAILED",
          targetType: "USER",
          ipAddress: ip,
          metadata: { email },
        });
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }

      if (user.status !== "ACTIVE") {
        return NextResponse.json(
          { error: "This customer account is currently suspended." },
          { status: 403 }
        );
      }

      clearRateLimit(rlKey);
      const sess = createSession({
        userId: user.id,
        role: "CUSTOMER",
        ip,
        userAgent: ua,
        rememberMe: Boolean(body?.rememberMe),
      });

      writeAuditLog({
        actorUserId: user.id,
        actorRole: "CUSTOMER",
        action: "CUSTOMER_LOGIN_SUCCESS",
        targetType: "USER",
        targetId: user.id,
        ipAddress: ip,
      });

      const res = NextResponse.json({
        authenticated: true,
        csrfToken: sess.csrfToken,
        customer: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          address: user.address,
        },
      });
      attachSessionCookie(res, "CUSTOMER", sess.rawToken, sess.expiresAt);
      return res;
    }

    /* -------- LOGOUT -------- */
    if (action === "logout") {
      const session = await getAuthenticatedSession("CUSTOMER");
      if (session) {
        revokeSessionById(session.sessionId);
        writeAuditLog({
          actorUserId: session.userId,
          actorRole: "CUSTOMER",
          action: "CUSTOMER_LOGOUT",
          targetType: "SESSION",
          targetId: session.sessionId,
          ipAddress: ip,
        });
      }
      const res = NextResponse.json({ authenticated: false });
      clearSessionCookie(res, "CUSTOMER");
      return res;
    }

    /* -------- FORGOT PASSWORD (TOKEN REQUEST) -------- */
    if (action === "forgot_password") {
      const rl = checkRateLimit(`cust_forgot:${ip}`, 5, 15 * 60 * 1000, 15 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
      }
      const email = validateEmail(body?.email);
      const phone = validatePhone(body?.phone);
      if (!email) {
        return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
      }

      const user = db
        .prepare(
          "SELECT id, phone FROM users WHERE email = ? AND role = 'CUSTOMER'"
        )
        .get(email) as { id: string; phone: string | null } | undefined;

      // Only issue reset token if phone matches registered phone (when phone is registered) or SMTP is configured
      if (user && (!user.phone || user.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""))) {
        const rawReset = crypto.randomBytes(20).toString("hex");
        const tokenHash = crypto.createHash("sha256").update(rawReset).digest("hex");
        const expires = Date.now() + 15 * 60 * 1000;
        db.prepare(
          "UPDATE users SET recovery_token_hash = ?, recovery_expires_at = ? WHERE id = ?"
        ).run(tokenHash, expires, user.id);

        writeAuditLog({
          actorUserId: user.id,
          actorRole: "CUSTOMER",
          action: "CUSTOMER_PASSWORD_RESET_REQUESTED",
          targetType: "USER",
          targetId: user.id,
          ipAddress: ip,
        });

        // In environments without an SMTP server configured, return status clearly
        const smtpConfigured = Boolean(process.env.SMTP_HOST);
        return NextResponse.json({
          ok: true,
          deliveryMode: smtpConfigured ? "EMAIL" : "VERIFIED_PHONE_CHALLENGE",
          resetToken: !smtpConfigured && user.phone ? rawReset : undefined,
          message: smtpConfigured
            ? "If the account exists, a reset code has been emailed."
            : user.phone
            ? "Phone verified. Use the generated one-time reset token within 15 minutes."
            : "Configure SMTP_HOST to send password reset emails for accounts without a verified phone number.",
        });
      }

      return NextResponse.json({
        ok: true,
        message: "If matching account details exist, reset instructions have been processed.",
      });
    }

    /* -------- RESET PASSWORD -------- */
    if (action === "reset_password") {
      const email = validateEmail(body?.email);
      const rawToken = typeof body?.resetToken === "string" ? body.resetToken.trim() : "";
      const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
      const pwErr = validatePasswordStrength(newPassword);
      if (!email || !rawToken || pwErr) {
        return NextResponse.json(
          { error: pwErr || "Invalid reset token or email." },
          { status: 400 }
        );
      }

      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const user = db
        .prepare(
          "SELECT id, recovery_token_hash, recovery_expires_at FROM users WHERE email = ? AND role = 'CUSTOMER'"
        )
        .get(email) as
        | { id: string; recovery_token_hash: string | null; recovery_expires_at: number | null }
        | undefined;

      if (
        !user ||
        !user.recovery_token_hash ||
        user.recovery_token_hash !== tokenHash ||
        !user.recovery_expires_at ||
        user.recovery_expires_at < Date.now()
      ) {
        return NextResponse.json(
          { error: "Invalid or expired password reset token." },
          { status: 400 }
        );
      }

      const newHash = await hashPassword(newPassword);
      db.prepare(
        "UPDATE users SET password_hash = ?, recovery_token_hash = NULL, recovery_expires_at = NULL, updated_at = ? WHERE id = ?"
      ).run(newHash, new Date().toISOString(), user.id);

      revokeAllUserSessions(user.id);
      writeAuditLog({
        actorUserId: user.id,
        actorRole: "CUSTOMER",
        action: "CUSTOMER_PASSWORD_RESET_COMPLETED",
        targetType: "USER",
        targetId: user.id,
        ipAddress: ip,
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const session = await getAuthenticatedSession("CUSTOMER");
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!verifyCsrf(req, session)) {
    return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const db = getDb();

  try {
    const body = await req.json();
    // Strictly block any attempt to modify role or userId (IDOR & Privilege Escalation protection)
    if (body?.role || (body?.userId && body.userId !== session.userId)) {
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "CUSTOMER",
        action: "SUSPICIOUS_ACCOUNT_TAMPER_ATTEMPT",
        targetType: "USER",
        targetId: session.userId,
        ipAddress: ip,
      });
      return NextResponse.json({ error: "Forbidden field modification." }, { status: 403 });
    }

    const name = sanitizeText(body?.name, 80);
    const phone = validatePhone(body?.phone);
    const address = sanitizeText(body?.address, 300);

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Valid name is required." }, { status: 400 });
    }

    if (body?.newPassword) {
      const currentPw = typeof body?.currentPassword === "string" ? body.currentPassword : "";
      const row = db
        .prepare("SELECT password_hash FROM users WHERE id = ? AND role = 'CUSTOMER'")
        .get(session.userId) as { password_hash: string } | undefined;
      if (!row || !(await verifyPassword(currentPw, row.password_hash))) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
      }
      const pwErr = validatePasswordStrength(String(body.newPassword));
      if (pwErr) return NextResponse.json({ error: pwErr }, { status: 400 });
      const nextHash = await hashPassword(String(body.newPassword));
      db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
        nextHash,
        session.userId
      );
    }

    db.prepare(
      "UPDATE users SET name = ?, phone = ?, address = ?, updated_at = ? WHERE id = ? AND role = 'CUSTOMER'"
    ).run(name, phone, address, new Date().toISOString(), session.userId);

    writeAuditLog({
      actorUserId: session.userId,
      actorRole: "CUSTOMER",
      action: "CUSTOMER_PROFILE_UPDATED",
      targetType: "USER",
      targetId: session.userId,
      ipAddress: ip,
    });

    return NextResponse.json({
      ok: true,
      customer: {
        id: session.userId,
        email: session.email,
        name,
        phone,
        address,
      },
    });
  } catch {
    return NextResponse.json({ error: "Invalid profile payload." }, { status: 400 });
  }
}
