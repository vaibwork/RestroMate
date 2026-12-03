import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  DonutBreakdownChart,
  InteractiveBarChart,
  RevenueAreaChart,
} from "../components/Charts";
import {
  CheckCircleIcon,
  OrdersIcon,
  PosIcon,
  ReportsIcon,
  TablesIcon,
} from "../components/Icons";
import { InvoiceModal } from "../components/InvoiceModal";
import { PageHeader, StatCard, StatusBadge } from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { formatDateTime } from "../utils/formatters";

const ORDER_STATUS_TONE = {
  new: "coral",
  preparing: "amber",
  ready: "blue",
  completed: "green",
  cancelled: "red",
};

export function DashboardPage() {
  const { activeTenant, formatMoney } = useRestaurant();
  const [chartRange, setChartRange] = useState("daily");
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const metrics = useMemo(() => {
    const validOrders = activeTenant.orders.filter((o) => o.status !== "cancelled");
    const liveOrdersValue = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const baselineDaily = activeTenant.analytics.daily.reduce(
      (sum, d) => sum + Number(d.value || 0),
      0,
    );
    const totalSales = baselineDaily + liveOrdersValue;
    const totalOrders =
      activeTenant.analytics.daily.reduce((sum, d) => sum + Number(d.orders || 0), 0) +
      validOrders.length;
    const aov = totalOrders > 0 ? totalSales / totalOrders : 0;
    const pendingOrders = activeTenant.orders.filter((o) =>
      ["new", "preparing", "ready"].includes(o.status),
    ).length;
    const completedOrders = activeTenant.orders.filter(
      (o) => o.status === "completed",
    ).length;

    const allTables = activeTenant.diningAreas.flatMap((a) => a.tables);
    const occupiedTables = allTables.filter((t) => t.status === "occupied").length;

    // Popular food items derived from orders + menu bestsellers
    const itemCountMap = {};
    activeTenant.orders.forEach((ord) => {
      if (ord.status === "cancelled") return;
      ord.items.forEach((it) => {
        if (!itemCountMap[it.name]) {
          itemCountMap[it.name] = { label: it.name, value: 0, qty: 0 };
        }
        itemCountMap[it.name].qty += Number(it.qty || 1);
        itemCountMap[it.name].value += Number(it.price || 0) * Number(it.qty || 1);
      });
    });

    const popularItems = Object.values(itemCountMap)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5)
      .map((entry) => ({
        label: entry.label,
        value: entry.value,
        meta: `${entry.qty} sold`,
      }));

    // Order type breakdown
    const typeCounts = { "Dine-in": 0, Takeaway: 0, Delivery: 0 };
    activeTenant.orders.forEach((o) => {
      if (o.status === "cancelled") return;
      typeCounts[o.type] = (typeCounts[o.type] || 0) + Number(o.total || 0);
    });

    const orderTypeSegments = [
      { label: "Dine-in", value: Math.max(typeCounts["Dine-in"], 1), color: "#234a38" },
      { label: "Delivery", value: Math.max(typeCounts.Delivery, 1), color: "#ef794d" },
      { label: "Takeaway", value: Math.max(typeCounts.Takeaway, 1), color: "#5f8575" },
    ];

    return {
      totalSales,
      totalOrders,
      aov,
      pendingOrders,
      completedOrders,
      occupiedTables,
      totalTables: allTables.length,
      popularItems,
      orderTypeSegments,
    };
  }, [activeTenant]);

  const activeSeries = activeTenant.analytics[chartRange] || activeTenant.analytics.daily;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Restaurant Overview"
        subtitle={`${activeTenant.name} · ${activeTenant.tagline}`}
        badge={<StatusBadge tone="green" dot>Live Shift Active</StatusBadge>}
        actions={
          <>
            <Link
              to="/tables"
              className="inline-flex items-center gap-2 rounded-full border border-[#dce2d8] bg-white px-4 py-2.5 text-xs font-bold text-[#3d4c3e] transition hover:border-[#234a38] hover:text-[#234a38]"
            >
              <TablesIcon className="size-4" />
              Floor ({metrics.occupiedTables}/{metrics.totalTables})
            </Link>
            <Link
              to="/pos"
              className="inline-flex items-center gap-2 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#193c2c]"
            >
              <PosIcon className="size-4" />
              Open POS & Billing
            </Link>
          </>
        }
      />

      {/* Primary KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Today's Total Sales"
          value={formatMoney(metrics.totalSales)}
          trend="+14.2%"
          subtext="vs yesterday"
          icon={<ReportsIcon className="size-5" />}
        />
        <StatCard
          label="Total Orders"
          value={metrics.totalOrders}
          trend="+8 orders"
          subtext="across all channels"
          icon={<OrdersIcon className="size-5" />}
          tone="bg-[#fff0e8] text-[#ef794d]"
        />
        <StatCard
          label="Average Order Value"
          value={formatMoney(metrics.aov)}
          trend="+4.8%"
          subtext="per bill"
          icon={<PosIcon className="size-5" />}
          tone="bg-[#eef2fa] text-[#436091]"
        />
        <StatCard
          label="Pending Orders"
          value={metrics.pendingOrders}
          subtext="In kitchen / ready to serve"
          icon={<TablesIcon className="size-5" />}
          tone="bg-amber-50 text-amber-700"
        />
        <StatCard
          label="Completed Orders"
          value={metrics.completedOrders}
          subtext="Settled & closed today"
          icon={<CheckCircleIcon className="size-5" />}
          tone="bg-[#edf4eb] text-[#234a38]"
        />
      </section>

      {/* Revenue Chart + Order Type Distribution */}
      <section className="grid gap-6 lg:grid-cols-3">
        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#20291f]">
                Revenue Overview & Sales Trend
              </h2>
              <p className="text-xs text-[#758071]">
                Hover over any point to inspect period revenue and order volume
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-[#e6ebe2] bg-[#fafbf8] p-1">
              {[
                { key: "daily", label: "Today" },
                { key: "weekly", label: "7 Days" },
                { key: "monthly", label: "Monthly" },
                { key: "yearly", label: "Yearly" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setChartRange(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    chartRange === tab.key
                      ? "bg-[#234a38] text-white"
                      : "text-[#687365] hover:text-[#20291f]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <RevenueAreaChart
            data={activeSeries}
            formatValue={(v) => formatMoney(v, { compact: true })}
          />
        </article>

        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5">
          <div className="mb-4">
            <h2 className="text-base font-extrabold text-[#20291f]">
              Order Type Distribution
            </h2>
            <p className="text-xs text-[#758071]">
              Revenue split across Dine-in, Delivery & Takeaway
            </p>
          </div>
          <DonutBreakdownChart
            segments={metrics.orderTypeSegments}
            centerLabel="Channels"
            centerValue="3 Active"
            formatValue={(v) => formatMoney(v, { compact: true })}
          />
        </article>
      </section>

      {/* Popular Items + Recent Transactions + Activity */}
      <section className="grid gap-6 lg:grid-cols-3">
        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#20291f]">
                Popular Food Items
              </h2>
              <p className="text-xs text-[#758071]">Top dishes by order revenue</p>
            </div>
            <Link
              to="/menu"
              className="text-xs font-bold text-[#234a38] hover:underline"
            >
              Menu →
            </Link>
          </div>
          <InteractiveBarChart
            data={metrics.popularItems}
            formatValue={(v) => formatMoney(v)}
          />
        </article>

        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#20291f]">
                Recent Transactions
              </h2>
              <p className="text-xs text-[#758071]">Click an order to view bill</p>
            </div>
            <Link
              to="/orders"
              className="text-xs font-bold text-[#234a38] hover:underline"
            >
              All orders →
            </Link>
          </div>
          <div className="space-y-2.5">
            {activeTenant.orders.slice(0, 5).map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#edf0e9] bg-[#fafbf8] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#20291f]">
                      {ord.orderNumber}
                    </span>
                    <StatusBadge tone={ORDER_STATUS_TONE[ord.status] || "neutral"}>
                      {ord.status}
                    </StatusBadge>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[#758071]">
                    {ord.type} · {ord.customerName} · {ord.paymentMethod}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-[#20291f]">
                    {formatMoney(ord.total)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(ord)}
                    className="mt-0.5 text-[11px] font-bold text-[#ef794d] hover:underline"
                  >
                    Invoice
                  </button>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#20291f]">
                Recent Activity
              </h2>
              <p className="text-xs text-[#758071]">Live restaurant operational feed</p>
            </div>
            <Link
              to="/kot"
              className="text-xs font-bold text-[#234a38] hover:underline"
            >
              Kitchen →
            </Link>
          </div>
          <div className="space-y-3">
            {activeTenant.activityFeed.slice(0, 6).map((act) => (
              <div key={act.id} className="flex items-start gap-3">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#ef794d]" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#20291f]">{act.text}</p>
                  <p className="mt-0.5 text-[11px] text-[#899283]">{act.time}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-[#e9ece5] bg-[#f7f8f4] p-3 text-xs">
            <p className="font-bold text-[#234a38]">
              Last updated: {formatDateTime(new Date().toISOString())}
            </p>
            <p className="mt-0.5 text-[#758071]">
              Low-stock items:{" "}
              <span className="font-bold text-[#cf5b32]">
                {activeTenant.inventory.filter((i) => i.stock <= i.minStock).length} alerts
              </span>
            </p>
          </div>
        </article>
      </section>

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  );
}
