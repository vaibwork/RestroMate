import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { signOutDemo } from "../../demoAuth";
import {
  BellIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  CustomersIcon,
  DashboardIcon,
  ExpensesIcon,
  InventoryIcon,
  KotIcon,
  MenuHamburgerIcon,
  MenuIcon,
  OffersIcon,
  OrdersIcon,
  PosIcon,
  ReportsIcon,
  SearchIcon,
  SettingsIcon,
  SidebarToggleIcon,
  StaffIcon,
  StoreIcon,
  SuppliersIcon,
  TablesIcon,
} from "../components/Icons";
import { ToastContainer } from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";
import "../styles/saas.css";

const NAV_MODULES = [
  { path: "/dashboard", label: "Dashboard", icon: DashboardIcon, group: "Core Operations" },
  { path: "/pos", label: "POS & Billing", icon: PosIcon, group: "Core Operations" },
  { path: "/orders", label: "Orders", icon: OrdersIcon, group: "Core Operations" },
  { path: "/kot", label: "KOT / Kitchen Display", icon: KotIcon, group: "Core Operations" },
  { path: "/menu", label: "Menu Management", icon: MenuIcon, group: "Floor & Catalog" },
  { path: "/tables", label: "Table Management", icon: TablesIcon, group: "Floor & Catalog" },
  { path: "/inventory", label: "Inventory Management", icon: InventoryIcon, group: "Supply & CRM" },
  { path: "/suppliers", label: "Purchase & Suppliers", icon: SuppliersIcon, group: "Supply & CRM" },
  { path: "/customers", label: "Customer Management", icon: CustomersIcon, group: "Supply & CRM" },
  { path: "/staff", label: "Staff Management", icon: StaffIcon, group: "Supply & CRM" },
  { path: "/offers", label: "Offers & Discounts", icon: OffersIcon, group: "Finance & Admin" },
  { path: "/reports", label: "Reports & Analytics", icon: ReportsIcon, group: "Finance & Admin" },
  { path: "/expenses", label: "Expenses", icon: ExpensesIcon, group: "Finance & Admin" },
  { path: "/settings", label: "Settings", icon: SettingsIcon, group: "Finance & Admin" },
];

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    activeTenant,
    tenantsList,
    currency,
    switchTenant,
    globalSearch,
    setGlobalSearch,
    toasts,
    dismissToast,
    markAllNotificationsRead,
    resetDemoData,
  } = useRestaurant();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tenantOpen, setTenantOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const dropdownAreaRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownAreaRef.current && !dropdownAreaRef.current.contains(e.target)) {
        setTenantOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const currentModule =
    NAV_MODULES.find((m) => m.path === location.pathname) || NAV_MODULES[0];

  const unreadNotifications = activeTenant.notifications.filter((n) => n.unread).length;
  const activeOrdersBadge = activeTenant.orders.filter((o) =>
    ["new", "preparing", "ready"].includes(o.status),
  ).length;
  const activeKotBadge = activeTenant.kotTickets.filter((k) => k.status !== "ready").length;
  const lowStockBadge = activeTenant.inventory.filter(
    (i) => i.stock <= i.minStock,
  ).length;

  function getBadgeCount(path) {
    if (path === "/orders" && activeOrdersBadge > 0) return activeOrdersBadge;
    if (path === "/kot" && activeKotBadge > 0) return activeKotBadge;
    if (path === "/inventory" && lowStockBadge > 0) return lowStockBadge;
    return null;
  }

  function handleSignOut() {
    signOutDemo();
    navigate("/login");
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (!globalSearch.trim()) return;
    if (location.pathname === "/dashboard") {
      navigate("/orders");
    }
  }

  const renderNavContent = (isCollapsedView) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#edf0e9] px-4">
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 overflow-hidden"
          aria-label="RestroMate Dashboard"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#234a38] text-base font-black text-white">
            R
          </span>
          {!isCollapsedView && (
            <div className="min-w-0">
              <span className="block truncate text-base font-extrabold tracking-tight text-[#20291f]">
                RestroMate<span className="text-[#ef794d]">.</span>
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#899283]">
                Restaurant SaaS
              </span>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden size-8 place-items-center rounded-lg text-[#687365] transition hover:bg-[#f4f6f1] hover:text-[#20291f] lg:grid"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <SidebarToggleIcon className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="grid size-8 place-items-center rounded-lg text-[#687365] hover:bg-[#f4f6f1] lg:hidden"
          aria-label="Close navigation"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      {!isCollapsedView && (
        <div className="border-b border-[#edf0e9] px-4 py-3">
          <div className="rounded-xl bg-[#f7f8f4] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-extrabold text-[#20291f]">
                {activeTenant.name}
              </p>
              <span className="rounded-full bg-[#edf4eb] px-2 py-0.5 text-[10px] font-bold text-[#234a38]">
                {currency}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-[#758071]">
              {activeTenant.location}
            </p>
          </div>
        </div>
      )}

      <nav
        className="saas-scroll flex-1 space-y-1 overflow-y-auto px-3 py-4"
        aria-label="Restaurant modules"
      >
        {NAV_MODULES.map((item) => {
          const Icon = item.icon;
          const badge = getBadgeCount(item.path);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              title={isCollapsedView ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? "bg-[#234a38] text-white shadow-sm shadow-[#234a38]/15"
                    : "text-[#5c6659] hover:bg-[#f3f6ef] hover:text-[#20291f]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={`size-[18px] shrink-0 ${
                        isActive ? "text-white" : "text-[#687365] group-hover:text-[#234a38]"
                      }`}
                    />
                    {!isCollapsedView && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </span>
                  {!isCollapsedView && badge !== null && (
                    <span
                      className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : item.path === "/inventory"
                          ? "bg-[#fff0e8] text-[#cf5b32]"
                          : "bg-[#edf4eb] text-[#234a38]"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {!isCollapsedView && (
        <div className="border-t border-[#edf0e9] p-3">
          <Link
            to="/floor-classic"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-2.5 text-xs font-bold text-[#53634d] transition hover:border-[#234a38]/30 hover:bg-[#edf4eb] hover:text-[#234a38]"
          >
            <span>Classic Floor View</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f8f4] text-[#20291f] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`saas-no-print hidden shrink-0 border-r border-[#e8ece4] bg-white transition-all duration-200 lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? "w-[76px]" : "w-[264px]"
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="saas-no-print fixed inset-0 z-50 flex bg-[#16231d]/45 backdrop-blur-[1px] lg:hidden"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="h-full w-72 border-r border-[#e8ece4] bg-white shadow-2xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          ref={dropdownAreaRef}
          className="saas-no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#e8ece4] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8"
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#e6ebe2] text-[#53634d] hover:bg-[#f4f6f1] lg:hidden"
              aria-label="Open navigation menu"
            >
              <MenuHamburgerIcon className="size-5" />
            </button>

            {/* Tenant / Restaurant Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setTenantOpen((v) => !v);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-1.5 text-left transition hover:border-[#234a38]/40"
                aria-expanded={tenantOpen}
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#edf4eb] text-[#234a38]">
                  <StoreIcon className="size-4" />
                </span>
                <div className="hidden min-w-0 sm:block">
                  <p className="max-w-[170px] truncate text-xs font-extrabold text-[#20291f]">
                    {activeTenant.name}
                  </p>
                  <p className="text-[10px] font-semibold text-[#899283]">
                    {activeTenant.plan} · {currency}
                  </p>
                </div>
                <ChevronDownIcon className="size-3.5 text-[#758071]" />
              </button>

              {tenantOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-[#e6ebe2] bg-white p-2 shadow-xl">
                  <p className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#899283]">
                    Switch Restaurant Tenant
                  </p>
                  <div className="space-y-1">
                    {tenantsList.map((tenant) => {
                      const isCurrent = tenant.id === activeTenant.id;
                      return (
                        <button
                          key={tenant.id}
                          type="button"
                          onClick={() => {
                            switchTenant(tenant.id);
                            setTenantOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                            isCurrent
                              ? "bg-[#edf4eb] text-[#234a38]"
                              : "hover:bg-[#f7f8f4]"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold">
                              {tenant.name}
                            </p>
                            <p className="truncate text-[11px] text-[#758071]">
                              {tenant.location}
                            </p>
                          </div>
                          <span className="ml-2 shrink-0 rounded-full border border-[#dce3d7] bg-white px-2 py-0.5 text-[10px] font-bold text-[#20291f]">
                            {tenant.settings.currency}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Global Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex md:w-64 lg:w-80"
            >
              <div className="relative w-full">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#899283]" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search orders, dishes, guests..."
                  className="w-full rounded-xl border border-[#e6ebe2] bg-[#fafbf8] py-2 pl-9 pr-3 text-xs font-medium text-[#20291f] outline-none transition placeholder:text-[#99a193] focus:border-[#234a38] focus:bg-white"
                />
              </div>
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/pos"
              className="hidden items-center gap-1.5 rounded-full bg-[#ef794d] px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-[#ef794d]/20 transition hover:bg-[#df6840] sm:inline-flex"
            >
              <PosIcon className="size-3.5" />
              New Bill
            </Link>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setTenantOpen(false);
                  setProfileOpen(false);
                }}
                className="relative grid size-9 place-items-center rounded-xl border border-[#e6ebe2] bg-white text-[#53634d] transition hover:bg-[#f4f6f1]"
                aria-label="Notifications"
              >
                <BellIcon className="size-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-[#ef794d] text-[10px] font-bold text-white">
                    {unreadNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#e6ebe2] bg-white p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <p className="text-xs font-extrabold text-[#20291f]">
                      Notifications
                    </p>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-bold text-[#234a38] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {activeTenant.notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-2.5 text-xs ${
                          n.unread
                            ? "border-[#dce8d7] bg-[#f7faf5]"
                            : "border-[#edf0e9] bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#20291f]">{n.title}</span>
                          <span className="text-[10px] text-[#899283]">{n.time}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#687365]">{n.message}</p>
                      </div>
                    ))}
                    {activeTenant.notifications.length === 0 && (
                      <p className="py-6 text-center text-xs text-[#899283]">
                        All caught up!
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setTenantOpen(false);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-[#e6ebe2] bg-white px-2.5 py-1.5 transition hover:border-[#234a38]/40"
              >
                <span className="grid size-7 place-items-center rounded-lg bg-[#234a38] text-xs font-black text-white">
                  AV
                </span>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-extrabold leading-none text-[#20291f]">
                    Alex Verma
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-[#899283]">
                    Restaurant Owner
                  </p>
                </div>
                <ChevronDownIcon className="size-3.5 text-[#758071]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#e6ebe2] bg-white p-2 shadow-xl">
                  <div className="border-b border-[#edf0e9] px-3 py-2">
                    <p className="text-xs font-extrabold text-[#20291f]">Alex Verma</p>
                    <p className="text-[11px] text-[#758071]">owner@restromate.com</p>
                  </div>
                  <div className="mt-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/settings");
                      }}
                      className="flex w-full items-center rounded-xl px-3 py-2 text-xs font-semibold text-[#3d4c3e] hover:bg-[#f4f6f1]"
                    >
                      Restaurant Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/floor-classic");
                      }}
                      className="flex w-full items-center rounded-xl px-3 py-2 text-xs font-semibold text-[#3d4c3e] hover:bg-[#f4f6f1]"
                    >
                      Classic Floor View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        resetDemoData();
                      }}
                      className="flex w-full items-center rounded-xl px-3 py-2 text-xs font-semibold text-[#3d4c3e] hover:bg-[#f4f6f1]"
                    >
                      Reset Demo Data
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center rounded-xl px-3 py-2 text-xs font-bold text-[#cf5b32] hover:bg-[#fff0e8]"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Breadcrumb Bar */}
        <div className="saas-no-print border-b border-[#edf0e9] bg-white/60 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
              <Link
                to="/dashboard"
                className="font-semibold text-[#758071] hover:text-[#234a38]"
              >
                {activeTenant.name}
              </Link>
              <ChevronRightIcon className="size-3.5 text-[#99a193]" />
              <span className="font-semibold text-[#758071]">
                {currentModule.group}
              </span>
              <ChevronRightIcon className="size-3.5 text-[#99a193]" />
              <span className="font-extrabold text-[#20291f]">
                {currentModule.label}
              </span>
            </nav>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf4eb] px-2.5 py-0.5 text-[10px] font-bold text-[#234a38]">
              <span className="size-1.5 rounded-full bg-emerald-600" />
              Frontend Demo Mode · Local Persistence
            </span>
          </div>
        </div>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
