import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusIcon, PrinterIcon } from "../components/Icons";
import { InvoiceModal } from "../components/InvoiceModal";
import {
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";

const TABLE_STATUS_CONFIG = {
  available: { label: "Available", tone: "green", border: "border-[#d8e7d3]" },
  occupied: { label: "Occupied", tone: "coral", border: "border-[#f6cfc0]" },
  reserved: { label: "Reserved", tone: "blue", border: "border-[#cfdcf3]" },
};

export function TablesPage() {
  const navigate = useNavigate();
  const {
    activeTenant,
    formatMoney,
    addTableToArea,
    updateTableStatus,
    updateOrderStatus,
    setPosPrefillTableId,
  } = useRestaurant();

  const [activeAreaId, setActiveAreaId] = useState("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAreaId, setNewAreaId] = useState(activeTenant.diningAreas[0]?.id || "");
  const [newTableName, setNewTableName] = useState("");
  const [newCapacity, setNewCapacity] = useState("4");
  const [reserveTarget, setReserveTarget] = useState(null);
  const [reserveGuest, setReserveGuest] = useState("");
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const allTables = useMemo(
    () =>
      activeTenant.diningAreas.flatMap((area) =>
        area.tables.map((t) => ({ ...t, areaId: area.id, areaName: area.name })),
      ),
    [activeTenant.diningAreas],
  );

  const stats = useMemo(() => {
    const total = allTables.length;
    const occupied = allTables.filter((t) => t.status === "occupied").length;
    const reserved = allTables.filter((t) => t.status === "reserved").length;
    const available = total - occupied - reserved;
    const occupancyPct = total ? Math.round((occupied / total) * 100) : 0;
    return { total, occupied, reserved, available, occupancyPct };
  }, [allTables]);

  const visibleAreas = useMemo(() => {
    if (activeAreaId === "all") return activeTenant.diningAreas;
    return activeTenant.diningAreas.filter((a) => a.id === activeAreaId);
  }, [activeTenant.diningAreas, activeAreaId]);

  function handleAddTable(e) {
    e.preventDefault();
    if (!newTableName.trim()) return;
    addTableToArea(newAreaId || activeTenant.diningAreas[0]?.id, newTableName, newCapacity);
    setNewTableName("");
    setShowAddModal(false);
  }

  function handleConfirmReserve(e) {
    e.preventDefault();
    if (!reserveTarget) return;
    updateTableStatus(reserveTarget.id, "reserved", {
      reservedFor: reserveGuest.trim() || "Walk-in Reservation",
    });
    setReserveTarget(null);
    setReserveGuest("");
  }

  function handleAssignOrderInPos(tableId) {
    setPosPrefillTableId(tableId);
    navigate("/pos");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Table & Floor Management"
        subtitle="Visual dining floor plan, occupancy tracking, and table billing"
        actions={
          <button
            type="button"
            onClick={() => {
              setNewAreaId(
                activeAreaId !== "all"
                  ? activeAreaId
                  : activeTenant.diningAreas[0]?.id || "",
              );
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
          >
            <PlusIcon className="size-4" />
            Add Dining Table
          </button>
        }
      />

      {/* Occupancy Overview */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Tables"
          value={stats.total}
          subtext={`Across ${activeTenant.diningAreas.length} dining zones`}
        />
        <StatCard
          label="Available Tables"
          value={stats.available}
          subtext="Ready for walk-in guests"
          tone="bg-[#edf4eb] text-[#234a38]"
        />
        <StatCard
          label="Occupied Tables"
          value={stats.occupied}
          subtext={`${stats.occupancyPct}% live floor occupancy`}
          tone="bg-[#fff0e8] text-[#ef794d]"
        />
        <StatCard
          label="Reserved Tables"
          value={stats.reserved}
          subtext="Upcoming guest bookings"
          tone="bg-[#eef2fa] text-[#436091]"
        />
      </section>

      {/* Dining Zone Tabs */}
      <div className="saas-scroll flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8ece4] bg-white p-3.5">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveAreaId("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              activeAreaId === "all"
                ? "bg-[#234a38] text-white"
                : "bg-[#f3f6ef] text-[#5c6659] hover:bg-[#e6ede1]"
            }`}
          >
            All Areas ({stats.total})
          </button>
          {activeTenant.diningAreas.map((area) => (
            <button
              key={area.id}
              type="button"
              onClick={() => setActiveAreaId(area.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                activeAreaId === area.id
                  ? "bg-[#234a38] text-white"
                  : "bg-[#f3f6ef] text-[#5c6659] hover:bg-[#e6ede1]"
              }`}
            >
              {area.name} ({area.tables.length})
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-[11px] font-bold text-[#758071]">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-emerald-600" /> Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#ef794d]" /> Occupied
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#436091]" /> Reserved
          </span>
        </div>
      </div>

      {/* Floor Plan Grid */}
      <div className="space-y-6">
        {visibleAreas.map((area) => (
          <section key={area.id} className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#687365]">
              {area.name} · {area.tables.length} tables
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {area.tables.map((table) => {
                const cfg = TABLE_STATUS_CONFIG[table.status] || TABLE_STATUS_CONFIG.available;
                const linkedOrder = table.orderId
                  ? activeTenant.orders.find((o) => o.id === table.orderId)
                  : null;

                return (
                  <article
                    key={table.id}
                    className={`flex flex-col justify-between rounded-2xl border-2 ${cfg.border} bg-white p-4 shadow-sm`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-black text-[#20291f]">
                            {table.name}
                          </h3>
                          <p className="text-xs font-semibold text-[#758071]">
                            {table.capacity} seats
                          </p>
                        </div>
                        <StatusBadge tone={cfg.tone} dot>
                          {cfg.label}
                        </StatusBadge>
                      </div>

                      {table.status === "occupied" && linkedOrder ? (
                        <div className="mt-4 rounded-xl bg-[#fafbf8] p-3 text-xs">
                          <div className="flex items-center justify-between font-bold text-[#20291f]">
                            <span>{linkedOrder.orderNumber}</span>
                            <span className="text-[#234a38]">
                              {formatMoney(linkedOrder.total)}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#758071]">
                            {linkedOrder.customerName} · {linkedOrder.items.length} dishes ·{" "}
                            <span className="capitalize">{linkedOrder.status}</span>
                          </p>
                        </div>
                      ) : table.status === "reserved" ? (
                        <div className="mt-4 rounded-xl bg-[#eef2fa] p-3 text-xs text-[#436091]">
                          <p className="font-bold">Reserved For</p>
                          <p className="mt-0.5">{table.reservedFor || "Guest Booking"}</p>
                        </div>
                      ) : (
                        <div className="mt-4 flex h-16 items-center justify-center rounded-xl border border-dashed border-[#e4e9e0] bg-[#fafbf8] text-xs font-medium text-[#899283]">
                          Ready to seat guests
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[#edf0e9] pt-3">
                      {table.status === "available" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAssignOrderInPos(table.id)}
                            className="flex-1 rounded-xl bg-[#234a38] px-3 py-2 text-xs font-bold text-white hover:bg-[#193c2c]"
                          >
                            Assign Order
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReserveTarget(table);
                              setReserveGuest("");
                            }}
                            className="rounded-xl border border-[#dce2d8] px-3 py-2 text-xs font-bold text-[#53634d] hover:bg-[#f4f6f1]"
                          >
                            Reserve
                          </button>
                        </>
                      )}

                      {table.status === "reserved" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAssignOrderInPos(table.id)}
                            className="flex-1 rounded-xl bg-[#234a38] px-3 py-2 text-xs font-bold text-white hover:bg-[#193c2c]"
                          >
                            Seat & Order
                          </button>
                          <button
                            type="button"
                            onClick={() => updateTableStatus(table.id, "available")}
                            className="rounded-xl border border-[#dce2d8] px-3 py-2 text-xs font-bold text-[#53634d] hover:bg-[#f4f6f1]"
                          >
                            Release
                          </button>
                        </>
                      )}

                      {table.status === "occupied" && (
                        <>
                          {linkedOrder && (
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(linkedOrder)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#234a38]/30 bg-[#edf4eb] px-3 py-2 text-xs font-bold text-[#234a38] hover:bg-[#dfecd9]"
                            >
                              <PrinterIcon className="size-3.5" />
                              Bill
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              linkedOrder
                                ? updateOrderStatus(linkedOrder.id, "completed")
                                : updateTableStatus(table.id, "available")
                            }
                            className="flex-1 rounded-xl bg-[#ef794d] px-3 py-2 text-xs font-bold text-white hover:bg-[#df6840]"
                          >
                            Settle & Free
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Add Table Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Dining Table"
        subtitle="Expand your floor capacity in any dining zone"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-table-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white hover:bg-[#193c2c]"
            >
              Add Table
            </button>
          </>
        }
      >
        <form id="add-table-form" onSubmit={handleAddTable} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#53634d]">
              Dining Area
            </label>
            <select
              value={newAreaId}
              onChange={(e) => setNewAreaId(e.target.value)}
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 text-sm outline-none focus:border-[#234a38]"
            >
              {activeTenant.diningAreas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#53634d]">
              Table Name / Number
            </label>
            <input
              type="text"
              required
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder="e.g. Table 05 or Terrace 3"
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 text-sm outline-none focus:border-[#234a38]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#53634d]">
              Seating Capacity
            </label>
            <select
              value={newCapacity}
              onChange={(e) => setNewCapacity(e.target.value)}
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 text-sm outline-none focus:border-[#234a38]"
            >
              {[2, 4, 6, 8, 10, 12].map((seats) => (
                <option key={seats} value={seats}>
                  {seats} seats
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      {/* Reserve Table Modal */}
      <Modal
        open={Boolean(reserveTarget)}
        onClose={() => setReserveTarget(null)}
        title={`Reserve ${reserveTarget?.name || ""}`}
        subtitle="Enter guest name and time slot"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReserveTarget(null)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="reserve-table-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Confirm Reservation
            </button>
          </>
        }
      >
        <form id="reserve-table-form" onSubmit={handleConfirmReserve}>
          <label className="mb-1.5 block text-xs font-bold text-[#53634d]">
            Guest Name & Time
          </label>
          <input
            type="text"
            required
            value={reserveGuest}
            onChange={(e) => setReserveGuest(e.target.value)}
            placeholder="e.g. Arjun Nair · 8:30 PM (4 pax)"
            className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 text-sm outline-none focus:border-[#234a38]"
          />
        </form>
      </Modal>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}
