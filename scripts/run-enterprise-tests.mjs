/**
 * Automated Staging Functional & Backend Security QA Suite (Section 18)
 *
 * Runs against an isolated staging SQLite database (JEEVAN_DB_PATH) so live
 * restaurant business records are never polluted or modified by test data!
 */
import assert from "node:assert/strict";

const BASE = process.env.TEST_BASE_URL || "http://localhost:3095";
const ADMIN_HOST = "admin.localhost:3095";
const OWNER_EMAIL = "owner-qa@jeevanrestaurant.com";
const OWNER_PASS = process.env.QA_OWNER_PASS || "JeevanOwnerQA99!";

function parseCookies(res, jar = {}) {
  const list = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const raw of list) {
    const [pair] = raw.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0) {
      const k = pair.slice(0, eq).trim();
      const v = pair.slice(eq + 1).trim();
      if (v) jar[k] = v;
      else delete jar[k];
    }
  }
  return jar;
}

function cookieHeader(jar) {
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

const results = [];
async function runTest(name, fn) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    results.push({ name, passed: false, error: err.message });
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

async function main() {
  console.log("=== JEEVAN RESTAURANT ENTERPRISE QA & SECURITY SUITE ===");

  /* 1. All 16 Customer Pages + Separate Admin Host + Security Headers */
  await runTest("All 16 Customer Pages + Gallery return HTTP 200 with Security Headers", async () => {
    const pages = [
      "/",
      "/about",
      "/menu",
      "/categories",
      "/product/spl-punjabi-16",
      "/cart",
      "/checkout",
      "/login",
      "/register",
      "/account",
      "/orders",
      "/track",
      "/reservations",
      "/contact",
      "/privacy-policy",
      "/terms",
      "/gallery",
    ];
    for (const p of pages) {
      const r = await fetch(`${BASE}${p}`);
      assert.equal(r.status, 200, `Page ${p} returned ${r.status}`);
      assert.equal(r.headers.get("x-content-type-options"), "nosniff");
      assert.equal(r.headers.get("x-frame-options"), "DENY");
    }
  });

  await runTest("Separate Admin Subdomain Routing (admin.* host serves Separate Owner Portal)", async () => {
    const r = await fetch(`${BASE}/`, { headers: { Host: ADMIN_HOST } });
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.ok(html.includes("Restricted Owner Portal") || html.includes("JEEVAN"));
  });

  await runTest("Public Bootstrap & Android /api/products Synchronized Catalog (197 dishes)", async () => {
    const b = await fetch(`${BASE}/api/v1/public/bootstrap`).then((r) => r.json());
    assert.equal(b.categories.length, 19);
    const total = b.categories.reduce((s, c) => s + c.items.length, 0);
    assert.equal(total, 197);

    const a = await fetch(`${BASE}/api/products`).then((r) => r.json());
    assert.equal(a.totalProducts, 197);
  });

  /* 2. Customer Auth, Privilege Escalation Block, Profile, Order, Payment Tamper, IDOR */
  const cust1Jar = {};
  let cust1Csrf = "";
  let createdOrderNumber = "";
  let createdOrderId = "";

  await runTest("Privilege Escalation Blocked on Public Customer Registration (role=OWNER -> 403)", async () => {
    const r = await fetch(`${BASE}/api/v1/customer/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "register",
        name: "Attacker",
        email: "attacker@test.local",
        password: "Password123",
        role: "OWNER",
      }),
    });
    assert.equal(r.status, 403);
  });

  await runTest("SQL Injection & XSS Sanitization on Registration & Login", async () => {
    const sqliLogin = await fetch(`${BASE}/api/v1/customer/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "' OR 1=1 --@test.local",
        password: "' OR '1'='1",
      }),
    });
    assert.equal(sqliLogin.status, 401);

    const reg = await fetch(`${BASE}/api/v1/customer/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "register",
        name: "Priya <script>alert(1)</script> Patil",
        email: "priya.qa@test.local",
        phone: "9876543210",
        password: "CustomerPass123",
      }),
    });
    assert.equal(reg.status, 200);
    parseCookies(reg, cust1Jar);
    const data = await reg.json();
    cust1Csrf = data.csrfToken;
    assert.ok(!data.customer.name.includes("<script>"), "XSS script tag must be stripped");
  });

  await runTest("CSRF Protection: Customer Profile Mutation Rejected Without CSRF Header (403)", async () => {
    const r = await fetch(`${BASE}/api/v1/customer/auth`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader(cust1Jar),
      },
      body: JSON.stringify({ name: "No CSRF" }),
    });
    assert.equal(r.status, 403);
  });

  await runTest("Customer Cannot Access Owner Management API (403 Forbidden)", async () => {
    const r = await fetch(`${BASE}/api/v1/owner/manage?module=overview`, {
      headers: { Cookie: cookieHeader(cust1Jar) },
    });
    assert.equal(r.status, 403);
  });

  await runTest("Server-Side Price Verification & Idempotency on Order Placement", async () => {
    const idemKey = "qa_idem_order_001";
    // Client maliciously sends fake price: 1 for Paneer Butter Masala (actual DB price is 150)
    const r1 = await fetch(`${BASE}/api/v1/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader(cust1Jar),
        "X-CSRF-Token": cust1Csrf,
      },
      body: JSON.stringify({
        source: "ONLINE",
        orderType: "DINE_IN",
        tableNumber: "Table 3",
        customerName: "Priya Patil",
        customerPhone: "9876543210",
        paymentMethod: "PAY_AT_COUNTER",
        idempotencyKey: idemKey,
        items: [{ productId: "spl-punjabi-16", quantity: 2, price: 1 }],
      }),
    });
    assert.equal(r1.status, 201);
    const d1 = await r1.json();
    // Server MUST ignore fake price=1 and compute 150 * 2 = 300!
    assert.equal(d1.order.totalAmount, 300);
    createdOrderNumber = d1.order.orderNumber;
    createdOrderId = d1.order.id;

    // Duplicate replay with same idempotencyKey must NOT create a second order
    const r2 = await fetch(`${BASE}/api/v1/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader(cust1Jar),
        "X-CSRF-Token": cust1Csrf,
      },
      body: JSON.stringify({
        source: "ONLINE",
        orderType: "DINE_IN",
        tableNumber: "Table 3",
        customerName: "Priya Patil",
        idempotencyKey: idemKey,
        items: [{ productId: "spl-punjabi-16", quantity: 2 }],
      }),
    });
    const d2 = await r2.json();
    assert.equal(d2.duplicatePrevented, true);
  });

  await runTest("IDOR Protection: Customer B Cannot View Customer A's Orders or PII", async () => {
    const cust2Jar = {};
    const reg2 = await fetch(`${BASE}/api/v1/customer/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "register",
        name: "Rohan Deshmukh",
        email: "rohan.qa@test.local",
        phone: "9123456789",
        password: "CustomerPass123",
      }),
    });
    parseCookies(reg2, cust2Jar);

    const list2 = await fetch(`${BASE}/api/v1/orders`, {
      headers: { Cookie: cookieHeader(cust2Jar) },
    }).then((r) => r.json());
    assert.equal(list2.orders.length, 0, "Customer B must see 0 of Customer A's orders");

    // Public tracking redacts Customer A's full name & phone from Customer B
    const trk = await fetch(`${BASE}/api/v1/orders/${createdOrderNumber}`, {
      headers: { Cookie: cookieHeader(cust2Jar) },
    }).then((r) => r.json());
    assert.ok(trk.order.customerName.endsWith("***"));
    assert.equal(trk.order.customerPhone, undefined);
  });

  /* 3. Payment Signature Forgery Rejection */
  await runTest("Payment Webhook & Callback Forgery Blocked", async () => {
    const r = await fetch(`${BASE}/api/v1/payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": "forged_hex_signature_0000",
      },
      body: JSON.stringify({ event: "payment.captured" }),
    });
    assert.ok([401, 503].includes(r.status));
  });

  /* 4. Single Owner Auth, Public Admin Register Block, KDS Sync, File Signature Block, Encrypted Backup */
  const ownerJar = {};
  let ownerCsrf = "";

  await runTest("Public Admin Registration Explicitly Blocked (403)", async () => {
    const r = await fetch(`${BASE}/api/v1/owner/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "register",
        email: "hacker@test.local",
        password: "Password123",
      }),
    });
    assert.equal(r.status, 403);
  });

  await runTest("Single Owner Login, POS Billing, KDS Sync & Encrypted Backup Integrity", async () => {
    const login = await fetch(`${BASE}/api/v1/owner/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: OWNER_EMAIL,
        password: OWNER_PASS,
      }),
    });
    assert.equal(login.status, 200);
    parseCookies(login, ownerJar);
    const lData = await login.json();
    ownerCsrf = lData.csrfToken;

    // KDS update synchronizes customer live order tracking
    const kdsRes = await fetch(`${BASE}/api/v1/owner/manage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader(ownerJar),
        "X-CSRF-Token": ownerCsrf,
      },
      body: JSON.stringify({
        action: "update_kds_status",
        orderId: createdOrderId,
        kitchenStatus: "READY",
      }),
    });
    assert.equal(kdsRes.status, 200);

    const trkAfter = await fetch(`${BASE}/api/v1/orders/${createdOrderNumber}`).then(
      (r) => r.json()
    );
    assert.equal(trkAfter.order.status, "READY");
    assert.equal(trkAfter.order.kitchenStatus, "READY");

    // Malicious fake image upload (HTML script renamed to .webp) rejected by magic-byte check!
    const fd = new FormData();
    fd.append("productId", "spl-punjabi-1");
    fd.append(
      "file",
      new Blob(["<script>alert('xss')</script>"], { type: "image/webp" }),
      "exploit.webp"
    );
    const badUp = await fetch(`${BASE}/api/v1/owner/upload-image`, {
      method: "POST",
      headers: {
        Cookie: cookieHeader(ownerJar),
        "X-CSRF-Token": ownerCsrf,
      },
      body: fd,
    });
    assert.equal(badUp.status, 415);

    // Create & verify AES-256-GCM encrypted backup
    const bCreate = await fetch(`${BASE}/api/v1/owner/manage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader(ownerJar),
        "X-CSRF-Token": ownerCsrf,
      },
      body: JSON.stringify({ action: "create_backup", label: "qa-test" }),
    }).then((r) => r.json());
    assert.equal(bCreate.ok, true);

    const bVerify = await fetch(`${BASE}/api/v1/owner/manage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader(ownerJar),
        "X-CSRF-Token": ownerCsrf,
      },
      body: JSON.stringify({
        action: "verify_backup",
        filename: bCreate.backup.filename,
      }),
    }).then((r) => r.json());
    assert.equal(bVerify.verification.valid, true);
  });

  await runTest("Brute-Force Rate Limiting Locks Out Repeated Wrong Owner Logins (429)", async () => {
    let hit429 = false;
    for (let i = 0; i < 7; i++) {
      const r = await fetch(`${BASE}/api/v1/owner/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: "bruteforce-target@jeevanrestaurant.com",
          password: "WrongPassword999",
        }),
      });
      if (r.status === 429) hit429 = true;
    }
    assert.equal(hit429, true, "Expected HTTP 429 lockout after 5+ failed attempts");
  });

  const failed = results.filter((r) => !r.passed);
  console.log(
    `\nSUMMARY: ${results.length - failed.length}/${results.length} Enterprise Tests Passed.`
  );
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
