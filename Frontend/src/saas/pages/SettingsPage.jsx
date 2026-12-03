import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader, StatusBadge } from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import { CURRENCY_CONFIG } from "../utils/formatters";

const TABS = [
  { key: "profile", label: "Restaurant & Business" },
  { key: "billing", label: "Tax, Currency & Invoice" },
  { key: "operations", label: "Payments, Orders & Printers" },
  { key: "account", label: "Notifications, Roles & Account" },
];

export function SettingsPage() {
  const { activeTenant, updateSettings, resetDemoData, pushToast } = useRestaurant();
  return (
    <SettingsForm
      key={activeTenant.id}
      activeTenant={activeTenant}
      updateSettings={updateSettings}
      resetDemoData={resetDemoData}
      pushToast={pushToast}
    />
  );
}

function SettingsForm({ activeTenant, updateSettings, resetDemoData, pushToast }) {
  const [tab, setTab] = useState("profile");

  const [profile, setProfile] = useState({
    name: activeTenant.name,
    tagline: activeTenant.tagline,
    location: activeTenant.location,
  });

  const [settings, setSettings] = useState(activeTenant.settings);

  function handleSaveAll(e) {
    e.preventDefault();
    updateSettings(settings, profile);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Restaurant Settings"
        subtitle={`Configure outlet profile, currency (${settings.currency}), taxes, invoices, printers, and preferences`}
        badge={<StatusBadge tone="green">Tenant: {activeTenant.id}</StatusBadge>}
      />

      <div className="saas-scroll flex gap-2 overflow-x-auto rounded-2xl border border-[#e8ece4] bg-white p-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.key
                ? "bg-[#234a38] text-white"
                : "text-[#5c6659] hover:bg-[#f4f6f1]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSaveAll} className="space-y-6">
        {tab === "profile" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <article className="space-y-4 rounded-2xl border border-[#e8ece4] bg-white p-5 text-xs">
              <h2 className="text-base font-extrabold text-[#20291f]">
                Restaurant Profile & Information
              </h2>
              <div>
                <label className="mb-1 block font-bold text-[#53634d]">Restaurant Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 text-sm font-semibold outline-none focus:border-[#234a38]"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#53634d]">Tagline / Concept</label>
                <input
                  type="text"
                  value={profile.tagline}
                  onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                  className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#53634d]">City / Locality</label>
                  <input
                    type="text"
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#53634d]">Contact Phone</label>
                  <input
                    type="text"
                    value={settings.phone}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                    className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#53634d]">Business Email</label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
                />
              </div>
            </article>

            <article className="space-y-4 rounded-2xl border border-[#e8ece4] bg-white p-5 text-xs">
              <h2 className="text-base font-extrabold text-[#20291f]">
                Business & Registration Details
              </h2>
              <div>
                <label className="mb-1 block font-bold text-[#53634d]">Outlet Address</label>
                <textarea
                  rows={3}
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#53634d]">GSTIN / Tax Registration</label>
                  <input
                    type="text"
                    value={settings.gstin}
                    onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                    className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 font-mono outline-none focus:border-[#234a38]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#53634d]">FSSAI / Health Permit #</label>
                  <input
                    type="text"
                    value={settings.fssai}
                    onChange={(e) => setSettings({ ...settings, fssai: e.target.value })}
                    className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 font-mono outline-none focus:border-[#234a38]"
                  />
                </div>
              </div>
            </article>
          </section>
        )}

        {tab === "billing" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <article className="space-y-4 rounded-2xl border border-[#e8ece4] bg-white p-5 text-xs">
              <h2 className="text-base font-extrabold text-[#20291f]">
                Currency & Tax Settings
              </h2>
              <div>
                <label className="mb-1.5 block font-bold text-[#53634d]">
                  Restaurant Display Currency
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {Object.values(CURRENCY_CONFIG).map((curr) => (
                    <button
                      key={curr.code}
                      type="button"
                      onClick={() => setSettings({ ...settings, currency: curr.code })}
                      className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                        settings.currency === curr.code
                          ? "border-[#234a38] bg-[#edf4eb] text-[#234a38]"
                          : "border-[#e6ebe2] bg-white text-[#3d4c3e]"
                      }`}
                    >
                      <div>
                        <p className="font-extrabold">{curr.code}</p>
                        <p className="text-[11px] opacity-80">{curr.name}</p>
                      </div>
                      <span className="text-xl font-black">{curr.symbol}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#758071]">
                  All POS items, reports, invoices, and expenses dynamically format in the selected currency.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#53634d]">GST / Sales Tax (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="30"
                    value={settings.taxRate}
                    onChange={(e) =>
                      setSettings({ ...settings, taxRate: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#53634d]">Service Charge (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="20"
                    value={settings.serviceChargeRate}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        serviceChargeRate: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
                  />
                </div>
              </div>
            </article>

            <article className="space-y-4 rounded-2xl border border-[#e8ece4] bg-white p-5 text-xs">
              <h2 className="text-base font-extrabold text-[#20291f]">
                Invoice Settings
              </h2>
              <div>
                <label className="mb-1 block font-bold text-[#53634d]">Invoice Number Prefix</label>
                <input
                  type="text"
                  value={settings.invoicePrefix}
                  onChange={(e) =>
                    setSettings({ ...settings, invoicePrefix: e.target.value.toUpperCase() })
                  }
                  className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 font-mono uppercase outline-none focus:border-[#234a38]"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#53634d]">Invoice Footer Note</label>
                <textarea
                  rows={3}
                  value={settings.invoiceFooter}
                  onChange={(e) =>
                    setSettings({ ...settings, invoiceFooter: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2.5 outline-none focus:border-[#234a38]"
                />
              </div>
            </article>
          </section>
        )}

        {tab === "operations" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <article className="space-y-4 rounded-2xl border border-[#e8ece4] bg-white p-5 text-xs">
              <h2 className="text-base font-extrabold text-[#20291f]">
                Accepted Payment Methods & Order Settings
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {Object.entries(settings.paymentMethods).map(([method, enabled]) => (
                  <label
                    key={method}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e6ebe2] px-3.5 py-2.5 font-bold"
                  >
                    <span>{method}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() =>
                        setSettings({
                          ...settings,
                          paymentMethods: {
                            ...settings.paymentMethods,
                            [method]: !enabled,
                          },
                        })
                      }
                      className="size-4 accent-[#234a38]"
                    />
                  </label>
                ))}
              </div>

              <div className="space-y-2 border-t border-[#edf0e9] pt-3">
                <label className="flex items-center justify-between rounded-xl bg-[#fafbf8] px-3.5 py-2.5 font-semibold">
                  <span>Auto-accept online delivery orders</span>
                  <input
                    type="checkbox"
                    checked={settings.orderSettings.autoAcceptOnline}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        orderSettings: {
                          ...settings.orderSettings,
                          autoAcceptOnline: e.target.checked,
                        },
                      })
                    }
                    className="size-4 accent-[#234a38]"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl bg-[#fafbf8] px-3.5 py-2.5 font-semibold">
                  <span>Auto-dispatch KOT on POS checkout</span>
                  <input
                    type="checkbox"
                    checked={settings.orderSettings.autoPrintKot}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        orderSettings: {
                          ...settings.orderSettings,
                          autoPrintKot: e.target.checked,
                        },
                      })
                    }
                    className="size-4 accent-[#234a38]"
                  />
                </label>
                <div>
                  <label className="mb-1 block font-bold text-[#53634d]">
                    Default POS Order Mode
                  </label>
                  <select
                    value={settings.orderSettings.defaultOrderType}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        orderSettings: {
                          ...settings.orderSettings,
                          defaultOrderType: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
                  >
                    <option>Dine-in</option>
                    <option>Takeaway</option>
                    <option>Delivery</option>
                  </select>
                </div>
              </div>
            </article>

            <article className="space-y-4 rounded-2xl border border-[#e8ece4] bg-white p-5 text-xs">
              <h2 className="text-base font-extrabold text-[#20291f]">
                Thermal & KOT Printer Settings (UI)
              </h2>
              <div className="space-y-2.5">
                {settings.printers.map((pr) => (
                  <div
                    key={pr.id}
                    className="flex items-center justify-between rounded-xl border border-[#edf0e9] bg-[#fafbf8] p-3"
                  >
                    <div>
                      <p className="font-extrabold text-[#20291f]">{pr.name}</p>
                      <p className="text-[11px] text-[#758071]">
                        {pr.role} · {pr.paperSize} thermal roll
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge tone={pr.status === "Connected" ? "green" : "amber"}>
                        {pr.status}
                      </StatusBadge>
                      <button
                        type="button"
                        onClick={() =>
                          pushToast("Test print simulated", `Sent test receipt to ${pr.name}.`)
                        }
                        className="rounded-lg border border-[#dce2d8] bg-white px-2.5 py-1 text-[11px] font-bold text-[#234a38]"
                      >
                        Test
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>
        )}

        {tab === "account" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <article className="space-y-4 rounded-2xl border border-[#e8ece4] bg-white p-5 text-xs">
              <h2 className="text-base font-extrabold text-[#20291f]">
                Notification Preferences
              </h2>
              <label className="flex items-center justify-between rounded-xl bg-[#fafbf8] px-3.5 py-2.5 font-semibold">
                <span>Low-stock ingredient alerts</span>
                <input
                  type="checkbox"
                  checked={settings.notifications.lowStockAlerts}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      notifications: {
                        ...settings.notifications,
                        lowStockAlerts: e.target.checked,
                      },
                    })
                  }
                  className="size-4 accent-[#234a38]"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-[#fafbf8] px-3.5 py-2.5 font-semibold">
                <span>Play chime on new incoming order</span>
                <input
                  type="checkbox"
                  checked={settings.notifications.newOrderSound}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      notifications: {
                        ...settings.notifications,
                        newOrderSound: e.target.checked,
                      },
                    })
                  }
                  className="size-4 accent-[#234a38]"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-[#fafbf8] px-3.5 py-2.5 font-semibold">
                <span>Daily closing summary email</span>
                <input
                  type="checkbox"
                  checked={settings.notifications.dailySummaryEmail}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      notifications: {
                        ...settings.notifications,
                        dailySummaryEmail: e.target.checked,
                      },
                    })
                  }
                  className="size-4 accent-[#234a38]"
                />
              </label>
              <div>
                <label className="mb-1 block font-bold text-[#53634d]">
                  KOT Delay Warning Threshold (Minutes)
                </label>
                <input
                  type="number"
                  min="5"
                  max="60"
                  value={settings.notifications.kotDelayAlertMins}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      notifications: {
                        ...settings.notifications,
                        kotDelayAlertMins: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
                />
              </div>
            </article>

            <article className="space-y-4 rounded-2xl border border-[#e8ece4] bg-white p-5 text-xs">
              <h2 className="text-base font-extrabold text-[#20291f]">
                Staff Permissions & Demo Account
              </h2>
              <div className="rounded-xl bg-[#f7f8f4] p-4">
                <p className="font-bold text-[#20291f]">Role Access Matrix</p>
                <p className="mt-1 text-[#687365]">
                  Manage Owner, Manager, Chef, Cashier, and Waiter permissions inside Staff Management.
                </p>
                <Link
                  to="/staff"
                  className="mt-3 inline-block rounded-full bg-[#edf4eb] px-4 py-1.5 font-bold text-[#234a38] hover:bg-[#dfecd9]"
                >
                  Open Staff Permissions →
                </Link>
              </div>

              <div className="rounded-xl border border-[#f5c7b5] bg-[#fff5f0] p-4">
                <p className="font-bold text-[#9e3f1e]">Frontend Demo Persistence</p>
                <p className="mt-1 text-[#7a3f28]">
                  All changes are stored locally in browser <code>localStorage</code> with no live backend or payment gateway connected.
                </p>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="mt-3 rounded-full bg-[#ef794d] px-4 py-2 font-bold text-white hover:bg-[#df6840]"
                >
                  Reset All Demo Data
                </button>
              </div>
            </article>
          </section>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-full bg-[#234a38] px-7 py-3 text-xs font-extrabold text-white shadow-md shadow-[#234a38]/15 transition hover:bg-[#193c2c]"
          >
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
}
