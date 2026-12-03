import { useMemo, useState } from "react";
import { AlertIcon, PlusIcon, SearchIcon } from "../components/Icons";
import {
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { formatDateTime } from "../utils/formatters";

export function InventoryPage() {
  const { activeTenant, formatMoney, adjustInventoryStock, addInventoryItem } =
    useRestaurant();

  const [tab, setTab] = useState("stock"); // stock | movements
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [adjustItem, setAdjustItem] = useState(null);
  const [adjustMode, setAdjustMode] = useState("add");
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustReason, setAdjustReason] = useState("Daily stock count");

  const [addOpen, setAddOpen] = useState(false);
  const [newIng, setNewIng] = useState({
    name: "",
    category: "Produce",
    stock: "",
    minStock: "",
    unit: "kg",
    unitCost: "",
  });

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(activeTenant.inventory.map((i) => i.category)))],
    [activeTenant.inventory],
  );

  const lowStockItems = useMemo(
    () => activeTenant.inventory.filter((i) => i.stock <= i.minStock),
    [activeTenant.inventory],
  );

  const totalValuation = useMemo(
    () =>
      activeTenant.inventory.reduce(
        (sum, item) => sum + Number(item.stock) * Number(item.unitCost || 0),
        0,
      ),
    [activeTenant.inventory],
  );

  const filteredStock = useMemo(() => {
    return activeTenant.inventory.filter((item) => {
      if (categoryFilter !== "All" && item.category !== categoryFilter) return false;
      if (onlyLowStock && item.stock > item.minStock) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTenant.inventory, categoryFilter, onlyLowStock, search]);

  function handleAdjustSubmit(e) {
    e.preventDefault();
    const qty = Number(adjustQty);
    if (!adjustItem || !Number.isFinite(qty) || qty <= 0) return;
    const delta = adjustMode === "add" ? qty : -qty;
    adjustInventoryStock(adjustItem.id, delta, adjustReason.trim() || "Manual adjustment");
    setAdjustItem(null);
    setAdjustQty("");
  }

  function handleAddIngredient(e) {
    e.preventDefault();
    if (!newIng.name.trim()) return;
    addInventoryItem({
      name: newIng.name.trim(),
      category: newIng.category.trim() || "Pantry",
      stock: Number(newIng.stock) || 0,
      minStock: Number(newIng.minStock) || 5,
      unit: newIng.unit,
      unitCost: Number(newIng.unitCost) || 0,
    });
    setNewIng({ name: "", category: "Produce", stock: "", minStock: "", unit: "kg", unitCost: "" });
    setAddOpen(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Management"
        subtitle="Monitor ingredient stock levels, daily consumption, low-stock alerts, and audit movements"
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
          >
            <PlusIcon className="size-4" />
            Add Ingredient
          </button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tracked Ingredients"
          value={activeTenant.inventory.length}
          subtext={`${categories.length - 1} storage categories`}
        />
        <StatCard
          label="Low-Stock Alerts"
          value={lowStockItems.length}
          subtext="At or below reorder level"
          tone="bg-[#fff0e8] text-[#ef794d]"
          icon={<AlertIcon className="size-5" />}
        />
        <StatCard
          label="Inventory Valuation"
          value={formatMoney(totalValuation)}
          subtext="Estimated stock on hand"
          tone="bg-[#edf4eb] text-[#234a38]"
        />
        <StatCard
          label="Movements Logged"
          value={activeTenant.stockMovements.length}
          subtext="Restocks & consumption"
          tone="bg-[#eef2fa] text-[#436091]"
        />
      </section>

      {lowStockItems.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f5c7b5] bg-[#fff5f0] px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 text-[#9e3f1e]">
            <AlertIcon className="size-4 shrink-0 text-[#ef794d]" />
            <span>
              <strong className="font-extrabold">Low-Stock Alert:</strong>{" "}
              {lowStockItems.map((i) => `${i.name} (${i.stock} ${i.unit})`).join(", ")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setTab("stock");
              setOnlyLowStock((v) => !v);
            }}
            className="rounded-full bg-white px-3 py-1 font-bold text-[#cf5b32] shadow-sm hover:bg-[#fff0e8]"
          >
            {onlyLowStock ? "Show All" : "Filter Low Stock"}
          </button>
        </div>
      )}

      {/* Tabs & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e8ece4] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-[#e6ebe2] bg-[#fafbf8] p-1">
          <button
            type="button"
            onClick={() => setTab("stock")}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
              tab === "stock" ? "bg-[#234a38] text-white" : "text-[#5c6659]"
            }`}
          >
            Ingredient Stock
          </button>
          <button
            type="button"
            onClick={() => setTab("movements")}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
              tab === "movements" ? "bg-[#234a38] text-white" : "text-[#5c6659]"
            }`}
          >
            Stock Movement History ({activeTenant.stockMovements.length})
          </button>
        </div>

        {tab === "stock" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#899283]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ingredient..."
                className="rounded-xl border border-[#e6ebe2] bg-[#fafbf8] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#234a38]"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-1.5 text-xs font-semibold outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {tab === "stock" ? (
        filteredStock.length ? (
          <div className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white">
            <div className="saas-scroll overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#edf0e9] bg-[#fafbf8] text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                    <th className="px-5 py-3.5">Ingredient</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Available Stock</th>
                    <th className="px-4 py-3.5">Min Level</th>
                    <th className="px-4 py-3.5">Consumed Today</th>
                    <th className="px-4 py-3.5">Unit Cost</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf0e9]">
                  {filteredStock.map((item) => {
                    const isLow = item.stock <= item.minStock;
                    const ratio = Math.min(
                      100,
                      Math.round((item.stock / Math.max(item.minStock * 2, 1)) * 100),
                    );
                    return (
                      <tr key={item.id} className="hover:bg-[#fafbf8]">
                        <td className="px-5 py-3.5 font-extrabold text-[#20291f]">
                          {item.name}
                        </td>
                        <td className="px-4 py-3.5 text-[#687365]">{item.category}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-[#20291f]">
                              {item.stock} {item.unit}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-[#eef2eb]">
                            <div
                              className={`h-full rounded-full ${
                                isLow ? "bg-[#ef794d]" : "bg-[#234a38]"
                              }`}
                              style={{ width: `${Math.max(8, ratio)}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#687365]">
                          {item.minStock} {item.unit}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[#3d4c3e]">
                          {item.consumedToday} {item.unit}
                        </td>
                        <td className="px-4 py-3.5 font-semibold">
                          {formatMoney(item.unitCost)} / {item.unit}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge tone={isLow ? "coral" : "green"} dot>
                            {isLow ? "Low Stock" : "Healthy"}
                          </StatusBadge>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustItem(item);
                              setAdjustMode("add");
                              setAdjustQty("");
                              setAdjustReason("Purchase restock");
                            }}
                            className="rounded-lg border border-[#dce2d8] bg-white px-3 py-1.5 text-[11px] font-bold text-[#234a38] hover:bg-[#edf4eb]"
                          >
                            Adjust Stock
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <EmptyState
            title="No ingredients match"
            description="Clear filters or add a new ingredient to start tracking."
          />
        )
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white">
          <div className="saas-scroll overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#edf0e9] bg-[#fafbf8] text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                  <th className="px-5 py-3.5">Ingredient</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Quantity Change</th>
                  <th className="px-4 py-3.5">Reason / Reference</th>
                  <th className="px-5 py-3.5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0e9]">
                {activeTenant.stockMovements.map((mv) => (
                  <tr key={mv.id} className="hover:bg-[#fafbf8]">
                    <td className="px-5 py-3 font-extrabold text-[#20291f]">
                      {mv.itemName}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={mv.change > 0 ? "green" : "amber"}>
                        {mv.type}
                      </StatusBadge>
                    </td>
                    <td
                      className={`px-4 py-3 font-black ${
                        mv.change > 0 ? "text-emerald-700" : "text-[#cf5b32]"
                      }`}
                    >
                      {mv.change > 0 ? `+${mv.change}` : mv.change} {mv.unit}
                    </td>
                    <td className="px-4 py-3 text-[#687365]">{mv.reason}</td>
                    <td className="px-5 py-3 text-right text-[#899283]">
                      {formatDateTime(mv.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      <Modal
        open={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        title={`Adjust Stock · ${adjustItem?.name || ""}`}
        subtitle={
          adjustItem
            ? `Current on hand: ${adjustItem.stock} ${adjustItem.unit}`
            : ""
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setAdjustItem(null)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="adjust-stock-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Apply Adjustment
            </button>
          </>
        }
      >
        <form id="adjust-stock-form" onSubmit={handleAdjustSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setAdjustMode("add");
                setAdjustReason("Purchase restock");
              }}
              className={`rounded-xl border py-2.5 font-bold ${
                adjustMode === "add"
                  ? "border-[#234a38] bg-[#edf4eb] text-[#234a38]"
                  : "border-[#e6ebe2] text-[#687365]"
              }`}
            >
              + Add Stock (Restock)
            </button>
            <button
              type="button"
              onClick={() => {
                setAdjustMode("remove");
                setAdjustReason("Kitchen consumption / wastage");
              }}
              className={`rounded-xl border py-2.5 font-bold ${
                adjustMode === "remove"
                  ? "border-[#ef794d] bg-[#fff0e8] text-[#cf5b32]"
                  : "border-[#e6ebe2] text-[#687365]"
              }`}
            >
              − Deduct Stock
            </button>
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">
              Quantity ({adjustItem?.unit}) *
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value)}
              placeholder="e.g. 5"
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 text-sm outline-none focus:border-[#234a38]"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">Reason</label>
            <input
              type="text"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
            />
          </div>
        </form>
      </Modal>

      {/* Add Ingredient Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Ingredient"
        subtitle="Track a raw material, beverage base, or packaging item"
        footer={
          <>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-ingredient-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Save Ingredient
            </button>
          </>
        }
      >
        <form id="add-ingredient-form" onSubmit={handleAddIngredient} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Ingredient Name *</label>
              <input
                type="text"
                required
                value={newIng.name}
                onChange={(e) => setNewIng({ ...newIng, name: e.target.value })}
                placeholder="e.g. Cashew Nuts"
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Category</label>
              <input
                type="text"
                value={newIng.category}
                onChange={(e) => setNewIng({ ...newIng, category: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Opening Stock *</label>
              <input
                type="number"
                step="0.1"
                required
                value={newIng.stock}
                onChange={(e) => setNewIng({ ...newIng, stock: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Min Alert Level *</label>
              <input
                type="number"
                step="0.1"
                required
                value={newIng.minStock}
                onChange={(e) => setNewIng({ ...newIng, minStock: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Unit</label>
              <select
                value={newIng.unit}
                onChange={(e) => setNewIng({ ...newIng, unit: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                {["kg", "g", "L", "ml", "pcs", "boxes"].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">
              Unit Cost ({activeTenant.settings.currency})
            </label>
            <input
              type="number"
              step="0.01"
              value={newIng.unitCost}
              onChange={(e) => setNewIng({ ...newIng, unitCost: e.target.value })}
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
