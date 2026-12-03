import { useState } from "react";
import { PlusIcon } from "../components/Icons";
import {
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { formatShortDate } from "../utils/formatters";

const EMPTY_OFFER = {
  id: "",
  title: "",
  code: "",
  type: "percentage",
  value: "",
  minOrder: "",
  validFrom: new Date().toISOString().slice(0, 10),
  validTo: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  active: true,
};

export function OffersPage() {
  const { activeTenant, formatMoney, saveOffer, toggleOfferActive, deleteOffer } =
    useRestaurant();

  const [filter, setFilter] = useState("all"); // all | active | inactive
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_OFFER);

  const visibleOffers = activeTenant.offers.filter((o) => {
    if (filter === "active") return o.active;
    if (filter === "inactive") return !o.active;
    return true;
  });

  const activeCount = activeTenant.offers.filter((o) => o.active).length;
  const totalRedemptions = activeTenant.offers.reduce(
    (s, o) => s + Number(o.usageCount || 0),
    0,
  );

  function openAdd() {
    setForm(EMPTY_OFFER);
    setModalOpen(true);
  }

  function openEdit(offer) {
    setForm({
      id: offer.id,
      title: offer.title,
      code: offer.code,
      type: offer.type,
      value: String(offer.value),
      minOrder: String(offer.minOrder || 0),
      validFrom: offer.validFrom,
      validTo: offer.validTo,
      active: offer.active,
    });
    setModalOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.code.trim()) return;
    const existing = activeTenant.offers.find((o) => o.id === form.id);
    saveOffer({
      ...(existing || {}),
      id: form.id || undefined,
      title: form.title.trim(),
      code: form.code.trim().toUpperCase(),
      type: form.type,
      value: Number(form.value) || 0,
      minOrder: Number(form.minOrder) || 0,
      validFrom: form.validFrom,
      validTo: form.validTo,
      active: form.active,
    });
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Offers & Discounts"
        subtitle="Create percentage or flat coupon codes directly usable in the POS billing terminal"
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
          >
            <PlusIcon className="size-4" />
            Create Offer
          </button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Campaigns" value={activeTenant.offers.length} subtext="Configured promos" />
        <StatCard label="Active Offers" value={activeCount} subtext="Live in POS terminal" tone="bg-[#edf4eb] text-[#234a38]" />
        <StatCard label="Total Redemptions" value={totalRedemptions} subtext="Coupon applications" tone="bg-[#fff0e8] text-[#ef794d]" />
      </section>

      <div className="inline-flex rounded-xl border border-[#e6ebe2] bg-white p-1">
        {[
          { key: "all", label: "All Offers" },
          { key: "active", label: "Active" },
          { key: "inactive", label: "Paused" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
              filter === tab.key ? "bg-[#234a38] text-white" : "text-[#5c6659]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visibleOffers.length ? (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleOffers.map((offer) => (
            <article
              key={offer.id}
              className="flex flex-col justify-between rounded-2xl border border-[#e8ece4] bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-xl border border-dashed border-[#234a38]/40 bg-[#edf4eb] px-3 py-1 font-mono text-xs font-black tracking-wider text-[#234a38]">
                    {offer.code}
                  </span>
                  <StatusBadge tone={offer.active ? "green" : "neutral"} dot>
                    {offer.active ? "Active" : "Inactive"}
                  </StatusBadge>
                </div>

                <h3 className="mt-3 text-base font-extrabold text-[#20291f]">
                  {offer.title}
                </h3>
                <p className="mt-1 text-xl font-black text-[#ef794d]">
                  {offer.type === "percentage"
                    ? `${offer.value}% OFF`
                    : `${formatMoney(offer.value)} FLAT OFF`}
                </p>

                <div className="mt-3 space-y-1 text-xs text-[#687365]">
                  <p>
                    Min order:{" "}
                    <span className="font-bold text-[#20291f]">
                      {formatMoney(offer.minOrder || 0)}
                    </span>
                  </p>
                  <p>
                    Validity:{" "}
                    <span className="font-semibold text-[#20291f]">
                      {formatShortDate(offer.validFrom)} – {formatShortDate(offer.validTo)}
                    </span>
                  </p>
                  <p>
                    Redemptions:{" "}
                    <span className="font-bold text-[#20291f]">{offer.usageCount}</span>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#edf0e9] pt-3">
                <button
                  type="button"
                  onClick={() => toggleOfferActive(offer.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    offer.active
                      ? "bg-[#edf4eb] text-[#234a38]"
                      : "bg-[#f3f5f0] text-[#5c6659]"
                  }`}
                >
                  {offer.active ? "Pause" : "Activate"}
                </button>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(offer)}
                    className="rounded-lg border border-[#dce2d8] px-2.5 py-1 text-[11px] font-bold text-[#3d4c3e]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteOffer(offer.id)}
                    className="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-bold text-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState title="No offers found" description="Create a promotional coupon to boost average order value." />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Promotional Offer" : "Create New Offer"}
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
              form="offer-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Save Offer
            </button>
          </>
        }
      >
        <form id="offer-form" onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Offer Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Weekend 15% Off"
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Coupon Code *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="e.g. WEEKEND15"
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 font-mono uppercase outline-none focus:border-[#234a38]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Discount Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">
                Value {form.type === "percentage" ? "(%)" : `(${activeTenant.settings.currency})`} *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">
                Min Order ({activeTenant.settings.currency})
              </label>
              <input
                type="number"
                min="0"
                value={form.minOrder}
                onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Valid From</label>
              <input
                type="date"
                value={form.validFrom}
                onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Valid To</label>
              <input
                type="date"
                value={form.validTo}
                onChange={(e) => setForm({ ...form, validTo: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 pt-1 font-bold text-[#3d4c3e]">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="accent-[#234a38]"
            />
            Activate immediately
          </label>
        </form>
      </Modal>
    </div>
  );
}
