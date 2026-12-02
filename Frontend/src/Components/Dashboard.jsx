import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOutDemo } from "../demoAuth";

const initialAreas = [
  {
    id: "indoor",
    name: "Indoor",
    icon: "⌂",
    tables: [
      { id: "in-1", name: "Table 01", capacity: 2, status: "occupied", items: [{ name: "Truffle mushroom pasta", quantity: 1, price: 18 }, { name: "Sparkling water", quantity: 2, price: 4 }] },
      { id: "in-2", name: "Table 02", capacity: 4, status: "occupied", items: [{ name: "Roast chicken", quantity: 2, price: 24 }, { name: "Garden salad", quantity: 1, price: 12 }] },
      { id: "in-3", name: "Table 03", capacity: 4, status: "free", items: [] },
      { id: "in-4", name: "Table 04", capacity: 6, status: "free", items: [] },
    ],
  },
  { id: "outdoor", name: "Outdoor", icon: "☀", tables: [{ id: "out-1", name: "Patio 1", capacity: 2, status: "occupied", items: [{ name: "Avocado toast", quantity: 1, price: 14 }] }, { id: "out-2", name: "Patio 2", capacity: 4, status: "free", items: [] }] },
  { id: "rooftop", name: "Rooftop", icon: "⌃", tables: [{ id: "roof-1", name: "Skyline 1", capacity: 4, status: "occupied", items: [{ name: "Grilled salmon", quantity: 2, price: 28 }] }, { id: "roof-2", name: "Skyline 2", capacity: 6, status: "free", items: [] }] },
  { id: "vip", name: "VIP", icon: "✦", tables: [{ id: "vip-1", name: "The Garden Room", capacity: 8, status: "free", items: [] }] },
  { id: "garden", name: "Garden", icon: "❀", tables: [{ id: "garden-1", name: "Rose Table", capacity: 4, status: "free", items: [] }, { id: "garden-2", name: "Olive Table", capacity: 6, status: "free", items: [] }] },
  { id: "poolside", name: "Poolside", icon: "≈", tables: [{ id: "pool-1", name: "Cabana 1", capacity: 2, status: "free", items: [] }, { id: "pool-2", name: "Cabana 2", capacity: 4, status: "free", items: [] }] },
];

const inventory = [
  { name: "Fresh produce", detail: "Tomatoes, greens, herbs", stock: "24 items", state: "In stock", icon: "🥬" },
  { name: "Dairy & cheese", detail: "Milk, cream, cheese", stock: "12 items", state: "In stock", icon: "🧀" },
  { name: "Pantry essentials", detail: "Pasta, grains, spices", stock: "3 running low", state: "Low stock", icon: "🫙" },
];

function formatCurrency(amount) {
  return `$${amount.toFixed(2)}`;
}

function Dashboard() {
  const navigate = useNavigate();
  const [areas, setAreas] = useState(initialAreas);
  const [activeAreaId, setActiveAreaId] = useState("indoor");
  const [showTableForm, setShowTableForm] = useState(false);
  const [tableName, setTableName] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [selectedBill, setSelectedBill] = useState(null);
  const activeArea = areas.find((area) => area.id === activeAreaId);
  const allTables = areas.flatMap((area) => area.tables);
  const occupiedCount = allTables.filter((table) => table.status === "occupied").length;
  const openCount = allTables.length - occupiedCount;

  function addTable(event) {
    event.preventDefault();
    const name = tableName.trim();
    if (!name) return;

    setAreas((currentAreas) =>
      currentAreas.map((area) =>
        area.id === activeAreaId
          ? {
              ...area,
              tables: [
                ...area.tables,
                {
                  id: `${activeAreaId}-${Date.now()}`,
                  name,
                  capacity: Number(capacity),
                  status: "free",
                  items: [],
                },
              ],
            }
          : area,
      ),
    );
    setTableName("");
    setShowTableForm(false);
  }

  function handleSignOut() {
    signOutDemo();
    navigate("/login");
  }

  return (
    <main className="min-h-screen bg-[#f7f8f4] text-[#20291f] lg:grid lg:grid-cols-[292px_minmax(0,1fr)]">
      <aside className="border-b border-[#e8ebe4] bg-white px-5 py-5 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-5 lg:py-7">
        <div className="flex items-center justify-between">
          <a href="/dashboard" className="flex items-center gap-3" aria-label="RestroMate dashboard">
            <span className="grid size-10 place-items-center rounded-xl bg-[#234a38] text-lg font-black text-white">R</span>
            <span className="text-lg font-extrabold tracking-tight">RestroMate<span className="text-[#ef794d]">.</span></span>
          </a>
          <span className="rounded-full bg-[#edf4eb] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#52714e]">Owner</span>
        </div>

        <div className="mt-8">
          <p className="mb-3 px-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#99a193]">Dining areas</p>
          <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-1" aria-label="Dining areas">
            {areas.map((area) => (
              <button
                key={area.id}
                type="button"
                onClick={() => setActiveAreaId(area.id)}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                  activeAreaId === area.id
                    ? "bg-[#edf4eb] text-[#234a38]"
                    : "text-[#687365] hover:bg-[#f7f8f4] hover:text-[#20291f]"
                }`}
                aria-current={activeAreaId === area.id ? "page" : undefined}
              >
                <span className="flex items-center gap-3">
                  <span className="grid size-7 place-items-center rounded-lg bg-white text-base shadow-sm">{area.icon}</span>
                  {area.name}
                </span>
                <span className="text-xs text-[#99a193]">{area.tables.length}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-7 border-t border-[#edf0e9] pt-6">
          <div className="mb-3 flex items-center justify-between px-2">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#99a193]">Tables · {activeArea.name}</p>
            <button
              type="button"
              onClick={() => setShowTableForm((shown) => !shown)}
              className="grid size-7 place-items-center rounded-lg bg-[#234a38] text-lg leading-none text-white transition hover:bg-[#193c2c]"
              aria-label={showTableForm ? "Cancel adding table" : "Add table"}
            >
              {showTableForm ? "−" : "+"}
            </button>
          </div>
          {showTableForm && (
            <form onSubmit={addTable} className="mb-4 rounded-2xl bg-[#f7f8f4] p-3">
              <label htmlFor="table-name" className="mb-1.5 block text-xs font-bold text-[#53634d]">Table name or number</label>
              <input
                id="table-name"
                value={tableName}
                onChange={(event) => setTableName(event.target.value)}
                placeholder="e.g. Window 1"
                required
                className="w-full rounded-lg border border-[#e1e6dc] bg-white px-3 py-2 text-sm outline-none focus:border-[#52714e]"
              />
              <label htmlFor="table-capacity" className="mb-1.5 mt-3 block text-xs font-bold text-[#53634d]">Seating capacity</label>
              <select
                id="table-capacity"
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
                className="w-full rounded-lg border border-[#e1e6dc] bg-white px-3 py-2 text-sm outline-none focus:border-[#52714e]"
              >
                {[2, 4, 6, 8, 10, 12].map((seats) => (
                  <option key={seats} value={seats}>{seats} seats</option>
                ))}
              </select>
              <button type="submit" className="mt-3 w-full rounded-lg bg-[#234a38] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#193c2c]">Add table to {activeArea.name}</button>
            </form>
          )}
          <div className="space-y-1">
            {activeArea.tables.map((table) => (
              <div key={table.id} className="flex items-center justify-between rounded-xl px-3 py-2.5">
                <div>
                  <p className="text-sm font-semibold">{table.name}</p>
                  <p className="mt-0.5 text-xs text-[#99a193]">{table.capacity} seats</p>
                </div>
                <span className={`size-2 rounded-full ${table.status === "occupied" ? "bg-[#ef794d]" : "bg-[#8bb581]"}`} title={table.status} />
              </div>
            ))}
            {activeArea.tables.length === 0 && <p className="px-3 py-3 text-xs text-[#99a193]">No tables yet. Add your first table above.</p>}
          </div>
        </div>

        <div className="mt-7 rounded-2xl bg-[#f7f8f4] p-4">
          <p className="text-xs font-bold text-[#53634d]">Need a hand?</p>
          <p className="mt-1 text-xs leading-5 text-[#899283]">Your restaurant overview is ready whenever you are.</p>
        </div>
      </aside>

      <section className="min-w-0 px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#899283]">Saturday, November 28, 2026</p>
            <p className="mt-1 text-sm font-bold">Good evening, Alex <span aria-hidden="true">✦</span></p>
          </div>
          <button type="button" onClick={handleSignOut} className="rounded-full border border-[#e3e7df] bg-white px-4 py-2 text-xs font-bold text-[#687365] transition hover:border-[#234a38] hover:text-[#234a38]">Sign out</button>
        </header>

        <div className="mt-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-[#ef794d]">Restaurant overview</p>
            <h1 className="mt-1 text-3xl font-black tracking-[-0.04em] sm:text-4xl">Your floor, at a glance.</h1>
            <p className="mt-2 text-sm text-[#899283]">Here’s what’s happening across your restaurant today.</p>
          </div>
          <button type="button" onClick={() => setShowTableForm(true)} className="rounded-full bg-[#234a38] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#234a38]/10 transition hover:-translate-y-0.5 hover:bg-[#193c2c]">＋ Add a table</button>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total tables", value: allTables.length, note: "Across all dining areas", icon: "▦", tone: "bg-[#edf4eb] text-[#52714e]" },
            { label: "Currently seated", value: occupiedCount, note: "Tables with active orders", icon: "◉", tone: "bg-[#fff0e8] text-[#df754f]" },
            { label: "Available now", value: openCount, note: "Ready for your guests", icon: "✓", tone: "bg-[#eef2fa] text-[#627aa6]" },
            { label: "Inventory items", value: "39", note: "3 items running low", icon: "♧", tone: "bg-[#f5eff9] text-[#9370a5]" },
          ].map((stat) => (
            <article key={stat.label} className="rounded-2xl border border-[#e9ece5] bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#758071]">{stat.label}</p>
                <span className={`grid size-9 place-items-center rounded-xl text-lg ${stat.tone}`}>{stat.icon}</span>
              </div>
              <p className="mt-4 text-3xl font-black tracking-tight">{stat.value}</p>
              <p className="mt-1 text-xs text-[#99a193]">{stat.note}</p>
            </article>
          ))}
        </div>

        <section className="mt-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#99a193]">Live floor</p>
              <h2 className="mt-1 text-xl font-extrabold">{activeArea.name} <span className="text-sm font-medium text-[#99a193]">· {activeArea.tables.length} tables</span></h2>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-[#899283]">
              <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#8bb581]" /> Available</span>
              <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#ef794d]" /> Seated</span>
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {activeArea.tables.map((table) => {
              const total = table.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
              return (
                <article key={table.id} className="rounded-2xl border border-[#e9ece5] bg-white p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-extrabold">{table.name}</h3>
                      <p className="mt-1 text-xs text-[#99a193]">{table.capacity}-seater · {table.status === "occupied" ? "Guest dining" : "Ready for guests"}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${table.status === "occupied" ? "bg-[#fff0e8] text-[#df754f]" : "bg-[#edf4eb] text-[#52714e]"}`}>
                      {table.status === "occupied" ? "Seated" : "Available"}
                    </span>
                  </div>
                  {table.items.length ? (
                    <div className="mt-5 border-t border-[#edf0e9] pt-3">
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#99a193]">Current order</p>
                      {table.items.map((item) => (
                        <div key={item.name} className="flex justify-between gap-3 py-1 text-xs">
                          <span className="text-[#687365]">{item.quantity} × {item.name}</span>
                          <span className="font-semibold">{formatCurrency(item.price * item.quantity)}</span>
                        </div>
                      ))}
                      <div className="mt-2 flex items-center justify-between border-t border-dashed border-[#e5e9e1] pt-3">
                        <span className="text-xs font-bold">Order total</span>
                        <span className="text-sm font-extrabold">{formatCurrency(total)}</span>
                      </div>
                      <button type="button" onClick={() => setSelectedBill({ ...table, area: activeArea.name, total })} className="mt-4 w-full rounded-xl border border-[#234a38]/20 px-3 py-2.5 text-xs font-bold text-[#234a38] transition hover:bg-[#edf4eb]">Generate bill <span aria-hidden="true">↗</span></button>
                    </div>
                  ) : (
                    <div className="mt-5 flex min-h-28 items-center justify-center rounded-xl bg-[#f7f8f4] text-xs font-medium text-[#99a193]">No active order</div>
                  )}
                </article>
              );
            })}
            {activeArea.tables.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#d9dfd4] bg-white p-8 text-center sm:col-span-2 xl:col-span-3">
                <p className="font-bold">This area is ready for its first table.</p>
                <p className="mt-1 text-sm text-[#899283]">Use “Add a table” to set a custom name and seating capacity.</p>
              </div>
            )}
          </div>
        </section>

        <section className="mb-8 mt-9">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#99a193]">Kitchen check</p>
              <h2 className="mt-1 text-xl font-extrabold">Inventory at a glance</h2>
            </div>
            <span className="text-xs font-semibold text-[#899283]">Updated just now</span>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {inventory.map((item) => (
              <article key={item.name} className="flex items-center gap-3 rounded-2xl border border-[#e9ece5] bg-white p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#f7f8f4] text-xl">{item.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{item.name}</p>
                  <p className="mt-0.5 truncate text-xs text-[#99a193]">{item.detail}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold">{item.stock}</p>
                  <p className={`mt-1 text-[10px] font-bold ${item.state === "Low stock" ? "text-[#df754f]" : "text-[#6b9464]"}`}>{item.state}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>

      {selectedBill && (
        <div className="bill-print-overlay fixed inset-0 z-50 grid place-items-center bg-[#16231d]/45 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedBill(null);
        }}>
          <section className="bill-print-content w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8" role="dialog" aria-modal="true" aria-labelledby="bill-title">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ef794d]">{selectedBill.area} · {selectedBill.name}</p>
                <h2 id="bill-title" className="mt-2 text-2xl font-black">Guest bill</h2>
              </div>
              <button type="button" onClick={() => setSelectedBill(null)} className="grid size-9 place-items-center rounded-full bg-[#f7f8f4] text-lg text-[#687365]" aria-label="Close bill">×</button>
            </div>
            <div className="my-6 border-y border-dashed border-[#e3e7df] py-4">
              {selectedBill.items.map((item) => (
                <div key={item.name} className="flex justify-between gap-3 py-2 text-sm">
                  <span className="text-[#687365]">{item.quantity} × {item.name}</span>
                  <span className="font-semibold">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="mt-3 flex justify-between border-t border-[#edf0e9] pt-4 text-base font-extrabold">
                <span>Total due</span><span>{formatCurrency(selectedBill.total)}</span>
              </div>
            </div>
            <p className="mb-5 text-xs leading-5 text-[#99a193]">Thank you for dining with us. We hope to see you again soon!</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setSelectedBill(null)} className="flex-1 rounded-full border border-[#e3e7df] px-4 py-3 text-sm font-bold text-[#687365]">Close</button>
              <button type="button" onClick={() => window.print()} className="flex-1 rounded-full bg-[#234a38] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#193c2c]">Print bill</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default Dashboard;
