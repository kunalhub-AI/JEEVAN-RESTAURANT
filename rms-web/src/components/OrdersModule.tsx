import React, { useState } from "react";
import { Plus, Search, Printer, FileDown, Edit2, XCircle } from "lucide-react";
import { useRms } from "../context/RmsContext";
import {
  supabase,
  logAdminActivity,
  pushAdminNotification,
} from "../lib/supabase";
import { downloadOrderInvoicePdf } from "../lib/exports";

const ORDER_STATUSES = [
  "New",
  "Pending",
  "Confirmed",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

const PAYMENT_METHODS = [
  "Cash",
  "UPI",
  "Credit Card",
  "Debit Card",
  "Online Payment",
];

export function OrdersModule() {
  const {
    session,
    settings,
    orders,
    orderItems,
    menuItems,
    tables,
    customers,
    coupons,
    refreshAllData,
    showToast,
    confirmAction,
  } = useRms();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Record<string, unknown> | null>(null);

  // New Order POS Builder State
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [orderType, setOrderType] = useState("Dine-In");
  const [tableId, setTableId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentStatus, setPaymentStatus] = useState("Pending");
  const [couponCode, setCouponCode] = useState("");
  const [manualDiscount, setManualDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [cart, setCart] = useState<
    Array<{
      menuItemId: string;
      name: string;
      price: number;
      cost: number;
      qty: number;
    }>
  >([]);
  const [saving, setSaving] = useState(false);

  const taxPct = Number(settings?.tax_percentage ?? 5);

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  let matchedCoupon: Record<string, unknown> | undefined;
  let couponDiscount = 0;
  if (couponCode.trim()) {
    matchedCoupon = coupons.find(
      (c) =>
        String(c.code).toUpperCase() === couponCode.trim().toUpperCase() &&
        Boolean(c.is_active) &&
        subtotal >= Number(c.min_order_amount || 0)
    );
    if (matchedCoupon) {
      couponDiscount =
        matchedCoupon.discount_type === "Percentage"
          ? (subtotal * Number(matchedCoupon.discount_value)) / 100
          : Number(matchedCoupon.discount_value);
      if (matchedCoupon.max_discount_amount) {
        couponDiscount = Math.min(
          couponDiscount,
          Number(matchedCoupon.max_discount_amount)
        );
      }
    }
  }
  const totalDiscount = Math.min(subtotal, couponDiscount + Number(manualDiscount || 0));
  const taxable = Math.max(0, subtotal - totalDiscount);
  const taxAmount = Number(((taxable * taxPct) / 100).toFixed(2));
  const grandTotal = Number((taxable + taxAmount).toFixed(2));

  const openCreateModal = () => {
    setEditingOrder(null);
    setCustomerId("");
    setCustomerName("");
    setCustomerMobile("");
    setOrderType("Dine-In");
    setTableId("");
    setPaymentMethod("Cash");
    setPaymentStatus("Pending");
    setCouponCode("");
    setManualDiscount(0);
    setNotes("");
    setCart([]);
    setModalOpen(true);
  };

  const handleSaveNewOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast("error", "Add at least one food item to the order.");
      return;
    }
    if (!customerName.trim()) {
      showToast("error", "Enter customer name.");
      return;
    }

    // Never mark Online Payment as Paid without verified reference
    if (paymentMethod === "Online Payment" && paymentStatus === "Paid" && !settings?.razorpay_enabled) {
      showToast(
        "error",
        "Online Payment cannot be marked Paid until Razorpay merchant credentials are configured and verified."
      );
      return;
    }

    setSaving(true);
    const prefix = String(settings?.invoice_prefix || "ORD");
    const orderNumber = `${prefix}-${Date.now().toString().slice(-6)}`;
    const cogsEstimate = cart.reduce((s, c) => s + c.cost * c.qty, 0);

    const { data: ord, error } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_id: customerId || null,
        table_id: orderType === "Dine-In" && tableId ? tableId : null,
        coupon_id: matchedCoupon ? String(matchedCoupon.id) : null,
        customer_name: customerName.trim(),
        customer_mobile: customerMobile.trim(),
        order_type: orderType,
        status: "New",
        subtotal,
        tax_amount: taxAmount,
        discount_amount: totalDiscount,
        total_amount: grandTotal,
        cogs_amount: cogsEstimate,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        notes: notes.trim(),
        created_by: session?.user.id || null,
      })
      .select("*")
      .single();

    if (error || !ord) {
      setSaving(false);
      showToast("error", error?.message || "Could not create order.");
      return;
    }

    await supabase.from("order_items").insert(
      cart.map((c) => ({
        order_id: ord.id,
        menu_item_id: c.menuItemId,
        item_name: c.name,
        unit_price: c.price,
        unit_cost: c.cost,
        quantity: c.qty,
        line_total: Number((c.price * c.qty).toFixed(2)),
      }))
    );

    // Create linked payment tracking record
    await supabase.from("payments").insert({
      order_id: ord.id,
      transaction_id: `TXN-${Date.now().toString().slice(-7)}`,
      payment_amount: grandTotal,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
    });

    if (orderType === "Dine-In" && tableId) {
      await supabase
        .from("tables")
        .update({ status: "Occupied", is_available: false })
        .eq("id", tableId);
    }

    if (matchedCoupon) {
      await supabase.from("coupon_usage").insert({
        coupon_id: matchedCoupon.id,
        order_id: ord.id,
        customer_id: customerId || null,
        discount_applied: couponDiscount,
      });
      await supabase
        .from("coupons")
        .update({ used_count: Number(matchedCoupon.used_count || 0) + 1 })
        .eq("id", matchedCoupon.id);
    }

    await pushAdminNotification(
      "New Order",
      `New Order ${orderNumber}`,
      `${customerName.trim()} — ₹${grandTotal.toFixed(2)} (${orderType})`,
      String(ord.id)
    );
    await logAdminActivity(session?.user.id, "ORDER_CREATED", "orders", orderNumber, {
      total: grandTotal,
    });

    setSaving(false);
    setModalOpen(false);
    showToast("success", `Order ${orderNumber} created!`);
    refreshAllData();
  };

  const updateOrderStatus = async (ord: Record<string, unknown>, nextStatus: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", ord.id);
    if (error) {
      showToast("error", error.message);
      return;
    }
    if ((nextStatus === "Completed" || nextStatus === "Cancelled") && ord.table_id) {
      await supabase
        .from("tables")
        .update({ status: "Available", is_available: true })
        .eq("id", ord.table_id);
    }
    if (nextStatus === "Cancelled") {
      await pushAdminNotification(
        "Cancelled Order",
        `Order ${String(ord.order_number)} Cancelled`,
        `Order for ${String(ord.customer_name)} was marked Cancelled.`,
        String(ord.id)
      );
    }
    await logAdminActivity(
      session?.user.id,
      `ORDER_STATUS_${nextStatus.toUpperCase()}`,
      "orders",
      String(ord.order_number)
    );
    showToast("success", `Order ${String(ord.order_number)} → ${nextStatus}`);
    refreshAllData();
  };

  const handleSaveEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    const { error } = await supabase
      .from("orders")
      .update({
        customer_name: String(editingOrder.customer_name).trim(),
        customer_mobile: String(editingOrder.customer_mobile || "").trim(),
        notes: String(editingOrder.notes || "").trim(),
        payment_method: editingOrder.payment_method,
      })
      .eq("id", editingOrder.id);
    if (error) {
      showToast("error", error.message);
      return;
    }
    showToast("success", "Order details updated.");
    setEditingOrder(null);
    refreshAllData();
  };

  const filteredOrders = orders.filter((o) => {
    const matchStatus = statusFilter === "ALL" || o.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      String(o.order_number).toLowerCase().includes(q) ||
      String(o.customer_name).toLowerCase().includes(q) ||
      String(o.customer_mobile).toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 rms-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Order ID, Customer Name or Mobile..."
              className="rms-input !pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rms-input !w-auto"
          >
            <option value="ALL">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs shadow-lg"
        >
          <Plus className="h-4 w-4" /> Create New Order
        </button>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="rms-surface rounded-2xl p-12 text-center text-sm rms-muted">
          No orders match your filter. Click &ldquo;Create New Order&rdquo; to create one.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((ord) => {
            const items = orderItems.filter((i) => i.order_id === ord.id);
            return (
              <div
                key={String(ord.id)}
                className="rms-surface rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-extrabold text-[#c4b5fd]">
                        {String(ord.order_number)}
                      </span>
                      <span className="rounded-full bg-[#7C3AED]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#c4b5fd]">
                        {String(ord.order_type)}
                      </span>
                      <span className="rounded-full bg-[#EC4899]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#EC4899]">
                        {String(ord.payment_method)} • {String(ord.payment_status)}
                      </span>
                    </div>
                    <div className="text-xs rms-muted mt-1">
                      {String(ord.customer_name)}{" "}
                      {ord.customer_mobile ? `(${String(ord.customer_mobile)})` : ""} •{" "}
                      {new Date(String(ord.created_at)).toLocaleString()}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ord.status === "New" || ord.status === "Pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(ord, "Confirmed")}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            confirmAction({
                              title: `Reject Order ${String(ord.order_number)}?`,
                              message: "This will mark the order as Cancelled.",
                              onConfirm: () => updateOrderStatus(ord, "Cancelled"),
                            })
                          }
                          className="rounded-lg bg-red-600/80 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    ) : null}

                    <select
                      value={String(ord.status)}
                      onChange={(e) => updateOrderStatus(ord, e.target.value)}
                      className="rms-input !w-auto !py-1.5 !text-xs font-bold"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setEditingOrder({ ...ord })}
                      className="rounded-lg rms-surface-alt p-2 text-xs cursor-pointer"
                      title="Edit Order Details"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="rounded-lg rms-surface-alt p-2 text-xs cursor-pointer"
                      title="Print Receipt"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadOrderInvoicePdf({
                          restaurantName: String(settings?.restaurant_name || "Jeevan Restaurant"),
                          gstin: String(settings?.gstin || ""),
                          address: String(settings?.address || ""),
                          contact: String(settings?.contact_number || ""),
                          footer: String(settings?.invoice_footer || ""),
                          order: ord,
                          items,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#7C3AED] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      <FileDown className="h-3.5 w-3.5" /> PDF Invoice
                    </button>
                  </div>
                </div>

                {/* Items */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {items.map((it) => (
                    <div key={String(it.id)} className="flex justify-between pr-4">
                      <span>
                        {String(it.item_name)} × {String(it.quantity)}
                      </span>
                      <span className="font-semibold">
                        ₹{Number(it.line_total).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
                  <span className="rms-muted">
                    Subtotal: ₹{Number(ord.subtotal).toFixed(2)} | Tax: ₹
                    {Number(ord.tax_amount).toFixed(2)} | Discount: -₹
                    {Number(ord.discount_amount).toFixed(2)}
                  </span>
                  <span className="text-base font-extrabold text-[#EC4899]">
                    Total: ₹{Number(ord.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Order POS Modal */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveNewOrder}
            className="w-full max-w-4xl rounded-3xl rms-surface p-6 shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-6 max-h-[92vh] overflow-y-auto"
          >
            <div className="lg:col-span-7 space-y-3">
              <h3 className="text-lg font-bold">Select Food Items</h3>
              {menuItems.length === 0 ? (
                <p className="text-xs rms-muted">
                  No menu items added yet. Add items in Menu Management first.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto">
                  {menuItems
                    .filter((m) => Boolean(m.is_available) && !Boolean(m.is_out_of_stock))
                    .map((m) => {
                      const effPrice =
                        m.discount_price !== null && m.discount_price !== undefined
                          ? Number(m.discount_price)
                          : Number(m.price);
                      return (
                        <button
                          key={String(m.id)}
                          type="button"
                          onClick={() =>
                            setCart((prev) => {
                              const ex = prev.find((x) => x.menuItemId === String(m.id));
                              if (ex) {
                                return prev.map((x) =>
                                  x.menuItemId === ex.menuItemId
                                    ? { ...x, qty: x.qty + 1 }
                                    : x
                                );
                              }
                              return [
                                ...prev,
                                {
                                  menuItemId: String(m.id),
                                  name: String(m.name),
                                  price: effPrice,
                                  cost: Number(m.cost_price || 0),
                                  qty: 1,
                                },
                              ];
                            })
                          }
                          className="rms-surface-alt rounded-xl p-3 text-left hover:border-[#7C3AED] cursor-pointer"
                        >
                          <div className="text-xs font-bold line-clamp-1">{String(m.name)}</div>
                          <div className="text-xs font-extrabold text-[#EC4899] mt-1">
                            ₹{effPrice.toFixed(2)}
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">Order Details</h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rms-muted cursor-pointer"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>

              <select
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  const c = customers.find((x) => String(x.id) === e.target.value);
                  if (c) {
                    setCustomerName(String(c.full_name));
                    setCustomerMobile(String(c.mobile_number));
                  }
                }}
                className="rms-input"
              >
                <option value="">-- Select Saved Customer or Enter Below --</option>
                {customers.map((c) => (
                  <option key={String(c.id)} value={String(c.id)}>
                    {String(c.full_name)} ({String(c.mobile_number)})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Customer Name *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="rms-input"
                />
                <input
                  type="tel"
                  placeholder="Mobile Number"
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  className="rms-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value)}
                  className="rms-input"
                >
                  <option value="Dine-In">Dine-In</option>
                  <option value="Takeaway">Takeaway</option>
                  <option value="Delivery">Delivery</option>
                </select>
                {orderType === "Dine-In" && (
                  <select
                    value={tableId}
                    onChange={(e) => setTableId(e.target.value)}
                    className="rms-input"
                  >
                    <option value="">Assign Table</option>
                    {tables.map((t) => (
                      <option key={String(t.id)} value={String(t.id)}>
                        {String(t.table_number)} ({String(t.status)})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Cart Items */}
              <div className="max-h-36 overflow-y-auto space-y-1.5 text-xs border-y border-[var(--border-subtle)] py-2">
                {cart.map((c) => (
                  <div key={c.menuItemId} className="flex items-center justify-between">
                    <span>
                      {c.name} × {c.qty}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">₹{(c.price * c.qty).toFixed(2)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCart((p) => p.filter((x) => x.menuItemId !== c.menuItemId))
                        }
                        className="text-red-400 cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Coupon Code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="rms-input font-mono"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Extra Discount (₹)"
                  value={manualDiscount || ""}
                  onChange={(e) => setManualDiscount(Number(e.target.value))}
                  className="rms-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="rms-input"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="rms-input"
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>

              <div className="text-xs space-y-1 pt-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax ({taxPct}%)</span>
                  <span>₹{taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-emerald-400">
                  <span>Discount</span>
                  <span>-₹{totalDiscount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#EC4899] pt-1">
                  <span>Total</span>
                  <span>₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rms-btn-primary py-3 text-xs"
              >
                {saving ? "Saving Order..." : "Save & Create Order"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div
          onClick={() => setEditingOrder(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEditOrder}
            className="w-full max-w-md rounded-2xl rms-surface p-6 space-y-4"
          >
            <h3 className="text-lg font-bold">
              Edit Order {String(editingOrder.order_number)}
            </h3>
            <input
              type="text"
              required
              value={String(editingOrder.customer_name || "")}
              onChange={(e) =>
                setEditingOrder({ ...editingOrder, customer_name: e.target.value })
              }
              className="rms-input"
              placeholder="Customer Name"
            />
            <input
              type="tel"
              value={String(editingOrder.customer_mobile || "")}
              onChange={(e) =>
                setEditingOrder({ ...editingOrder, customer_mobile: e.target.value })
              }
              className="rms-input"
              placeholder="Customer Mobile"
            />
            <select
              value={String(editingOrder.payment_method || "Cash")}
              onChange={(e) =>
                setEditingOrder({ ...editingOrder, payment_method: e.target.value })
              }
              className="rms-input"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <textarea
              rows={2}
              value={String(editingOrder.notes || "")}
              onChange={(e) =>
                setEditingOrder({ ...editingOrder, notes: e.target.value })
              }
              className="rms-input"
              placeholder="Order notes"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="rms-btn-primary px-5 py-2 text-xs">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
