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
import { formatDateTime } from "../utils/formatters";

const SEGMENT_TONE = {
  VIP: "purple",
  Regular: "green",
  New: "coral",
};

export function CustomersPage() {
  const { activeTenant, formatMoney, saveCustomer } = useRestaurant();
  const [segmentFilter, setSegmentFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    id: "",
    name: "",
    phone: "",
    email: "",
    segment: "New",
    loyaltyPoints: "50",
  });

  const filteredCustomers = useMemo(() => {
    return activeTenant.customers.filter((c) => {
      if (segmentFilter !== "All" && c.segment !== segmentFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTenant.customers, segmentFilter, search]);

  const vipCount = activeTenant.customers.filter((c) => c.segment === "VIP").length;
  const totalPoints = activeTenant.customers.reduce(
    (s, c) => s + Number(c.loyaltyPoints || 0),
    0,
  );
  const totalRevenue = activeTenant.customers.reduce(
    (s, c) => s + Number(c.totalSpent || 0),
    0,
  );

  const selectedCustomer =
    activeTenant.customers.find((c) => c.id === selectedCustomerId) || null;

  const customerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return activeTenant.orders.filter(
      (o) =>
        o.customerId === selectedCustomer.id ||
        o.customerName === selectedCustomer.name,
    );
  }, [activeTenant.orders, selectedCustomer]);

  function openAdd() {
    setForm({ id: "", name: "", phone: "", email: "", segment: "New", loyaltyPoints: "50" });
    setFormOpen(true);
  }

  function openEdit(cust) {
    setForm({
      id: cust.id,
      name: cust.name,
      phone: cust.phone,
      email: cust.email,
      segment: cust.segment,
      loyaltyPoints: String(cust.loyaltyPoints),
    });
    setFormOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    const existing = activeTenant.customers.find((c) => c.id === form.id);
    saveCustomer({
      ...(existing || {}),
      id: form.id || undefined,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      segment: form.segment,
      loyaltyPoints: Number(form.loyaltyPoints) || 0,
    });
    setFormOpen(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Management (CRM)"
        subtitle="Guest profiles, order history, loyalty points, and customer segmentation"
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
          >
            <PlusIcon className="size-4" />
            Add Customer
          </button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Guests" value={activeTenant.customers.length} subtext="CRM directory" />
        <StatCard label="VIP Segment" value={vipCount} subtext="High-frequency diners" tone="bg-[#f5eff9] text-[#7a5491]" />
        <StatCard label="Loyalty Points Pool" value={totalPoints.toLocaleString()} subtext="Redeemable rewards" tone="bg-[#fff0e8] text-[#ef794d]" />
        <StatCard label="Lifetime Spend" value={formatMoney(totalRevenue)} subtext="Tracked customer spend" tone="bg-[#edf4eb] text-[#234a38]" />
      </section>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#e8ece4] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["All", "VIP", "Regular", "New"].map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegmentFilter(seg)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                segmentFilter === seg
                  ? "bg-[#234a38] text-white"
                  : "bg-[#f3f6ef] text-[#5c6659] hover:bg-[#e6ede1]"
              }`}
            >
              {seg}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#899283]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, email..."
            className="w-full rounded-xl border border-[#e6ebe2] bg-[#fafbf8] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#234a38]"
          />
        </div>
      </div>

      {filteredCustomers.length ? (
        <div className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white">
          <div className="saas-scroll overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#edf0e9] bg-[#fafbf8] text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Segment</th>
                  <th className="px-4 py-3.5">Visits</th>
                  <th className="px-4 py-3.5">Loyalty Points</th>
                  <th className="px-4 py-3.5">Total Spending</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0e9]">
                {filteredCustomers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-[#fafbf8]">
                    <td className="px-5 py-3.5">
                      <p className="font-extrabold text-[#20291f]">{cust.name}</p>
                      <p className="text-[11px] text-[#899283]">
                        Last visit: {formatDateTime(cust.lastVisit)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-[#53634d]">
                      <p className="font-semibold">{cust.phone}</p>
                      <p className="text-[11px] text-[#899283]">{cust.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge tone={SEGMENT_TONE[cust.segment] || "neutral"}>
                        {cust.segment}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3.5 font-bold">{cust.visits}</td>
                    <td className="px-4 py-3.5 font-extrabold text-[#ef794d]">
                      {cust.loyaltyPoints} pts
                    </td>
                    <td className="px-4 py-3.5 font-black text-[#234a38]">
                      {formatMoney(cust.totalSpent)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomerId(cust.id)}
                          className="rounded-lg bg-[#edf4eb] px-2.5 py-1.5 text-[11px] font-bold text-[#234a38]"
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(cust)}
                          className="rounded-lg border border-[#dce2d8] px-2.5 py-1.5 text-[11px] font-bold text-[#53634d]"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState title="No matching guests" description="Try another segment filter or add a new customer." />
      )}

      {/* Customer Profile & Order History Modal */}
      <Modal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomerId(null)}
        title={selectedCustomer?.name || "Customer Profile"}
        subtitle={
          selectedCustomer
            ? `${selectedCustomer.phone} · ${selectedCustomer.email}`
            : ""
        }
      >
        {selectedCustomer && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#f7f8f4] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#899283]">Segment</p>
                <p className="mt-1 font-black text-[#20291f]">{selectedCustomer.segment}</p>
              </div>
              <div className="rounded-xl bg-[#f7f8f4] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#899283]">Loyalty</p>
                <p className="mt-1 font-black text-[#ef794d]">
                  {selectedCustomer.loyaltyPoints} pts
                </p>
              </div>
              <div className="rounded-xl bg-[#f7f8f4] p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-[#899283]">Total Spend</p>
                <p className="mt-1 font-black text-[#234a38]">
                  {formatMoney(selectedCustomer.totalSpent)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                Recent Orders ({customerOrders.length})
              </h3>
              {customerOrders.length ? (
                <div className="space-y-2">
                  {customerOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between rounded-xl border border-[#edf0e9] px-3.5 py-2.5"
                    >
                      <div>
                        <p className="font-extrabold text-[#20291f]">
                          {ord.orderNumber} · {ord.type}
                        </p>
                        <p className="text-[11px] text-[#899283]">
                          {formatDateTime(ord.createdAt)} · {ord.items.length} items
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-[#234a38]">
                          {formatMoney(ord.total)}
                        </p>
                        <span className="text-[10px] font-bold uppercase text-[#758071]">
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-[#fafbf8] p-4 text-center text-[#899283]">
                  No recent orders recorded in this shift.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Customer Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={form.id ? "Edit Customer" : "Add New Customer"}
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="customer-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Save Guest
            </button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Phone *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Segment</label>
              <select
                value={form.segment}
                onChange={(e) => setForm({ ...form, segment: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                <option value="New">New</option>
                <option value="Regular">Regular</option>
                <option value="VIP">VIP</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Loyalty Points</label>
              <input
                type="number"
                min="0"
                value={form.loyaltyPoints}
                onChange={(e) => setForm({ ...form, loyaltyPoints: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
