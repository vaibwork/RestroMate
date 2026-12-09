import { useEffect, useMemo, useState } from "react";
import { EmptyState, PageHeader, StatusBadge } from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { formatElapsedMinutes } from "../utils/formatters";

const PRIORITY_STYLE = {
  vip: { badge: "purple", border: "border-t-purple-500", label: "VIP Priority" },
  rush: { badge: "coral", border: "border-t-[#ef794d]", label: "Rush Ticket" },
  normal: { badge: "neutral", border: "border-t-[#234a38]", label: "Standard" },
};

const TICKET_STATUS_TONE = {
  new: "coral",
  preparing: "amber",
  ready: "green",
};

export function KotPage() {
  const { activeTenant, updateKotStatus, updateOrderStatus } = useRestaurant();
  const [statusFilter, setStatusFilter] = useState("all");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const filteredTickets = useMemo(() => {
    return activeTenant.kotTickets.filter((t) =>
      statusFilter === "all" ? true : t.status === statusFilter,
    );
  }, [activeTenant.kotTickets, statusFilter]);

  const counts = useMemo(() => {
    return {
      all: activeTenant.kotTickets.length,
      new: activeTenant.kotTickets.filter((k) => k.status === "new").length,
      preparing: activeTenant.kotTickets.filter((k) => k.status === "preparing").length,
      ready: activeTenant.kotTickets.filter((k) => k.status === "ready").length,
    };
  }, [activeTenant.kotTickets]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="KOT / Kitchen Display System"
        subtitle="Touchscreen-ready ticket queue synced live with POS & Order Management"
        badge={
          <StatusBadge tone="coral" dot>
            {counts.new + counts.preparing} Active in Kitchen
          </StatusBadge>
        }
        actions={
          <div className="inline-flex rounded-2xl border border-[#dce2d8] bg-white p-1">
            {[
              { key: "all", label: `All (${counts.all})` },
              { key: "new", label: `Incoming (${counts.new})` },
              { key: "preparing", label: `Preparing (${counts.preparing})` },
              { key: "ready", label: `Ready (${counts.ready})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                  statusFilter === tab.key
                    ? "bg-[#234a38] text-white"
                    : "text-[#5c6659] hover:text-[#20291f]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      {filteredTickets.length ? (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredTickets.map((ticket) => {
            const pStyle = PRIORITY_STYLE[ticket.priority] || PRIORITY_STYLE.normal;
            const elapsed = formatElapsedMinutes(ticket.createdAt, nowMs);
            const ageMins = Math.floor(
              Math.max(0, nowMs - new Date(ticket.createdAt).getTime()) / 60000,
            );
            const isDelayed =
              ticket.status !== "ready" &&
              ageMins >= Number(activeTenant.settings.notifications?.kotDelayAlertMins || 15);

            return (
              <article
                key={ticket.id}
                className={`flex flex-col justify-between rounded-2xl border border-[#e6ebe2] border-t-4 ${pStyle.border} bg-white p-5 shadow-sm`}
              >
                <div>
                  {/* Ticket Header */}
                  <div className="flex items-start justify-between gap-2 border-b border-[#edf0e9] pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-black text-[#20291f]">
                          {ticket.id}
                        </span>
                        <StatusBadge tone={pStyle.badge}>{pStyle.label}</StatusBadge>
                        {ticket.isAddon && (
                          <StatusBadge tone="purple">Add-on</StatusBadge>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#3d4c3e]">
                        {ticket.orderNumber} · {ticket.tableLabel}
                      </p>
                      <p className="text-[11px] font-semibold text-[#899283]">
                        Station: {ticket.station}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge tone={TICKET_STATUS_TONE[ticket.status] || "neutral"}>
                        {ticket.status.toUpperCase()}
                      </StatusBadge>
                      <p
                        className={`mt-1.5 font-mono text-xs font-black ${
                          isDelayed ? "text-red-600" : "text-[#234a38]"
                        }`}
                      >
                        ⏱ {elapsed}
                      </p>
                    </div>
                  </div>

                  {/* Items List */}
                  <ul className="my-4 space-y-2.5">
                    {ticket.items.map((item, idx) => (
                      <li
                        key={`${item.name}-${idx}`}
                        className="flex items-start gap-3 rounded-xl bg-[#fafbf8] px-3 py-2.5"
                      >
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#234a38] text-xs font-black text-white">
                          {item.qty}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold text-[#20291f]">
                            {item.name}
                          </p>
                          {item.notes && (
                            <p className="mt-0.5 text-xs font-semibold text-[#cf5b32]">
                              Note: {item.notes}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>

                  {ticket.instructions && (
                    <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-900">
                      Chef Note: {ticket.instructions}
                    </div>
                  )}
                </div>

                {/* Large Touch Action Buttons */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-[#edf0e9] pt-3">
                  {ticket.status === "new" && (
                    <button
                      type="button"
                      onClick={() => updateKotStatus(ticket.id, "preparing")}
                      className="col-span-2 rounded-xl bg-[#ef794d] py-3.5 text-sm font-extrabold text-white transition hover:bg-[#df6840]"
                    >
                      Start Preparing
                    </button>
                  )}
                  {ticket.status === "preparing" && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateKotStatus(ticket.id, "new")}
                        className="rounded-xl border border-[#dce2d8] bg-white py-3 text-xs font-bold text-[#687365] hover:bg-[#f4f6f1]"
                      >
                        Back to New
                      </button>
                      <button
                        type="button"
                        onClick={() => updateKotStatus(ticket.id, "ready")}
                        className="rounded-xl bg-[#234a38] py-3 text-sm font-extrabold text-white transition hover:bg-[#193c2c]"
                      >
                        Mark Ready ✓
                      </button>
                    </>
                  )}
                  {ticket.status === "ready" && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateKotStatus(ticket.id, "preparing")}
                        className="rounded-xl border border-[#dce2d8] bg-white py-3 text-xs font-bold text-[#687365] hover:bg-[#f4f6f1]"
                      >
                        Re-fire
                      </button>
                      {ticket.isAddon ? (
                        <p className="flex items-center justify-center rounded-xl bg-emerald-50 px-2 py-3 text-center text-xs font-bold text-emerald-800">
                          Add-on ready to serve
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(ticket.orderId, "completed")}
                          className="rounded-xl bg-emerald-700 py-3 text-xs font-extrabold text-white hover:bg-emerald-800"
                        >
                          Served & Complete
                        </button>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <EmptyState
          title="Kitchen queue is clear"
          description="Incoming orders from POS & Delivery will appear here automatically."
        />
      )}
    </div>
  );
}
