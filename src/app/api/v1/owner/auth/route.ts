import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import {
  attachSessionCookie,
  checkRateLimit,
  clearRateLimit,
  clearSessionCookie,
  createSession,
  generateTotpSecret,
  getAuthenticatedSession,
  getClientIp,
  hashPassword,
  revokeAllUserSessions,
  revokeSessionById,
  validateEmail,
  validatePasswordStrength,
  verifyCsrf,
  verifyPassword,
  verifyTotpCode,
  writeAuditLog,
} from "@/server/security";

export async function GET() {
  const db = getDb();
  const ownerRow = db
    .prepare("SELECT id FROM users WHERE role = 'OWNER'")
    .get() as { id: string } | undefined;

  const session = await getAuthenticatedSession("OWNER");
  if (!session) {
    return NextResponse.json({
      authenticated: false,
      ownerProvisioned: Boolean(ownerRow),
    });
  }

  return NextResponse.json({
    authenticated: true,
    ownerProvisioned: true,
    csrfToken: session.csrfToken,
    owner: {
      id: session.userId,
      email: session.email,
      name: session.name,
      phone: session.phone,
      mfaEnabled: session.mfaEnabled,
    },
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const ua = req.headers.get("user-agent") || "";
  const db = getDb();

  try {
    const body = await req.json();
    const action = String(body?.action || "login");

    // Explicitly forbid any public admin registration attempt
    if (action === "register") {
      writeAuditLog({
        actorRole: "ANONYMOUS",
        action: "BLOCKED_PUBLIC_ADMIN_REGISTER_ATTEMPT",
        targetType: "OWNER_AUTH",
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Public admin registration is strictly disabled." },
        { status: 403 }
      );
    }

    /* -------- SINGLE OWNER LOGIN -------- */
    if (action === "login") {
      const email = validateEmail(body?.email) || "";
      const rlKey = `owner_login:${ip}:${email}`;
      const rl = checkRateLimit(rlKey, 5, 15 * 60 * 1000, 15 * 60 * 1000);
      if (!rl.allowed) {
        writeAuditLog({
          actorRole: "ANONYMOUS",
          action: "OWNER_LOGIN_RATE_LIMITED",
          targetType: "OWNER_AUTH",
          ipAddress: ip,
          metadata: { email },
        });
        return NextResponse.json(
          {
            error: `Too many failed login attempts. Account locked for ${rl.retryAfterSec} seconds.`,
          },
          { status: 429 }
        );
      }

      const password = typeof body?.password === "string" ? body.password : "";
      const owner = db
        .prepare(
          "SELECT id, email, name, phone, password_hash, status, mfa_enabled, mfa_secret FROM users WHERE role = 'OWNER' AND email = ?"
        )
        .get(email) as
        | {
            id: string;
            email: string;
            name: string;
            phone: string;
            password_hash: string;
            status: string;
            mfa_enabled: number;
            mfa_secret: string | null;
          }
        | undefined;

      if (!owner || !(await verifyPassword(password, owner.password_hash))) {
        writeAuditLog({
          actorRole: "ANONYMOUS",
          action: "OWNER_LOGIN_FAILED",
          targetType: "OWNER_AUTH",
          ipAddress: ip,
          metadata: { email },
        });
        return NextResponse.json(
          { error: "Invalid owner email or password." },
          { status: 401 }
        );
      }

      if (owner.status !== "ACTIVE") {
        return NextResponse.json(
          { error: "Owner account is inactive." },
          { status: 403 }
        );
      }

      // Optional TOTP MFA Verification
      if (owner.mfa_enabled && owner.mfa_secret) {
        const totpCode = typeof body?.totpCode === "string" ? body.totpCode.trim() : "";
        if (!totpCode) {
          return NextResponse.json(
            { mfaRequired: true, error: "Enter your 6-digit MFA authenticator code." },
            { status: 202 }
          );
        }
        if (!verifyTotpCode(owner.mfa_secret, totpCode)) {
          writeAuditLog({
            actorUserId: owner.id,
            actorRole: "OWNER",
            action: "OWNER_MFA_FAILED",
            targetType: "OWNER_AUTH",
            ipAddress: ip,
          });
          return NextResponse.json(
            { mfaRequired: true, error: "Invalid 6-digit MFA code." },
            { status: 401 }
          );
        }
      }

      clearRateLimit(rlKey);
      const sess = createSession({
        userId: owner.id,
        role: "OWNER",
        ip,
        userAgent: ua,
        rememberMe: Boolean(body?.rememberMe),
      });

      writeAuditLog({
        actorUserId: owner.id,
        actorRole: "OWNER",
        action: "OWNER_LOGIN_SUCCESS",
        targetType: "SESSION",
        ipAddress: ip,
        metadata: { rememberMe: Boolean(body?.rememberMe) },
      });

      const res = NextResponse.json({
        authenticated: true,
        csrfToken: sess.csrfToken,
        owner: {
          id: owner.id,
          email: owner.email,
          name: owner.name,
          phone: owner.phone,
          mfaEnabled: Boolean(owner.mfa_enabled),
        },
      });
      attachSessionCookie(res, "OWNER", sess.rawToken, sess.expiresAt);
      return res;
    }

    /* -------- OWNER LOGOUT -------- */
    if (action === "logout") {
      const session = await getAuthenticatedSession("OWNER");
      if (session) {
        revokeSessionById(session.sessionId);
        writeAuditLog({
          actorUserId: session.userId,
          actorRole: "OWNER",
          action: "OWNER_LOGOUT",
          targetType: "SESSION",
          targetId: session.sessionId,
          ipAddress: ip,
        });
      }
      const res = NextResponse.json({ authenticated: false });
      clearSessionCookie(res, "OWNER");
      return res;
    }

    /* -------- OWNER FORGOT PASSWORD (PROTECTED SERVER RECOVERY) -------- */
    if (action === "forgot_password") {
      writeAuditLog({
        actorRole: "ANONYMOUS",
        action: "OWNER_RECOVERY_INSTRUCTIONS_VIEWED",
        targetType: "OWNER_AUTH",
        ipAddress: ip,
      });
      return NextResponse.json({
        ok: true,
        message:
          "For security, single-owner recovery requires server-level authorization. Run: node scripts/provision-owner.mjs --recover --email=\"<owner-email>\" --password=\"<new-password>\" on the host server.",
      });
    }

    /* -------- AUTHENTICATED OWNER SECURITY ACTIONS -------- */
    const session = await getAuthenticatedSession("OWNER");
    if (!session || !verifyCsrf(req, session)) {
      return NextResponse.json(
        { error: "Owner authentication & valid CSRF token required." },
        { status: 403 }
      );
    }

    if (action === "revoke_all_sessions") {
      revokeAllUserSessions(session.userId);
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "OWNER_ALL_SESSIONS_REVOKED",
        targetType: "USER",
        targetId: session.userId,
        ipAddress: ip,
      });
      const res = NextResponse.json({ ok: true, authenticated: false });
      clearSessionCookie(res, "OWNER");
      return res;
    }

    if (action === "change_password") {
      const currentPw = typeof body?.currentPassword === "string" ? body.currentPassword : "";
      const newPw = typeof body?.newPassword === "string" ? body.newPassword : "";
      const row = db
        .prepare("SELECT password_hash FROM users WHERE id = ? AND role = 'OWNER'")
        .get(session.userId) as { password_hash: string } | undefined;
      if (!row || !(await verifyPassword(currentPw, row.password_hash))) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
      }
      const pwErr = validatePasswordStrength(newPw);
      if (pwErr) return NextResponse.json({ error: pwErr }, { status: 400 });

      const newHash = await hashPassword(newPw);
      db.prepare(
        "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ? AND role = 'OWNER'"
      ).run(newHash, new Date().toISOString(), session.userId);
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "OWNER_PASSWORD_CHANGED",
        targetType: "USER",
        targetId: session.userId,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "setup_mfa") {
      const secret = generateTotpSecret();
      db.prepare("UPDATE users SET mfa_secret = ? WHERE id = ? AND role = 'OWNER'").run(
        secret,
        session.userId
      );
      const otpauthUrl = `otpauth://totp/JeevanRestaurant:${encodeURIComponent(
        session.email
      )}?secret=${secret}&issuer=JeevanRestaurant`;
      return NextResponse.json({ secret, otpauthUrl });
    }

    if (action === "enable_mfa") {
      const code = typeof body?.totpCode === "string" ? body.totpCode.trim() : "";
      const row = db
        .prepare("SELECT mfa_secret FROM users WHERE id = ? AND role = 'OWNER'")
        .get(session.userId) as { mfa_secret: string | null } | undefined;
      if (!row?.mfa_secret || !verifyTotpCode(row.mfa_secret, code)) {
        return NextResponse.json({ error: "Invalid 6-digit TOTP code." }, { status: 400 });
      }
      db.prepare("UPDATE users SET mfa_enabled = 1 WHERE id = ?").run(session.userId);
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "OWNER_MFA_ENABLED",
        targetType: "USER",
        targetId: session.userId,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true, mfaEnabled: true });
    }

    if (action === "disable_mfa") {
      db.prepare("UPDATE users SET mfa_enabled = 0, mfa_secret = NULL WHERE id = ?").run(
        session.userId
      );
      writeAuditLog({
        actorUserId: session.userId,
        actorRole: "OWNER",
        action: "OWNER_MFA_DISABLED",
        targetType: "USER",
        targetId: session.userId,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true, mfaEnabled: false });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
