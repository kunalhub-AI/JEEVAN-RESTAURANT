"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  Receipt,
  ChefHat,
  UtensilsCrossed,
  ListOrdered,
  Image as ImageIcon,
  Boxes,
  Users,
  CreditCard,
  BarChart3,
  Calendar,
  UserCog,
  QrCode,
  Globe,
  Tag,
  Wallet,
  FileSpreadsheet,
  DatabaseBackup,
  Shield,
  Crown,
  LogOut,
  Menu as MenuIcon,
  X,
  Plus,
  Check,
  Printer,
} from "lucide-react";
import { OwnerLoginView } from "@/components/owner/OwnerLoginView";
import { OwnerSecondaryModules } from "@/components/owner/OwnerSecondaryModules";

const SIDEBAR_MODULES = [
  { id: "overview", label: "1. Dashboard Overview", icon: LayoutDashboard },
  { id: "orders", label: "2. Order Management", icon: ShoppingBag },
  { id: "pos", label: "3. POS Billing", icon: Receipt },
  { id: "kds", label: "4. Kitchen Display (KDS)", icon: ChefHat },
  { id: "menu", label: "5. Menu Management", icon: UtensilsCrossed },
  { id: "all-products", label: "6. All Menu Products", icon: ListOrdered },
  { id: "photos", label: "7. Product Photo Mgmt", icon: ImageIcon },
  { id: "inventory", label: "8. Inventory Management", icon: Boxes },
  { id: "customers", label: "9. Customer Management", icon: Users },
  { id: "payments", label: "10. Payment Management", icon: CreditCard },
  { id: "analytics", label: "11. Sales & Analytics", icon: BarChart3 },
  { id: "reservations", label: "12. Reservations", icon: Calendar },
  { id: "staff", label: "13. Staff Management", icon: UserCog },
  { id: "qrs", label: "14. QR Code Management", icon: QrCode },
  { id: "website", label: "15. Website Management", icon: Globe },
  { id: "offers", label: "16. Offers & Discounts", icon: Tag },
  { id: "expenses", label: "17. Expenses Management", icon: Wallet },
  { id: "reports", label: "18. Reports", icon: FileSpreadsheet },
  { id: "backups", label: "19. Backup & Restore", icon: DatabaseBackup },
  { id: "security", label: "20. Security Settings", icon: Shield },
  { id: "owner", label: "21. Owner Account", icon: Crown },
];

export default function SeparateOwnerPortalPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [ownerProvisioned, setOwnerProvisioned] = useState(true);
  const [csrfToken, setCsrfToken] = useState("");
  const [ownerProfile, setOwnerProfile] = useState({
    id: "",
    email: "",
    name: "",
    phone: "",
    mfaEnabled: false,
  });

  const [activeModule, setActiveModule] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [flashMsg, setFlashMsg] = useState("");

  // Primary module data
  const [overviewData, setOverviewData] = useState<Record<string, unknown>>({});
  const [ordersList, setOrdersList] = useState<Array<Record<string, unknown>>>([]);
  const [orderSearch, setOrderSearch] = useState("");
  const [categories, setCategories] = useState<Array<Record<string, unknown>>>([]);
  const [products, setProducts] = useState<Array<Record<string, unknown>>>([]);
  const [prodSearch, setProdSearch] = useState("");

  // Menu Editor Form
  const [dishModal, setDishModal] = useState<Record<string, unknown> | null>(null);
  const [catForm, setCatForm] = useState({ en: "", mr: "", descriptionEn: "" });

  const flash = (msg: string) => {
    setFlashMsg(msg);
    setTimeout(() => setFlashMsg(""), 3500);
  };

  const checkOwnerAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/owner/auth", { cache: "no-store" });
      const data = await res.json();
      setOwnerProvisioned(Boolean(data?.ownerProvisioned));
      if (data?.authenticated && data?.owner) {
        setAuthenticated(true);
        setCsrfToken(data.csrfToken || "");
        setOwnerProfile(data.owner);
      } else {
        setAuthenticated(false);
      }
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    checkOwnerAuth();
  }, [checkOwnerAuth]);

  const loadPrimaryModule = useCallback(async (mod: string) => {
    if (mod === "overview") {
      const r = await fetch("/api/v1/owner/manage?module=overview", { cache: "no-store" });
      if (r.ok) setOverviewData(await r.json());
    } else if (mod === "orders") {
      const r = await fetch("/api/v1/owner/manage?module=orders", { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        setOrdersList(d.orders || []);
      }
    } else if (mod === "menu" || mod === "all-products") {
      const r = await fetch("/api/v1/owner/manage?module=menu", { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        setCategories(d.categories || []);
        setProducts(d.products || []);
      }
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadPrimaryModule(activeModule);
    }
  }, [authenticated, activeModule, loadPrimaryModule]);

  const postOwnerAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/v1/owner/manage", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      alert(d?.error || "Operation failed.");
      return false;
    }
    return true;
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-forest-950 text-gold-300">
        Initializing Secure Owner Environment...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <OwnerLoginView
        ownerProvisioned={ownerProvisioned}
        onAuthenticated={checkOwnerAuth}
      />
    );
  }

  const metrics = (overviewData.metrics as Record<string, number>) || {};
  const popular = (overviewData.popularProducts as Array<Record<string, unknown>>) || [];
  const lowStock = (overviewData.lowStock as Array<Record<string, unknown>>) || [];
  const txns = (overviewData.recentTransactions as Array<Record<string, unknown>>) || [];
  const dailySeries = (overviewData.dailySeries as Array<Record<string, unknown>>) || [];

  return (
    <div className="min-h-screen flex bg-[#061810] text-cream-50">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 transform border-r border-gold-500/25 bg-forest-950 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-gold-500/25 flex items-center justify-between">
          <div>
            <div className="font-serif text-lg font-bold tracking-wider text-gold-300">
              JEEVAN OWNER
            </div>
            <div className="text-[11px] text-cream-200/65 truncate max-w-[190px]">
              {ownerProfile.email}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-cream-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_MODULES.map((m) => {
            const Icon = m.icon;
            const active = activeModule === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setActiveModule(m.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-gold-500 to-gold-400 text-forest-950 font-bold shadow-md"
                    : "text-cream-100/80 hover:bg-forest-900 hover:text-gold-300"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-gold-500/20">
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/v1/owner/auth", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "logout" }),
              });
              setAuthenticated(false);
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out Owner
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gold-500/25 bg-forest-950/95 backdrop-blur-xl px-4 sm:px-8 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-gold-500/35 p-2 text-gold-300"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <h1 className="font-serif text-xl sm:text-2xl font-bold text-gold-300">
              {SIDEBAR_MODULES.find((x) => x.id === activeModule)?.label}
            </h1>
          </div>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-gold-500/40 px-4 py-1.5 text-xs font-semibold text-gold-300 hover:bg-forest-900"
          >
            Open Customer Website ↗
          </a>
        </header>

        <main className="p-4 sm:p-8 space-y-6">
          {flashMsg && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200">
              <Check className="h-4 w-4" />
              <span>{flashMsg}</span>
            </div>
          )}

          {/* 1. DASHBOARD OVERVIEW */}
          {activeModule === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                {[
                  ["Total Revenue", `₹${metrics.totalRevenue ?? 0}`],
                  ["Today's Sales", `₹${metrics.todaySales ?? 0}`],
                  ["Total Orders", String(metrics.totalOrders ?? 0)],
                  ["Pending", String(metrics.pendingOrders ?? 0)],
                  ["Completed", String(metrics.completedOrders ?? 0)],
                  ["Cancelled", String(metrics.cancelledOrders ?? 0)],
                  ["Customers", String(metrics.totalCustomers ?? 0)],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-gold-500/25 bg-forest-900/60 p-4"
                  >
                    <div className="text-[11px] text-cream-200/70">{label}</div>
                    <div className="mt-1 text-xl font-bold text-gold-300">{val}</div>
                  </div>
                ))}
              </div>

              {/* Sales Bar Chart */}
              <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-5">
                <h3 className="font-serif text-lg font-bold text-gold-300 mb-4">
                  Recent Daily Sales Graph
                </h3>
                {dailySeries.length === 0 ? (
                  <p className="text-xs text-cream-200/65">
                    No completed orders recorded yet. Real sales bars appear automatically as orders arrive.
                  </p>
                ) : (
                  <div className="flex items-end gap-3 h-40 pt-4">
                    {dailySeries.slice(0, 14).reverse().map((d) => {
                      const maxRev = Math.max(
                        1,
                        ...dailySeries.map((x) => Number(x.revenue || 0))
                      );
                      const pct = Math.max(
                        8,
                        Math.round((Number(d.revenue || 0) / maxRev) * 100)
                      );
                      return (
                        <div
                          key={String(d.period)}
                          className="flex-1 flex flex-col items-center gap-1"
                        >
                          <span className="text-[10px] text-gold-300">
                            ₹{String(d.revenue)}
                          </span>
                          <div
                            style={{ height: `${pct}%` }}
                            className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-gold-600 to-gold-300"
                          />
                          <span className="text-[10px] text-cream-200/60">
                            {String(d.period).slice(5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-5">
                  <h3 className="font-serif text-lg font-bold text-gold-300 mb-3">
                    Popular Ordered Dishes
                  </h3>
                  {popular.length === 0 ? (
                    <p className="text-xs text-cream-200/60">No order items yet.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {popular.map((p) => (
                        <div key={String(p.product_id)} className="flex justify-between">
                          <span>{String(p.en)}</span>
                          <span className="font-bold text-gold-300">
                            {String(p.totalQty)} sold
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-5">
                  <h3 className="font-serif text-lg font-bold text-gold-300 mb-3">
                    Low Stock Alerts ({lowStock.length})
                  </h3>
                  {lowStock.length === 0 ? (
                    <p className="text-xs text-emerald-300">
                      All menu items are well stocked.
                    </p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {lowStock.map((l) => (
                        <div key={String(l.id)} className="flex justify-between">
                          <span>{String(l.en)}</span>
                          <span className="font-bold text-rose-400">
                            {String(l.stock_qty)} left
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-5">
                  <h3 className="font-serif text-lg font-bold text-gold-300 mb-3">
                    Recent Transactions
                  </h3>
                  {txns.length === 0 ? (
                    <p className="text-xs text-cream-200/60">No transactions yet.</p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {txns.slice(0, 6).map((t) => (
                        <div key={String(t.id)} className="flex justify-between">
                          <span>
                            {String(t.order_number)} ({String(t.status)})
                          </span>
                          <span className="font-bold text-gold-300">
                            ₹{String(t.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. ORDER MANAGEMENT */}
          {activeModule === "orders" && (
            <div className="space-y-4">
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order number, customer name, or table..."
                className="w-full max-w-md rounded-xl border border-gold-500/30 bg-forest-950 px-4 py-2.5 text-xs text-cream-50"
              />
              {ordersList.length === 0 ? (
                <div className="rounded-2xl border border-gold-500/25 bg-forest-950 p-12 text-center text-xs text-cream-200/70">
                  No orders received yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {ordersList
                    .filter(
                      (o) =>
                        !orderSearch ||
                        String(o.order_number)
                          .toLowerCase()
                          .includes(orderSearch.toLowerCase()) ||
                        String(o.customer_name)
                          .toLowerCase()
                          .includes(orderSearch.toLowerCase())
                    )
                    .map((ord) => (
                      <div
                        key={String(ord.id)}
                        className="rounded-2xl border border-gold-500/30 bg-forest-950 p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <span className="font-mono text-sm font-bold text-gold-300">
                              {String(ord.order_number)}
                            </span>{" "}
                            <span className="text-xs text-cream-200/75">
                              • {String(ord.source)} • {String(ord.customer_name)} (
                              {String(ord.customer_phone || "No phone")})
                              {ord.table_number ? ` • ${ord.table_number}` : ""}
                            </span>
                            <div className="text-[11px] text-cream-200/60">
                              {new Date(String(ord.created_at)).toLocaleString()} • Payment:{" "}
                              <strong>{String(ord.payment_status)}</strong> ({String(ord.payment_method)})
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={String(ord.status)}
                              onChange={async (e) => {
                                const ok = await postOwnerAction({
                                  action: "update_order_status",
                                  orderId: ord.id,
                                  status: e.target.value,
                                });
                                if (ok) {
                                  flash(`Order ${ord.order_number} updated to ${e.target.value}`);
                                  loadPrimaryModule("orders");
                                }
                              }}
                              className="rounded-full border border-gold-500/40 bg-forest-900 px-3.5 py-1.5 text-xs font-bold text-gold-300"
                            >
                              {[
                                "PENDING",
                                "ACCEPTED",
                                "PREPARING",
                                "READY",
                                "COMPLETED",
                                "REJECTED",
                                "CANCELLED",
                              ].map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => window.print()}
                              className="rounded-full border border-gold-500/35 p-2 text-gold-300 cursor-pointer"
                              title="Print Invoice"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="border-t border-gold-500/15 pt-2 text-xs space-y-1">
                          {((ord.items as Array<Record<string, unknown>>) || []).map(
                            (it, i) => (
                              <div key={i} className="flex justify-between">
                                <span>
                                  {String(it.en)} ({String(it.mr)}) × {String(it.quantity)}
                                </span>
                                <span className="text-gold-300">
                                  {it.price !== null ? `₹${it.line_total}` : "ON MRP"}
                                </span>
                              </div>
                            )
                          )}
                        </div>
                        <div className="flex justify-between border-t border-gold-500/15 pt-2 text-sm font-bold text-gold-300">
                          <span>Total</span>
                          <span>₹{String(ord.total_amount)}</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* 5 & 6. MENU MANAGEMENT & ALL PRODUCTS */}
          {(activeModule === "menu" || activeModule === "all-products") && (
            <div className="space-y-6">
              {activeModule === "menu" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const ok = await postOwnerAction({
                        action: "save_category",
                        ...catForm,
                      });
                      if (ok) {
                        setCatForm({ en: "", mr: "", descriptionEn: "" });
                        flash("Category saved.");
                        loadPrimaryModule("menu");
                      }
                    }}
                    className="lg:col-span-5 rounded-2xl border border-gold-500/25 bg-forest-950 p-5 space-y-3"
                  >
                    <h3 className="font-serif text-lg font-bold text-gold-300">
                      Add / Update Category
                    </h3>
                    <input
                      type="text"
                      required
                      placeholder="Category English Name"
                      value={catForm.en}
                      onChange={(e) => setCatForm({ ...catForm, en: e.target.value })}
                      className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="मराठी विभाग नाव"
                      value={catForm.mr}
                      onChange={(e) => setCatForm({ ...catForm, mr: e.target.value })}
                      className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3 py-2 text-xs font-marathi"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-gold-500 px-5 py-2 text-xs font-bold text-forest-950 cursor-pointer"
                    >
                      Save Category
                    </button>
                  </form>

                  <div className="lg:col-span-7 rounded-2xl border border-gold-500/25 bg-forest-950 p-5 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-gold-300">
                        Product Catalog ({products.length} Dishes across {categories.length} Categories)
                      </h3>
                      <p className="text-xs text-cream-200/70 mt-1">
                        Every change updates the Customer Website, POS Billing, and Android `/api/products` immediately.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDishModal({
                          id: "",
                          categoryId: String(categories[0]?.id || "spl-punjabi-dishes"),
                          en: "",
                          mr: "",
                          price: 150,
                          isMrp: false,
                          available: true,
                          dietary: "VEG",
                        })
                      }
                      className="mt-4 w-fit inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-6 py-2.5 text-xs font-bold text-forest-950 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" /> Add New Dish
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <input
                  type="search"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Search all menu products by code, English or Marathi name..."
                  className="w-full max-w-md rounded-xl border border-gold-500/30 bg-forest-950 px-4 py-2.5 text-xs"
                />
                <span className="text-xs text-gold-300 font-bold">
                  Total: {products.length} Products
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-gold-500/25 bg-forest-950 max-h-[560px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-forest-900 text-gold-300 uppercase">
                    <tr>
                      <th className="p-3">Code</th>
                      <th className="p-3">Dish (EN / मराठी)</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold-500/10">
                    {products
                      .filter(
                        (p) =>
                          !prodSearch ||
                          String(p.en).toLowerCase().includes(prodSearch.toLowerCase()) ||
                          String(p.mr).includes(prodSearch) ||
                          String(p.product_code).includes(prodSearch)
                      )
                      .map((p) => (
                        <tr key={String(p.id)}>
                          <td className="p-3 font-mono text-gold-300">
                            {String(p.product_code)}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-cream-50">{String(p.en)}</div>
                            <div className="font-marathi text-gold-300/80">{String(p.mr)}</div>
                          </td>
                          <td className="p-3">{String(p.category_en)}</td>
                          <td className="p-3 font-bold text-gold-300">
                            {p.price !== null ? `₹${p.price_display}` : "ON MRP"}
                          </td>
                          <td className="p-3">
                            {p.available ? (
                              <span className="text-emerald-400 font-bold">Available</span>
                            ) : (
                              <span className="text-rose-400 font-bold">Disabled</span>
                            )}
                          </td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setDishModal({
                                  id: p.id,
                                  categoryId: p.category_id,
                                  en: p.en,
                                  mr: p.mr,
                                  price: p.price ?? 100,
                                  isMrp: p.price === null,
                                  available: Boolean(p.available),
                                  dietary: p.dietary || "VEG",
                                })
                              }
                              className="rounded-full border border-gold-500/40 px-3 py-1 text-gold-300 cursor-pointer"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ALL REMAINING 17 MODULES */}
          {!["overview", "orders", "menu", "all-products"].includes(activeModule) && (
            <OwnerSecondaryModules
              activeModule={activeModule}
              csrfToken={csrfToken}
              ownerProfile={ownerProfile}
              onFlash={flash}
              onRefreshOwner={checkOwnerAuth}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Dish Modal */}
      {dishModal && (
        <div
          onClick={() => setDishModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await postOwnerAction({
                action: "save_product",
                ...dishModal,
              });
              if (ok) {
                setDishModal(null);
                flash("Product saved to centralized database.");
                loadPrimaryModule(activeModule);
              }
            }}
            className="w-full max-w-md rounded-3xl border border-gold-500/40 bg-forest-950 p-6 space-y-4"
          >
            <h3 className="font-serif text-xl font-bold text-gold-300">
              {dishModal.id ? "Edit Menu Product" : "Add New Menu Product"}
            </h3>
            <select
              value={String(dishModal.categoryId)}
              onChange={(e) =>
                setDishModal({ ...dishModal, categoryId: e.target.value })
              }
              className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3 py-2 text-xs"
            >
              {categories.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>
                  {String(c.en)}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="English Dish Name"
              value={String(dishModal.en)}
              onChange={(e) => setDishModal({ ...dishModal, en: e.target.value })}
              className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="मराठी नाव"
              value={String(dishModal.mr)}
              onChange={(e) => setDishModal({ ...dishModal, mr: e.target.value })}
              className="w-full rounded-xl border border-gold-500/30 bg-forest-900 px-3 py-2 text-xs font-marathi"
            />
            <div className="flex items-center gap-3">
              <input
                type="number"
                disabled={Boolean(dishModal.isMrp)}
                value={Number(dishModal.price)}
                onChange={(e) =>
                  setDishModal({ ...dishModal, price: Number(e.target.value) })
                }
                className="flex-1 rounded-xl border border-gold-500/30 bg-forest-900 px-3 py-2 text-xs"
              />
              <label className="text-xs flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(dishModal.isMrp)}
                  onChange={(e) =>
                    setDishModal({ ...dishModal, isMrp: e.target.checked })
                  }
                />
                ON MRP
              </label>
              <label className="text-xs flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(dishModal.available)}
                  onChange={(e) =>
                    setDishModal({ ...dishModal, available: e.target.checked })
                  }
                />
                Available
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDishModal(null)}
                className="rounded-full border border-gold-500/30 px-4 py-2 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-gold-500 px-6 py-2 text-xs font-bold text-forest-950 cursor-pointer"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
