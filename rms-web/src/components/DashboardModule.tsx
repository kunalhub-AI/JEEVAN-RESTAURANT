import React, { useMemo } from "react";
import {
  IndianRupee,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  Utensils,
  Calendar,
  Users,
  Wallet,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { useRms } from "../context/RmsContext";

export function DashboardModule({
  onNavigate,
}: {
  onNavigate: (tab: string) => void;
}) {
  const {
    orders,
    orderItems,
    menuItems,
    reservations,
    customers,
    expenses,
    payments,
    refunds,
    inventoryItems,
    activityLogs,
  } = useRms();

  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);

    const validOrders = orders.filter((o) => o.status !== "Cancelled");
    const totalRefunds = refunds.reduce(
      (s, r) => s + Number(r.refund_amount || 0),
      0
    );

    const grossRevenue = validOrders.reduce(
      (s, o) => s + Number(o.total_amount || 0),
      0
    );
    const totalRevenue = Math.max(0, grossRevenue - totalRefunds);

    const todayRevenue = validOrders
      .filter((o) => String(o.created_at).slice(0, 10) === todayStr)
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    const monthlyRevenue = validOrders
      .filter((o) => String(o.created_at).slice(0, 7) === monthStr)
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    const totalOrders = orders.length;
    const todayOrders = orders.filter(
      (o) => String(o.created_at).slice(0, 10) === todayStr
    ).length;
    const pendingOrders = orders.filter((o) =>
      ["New", "Pending", "Confirmed", "Preparing", "Ready"].includes(
        String(o.status)
      )
    ).length;
    const completedOrders = orders.filter((o) => o.status === "Completed").length;
    const cancelledOrders = orders.filter((o) => o.status === "Cancelled").length;

    const activeReservations = reservations.filter((r) =>
      ["Pending", "Confirmed", "Seated"].includes(String(r.status))
    ).length;

    const totalExpenses = expenses.reduce(
      (s, e) => s + Number(e.expense_amount || 0),
      0
    );
    const totalCogs = validOrders.reduce(
      (s, o) => s + Number(o.cogs_amount || 0),
      0
    );
    const netProfit = totalRevenue - totalExpenses - totalCogs;

    // Weekly (last 7 days) & Monthly (last 6 months) series from actual DB rows
    const last7Days: Array<{ label: string; revenue: number; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayOrders = validOrders.filter(
        (o) => String(o.created_at).slice(0, 10) === key
      );
      last7Days.push({
        label: key.slice(5),
        revenue: dayOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0),
        count: dayOrders.length,
      });
    }

    const monthlyMap = new Map<string, { revenue: number; count: number }>();
    validOrders.forEach((o) => {
      const m = String(o.created_at).slice(0, 7);
      const cur = monthlyMap.get(m) || { revenue: 0, count: 0 };
      monthlyMap.set(m, {
        revenue: cur.revenue + Number(o.total_amount || 0),
        count: cur.count + 1,
      });
    });
    const monthlySeries = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([label, v]) => ({ label, ...v }));

    // Popular food items from real order_items
    const popMap = new Map<string, { name: string; qty: number; rev: number }>();
    const validOrderIds = new Set(validOrders.map((o) => String(o.id)));
    orderItems.forEach((it) => {
      if (!validOrderIds.has(String(it.order_id))) return;
      const name = String(it.item_name);
      const cur = popMap.get(name) || { name, qty: 0, rev: 0 };
      popMap.set(name, {
        name,
        qty: cur.qty + Number(it.quantity || 0),
        rev: cur.rev + Number(it.line_total || 0),
      });
    });
    const popularFoods = Array.from(popMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    const lowStock = inventoryItems.filter(
      (i) => Number(i.available_quantity) <= Number(i.min_stock_level)
    );

    return {
      totalRevenue,
      todayRevenue,
      monthlyRevenue,
      totalOrders,
      todayOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalMenuItems: menuItems.length,
      activeReservations,
      totalCustomers: customers.length,
      totalExpenses,
      netProfit,
      last7Days,
      monthlySeries,
      popularFoods,
      lowStock,
    };
  }, [
    orders,
    orderItems,
    menuItems,
    reservations,
    customers,
    expenses,
    refunds,
    inventoryItems,
  ]);

  const kpiCards = [
    { label: "Total Revenue", value: `₹${stats.totalRevenue.toFixed(2)}`, icon: IndianRupee, accent: "text-[#c4b5fd]" },
    { label: "Today's Revenue", value: `₹${stats.todayRevenue.toFixed(2)}`, icon: TrendingUp, accent: "text-emerald-400" },
    { label: "Monthly Revenue", value: `₹${stats.monthlyRevenue.toFixed(2)}`, icon: IndianRupee, accent: "text-[#EC4899]" },
    { label: "Net Profit", value: `₹${stats.netProfit.toFixed(2)}`, icon: TrendingUp, accent: stats.netProfit >= 0 ? "text-emerald-400" : "text-red-400" },
    { label: "Total Orders", value: stats.totalOrders, icon: ShoppingBag, accent: "text-white" },
    { label: "Today's Orders", value: stats.todayOrders, icon: ShoppingBag, accent: "text-[#c4b5fd]" },
    { label: "Pending Orders", value: stats.pendingOrders, icon: Clock, accent: "text-amber-400" },
    { label: "Completed Orders", value: stats.completedOrders, icon: CheckCircle2, accent: "text-emerald-400" },
    { label: "Cancelled Orders", value: stats.cancelledOrders, icon: XCircle, accent: "text-red-400" },
    { label: "Total Menu Items", value: stats.totalMenuItems, icon: Utensils, accent: "text-[#EC4899]" },
    { label: "Active Reservations", value: stats.activeReservations, icon: Calendar, accent: "text-amber-300" },
    { label: "Total Customers", value: stats.totalCustomers, icon: Users, accent: "text-[#c4b5fd]" },
    { label: "Total Expenses", value: `₹${stats.totalExpenses.toFixed(2)}`, icon: Wallet, accent: "text-rose-400" },
  ];

  const maxWeeklyRev = Math.max(1, ...stats.last7Days.map((d) => d.revenue));
  const maxWeeklyOrd = Math.max(1, ...stats.last7Days.map((d) => d.count));
  const maxMonthRev = Math.max(1, ...stats.monthlySeries.map((d) => d.revenue));

  return (
    <div className="space-y-6">
      {/* 13 Real-Time KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rms-surface rounded-2xl p-4 flex flex-col justify-between shadow-sm hover:border-[#7C3AED]/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium rms-muted">{c.label}</span>
                <Icon className={`h-4 w-4 ${c.accent}`} />
              </div>
              <div className={`mt-2 text-xl font-extrabold ${c.accent}`}>
                {c.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row: Weekly Sales, Weekly Orders, Monthly Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rms-surface rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-4">Weekly Revenue Analytics (Last 7 Days)</h3>
          <div className="flex items-end gap-2.5 h-40 pt-4">
            {stats.last7Days.map((d) => (
              <div key={d.label} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] rms-muted">₹{Math.round(d.revenue)}</span>
                <div
                  style={{ height: `${Math.max(6, (d.revenue / maxWeeklyRev) * 100)}%` }}
                  className="w-full rounded-t-lg bg-gradient-to-t from-[#7C3AED] to-[#EC4899]"
                />
                <span className="text-[10px] rms-muted">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rms-surface rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-4">Orders Analytics Graph (Last 7 Days)</h3>
          <div className="flex items-end gap-2.5 h-40 pt-4">
            {stats.last7Days.map((d) => (
              <div key={d.label} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] rms-muted">{d.count}</span>
                <div
                  style={{ height: `${Math.max(6, (d.count / maxWeeklyOrd) * 100)}%` }}
                  className="w-full rounded-t-lg bg-[#7C3AED]"
                />
                <span className="text-[10px] rms-muted">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rms-surface rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-4">Monthly Sales Chart</h3>
          {stats.monthlySeries.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-xs rms-muted">
              No completed orders recorded yet.
            </div>
          ) : (
            <div className="flex items-end gap-3 h-40 pt-4">
              {stats.monthlySeries.map((m) => (
                <div key={m.label} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] rms-muted">₹{Math.round(m.revenue)}</span>
                  <div
                    style={{ height: `${Math.max(8, (m.revenue / maxMonthRev) * 100)}%` }}
                    className="w-full max-w-[40px] rounded-t-lg bg-emerald-500"
                  />
                  <span className="text-[10px] rms-muted">{m.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Operational Lists Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Recent Orders */}
        <div className="rms-surface rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Recent Orders</h3>
            <button
              type="button"
              onClick={() => onNavigate("orders")}
              className="text-xs text-[#EC4899] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs rms-muted">No orders created yet.</p>
          ) : (
            orders.slice(0, 5).map((o) => (
              <div
                key={String(o.id)}
                className="flex items-center justify-between text-xs border-b border-[var(--border-subtle)] pb-2"
              >
                <div>
                  <div className="font-bold">{String(o.order_number)}</div>
                  <div className="rms-muted">{String(o.customer_name)}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold">₹{Number(o.total_amount).toFixed(2)}</div>
                  <div className="text-[10px] text-[#c4b5fd]">{String(o.status)}</div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Recent Transactions */}
        <div className="rms-surface rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Recent Transactions</h3>
            <button
              type="button"
              onClick={() => onNavigate("payments")}
              className="text-xs text-[#EC4899] hover:underline cursor-pointer"
            >
              Payments
            </button>
          </div>
          {payments.length === 0 ? (
            <p className="text-xs rms-muted">No payment transactions yet.</p>
          ) : (
            payments.slice(0, 5).map((p) => (
              <div
                key={String(p.id)}
                className="flex items-center justify-between text-xs border-b border-[var(--border-subtle)] pb-2"
              >
                <div>
                  <div className="font-mono font-semibold">{String(p.transaction_id)}</div>
                  <div className="rms-muted">{String(p.payment_method)}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold">₹{Number(p.payment_amount).toFixed(2)}</div>
                  <div className="text-[10px] text-emerald-400">{String(p.payment_status)}</div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Popular Food Items */}
        <div className="rms-surface rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold">Popular Food Items</h3>
          {stats.popularFoods.length === 0 ? (
            <p className="text-xs rms-muted">Order items will rank here automatically.</p>
          ) : (
            stats.popularFoods.map((f) => (
              <div
                key={f.name}
                className="flex items-center justify-between text-xs border-b border-[var(--border-subtle)] pb-2"
              >
                <span className="font-semibold truncate max-w-[150px]">{f.name}</span>
                <span className="font-bold text-[#EC4899]">{f.qty} sold</span>
              </div>
            ))
          )}
        </div>

        {/* Low Stock & Activity */}
        <div className="rms-surface rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Low Stock Alerts ({stats.lowStock.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("inventory")}
              className="text-xs text-[#EC4899] hover:underline cursor-pointer"
            >
              Inventory
            </button>
          </div>
          {stats.lowStock.length === 0 ? (
            <p className="text-xs text-emerald-400">All ingredients above minimum stock.</p>
          ) : (
            stats.lowStock.slice(0, 3).map((i) => (
              <div key={String(i.id)} className="flex justify-between text-xs text-amber-300">
                <span>{String(i.ingredient_name)}</span>
                <span className="font-bold">
                  {String(i.available_quantity)} {String(i.measurement_unit)}
                </span>
              </div>
            ))
          )}

          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <h4 className="text-xs font-bold mb-1.5">Recent Activities</h4>
            {activityLogs.slice(0, 3).map((a) => (
              <div key={String(a.id)} className="text-[11px] rms-muted truncate">
                • {String(a.action)} ({String(a.entity_type)})
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
