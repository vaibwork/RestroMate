import { useMemo, useState } from "react";
import { PlusIcon, SearchIcon } from "../components/Icons";
import {
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
  VegIndicator,
} from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { makeDishImage } from "../data/mockTenants";

const EMPTY_FORM = {
  id: "",
  name: "",
  category: "Main Course",
  price: "",
  isVeg: true,
  bestseller: false,
  available: true,
  description: "",
  variantsText: "Regular:0",
  addonsText: "",
  image: "",
};

function parseVariants(text) {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [name, delta] = part.split(":");
      return { name: (name || "Regular").trim(), priceDelta: Number(delta) || 0 };
    });
}

function parseAddons(text) {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [name, price] = part.split(":");
      return { name: (name || "").trim(), price: Number(price) || 0 };
    })
    .filter((a) => a.name);
}

export function MenuPage() {
  const {
    activeTenant,
    formatMoney,
    saveMenuItem,
    deleteMenuItem,
    toggleMenuAvailability,
  } = useRestaurant();

  const [categoryFilter, setCategoryFilter] = useState("All");
  const [dietFilter, setDietFilter] = useState("all"); // all | veg | nonveg
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const filteredItems = useMemo(() => {
    return activeTenant.menuItems.filter((item) => {
      if (categoryFilter !== "All" && item.category !== categoryFilter) return false;
      if (dietFilter === "veg" && !item.isVeg) return false;
      if (dietFilter === "nonveg" && item.isVeg) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTenant.menuItems, categoryFilter, dietFilter, search]);

  function openAddModal() {
    setForm({
      ...EMPTY_FORM,
      category: activeTenant.categories[0] || "Main Course",
    });
    setModalOpen(true);
  }

  function openEditModal(item) {
    setForm({
      id: item.id,
      name: item.name,
      category: item.category,
      price: String(item.price),
      isVeg: item.isVeg,
      bestseller: item.bestseller,
      available: item.available,
      description: item.description || "",
      variantsText: (item.variants || [])
        .map((v) => `${v.name}:${v.priceDelta}`)
        .join(", "),
      addonsText: (item.addons || [])
        .map((a) => `${a.name}:${a.price}`)
        .join(", "),
      image: item.image || "",
    });
    setModalOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.price) return;
    const imgUrl =
      form.image.trim() ||
      makeDishImage(
        form.isVeg ? "#edf4eb" : "#fff0e8",
        form.isVeg ? "#d1e5cd" : "#f7d4c2",
        form.isVeg ? "#234a38" : "#ef794d",
        form.name.trim(),
      );

    saveMenuItem({
      id: form.id || undefined,
      name: form.name.trim(),
      category: form.category.trim() || "Main Course",
      price: Number(form.price) || 0,
      isVeg: form.isVeg,
      bestseller: form.bestseller,
      available: form.available,
      description: form.description.trim(),
      variants: parseVariants(form.variantsText),
      addons: parseAddons(form.addonsText),
      image: imgUrl,
    });
    setModalOpen(false);
  }

  const availableCount = activeTenant.menuItems.filter((i) => i.available).length;
  const bestsellerCount = activeTenant.menuItems.filter((i) => i.bestseller).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Management"
        subtitle="Configure food categories, pricing, variants, add-ons, and live availability"
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
          >
            <PlusIcon className="size-4" />
            Add Menu Item
          </button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Dishes" value={activeTenant.menuItems.length} subtext={`${activeTenant.categories.length} categories`} />
        <StatCard label="Available Now" value={availableCount} subtext="Live on POS & digital menu" tone="bg-[#edf4eb] text-[#234a38]" />
        <StatCard label="Out of Stock" value={activeTenant.menuItems.length - availableCount} subtext="Paused items" tone="bg-[#fff0e8] text-[#ef794d]" />
        <StatCard label="Bestsellers" value={bestsellerCount} subtext="Highlighted to staff" tone="bg-amber-50 text-amber-700" />
      </section>

      {/* Filters */}
      <section className="rounded-2xl border border-[#e8ece4] bg-white p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#899283]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes, ingredients, descriptions..."
              className="w-full rounded-xl border border-[#e6ebe2] bg-[#fafbf8] py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-[#234a38] focus:bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            {[
              { key: "all", label: "All" },
              { key: "veg", label: "Veg Only" },
              { key: "nonveg", label: "Non-Veg" },
            ].map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setDietFilter(d.key)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  dietFilter === d.key
                    ? "border-[#234a38] bg-[#edf4eb] text-[#234a38]"
                    : "border-[#e6ebe2] bg-white text-[#687365]"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="saas-scroll flex gap-2 overflow-x-auto pb-1">
          {["All", ...activeTenant.categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                categoryFilter === cat
                  ? "bg-[#234a38] text-white"
                  : "bg-[#f3f6ef] text-[#5c6659] hover:bg-[#e6ede1]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Menu Cards */}
      {filteredItems.length ? (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#e8ece4] bg-white shadow-sm"
            >
              <div className="relative h-36 bg-[#f7f8f4]">
                <img
                  src={item.image}
                  alt={item.name}
                  className={`h-full w-full object-cover ${item.available ? "" : "grayscale opacity-60"}`}
                />
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <VegIndicator isVeg={item.isVeg} />
                  {item.bestseller && (
                    <StatusBadge tone="coral">Bestseller</StatusBadge>
                  )}
                </div>
                <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#20291f] shadow-sm">
                  {item.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#20291f]">
                      {item.name}
                    </h3>
                    <span className="shrink-0 text-sm font-black text-[#234a38]">
                      {formatMoney(item.price)}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#687365]">
                    {item.description}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-semibold text-[#758071]">
                    {item.variants?.length > 0 && (
                      <span className="rounded-md bg-[#f5f7f2] px-2 py-0.5">
                        {item.variants.length} variant(s)
                      </span>
                    )}
                    {item.addons?.length > 0 && (
                      <span className="rounded-md bg-[#f5f7f2] px-2 py-0.5">
                        {item.addons.length} add-on(s)
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#edf0e9] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleMenuAvailability(item.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      item.available
                        ? "bg-[#edf4eb] text-[#234a38]"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {item.available ? "Available" : "Unavailable"}
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="rounded-lg border border-[#dce2d8] px-2.5 py-1 text-[11px] font-bold text-[#3d4c3e] hover:bg-[#f4f6f1]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMenuItem(item.id)}
                      className="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState
          title="No menu items found"
          description="Adjust your search or add a new dish to this restaurant's catalog."
        />
      )}

      {/* Add / Edit Dish Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Menu Item" : "Add New Menu Item"}
        subtitle="Configure pricing, dietary tags, variants, and add-ons"
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="menu-item-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white hover:bg-[#193c2c]"
            >
              Save Dish
            </button>
          </>
        }
      >
        <form id="menu-item-form" onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Item Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Malai Kofta"
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Category *</label>
              <input
                type="text"
                required
                list="menu-cat-suggestions"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
              <datalist id="menu-cat-suggestions">
                {activeTenant.categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">
                Selling Price ({activeTenant.settings.currency}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">
                Image URL (optional)
              </label>
              <input
                type="text"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="Leave blank for auto dish artwork"
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold text-[#53634d]">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short appetizing dish description..."
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">
                Variants (Name:Delta, comma separated)
              </label>
              <input
                type="text"
                value={form.variantsText}
                onChange={(e) => setForm({ ...form, variantsText: e.target.value })}
                placeholder="Half:-60, Full:0"
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">
                Add-ons (Name:Price, comma separated)
              </label>
              <input
                type="text"
                value={form.addonsText}
                onChange={(e) => setForm({ ...form, addonsText: e.target.value })}
                placeholder="Extra Cheese:50, Butter:25"
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 font-bold text-[#3d4c3e]">
              <input
                type="checkbox"
                checked={form.isVeg}
                onChange={(e) => setForm({ ...form, isVeg: e.target.checked })}
                className="accent-[#234a38]"
              />
              Vegetarian
            </label>
            <label className="flex items-center gap-2 font-bold text-[#3d4c3e]">
              <input
                type="checkbox"
                checked={form.bestseller}
                onChange={(e) => setForm({ ...form, bestseller: e.target.checked })}
                className="accent-[#ef794d]"
              />
              Bestseller Badge
            </label>
            <label className="flex items-center gap-2 font-bold text-[#3d4c3e]">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) => setForm({ ...form, available: e.target.checked })}
                className="accent-[#234a38]"
              />
              Available for Sale
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
}
