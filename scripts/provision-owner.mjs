/**
 * Protected Backend CLI for Single-Owner Provisioning & Recovery
 *
 * Strictly enforces:
 * - Exactly ONE OWNER account in the database (idx_single_owner unique partial index)
 * - No hardcoded default passwords in source code
 * - No public web admin registration
 * - Bcrypt (cost factor 12) password hashing
 *
 * Usage (Initial Provisioning):
 *   node scripts/provision-owner.mjs --email="owner@jeevanrestaurant.com" --name="Jeevan Owner" --password="<strong-password>"
 *
 * Usage (Password Recovery):
 *   node scripts/provision-owner.mjs --recover --email="owner@jeevanrestaurant.com" --password="<new-strong-password>"
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH =
  process.env.JEEVAN_DB_PATH || path.join(DATA_DIR, "jeevan-enterprise.sqlite");

function parseArg(flag) {
  const found = process.argv.find((a) => a.startsWith(`${flag}=`));
  return found ? found.slice(flag.length + 1) : null;
}

async function main() {
  const isRecover = process.argv.includes("--recover");
  const email = (parseArg("--email") || process.env.OWNER_EMAIL || "")
    .trim()
    .toLowerCase();
  const name = (parseArg("--name") || "Jeevan Restaurant Owner").trim();
  const password = parseArg("--password") || process.env.OWNER_INITIAL_PASSWORD || "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    console.error("ERROR: Provide a valid --email=<owner-email>");
    process.exit(1);
  }
  if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    console.error(
      "ERROR: Provide --password=<at least 8 chars with letters and numbers>"
    );
    process.exit(1);
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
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
    CREATE UNIQUE INDEX IF NOT EXISTS idx_single_owner ON users(role) WHERE role = 'OWNER';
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
  `);

  const existingOwner = db
    .prepare("SELECT id, email FROM users WHERE role = 'OWNER'")
    .get();

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date().toISOString();

  if (existingOwner) {
    if (!isRecover) {
      console.error(
        `ERROR: Single OWNER account already exists (${existingOwner.email}). Cannot create a second OWNER. Use --recover to reset the existing OWNER password.`
      );
      process.exit(1);
    }
    if (existingOwner.email.toLowerCase() !== email) {
      console.error("ERROR: Email does not match the registered OWNER account.");
      process.exit(1);
    }

    db.prepare(
      "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ? AND role = 'OWNER'"
    ).run(passwordHash, now, existingOwner.id);
    // Revoke all active owner sessions on password reset
    db.prepare(
      "UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL"
    ).run(Date.now(), existingOwner.id);
    db.prepare(
      `INSERT INTO audit_logs (id, actor_user_id, actor_role, action, target_type, target_id, ip_address, metadata_json, created_at)
       VALUES (?, ?, 'SYSTEM', 'OWNER_PASSWORD_RECOVERED_CLI', 'USER', ?, '127.0.0.1', '{}', ?)`
    ).run(`aud_${crypto.randomUUID()}`, existingOwner.id, existingOwner.id, now);

    console.log(`SUCCESS: Recovered OWNER account (${email}) and revoked prior sessions.`);
    return;
  }

  const ownerId = `usr_owner_${crypto.randomUUID()}`;
  db.prepare(
    `INSERT INTO users (id, role, email, phone, name, password_hash, status, mfa_enabled, created_at, updated_at)
     VALUES (?, 'OWNER', ?, '093594 81210', ?, ?, 'ACTIVE', 0, ?, ?)`
  ).run(ownerId, email, name, passwordHash, now, now);

  db.prepare(
    `INSERT INTO audit_logs (id, actor_user_id, actor_role, action, target_type, target_id, ip_address, metadata_json, created_at)
     VALUES (?, ?, 'SYSTEM', 'OWNER_PROVISIONED_CLI', 'USER', ?, '127.0.0.1', ?, ?)`
  ).run(
    `aud_${crypto.randomUUID()}`,
    ownerId,
    ownerId,
    JSON.stringify({ email }),
    now
  );

  console.log(`SUCCESS: Provisioned single OWNER account for ${email}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
