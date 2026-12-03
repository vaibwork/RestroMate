import { useEffect } from "react";
import { CloseIcon } from "./Icons";

const TONE_MAP = {
  green: "bg-[#edf4eb] text-[#234a38] border-[#d6e7d1]",
  coral: "bg-[#fff0e8] text-[#cf5b32] border-[#f9d7c8]",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  blue: "bg-[#eef2fa] text-[#436091] border-[#d7e1f4]",
  purple: "bg-[#f5eff9] text-[#7a5491] border-[#e5d8f0]",
  red: "bg-red-50 text-red-700 border-red-200",
  neutral: "bg-[#f3f5f0] text-[#5c6659] border-[#e2e7de]",
};

export function StatusBadge({ children, tone = "neutral", dot = false, className = "" }) {
  const styles = TONE_MAP[tone] || TONE_MAP.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${styles} ${className}`}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function VegIndicator({ isVeg = true }) {
  return (
    <span
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
      className={`inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] bg-white ${
        isVeg ? "border-emerald-600" : "border-rose-600"
      }`}
    >
      <span
        className={`size-2 rounded-full ${isVeg ? "bg-emerald-600" : "bg-rose-600"}`}
      />
    </span>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  trend,
  trendPositive = true,
  icon,
  tone = "bg-[#edf4eb] text-[#234a38]",
}) {
  return (
    <article className="rounded-2xl border border-[#e8ece4] bg-white p-5 shadow-[0_1px_2px_rgba(32,41,31,0.03)] transition hover:border-[#d8e0d3]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#7d8779]">
            {label}
          </p>
          <p className="mt-2.5 truncate text-2xl font-black tracking-tight text-[#20291f] sm:text-[26px]">
            {value}
          </p>
        </div>
        {icon && (
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}
          >
            {icon}
          </span>
        )}
      </div>
      {(subtext || trend) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {trend && (
            <span
              className={`rounded-full px-2 py-0.5 font-bold ${
                trendPositive
                  ? "bg-[#edf4eb] text-[#234a38]"
                  : "bg-[#fff0e8] text-[#cf5b32]"
              }`}
            >
              {trend}
            </span>
          )}
          {subtext && <span className="text-[#899283]">{subtext}</span>}
        </div>
      )}
    </article>
  );
}

export function PageHeader({ title, subtitle, actions, badge }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-black tracking-tight text-[#20291f] sm:text-3xl">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="mt-1 text-sm text-[#687365]">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, footer, maxWidth = "max-w-lg" }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16231d]/45 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-3xl border border-[#e6ebe2] bg-white shadow-2xl ${maxWidth}`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#edf0e9] px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#20291f]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#758071]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f5f7f2] text-[#687365] transition hover:bg-[#e8ede4] hover:text-[#20291f]"
            aria-label="Close modal"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
        <div className="saas-scroll flex-1 overflow-y-auto px-6 py-5">
          {children}
        </div>
        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[#edf0e9] bg-[#fafbf8] px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#d8e0d3] bg-white/80 px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-[#f3f6ef] text-[#234a38]">
          {icon}
        </div>
      )}
      <p className="text-base font-extrabold text-[#20291f]">{title}</p>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[#758071]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts?.length) return null;
  return (
    <div
      className="saas-no-print fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneStyles =
          toast.type === "error"
            ? "border-red-200 bg-red-50 text-red-900"
            : toast.type === "warning"
            ? "border-amber-200 bg-amber-50 text-amber-900"
            : "border-[#d4e5cf] bg-[#234a38] text-white";

        return (
          <div
            key={toast.id}
            className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 shadow-xl transition ${toneStyles}`}
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 text-xs opacity-90">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="shrink-0 rounded-lg p-1 opacity-75 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <CloseIcon className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
