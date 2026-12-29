"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import rawMenuData from "@/data/menu.json";
import type {
  Language,
  ThemeMode,
  MenuItem,
  MenuCategory,
  RestaurantMenuData,
  RestaurantInfo,
  OrderRecord,
} from "@/data/menuTypes";

const baseMenuData = rawMenuData as RestaurantMenuData;

export interface CartEntry {
  item: MenuItem;
  categoryEn: string;
  categoryMr: string;
  quantity: number;
}

export interface SelectedDishState {
  item: MenuItem;
  category: MenuCategory;
}

export interface CustomerProfile {
  id: string;
  email: string;
  name: string;
  phone: string;
  address: string;
}

export interface ActiveOffer {
  code: string;
  title_en: string;
  title_mr: string;
  discount_type: "PERCENT" | "FLAT";
  discount_value: number;
  min_order_amount: number;
}

export interface ValidatedTableQr {
  tableNumber: string;
  label: string;
  qrToken: string;
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  categories: MenuCategory[];
  restaurant: RestaurantInfo;
  websiteSettings: Record<string, string>;
  activeOffers: ActiveOffer[];
  validatedTable: ValidatedTableQr | null;
  customer: CustomerProfile | null;
  customerCsrf: string;
  refreshCustomer: () => Promise<void>;
  logoutCustomer: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  cart: Record<string, CartEntry>;
  cartList: CartEntry[];
  totalItems: number;
  subtotal: number;
  hasMrpItems: boolean;
  addItem: (item: MenuItem, categoryEn: string, categoryMr: string) => void;
  decrementItem: (itemId: string) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  getQuantity: (itemId: string) => number;
  favourites: string[];
  toggleFavourite: (itemId: string) => void;
  isFavourite: (itemId: string) => boolean;
  recentlyViewed: string[];
  recordRecentlyViewed: (itemId: string) => void;
  selectedDish: SelectedDishState | null;
  openDishDetail: (item: MenuItem, category: MenuCategory) => void;
  closeDishDetail: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isQrOpen: boolean;
  setIsQrOpen: (open: boolean) => void;
  orders: OrderRecord[];
  recordOrder: (order: Omit<OrderRecord, "id" | "createdAt" | "status">) => void;
  updateOrderStatus: (orderId: string, status: OrderRecord["status"]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const CART_KEY = "jeevan_restaurant_cart_v1";
const LANG_KEY = "jeevan_restaurant_lang_v1";
const THEME_KEY = "jeevan_restaurant_theme_v1";
const FAV_KEY = "jeevan_restaurant_favourites_v1";
const RECENT_KEY = "jeevan_restaurant_recent_v1";
const QR_TOKEN_KEY = "jeevan_restaurant_qr_table_v1";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [categories, setCategories] = useState<MenuCategory[]>(
    baseMenuData.categories
  );
  const [restaurant, setRestaurant] = useState<RestaurantInfo>(
    baseMenuData.restaurant
  );
  const [websiteSettings, setWebsiteSettings] = useState<Record<string, string>>({});
  const [activeOffers, setActiveOffers] = useState<ActiveOffer[]>([]);
  const [validatedTable, setValidatedTable] = useState<ValidatedTableQr | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [customerCsrf, setCustomerCsrf] = useState<string>("");

  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selectedDish, setSelectedDish] = useState<SelectedDishState | null>(
    null
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const refreshCustomer = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/customer/auth", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.authenticated && data?.customer) {
        setCustomer(data.customer);
        setCustomerCsrf(data.csrfToken || "");
      } else {
        setCustomer(null);
        setCustomerCsrf("");
      }
    } catch {}
  }, []);

  const logoutCustomer = useCallback(async () => {
    try {
      await fetch("/api/v1/customer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {}
    setCustomer(null);
    setCustomerCsrf("");
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlQr = params.get("qr") || window.sessionStorage.getItem(QR_TOKEN_KEY) || "";
      const endpoint = urlQr
        ? `/api/v1/public/bootstrap?qr=${encodeURIComponent(urlQr)}`
        : "/api/v1/public/bootstrap";
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
      if (data?.settings && typeof data.settings === "object") {
        const s = data.settings as Record<string, string>;
        setWebsiteSettings(s);
        setRestaurant((prev) => ({
          ...prev,
          nameEn: s.restaurant_name_en || prev.nameEn,
          nameMr: s.restaurant_name_mr || prev.nameMr,
          phoneDisplay: s.phone_display || prev.phoneDisplay,
          phoneTel: s.phone_tel || prev.phoneTel,
          whatsappInternational: s.whatsapp_intl || prev.whatsappInternational,
          address: s.address || "",
          openingHours: s.opening_hours || "",
          googleMapsUrl: s.google_maps_url || "",
          instagramUrl: s.instagram_url || "",
          facebookUrl: s.facebook_url || "",
        }));
      }
      if (Array.isArray(data?.offers)) {
        setActiveOffers(data.offers);
      }
      if (data?.validatedTable) {
        setValidatedTable(data.validatedTable);
        window.sessionStorage.setItem(QR_TOKEN_KEY, data.validatedTable.qrToken);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(LANG_KEY);
      if (savedLang === "en" || savedLang === "mr") setLangState(savedLang);

      const savedTheme = window.localStorage.getItem(THEME_KEY);
      if (savedTheme === "dark" || savedTheme === "light") {
        setThemeState(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      }

      const savedCart = window.localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (parsed && typeof parsed === "object") setCart(parsed);
      }

      const savedFavs = window.localStorage.getItem(FAV_KEY);
      if (savedFavs) {
        const parsed = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) setFavourites(parsed);
      }

      const savedRecent = window.localStorage.getItem(RECENT_KEY);
      if (savedRecent) {
        const parsed = JSON.parse(savedRecent);
        if (Array.isArray(parsed)) setRecentlyViewed(parsed);
      }
    } catch {}
    setHydrated(true);
    refreshBootstrap();
    refreshCustomer();
  }, [refreshBootstrap, refreshCustomer]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(FAV_KEY, JSON.stringify(favourites));
    } catch {}
  }, [favourites, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
    } catch {}
  }, [recentlyViewed, hydrated]);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_KEY, nextLang);
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const addItem = useCallback(
    (item: MenuItem, categoryEn: string, categoryMr: string) => {
      setCart((prev) => {
        const existing = prev[item.id];
        return {
          ...prev,
          [item.id]: {
            item,
            categoryEn,
            categoryMr,
            quantity: existing ? existing.quantity + 1 : 1,
          },
        };
      });
    },
    []
  );

  const decrementItem = useCallback((itemId: string) => {
    setCart((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return {
        ...prev,
        [itemId]: { ...existing, quantity: existing.quantity - 1 },
      };
    });
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setCart((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  }, []);

  const clearCart = useCallback(() => setCart({}), []);

  const getQuantity = useCallback(
    (itemId: string) => cart[itemId]?.quantity ?? 0,
    [cart]
  );

  const toggleFavourite = useCallback((itemId: string) => {
    setFavourites((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [itemId, ...prev]
    );
  }, []);

  const isFavourite = useCallback(
    (itemId: string) => favourites.includes(itemId),
    [favourites]
  );

  const recordRecentlyViewed = useCallback((itemId: string) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((id) => id !== itemId);
      return [itemId, ...filtered].slice(0, 8);
    });
  }, []);

  const openDishDetail = useCallback(
    (item: MenuItem, category: MenuCategory) => {
      setSelectedDish({ item, category });
      recordRecentlyViewed(item.id);
    },
    [recordRecentlyViewed]
  );

  const closeDishDetail = useCallback(() => setSelectedDish(null), []);

  const recordOrder = useCallback(
    (order: Omit<OrderRecord, "id" | "createdAt" | "status">) => {
      const newOrder: OrderRecord = {
        ...order,
        id: `ORD-${Date.now().toString().slice(-6)}`,
        createdAt: new Date().toISOString(),
        status: "whatsapp_opened",
      };
      setOrders((prev) => [newOrder, ...prev].slice(0, 100));
    },
    []
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderRecord["status"]) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    },
    []
  );

  const cartList = useMemo(() => Object.values(cart), [cart]);
  const totalItems = useMemo(
    () => cartList.reduce((acc, entry) => acc + entry.quantity, 0),
    [cartList]
  );
  const subtotal = useMemo(
    () =>
      cartList.reduce(
        (acc, entry) =>
          acc + (entry.item.price !== null ? entry.item.price * entry.quantity : 0),
        0
      ),
    [cartList]
  );
  const hasMrpItems = useMemo(
    () => cartList.some((entry) => entry.item.price === null),
    [cartList]
  );

  const value = useMemo(
    () => ({
      lang,
      setLang,
      theme,
      toggleTheme,
      categories,
      restaurant,
      websiteSettings,
      activeOffers,
      validatedTable,
      customer,
      customerCsrf,
      refreshCustomer,
      logoutCustomer,
      refreshBootstrap,
      cart,
      cartList,
      totalItems,
      subtotal,
      hasMrpItems,
      addItem,
      decrementItem,
      removeItem,
      clearCart,
      getQuantity,
      favourites,
      toggleFavourite,
      isFavourite,
      recentlyViewed,
      recordRecentlyViewed,
      selectedDish,
      openDishDetail,
      closeDishDetail,
      isCartOpen,
      setIsCartOpen,
      isQrOpen,
      setIsQrOpen,
      orders,
      recordOrder,
      updateOrderStatus,
    }),
    [
      lang,
      setLang,
      theme,
      toggleTheme,
      categories,
      restaurant,
      websiteSettings,
      activeOffers,
      validatedTable,
      customer,
      customerCsrf,
      refreshCustomer,
      logoutCustomer,
      refreshBootstrap,
      cart,
      cartList,
      totalItems,
      subtotal,
      hasMrpItems,
      addItem,
      decrementItem,
      removeItem,
      clearCart,
      getQuantity,
      favourites,
      toggleFavourite,
      isFavourite,
      recentlyViewed,
      recordRecentlyViewed,
      selectedDish,
      openDishDetail,
      closeDishDetail,
      isCartOpen,
      isQrOpen,
      orders,
      recordOrder,
      updateOrderStatus,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
