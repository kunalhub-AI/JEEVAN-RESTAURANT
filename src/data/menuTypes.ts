export type Language = "en" | "mr";
export type ThemeMode = "light" | "dark";
export type DietaryType = "veg" | "non-veg";

export interface MenuItem {
  id: string;
  en: string;
  mr: string;
  /** Exact numeric price in INR, or null when printed as "ON MRP" */
  price: number | null;
  /** Exact printed price string (e.g. "160", "ON MRP") */
  priceDisplay: string;
  /** Optional portion badge extracted from original dish name (e.g. "FULL", "HALF") */
  portion?: "FULL" | "HALF";
  /** Flag if the original printed menu had a minor print smudge or unclear glyph */
  verificationNote?: string;
  /** Verified dietary classification; all original Jeevan Restaurant dishes are Pure Veg */
  dietary?: DietaryType;
  /** Admin-controlled availability toggle (defaults to true) */
  available?: boolean;
  /** Optional admin-uploaded custom photo URL or data URI */
  customImage?: string;
  /** Optional admin-supplied description */
  customDescriptionEn?: string;
  customDescriptionMr?: string;
}

export interface MenuCategory {
  id: string;
  en: string;
  mr: string;
  descriptionEn: string;
  descriptionMr: string;
  featured?: boolean;
  items: MenuItem[];
}

export interface RestaurantInfo {
  nameEn: string;
  nameMr: string;
  phoneDisplay: string;
  phoneTel: string;
  whatsappInternational: string;
  address?: string;
  openingHours?: string;
  googleMapsUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
}

export interface RestaurantMenuData {
  restaurant: RestaurantInfo;
  categories: MenuCategory[];
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  tableNumber: string;
  notes: string;
  items: Array<{
    id: string;
    en: string;
    mr: string;
    quantity: number;
    price: number | null;
    priceDisplay: string;
  }>;
  subtotal: number;
  hasMrpItems: boolean;
  status: "whatsapp_opened" | "preparing" | "served" | "cancelled";
}
