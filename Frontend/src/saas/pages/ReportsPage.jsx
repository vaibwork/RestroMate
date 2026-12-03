import { useMemo, useState } from "react";
import {
  DonutBreakdownChart,
  InteractiveBarChart,
  RevenueAreaChart,
} from "../components/Charts";
import { DownloadIcon, PrinterIcon } from "../components/Icons";
import { PageHeader, StatCard } from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { downloadCsv } from "../utils/formatters";

const PAYMENT_COLORS = {
  UPI: "#234a38",
  Card: "#ef794d",
  Cash: "#5f8575",
  Wallet: "#88a47c",
};

export function ReportsPage() {
  const { activeTenant, formatMoney, pushToast } = useRestaurant();
  const [period, setPeriod] = useState("weekly"); // daily | weekly | monthly | yearly

  const series = activeTenant.analytics[period] || activeTenant.analytics.weekly;

  const summary = useMemo(() => {
    const periodRevenue = series.reduce((s, p) => s + Number(p.value || 0), 0);
    const periodOrders = series.reduce((s, p) => s + Number(p.orders || 0), 0);
    const taxRate = Number(activeTenant.settings.taxRate || 5);
    const taxableSales = periodRevenue / (1 + taxRate / 100);
    const taxCollected = periodRevenue - taxableSales;

    const totalExpensesRecorded = activeTenant.expenses.reduce(
      (s, e) => s + Number(e.amount || 0),
      0,
    );
    const estimatedCogs = taxableSales * 0.34;
    const periodExpenseScale =
      period === "daily" ? 0.12 : period === "weekly" ? 0.5 : period === "monthly" ? 1 : 12;
    const operatingExpenses = totalExpensesRecorded * periodExpenseScale;
    const netProfit = taxableSales - estimatedCogs - operatingExpenses;

    // Category-wise & Bestselling from orders + menu
    const categorySalesMap = {};
    const productSalesMap = {};
    const menuLookup = {};
    activeTenant.menuItems.forEach((m) => {
      menuLookup[m.id] = m;
    });

    activeTenant.orders.forEach((ord) => {
      if (ord.status === "cancelled") return;
      ord.items.forEach((it) => {
        const lineTotal = Number(it.price || 0) * Number(it.qty || 1);
        const cat = menuLookup[it.itemId]?.category || "Specials";
        categorySalesMap[cat] = (categorySalesMap[cat] || 0) + lineTotal;

        if (!productSalesMap[it.name]) {
          productSalesMap[it.name] = { label: it.name, value: 0, qty: 0 };
        }
        productSalesMap[it.name].value += lineTotal;
        productSalesMap[it.name].qty += Number(it.qty || 1);
      });
    });

    const categorySales = Object.entries(categorySalesMap)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);

    const bestsellers = Object.values(productSalesMap)
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
      .map((p) => ({ label: p.label, value: p.value, meta: `${p.qty} units` }));

    const paymentMap = {};
    activeTenant.orders.forEach((ord) => {
      if (ord.status === "cancelled") return;
      const key = ord.paymentMethod || "UPI";
      paymentMap[key] = (paymentMap[key] || 0) + Number(ord.total || 0);
    });
    const paymentSegments = Object.entries(paymentMap).map(([label, value]) => ({
      label,
      value,
      color: PAYMENT_COLORS[label] || "#7d8c7a",
    }));

    return {
      periodRevenue,
      periodOrders,
      taxRate,
      taxableSales,
      taxCollected,
      estimatedCogs,
      operatingExpenses,
      netProfit,
      categorySales,
      bestsellers,
      paymentSegments,
    };
  }, [series, activeTenant, period]);

  function handleExportCsv() {
    downloadCsv(
      `${activeTenant.name.toLowerCase().replace(/\s+/g, "-")}-${period}-report.csv`,
      ["Period", "Revenue", "Orders"],
      series.map((pt) => [pt.label, pt.value, pt.orders]),
    );
    pushToast("Report exported", `Downloaded ${period} sales CSV.`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Sales trends, category performance, tax summary, payment split, and profit overview"
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="saas-no-print inline-flex items-center gap-1.5 rounded-full border border-[#dce2d8] bg-white px-4 py-2.5 text-xs font-bold text-[#3d4c3e] hover:border-[#234a38]"
            >
              <DownloadIcon className="size-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="saas-no-print inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
            >
              <PrinterIcon className="size-4" />
              Print Report
            </button>
          </>
        }
      />

      {/* Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8ece4] bg-white p-4">
        <div className="inline-flex rounded-xl border border-[#e6ebe2] bg-[#fafbf8] p-1">
          {[
            { key: "daily", label: "Daily Sales" },
            { key: "weekly", label: "Weekly Sales" },
            { key: "monthly", label: "Monthly Sales" },
            { key: "yearly", label: "Yearly Sales" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setPeriod(tab.key)}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                period === tab.key
                  ? "bg-[#234a38] text-white"
                  : "text-[#5c6659] hover:text-[#20291f]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <p className="text-xs font-semibold text-[#758071]">
          Currency: <strong className="text-[#20291f]">{activeTenant.settings.currency}</strong> · Tax ID:{" "}
          <strong className="text-[#20291f]">{activeTenant.settings.gstin}</strong>
        </p>
      </div>

      {/* Executive KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Gross Revenue"
          value={formatMoney(summary.periodRevenue)}
          subtext={`${summary.periodOrders} orders in ${period} window`}
        />
        <StatCard
          label="Tax Collected"
          value={formatMoney(summary.taxCollected)}
          subtext={`@ ${summary.taxRate}% configured rate`}
          tone="bg-[#eef2fa] text-[#436091]"
        />
        <StatCard
          label="Est. Food Cost + OpEx"
          value={formatMoney(summary.estimatedCogs + summary.operatingExpenses)}
          subtext="34% COGS + logged expenses"
          tone="bg-[#fff0e8] text-[#ef794d]"
        />
        <StatCard
          label="Estimated Net Profit"
          value={formatMoney(summary.netProfit)}
          trend={summary.netProfit >= 0 ? "Profitable" : "Loss"}
          trendPositive={summary.netProfit >= 0}
          subtext="Simulated margin overview"
          tone="bg-[#edf4eb] text-[#234a38]"
        />
      </section>

      {/* Revenue & Order Trends */}
      <section className="grid gap-6 lg:grid-cols-3">
        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5 lg:col-span-2">
          <h2 className="text-base font-extrabold text-[#20291f]">
            Revenue & Order Trends ({period.charAt(0).toUpperCase() + period.slice(1)})
          </h2>
          <p className="mb-4 text-xs text-[#758071]">
            Interactive trend curve across selected reporting intervals
          </p>
          <RevenueAreaChart
            data={series}
            formatValue={(v) => formatMoney(v, { compact: true })}
          />
        </article>

        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5">
          <h2 className="text-base font-extrabold text-[#20291f]">
            Payment Method Breakdown
          </h2>
          <p className="mb-4 text-xs text-[#758071]">
            Share of settled & active order volume
          </p>
          <DonutBreakdownChart
            segments={summary.paymentSegments}
            centerLabel="Payments"
            centerValue={activeTenant.settings.currency}
            formatValue={(v) => formatMoney(v, { compact: true })}
          />
        </article>
      </section>

      {/* Bestsellers & Category Sales */}
      <section className="grid gap-6 lg:grid-cols-2">
        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5">
          <h2 className="mb-1 text-base font-extrabold text-[#20291f]">
            Bestselling Products
          </h2>
          <p className="mb-4 text-xs text-[#758071]">Top dishes ranked by revenue</p>
          <InteractiveBarChart
            data={summary.bestsellers}
            formatValue={(v) => formatMoney(v)}
          />
        </article>

        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5">
          <h2 className="mb-1 text-base font-extrabold text-[#20291f]">
            Category-Wise Sales
          </h2>
          <p className="mb-4 text-xs text-[#758071]">Revenue contribution per menu category</p>
          <InteractiveBarChart
            data={summary.categorySales}
            formatValue={(v) => formatMoney(v)}
            barColor="#ef794d"
            highlightColor="#234a38"
          />
        </article>
      </section>

      {/* Tax & Profit Breakdown Table */}
      <section className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white p-5">
        <h2 className="text-base font-extrabold text-[#20291f]">
          Tax & Financial Summary ({period.toUpperCase()})
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-xl bg-[#fafbf8] p-4">
            <p className="font-bold text-[#758071]">Net Taxable Sales</p>
            <p className="mt-1 text-lg font-black text-[#20291f]">
              {formatMoney(summary.taxableSales)}
            </p>
          </div>
          <div className="rounded-xl bg-[#fafbf8] p-4">
            <p className="font-bold text-[#758071]">
              Tax Liability ({summary.taxRate}%)
            </p>
            <p className="mt-1 text-lg font-black text-[#436091]">
              {formatMoney(summary.taxCollected)}
            </p>
          </div>
          <div className="rounded-xl bg-[#fafbf8] p-4">
            <p className="font-bold text-[#758071]">Estimated COGS (34%)</p>
            <p className="mt-1 text-lg font-black text-[#cf5b32]">
              {formatMoney(summary.estimatedCogs)}
            </p>
          </div>
          <div className="rounded-xl bg-[#edf4eb] p-4">
            <p className="font-bold text-[#234a38]">Projected Operating Profit</p>
            <p className="mt-1 text-lg font-black text-[#234a38]">
              {formatMoney(summary.netProfit)}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
