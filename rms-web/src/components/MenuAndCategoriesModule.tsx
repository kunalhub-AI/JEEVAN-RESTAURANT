import React, { useState } from "react";
import { Plus, Search, Upload, Edit2, Trash2 } from "lucide-react";
import { useRms } from "../context/RmsContext";
import {
  supabase,
  uploadToSupabaseStorage,
  logAdminActivity,
} from "../lib/supabase";

export function MenuAndCategoriesModule({ mode }: { mode: "menu" | "categories" }) {
  const {
    session,
    categories,
    menuItems,
    refreshAllData,
    showToast,
    confirmAction,
  } = useRms();

  // Menu state
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [dietFilter, setDietFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("newest");
  const [itemModal, setItemModal] = useState<Record<string, unknown> | null>(null);
  const [uploading, setUploading] = useState(false);

  // Category state
  const [catForm, setCatForm] = useState({ id: "", name: "", description: "", sort_order: 1 });

  if (mode === "categories") {
    const saveCategory = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!catForm.name.trim()) return;
      if (catForm.id) {
        const { error } = await supabase
          .from("menu_categories")
          .update({
            name: catForm.name.trim(),
            description: catForm.description.trim(),
            sort_order: Number(catForm.sort_order),
          })
          .eq("id", catForm.id);
        if (error) return showToast("error", error.message);
        showToast("success", "Category updated.");
      } else {
        const { error } = await supabase.from("menu_categories").insert({
          name: catForm.name.trim(),
          description: catForm.description.trim(),
          sort_order: Number(catForm.sort_order),
        });
        if (error) return showToast("error", error.message);
        showToast("success", "Category added.");
      }
      setCatForm({ id: "", name: "", description: "", sort_order: categories.length + 1 });
      refreshAllData();
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={saveCategory}
          className="lg:col-span-4 rms-surface rounded-2xl p-5 space-y-3 h-fit"
        >
          <h3 className="text-base font-bold">
            {catForm.id ? "Edit Food Category" : "Add Food Category"}
          </h3>
          <input
            type="text"
            required
            placeholder="Category Name *"
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            className="rms-input"
          />
          <input
            type="text"
            placeholder="Description"
            value={catForm.description}
            onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            className="rms-input"
          />
          <input
            type="number"
            placeholder="Sort Order"
            value={catForm.sort_order}
            onChange={(e) =>
              setCatForm({ ...catForm, sort_order: Number(e.target.value) })
            }
            className="rms-input"
          />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 rms-btn-primary py-2.5 text-xs">
              {catForm.id ? "Update Category" : "Add Category"}
            </button>
            {catForm.id && (
              <button
                type="button"
                onClick={() =>
                  setCatForm({ id: "", name: "", description: "", sort_order: 1 })
                }
                className="rounded-xl px-4 py-2.5 text-xs rms-surface-alt cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {categories.map((c) => {
            const count = menuItems.filter((m) => m.category_id === c.id).length;
            return (
              <div
                key={String(c.id)}
                className="rms-surface rounded-2xl p-4 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm">{String(c.name)}</div>
                  <div className="text-xs rms-muted">
                    {count} items • {String(c.description || "Food category")}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCatForm({
                        id: String(c.id),
                        name: String(c.name),
                        description: String(c.description || ""),
                        sort_order: Number(c.sort_order || 1),
                      })
                    }
                    className="p-2 rounded-lg rms-surface-alt cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      confirmAction({
                        title: `Delete Category "${String(c.name)}"?`,
                        message: "Categories containing menu items cannot be deleted until items are reassigned.",
                        onConfirm: async () => {
                          const { error } = await supabase
                            .from("menu_categories")
                            .delete()
                            .eq("id", c.id);
                          if (error) showToast("error", error.message);
                          else {
                            showToast("success", "Category deleted.");
                            refreshAllData();
                          }
                        },
                      })
                    }
                    className="p-2 rounded-lg rms-surface-alt text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Menu Management Mode
  const catMap = new Map(categories.map((c) => [String(c.id), String(c.name)]));

  const filteredItems = menuItems
    .filter((m) => {
      const matchCat = catFilter === "ALL" || String(m.category_id) === catFilter;
      const matchDiet = dietFilter === "ALL" || String(m.dietary_type) === dietFilter;
      const q = search.toLowerCase();
      const matchQ =
        !q ||
        String(m.name).toLowerCase().includes(q) ||
        String(m.description || "").toLowerCase().includes(q);
      return matchCat && matchDiet && matchQ;
    })
    .sort((a, b) => {
      if (sortBy === "price-asc") return Number(a.price) - Number(b.price);
      if (sortBy === "price-desc") return Number(b.price) - Number(a.price);
      if (sortBy === "name") return String(a.name).localeCompare(String(b.name));
      return 0;
    });

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemModal) return;

    const payload = {
      category_id: String(itemModal.category_id || categories[0]?.id),
      name: String(itemModal.name || "").trim(),
      description: String(itemModal.description || "").trim(),
      price: Number(itemModal.price || 0),
      discount_price:
        itemModal.discount_price !== "" && itemModal.discount_price !== null
          ? Number(itemModal.discount_price)
          : null,
      cost_price: Number(itemModal.cost_price || 0),
      image_url: itemModal.image_url ? String(itemModal.image_url) : null,
      dietary_type: itemModal.dietary_type === "Non-Veg" ? "Non-Veg" : "Veg",
      prep_time_mins: Number(itemModal.prep_time_mins || 15),
      is_available: Boolean(itemModal.is_available),
      is_out_of_stock: Boolean(itemModal.is_out_of_stock),
    };

    if (itemModal.id) {
      const { error } = await supabase
        .from("menu_items")
        .update(payload)
        .eq("id", itemModal.id);
      if (error) return showToast("error", error.message);
      await logAdminActivity(session?.user.id, "MENU_ITEM_UPDATED", "menu_items", payload.name);
      showToast("success", "Food item updated.");
    } else {
      const { error } = await supabase.from("menu_items").insert(payload);
      if (error) return showToast("error", error.message);
      await logAdminActivity(session?.user.id, "MENU_ITEM_CREATED", "menu_items", payload.name);
      showToast("success", "Food item added to menu.");
    }

    setItemModal(null);
    refreshAllData();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 rms-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search food items..."
              className="rms-input !pl-10"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rms-input !w-auto"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={String(c.id)} value={String(c.id)}>
                {String(c.name)}
              </option>
            ))}
          </select>
          <select
            value={dietFilter}
            onChange={(e) => setDietFilter(e.target.value)}
            className="rms-input !w-auto"
          >
            <option value="ALL">Veg &amp; Non-Veg</option>
            <option value="Veg">Veg Only</option>
            <option value="Non-Veg">Non-Veg Only</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rms-input !w-auto"
          >
            <option value="newest">Newest First</option>
            <option value="price-asc">Price: Low → High</option>
            <option value="price-desc">Price: High → Low</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() =>
            setItemModal({
              id: "",
              category_id: categories[0]?.id || "",
              name: "",
              description: "",
              price: "",
              discount_price: "",
              cost_price: 0,
              image_url: "",
              dietary_type: "Veg",
              prep_time_mins: 15,
              is_available: true,
              is_out_of_stock: false,
            })
          }
          className="rms-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs shadow-lg"
        >
          <Plus className="h-4 w-4" /> Add New Food Item
        </button>
      </div>

      {filteredItems.length === 0 ? (
        <div className="rms-surface rounded-2xl p-12 text-center text-sm rms-muted">
          No food items found. Click &ldquo;Add New Food Item&rdquo; to build your menu.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map((m) => (
            <div
              key={String(m.id)}
              className="rms-surface rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div className="relative h-40 bg-[#222232] flex items-center justify-center overflow-hidden">
                {m.image_url || m.display_image_path ? (
                  <img
                    src={
                      m.image_url
                        ? String(m.image_url)
                        : `${import.meta.env.VITE_SITE_URL ? `${String(import.meta.env.VITE_SITE_URL).replace(/\/+$/, "")}/` : import.meta.env.BASE_URL}${String(m.display_image_path).replace(/^\/+/, "")}`
                    }
                    alt={String(m.name)}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-xs rms-muted">No Image Uploaded</span>
                )}
                <span
                  className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
                    m.dietary_type === "Veg" ? "bg-emerald-600" : "bg-red-600"
                  }`}
                >
                  {String(m.dietary_type)}
                </span>
                {Boolean(m.is_out_of_stock) && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Out of Stock
                  </span>
                )}
              </div>

              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-[11px] font-semibold text-[#c4b5fd]">
                    {catMap.get(String(m.category_id)) || "Category"} •{" "}
                    {String(m.prep_time_mins)} mins
                  </div>
                  <h4 className="font-bold text-sm mt-0.5">{String(m.name)}</h4>
                  {Boolean(m.description) && (
                    <p className="text-xs rms-muted line-clamp-2 mt-1">
                      {String(m.description)}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                  <div>
                    {m.discount_price !== null && m.discount_price !== undefined ? (
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-extrabold text-sm text-[#EC4899]">
                          ₹{Number(m.discount_price).toFixed(2)}
                        </span>
                        <span className="text-[11px] line-through rms-muted">
                          ₹{Number(m.price).toFixed(2)}
                        </span>
                      </div>
                    ) : (
                      <span className="font-extrabold text-sm text-[#EC4899]">
                        ₹{Number(m.price).toFixed(2)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase
                          .from("menu_items")
                          .update({ is_available: !m.is_available })
                          .eq("id", m.id);
                        refreshAllData();
                      }}
                      className={`rounded-lg px-2 py-1 text-[10px] font-bold cursor-pointer ${
                        m.is_available
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-gray-500/20 text-gray-400"
                      }`}
                    >
                      {m.is_available ? "Available" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemModal({ ...m, discount_price: m.discount_price ?? "" })}
                      className="p-1.5 rounded-lg rms-surface-alt cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        confirmAction({
                          title: `Delete "${String(m.name)}"?`,
                          message: "This food item will be permanently removed from the menu.",
                          onConfirm: async () => {
                            const { error } = await supabase
                              .from("menu_items")
                              .delete()
                              .eq("id", m.id);
                            if (error) showToast("error", error.message);
                            else {
                              showToast("success", "Food item deleted.");
                              refreshAllData();
                            }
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
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Food Item Modal */}
      {itemModal && (
        <div
          onClick={() => setItemModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveMenuItem}
            className="w-full max-w-lg rounded-3xl rms-surface p-6 space-y-3.5 max-h-[92vh] overflow-y-auto"
          >
            <h3 className="text-lg font-bold">
              {itemModal.id ? "Edit Food Item" : "Add New Food Item"}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-semibold block mb-1">Food Name *</label>
                <input
                  type="text"
                  required
                  value={String(itemModal.name || "")}
                  onChange={(e) => setItemModal({ ...itemModal, name: e.target.value })}
                  className="rms-input"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Category *</label>
                <select
                  value={String(itemModal.category_id || "")}
                  onChange={(e) =>
                    setItemModal({ ...itemModal, category_id: e.target.value })
                  }
                  className="rms-input"
                >
                  {categories.map((c) => (
                    <option key={String(c.id)} value={String(c.id)}>
                      {String(c.name)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Dietary Type</label>
                <select
                  value={String(itemModal.dietary_type || "Veg")}
                  onChange={(e) =>
                    setItemModal({ ...itemModal, dietary_type: e.target.value })
                  }
                  className="rms-input"
                >
                  <option value="Veg">Veg</option>
                  <option value="Non-Veg">Non-Veg</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Price (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={String(itemModal.price)}
                  onChange={(e) => setItemModal({ ...itemModal, price: e.target.value })}
                  className="rms-input"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Discount Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={String(itemModal.discount_price ?? "")}
                  onChange={(e) =>
                    setItemModal({ ...itemModal, discount_price: e.target.value })
                  }
                  placeholder="Optional"
                  className="rms-input"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Prep Time (mins)</label>
                <input
                  type="number"
                  min={0}
                  value={Number(itemModal.prep_time_mins || 15)}
                  onChange={(e) =>
                    setItemModal({ ...itemModal, prep_time_mins: Number(e.target.value) })
                  }
                  className="rms-input"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Food Image (Supabase Storage)</label>
                <label className="inline-flex items-center gap-2 rounded-xl rms-surface-alt px-3.5 py-2 text-xs font-semibold cursor-pointer w-full justify-center">
                  <Upload className="h-3.5 w-3.5 text-[#EC4899]" />
                  {uploading ? "Uploading..." : "Upload Image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploading(true);
                      try {
                        const url = await uploadToSupabaseStorage("menu-images", f, "dishes");
                        setItemModal((prev) => (prev ? { ...prev, image_url: url } : prev));
                        showToast("success", "Image uploaded to Supabase Storage!");
                      } catch (err) {
                        showToast("error", err instanceof Error ? err.message : "Upload failed");
                      } finally {
                        setUploading(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">Description</label>
              <textarea
                rows={2}
                value={String(itemModal.description || "")}
                onChange={(e) =>
                  setItemModal({ ...itemModal, description: e.target.value })
                }
                className="rms-input"
              />
            </div>

            <div className="flex items-center gap-5 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(itemModal.is_available)}
                  onChange={(e) =>
                    setItemModal({ ...itemModal, is_available: e.target.checked })
                  }
                />
                Available
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(itemModal.is_out_of_stock)}
                  onChange={(e) =>
                    setItemModal({ ...itemModal, is_out_of_stock: e.target.checked })
                  }
                />
                Mark Out of Stock
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemModal(null)}
                className="rounded-xl px-4 py-2 text-xs rms-surface-alt cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="rms-btn-primary px-6 py-2 text-xs">
                Save Food Item
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
