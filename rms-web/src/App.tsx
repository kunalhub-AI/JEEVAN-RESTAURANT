import React, { useMemo, useRef, useState, useEffect } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Layers,
  Grid2X2,
  CalendarCheck,
  Users,
  CreditCard,
  Boxes,
  Truck,
  Receipt,
  BadgeCheck,
  TicketPercent,
  BarChart3,
  Bell,
  Settings,
  UserCircle,
  LogOut,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  RefreshCw,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { RmsProvider, useRms } from "./context/RmsContext";
import { supabase, logAdminActivity } from "./lib/supabase";
import { AdminAuthPages } from "./components/AdminAuthPages";
import { DashboardModule } from "./components/DashboardModule";
import { OrdersModule } from "./components/OrdersModule";
import { MenuAndCategoriesModule } from "./components/MenuAndCategoriesModule";
import { TablesReservationsCustomersModule } from "./components/TablesReservationsCustomersModule";
import { PaymentsInventorySuppliersModule } from "./components/PaymentsInventorySuppliersModule";
import { ExpensesStaffCouponsModule } from "./components/ExpensesStaffCouponsModule";
import { ReportsNotificationsSettingsModule } from "./components/ReportsNotificationsSettingsModule";

type TabId =
  | "dashboard"
  | "orders"
  | "menu"
  | "categories"
  | "tables"
  | "reservations"
  | "customers"
  | "payments"
  | "inventory"
  | "suppliers"
  | "expenses"
  | "staff"
  | "coupons"
  | "reports"
  | "notifications"
  | "settings"
  | "profile";

interface NavItem {
  id: TabId | "logout";
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", subtitle: "Real-time restaurant KPIs & analytics", icon: LayoutDashboard },
  { id: "orders", label: "Orders", subtitle: "POS billing, status workflow & PDF invoices", icon: ShoppingBag },
  { id: "menu", label: "Menu Management", subtitle: "Food items, images, pricing & availability", icon: UtensilsCrossed },
  { id: "categories", label: "Categories", subtitle: "Organize menu sections & display order", icon: Layers },
  { id: "tables", label: "Table Management", subtitle: "Visual floor layout, capacity & occupancy", icon: Grid2X2 },
  { id: "reservations", label: "Reservations", subtitle: "Table bookings, guest schedules & seating", icon: CalendarCheck },
  { id: "customers", label: "Customers", subtitle: "Admin-only customer CRM & spending history", icon: Users },
  { id: "payments", label: "Payments", subtitle: "Transactions, payment verification & refunds", icon: CreditCard },
  { id: "inventory", label: "Inventory", subtitle: "Ingredients, stock ledger & dish recipes", icon: Boxes },
  { id: "suppliers", label: "Suppliers", subtitle: "Vendor directory, purchases & dues", icon: Truck },
  { id: "expenses", label: "Expenses", subtitle: "Operating expenses & receipt storage", icon: Receipt },
  { id: "staff", label: "Staff Records", subtitle: "Admin-only employee directory, attendance & payroll", icon: BadgeCheck },
  { id: "coupons", label: "Offers & Coupons", subtitle: "Promotional codes, limits & validity", icon: TicketPercent },
  { id: "reports", label: "Reports & Analytics", subtitle: "P&L, sales, tax, PDF & Excel exports", icon: BarChart3 },
  { id: "notifications", label: "Notifications", subtitle: "Order, payment, stock & reservation alerts", icon: Bell },
  { id: "settings", label: "Restaurant Settings", subtitle: "Profile, business hours, GST & configuration", icon: Settings },
  { id: "profile", label: "Admin Profile", subtitle: "Account details, security & admin invitations", icon: UserCircle },
  { id: "logout", label: "Logout", subtitle: "End active admin session securely", icon: LogOut },
];

function RmsShell() {
  const {
    session,
    adminProfile,
    authLoading,
    isPasswordRecovery,
    theme,
    toggleTheme,
    settings,
    orders,
    menuItems,
    customers,
    inventoryItems,
    notifications,
    dataLoading,
    refreshAllData,
    showToast,
  } = useRms();

  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const pendingOrdersCount = useMemo(
    () =>
      orders.filter((o) =>
        ["New", "Pending", "Confirmed", "Preparing"].includes(String(o.status))
      ).length,
    [orders]
  );

  const lowStockCount = useMemo(
    () =>
      inventoryItems.filter(
        (i) => Number(i.available_quantity) <= Number(i.min_stock_level)
      ).length,
    [inventoryItems]
  );

  const quickSearchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ key: string; title: string; meta: string; tab: TabId }> = [];

    SIDEBAR_ITEMS.forEach((item) => {
      if (
        item.id !== "logout" &&
        (item.label.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q))
      ) {
        results.push({
          key: `mod-${item.id}`,
          title: item.label,
          meta: "Module",
          tab: item.id,
        });
      }
    });

    orders.slice(0, 40).forEach((o) => {
      if (
        String(o.order_number || "").toLowerCase().includes(q) ||
        String(o.customer_name || "").toLowerCase().includes(q) ||
        String(o.customer_mobile || "").toLowerCase().includes(q)
      ) {
        results.push({
          key: `ord-${o.id}`,
          title: `${o.order_number} — ${o.customer_name}`,
          meta: `Order • ₹${Number(o.total_amount || 0).toFixed(2)} (${o.status})`,
          tab: "orders",
        });
      }
    });

    menuItems.slice(0, 60).forEach((m) => {
      if (String(m.name || "").toLowerCase().includes(q)) {
        results.push({
          key: `menu-${m.id}`,
          title: String(m.name),
          meta: `Menu Item • ₹${Number(m.price || 0).toFixed(2)}`,
          tab: "menu",
        });
      }
    });

    customers.slice(0, 40).forEach((c) => {
      if (
        String(c.full_name || "").toLowerCase().includes(q) ||
        String(c.mobile_number || "").toLowerCase().includes(q)
      ) {
        results.push({
          key: `cust-${c.id}`,
          title: String(c.full_name),
          meta: `Customer • ${c.mobile_number}`,
          tab: "customers",
        });
      }
    });

    inventoryItems.slice(0, 40).forEach((inv) => {
      if (String(inv.ingredient_name || "").toLowerCase().includes(q)) {
        results.push({
          key: `inv-${inv.id}`,
          title: String(inv.ingredient_name),
          meta: `Inventory • ${inv.available_quantity} ${inv.measurement_unit}`,
          tab: "inventory",
        });
      }
    });

    return results.slice(0, 8);
  }, [globalQuery, orders, menuItems, customers, inventoryItems]);

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    setSidebarOpen(false);
    if (session?.user?.id) {
      await logAdminActivity(
        session.user.id,
        "Admin Logout",
        "admin_profiles",
        session.user.id
      );
    }
    await supabase.auth.signOut();
    showToast("info", "Signed out securely.");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0B0B12] text-white gap-4">
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899] flex items-center justify-center animate-pulse shadow-xl">
          <UtensilsCrossed className="h-6 w-6 text-white" />
        </div>
        <div className="text-sm font-bold tracking-wide">
          Verifying Admin Session...
        </div>
        <div className="text-xs text-gray-400">
          Enforcing Supabase Row-Level Security
        </div>
      </div>
    );
  }

  if (!session || !adminProfile || isPasswordRecovery) {
    return <AdminAuthPages />;
  }

  const currentNav =
    SIDEBAR_ITEMS.find((i) => i.id === activeTab) || SIDEBAR_ITEMS[0];
  const restaurantTitle = String(
    settings?.restaurant_name || adminProfile.restaurant_name || "Jeevan Restaurant"
  );
  const adminName = String(adminProfile.full_name || "Restaurant Admin");
  const adminEmail = String(adminProfile.email || session.user.email || "");
  const avatarUrl = String(adminProfile.avatar_url || "");
  const initials = adminName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const navigateTo = (tab: string) => {
    if (tab === "logout") {
      handleLogout();
      return;
    }
    const match = SIDEBAR_ITEMS.find((i) => i.id === tab);
    if (match && match.id !== "logout") {
      setActiveTab(match.id);
      setSidebarOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-main)]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden no-print"
        />
      )}

      {/* 18-Item Professional Responsive Admin Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-68 rms-surface border-r border-[var(--border-subtle)] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {settings?.logo_url ? (
              <img
                src={String(settings.logo_url)}
                alt={restaurantTitle}
                className="h-10 w-10 rounded-xl object-cover border border-[#7C3AED]/40 shrink-0"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899] flex items-center justify-center shadow-md shrink-0">
                <UtensilsCrossed className="h-5 w-5 text-white" />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-extrabold text-sm truncate">
                {restaurantTitle}
              </div>
              <div className="flex items-center gap-1 text-[10px] font-semibold text-[#c4b5fd]">
                <ShieldCheck className="h-3 w-3 text-[#EC4899]" />
                Admin RMS Console
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 rms-surface-alt cursor-pointer"
            aria-label="Close Sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links (All 18 Items) */}
        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            const isLogout = item.id === "logout";

            let badge: number | null = null;
            let badgeClass = "bg-[#7C3AED] text-white";
            if (item.id === "orders" && pendingOrdersCount > 0) {
              badge = pendingOrdersCount;
              badgeClass = "bg-[#EC4899] text-white";
            } else if (item.id === "inventory" && lowStockCount > 0) {
              badge = lowStockCount;
              badgeClass = "bg-amber-500 text-black";
            } else if (item.id === "notifications" && unreadNotifications > 0) {
              badge = unreadNotifications;
              badgeClass = "bg-[#7C3AED] text-white";
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                  isLogout
                    ? "text-red-400 hover:bg-red-500/15 mt-2 border-t border-[var(--border-subtle)] pt-3"
                    : isActive
                    ? "bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white shadow-md"
                    : "hover:bg-[var(--bg-card-alt)] text-[var(--text-main)] opacity-85 hover:opacity-100"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      isActive ? "bg-white text-[#7C3AED]" : badgeClass
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Realtime Sync Status Footer */}
        <div className="p-3 border-t border-[var(--border-subtle)] text-[11px] rms-muted flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Supabase Realtime Active
          </span>
          <span className="font-mono text-[10px]">INR ₹</span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 rms-surface border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl p-2 rms-surface-alt cursor-pointer"
              aria-label="Open Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold truncate">
                {currentNav.label}
              </h1>
              <p className="text-[11px] rms-muted hidden sm:block truncate">
                {currentNav.subtitle}
              </p>
            </div>
          </div>

          {/* Global Quick Search Bar */}
          <div className="relative hidden md:block w-72 lg:w-96">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={globalQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Search orders, menu, customers, stock..."
              className="rms-input !pl-9 !py-2 !text-xs"
            />
            {searchFocused && globalQuery.trim() && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-2xl rms-surface shadow-2xl border border-[var(--border-subtle)] overflow-hidden z-50">
                {quickSearchResults.length === 0 ? (
                  <div className="p-3 text-xs rms-muted text-center">
                    No matching records found.
                  </div>
                ) : (
                  quickSearchResults.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onMouseDown={() => {
                        setActiveTab(r.tab);
                        setGlobalQuery("");
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[var(--bg-card-alt)] border-b border-[var(--border-subtle)] last:border-b-0 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-xs font-bold truncate">
                        {r.title}
                      </span>
                      <span className="text-[10px] text-[#EC4899] font-semibold shrink-0">
                        {r.meta}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right Action Controls: Refresh, Theme Toggle, Notification Bell, Profile Menu */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refreshAllData()}
              title="Sync Database Now"
              className="rounded-xl p-2 rms-surface-alt hover:border-[#7C3AED]/60 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${dataLoading ? "animate-spin text-[#EC4899]" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="rounded-xl p-2 rms-surface-alt hover:border-[#7C3AED]/60 cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-300" />
              ) : (
                <Moon className="h-4 w-4 text-[#7C3AED]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("notifications")}
              title="Notifications"
              className="relative rounded-xl p-2 rms-surface-alt hover:border-[#7C3AED]/60 cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full bg-[#EC4899] px-1 text-[10px] font-extrabold text-white flex items-center justify-center">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </button>

            {/* Admin Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((p) => !p)}
                className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 rms-surface-alt hover:border-[#7C3AED]/60 cursor-pointer"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={adminName}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-white text-xs font-extrabold flex items-center justify-center">
                    {initials || "A"}
                  </div>
                )}
                <div className="hidden sm:block text-left max-w-[120px]">
                  <div className="text-xs font-bold truncate">{adminName}</div>
                  <div className="text-[10px] rms-muted truncate">
                    {adminProfile.is_primary_owner ? "Primary Owner" : "Admin"}
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 rms-muted" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl rms-surface shadow-2xl border border-[var(--border-subtle)] p-2 z-50">
                  <div className="px-3 py-2 border-b border-[var(--border-subtle)] mb-1">
                    <div className="text-xs font-bold truncate">{adminName}</div>
                    <div className="text-[11px] rms-muted truncate">{adminEmail}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActiveTab("profile");
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-card-alt)] cursor-pointer"
                  >
                    <UserCircle className="h-4 w-4 text-[#c4b5fd]" />
                    Admin Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActiveTab("settings");
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-card-alt)] cursor-pointer"
                  >
                    <Settings className="h-4 w-4 text-[#c4b5fd]" />
                    Restaurant Settings
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/15 mt-1 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Secure Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          {activeTab === "dashboard" && <DashboardModule onNavigate={navigateTo} />}
          {activeTab === "orders" && <OrdersModule />}
          {activeTab === "menu" && <MenuAndCategoriesModule mode="menu" />}
          {activeTab === "categories" && <MenuAndCategoriesModule mode="categories" />}
          {activeTab === "tables" && <TablesReservationsCustomersModule mode="tables" />}
          {activeTab === "reservations" && (
            <TablesReservationsCustomersModule mode="reservations" />
          )}
          {activeTab === "customers" && (
            <TablesReservationsCustomersModule mode="customers" />
          )}
          {activeTab === "payments" && (
            <PaymentsInventorySuppliersModule mode="payments" />
          )}
          {activeTab === "inventory" && (
            <PaymentsInventorySuppliersModule mode="inventory" />
          )}
          {activeTab === "suppliers" && (
            <PaymentsInventorySuppliersModule mode="suppliers" />
          )}
          {activeTab === "expenses" && <ExpensesStaffCouponsModule mode="expenses" />}
          {activeTab === "staff" && <ExpensesStaffCouponsModule mode="staff" />}
          {activeTab === "coupons" && <ExpensesStaffCouponsModule mode="coupons" />}
          {activeTab === "reports" && (
            <ReportsNotificationsSettingsModule mode="reports" />
          )}
          {activeTab === "notifications" && (
            <ReportsNotificationsSettingsModule mode="notifications" />
          )}
          {activeTab === "settings" && (
            <ReportsNotificationsSettingsModule mode="settings" />
          )}
          {activeTab === "profile" && (
            <ReportsNotificationsSettingsModule mode="profile" />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <RmsProvider>
      <RmsShell />
    </RmsProvider>
  );
}
