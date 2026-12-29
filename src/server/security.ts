import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb, getDbPath } from "./db";

export const CUSTOMER_COOKIE = "jeevan_customer_sid";
export const OWNER_COOKIE = "jeevan_owner_sid";
const BCRYPT_ROUNDS = 12;

export interface AuthenticatedSession {
  sessionId: string;
  userId: string;
  role: "OWNER" | "CUSTOMER";
  email: string;
  name: string;
  phone: string;
  csrfToken: string;
  mfaEnabled: boolean;
}

/* ---------------- PASSWORD HASHING (BCRYPT COST 12) ---------------- */

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function validatePasswordStrength(pw: string): string | null {
  if (typeof pw !== "string" || pw.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (pw.length > 128) {
    return "Password must not exceed 128 characters.";
  }
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) {
    return "Password must contain at least one letter and one number.";
  }
  return null;
}

/* ---------------- INPUT SANITIZATION & XSS PROTECTION ---------------- */

export function sanitizeText(input: unknown, maxLen = 500): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/[<>]/g, (ch) => (ch === "<" ? "‹" : "›"))
    .trim()
    .slice(0, maxLen);
}

export function validateEmail(email: unknown): string | null {
  if (typeof email !== "string") return null;
  const trimmed = email.trim().toLowerCase();
  if (trimmed.length > 160) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) ? trimmed : null;
}

export function validatePhone(phone: unknown): string {
  if (typeof phone !== "string") return "";
  return phone.replace(/[^\d+\s-]/g, "").trim().slice(0, 20);
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 64);
  return req.headers.get("x-real-ip")?.slice(0, 64) || "127.0.0.1";
}

/* ---------------- PERSISTENT RATE LIMITING & BRUTE-FORCE GUARD ---------------- */

export function checkRateLimit(
  key: string,
  maxAttempts = 5,
  windowMs = 15 * 60 * 1000,
  lockoutMs = 15 * 60 * 1000
): { allowed: boolean; retryAfterSec: number } {
  const db = getDb();
  const now = Date.now();
  const row = db
    .prepare(
      "SELECT attempts, window_start, locked_until FROM rate_limits WHERE key = ?"
    )
    .get(key) as
    | { attempts: number; window_start: number; locked_until: number }
    | undefined;

  if (row && row.locked_until > now) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((row.locked_until - now) / 1000),
    };
  }

  if (!row || now - row.window_start > windowMs) {
    db.prepare(
      "INSERT OR REPLACE INTO rate_limits (key, attempts, window_start, locked_until) VALUES (?, 1, ?, 0)"
    ).run(key, now);
    return { allowed: true, retryAfterSec: 0 };
  }

  const nextAttempts = row.attempts + 1;
  const lockedUntil = nextAttempts > maxAttempts ? now + lockoutMs : 0;
  db.prepare(
    "UPDATE rate_limits SET attempts = ?, locked_until = ? WHERE key = ?"
  ).run(nextAttempts, lockedUntil, key);

  if (lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil(lockoutMs / 1000),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function clearRateLimit(key: string): void {
  getDb().prepare("DELETE FROM rate_limits WHERE key = ?").run(key);
}

/* ---------------- SESSION & COOKIE MANAGEMENT ---------------- */

function sha256Hex(val: string): string {
  return crypto.createHash("sha256").update(val).digest("hex");
}

export function createSession(params: {
  userId: string;
  role: "OWNER" | "CUSTOMER";
  ip: string;
  userAgent: string;
  rememberMe?: boolean;
}): { rawToken: string; csrfToken: string; expiresAt: number } {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = sha256Hex(rawToken);
  const csrfToken = crypto.randomBytes(24).toString("hex");
  const sessionId = `ses_${crypto.randomUUID()}`;

  const ttlMs = params.rememberMe
    ? 14 * 24 * 60 * 60 * 1000 // 14 days
    : params.role === "OWNER"
    ? 8 * 60 * 60 * 1000 // 8 hours for Owner
    : 24 * 60 * 60 * 1000; // 24 hours for Customer

  const expiresAt = Date.now() + ttlMs;
  db.prepare(
    `INSERT INTO sessions (id, token_hash, user_id, role, csrf_token, ip_address, user_agent, remember_me, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    sessionId,
    tokenHash,
    params.userId,
    params.role,
    csrfToken,
    params.ip.slice(0, 64),
    params.userAgent.slice(0, 250),
    params.rememberMe ? 1 : 0,
    expiresAt,
    new Date().toISOString()
  );

  return { rawToken, csrfToken, expiresAt };
}

export function attachSessionCookie(
  res: NextResponse,
  role: "OWNER" | "CUSTOMER",
  rawToken: string,
  expiresAt: number
): void {
  const cookieName = role === "OWNER" ? OWNER_COOKIE : CUSTOMER_COOKIE;
  res.cookies.set(cookieName, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: role === "OWNER" ? "strict" : "lax",
    path: "/",
    maxAge: Math.max(60, Math.floor((expiresAt - Date.now()) / 1000)),
  });
}

export function clearSessionCookie(
  res: NextResponse,
  role: "OWNER" | "CUSTOMER"
): void {
  const cookieName = role === "OWNER" ? OWNER_COOKIE : CUSTOMER_COOKIE;
  res.cookies.set(cookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: role === "OWNER" ? "strict" : "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthenticatedSession(
  expectedRole: "OWNER" | "CUSTOMER"
): Promise<AuthenticatedSession | null> {
  const cookieStore = await cookies();
  const cookieName =
    expectedRole === "OWNER" ? OWNER_COOKIE : CUSTOMER_COOKIE;
  const rawToken = cookieStore.get(cookieName)?.value;
  if (!rawToken || rawToken.length < 32) return null;

  const tokenHash = sha256Hex(rawToken);
  const db = getDb();
  const row = db
    .prepare(
      `SELECT s.id as session_id, s.user_id, s.role, s.csrf_token, s.expires_at, s.revoked_at,
              u.email, u.name, u.phone, u.status, u.mfa_enabled, u.role as user_actual_role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        session_id: string;
        user_id: string;
        role: "OWNER" | "CUSTOMER";
        csrf_token: string;
        expires_at: number;
        revoked_at: number | null;
        email: string;
        name: string;
        phone: string | null;
        status: string;
        mfa_enabled: number;
        user_actual_role: "OWNER" | "CUSTOMER";
      }
    | undefined;

  if (!row) return null;
  if (row.revoked_at || row.expires_at < Date.now()) return null;
  if (row.status !== "ACTIVE") return null;
  // Strict privilege boundary check: both session role AND DB user role MUST match expectedRole
  if (row.role !== expectedRole || row.user_actual_role !== expectedRole) {
    return null;
  }

  return {
    sessionId: row.session_id,
    userId: row.user_id,
    role: row.user_actual_role,
    email: row.email,
    name: row.name,
    phone: row.phone || "",
    csrfToken: row.csrf_token,
    mfaEnabled: Boolean(row.mfa_enabled),
  };
}

export function revokeSessionById(sessionId: string): void {
  getDb()
    .prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?")
    .run(Date.now(), sessionId);
}

export function revokeAllUserSessions(userId: string): void {
  getDb()
    .prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL")
    .run(Date.now(), userId);
}

/* ---------------- CSRF VERIFICATION ---------------- */

export function verifyCsrf(
  req: Request,
  session: AuthenticatedSession
): boolean {
  const headerToken = req.headers.get("x-csrf-token") || "";
  if (!headerToken || headerToken.length !== session.csrfToken.length) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(
      Buffer.from(headerToken),
      Buffer.from(session.csrfToken)
    );
  } catch {
    return false;
  }
}

/* ---------------- TOTP MFA (RFC 6238) ---------------- */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateTotpSecret(): string {
  const bytes = crypto.randomBytes(20);
  let secret = "";
  for (let i = 0; i < bytes.length; i++) {
    secret += BASE32_ALPHABET[bytes[i] % 32];
  }
  return secret;
}

function decodeBase32(str: string): Buffer {
  const clean = str.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const ch of clean) {
    const val = BASE32_ALPHABET.indexOf(ch);
    if (val >= 0) bits += val.toString(2).padStart(5, "0");
  }
  const out: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    out.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(out);
}

function computeTotp(secret: string, counter: number): string {
  const key = decodeBase32(secret);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

export function verifyTotpCode(secret: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const step = Math.floor(Date.now() / 30000);
  for (const windowOffset of [-1, 0, 1]) {
    if (computeTotp(secret, step + windowOffset) === code) {
      return true;
    }
  }
  return false;
}

/* ---------------- MAGIC-BYTE FILE SIGNATURE VALIDATION ---------------- */

export function validateImageBufferSignature(
  buf: Buffer
): { valid: boolean; detectedFormat: "webp" | "jpeg" | "png" | null } {
  if (!buf || buf.length < 16) {
    return { valid: false, detectedFormat: null };
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { valid: true, detectedFormat: "webp" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { valid: true, detectedFormat: "png" };
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { valid: true, detectedFormat: "jpeg" };
  }
  return { valid: false, detectedFormat: null };
}

export function safeImageFilenameSlug(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (!clean || clean.includes("..")) {
    throw new Error("Invalid filename.");
  }
  return `${clean}.webp`;
}

/* ---------------- SANITIZED AUDIT LOGGING ---------------- */

const SENSITIVE_KEY_RE = /password|secret|token|apikey|api_key|cvv|card|hash|signature/i;

function scrubMetadata(obj: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEY_RE.test(k)) {
      clean[k] = "[REDACTED]";
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      clean[k] = scrubMetadata(v as Record<string, unknown>);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export function writeAuditLog(params: {
  actorUserId?: string | null;
  actorRole: "OWNER" | "CUSTOMER" | "SYSTEM" | "ANONYMOUS";
  action: string;
  targetType: string;
  targetId?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}): void {
  try {
    const db = getDb();
    const safeMeta = params.metadata ? scrubMetadata(params.metadata) : {};
    db.prepare(
      `INSERT INTO audit_logs (id, actor_user_id, actor_role, action, target_type, target_id, ip_address, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `aud_${crypto.randomUUID()}`,
      params.actorUserId || null,
      params.actorRole,
      params.action.slice(0, 80),
      params.targetType.slice(0, 60),
      (params.targetId || "").slice(0, 80),
      (params.ipAddress || "").slice(0, 64),
      JSON.stringify(safeMeta),
      new Date().toISOString()
    );
  } catch {
    // Do not crash request if audit write fails
  }
}

/* ---------------- ENCRYPTED DATABASE BACKUP & RESTORE ---------------- */

const BACKUP_DIR = path.join(process.cwd(), "backups", "encrypted");

function getBackupEncryptionKey(): Buffer {
  const rawSecret =
    process.env.BACKUP_ENCRYPTION_KEY ||
    process.env.ADMIN_SESSION_SECRET ||
    "jeevan-local-dev-backup-key-override-in-prod-env";
  return crypto.createHash("sha256").update(rawSecret).digest();
}

export function createEncryptedBackup(label = "manual"): {
  filename: string;
  sizeBytes: number;
  sha256: string;
  createdAt: string;
} {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
  const db = getDb();
  // Checkpoint WAL so the main SQLite file is 100% up-to-date and consistent
  db.exec("PRAGMA wal_checkpoint(TRUNCATE);");

  const plainBytes = fs.readFileSync(getDbPath());
  const plainSha256 = sha256Hex(plainBytes.toString("base64"));

  const key = getBackupEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainBytes), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const envelope = JSON.stringify({
    version: 1,
    algorithm: "aes-256-gcm",
    createdAt: new Date().toISOString(),
    label: sanitizeText(label, 40),
    iv: iv.toString("hex"),
    authTag: authTag.toString("hex"),
    plainSha256,
    ciphertextBase64: encrypted.toString("base64"),
  });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `jeevan-backup-${stamp}.enc.json`;
  const outPath = path.join(BACKUP_DIR, filename);
  fs.writeFileSync(outPath, envelope, "utf8");

  return {
    filename,
    sizeBytes: Buffer.byteLength(envelope),
    sha256: plainSha256,
    createdAt: new Date().toISOString(),
  };
}

export function listEncryptedBackups(): Array<{
  filename: string;
  sizeBytes: number;
  createdAt: string;
}> {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith(".enc.json"))
    .map((filename) => {
      const st = fs.statSync(path.join(BACKUP_DIR, filename));
      return {
        filename,
        sizeBytes: st.size,
        createdAt: st.mtime.toISOString(),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function verifyEncryptedBackupIntegrity(filename: string): {
  valid: boolean;
  createdAt?: string;
  sha256?: string;
  bytesRestorable?: number;
} {
  const safeName = path.basename(filename);
  const fullPath = path.join(BACKUP_DIR, safeName);
  if (!fs.existsSync(fullPath)) return { valid: false };

  try {
    const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
    const key = getBackupEncryptionKey();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(parsed.iv, "hex")
    );
    decipher.setAuthTag(Buffer.from(parsed.authTag, "hex"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(parsed.ciphertextBase64, "base64")),
      decipher.final(),
    ]);
    const actualSha = sha256Hex(plain.toString("base64"));
    if (actualSha !== parsed.plainSha256) return { valid: false };
    // Verify SQLite magic header ("SQLite format 3\0")
    if (plain.subarray(0, 15).toString("ascii") !== "SQLite format 3") {
      return { valid: false };
    }
    return {
      valid: true,
      createdAt: parsed.createdAt,
      sha256: actualSha,
      bytesRestorable: plain.length,
    };
  } catch {
    return { valid: false };
  }
}
