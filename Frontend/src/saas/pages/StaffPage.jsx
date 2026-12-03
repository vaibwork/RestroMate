import { useState } from "react";
import { PlusIcon } from "../components/Icons";
import {
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";

const ROLES = ["Owner", "Manager", "Chef", "Cashier", "Waiter"];
const PERMISSION_MODULES = [
  { key: "pos", label: "POS Billing" },
  { key: "orders", label: "Orders" },
  { key: "kot", label: "Kitchen KOT" },
  { key: "menu", label: "Menu Edit" },
  { key: "tables", label: "Tables" },
  { key: "inventory", label: "Inventory" },
  { key: "reports", label: "Reports" },
  { key: "settings", label: "Settings" },
];

export function StaffPage() {
  const {
    activeTenant,
    formatMoney,
    saveStaffMember,
    toggleStaffAttendance,
    toggleRolePermission,
  } = useRestaurant();

  const [tab, setTab] = useState("directory"); // directory | permissions
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    id: "",
    name: "",
    role: "Waiter",
    phone: "",
    shift: "Morning (9AM-6PM)",
    attendance: "Present",
    salary: "",
  });

  const presentCount = activeTenant.staff.filter(
    (s) => s.attendance === "Present",
  ).length;

  function openAdd() {
    setForm({
      id: "",
      name: "",
      role: "Waiter",
      phone: "",
      shift: "Morning (9AM-6PM)",
      attendance: "Present",
      salary: "20000",
    });
    setModalOpen(true);
  }

  function openEdit(member) {
    setForm({
      id: member.id,
      name: member.name,
      role: member.role,
      phone: member.phone,
      shift: member.shift,
      attendance: member.attendance,
      salary: String(member.salary || 0),
    });
    setModalOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    const existing = activeTenant.staff.find((s) => s.id === form.id);
    saveStaffMember({
      ...(existing || {}),
      id: form.id || undefined,
      name: form.name.trim(),
      role: form.role,
      phone: form.phone.trim(),
      shift: form.shift,
      attendance: form.attendance,
      salary: Number(form.salary) || 0,
    });
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        subtitle="Employee roster, shift schedules, attendance, and role-based access control UI"
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#234a38] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#193c2c]"
          >
            <PlusIcon className="size-4" />
            Add Employee
          </button>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Team" value={activeTenant.staff.length} subtext="Registered staff members" />
        <StatCard label="On Shift Today" value={presentCount} subtext="Marked present" tone="bg-[#edf4eb] text-[#234a38]" />
        <StatCard label="On Leave" value={activeTenant.staff.length - presentCount} subtext="Off-duty today" tone="bg-[#fff0e8] text-[#ef794d]" />
        <StatCard label="Monthly Payroll" value={formatMoney(activeTenant.staff.reduce((s, m) => s + Number(m.salary || 0), 0))} subtext="Active salaried staff" tone="bg-[#eef2fa] text-[#436091]" />
      </section>

      <div className="inline-flex rounded-xl border border-[#e6ebe2] bg-white p-1">
        <button
          type="button"
          onClick={() => setTab("directory")}
          className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
            tab === "directory" ? "bg-[#234a38] text-white" : "text-[#5c6659]"
          }`}
        >
          Employee Directory & Shifts
        </button>
        <button
          type="button"
          onClick={() => setTab("permissions")}
          className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
            tab === "permissions" ? "bg-[#234a38] text-white" : "text-[#5c6659]"
          }`}
        >
          Role-Based Permissions Matrix
        </button>
      </div>

      {tab === "directory" ? (
        <div className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white">
          <div className="saas-scroll overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#edf0e9] bg-[#fafbf8] text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-4 py-3.5">Job Role</th>
                  <th className="px-4 py-3.5">Assigned Shift</th>
                  <th className="px-4 py-3.5">Attendance</th>
                  <th className="px-4 py-3.5">Recent Activity</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0e9]">
                {activeTenant.staff.map((member) => (
                  <tr key={member.id} className="hover:bg-[#fafbf8]">
                    <td className="px-5 py-3.5">
                      <p className="font-extrabold text-[#20291f]">{member.name}</p>
                      <p className="text-[11px] text-[#899283]">{member.phone}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge tone={member.role === "Owner" ? "purple" : "neutral"}>
                        {member.role}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#3d4c3e]">
                      {member.shift}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleStaffAttendance(member.id)}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                          member.attendance === "Present"
                            ? "bg-[#edf4eb] text-[#234a38]"
                            : "bg-[#fff0e8] text-[#cf5b32]"
                        }`}
                      >
                        {member.attendance}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-[#687365]">{member.lastActivity}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(member)}
                        className="rounded-lg border border-[#dce2d8] px-3 py-1.5 text-[11px] font-bold text-[#3d4c3e] hover:bg-[#f4f6f1]"
                      >
                        Edit Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e8ece4] bg-white p-5">
          <div className="mb-4">
            <h2 className="text-base font-extrabold text-[#20291f]">
              Role-Based Access Control (Frontend Simulation)
            </h2>
            <p className="text-xs text-[#758071]">
              Toggle module permissions per job role; saved automatically to this restaurant&apos;s settings.
            </p>
          </div>
          <div className="saas-scroll overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#edf0e9] bg-[#fafbf8] text-[11px] font-extrabold uppercase tracking-wider text-[#758071]">
                  <th className="px-4 py-3">Role</th>
                  {PERMISSION_MODULES.map((m) => (
                    <th key={m.key} className="px-3 py-3 text-center">
                      {m.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0e9]">
                {ROLES.map((role) => {
                  const perms = activeTenant.settings.rolePermissions?.[role] || {};
                  return (
                    <tr key={role} className="hover:bg-[#fafbf8]">
                      <td className="px-4 py-3 font-extrabold text-[#20291f]">{role}</td>
                      {PERMISSION_MODULES.map((m) => (
                        <td key={m.key} className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={Boolean(perms[m.key])}
                            disabled={role === "Owner"}
                            onChange={() => toggleRolePermission(role, m.key)}
                            className="size-4 cursor-pointer accent-[#234a38] disabled:opacity-60"
                            aria-label={`${role} ${m.label}`}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Employee Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Employee Profile" : "Add New Employee"}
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
              form="staff-form"
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white"
            >
              Save Employee
            </button>
          </>
        }
      >
        <form id="staff-form" onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none focus:border-[#234a38]"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Job Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Phone *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">
                Monthly Salary ({activeTenant.settings.currency})
              </label>
              <input
                type="number"
                min="0"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Shift</label>
              <select
                value={form.shift}
                onChange={(e) => setForm({ ...form, shift: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                <option>Morning (9AM-6PM)</option>
                <option>Evening (2PM-11PM)</option>
                <option>Split (11AM-11PM)</option>
                <option>Full Day</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold text-[#53634d]">Attendance</label>
              <select
                value={form.attendance}
                onChange={(e) => setForm({ ...form, attendance: e.target.value })}
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 outline-none"
              >
                <option>Present</option>
                <option>On Leave</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
