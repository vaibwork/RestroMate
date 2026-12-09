import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PosIcon, PrinterIcon, SearchIcon } from "../components/Icons";
import { InvoiceModal } from "../components/InvoiceModal";
import {
  EmptyState,
  Modal,
  PageHeader,
  StatusBadge,
} from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { formatDateTime } from "../utils/formatters";

const STATUS_TABS = [
  { key: "all", label: "All Orders" },
  { key: "new", label: "New" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

const STATUS_TONE = {
  new: "coral",
  preparing: "amber",
  ready: "blue",
  completed: "green",
  cancelled: "red",
};

const NEXT_STATUS_ACTION = {
  new: { next: "preparing", label: "Mark Preparing" },
  preparing: { next: "ready", label: "Mark Ready" },
  ready: { next: "completed", label: "Complete & Settle" },
};

export function OrdersPage() {
  const navigate = useNavigate();
  const { activeTenant, formatMoney, updateOrderStatus, globalSearch } =
    useRestaurant();
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();

  const statusCounts = useMemo(() => {
    const counts = { all: activeTenant.orders.length, new: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0 };
    activeTenant.orders.forEach((o) => {
      if (counts[o.status] !== undefined) counts[o.status] += 1;
    });
    return counts;
  }, [activeTenant.orders]);

  const filteredOrders = useMemo(() => {
    return activeTenant.orders.filter((ord) => {
      if (statusFilter !== "all" && ord.status !== statusFilter) return false;
      if (typeFilter !== "All" && ord.type !== typeFilter) return false;
      if (effectiveSearch) {
        const hay = `${ord.orderNumber} ${ord.customerName} ${ord.tableName} ${ord.type}`.toLowerCase();
        if (!hay.includes(effectiveSearch)) return false;
      }
      return true;
    });
  }, [activeTenant.orders, statusFilter, typeFilter, effectiveSearch]);

  const selectedOrder = activeTenant.orders.find((o) => o.id === selectedOrderId) || null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Management"
        subtitle="Track live dine-in, takeaway, and delivery orders from intake to settlement"
        actions={
          <Link
            to="/pos"
            className="inline-flex items-center gap-2 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
          >
            <PosIcon className="size-4" />
            Create New Order
          </Link>
        }
      />

      {/* Filter Bar */}
      <section className="rounded-2xl border border-[#e8ece4] bg-white p-4 space-y-4">
        <div className="saas-scroll flex gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === tab.key
                  ? "bg-[#234a38] text-white"
                  : "bg-[#f3f6ef] text-[#5c6659] hover:bg-[#e8ede3]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  statusFilter === tab.key
                    ? "bg-white/20 text-white"
                    : "bg-white text-[#20291f]"
                }`}
              >
                {statusCounts[tab.key]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#899283]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by order # (e.g. ORD-4083), customer, table..."
              className="w-full rounded-xl border border-[#e6ebe2] bg-[#fafbf8] py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-[#234a38] focus:bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            {["All", "Dine-in", "Takeaway", "Delivery"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  typeFilter === t
                    ? "border-[#234a38] bg-[#edf4eb] text-[#234a38]"
                    : "border-[#e6ebe2] bg-white text-[#687365] hover:bg-[#fafbf8]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Orders Table */}
      {filteredOrders.length ? (
        <section className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white">
          <div className="saas-scroll overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#edf0e9] bg-[#fafbf8] text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                  <th className="px-5 py-3.5">Order #</th>
                  <th className="px-4 py-3.5">Channel / Table</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Items</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0e9]">
                {filteredOrders.map((ord) => {
                  const nextAction = NEXT_STATUS_ACTION[ord.status];
                  return (
                    <tr key={ord.id} className="transition hover:bg-[#fafbf8]">
                      <td className="px-5 py-3.5">
                        <p className="font-extrabold text-[#20291f]">{ord.orderNumber}</p>
                        <p className="mt-0.5 text-[11px] text-[#899283]">
                          {formatDateTime(ord.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#20291f]">{ord.type}</p>
                        <p className="text-[11px] text-[#758071]">{ord.tableName}</p>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#3d4c3e]">
                        {ord.customerName}
                      </td>
                      <td className="px-4 py-3.5 text-[#687365]">
                        {ord.items.reduce((s, it) => s + Number(it.qty || 1), 0)} items
                      </td>
                      <td className="px-4 py-3.5 font-black text-[#20291f]">
                        {formatMoney(ord.total)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-[#3d4c3e]">
                          {ord.paymentMethod}
                        </span>{" "}
                        <span className="text-[11px] text-[#899283]">
                          · {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={STATUS_TONE[ord.status] || "neutral"} dot>
                          {ord.status}
                        </StatusBadge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {nextAction && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(ord.id, nextAction.next)}
                              className="rounded-lg bg-[#234a38] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#193c2c]"
                            >
                              {nextAction.label}
                            </button>
                          )}
                          {ord.type === "Dine-in" &&
                            ord.tableId &&
                            !["completed", "cancelled"].includes(ord.status) && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/pos?edit=${encodeURIComponent(ord.id)}`)
                                }
                                className="rounded-lg border border-[#234a38] bg-[#edf4eb] px-2.5 py-1.5 text-[11px] font-bold text-[#234a38] hover:bg-[#dfecd9]"
                              >
                                Edit
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(ord.id)}
                            className="rounded-lg border border-[#dce2d8] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#3d4c3e] hover:bg-[#f4f6f1]"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(ord)}
                            className="grid size-7 place-items-center rounded-lg border border-[#dce2d8] bg-white text-[#53634d] hover:bg-[#f4f6f1]"
                            title="Print Invoice"
                            aria-label="Print Invoice"
                          >
                            <PrinterIcon className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <EmptyState
          title="No orders match your filters"
          description="Try selecting a different status tab or clearing your search query."
        />
      )}

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : "Order Details"}
        subtitle={
          selectedOrder
            ? `${selectedOrder.type} · ${selectedOrder.tableName} · ${formatDateTime(selectedOrder.createdAt)}`
            : ""
        }
        footer={
          selectedOrder && (
            <>
              {selectedOrder.status !== "completed" &&
                selectedOrder.status !== "cancelled" && (
                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(selectedOrder.id, "cancelled");
                      setSelectedOrderId(null);
                    }}
                    className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                  >
                    Cancel Order
                  </button>
                )}
              <button
                type="button"
                onClick={() => {
                  setInvoiceOrder(selectedOrder);
                  setSelectedOrderId(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-4 py-2 text-xs font-bold text-white hover:bg-[#193c2c]"
              >
                <PrinterIcon className="size-3.5" />
                View / Print Invoice
              </button>
            </>
          )
        }
      >
        {selectedOrder && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f7f8f4] p-3.5">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#899283]">Customer</p>
                <p className="mt-0.5 text-sm font-extrabold text-[#20291f]">
                  {selectedOrder.customerName}
                </p>
              </div>
              <StatusBadge tone={STATUS_TONE[selectedOrder.status] || "neutral"} dot>
                {selectedOrder.status}
              </StatusBadge>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                Order Items
              </p>
              <div className="divide-y divide-[#edf0e9] rounded-2xl border border-[#edf0e9]">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between px-3.5 py-2.5">
                    <div>
                      <p className="font-bold text-[#20291f]">
                        {item.qty} × {item.name}
                      </p>
                      {item.notes && (
                        <p className="text-[11px] italic text-[#899283]">
                          Note: {item.notes}
                        </p>
                      )}
                    </div>
                    <span className="font-extrabold">
                      {formatMoney(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {selectedOrder.notes && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                <span className="font-bold">Special Instructions:</span>{" "}
                {selectedOrder.notes}
              </div>
            )}

            <div className="space-y-1.5 rounded-2xl border border-[#edf0e9] p-3.5">
              <div className="flex justify-between text-[#687365]">
                <span>Subtotal</span>
                <span className="font-bold text-[#20291f]">
                  {formatMoney(selectedOrder.subtotal)}
                </span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({selectedOrder.couponCode || "Manual"})</span>
                  <span className="font-bold">
                    -{formatMoney(selectedOrder.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#687365]">
                <span>Tax ({selectedOrder.taxRate}%)</span>
                <span className="font-bold text-[#20291f]">
                  {formatMoney(selectedOrder.taxAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-dashed border-[#dce2d8] pt-2 text-sm font-black text-[#20291f]">
                <span>Total ({selectedOrder.paymentMethod})</span>
                <span>{formatMoney(selectedOrder.total)}</span>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                Update Status
              </p>
              <div className="flex flex-wrap gap-2">
                {["new", "preparing", "ready", "completed", "cancelled"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateOrderStatus(selectedOrder.id, st)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold capitalize transition ${
                      selectedOrder.status === st
                        ? "border-[#234a38] bg-[#234a38] text-white"
                        : "border-[#dce2d8] bg-white text-[#5c6659] hover:bg-[#f4f6f1]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}
