import React, { useEffect, useMemo, useState } from "react";
import { FileDown, FileSpreadsheet, Printer, Check, Trash2, Upload, UserPlus, Copy } from "lucide-react";
import { useRms } from "../context/RmsContext";
import {
  supabase,
  uploadToSupabaseStorage,
  logAdminActivity,
} from "../lib/supabase";
import { downloadReportPdf, exportToExcel } from "../lib/exports";

const REPORT_TABS = [
  "Profit and Loss",
  "Daily Sales",
  "Weekly Sales",
  "Monthly Sales",
  "Yearly Sales",
  "Order Reports",
  "Payment Reports",
  "Expense Reports",
  "Inventory Reports",
  "Popular Food",
  "Tax Reports",
];

export function ReportsNotificationsSettingsModule({
  mode,
}: {
  mode: "reports" | "notifications" | "settings" | "profile";
}) {
  const {
    session,
    adminProfile,
    settings,
    orders,
    orderItems,
    payments,
    refunds,
    expenses,
    inventoryItems,
    notifications,
    adminInvites,
    refreshAllData,
    showToast,
  } = useRms();

  // Reports State
  const [reportType, setReportType] = useState("Profit and Loss");
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Settings & Profile State
  const [settingsForm, setSettingsForm] = useState<Record<string, unknown>>({});
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    email: "",
    mobile_number: "",
    avatar_url: "",
  });
  const [newPassword, setNewPassword] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");

  useEffect(() => {
    if (settings) setSettingsForm({ ...settings });
  }, [settings]);

  useEffect(() => {
    if (adminProfile) {
      setProfileForm({
        full_name: String(adminProfile.full_name || ""),
        email: String(adminProfile.email || ""),
        mobile_number: String(adminProfile.mobile_number || ""),
        avatar_url: String(adminProfile.avatar_url || ""),
      });
    }
  }, [adminProfile]);

  /* ---------------- 15. REPORTS & ANALYTICS ---------------- */
  const reportComputed = useMemo(() => {
    const inRangeOrders = orders.filter((o) => {
      const d = String(o.created_at).slice(0, 10);
      return d >= startDate && d <= endDate;
    });
    const validOrders = inRangeOrders.filter((o) => o.status !== "Cancelled");
    const inRangeExpenses = expenses.filter((e) => {
      const d = String(e.expense_date);
      return d >= startDate && d <= endDate;
    });
    const inRangeRefunds = refunds.filter((r) => {
      const d = String(r.refund_date).slice(0, 10);
      return d >= startDate && d <= endDate;
    });

    const grossSales = validOrders.reduce((s, o) => s + Number(o.subtotal || 0), 0);
    const totalDiscounts = validOrders.reduce(
      (s, o) => s + Number(o.discount_amount || 0),
      0
    );
    const totalTaxes = validOrders.reduce((s, o) => s + Number(o.tax_amount || 0), 0);
    const billedTotal = validOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const totalRefunded = inRangeRefunds.reduce(
      (s, r) => s + Number(r.refund_amount || 0),
      0
    );
    const netRevenue = billedTotal - totalRefunded;
    const totalCogs = validOrders.reduce((s, o) => s + Number(o.cogs_amount || 0), 0);
    const totalExp = inRangeExpenses.reduce(
      (s, e) => s + Number(e.expense_amount || 0),
      0
    );
    // Exact Formula: Net Profit = Net Revenue - Expenses - Cost of Goods Sold
    const netProfit = netRevenue - totalExp - totalCogs;

    return {
      inRangeOrders,
      validOrders,
      inRangeExpenses,
      grossSales,
      totalDiscounts,
      totalTaxes,
      totalRefunded,
      netRevenue,
      totalCogs,
      totalExp,
      netProfit,
    };
  }, [orders, expenses, refunds, startDate, endDate]);

  if (mode === "reports") {
    const buildExportRows = (): {
      headers: string[];
      pdfRows: Array<Array<string | number>>;
      excelRows: Array<Record<string, unknown>>;
    } => {
      if (reportType === "Profit and Loss" || reportType === "Tax Reports") {
        const rows = [
          { Metric: "Gross Item Sales (Subtotal)", Amount_INR: reportComputed.grossSales.toFixed(2) },
          { Metric: "Less: Discounts", Amount_INR: `-${reportComputed.totalDiscounts.toFixed(2)}` },
          { Metric: "Plus: Collected Taxes (GST)", Amount_INR: reportComputed.totalTaxes.toFixed(2) },
          { Metric: "Less: Verified Refunds", Amount_INR: `-${reportComputed.totalRefunded.toFixed(2)}` },
          { Metric: "Net Revenue", Amount_INR: reportComputed.netRevenue.toFixed(2) },
          { Metric: "Less: Cost of Goods Sold (COGS)", Amount_INR: `-${reportComputed.totalCogs.toFixed(2)}` },
          { Metric: "Less: Operating Expenses", Amount_INR: `-${reportComputed.totalExp.toFixed(2)}` },
          { Metric: "NET PROFIT (Revenue - Expenses - COGS)", Amount_INR: reportComputed.netProfit.toFixed(2) },
        ];
        return {
          headers: ["Financial Metric", "Amount (INR)"],
          pdfRows: rows.map((r) => [r.Metric, r.Amount_INR]),
          excelRows: rows,
        };
      }
      if (reportType === "Expense Reports") {
        return {
          headers: ["Date", "Category", "Description", "Method", "Amount (INR)"],
          pdfRows: reportComputed.inRangeExpenses.map((e) => [
            String(e.expense_date),
            String(e.category),
            String(e.description),
            String(e.payment_method),
            Number(e.expense_amount).toFixed(2),
          ]),
          excelRows: reportComputed.inRangeExpenses,
        };
      }
      if (reportType === "Inventory Reports") {
        return {
          headers: ["Ingredient", "Category", "Available", "Unit", "Unit Price"],
          pdfRows: inventoryItems.map((i) => [
            String(i.ingredient_name),
            String(i.category),
            String(i.available_quantity),
            String(i.measurement_unit),
            Number(i.purchase_price).toFixed(2),
          ]),
          excelRows: inventoryItems,
        };
      }
      if (reportType === "Payment Reports") {
        return {
          headers: ["Txn ID", "Method", "Status", "Amount (INR)", "Date"],
          pdfRows: payments.map((p) => [
            String(p.transaction_id),
            String(p.payment_method),
            String(p.payment_status),
            Number(p.payment_amount).toFixed(2),
            new Date(String(p.payment_date)).toLocaleDateString(),
          ]),
          excelRows: payments,
        };
      }
      if (reportType === "Popular Food") {
        const pop = new Map<string, { Item: string; Qty: number; Revenue: number }>();
        orderItems.forEach((it) => {
          const k = String(it.item_name);
          const cur = pop.get(k) || { Item: k, Qty: 0, Revenue: 0 };
          pop.set(k, {
            Item: k,
            Qty: cur.Qty + Number(it.quantity),
            Revenue: cur.Revenue + Number(it.line_total),
          });
        });
        const arr = Array.from(pop.values()).sort((a, b) => b.Qty - a.Qty);
        return {
          headers: ["Food Item", "Units Sold", "Revenue (INR)"],
          pdfRows: arr.map((a) => [a.Item, a.Qty, a.Revenue.toFixed(2)]),
          excelRows: arr,
        };
      }
      // Sales & Order Reports
      return {
        headers: ["Order #", "Date", "Customer", "Status", "Tax", "Discount", "Total (INR)"],
        pdfRows: reportComputed.inRangeOrders.map((o) => [
          String(o.order_number),
          new Date(String(o.created_at)).toLocaleDateString(),
          String(o.customer_name),
          String(o.status),
          Number(o.tax_amount).toFixed(2),
          Number(o.discount_amount).toFixed(2),
          Number(o.total_amount).toFixed(2),
        ]),
        excelRows: reportComputed.inRangeOrders,
      };
    };

    const expData = buildExportRows();

    return (
      <div className="space-y-5">
        {/* Report Selector & Date Range */}
        <div className="flex flex-wrap items-center justify-between gap-3 rms-surface rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="rms-input !w-auto font-bold"
            >
              {REPORT_TABS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rms-input !w-auto"
            />
            <span className="text-xs rms-muted">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rms-input !w-auto"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadReportPdf(
                  `${String(settings?.restaurant_name || "Jeevan Restaurant")} — ${reportType}`,
                  `Period: ${startDate} to ${endDate}`,
                  expData.headers,
                  expData.pdfRows,
                  `RMS-${reportType.replace(/\s+/g, "-")}`
                )
              }
              className="rms-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <FileDown className="h-3.5 w-3.5" /> Download PDF
            </button>
            <button
              type="button"
              onClick={() =>
                exportToExcel(
                  reportType,
                  expData.excelRows,
                  `RMS-${reportType.replace(/\s+/g, "-")}`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl rms-surface-alt px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
          </div>
        </div>

        {/* P&L Breakdown Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            ["Gross Sales", `₹${reportComputed.grossSales.toFixed(2)}`],
            ["Discounts", `-₹${reportComputed.totalDiscounts.toFixed(2)}`],
            ["Taxes (GST)", `₹${reportComputed.totalTaxes.toFixed(2)}`],
            ["Refunds", `-₹${reportComputed.totalRefunded.toFixed(2)}`],
            ["Net Revenue", `₹${reportComputed.netRevenue.toFixed(2)}`],
            ["COGS + Expenses", `-₹${(reportComputed.totalCogs + reportComputed.totalExp).toFixed(2)}`],
            ["Net Profit", `₹${reportComputed.netProfit.toFixed(2)}`],
          ].map(([k, v]) => (
            <div key={String(k)} className="rms-surface rounded-2xl p-3.5">
              <div className="text-[11px] rms-muted">{String(k)}</div>
              <div className="text-sm font-extrabold mt-1 text-[#c4b5fd]">{String(v)}</div>
            </div>
          ))}
        </div>

        {/* Preview Table */}
        <div className="rms-surface rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] rms-muted uppercase">
              <tr>
                {expData.headers.map((h) => (
                  <th key={h} className="p-3.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {expData.pdfRows.length === 0 ? (
                <tr>
                  <td colSpan={expData.headers.length} className="p-8 text-center rms-muted">
                    No records in selected date range.
                  </td>
                </tr>
              ) : (
                expData.pdfRows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="p-3.5">{String(cell)}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* ---------------- 16. NOTIFICATION MANAGEMENT ---------------- */
  if (mode === "notifications") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold">
            Notification Center ({notifications.filter((n) => !n.is_read).length} Unread)
          </h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                await supabase
                  .from("notifications")
                  .update({ is_read: true })
                  .eq("is_read", false);
                refreshAllData();
              }}
              className="rounded-xl rms-surface-alt px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Mark All Read
            </button>
            <button
              type="button"
              onClick={async () => {
                await supabase.from("notifications").delete().not("id", "is", null);
                showToast("info", "Notifications cleared.");
                refreshAllData();
              }}
              className="rounded-xl bg-red-600/20 border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-300 cursor-pointer"
            >
              Clear Notifications
            </button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="rms-surface rounded-2xl p-12 text-center text-sm rms-muted">
            No notifications in history.
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={String(n.id)}
                className={`rms-surface rounded-2xl p-4 flex items-center justify-between gap-3 ${
                  !n.is_read ? "border-l-4 border-l-[#EC4899]" : "opacity-75"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#7C3AED]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#c4b5fd]">
                      {String(n.type)}
                    </span>
                    <span className="font-bold text-sm">{String(n.title)}</span>
                  </div>
                  <p className="text-xs rms-muted mt-1">{String(n.message)}</p>
                  <span className="text-[10px] rms-muted">
                    {new Date(String(n.created_at)).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase
                        .from("notifications")
                        .update({ is_read: !n.is_read })
                        .eq("id", n.id);
                      refreshAllData();
                    }}
                    className="p-2 rounded-lg rms-surface-alt cursor-pointer"
                    title="Toggle Read Status"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from("notifications").delete().eq("id", n.id);
                      refreshAllData();
                    }}
                    className="p-2 rounded-lg rms-surface-alt text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 17A. RESTAURANT SETTINGS ---------------- */
  if (mode === "settings") {
    const saveSettings = async (e: React.FormEvent) => {
      e.preventDefault();
      const payload = {
        restaurant_name: String(settingsForm.restaurant_name || "Jeevan Restaurant"),
        logo_url: settingsForm.logo_url || null,
        cover_image_url: settingsForm.cover_image_url || null,
        address: String(settingsForm.address || ""),
        contact_number: String(settingsForm.contact_number || ""),
        email: String(settingsForm.email || ""),
        gstin: String(settingsForm.gstin || ""),
        description: String(settingsForm.description || ""),
        opening_time: String(settingsForm.opening_time || "09:00"),
        closing_time: String(settingsForm.closing_time || "23:00"),
        weekly_holidays: String(settingsForm.weekly_holidays || "None"),
        currency: "INR",
        timezone: "Asia/Kolkata",
        tax_percentage: Number(settingsForm.tax_percentage ?? 5),
        invoice_prefix: String(settingsForm.invoice_prefix || "INV"),
        invoice_footer: String(settingsForm.invoice_footer || ""),
        allow_auto_stock_deduction: Boolean(settingsForm.allow_auto_stock_deduction ?? true),
        default_reservation_duration_mins: Number(
          settingsForm.default_reservation_duration_mins || 90
        ),
        razorpay_enabled: Boolean(settingsForm.razorpay_enabled),
        razorpay_key_id: String(settingsForm.razorpay_key_id || ""),
      };

      if (settings?.id) {
        const { error } = await supabase
          .from("restaurant_settings")
          .update(payload)
          .eq("id", settings.id);
        if (error) return showToast("error", error.message);
      } else {
        const { error } = await supabase.from("restaurant_settings").insert(payload);
        if (error) return showToast("error", error.message);
      }
      await logAdminActivity(session?.user.id, "SETTINGS_UPDATED", "restaurant_settings");
      showToast("success", "Restaurant & Business Settings saved!");
      refreshAllData();
    };

    return (
      <form onSubmit={saveSettings} className="max-w-4xl space-y-6">
        <div className="rms-surface rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold">Restaurant Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input
              type="text"
              placeholder="Restaurant Name"
              value={String(settingsForm.restaurant_name || "")}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, restaurant_name: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="text"
              placeholder="GSTIN"
              value={String(settingsForm.gstin || "")}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, gstin: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="tel"
              placeholder="Contact Number"
              value={String(settingsForm.contact_number || "")}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, contact_number: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="email"
              placeholder="Restaurant Email"
              value={String(settingsForm.email || "")}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, email: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="text"
              placeholder="Full Street Address"
              value={String(settingsForm.address || "")}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, address: e.target.value })
              }
              className="rms-input sm:col-span-2"
            />
            <textarea
              rows={2}
              placeholder="Restaurant Description"
              value={String(settingsForm.description || "")}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, description: e.target.value })
              }
              className="rms-input sm:col-span-2"
            />

            <label className="inline-flex items-center justify-center gap-2 rounded-xl rms-surface-alt py-2.5 text-xs font-semibold cursor-pointer">
              <Upload className="h-3.5 w-3.5 text-[#EC4899]" /> Upload Restaurant Logo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadToSupabaseStorage("restaurant-images", f, "branding");
                  setSettingsForm({ ...settingsForm, logo_url: url });
                  showToast("success", "Logo uploaded!");
                }}
              />
            </label>
            <label className="inline-flex items-center justify-center gap-2 rounded-xl rms-surface-alt py-2.5 text-xs font-semibold cursor-pointer">
              <Upload className="h-3.5 w-3.5 text-[#EC4899]" /> Upload Cover Image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadToSupabaseStorage("restaurant-images", f, "branding");
                  setSettingsForm({ ...settingsForm, cover_image_url: url });
                  showToast("success", "Cover image uploaded!");
                }}
              />
            </label>
          </div>
        </div>

        <div className="rms-surface rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold">
            Business, Tax, Invoice &amp; Payment Settings (INR ₹ • Asia/Kolkata)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="text-xs rms-muted block mb-1">Opening Time</label>
              <input
                type="time"
                value={String(settingsForm.opening_time || "09:00")}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, opening_time: e.target.value })
                }
                className="rms-input"
              />
            </div>
            <div>
              <label className="text-xs rms-muted block mb-1">Closing Time</label>
              <input
                type="time"
                value={String(settingsForm.closing_time || "23:00")}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, closing_time: e.target.value })
                }
                className="rms-input"
              />
            </div>
            <div>
              <label className="text-xs rms-muted block mb-1">Weekly Holidays</label>
              <input
                type="text"
                value={String(settingsForm.weekly_holidays || "None")}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, weekly_holidays: e.target.value })
                }
                className="rms-input"
              />
            </div>
            <div>
              <label className="text-xs rms-muted block mb-1">Tax GST (%)</label>
              <input
                type="number"
                step="0.01"
                value={Number(settingsForm.tax_percentage ?? 5)}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, tax_percentage: e.target.value })
                }
                className="rms-input"
              />
            </div>
            <div>
              <label className="text-xs rms-muted block mb-1">Invoice Prefix</label>
              <input
                type="text"
                value={String(settingsForm.invoice_prefix || "INV")}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, invoice_prefix: e.target.value })
                }
                className="rms-input"
              />
            </div>
            <div>
              <label className="text-xs rms-muted block mb-1">Razorpay Public Key ID</label>
              <input
                type="text"
                placeholder="rzp_live_..."
                value={String(settingsForm.razorpay_key_id || "")}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    razorpay_key_id: e.target.value,
                    razorpay_enabled: Boolean(e.target.value.trim()),
                  })
                }
                className="rms-input"
              />
            </div>
          </div>
          <button type="submit" className="rms-btn-primary px-6 py-3 text-xs">
            Save All Restaurant Settings
          </button>
        </div>
      </form>
    );
  }

  /* ---------------- 17B. ADMIN PROFILE & INVITATIONS ---------------- */
  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;
    const { error } = await supabase
      .from("admin_profiles")
      .update({
        full_name: profileForm.full_name.trim(),
        mobile_number: profileForm.mobile_number.trim(),
        avatar_url: profileForm.avatar_url || null,
      })
      .eq("id", session.user.id);
    if (error) return showToast("error", error.message);

    if (profileForm.email.trim().toLowerCase() !== session.user.email?.toLowerCase()) {
      await supabase.auth.updateUser({ email: profileForm.email.trim().toLowerCase() });
    }
    showToast("success", "Admin profile updated.");
    refreshAllData();
  };

  const generateAdminInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !session?.user) return;
    const bytes = new Uint8Array(5);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
    const code = `INV-${token}`;
    const { error } = await supabase.from("admin_invites").insert({
      email: inviteEmail.trim().toLowerCase(),
      invited_by: session.user.id,
      invite_code: code,
    });
    if (error) return showToast("error", error.message);
    setInviteEmail("");
    try {
      await navigator.clipboard.writeText(code);
      showToast("success", `Invitation created & copied: ${code}`);
    } catch {
      showToast("success", `Invitation created! Code: ${code}`);
    }
    refreshAllData();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={updateProfile} className="rms-surface rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold">Admin Profile</h3>
        <input
          type="text"
          required
          value={profileForm.full_name}
          onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
          placeholder="Full Name"
          className="rms-input"
        />
        <input
          type="email"
          required
          value={profileForm.email}
          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
          placeholder="Admin Email"
          className="rms-input"
        />
        <input
          type="tel"
          value={profileForm.mobile_number}
          onChange={(e) =>
            setProfileForm({ ...profileForm, mobile_number: e.target.value })
          }
          placeholder="Mobile Number"
          className="rms-input"
        />
        <label className="inline-flex items-center justify-center gap-2 rounded-xl rms-surface-alt py-2.5 text-xs font-semibold cursor-pointer w-full">
          <Upload className="h-3.5 w-3.5 text-[#EC4899]" /> Upload Profile Picture
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const url = await uploadToSupabaseStorage("restaurant-images", f, "avatars");
              setProfileForm({ ...profileForm, avatar_url: url });
              showToast("success", "Avatar uploaded!");
            }}
          />
        </label>
        <button type="submit" className="rms-btn-primary px-6 py-2.5 text-xs">
          Update Admin Profile
        </button>
      </form>

      <div className="space-y-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (newPassword.length < 8) {
              return showToast("error", "Password must be at least 8 characters.");
            }
            const { error } = await supabase.auth.updateUser({ password: newPassword });
            if (error) showToast("error", error.message);
            else {
              setNewPassword("");
              showToast("success", "Password changed successfully.");
            }
          }}
          className="rms-surface rounded-2xl p-6 space-y-3"
        >
          <h3 className="text-base font-bold">Change Password &amp; Active Session</h3>
          <div className="text-xs rms-muted">
            Active Session User ID: <code className="font-mono">{session?.user.id}</code>
          </div>
          <input
            type="password"
            placeholder="New Password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="rms-input"
          />
          <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
            Change Password
          </button>
        </form>

        <form onSubmit={generateAdminInvite} className="rms-surface rounded-2xl p-6 space-y-3">
          <h3 className="text-base font-bold flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#EC4899]" />
            Authorize Additional Admin Invitation
          </h3>
          <div className="flex gap-2">
            <input
              type="email"
              required
              placeholder="co-admin@restaurant.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="rms-input"
            />
            <button type="submit" className="rms-btn-primary px-4 py-2 text-xs shrink-0">
              Generate Invite
            </button>
          </div>
          <div className="space-y-1.5 text-xs pt-2">
            <p className="text-[11px] rms-muted">
              Share both the invited email and code below with your co-admin.
            </p>
            {adminInvites.map((inv) => (
              <div
                key={String(inv.id)}
                className="flex items-center justify-between gap-2 font-mono rounded-lg rms-surface-alt px-3 py-1.5"
              >
                <span className="truncate">{String(inv.email)}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={inv.used_at ? "text-gray-400" : "text-[#EC4899] font-bold"}>
                    {String(inv.invite_code)} ({inv.used_at ? "Used" : "Active"})
                  </span>
                  {!inv.used_at && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(String(inv.invite_code));
                        showToast("info", `Copied ${String(inv.invite_code)}`);
                      }}
                      title="Copy Invite Code"
                      className="text-gray-300 hover:text-white cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}
