const env = Object.fromEntries(
  (await import("node:fs")).readFileSync(".env.local", "utf8")
    .split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.split("=")[0], l.slice(l.indexOf("=") + 1).trim()])
);
const H = { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${env.SUPABASE_PUBLISHABLE_KEY}`, "Content-Type": "application/json" };
const rpc = (p) => fetch(`${env.SUPABASE_URL}/rest/v1/rpc/place_web_order`, { method: "POST", headers: H, body: JSON.stringify({ p }) }).then(async (r) => [r.status, await r.text()]);

const menu = await fetch(`${env.SUPABASE_URL}/rest/v1/menu_items?select=external_id,price&external_id=in.(spl-punjabi-16,cold-3)`, { headers: H }).then((r) => r.json());
console.log("anon menu read:", JSON.stringify(menu));
const priv = await fetch(`${env.SUPABASE_URL}/rest/v1/orders?select=id`, { headers: H }).then((r) => r.json());
console.log("anon orders read (expect []):", JSON.stringify(priv));

const base = { external_ref: "test-ref-1", order_number: "JVN-TEST1", customer_name: "Bridge Test", customer_phone: "9999999999", order_type: "DINE_IN", table_number: "1", payment_method: "PAY_AT_COUNTER", discount_amount: 10, items: [{ external_id: "spl-punjabi-16", quantity: 2 }, { external_id: "cold-3", quantity: 1 }] };
console.log("wrong secret:", await rpc({ ...base, secret: "nope" }));
console.log("valid:", await rpc({ ...base, secret: env.SUPABASE_WEB_ORDER_SECRET }));
console.log("duplicate:", await rpc({ ...base, secret: env.SUPABASE_WEB_ORDER_SECRET }));
console.log("bad item:", await rpc({ ...base, external_ref: "test-ref-2", items: [{ external_id: "nope", quantity: 1 }], secret: env.SUPABASE_WEB_ORDER_SECRET }));
