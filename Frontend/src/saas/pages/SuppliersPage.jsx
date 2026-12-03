import { useMemo, useState } from "react";
import { PlusIcon, SearchIcon } from "../components/Icons";
import {
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { formatShortDate } from "../utils/formatters";

const PO_STATUS_TONE = {
  ordered: "amber",
  in_transit: "blue",
  received: "green",
};

export function SuppliersPage() {
  const {
    activeTenant,
    formatMoney,
    addSupplier,
    createPurchaseOrder,
    receivePurchaseOrder,
  } = useRestaurant();

  const [tab, setTab] = useState("orders"); // orders | suppliers
  const [search, setSearch] = useState("");
  const [supModalOpen, setSupModalOpen] = useState(false);
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [receivingPo, setReceivingPo] = useState(null);

  const [supForm, setSupForm] = useState({
    name: "",
    contact: "",
    phone: "",
    email: "",
    category: "Produce",
    gstin: "",
    paymentTerms: "Net 15 Days",
  });

  const [poForm, setPoForm] = useState({
    supplierId: activeTenant.suppliers[0]?.id || "",
    itemId: activeTenant.inventory[0]?.id || "",
    qty: "10",
    expectedDate: new Date().toISOString().slice(0, 10),
  });

  const openPoCount = activeTenant.purchaseOrders.filter(
    (p) => p.status !== "received",
  ).length;

  const totalSpent = useMemo(
    () =>
      activeTenant.purchaseOrders.reduce((s, p) => s + Number(p.total || 0), 0),
    [activeTenant.purchaseOrders],
  );

  const filteredSuppliers = useMemo(() => {
    if (!search.trim()) return activeTenant.suppliers;
    const q = search.toLowerCase();
    return activeTenant.suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.contact.toLowerCase().includes(q),
    );
  }, [activeTenant.suppliers, search]);

  function handleAddSupplier(e) {
    e.preventDefault();
    if (!supForm.name.trim()) return;
    addSupplier({
      ...supForm,
      name: supForm.name.trim(),
      rating: 4.7,
    });
    setSupForm({
      name: "",
      contact: "",
      phone: "",
      email: "",
      category: "Produce",
      gstin: "",
      paymentTerms: "Net 15 Days",
    });
    setSupModalOpen(false);
  }

  function handleCreatePo(e) {
    e.preventDefault();
    const supplier = activeTenant.suppliers.find(
      (s) => s.id === (poForm.supplierId || activeTenant.suppliers[0]?.id),
    );
    const invItem = activeTenant.inventory.find(
      (i) => i.id === (poForm.itemId || activeTenant.inventory[0]?.id),
    );
    if (!supplier || !invItem) return;
    const qty = Math.max(1, Number(poForm.qty) || 1);
    const unitPrice = Number(invItem.unitCost || 0);
    createPurchaseOrder({
      supplierId: supplier.id,
      supplierName: supplier.name,
      orderDate: new Date().toISOString().slice(0, 10),
      expectedDate: poForm.expectedDate,
      total: Number((qty * unitPrice).toFixed(2)),
      items: [
        {
          itemId: invItem.id,
          name: invItem.name,
          qty,
          unit: invItem.unit,
          unitPrice,
        },
      ],
    });
    setPoModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase & Suppliers"
        subtitle="Manage vendor partnerships, raise purchase orders, and receive stock directly into inventory"
        actions={
          <>
            <button
              type="button"
              onClick={() => setSupModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dce2d8] bg-white px-4 py-2.5 text-xs font-bold text-[#3d4c3e] hover:border-[#234a38]"
            >
              <PlusIcon className="size-4" />
              Add Supplier
            </button>
            <button
              type="button"
              onClick={() => {
                setPoForm({
                  supplierId: activeTenant.suppliers[0]?.id || "",
                  itemId: activeTenant.inventory[0]?.id || "",
                  qty: "10",
                  expectedDate: new Date().toISOString().slice(0, 10),
                });
                setPoModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
            >
              <PlusIcon className="size-4" />
              New Purchase Order
            </button>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active Suppliers" value={activeTenant.suppliers.length} subtext="Verified vendors" />
        <StatCard label="Open Purchase Orders" value={openPoCount} subtext="Awaiting delivery/GRN" tone="bg-[#fff0e8] text-[#ef794d]" />
        <StatCard label="Completed Receipts" value={activeTenant.purchaseOrders.length - openPoCount} subtext="Synced with inventory" tone="bg-[#edf4eb] text-[#234a38]" />
        <StatCard label="Total Purchase Value" value={formatMoney(totalSpent)} subtext="Recent PO volume" tone="bg-[#eef2fa] text-[#436091]" />
      </section>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#e8ece4] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-[#e6ebe2] bg-[#fafbf8] p-1">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
              tab === "orders" ? "bg-[#234a38] text-white" : "text-[#5c6659]"
            }`}
          >
            Purchase Orders & Receiving ({activeTenant.purchaseOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("suppliers")}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
              tab === "suppliers" ? "bg-[#234a38] text-white" : "text-[#5c6659]"
            }`}
          >
            Supplier Directory ({activeTenant.suppliers.length})
          </button>
        </div>

        {tab === "suppliers" && (
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#899283]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search suppliers..."
              className="rounded-xl border border-[#e6ebe2] bg-[#fafbf8] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#234a38]"
            />
          </div>
        )}
      </div>

      {tab === "orders" ? (
        <div className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white">
          <div className="saas-scroll overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#edf0e9] bg-[#fafbf8] text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                  <th className="px-5 py-3.5">PO #</th>
                  <th className="px-4 py-3.5">Supplier</th>
                  <th className="px-4 py-3.5">Items Ordered</th>
                  <th className="px-4 py-3.5">Order / Expected Date</th>
                  <th className="px-4 py-3.5">Total Cost</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Stock Receiving</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0e9]">
                {activeTenant.purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-[#fafbf8]">
                    <td className="px-5 py-3.5 font-black text-[#20291f]">{po.id}</td>
                    <td className="px-4 py-3.5 font-bold text-[#3d4c3e]">
                      {po.supplierName}
                    </td>
                    <td className="px-4 py-3.5 text-[#687365]">
                      {po.items.map((it) => `${it.name} (${it.qty} ${it.unit})`).join(", ")}
                    </td>
                    <td className="px-4 py-3.5 text-[#687365]">
                      {formatShortDate(po.orderDate)} → {formatShortDate(po.expectedDate)}
                    </td>
                    <td className="px-4 py-3.5 font-black text-[#20291f]">
                      {formatMoney(po.total)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge tone={PO_STATUS_TONE[po.status] || "neutral"} dot>
                        {po.status.replace("_", " ")}
                      </StatusBadge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {po.status !== "received" ? (
                        <button
                          type="button"
                          onClick={() => setReceivingPo(po)}
                          className="rounded-lg bg-[#234a38] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#193c2c]"
                        >
                          Receive Stock
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-emerald-700">
                          ✓ Received
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : filteredSuppliers.length ? (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSuppliers.map((sup) => (
            <article
              key={sup.id}
              className="rounded-2xl border border-[#e8ece4] bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <StatusBadge tone="green">{sup.category}</StatusBadge>
                  <h3 className="mt-2 text-base font-extrabold text-[#20291f]">
                    {sup.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#687365]">
                    Contact: {sup.contact}
                  </p>
                </div>
                <span className="rounded-full bg-[#fff8e6] px-2.5 py-1 text-xs font-extrabold text-amber-800">
                  ★ {sup.rating}
                </span>
              </div>
              <div className="mt-4 space-y-1.5 border-t border-[#edf0e9] pt-3 text-xs text-[#687365]">
                <p>Phone: <span className="font-semibold text-[#20291f]">{sup.phone}</span></p>
                <p>Email: <span className="font-semibold text-[#20291f]">{sup.email}</span></p>
                <p>Tax / GSTIN: <span className="font-semibold text-[#20291f]">{sup.gstin || "N/A"}</span></p>
                <p>Terms: <span className="font-semibold text-[#234a38]">{sup.paymentTerms}</span></p>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState title="No suppliers found" description="Add a vendor to start creating purchase orders." />
      )}

      {/* Add Supplier Modal */}
      <Modal
        open={supModalOpen}
        onClose={() => setSupModalOpen(false)}
        title="Add New Supplier"
        subtitle="Register a vendor for raw materials or packaging"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSupModalOpen(false)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-supplier-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Save Supplier
            </button>
          </>
        }
      >
        <form id="add-supplier-form" onSubmit={handleAddSupplier} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">Business Name *</label>
            <input
              type="text"
              required
              value={supForm.name}
              onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Contact Person *</label>
              <input
                type="text"
                required
                value={supForm.contact}
                onChange={(e) => setSupForm({ ...supForm, contact: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Phone *</label>
              <input
                type="text"
                required
                value={supForm.phone}
                onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Email</label>
              <input
                type="email"
                value={supForm.email}
                onChange={(e) => setSupForm({ ...supForm, email: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Category</label>
              <input
                type="text"
                value={supForm.category}
                onChange={(e) => setSupForm({ ...supForm, category: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">GSTIN / Tax ID</label>
              <input
                type="text"
                value={supForm.gstin}
                onChange={(e) => setSupForm({ ...supForm, gstin: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Payment Terms</label>
              <select
                value={supForm.paymentTerms}
                onChange={(e) => setSupForm({ ...supForm, paymentTerms: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                <option>Immediate</option>
                <option>Net 7 Days</option>
                <option>Net 15 Days</option>
                <option>Net 30 Days</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Create PO Modal */}
      <Modal
        open={poModalOpen}
        onClose={() => setPoModalOpen(false)}
        title="Create Purchase Order"
        subtitle="Order stock from an approved supplier"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPoModalOpen(false)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-po-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Issue Purchase Order
            </button>
          </>
        }
      >
        <form id="create-po-form" onSubmit={handleCreatePo} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">Supplier *</label>
            <select
              value={poForm.supplierId}
              onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
            >
              {activeTenant.suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">Ingredient *</label>
            <select
              value={poForm.itemId}
              onChange={(e) => setPoForm({ ...poForm, itemId: e.target.value })}
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
            >
              {activeTenant.inventory.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} (Current: {i.stock} {i.unit} · {formatMoney(i.unitCost)}/{i.unit})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Order Quantity *</label>
              <input
                type="number"
                min="1"
                required
                value={poForm.qty}
                onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Expected Delivery</label>
              <input
                type="date"
                value={poForm.expectedDate}
                onChange={(e) => setPoForm({ ...poForm, expectedDate: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Stock Receiving Confirmation Modal */}
      <Modal
        open={Boolean(receivingPo)}
        onClose={() => setReceivingPo(null)}
        title={`Stock Receiving · ${receivingPo?.id || ""}`}
        subtitle={`Verify incoming shipment from ${receivingPo?.supplierName || ""}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setReceivingPo(null)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                receivePurchaseOrder(receivingPo.id);
                setReceivingPo(null);
              }}
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Confirm & Update Inventory
            </button>
          </>
        }
      >
        {receivingPo && (
          <div className="space-y-3 text-xs">
            <p className="text-[#687365]">
              Confirming receipt will mark <strong>{receivingPo.id}</strong> as{" "}
              <strong>Received</strong> and automatically add these quantities to Inventory:
            </p>
            <div className="divide-y divide-[#edf0e9] rounded-xl border border-[#edf0e9]">
              {receivingPo.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="font-bold text-[#20291f]">{item.name}</span>
                  <span className="font-black text-[#234a38]">
                    +{item.qty} {item.unit}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between rounded-xl bg-[#f7f8f4] p-3 font-extrabold">
              <span>Invoice Amount</span>
              <span>{formatMoney(receivingPo.total)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
