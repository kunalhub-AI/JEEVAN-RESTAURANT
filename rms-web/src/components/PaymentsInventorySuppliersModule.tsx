import React, { useState } from "react";
import { Plus, Edit2, Trash2, BookOpen } from "lucide-react";
import { useRms } from "../context/RmsContext";
import {
  supabase,
  logAdminActivity,
  pushAdminNotification,
} from "../lib/supabase";

export function PaymentsInventorySuppliersModule({
  mode,
}: {
  mode: "payments" | "inventory" | "suppliers";
}) {
  const {
    session,
    settings,
    payments,
    refunds,
    orders,
    inventoryItems,
    inventoryTransactions,
    menuItems,
    recipes,
    recipeIngredients,
    suppliers,
    supplierPurchases,
    refreshAllData,
    showToast,
    confirmAction,
  } = useRms();

  // Payment Refund Modal
  const [refundModal, setRefundModal] = useState<{
    payment: Record<string, unknown>;
    amount: string;
    reason: string;
  } | null>(null);
  const [payFilter, setPayFilter] = useState("ALL");

  // Inventory & Recipe Modals
  const [ingModal, setIngModal] = useState<Record<string, unknown> | null>(null);
  const [txModal, setTxModal] = useState<{
    item: Record<string, unknown>;
    type: "Stock In" | "Stock Out" | "Adjustment";
    qty: string;
    notes: string;
  } | null>(null);
  const [recipeDishId, setRecipeDishId] = useState("");
  const [recipeIngId, setRecipeIngId] = useState("");
  const [recipeQty, setRecipeQty] = useState("");

  // Supplier Modals
  const [supModal, setSupModal] = useState<Record<string, unknown> | null>(null);
  const [purchaseModal, setPurchaseModal] = useState<{
    supplierId: string;
    itemsSummary: string;
    totalAmount: string;
    amountPaid: string;
  } | null>(null);

  /* ---------------- 9. PAYMENT MANAGEMENT ---------------- */
  if (mode === "payments") {
    const orderMap = new Map(orders.map((o) => [String(o.id), String(o.order_number)]));

    const markVerifiedPaid = async (p: Record<string, unknown>) => {
      if (p.payment_method === "Online Payment" && !settings?.razorpay_enabled) {
        showToast(
          "error",
          "Online Payment requires configured Razorpay credentials before verification."
        );
        return;
      }
      const ref = window.prompt(
        "Enter verified payment reference / receipt number:",
        `VER-${Date.now().toString().slice(-5)}`
      );
      if (!ref) return;

      await supabase
        .from("payments")
        .update({ payment_status: "Paid", verified_reference: ref.trim() })
        .eq("id", p.id);
      await supabase
        .from("orders")
        .update({ payment_status: "Paid" })
        .eq("id", p.order_id);
      await pushAdminNotification(
        "Payment Update",
        `Payment Verified (${String(p.transaction_id)})`,
        `₹${Number(p.payment_amount).toFixed(2)} marked Paid (Ref: ${ref.trim()})`,
        String(p.id)
      );
      showToast("success", "Payment verified & marked Paid.");
      refreshAllData();
    };

    const submitRefund = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!refundModal) return;
      const amt = Number(refundModal.amount);
      const maxAmt = Number(refundModal.payment.payment_amount);
      if (amt <= 0 || amt > maxAmt) {
        return showToast("error", "Refund amount must be positive and within payment total.");
      }
      const nextStatus = amt < maxAmt ? "Partially Refunded" : "Refunded";

      const { error } = await supabase.from("refunds").insert({
        payment_id: refundModal.payment.id,
        order_id: refundModal.payment.order_id,
        refund_amount: amt,
        reason: refundModal.reason.trim(),
        processed_by: session?.user.id || null,
      });
      if (error) return showToast("error", error.message);

      await supabase
        .from("payments")
        .update({ payment_status: nextStatus })
        .eq("id", refundModal.payment.id);
      await supabase
        .from("orders")
        .update({ payment_status: nextStatus })
        .eq("id", refundModal.payment.order_id);

      await logAdminActivity(
        session?.user.id,
        "PAYMENT_REFUNDED",
        "refunds",
        String(refundModal.payment.transaction_id),
        { amount: amt, status: nextStatus }
      );
      setRefundModal(null);
      showToast("success", `Refund of ₹${amt.toFixed(2)} recorded (${nextStatus}).`);
      refreshAllData();
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-3 text-xs">
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-bold text-emerald-300">
              Completed: {payments.filter((p) => p.payment_status === "Paid").length}
            </span>
            <span className="rounded-full bg-amber-500/20 px-3 py-1 font-bold text-amber-300">
              Pending: {payments.filter((p) => p.payment_status === "Pending").length}
            </span>
            <span className="rounded-full bg-rose-500/20 px-3 py-1 font-bold text-rose-300">
              Refunds: {refunds.length}
            </span>
          </div>

          <select
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value)}
            className="rms-input !w-auto"
          >
            <option value="ALL">All Payment Statuses</option>
            {["Pending", "Paid", "Failed", "Refunded", "Partially Refunded"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="rms-surface rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] rms-muted uppercase">
              <tr>
                <th className="p-3.5">Transaction ID</th>
                <th className="p-3.5">Order ID</th>
                <th className="p-3.5">Method</th>
                <th className="p-3.5">Amount</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {payments
                .filter((p) => payFilter === "ALL" || p.payment_status === payFilter)
                .map((p) => (
                  <tr key={String(p.id)}>
                    <td className="p-3.5 font-mono font-bold">{String(p.transaction_id)}</td>
                    <td className="p-3.5 text-[#c4b5fd] font-bold">
                      {orderMap.get(String(p.order_id)) || String(p.order_id).slice(0, 8)}
                    </td>
                    <td className="p-3.5">{String(p.payment_method)}</td>
                    <td className="p-3.5 font-extrabold">
                      ₹{Number(p.payment_amount).toFixed(2)}
                    </td>
                    <td className="p-3.5 font-bold">{String(p.payment_status)}</td>
                    <td className="p-3.5 rms-muted">
                      {new Date(String(p.payment_date)).toLocaleString()}
                    </td>
                    <td className="p-3.5 text-right space-x-2">
                      {p.payment_status === "Pending" && (
                        <button
                          type="button"
                          onClick={() => markVerifiedPaid(p)}
                          className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                        >
                          Verify Paid
                        </button>
                      )}
                      {p.payment_status === "Paid" && (
                        <button
                          type="button"
                          onClick={() =>
                            setRefundModal({
                              payment: p,
                              amount: String(p.payment_amount),
                              reason: "Customer refund request",
                            })
                          }
                          className="rounded-lg bg-rose-600/80 px-3 py-1 font-bold text-white cursor-pointer"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {refundModal && (
          <div
            onClick={() => setRefundModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={submitRefund}
              className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3.5"
            >
              <h3 className="text-lg font-bold">
                Process Refund — {String(refundModal.payment.transaction_id)}
              </h3>
              <input
                type="number"
                step="0.01"
                required
                value={refundModal.amount}
                onChange={(e) =>
                  setRefundModal({ ...refundModal, amount: e.target.value })
                }
                className="rms-input"
                placeholder="Refund Amount (₹)"
              />
              <input
                type="text"
                required
                value={refundModal.reason}
                onChange={(e) =>
                  setRefundModal({ ...refundModal, reason: e.target.value })
                }
                className="rms-input"
                placeholder="Refund Reason *"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefundModal(null)}
                  className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                  Confirm Refund
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 10. INVENTORY & RECIPES MANAGEMENT ---------------- */
  if (mode === "inventory") {
    const saveIngredient = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!ingModal) return;
      const payload = {
        ingredient_name: String(ingModal.ingredient_name || "").trim(),
        category: String(ingModal.category || "Raw Material").trim(),
        available_quantity: Number(ingModal.available_quantity || 0),
        measurement_unit: String(ingModal.measurement_unit || "kg").trim(),
        purchase_price: Number(ingModal.purchase_price || 0),
        min_stock_level: Number(ingModal.min_stock_level || 5),
        supplier_id: ingModal.supplier_id ? String(ingModal.supplier_id) : null,
      };
      if (ingModal.id) {
        const { error } = await supabase
          .from("inventory_items")
          .update(payload)
          .eq("id", ingModal.id);
        if (error) return showToast("error", error.message);
        showToast("success", "Ingredient updated.");
      } else {
        const { error } = await supabase.from("inventory_items").insert(payload);
        if (error) return showToast("error", error.message);
        showToast("success", "Ingredient added.");
      }
      setIngModal(null);
      refreshAllData();
    };

    const submitStockTx = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!txModal) return;
      const prev = Number(txModal.item.available_quantity);
      const q = Number(txModal.qty);
      if (q <= 0 && txModal.type !== "Adjustment") return;

      const next =
        txModal.type === "Stock In"
          ? prev + q
          : txModal.type === "Stock Out"
          ? Math.max(0, prev - q)
          : Math.max(0, q);

      await supabase
        .from("inventory_items")
        .update({ available_quantity: next })
        .eq("id", txModal.item.id);
      await supabase.from("inventory_transactions").insert({
        inventory_item_id: txModal.item.id,
        transaction_type: txModal.type,
        quantity: next - prev,
        previous_quantity: prev,
        new_quantity: next,
        unit_cost: Number(txModal.item.purchase_price || 0),
        notes: txModal.notes.trim() || txModal.type,
      });

      if (next <= Number(txModal.item.min_stock_level)) {
        await pushAdminNotification(
          "Low Stock",
          `Low Stock: ${String(txModal.item.ingredient_name)}`,
          `Remaining: ${next} ${String(txModal.item.measurement_unit)}`,
          String(txModal.item.id)
        );
      }
      setTxModal(null);
      showToast("success", "Inventory stock updated.");
      refreshAllData();
    };

    const addRecipeIngredient = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!recipeDishId || !recipeIngId || Number(recipeQty) <= 0) return;

      let recipeRow = recipes.find((r) => String(r.menu_item_id) === recipeDishId);
      if (!recipeRow) {
        const { data, error } = await supabase
          .from("recipes")
          .insert({ menu_item_id: recipeDishId })
          .select("*")
          .single();
        if (error || !data) return showToast("error", error?.message || "Recipe error");
        recipeRow = data as Record<string, unknown>;
      }
      if (!recipeRow) return;

      const { error } = await supabase.from("recipe_ingredients").upsert(
        {
          recipe_id: recipeRow.id,
          inventory_item_id: recipeIngId,
          quantity_required: Number(recipeQty),
        },
        { onConflict: "recipe_id,inventory_item_id" }
      );
      if (error) return showToast("error", error.message);
      setRecipeQty("");
      showToast("success", "Recipe auto-deduction rule saved!");
      refreshAllData();
    };

    const selectedRecipe = recipes.find((r) => String(r.menu_item_id) === recipeDishId);
    const selectedRecIngs = selectedRecipe
      ? recipeIngredients.filter((ri) => ri.recipe_id === selectedRecipe.id)
      : [];
    const ingMap = new Map(inventoryItems.map((i) => [String(i.id), i]));

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-base font-bold">
            Ingredients &amp; Stock ({inventoryItems.length})
          </h3>
          <button
            type="button"
            onClick={() =>
              setIngModal({
                id: "",
                ingredient_name: "",
                category: "Vegetables & Dairy",
                available_quantity: 20,
                measurement_unit: "kg",
                purchase_price: 50,
                min_stock_level: 5,
                supplier_id: "",
              })
            }
            className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs"
          >
            <Plus className="h-4 w-4" /> Add Ingredient
          </button>
        </div>

        <div className="rms-surface rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] rms-muted uppercase">
              <tr>
                <th className="p-3">Ingredient</th>
                <th className="p-3">Category</th>
                <th className="p-3">Available</th>
                <th className="p-3">Min Level</th>
                <th className="p-3">Unit Cost</th>
                <th className="p-3 text-right">Stock Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {inventoryItems.map((i) => {
                const low = Number(i.available_quantity) <= Number(i.min_stock_level);
                return (
                  <tr key={String(i.id)}>
                    <td className="p-3 font-bold">{String(i.ingredient_name)}</td>
                    <td className="p-3 rms-muted">{String(i.category)}</td>
                    <td className={`p-3 font-extrabold ${low ? "text-red-400" : "text-emerald-400"}`}>
                      {String(i.available_quantity)} {String(i.measurement_unit)}
                    </td>
                    <td className="p-3">{String(i.min_stock_level)}</td>
                    <td className="p-3">₹{Number(i.purchase_price).toFixed(2)}</td>
                    <td className="p-3 text-right space-x-1.5">
                      {(["Stock In", "Stock Out", "Adjustment"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            setTxModal({ item: i, type: t, qty: "", notes: "" })
                          }
                          className="rounded-lg rms-surface-alt px-2.5 py-1 font-semibold cursor-pointer"
                        >
                          {t}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setIngModal({ ...i, supplier_id: i.supplier_id || "" })}
                        className="p-1.5 rounded-lg rms-surface-alt cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          confirmAction({
                            title: `Delete "${String(i.ingredient_name)}"?`,
                            message: "This ingredient and its stock logs will be deleted.",
                            onConfirm: async () => {
                              await supabase.from("inventory_items").delete().eq("id", i.id);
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
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Recipe Builder & Inventory Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={addRecipeIngredient}
            className="rms-surface rounded-2xl p-5 space-y-3"
          >
            <h4 className="text-sm font-bold flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#EC4899]" />
              Dish Recipe Auto-Deduction Mapping
            </h4>
            <p className="text-xs rms-muted">
              Ingredients mapped here deduct automatically once when an order becomes Completed.
            </p>
            <select
              value={recipeDishId}
              onChange={(e) => setRecipeDishId(e.target.value)}
              className="rms-input"
            >
              <option value="">-- Select Menu Item --</option>
              {menuItems.map((m) => (
                <option key={String(m.id)} value={String(m.id)}>
                  {String(m.name)}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={recipeIngId}
                onChange={(e) => setRecipeIngId(e.target.value)}
                className="rms-input"
              >
                <option value="">-- Ingredient --</option>
                {inventoryItems.map((i) => (
                  <option key={String(i.id)} value={String(i.id)}>
                    {String(i.ingredient_name)} ({String(i.measurement_unit)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.001"
                placeholder="Qty per dish"
                value={recipeQty}
                onChange={(e) => setRecipeQty(e.target.value)}
                className="rms-input"
              />
            </div>
            <button type="submit" className="rms-btn-primary px-4 py-2 text-xs">
              Save Recipe Ingredient
            </button>

            {selectedRecIngs.length > 0 && (
              <div className="pt-2 space-y-1 text-xs">
                {selectedRecIngs.map((ri) => {
                  const ing = ingMap.get(String(ri.inventory_item_id));
                  return (
                    <div key={String(ri.id)} className="flex justify-between">
                      <span>{String(ing?.ingredient_name || "Ingredient")}</span>
                      <span className="font-bold">
                        {String(ri.quantity_required)} {String(ing?.measurement_unit || "")}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </form>

          <div className="rms-surface rounded-2xl p-5 max-h-80 overflow-y-auto space-y-2">
            <h4 className="text-sm font-bold">Recent Inventory History</h4>
            {inventoryTransactions.map((tx) => {
              const ing = ingMap.get(String(tx.inventory_item_id));
              return (
                <div
                  key={String(tx.id)}
                  className="flex justify-between text-xs border-b border-[var(--border-subtle)] pb-1.5"
                >
                  <div>
                    <span className="font-bold">
                      {String(ing?.ingredient_name || "Item")}
                    </span>{" "}
                    • {String(tx.transaction_type)}
                    <div className="text-[11px] rms-muted">{String(tx.notes)}</div>
                  </div>
                  <div className="text-right font-mono">
                    {String(tx.previous_quantity)} → <strong>{String(tx.new_quantity)}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {ingModal && (
          <div
            onClick={() => setIngModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={saveIngredient}
              className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3"
            >
              <h3 className="text-lg font-bold">
                {ingModal.id ? "Edit Ingredient" : "Add Ingredient"}
              </h3>
              <input
                type="text"
                required
                placeholder="Ingredient Name *"
                value={String(ingModal.ingredient_name || "")}
                onChange={(e) =>
                  setIngModal({ ...ingModal, ingredient_name: e.target.value })
                }
                className="rms-input"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Category"
                  value={String(ingModal.category || "")}
                  onChange={(e) =>
                    setIngModal({ ...ingModal, category: e.target.value })
                  }
                  className="rms-input"
                />
                <input
                  type="text"
                  placeholder="Unit (kg, L, pcs)"
                  value={String(ingModal.measurement_unit || "")}
                  onChange={(e) =>
                    setIngModal({ ...ingModal, measurement_unit: e.target.value })
                  }
                  className="rms-input"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Stock Qty"
                  value={Number(ingModal.available_quantity)}
                  onChange={(e) =>
                    setIngModal({ ...ingModal, available_quantity: e.target.value })
                  }
                  className="rms-input"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Min Level"
                  value={Number(ingModal.min_stock_level)}
                  onChange={(e) =>
                    setIngModal({ ...ingModal, min_stock_level: e.target.value })
                  }
                  className="rms-input"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Unit Price ₹"
                  value={Number(ingModal.purchase_price)}
                  onChange={(e) =>
                    setIngModal({ ...ingModal, purchase_price: e.target.value })
                  }
                  className="rms-input"
                />
              </div>
              <select
                value={String(ingModal.supplier_id || "")}
                onChange={(e) =>
                  setIngModal({ ...ingModal, supplier_id: e.target.value })
                }
                className="rms-input"
              >
                <option value="">-- Select Supplier (Optional) --</option>
                {suppliers.map((s) => (
                  <option key={String(s.id)} value={String(s.id)}>
                    {String(s.supplier_name)}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIngModal(null)}
                  className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                  Save Ingredient
                </button>
              </div>
            </form>
          </div>
        )}

        {txModal && (
          <div
            onClick={() => setTxModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <form
              onClick={(e) => e.stopPropagation()}
              onSubmit={submitStockTx}
              className="w-full max-w-sm rounded-2xl rms-surface p-6 space-y-3"
            >
              <h3 className="text-base font-bold">
                {txModal.type} — {String(txModal.item.ingredient_name)}
              </h3>
              <input
                type="number"
                step="0.001"
                required
                placeholder={
                  txModal.type === "Adjustment" ? "New Exact Quantity" : "Quantity"
                }
                value={txModal.qty}
                onChange={(e) => setTxModal({ ...txModal, qty: e.target.value })}
                className="rms-input"
              />
              <input
                type="text"
                placeholder="Notes"
                value={txModal.notes}
                onChange={(e) => setTxModal({ ...txModal, notes: e.target.value })}
                className="rms-input"
              />
              <button type="submit" className="w-full rms-btn-primary py-2.5 text-xs">
                Record {txModal.type}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  /* ---------------- 11. SUPPLIER MANAGEMENT ---------------- */
  const saveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supModal) return;
    const payload = {
      supplier_name: String(supModal.supplier_name || "").trim(),
      mobile_number: String(supModal.mobile_number || "").trim(),
      email: String(supModal.email || "").trim(),
      address: String(supModal.address || "").trim(),
      products_supplied: String(supModal.products_supplied || "").trim(),
      outstanding_payment: Number(supModal.outstanding_payment || 0),
    };
    if (supModal.id) {
      const { error } = await supabase.from("suppliers").update(payload).eq("id", supModal.id);
      if (error) return showToast("error", error.message);
      showToast("success", "Supplier updated.");
    } else {
      const { error } = await supabase.from("suppliers").insert(payload);
      if (error) return showToast("error", error.message);
      showToast("success", "Supplier added.");
    }
    setSupModal(null);
    refreshAllData();
  };

  const savePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseModal) return;
    const tot = Number(purchaseModal.totalAmount);
    const paid = Number(purchaseModal.amountPaid);
    const due = Math.max(0, tot - paid);

    const { error } = await supabase.from("supplier_purchases").insert({
      supplier_id: purchaseModal.supplierId,
      items_summary: purchaseModal.itemsSummary.trim(),
      total_amount: tot,
      amount_paid: paid,
    });
    if (error) return showToast("error", error.message);

    if (due > 0) {
      const sup = suppliers.find((s) => String(s.id) === purchaseModal.supplierId);
      await supabase
        .from("suppliers")
        .update({
          outstanding_payment: Number(sup?.outstanding_payment || 0) + due,
        })
        .eq("id", purchaseModal.supplierId);
    }

    setPurchaseModal(null);
    showToast("success", "Supplier purchase recorded.");
    refreshAllData();
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h3 className="text-base font-bold">Suppliers ({suppliers.length})</h3>
        <button
          type="button"
          onClick={() =>
            setSupModal({
              id: "",
              supplier_name: "",
              mobile_number: "",
              email: "",
              address: "",
              products_supplied: "",
              outstanding_payment: 0,
            })
          }
          className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs"
        >
          <Plus className="h-4 w-4" /> Add Supplier
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suppliers.map((s) => {
          const purchases = supplierPurchases.filter((p) => p.supplier_id === s.id);
          return (
            <div key={String(s.id)} className="rms-surface rounded-2xl p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-sm">{String(s.supplier_name)}</h4>
                  <div className="text-xs rms-muted">
                    {String(s.mobile_number)} • {String(s.email || "No email")}
                  </div>
                  <div className="text-xs text-[#c4b5fd] mt-1">
                    Supplies: {String(s.products_supplied || "General")}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] rms-muted">Outstanding</div>
                  <div className="text-sm font-extrabold text-rose-400">
                    ₹{Number(s.outstanding_payment || 0).toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-[var(--border-subtle)] text-xs">
                <span>{purchases.length} purchases logged</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPurchaseModal({
                        supplierId: String(s.id),
                        itemsSummary: "",
                        totalAmount: "",
                        amountPaid: "",
                      })
                    }
                    className="rounded-lg bg-[#7C3AED] px-2.5 py-1 font-bold text-white cursor-pointer"
                  >
                    + Purchase
                  </button>
                  <button
                    type="button"
                    onClick={() => setSupModal({ ...s })}
                    className="p-1.5 rounded-lg rms-surface-alt cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      confirmAction({
                        title: `Delete Supplier "${String(s.supplier_name)}"?`,
                        message: "Supplier and purchase history will be deleted.",
                        onConfirm: async () => {
                          await supabase.from("suppliers").delete().eq("id", s.id);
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
            </div>
          );
        })}
      </div>

      {supModal && (
        <div
          onClick={() => setSupModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveSupplier}
            className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-3"
          >
            <h3 className="text-lg font-bold">
              {supModal.id ? "Edit Supplier" : "Add Supplier"}
            </h3>
            <input
              type="text"
              required
              placeholder="Supplier Name *"
              value={String(supModal.supplier_name || "")}
              onChange={(e) =>
                setSupModal({ ...supModal, supplier_name: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="tel"
              required
              placeholder="Mobile Number *"
              value={String(supModal.mobile_number || "")}
              onChange={(e) =>
                setSupModal({ ...supModal, mobile_number: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={String(supModal.email || "")}
              onChange={(e) => setSupModal({ ...supModal, email: e.target.value })}
              className="rms-input"
            />
            <input
              type="text"
              placeholder="Address"
              value={String(supModal.address || "")}
              onChange={(e) =>
                setSupModal({ ...supModal, address: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="text"
              placeholder="Products Supplied"
              value={String(supModal.products_supplied || "")}
              onChange={(e) =>
                setSupModal({ ...supModal, products_supplied: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Outstanding Payment (₹)"
              value={Number(supModal.outstanding_payment || 0)}
              onChange={(e) =>
                setSupModal({ ...supModal, outstanding_payment: e.target.value })
              }
              className="rms-input"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSupModal(null)}
                className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                Save Supplier
              </button>
            </div>
          </form>
        </div>
      )}

      {purchaseModal && (
        <div
          onClick={() => setPurchaseModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={savePurchase}
            className="w-full max-w-sm rounded-2xl rms-surface p-6 space-y-3"
          >
            <h3 className="text-base font-bold">Record Supplier Purchase</h3>
            <input
              type="text"
              required
              placeholder="Items Purchased *"
              value={purchaseModal.itemsSummary}
              onChange={(e) =>
                setPurchaseModal({ ...purchaseModal, itemsSummary: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="number"
              step="0.01"
              required
              placeholder="Total Bill Amount (₹) *"
              value={purchaseModal.totalAmount}
              onChange={(e) =>
                setPurchaseModal({ ...purchaseModal, totalAmount: e.target.value })
              }
              className="rms-input"
            />
            <input
              type="number"
              step="0.01"
              required
              placeholder="Amount Paid Now (₹) *"
              value={purchaseModal.amountPaid}
              onChange={(e) =>
                setPurchaseModal({ ...purchaseModal, amountPaid: e.target.value })
              }
              className="rms-input"
            />
            <button type="submit" className="w-full rms-btn-primary py-2.5 text-xs">
              Save Purchase
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
