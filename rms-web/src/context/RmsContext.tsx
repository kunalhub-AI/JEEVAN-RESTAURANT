import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export interface ToastMsg {
  id: string;
  type: "success" | "error" | "info";
  text: string;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  onConfirm: () => Promise<void> | void;
}

interface RmsContextValue {
  session: Session | null;
  adminProfile: Record<string, unknown> | null;
  authLoading: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  setupHasAdmin: boolean;
  setupLoaded: boolean;
  refreshSetupState: () => Promise<void>;
  theme: "dark" | "light";
  toggleTheme: () => void;
  settings: Record<string, unknown> | null;
  categories: Array<Record<string, unknown>>;
  menuItems: Array<Record<string, unknown>>;
  orders: Array<Record<string, unknown>>;
  orderItems: Array<Record<string, unknown>>;
  tables: Array<Record<string, unknown>>;
  reservations: Array<Record<string, unknown>>;
  customers: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  refunds: Array<Record<string, unknown>>;
  inventoryItems: Array<Record<string, unknown>>;
  inventoryTransactions: Array<Record<string, unknown>>;
  recipes: Array<Record<string, unknown>>;
  recipeIngredients: Array<Record<string, unknown>>;
  suppliers: Array<Record<string, unknown>>;
  supplierPurchases: Array<Record<string, unknown>>;
  expenses: Array<Record<string, unknown>>;
  employees: Array<Record<string, unknown>>;
  attendance: Array<Record<string, unknown>>;
  salaries: Array<Record<string, unknown>>;
  coupons: Array<Record<string, unknown>>;
  notifications: Array<Record<string, unknown>>;
  activityLogs: Array<Record<string, unknown>>;
  adminInvites: Array<Record<string, unknown>>;
  dataLoading: boolean;
  refreshAllData: () => Promise<void>;
  showToast: (type: ToastMsg["type"], text: string) => void;
  confirmAction: (state: ConfirmDialogState) => void;
}

const RmsContext = createContext<RmsContextValue | null>(null);

export function RmsProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [adminProfile, setAdminProfile] = useState<Record<string, unknown> | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(() =>
    typeof window !== "undefined" && window.location.hash.includes("type=recovery")
  );
  const [setupHasAdmin, setSetupHasAdmin] = useState(false);
  const [setupLoaded, setSetupLoaded] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [categories, setCategories] = useState<Array<Record<string, unknown>>>([]);
  const [menuItems, setMenuItems] = useState<Array<Record<string, unknown>>>([]);
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [orderItems, setOrderItems] = useState<Array<Record<string, unknown>>>([]);
  const [tables, setTables] = useState<Array<Record<string, unknown>>>([]);
  const [reservations, setReservations] = useState<Array<Record<string, unknown>>>([]);
  const [customers, setCustomers] = useState<Array<Record<string, unknown>>>([]);
  const [payments, setPayments] = useState<Array<Record<string, unknown>>>([]);
  const [refunds, setRefunds] = useState<Array<Record<string, unknown>>>([]);
  const [inventoryItems, setInventoryItems] = useState<Array<Record<string, unknown>>>([]);
  const [inventoryTransactions, setInventoryTransactions] = useState<Array<Record<string, unknown>>>([]);
  const [recipes, setRecipes] = useState<Array<Record<string, unknown>>>([]);
  const [recipeIngredients, setRecipeIngredients] = useState<Array<Record<string, unknown>>>([]);
  const [suppliers, setSuppliers] = useState<Array<Record<string, unknown>>>([]);
  const [supplierPurchases, setSupplierPurchases] = useState<Array<Record<string, unknown>>>([]);
  const [expenses, setExpenses] = useState<Array<Record<string, unknown>>>([]);
  const [employees, setEmployees] = useState<Array<Record<string, unknown>>>([]);
  const [attendance, setAttendance] = useState<Array<Record<string, unknown>>>([]);
  const [salaries, setSalaries] = useState<Array<Record<string, unknown>>>([]);
  const [coupons, setCoupons] = useState<Array<Record<string, unknown>>>([]);
  const [notifications, setNotifications] = useState<Array<Record<string, unknown>>>([]);
  const [activityLogs, setActivityLogs] = useState<Array<Record<string, unknown>>>([]);
  const [adminInvites, setAdminInvites] = useState<Array<Record<string, unknown>>>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const [confirmModal, setConfirmModal] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const showToast = useCallback((type: ToastMsg["type"], text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const confirmAction = useCallback((state: ConfirmDialogState) => {
    setConfirmModal(state);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        window.localStorage.setItem("jeevan_rms_theme", next);
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("jeevan_rms_theme");
      if (saved === "light" || saved === "dark") {
        setTheme(saved);
        document.documentElement.classList.toggle("dark", saved === "dark");
      }
    } catch {}
  }, []);

  const refreshSetupState = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("system_setup_state")
        .select("has_admin")
        .eq("id", 1)
        .maybeSingle();
      if (!error && data) {
        setSetupHasAdmin(Boolean(data.has_admin));
      }
    } finally {
      setSetupLoaded(true);
    }
  }, []);

  const loadAdminProfile = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("admin_profiles")
      .select("*")
      .eq("id", uid)
      .eq("is_active", true)
      .maybeSingle();
    setAdminProfile(data || null);
  }, []);

  const refreshAllData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [
        rSettings,
        rCats,
        rMenu,
        rOrders,
        rOrderItems,
        rTables,
        rResv,
        rCust,
        rPay,
        rRef,
        rInv,
        rInvTx,
        rRec,
        rRecIng,
        rSup,
        rSupPur,
        rExp,
        rEmp,
        rAtt,
        rSal,
        rCoup,
        rNotif,
        rLogs,
        rInvites,
      ] = await Promise.all([
        supabase.from("restaurant_settings").select("*").limit(1).maybeSingle(),
        supabase.from("menu_categories").select("*").order("sort_order", { ascending: true }),
        supabase.from("menu_items").select("*").order("created_at", { ascending: false }),
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("order_items").select("*"),
        supabase.from("tables").select("*").order("table_number", { ascending: true }),
        supabase.from("reservations").select("*").order("reservation_date", { ascending: false }),
        supabase.from("customers").select("*").order("created_at", { ascending: false }),
        supabase.from("payments").select("*").order("payment_date", { ascending: false }),
        supabase.from("refunds").select("*").order("refund_date", { ascending: false }),
        supabase.from("inventory_items").select("*").order("ingredient_name", { ascending: true }),
        supabase.from("inventory_transactions").select("*").order("created_at", { ascending: false }).limit(200),
        supabase.from("recipes").select("*"),
        supabase.from("recipe_ingredients").select("*"),
        supabase.from("suppliers").select("*").order("supplier_name", { ascending: true }),
        supabase.from("supplier_purchases").select("*").order("purchase_date", { ascending: false }),
        supabase.from("expenses").select("*").order("expense_date", { ascending: false }),
        supabase.from("employees").select("*").order("employee_name", { ascending: true }),
        supabase.from("employee_attendance").select("*").order("attendance_date", { ascending: false }).limit(250),
        supabase.from("salary_records").select("*").order("payment_date", { ascending: false }),
        supabase.from("coupons").select("*").order("created_at", { ascending: false }),
        supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(150),
        supabase.from("admin_invites").select("*").order("created_at", { ascending: false }),
      ]);

      setSettings(rSettings.data || null);
      setCategories(rCats.data || []);
      setMenuItems(rMenu.data || []);
      setOrders(rOrders.data || []);
      setOrderItems(rOrderItems.data || []);
      setTables(rTables.data || []);
      setReservations(rResv.data || []);
      setCustomers(rCust.data || []);
      setPayments(rPay.data || []);
      setRefunds(rRef.data || []);
      setInventoryItems(rInv.data || []);
      setInventoryTransactions(rInvTx.data || []);
      setRecipes(rRec.data || []);
      setRecipeIngredients(rRecIng.data || []);
      setSuppliers(rSup.data || []);
      setSupplierPurchases(rSupPur.data || []);
      setExpenses(rExp.data || []);
      setEmployees(rEmp.data || []);
      setAttendance(rAtt.data || []);
      setSalaries(rSal.data || []);
      setCoupons(rCoup.data || []);
      setNotifications(rNotif.data || []);
      setActivityLogs(rLogs.data || []);
      setAdminInvites(rInvites.data || []);
    } finally {
      setDataLoading(false);
    }
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    refreshSetupState();
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        await loadAdminProfile(data.session.user.id);
      }
      setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsPasswordRecovery(true);
      }
      setSession(nextSession);
      if (nextSession?.user) {
        await loadAdminProfile(nextSession.user.id);
      } else {
        setAdminProfile(null);
      }
      refreshSetupState();
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [loadAdminProfile, refreshSetupState]);

  // Real-time synchronization between Website and Android App
  useEffect(() => {
    if (!session || !adminProfile) return;
    refreshAllData();

    const channel = supabase
      .channel("rms-realtime-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public" },
        () => {
          refreshAllData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, adminProfile, refreshAllData]);

  return (
    <RmsContext.Provider
      value={{
        session,
        adminProfile,
        authLoading,
        isPasswordRecovery,
        clearPasswordRecovery,
        setupHasAdmin,
        setupLoaded,
        refreshSetupState,
        theme,
        toggleTheme,
        settings,
        categories,
        menuItems,
        orders,
        orderItems,
        tables,
        reservations,
        customers,
        payments,
        refunds,
        inventoryItems,
        inventoryTransactions,
        recipes,
        recipeIngredients,
        suppliers,
        supplierPurchases,
        expenses,
        employees,
        attendance,
        salaries,
        coupons,
        notifications,
        activityLogs,
        adminInvites,
        dataLoading,
        refreshAllData,
        showToast,
        confirmAction,
      }}
    >
      {children}

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl px-4 py-3 text-xs font-semibold shadow-2xl border ${
              t.type === "success"
                ? "bg-emerald-950/95 border-emerald-500/50 text-emerald-200"
                : t.type === "error"
                ? "bg-red-950/95 border-red-500/50 text-red-200"
                : "bg-[#191925]/95 border-[#7C3AED]/50 text-white"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Confirmation Dialog Modal */}
      {confirmModal && (
        <div
          onClick={() => !confirmBusy && setConfirmModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 no-print"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl rms-surface p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-lg font-bold">{confirmModal.title}</h3>
            <p className="text-sm rms-muted">{confirmModal.message}</p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmModal(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold rms-surface-alt cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmModal.onConfirm();
                    setConfirmModal(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className="rounded-xl bg-red-600 hover:bg-red-500 px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {confirmBusy ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </RmsContext.Provider>
  );
}

export function useRms() {
  const ctx = useContext(RmsContext);
  if (!ctx) throw new Error("useRms must be used within RmsProvider");
  return ctx;
}
