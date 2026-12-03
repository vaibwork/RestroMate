import { useMemo, useState } from "react";
import { InteractiveBarChart } from "../components/Charts";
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

const EXPENSE_CATEGORIES = [
  "Ingredients",
  "Utilities",
  "Rent",
  "Packaging",
  "Marketing",
  "Maintenance",
  "Payroll",
];

export function ExpensesPage() {
  const { activeTenant, formatMoney, addExpense, deleteExpense } = useRestaurant();

  const [categoryFilter, setCategoryFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: "",
    category: "Ingredients",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    method: "UPI",
    notes: "",
  });

  const filteredExpenses = useMemo(() => {
    return activeTenant.expenses.filter((exp) => {
      if (categoryFilter !== "All" && exp.category !== categoryFilter) return false;
      if (fromDate && exp.date < fromDate) return false;
      if (toDate && exp.date > toDate) return false;
      return true;
    });
  }, [activeTenant.expenses, categoryFilter, fromDate, toDate]);

  const totalAmount = useMemo(
    () => filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [filteredExpenses],
  );

  const categoryBreakdown = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredExpenses]);

  function handleAdd(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.amount) return;
    addExpense({
      title: form.title.trim(),
      category: form.category,
      amount: Number(form.amount) || 0,
      date: form.date,
      method: form.method,
      notes: form.notes.trim(),
    });
    setForm({
      title: "",
      category: "Ingredients",
      amount: "",
      date: new Date().toISOString().slice(0, 10),
      method: "UPI",
      notes: "",
    });
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses Management"
        subtitle="Track operational outlays, vendor payments, utilities, and rent by date and category"
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
          >
            <PlusIcon className="size-4" />
            Add Expense
          </button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Filtered Expenses"
          value={formatMoney(totalAmount)}
          subtext={`${filteredExpenses.length} expense entries`}
          tone="bg-[#fff0e8] text-[#ef794d]"
        />
        <StatCard
          label="Top Expense Category"
          value={categoryBreakdown[0]?.label || "—"}
          subtext={
            categoryBreakdown[0]
              ? formatMoney(categoryBreakdown[0].value)
              : "No data"
          }
        />
        <StatCard
          label="Average Expense Entry"
          value={formatMoney(
            filteredExpenses.length ? totalAmount / filteredExpenses.length : 0,
          )}
          subtext="Per recorded voucher"
          tone="bg-[#edf4eb] text-[#234a38]"
        />
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#e8ece4] bg-white p-4 text-xs">
        <div className="flex flex-wrap gap-2">
          {["All", ...EXPENSE_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1.5 font-bold transition ${
                categoryFilter === cat
                  ? "bg-[#234a38] text-white"
                  : "bg-[#f3f6ef] text-[#5c6659] hover:bg-[#e6ede1]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-1.5 outline-none"
          />
          <span className="text-[#899283]">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-1.5 outline-none"
          />
          {(fromDate || toDate || categoryFilter !== "All") && (
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setCategoryFilter("All");
              }}
              className="rounded-xl border border-[#dce2d8] px-3 py-1.5 font-bold text-[#687365]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {filteredExpenses.length ? (
            <div className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white">
              <div className="saas-scroll overflow-x-auto">
                <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#edf0e9] bg-[#fafbf8] text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                      <th className="px-5 py-3.5">Expense Title</th>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5">Mode</th>
                      <th className="px-4 py-3.5">Amount</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf0e9]">
                    {filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-[#fafbf8]">
                        <td className="px-5 py-3.5">
                          <p className="font-extrabold text-[#20291f]">{exp.title}</p>
                          {exp.notes && (
                            <p className="text-[11px] text-[#899283]">{exp.notes}</p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge tone="neutral">{exp.category}</StatusBadge>
                        </td>
                        <td className="px-4 py-3.5 text-[#687365]">
                          {formatShortDate(exp.date)}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[#3d4c3e]">
                          {exp.method}
                        </td>
                        <td className="px-4 py-3.5 font-black text-[#cf5b32]">
                          {formatMoney(exp.amount)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => deleteExpense(exp.id)}
                            className="rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No expenses in range"
              description="Adjust your date filter or log a new expense entry."
            />
          )}
        </div>

        <article className="rounded-2xl border border-[#e8ece4] bg-white p-5">
          <h2 className="text-base font-extrabold text-[#20291f]">
            Spend by Category
          </h2>
          <p className="mb-4 text-xs text-[#758071]">
            Distribution across filtered records
          </p>
          {categoryBreakdown.length ? (
            <InteractiveBarChart
              data={categoryBreakdown}
              formatValue={(v) => formatMoney(v)}
              barColor="#ef794d"
            />
          ) : (
            <p className="py-8 text-center text-xs text-[#899283]">No chart data</p>
          )}
        </article>
      </div>

      {/* Add Expense Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Restaurant Expense"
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
              form="expense-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Save Expense
            </button>
          </>
        }
      >
        <form id="expense-form" onSubmit={handleAdd} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Fresh Vegetable Market Purchase"
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">
                Amount ({activeTenant.settings.currency}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Payment Method</label>
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                <option>UPI</option>
                <option>Cash</option>
                <option>Card</option>
                <option>Bank Transfer</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#53634d]">Notes</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Receipt reference or vendor details"
              className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
