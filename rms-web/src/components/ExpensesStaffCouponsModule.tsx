import React, { useMemo, useState } from "react";
import { Plus, Upload, Edit2, Trash2 } from "lucide-react";
import { useRms } from "../context/RmsContext";
import {
  supabase,
  uploadToSupabaseStorage,
  logAdminActivity,
} from "../lib/supabase";

const EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity",
  "Water",
  "Employee Salary",
  "Raw Materials",
  "Maintenance",
  "Delivery",
  "Marketing",
  "Other Expenses",
];

export function ExpensesStaffCouponsModule({
  mode,
}: {
  mode: "expenses" | "staff" | "coupons";
}) {
  const {
    session,
    expenses,
    employees,
    attendance,
    salaries,
    coupons,
    refreshAllData,
    showToast,
    confirmAction,
  } = useRms();

  const [expModal, setExpModal] = useState<Record<string, unknown> | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [empModal, setEmpModal] = useState<Record<string, unknown> | null>(null);
  const [attForm, setAttForm] = useState({
    employee_id: "",
    attendance_date: new Date().toISOString().slice(0, 10),
    status: "Present",
  });
  const [salForm, setSalForm] = useState({
    employee_id: "",
    amount_paid: "",
    salary_month: new Date().toISOString().slice(0, 7),
    payment_method: "Cash",
  });

  const [couponModal, setCouponModal] = useState<Record<string, unknown> | null>(null);

  /* ---------------- 12. EXPENSE MANAGEMENT ---------------- */
  const expTotals = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const month = today.slice(0, 7);
    const year = today.slice(0, 4);
    const weekAgo = new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10);

    let daily = 0,
      weekly = 0,
      monthly = 0,
      yearly = 0;
    expenses.forEach((e) => {
      const d = String(e.expense_date);
      const amt = Number(e.expense_amount || 0);
      if (d === today) daily += amt;
      if (d >= weekAgo) weekly += amt;
      if (d.startsWith(month)) monthly += amt;
      if (d.startsWith(year)) yearly += amt;
    });
    return { daily, weekly, monthly, yearly };
  }, [expenses]);

  if (mode === "expenses") {
    const saveExpense = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!expModal) return;
      const payload = {
        category: String(expModal.category || "Raw Materials"),
        expense_amount: Number(expModal.expense_amount || 0),
        expense_date: String(expModal.expense_date),
        payment_method: String(expModal.payment_method || "Cash"),
        description: String(expModal.description || "").trim(),
        receipt_url: expModal.receipt_url ? String(expModal.receipt_url) : null,
        created_by: session?.user.id || null,
      };
      if (expModal.id) {
        const { error } = await supabase.from("expenses").update(payload).eq("id", expModal.id);
        if (error) return showToast("error", error.message);
        showToast("success", "Expense updated.");
      } else {
        const { error } = await supabase.from("expenses").insert(payload);
        if (error) return showToast("error", error.message);
        await logAdminActivity(session?.user.id, "EXPENSE_ADDED", "expenses", payload.category, {
          amount: payload.expense_amount,
        });
        showToast("success", "Expense recorded.");
      }
      setExpModal(null);
      refreshAllData();
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            ["Daily Expenses", expTotals.daily],
            ["Weekly Expenses", expTotals.weekly],
            ["Monthly Expenses", expTotals.monthly],
            ["Yearly Expenses", expTotals.yearly],
          ].map(([label, val]) => (
            <div key={String(label)} className="rms-surface rounded-2xl p-4">
              <div className="text-xs rms-muted">{String(label)}</div>
              <div className="mt-1 text-xl font-extrabold text-rose-400">
                ₹{Number(val).toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() =>
              setExpModal({
                id: "",
                category: "Raw Materials",
                expense_amount: "",
                expense_date: new Date().toISOString().slice(0, 10),
                payment_method: "Cash",
                description: "",
                receipt_url: "",
              })
            }
            className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs"
          >
            <Plus className="h-4 w-4" /> Add Expense
          </button>
        </div>

        <div className="rms-surface rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] rms-muted uppercase">
              <tr>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Description</th>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Receipt</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {expenses.map((ex) => (
                <tr key={String(ex.id)}>
                  <td className="p-3.5">{String(ex.expense_date)}</td>
                  <td className="p-3.5 font-bold text-[#c4b5fd]">{String(ex.category)}</td>
                  <td className="p-3.5">{String(ex.description)}</td>
                  <td className="p-3.5">{String(ex.payment_method)}</td>
                  <td className="p-3.5 font-extrabold text-rose-400">
                    ₹{Number(ex.expense_amount).toFixed(2)}
                  </td>
                  <td className="p-3.5">
                    {ex.receipt_url ? (
                      <a
                        href={String(ex.receipt_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#EC4899] underline"
                      >
                        View
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="p-3.5 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setExpModal({ ...ex })}
                      className="p-1.5 rounded-lg rms-surface-alt cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        confirmAction({
                          title: "Delete Expense Record?",
                          message: "This expense entry will be permanently deleted.",
                          onConfirm: async () => {
                            await supabase.from("expenses").delete().eq("id", ex.id);
                            refreshAllData();
                          },
                        })
                      }
                      className="p-1.5 rounded-lg rms-surface-alt text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {expModal && (
          <div
            onClick={() => setExpModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={saveExpense}
              className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3"
            >
              <h3 className="text-lg font-bold">
                {expModal.id ? "Edit Expense" : "Add Expense"}
              </h3>
              <select
                value={String(expModal.category)}
                onChange={(e) =>
                  setExpModal({ ...expModal, category: e.target.value })
                }
                className="rms-input"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Amount (₹) *"
                  value={String(expModal.expense_amount)}
                  onChange={(e) =>
                    setExpModal({ ...expModal, expense_amount: e.target.value })
                  }
                  className="rms-input"
                />
                <input
                  type="date"
                  required
                  value={String(expModal.expense_date)}
                  onChange={(e) =>
                    setExpModal({ ...expModal, expense_date: e.target.value })
                  }
                  className="rms-input"
                />
              </div>
              <select
                value={String(expModal.payment_method)}
                onChange={(e) =>
                  setExpModal({ ...expModal, payment_method: e.target.value })
                }
                className="rms-input"
              >
                {["Cash", "UPI", "Credit Card", "Debit Card", "Bank Transfer", "Online Payment"].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Expense Description *"
                value={String(expModal.description || "")}
                onChange={(e) =>
                  setExpModal({ ...expModal, description: e.target.value })
                }
                className="rms-input"
              />
              <label className="inline-flex items-center justify-center gap-2 rounded-xl rms-surface-alt py-2.5 px-4 text-xs font-semibold cursor-pointer w-full">
                <Upload className="h-3.5 w-3.5 text-[#EC4899]" />
                {uploadingReceipt ? "Uploading Receipt..." : "Upload Expense Receipt (Storage)"}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUploadingReceipt(true);
                    try {
                      const url = await uploadToSupabaseStorage("expense-receipts", f, "receipts");
                      setExpModal((prev) => (prev ? { ...prev, receipt_url: url } : prev));
                      showToast("success", "Receipt uploaded securely!");
                    } catch (err) {
                      showToast("error", err instanceof Error ? err.message : "Upload error");
                    } finally {
                      setUploadingReceipt(false);
                    }
                  }}
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExpModal(null)}
                  className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 13. STAFF RECORDS (ADMIN ONLY, NO STAFF LOGIN) ---------------- */
  if (mode === "staff") {
    const saveEmployee = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!empModal) return;
      const payload = {
        employee_name: String(empModal.employee_name || "").trim(),
        mobile_number: String(empModal.mobile_number || "").trim(),
        job_position: String(empModal.job_position || "").trim(),
        joining_date: String(empModal.joining_date),
        salary: Number(empModal.salary || 0),
        status: String(empModal.status || "Active"),
      };
      if (empModal.id) {
        const { error } = await supabase.from("employees").update(payload).eq("id", empModal.id);
        if (error) return showToast("error", error.message);
      } else {
        const { error } = await supabase.from("employees").insert(payload);
        if (error) return showToast("error", error.message);
      }
      setEmpModal(null);
      showToast("success", "Employee record saved (Admin-only record; no staff login created).");
      refreshAllData();
    };

    const empMap = new Map(employees.map((e) => [String(e.id), String(e.employee_name)]));

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-xs rms-muted">
            Admin-only employee directory, attendance &amp; salary records (no staff logins).
          </p>
          <button
            type="button"
            onClick={() =>
              setEmpModal({
                id: "",
                employee_name: "",
                mobile_number: "",
                job_position: "Chef",
                joining_date: new Date().toISOString().slice(0, 10),
                salary: 18000,
                status: "Active",
              })
            }
            className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs"
          >
            <Plus className="h-4 w-4" /> Add Employee Record
          </button>
        </div>

        <div className="rms-surface rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] rms-muted uppercase">
              <tr>
                <th className="p-3">Employee</th>
                <th className="p-3">Position</th>
                <th className="p-3">Mobile</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Salary</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {employees.map((emp) => (
                <tr key={String(emp.id)}>
                  <td className="p-3 font-bold">{String(emp.employee_name)}</td>
                  <td className="p-3 text-[#c4b5fd]">{String(emp.job_position)}</td>
                  <td className="p-3">{String(emp.mobile_number)}</td>
                  <td className="p-3">{String(emp.joining_date)}</td>
                  <td className="p-3 font-bold">₹{Number(emp.salary).toFixed(2)}</td>
                  <td className="p-3">{String(emp.status)}</td>
                  <td className="p-3 text-right space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setEmpModal({ ...emp })}
                      className="p-1.5 rounded-lg rms-surface-alt cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        confirmAction({
                          title: `Delete "${String(emp.employee_name)}"?`,
                          message: "Employee record, attendance and salary logs will be deleted.",
                          onConfirm: async () => {
                            await supabase.from("employees").delete().eq("id", emp.id);
                            refreshAllData();
                          },
                        })
                      }
                      className="p-1.5 rounded-lg rms-surface-alt text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Attendance & Salary Sub-Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rms-surface rounded-2xl p-5 space-y-3">
            <h4 className="text-sm font-bold">Mark Daily Attendance</h4>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!attForm.employee_id) return;
                const { error } = await supabase
                  .from("employee_attendance")
                  .upsert(attForm, { onConflict: "employee_id,attendance_date" });
                if (error) return showToast("error", error.message);
                showToast("success", "Attendance recorded.");
                refreshAllData();
              }}
              className="grid grid-cols-3 gap-2"
            >
              <select
                value={attForm.employee_id}
                onChange={(e) => setAttForm({ ...attForm, employee_id: e.target.value })}
                className="rms-input"
              >
                <option value="">Employee</option>
                {employees.map((e) => (
                  <option key={String(e.id)} value={String(e.id)}>
                    {String(e.employee_name)}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={attForm.attendance_date}
                onChange={(e) =>
                  setAttForm({ ...attForm, attendance_date: e.target.value })
                }
                className="rms-input"
              />
              <select
                value={attForm.status}
                onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}
                className="rms-input"
              >
                {["Present", "Absent", "Half Day", "Leave"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button type="submit" className="col-span-3 rms-btn-primary py-2 text-xs">
                Save Attendance
              </button>
            </form>
            <div className="max-h-40 overflow-y-auto space-y-1 text-xs pt-2">
              {attendance.slice(0, 10).map((a) => (
                <div key={String(a.id)} className="flex justify-between">
                  <span>{empMap.get(String(a.employee_id)) || "Staff"}</span>
                  <span>
                    {String(a.attendance_date)} • <strong>{String(a.status)}</strong>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rms-surface rounded-2xl p-5 space-y-3">
            <h4 className="text-sm font-bold">Record Salary Payment</h4>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!salForm.employee_id || Number(salForm.amount_paid) <= 0) return;
                const { error } = await supabase.from("salary_records").insert({
                  employee_id: salForm.employee_id,
                  amount_paid: Number(salForm.amount_paid),
                  salary_month: salForm.salary_month,
                  payment_method: salForm.payment_method,
                });
                if (error) return showToast("error", error.message);
                setSalForm({ ...salForm, amount_paid: "" });
                showToast("success", "Salary payment recorded.");
                refreshAllData();
              }}
              className="grid grid-cols-3 gap-2"
            >
              <select
                value={salForm.employee_id}
                onChange={(e) => setSalForm({ ...salForm, employee_id: e.target.value })}
                className="rms-input"
              >
                <option value="">Employee</option>
                {employees.map((e) => (
                  <option key={String(e.id)} value={String(e.id)}>
                    {String(e.employee_name)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Amount ₹"
                value={salForm.amount_paid}
                onChange={(e) => setSalForm({ ...salForm, amount_paid: e.target.value })}
                className="rms-input"
              />
              <input
                type="month"
                value={salForm.salary_month}
                onChange={(e) => setSalForm({ ...salForm, salary_month: e.target.value })}
                className="rms-input"
              />
              <button type="submit" className="col-span-3 rms-btn-primary py-2 text-xs">
                Save Salary Payment
              </button>
            </form>
            <div className="max-h-40 overflow-y-auto space-y-1 text-xs pt-2">
              {salaries.slice(0, 10).map((s) => (
                <div key={String(s.id)} className="flex justify-between">
                  <span>
                    {empMap.get(String(s.employee_id)) || "Staff"} ({String(s.salary_month)})
                  </span>
                  <span className="font-bold text-emerald-400">
                    ₹{Number(s.amount_paid).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {empModal && (
          <div
            onClick={() => setEmpModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={saveEmployee}
              className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3"
            >
              <h3 className="text-lg font-bold">
                {empModal.id ? "Edit Employee" : "Add Employee"}
              </h3>
              <input
                type="text"
                required
                placeholder="Employee Name *"
                value={String(empModal.employee_name || "")}
                onChange={(e) =>
                  setEmpModal({ ...empModal, employee_name: e.target.value })
                }
                className="rms-input"
              />
              <input
                type="tel"
                required
                placeholder="Mobile Number *"
                value={String(empModal.mobile_number || "")}
                onChange={(e) =>
                  setEmpModal({ ...empModal, mobile_number: e.target.value })
                }
                className="rms-input"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Job Position *"
                  value={String(empModal.job_position || "")}
                  onChange={(e) =>
                    setEmpModal({ ...empModal, job_position: e.target.value })
                  }
                  className="rms-input"
                />
                <input
                  type="number"
                  placeholder="Monthly Salary ₹"
                  value={Number(empModal.salary || 0)}
                  onChange={(e) =>
                    setEmpModal({ ...empModal, salary: e.target.value })
                  }
                  className="rms-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={String(empModal.joining_date || "")}
                  onChange={(e) =>
                    setEmpModal({ ...empModal, joining_date: e.target.value })
                  }
                  className="rms-input"
                />
                <select
                  value={String(empModal.status || "Active")}
                  onChange={(e) =>
                    setEmpModal({ ...empModal, status: e.target.value })
                  }
                  className="rms-input"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEmpModal(null)}
                  className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                  Save Employee
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 14. DISCOUNT & COUPON MANAGEMENT ---------------- */
  const saveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponModal) return;
    const payload = {
      code: String(couponModal.code || "").trim().toUpperCase(),
      discount_type: String(couponModal.discount_type || "Percentage"),
      discount_value: Number(couponModal.discount_value || 10),
      min_order_amount: Number(couponModal.min_order_amount || 0),
      max_discount_amount: couponModal.max_discount_amount
        ? Number(couponModal.max_discount_amount)
        : null,
      start_date: String(couponModal.start_date),
      expiry_date: couponModal.expiry_date ? String(couponModal.expiry_date) : null,
      usage_limit: couponModal.usage_limit ? Number(couponModal.usage_limit) : null,
      is_active: Boolean(couponModal.is_active),
    };
    if (couponModal.id) {
      const { error } = await supabase.from("coupons").update(payload).eq("id", couponModal.id);
      if (error) return showToast("error", error.message);
    } else {
      const { error } = await supabase.from("coupons").insert(payload);
      if (error) return showToast("error", error.message);
    }
    setCouponModal(null);
    showToast("success", "Coupon saved.");
    refreshAllData();
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h3 className="text-base font-bold">Offers &amp; Coupons ({coupons.length})</h3>
        <button
          type="button"
          onClick={() =>
            setCouponModal({
              id: "",
              code: "",
              discount_type: "Percentage",
              discount_value: 10,
              min_order_amount: 200,
              max_discount_amount: "",
              start_date: new Date().toISOString().slice(0, 10),
              expiry_date: "",
              usage_limit: "",
              is_active: true,
            })
          }
          className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs"
        >
          <Plus className="h-4 w-4" /> Create Coupon
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div key={String(c.id)} className="rms-surface rounded-2xl p-5 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-mono text-base font-extrabold text-[#EC4899]">
                {String(c.code)}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await supabase
                    .from("coupons")
                    .update({ is_active: !c.is_active })
                    .eq("id", c.id);
                  refreshAllData();
                }}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer ${
                  c.is_active ? "bg-emerald-500/20 text-emerald-300" : "bg-gray-600/30 text-gray-400"
                }`}
              >
                {c.is_active ? "Active" : "Inactive"}
              </button>
            </div>
            <div className="text-xs">
              {c.discount_type === "Percentage"
                ? `${String(c.discount_value)}% OFF`
                : `₹${String(c.discount_value)} FLAT OFF`}{" "}
              • Min Order ₹{String(c.min_order_amount)}
            </div>
            <div className="text-[11px] rms-muted">
              Used: {String(c.used_count)} / {String(c.usage_limit || "∞")} • Expires:{" "}
              {String(c.expiry_date || "No expiry")}
            </div>
            <div className="pt-2 flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setCouponModal({ ...c, expiry_date: c.expiry_date || "" })}
                className="p-1.5 rounded-lg rms-surface-alt cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  confirmAction({
                    title: `Delete Coupon ${String(c.code)}?`,
                    message: "Coupon will be deleted.",
                    onConfirm: async () => {
                      await supabase.from("coupons").delete().eq("id", c.id);
                      refreshAllData();
                    },
                  })
                }
                className="p-1.5 rounded-lg rms-surface-alt text-red-400 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {couponModal && (
        <div
          onClick={() => setCouponModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveCoupon}
            className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3"
          >
            <h3 className="text-lg font-bold">
              {couponModal.id ? "Edit Coupon" : "Create Coupon"}
            </h3>
            <input
              type="text"
              required
              placeholder="COUPON CODE *"
              value={String(couponModal.code || "")}
              onChange={(e) =>
                setCouponModal({ ...couponModal, code: e.target.value.toUpperCase() })
              }
              className="rms-input font-mono"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={String(couponModal.discount_type)}
                onChange={(e) =>
                  setCouponModal({ ...couponModal, discount_type: e.target.value })
                }
                className="rms-input"
              >
                <option value="Percentage">Percentage (%)</option>
                <option value="Fixed">Fixed Amount (₹)</option>
              </select>
              <input
                type="number"
                required
                placeholder="Discount Value"
                value={String(couponModal.discount_value)}
                onChange={(e) =>
                  setCouponModal({ ...couponModal, discount_value: e.target.value })
                }
                className="rms-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Min Order ₹"
                value={String(couponModal.min_order_amount)}
                onChange={(e) =>
                  setCouponModal({ ...couponModal, min_order_amount: e.target.value })
                }
                className="rms-input"
              />
              <input
                type="number"
                placeholder="Max Discount ₹"
                value={String(couponModal.max_discount_amount ?? "")}
                onChange={(e) =>
                  setCouponModal({ ...couponModal, max_discount_amount: e.target.value })
                }
                className="rms-input"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="date"
                value={String(couponModal.start_date)}
                onChange={(e) =>
                  setCouponModal({ ...couponModal, start_date: e.target.value })
                }
                className="rms-input"
              />
              <input
                type="date"
                value={String(couponModal.expiry_date || "")}
                onChange={(e) =>
                  setCouponModal({ ...couponModal, expiry_date: e.target.value })
                }
                className="rms-input"
              />
              <input
                type="number"
                placeholder="Usage Limit"
                value={String(couponModal.usage_limit ?? "")}
                onChange={(e) =>
                  setCouponModal({ ...couponModal, usage_limit: e.target.value })
                }
                className="rms-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCouponModal(null)}
                className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                Save Coupon
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
