"use client";

import React, { useEffect, useState, useCallback } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Plus,
  Upload,
  Printer,
  Check,
  ShieldAlert,
  Download,
  RefreshCw,
  Trash2,
} from "lucide-react";

interface SecondaryModuleProps {
  activeModule: string;
  csrfToken: string;
  ownerProfile: { id: string; email: string; name: string; phone: string; mfaEnabled: boolean };
  onFlash: (msg: string) => void;
  onRefreshOwner: () => void;
}

export function OwnerSecondaryModules({
  activeModule,
  csrfToken,
  ownerProfile,
  onFlash,
  onRefreshOwner,
}: SecondaryModuleProps) {
  const [data, setData] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);

  // POS State
  const [posSearch, setPosSearch] = useState("");
  const [posCart, setPosCart] = useState<
    Array<{ id: string; en: string; price: number; qty: number }>
  >([]);
  const [posCustomer, setPosCustomer] = useState("Walk-in Guest");
  const [posDiscount, setPosDiscount] = useState(0);
  const [posPayMethod, setPosPayMethod] = useState("CASH");

  // Generic Forms
  const [invEdit, setInvEdit] = useState<{ id: string; qty: number; reason: string } | null>(null);
  const [staffForm, setStaffForm] = useState({ fullName: "", roleTitle: "", phone: "", shift: "Full Day" });
  const [qrForm, setQrForm] = useState({ tableNumber: "", label: "", capacity: 4 });
  const [offerForm, setOfferForm] = useState({ code: "", titleEn: "", discountType: "PERCENT", discountValue: 10, minOrderAmount: 200 });
  const [expForm, setExpForm] = useState({ title: "", category: "Ingredients", amount: "", expenseDate: new Date().toISOString().slice(0, 10) });
  const [webSettings, setWebSettings] = useState<Record<string, string>>({});
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; code: string } | null>(null);
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [ownerEdit, setOwnerEdit] = useState({ name: ownerProfile.name, phone: ownerProfile.phone });
  const [backupCheckMsg, setBackupCheckMsg] = useState("");

  const apiFetchModule = useCallback(async (mod: string) => {
    setLoading(true);
    try {
      const mapMod: Record<string, string> = {
        pos: "products",
        kds: "kds",
        photos: "photos",
        inventory: "inventory",
        customers: "customers",
        payments: "payments",
        analytics: "analytics",
        reservations: "reservations",
        staff: "staff",
        qrs: "qrs",
        website: "website",
        offers: "offers",
        expenses: "expenses",
        reports: "analytics",
        backups: "backups",
        security: "security",
      };
      const target = mapMod[mod];
      if (!target) {
        setLoading(false);
        return;
      }
      const res = await fetch(`/api/v1/owner/manage?module=${target}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (mod === "website" && json.settings) {
          setWebSettings(json.settings);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    apiFetchModule(activeModule);
  }, [activeModule, apiFetchModule]);

  const postManage = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/v1/owner/manage", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json?.error || "Action failed");
      return null;
    }
    return json;
  };

  /* ---------------- 3. POS BILLING ---------------- */
  if (activeModule === "pos") {
    const products = ((data.products as Array<Record<string, unknown>>) || []).filter(
      (p) => p.price !== null && Boolean(p.available)
    );
    const filtered = products
      .filter((p) =>
        String(p.en).toLowerCase().includes(posSearch.toLowerCase()) ||
        String(p.mr).includes(posSearch)
      )
      .slice(0, 24);
    const posSubtotal = posCart.reduce((s, i) => s + i.price * i.qty, 0);
    const posTotal = Math.max(0, posSubtotal - posDiscount);

    const submitPosBill = async () => {
      if (posCart.length === 0) return;
      const res = await fetch("/api/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({
          source: "POS",
          orderType: "DINE_IN",
          customerName: posCustomer,
          paymentMethod: posPayMethod,
          posManualDiscount: posDiscount,
          items: posCart.map((c) => ({ productId: c.id, quantity: c.qty })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json?.error || "POS Billing failed");
        return;
      }
      onFlash(`POS Invoice ${json.order.orderNumber} generated (₹${json.order.totalAmount})`);
      setPosCart([]);
      setPosDiscount(0);
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-gold-500/25 bg-forest-900/50 p-5 space-y-4">
          <input
            type="search"
            value={posSearch}
            onChange={(e) => setPosSearch(e.target.value)}
            placeholder="Search dish for instant POS billing..."
            className="w-full rounded-xl border border-gold-500/30 bg-forest-950 px-4 py-2.5 text-sm text-cream-50"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[520px] overflow-y-auto">
            {filtered.map((p) => (
              <button
                key={String(p.id)}
                type="button"
                onClick={() => {
                  setPosCart((prev) => {
                    const ex = prev.find((x) => x.id === String(p.id));
                    if (ex) {
                      return prev.map((x) =>
                        x.id === ex.id ? { ...x, qty: x.qty + 1 } : x
                      );
                    }
                    return [
                      ...prev,
                      {
                        id: String(p.id),
                        en: String(p.en),
                        price: Number(p.price),
                        qty: 1,
                      },
                    ];
                  });
                }}
                className="rounded-xl border border-gold-500/25 bg-forest-950 p-3 text-left hover:border-gold-400 cursor-pointer"
              >
                <div className="text-xs font-bold text-cream-50 line-clamp-1">
                  {String(p.en)}
                </div>
                <div className="text-[11px] font-marathi text-gold-300/80">
                  {String(p.mr)}
                </div>
                <div className="mt-1 text-sm font-bold text-gold-400">
                  ₹{String(p.price_display)}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-gold-500/35 bg-forest-950 p-5 space-y-4">
          <h3 className="font-serif text-xl font-bold text-gold-300">
            POS Register &amp; Receipt
          </h3>
          <input
            type="text"
            value={posCustomer}
            onChange={(e) => setPosCustomer(e.target.value)}
            placeholder="Customer Name / Table"
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs text-cream-50"
          />
          <div className="space-y-2 max-h-60 overflow-y-auto divide-y divide-gold-500/15 text-xs">
            {posCart.map((c) => (
              <div key={c.id} className="pt-2 flex items-center justify-between">
                <span>
                  {c.en} × {c.qty}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gold-300">₹{c.price * c.qty}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPosCart((prev) => prev.filter((x) => x.id !== c.id))
                    }
                    className="text-rose-400 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-cream-200/70 mb-1">Discount (₹)</label>
              <input
                type="number"
                min={0}
                value={posDiscount}
                onChange={(e) => setPosDiscount(Number(e.target.value))}
                className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-cream-200/70 mb-1">Payment Mode</label>
              <select
                value={posPayMethod}
                onChange={(e) => setPosPayMethod(e.target.value)}
                className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2"
              >
                <option value="CASH">CASH</option>
                <option value="UPI_QR">UPI</option>
                <option value="CARD_POS">CARD POS</option>
              </select>
            </div>
          </div>

          <div className="border-t border-gold-500/25 pt-3 flex justify-between text-lg font-bold text-gold-300">
            <span>Net Payable</span>
            <span>₹{posTotal}</span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={submitPosBill}
              className="flex-1 rounded-full bg-gold-500 py-3 text-xs font-bold text-forest-950 cursor-pointer"
            >
              Generate Bill &amp; Record Paid
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-full border border-gold-500/40 px-4 py-3 text-xs font-semibold text-gold-300 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- 4. KITCHEN DISPLAY SYSTEM (KDS) ---------------- */
  if (activeModule === "kds") {
    const activeTickets = ((data.orders as Array<Record<string, unknown>>) || []).filter(
      (o) => !["COMPLETED", "CANCELLED", "REJECTED"].includes(String(o.status))
    );
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-2xl font-bold text-gold-300">
            Live Kitchen Display System ({activeTickets.length} Active Tickets)
          </h3>
          <button
            type="button"
            onClick={() => apiFetchModule("kds")}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/35 px-4 py-2 text-xs text-gold-300 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh Kitchen Queue
          </button>
        </div>
        {activeTickets.length === 0 ? (
          <div className="rounded-2xl border border-gold-500/20 bg-forest-900/40 p-12 text-center text-sm text-cream-200/70">
            Kitchen queue is clear — no pending preparation tickets.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeTickets.map((ord) => (
              <div
                key={String(ord.id)}
                className="rounded-2xl border border-gold-500/35 bg-forest-950 p-5 space-y-3"
              >
                <div className="flex justify-between items-center border-b border-gold-500/20 pb-2">
                  <span className="font-mono text-base font-bold text-gold-300">
                    {String(ord.order_number)}
                  </span>
                  <span className="rounded-full bg-gold-500/20 px-2.5 py-0.5 text-xs font-bold text-gold-300">
                    {String(ord.kitchen_status)}
                  </span>
                </div>
                <div className="text-xs text-cream-200/80">
                  {String(ord.order_type)} {ord.table_number ? `• ${ord.table_number}` : ""}
                </div>
                <div className="space-y-1 text-xs font-semibold text-cream-50">
                  {((ord.items as Array<Record<string, unknown>>) || []).map((it, idx) => (
                    <div key={idx}>
                      {String(it.quantity)} × {String(it.en)} ({String(it.mr)})
                    </div>
                  ))}
                </div>
                {Boolean(ord.notes) && (
                  <p className="rounded-lg bg-amber-500/15 p-2 text-[11px] text-amber-200">
                    Note: {String(ord.notes)}
                  </p>
                )}
                <div className="grid grid-cols-3 gap-1.5 pt-2">
                  {(["IN_KITCHEN", "READY", "SERVED"] as const).map((ks) => (
                    <button
                      key={ks}
                      type="button"
                      onClick={async () => {
                        await postManage({
                          action: "update_kds_status",
                          orderId: ord.id,
                          kitchenStatus: ks,
                        });
                        onFlash(`Order ${ord.order_number} -> ${ks}`);
                        apiFetchModule("kds");
                      }}
                      className="rounded-lg border border-gold-500/35 bg-forest-900 py-1.5 text-[10px] font-bold text-gold-300 hover:bg-gold-500 hover:text-forest-950 cursor-pointer"
                    >
                      {ks.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 7. PRODUCT PHOTO MANAGEMENT ---------------- */
  if (activeModule === "photos") {
    const audit = (data.photoAudit as Record<string, number>) || {};
    const products = (data.products as Array<Record<string, unknown>>) || [];

    const handleUpload = async (productId: string, file: File) => {
      const fd = new FormData();
      fd.append("productId", productId);
      fd.append("file", file);
      const res = await fetch("/api/v1/owner/upload-image", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json?.error || "Upload failed");
        return;
      }
      onFlash(`Uploaded & SHA-256 verified WebP image: ${json.imageUrl}`);
      apiFetchModule("photos");
    };

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-gold-500/25 bg-forest-900/60 p-4">
            <div className="text-xs text-cream-200/70">DB Menu Products</div>
            <div className="text-2xl font-bold text-gold-300">
              {audit.totalProductsInDb ?? 0}
            </div>
          </div>
          <div className="rounded-2xl border border-gold-500/25 bg-forest-900/60 p-4">
            <div className="text-xs text-cream-200/70">WebP Files on Disk</div>
            <div className="text-2xl font-bold text-gold-300">
              {audit.totalWebpFilesOnDisk ?? 0}
            </div>
          </div>
          <div className="rounded-2xl border border-gold-500/25 bg-forest-900/60 p-4">
            <div className="text-xs text-cream-200/70">1-to-1 Unique Matched</div>
            <div className="text-2xl font-bold text-emerald-400">
              {audit.verifiedUniqueMatched ?? 0}
            </div>
          </div>
          <div className="rounded-2xl border border-gold-500/25 bg-forest-900/60 p-4">
            <div className="text-xs text-cream-200/70">Awaiting Unique Photo</div>
            <div className="text-2xl font-bold text-amber-300">
              {audit.missingUniquePhotos ?? 0}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-gold-500/25 bg-forest-950 max-h-[540px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-forest-900 text-gold-300 uppercase">
              <tr>
                <th className="p-3">Code</th>
                <th className="p-3">Dish</th>
                <th className="p-3">Preview</th>
                <th className="p-3">Unique Status</th>
                <th className="p-3 text-right">Secure Upload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {products.map((p) => (
                <tr key={String(p.id)}>
                  <td className="p-3 font-mono text-gold-300">
                    {String(p.product_code)}
                  </td>
                  <td className="p-3">
                    <div className="font-bold text-cream-50">{String(p.en)}</div>
                    <div className="font-marathi text-gold-300/75">{String(p.mr)}</div>
                  </td>
                  <td className="p-3">
                    {p.image_url || p.display_image_url ? (
                      <img
                        src={String(p.image_url || p.display_image_url)}
                        alt={String(p.en)}
                        className="h-11 w-16 rounded-lg object-cover border border-gold-500/30"
                      />
                    ) : (
                      <span className="text-cream-200/50">No photo</span>
                    )}
                  </td>
                  <td className="p-3">
                    {p.image_url ? (
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-emerald-300 font-bold">
                        Unique Verified
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-amber-200">
                        Category Preview / Pending
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <label className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 bg-forest-900 px-3 py-1.5 font-semibold text-gold-300 hover:bg-gold-500 hover:text-forest-950 cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      Replace WebP
                      <input
                        type="file"
                        accept="image/webp,image/jpeg,image/png"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUpload(String(p.id), f);
                        }}
                      />
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* ---------------- 8. INVENTORY MANAGEMENT ---------------- */
  if (activeModule === "inventory") {
    const products = (data.products as Array<Record<string, unknown>>) || [];
    const logs = (data.logs as Array<Record<string, unknown>>) || [];
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-gold-500/25 bg-forest-950 p-4 max-h-[600px] overflow-y-auto">
          <h3 className="font-serif text-xl font-bold text-gold-300 mb-3">
            Product Stock Levels
          </h3>
          <table className="w-full text-xs text-left">
            <thead className="text-gold-300 border-b border-gold-500/20">
              <tr>
                <th className="py-2">Dish</th>
                <th className="py-2">Stock</th>
                <th className="py-2 text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {products.map((p) => (
                <tr key={String(p.id)}>
                  <td className="py-2.5">
                    <div className="font-semibold text-cream-50">{String(p.en)}</div>
                    <div className="text-[11px] text-cream-200/60">{String(p.product_code)}</div>
                  </td>
                  <td className="py-2.5">
                    <span
                      className={`font-bold ${
                        Number(p.stock_qty) <= Number(p.low_stock_threshold)
                          ? "text-rose-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {String(p.stock_qty)} units
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setInvEdit({
                          id: String(p.id),
                          qty: Number(p.stock_qty),
                          reason: "Restock",
                        })
                      }
                      className="rounded-full border border-gold-500/35 px-3 py-1 text-gold-300 cursor-pointer"
                    >
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {invEdit && (
            <div className="rounded-2xl border border-gold-400 bg-forest-900 p-5 space-y-3">
              <h4 className="font-bold text-gold-300 text-sm">Adjust Stock Quantity</h4>
              <input
                type="number"
                min={0}
                value={invEdit.qty}
                onChange={(e) =>
                  setInvEdit({ ...invEdit, qty: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-gold-500/30 bg-forest-950 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={invEdit.reason}
                onChange={(e) =>
                  setInvEdit({ ...invEdit, reason: e.target.value })
                }
                placeholder="Reason (e.g. Morning preparation)"
                className="w-full rounded-xl border border-gold-500/30 bg-forest-950 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  await postManage({
                    action: "adjust_inventory",
                    productId: invEdit.id,
                    newQty: invEdit.qty,
                    reason: invEdit.reason,
                  });
                  setInvEdit(null);
                  onFlash("Inventory updated.");
                  apiFetchModule("inventory");
                }}
                className="w-full rounded-full bg-gold-500 py-2.5 text-xs font-bold text-forest-950 cursor-pointer"
              >
                Save Stock Change
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-4 max-h-96 overflow-y-auto">
            <h4 className="font-serif text-lg font-bold text-gold-300 mb-2">
              Inventory Change History
            </h4>
            {logs.length === 0 ? (
              <p className="text-xs text-cream-200/60">No stock changes recorded yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {logs.map((l) => (
                  <div key={String(l.id)} className="border-b border-gold-500/10 pb-1.5">
                    <div className="font-semibold text-cream-50">
                      {String(l.product_en)} ({Number(l.delta) >= 0 ? `+${l.delta}` : String(l.delta)})
                    </div>
                    <div className="text-[11px] text-cream-200/65">
                      {String(l.previous_qty)} → {String(l.new_qty)} • {String(l.reason)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- 9. CUSTOMER MANAGEMENT ---------------- */
  if (activeModule === "customers") {
    const customers = (data.customers as Array<Record<string, unknown>>) || [];
    return (
      <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-5 overflow-x-auto">
        <h3 className="font-serif text-2xl font-bold text-gold-300 mb-4">
          Registered Customers ({customers.length})
        </h3>
        {customers.length === 0 ? (
          <p className="text-xs text-cream-200/70">No registered customers yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="text-gold-300 border-b border-gold-500/20">
              <tr>
                <th className="p-2.5">Customer</th>
                <th className="p-2.5">Phone</th>
                <th className="p-2.5">Orders</th>
                <th className="p-2.5">Total Spent</th>
                <th className="p-2.5">Status</th>
                <th className="p-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {customers.map((c) => (
                <tr key={String(c.id)}>
                  <td className="p-2.5">
                    <div className="font-bold text-cream-50">{String(c.name)}</div>
                    <div className="text-cream-200/65">{String(c.email)}</div>
                  </td>
                  <td className="p-2.5">{String(c.phone || "—")}</td>
                  <td className="p-2.5 font-bold">{String(c.orderCount)}</td>
                  <td className="p-2.5 text-gold-300 font-bold">₹{String(c.totalSpent)}</td>
                  <td className="p-2.5">{String(c.status)}</td>
                  <td className="p-2.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        const next = c.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
                        await postManage({
                          action: "set_customer_status",
                          customerId: c.id,
                          status: next,
                        });
                        onFlash(`Customer status set to ${next}`);
                        apiFetchModule("customers");
                      }}
                      className="rounded-full border border-gold-500/35 px-3 py-1 text-gold-300 cursor-pointer"
                    >
                      {c.status === "ACTIVE" ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  }

  /* ---------------- 10. PAYMENT MANAGEMENT ---------------- */
  if (activeModule === "payments") {
    const payments = (data.payments as Array<Record<string, unknown>>) || [];
    return (
      <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-5 overflow-x-auto">
        <h3 className="font-serif text-2xl font-bold text-gold-300 mb-4">
          Payment Transactions &amp; Refunds ({payments.length})
        </h3>
        {payments.length === 0 ? (
          <p className="text-xs text-cream-200/70">No payment transactions recorded yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="text-gold-300 border-b border-gold-500/20">
              <tr>
                <th className="p-2.5">Order</th>
                <th className="p-2.5">Customer</th>
                <th className="p-2.5">Provider</th>
                <th className="p-2.5">Amount</th>
                <th className="p-2.5">Status</th>
                <th className="p-2.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {payments.map((p) => (
                <tr key={String(p.id)}>
                  <td className="p-2.5 font-mono text-gold-300">{String(p.order_number)}</td>
                  <td className="p-2.5">{String(p.customer_name)}</td>
                  <td className="p-2.5">{String(p.provider)}</td>
                  <td className="p-2.5 font-bold">₹{String(p.amount)}</td>
                  <td className="p-2.5 font-bold">{String(p.status)}</td>
                  <td className="p-2.5 text-right space-x-2">
                    {p.status !== "CAPTURED" && p.status !== "REFUNDED" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await postManage({ action: "verify_payment", paymentId: p.id });
                          onFlash("Payment marked PAID / CAPTURED.");
                          apiFetchModule("payments");
                        }}
                        className="rounded-full bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                      >
                        Verify Paid
                      </button>
                    )}
                    {p.status === "CAPTURED" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await postManage({
                            action: "refund_payment",
                            paymentId: p.id,
                            reason: "Owner authorized refund",
                          });
                          onFlash("Payment refunded.");
                          apiFetchModule("payments");
                        }}
                        className="rounded-full bg-rose-600/30 border border-rose-400/40 px-3 py-1 text-rose-200 cursor-pointer"
                      >
                        Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  }

  /* ---------------- 11 & 18. ANALYTICS & REPORTS ---------------- */
  if (activeModule === "analytics" || activeModule === "reports") {
    const metrics = (data.metrics as Record<string, number>) || {};
    const daily = (data.dailySeries as Array<Record<string, unknown>>) || [];
    const monthly = (data.monthlySeries as Array<Record<string, unknown>>) || [];
    const yearly = (data.yearlySeries as Array<Record<string, unknown>>) || [];

    const exportCsv = () => {
      const rows = [
        ["Period", "OrdersCount", "RevenueINR"],
        ...daily.map((d) => [String(d.period), String(d.ordersCount), String(d.revenue)]),
      ];
      const csv = rows.map((r) => r.join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "jeevan-sales-report.csv";
      a.click();
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-2xl font-bold text-gold-300">
            Sales Analytics &amp; Financial Reports
          </h3>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-4 py-2 text-xs font-bold text-forest-950 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Sales CSV
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-gold-500/25 bg-forest-900/60 p-5">
            <div className="text-xs text-cream-200/70">Gross Verified Revenue</div>
            <div className="text-2xl font-bold text-gold-300">
              ₹{metrics.totalRevenue ?? 0}
            </div>
          </div>
          <div className="rounded-2xl border border-gold-500/25 bg-forest-900/60 p-5">
            <div className="text-xs text-cream-200/70">Recorded Expenses</div>
            <div className="text-2xl font-bold text-rose-300">
              ₹{metrics.totalExpenses ?? 0}
            </div>
          </div>
          <div className="rounded-2xl border border-gold-500/25 bg-forest-900/60 p-5">
            <div className="text-xs text-cream-200/70">Net Operating Surplus</div>
            <div className="text-2xl font-bold text-emerald-400">
              ₹{(metrics.totalRevenue ?? 0) - (metrics.totalExpenses ?? 0)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            { title: "Daily Sales", list: daily },
            { title: "Monthly Sales", list: monthly },
            { title: "Yearly Sales", list: yearly },
          ].map((blk) => (
            <div
              key={blk.title}
              className="rounded-2xl border border-gold-500/25 bg-forest-950 p-4 space-y-2"
            >
              <h4 className="font-bold text-gold-300">{blk.title}</h4>
              {blk.list.length === 0 ? (
                <p className="text-cream-200/60">No transactions yet.</p>
              ) : (
                blk.list.map((row) => (
                  <div key={String(row.period)} className="flex justify-between">
                    <span>{String(row.period)} ({String(row.ordersCount)} ord)</span>
                    <span className="font-bold text-gold-300">₹{String(row.revenue)}</span>
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ---------------- 12. RESERVATIONS ---------------- */
  if (activeModule === "reservations") {
    const list = (data.reservations as Array<Record<string, unknown>>) || [];
    return (
      <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-5 space-y-4">
        <h3 className="font-serif text-2xl font-bold text-gold-300">
          Table Reservations ({list.length})
        </h3>
        {list.length === 0 ? (
          <p className="text-xs text-cream-200/70">No table reservations yet.</p>
        ) : (
          <div className="space-y-3">
            {list.map((r) => (
              <div
                key={String(r.id)}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-500/20 bg-forest-900/50 p-4 text-xs"
              >
                <div>
                  <div className="font-bold text-gold-300">
                    {String(r.reservation_code)} • {String(r.customer_name)} ({String(r.customer_phone)})
                  </div>
                  <div className="text-cream-100 mt-0.5">
                    {String(r.reservation_date)} at {String(r.reservation_time)} • {String(r.party_size)} Guests
                  </div>
                </div>
                <select
                  value={String(r.status)}
                  onChange={async (e) => {
                    await postManage({
                      action: "update_reservation",
                      id: r.id,
                      status: e.target.value,
                    });
                    apiFetchModule("reservations");
                  }}
                  className="rounded-full border border-gold-500/40 bg-forest-950 px-3 py-1.5 text-gold-300"
                >
                  {["PENDING", "CONFIRMED", "SEATED", "COMPLETED", "CANCELLED"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 13. STAFF MANAGEMENT ---------------- */
  if (activeModule === "staff") {
    const staff = (data.staff as Array<Record<string, unknown>>) || [];
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await postManage({ action: "save_staff", ...staffForm });
            if (ok) {
              setStaffForm({ fullName: "", roleTitle: "", phone: "", shift: "Full Day" });
              onFlash("Staff member saved (no owner privileges granted).");
              apiFetchModule("staff");
            }
          }}
          className="lg:col-span-4 rounded-2xl border border-gold-500/25 bg-forest-950 p-5 space-y-3 h-fit"
        >
          <h3 className="font-serif text-xl font-bold text-gold-300">Add Staff Record</h3>
          <input
            type="text"
            required
            placeholder="Full Name"
            value={staffForm.fullName}
            onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Job Role (e.g. Head Chef, Waiter)"
            value={staffForm.roleTitle}
            onChange={(e) => setStaffForm({ ...staffForm, roleTitle: e.target.value })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
          />
          <input
            type="tel"
            required
            placeholder="Phone Number"
            value={staffForm.phone}
            onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Shift"
            value={staffForm.shift}
            onChange={(e) => setStaffForm({ ...staffForm, shift: e.target.value })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-gold-500 py-2.5 text-xs font-bold text-forest-950 cursor-pointer"
          >
            Add Staff Member
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl border border-gold-500/25 bg-forest-950 p-5 space-y-3">
          <h3 className="font-serif text-xl font-bold text-gold-300">
            Restaurant Staff Directory ({staff.length})
          </h3>
          {staff.map((s) => (
            <div
              key={String(s.id)}
              className="flex items-center justify-between rounded-xl border border-gold-500/20 bg-forest-900/50 p-3.5 text-xs"
            >
              <div>
                <div className="font-bold text-cream-50">{String(s.full_name)}</div>
                <div className="text-gold-300">
                  {String(s.role_title)} • {String(s.phone)} • {String(s.shift)}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await postManage({ action: "delete_staff", id: s.id });
                  apiFetchModule("staff");
                }}
                className="text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ---------------- 14. QR CODE MANAGEMENT ---------------- */
  if (activeModule === "qrs") {
    const qrs = (data.qrs as Array<Record<string, unknown>>) || [];
    const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    return (
      <div className="space-y-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await postManage({ action: "create_qr", ...qrForm });
            if (ok) {
              setQrForm({ tableNumber: "", label: "", capacity: 4 });
              onFlash("Table QR created.");
              apiFetchModule("qrs");
            }
          }}
          className="flex flex-wrap gap-3 rounded-2xl border border-gold-500/25 bg-forest-950 p-4"
        >
          <input
            type="text"
            required
            placeholder="Table Number (e.g. Table 11)"
            value={qrForm.tableNumber}
            onChange={(e) => setQrForm({ ...qrForm, tableNumber: e.target.value })}
            className="rounded-xl border border-gold-500/30 bg-forest-900 px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Label"
            value={qrForm.label}
            onChange={(e) => setQrForm({ ...qrForm, label: e.target.value })}
            className="rounded-xl border border-gold-500/30 bg-forest-900 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-5 py-2 text-xs font-bold text-forest-950 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Generate Table QR
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {qrs.map((q) => {
            const qrUrl = `${origin}/?qr=${encodeURIComponent(String(q.qr_token))}`;
            return (
              <div
                key={String(q.id)}
                className="rounded-2xl border border-gold-500/30 bg-forest-950 p-4 text-center space-y-2.5"
              >
                <div className="font-bold text-gold-300">{String(q.table_number)}</div>
                <div className="inline-block rounded-xl bg-white p-3">
                  <QRCodeCanvas value={qrUrl} size={132} fgColor="#0A2419" />
                </div>
                <div className="text-[11px] text-cream-200/70">
                  Scans: {String(q.scans_count)} •{" "}
                  {q.is_active ? "Active" : "Disabled"}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await postManage({ action: "toggle_qr", id: q.id });
                    apiFetchModule("qrs");
                  }}
                  className="w-full rounded-full border border-gold-500/35 py-1.5 text-xs font-semibold text-gold-300 cursor-pointer"
                >
                  {q.is_active ? "Deactivate QR" : "Activate QR"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* ---------------- 15. WEBSITE MANAGEMENT CMS ---------------- */
  if (activeModule === "website") {
    const fields = [
      ["restaurant_name_en", "Restaurant Name (English)"],
      ["restaurant_name_mr", "Restaurant Name (Marathi)"],
      ["tagline_en", "Homepage Tagline (English)"],
      ["announcement_en", "Announcement Banner"],
      ["phone_display", "Display Phone"],
      ["whatsapp_intl", "WhatsApp International Number"],
      ["address", "Official Street Address"],
      ["opening_hours", "Opening Hours"],
      ["google_maps_url", "Google Maps URL"],
      ["about_en", "About Us Story (English)"],
    ];
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await postManage({
            action: "save_website_settings",
            settings: webSettings,
          });
          if (ok) onFlash("Website settings published to live Customer Website.");
        }}
        className="max-w-3xl rounded-2xl border border-gold-500/25 bg-forest-950 p-6 space-y-4"
      >
        <h3 className="font-serif text-2xl font-bold text-gold-300">
          Website Content &amp; Branding Management
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map(([key, label]) => (
            <div key={key} className={key === "about_en" ? "sm:col-span-2" : ""}>
              <label className="block text-xs text-gold-300 mb-1">{label}</label>
              <input
                type="text"
                value={webSettings[key] || ""}
                onChange={(e) =>
                  setWebSettings({ ...webSettings, [key]: e.target.value })
                }
                className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3.5 py-2.5 text-xs text-cream-50"
              />
            </div>
          ))}
        </div>
        <button
          type="submit"
          className="rounded-full bg-gold-500 px-7 py-3 text-xs font-bold text-forest-950 cursor-pointer"
        >
          Publish Changes to Customer Website
        </button>
      </form>
    );
  }

  /* ---------------- 16. OFFERS & DISCOUNTS ---------------- */
  if (activeModule === "offers") {
    const offers = (data.offers as Array<Record<string, unknown>>) || [];
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await postManage({ action: "save_offer", ...offerForm });
            if (ok) {
              setOfferForm({ code: "", titleEn: "", discountType: "PERCENT", discountValue: 10, minOrderAmount: 200 });
              onFlash("Offer code created.");
              apiFetchModule("offers");
            }
          }}
          className="lg:col-span-4 rounded-2xl border border-gold-500/25 bg-forest-950 p-5 space-y-3 h-fit"
        >
          <h3 className="font-serif text-xl font-bold text-gold-300">Create Offer Code</h3>
          <input
            type="text"
            required
            placeholder="CODE (e.g. JEEVAN10)"
            value={offerForm.code}
            onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value.toUpperCase() })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs font-mono"
          />
          <input
            type="text"
            required
            placeholder="Offer Title"
            value={offerForm.titleEn}
            onChange={(e) => setOfferForm({ ...offerForm, titleEn: e.target.value })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={offerForm.discountType}
              onChange={(e) => setOfferForm({ ...offerForm, discountType: e.target.value })}
              className="rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
            >
              <option value="PERCENT">PERCENT (%)</option>
              <option value="FLAT">FLAT (₹)</option>
            </select>
            <input
              type="number"
              min={1}
              value={offerForm.discountValue}
              onChange={(e) => setOfferForm({ ...offerForm, discountValue: Number(e.target.value) })}
              className="rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-gold-500 py-2.5 text-xs font-bold text-forest-950 cursor-pointer"
          >
            Save Offer
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl border border-gold-500/25 bg-forest-950 p-5 space-y-3">
          <h3 className="font-serif text-xl font-bold text-gold-300">Configured Offers</h3>
          {offers.map((o) => (
            <div
              key={String(o.id)}
              className="flex items-center justify-between rounded-xl border border-gold-500/20 bg-forest-900/50 p-3.5 text-xs"
            >
              <div>
                <span className="font-mono font-bold text-gold-300">{String(o.code)}</span>{" "}
                — {String(o.title_en)} ({String(o.discount_value)} {String(o.discount_type)})
              </div>
              <button
                type="button"
                onClick={async () => {
                  await postManage({ action: "toggle_offer", id: o.id });
                  apiFetchModule("offers");
                }}
                className="rounded-full border border-gold-500/35 px-3 py-1 text-gold-300 cursor-pointer"
              >
                {o.is_active ? "Active (Disable)" : "Disabled (Enable)"}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ---------------- 17. EXPENSES MANAGEMENT ---------------- */
  if (activeModule === "expenses") {
    const expenses = (data.expenses as Array<Record<string, unknown>>) || [];
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await postManage({
              action: "add_expense",
              ...expForm,
              amount: Number(expForm.amount),
            });
            if (ok) {
              setExpForm({ ...expForm, title: "", amount: "" });
              onFlash("Expense recorded.");
              apiFetchModule("expenses");
            }
          }}
          className="lg:col-span-4 rounded-2xl border border-gold-500/25 bg-forest-950 p-5 space-y-3 h-fit"
        >
          <h3 className="font-serif text-xl font-bold text-gold-300">Record Expense</h3>
          <input
            type="text"
            required
            placeholder="Expense Description"
            value={expForm.title}
            onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={1}
            required
            placeholder="Amount (₹)"
            value={expForm.amount}
            onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
          />
          <input
            type="date"
            value={expForm.expenseDate}
            onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })}
            className="w-full rounded-xl border border-gold-500/25 bg-forest-900 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-gold-500 py-2.5 text-xs font-bold text-forest-950 cursor-pointer"
          >
            Save Expense
          </button>
        </form>

        <div className="lg:col-span-8 rounded-2xl border border-gold-500/25 bg-forest-950 p-5 space-y-2.5">
          <h3 className="font-serif text-xl font-bold text-gold-300">Expense Ledger</h3>
          {expenses.map((ex) => (
            <div
              key={String(ex.id)}
              className="flex items-center justify-between rounded-xl border border-gold-500/20 bg-forest-900/50 p-3 text-xs"
            >
              <div>
                <div className="font-bold text-cream-50">{String(ex.title)}</div>
                <div className="text-cream-200/65">{String(ex.expense_date)} • {String(ex.category)}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-rose-300">₹{String(ex.amount)}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await postManage({ action: "delete_expense", id: ex.id });
                    apiFetchModule("expenses");
                  }}
                  className="text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ---------------- 19. BACKUP & RESTORE ---------------- */
  if (activeModule === "backups") {
    const backups = (data.backups as Array<Record<string, unknown>>) || [];
    return (
      <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-2xl font-bold text-gold-300">
              AES-256-GCM Encrypted Database Backups
            </h3>
            <p className="text-xs text-cream-200/70">
              Create encrypted snapshots with authenticated GCM integrity tags &amp; SHA-256 verification.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const res = await postManage({ action: "create_backup" });
              if (res?.backup) {
                onFlash(`Created encrypted backup: ${res.backup.filename}`);
                apiFetchModule("backups");
              }
            }}
            className="rounded-full bg-gold-500 px-6 py-2.5 text-xs font-bold text-forest-950 cursor-pointer"
          >
            Create Encrypted Backup Now
          </button>
        </div>

        {backupCheckMsg && (
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-xs text-emerald-200">
            {backupCheckMsg}
          </div>
        )}

        <div className="space-y-2.5">
          {backups.map((b) => (
            <div
              key={String(b.filename)}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-500/20 bg-forest-900/50 p-3.5 text-xs"
            >
              <div>
                <div className="font-mono font-bold text-gold-300">{String(b.filename)}</div>
                <div className="text-cream-200/65">
                  {String(b.createdAt)} • {Math.round(Number(b.sizeBytes) / 1024)} KB
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await postManage({
                    action: "verify_backup",
                    filename: b.filename,
                  });
                  if (res?.verification?.valid) {
                    setBackupCheckMsg(
                      `INTEGRITY VERIFIED: ${b.filename} decrypted cleanly (SQLite header + SHA-256 ${res.verification.sha256.slice(0, 16)}... valid, ${res.verification.bytesRestorable} bytes restorable).`
                    );
                  } else {
                    setBackupCheckMsg(`Integrity check FAILED for ${b.filename}`);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-gold-500/40 px-4 py-1.5 font-semibold text-gold-300 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" /> Test Decryption &amp; Integrity
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ---------------- 20. SECURITY SETTINGS & AUDIT LOGS ---------------- */
  if (activeModule === "security") {
    const logs = (data.logs as Array<Record<string, unknown>>) || [];
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-gold-500/30 bg-forest-950 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-xl font-bold text-gold-300">
                Multi-Factor Authentication (TOTP) &amp; Session Control
              </h3>
              <p className="text-xs text-cream-200/70">
                MFA Status:{" "}
                <strong className="text-gold-300">
                  {ownerProfile.mfaEnabled ? "ENABLED" : "DISABLED"}
                </strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!ownerProfile.mfaEnabled ? (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch("/api/v1/owner/auth", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        "X-CSRF-Token": csrfToken,
                      },
                      body: JSON.stringify({ action: "setup_mfa" }),
                    });
                    const d = await res.json();
                    if (d.secret) setMfaSetup({ secret: d.secret, code: "" });
                  }}
                  className="rounded-full bg-gold-500 px-4 py-2 text-xs font-bold text-forest-950 cursor-pointer"
                >
                  Configure Authenticator MFA
                </button>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/v1/owner/auth", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        "X-CSRF-Token": csrfToken,
                      },
                      body: JSON.stringify({ action: "disable_mfa" }),
                    });
                    onRefreshOwner();
                    onFlash("MFA disabled.");
                  }}
                  className="rounded-full border border-rose-400/40 px-4 py-2 text-xs font-semibold text-rose-200 cursor-pointer"
                >
                  Disable MFA
                </button>
              )}

              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/v1/owner/auth", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      "X-CSRF-Token": csrfToken,
                    },
                    body: JSON.stringify({ action: "revoke_all_sessions" }),
                  });
                  window.location.reload();
                }}
                className="rounded-full bg-rose-600/25 border border-rose-400/40 px-4 py-2 text-xs font-bold text-rose-200 cursor-pointer"
              >
                Revoke All Owner Sessions
              </button>
            </div>
          </div>

          {mfaSetup && (
            <div className="rounded-xl border border-gold-400/40 bg-forest-900 p-4 space-y-3 text-xs">
              <div>
                Add this Base32 key to Google Authenticator / Authy:{" "}
                <code className="font-mono font-bold text-gold-300">{mfaSetup.secret}</code>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  value={mfaSetup.code}
                  onChange={(e) => setMfaSetup({ ...mfaSetup, code: e.target.value })}
                  className="rounded-xl border border-gold-500/30 bg-forest-950 px-3 py-2 font-mono"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch("/api/v1/owner/auth", {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        "X-CSRF-Token": csrfToken,
                      },
                      body: JSON.stringify({ action: "enable_mfa", totpCode: mfaSetup.code }),
                    });
                    if (res.ok) {
                      setMfaSetup(null);
                      onRefreshOwner();
                      onFlash("TOTP MFA enabled!");
                    } else {
                      alert("Invalid 6-digit code.");
                    }
                  }}
                  className="rounded-full bg-gold-500 px-4 py-2 font-bold text-forest-950 cursor-pointer"
                >
                  Verify &amp; Enable
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-5 max-h-[480px] overflow-y-auto">
          <h3 className="flex items-center gap-2 font-serif text-xl font-bold text-gold-300 mb-3">
            <ShieldAlert className="h-5 w-5" /> Security Audit Activity Log
          </h3>
          <div className="space-y-2 text-xs font-mono">
            {logs.map((l) => (
              <div
                key={String(l.id)}
                className="flex flex-wrap justify-between gap-2 border-b border-gold-500/10 pb-1.5"
              >
                <span className="text-gold-300">
                  [{String(l.actor_role)}] {String(l.action)} ({String(l.target_type)} {String(l.target_id)})
                </span>
                <span className="text-cream-200/60">
                  {String(l.ip_address)} • {new Date(String(l.created_at)).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ---------------- 21. OWNER ACCOUNT SETTINGS ---------------- */
  if (activeModule === "owner") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await postManage({
              action: "update_owner_profile",
              ...ownerEdit,
            });
            if (ok) {
              onRefreshOwner();
              onFlash("Owner profile updated.");
            }
          }}
          className="rounded-2xl border border-gold-500/25 bg-forest-950 p-6 space-y-4"
        >
          <h3 className="font-serif text-xl font-bold text-gold-300">
            Owner Identity ({ownerProfile.email})
          </h3>
          <input
            type="text"
            required
            value={ownerEdit.name}
            onChange={(e) => setOwnerEdit({ ...ownerEdit, name: e.target.value })}
            placeholder="Owner Display Name"
            className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3.5 py-2.5 text-sm"
          />
          <input
            type="tel"
            value={ownerEdit.phone}
            onChange={(e) => setOwnerEdit({ ...ownerEdit, phone: e.target.value })}
            placeholder="Owner Phone"
            className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-full bg-gold-500 px-6 py-2.5 text-xs font-bold text-forest-950 cursor-pointer"
          >
            Save Owner Profile
          </button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/v1/owner/auth", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-CSRF-Token": csrfToken,
              },
              body: JSON.stringify({ action: "change_password", ...pwForm }),
            });
            const d = await res.json();
            if (res.ok) {
              setPwForm({ currentPassword: "", newPassword: "" });
              onFlash("Owner password rotated successfully.");
            } else {
              alert(d?.error || "Password update failed.");
            }
          }}
          className="rounded-2xl border border-gold-500/25 bg-forest-950 p-6 space-y-4"
        >
          <h3 className="font-serif text-xl font-bold text-gold-300">
            Rotate Owner Password
          </h3>
          <input
            type="password"
            required
            placeholder="Current Password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            placeholder="New Strong Password (8+ chars)"
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-full bg-gold-500 px-6 py-2.5 text-xs font-bold text-forest-950 cursor-pointer"
          >
            Update Password
          </button>
        </form>
      </div>
    );
  }

  return loading ? (
    <div className="text-xs text-gold-300">Loading module...</div>
  ) : null;
}
