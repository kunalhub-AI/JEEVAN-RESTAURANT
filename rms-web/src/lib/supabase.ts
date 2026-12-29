import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://pcvcxnkbyjsaozoryjdr.supabase.co";
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_bGihI4zP7rFVe4xiJLgY2w_0LnEZOih";

const REMEMBER_ME_KEY = "jeevan_rms_remember_me";

export function setRememberMePreference(remember: boolean) {
  try {
    window.localStorage.setItem(REMEMBER_ME_KEY, remember ? "1" : "0");
  } catch {}
}

export function getRememberMePreference(): boolean {
  try {
    return window.localStorage.getItem(REMEMBER_ME_KEY) !== "0";
  } catch {
    return true;
  }
}

const adaptiveStorage = {
  getItem: (key: string) => {
    try {
      return (
        window.localStorage.getItem(key) ??
        window.sessionStorage.getItem(key)
      );
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    try {
      if (getRememberMePreference()) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
        window.localStorage.removeItem(key);
      }
    } catch {}
  },
  removeItem: (key: string) => {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {}
  },
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: adaptiveStorage,
  },
});

export async function uploadToSupabaseStorage(
  bucket: "restaurant-images" | "menu-images" | "expense-receipts",
  file: File,
  folder = "uploads"
): Promise<string> {
  const maxBytes = bucket === "expense-receipts" ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(`File exceeds maximum size limit (${Math.round(maxBytes / 1024 / 1024)} MB).`);
  }

  const ext = (file.name.split(".").pop() || "webp")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const safePath = `${folder}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(safePath, file, {
    upsert: true,
    contentType: file.type,
  });

  if (error) throw new Error(error.message);

  if (bucket === "expense-receipts") {
    const { data, error: signErr } = await supabase.storage
      .from(bucket)
      .createSignedUrl(safePath, 60 * 60 * 24 * 365);
    if (signErr || !data?.signedUrl) throw new Error(signErr?.message || "Could not sign receipt URL.");
    return data.signedUrl;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(safePath);
  return data.publicUrl;
}

export async function logAdminActivity(
  adminId: string | undefined,
  action: string,
  entityType: string,
  entityId = "",
  details: Record<string, unknown> = {}
) {
  if (!adminId) return;
  await supabase.from("activity_logs").insert({
    admin_id: adminId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
  });
}

export async function pushAdminNotification(
  type:
    | "New Order"
    | "Pending Order"
    | "Cancelled Order"
    | "Payment Update"
    | "Low Stock"
    | "New Reservation"
    | "System Alert",
  title: string,
  message: string,
  referenceId?: string
) {
  await supabase.from("notifications").insert({
    type,
    title,
    message,
    reference_id: referenceId || null,
  });
}
