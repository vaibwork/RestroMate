export const CURRENCY_CONFIG = {
  INR: {
    code: "INR",
    symbol: "₹",
    name: "Indian Rupee (₹)",
    locale: "en-IN",
  },
  USD: {
    code: "USD",
    symbol: "$",
    name: "US Dollar ($)",
    locale: "en-US",
  },
};

export function getCurrencySymbol(currencyCode = "INR") {
  return CURRENCY_CONFIG[currencyCode]?.symbol ?? "₹";
}

export function formatCurrency(amount, currencyCode = "INR", options = {}) {
  const numeric = Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  const config = CURRENCY_CONFIG[currencyCode] || CURRENCY_CONFIG.INR;
  const hasFraction = Math.abs(safeValue % 1) > 0.001;
  const {
    minimumFractionDigits = currencyCode === "INR" && !hasFraction ? 0 : 2,
    maximumFractionDigits = 2,
    compact = false,
  } = options;

  if (compact && Math.abs(safeValue) >= 1000) {
    if (currencyCode === "INR") {
      if (Math.abs(safeValue) >= 100000) {
        return `${config.symbol}${(safeValue / 100000).toFixed(1)}L`;
      }
      return `${config.symbol}${(safeValue / 1000).toFixed(1)}k`;
    }
    return `${config.symbol}${(safeValue / 1000).toFixed(1)}k`;
  }

  try {
    return new Intl.NumberFormat(config.locale, {
      style: "currency",
      currency: config.code,
      minimumFractionDigits,
      maximumFractionDigits,
    }).format(safeValue);
  } catch {
    return `${config.symbol}${safeValue.toFixed(maximumFractionDigits)}`;
  }
}

export function formatDateTime(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatShortDate(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatElapsedMinutes(isoString, nowMs = Date.now()) {
  const created = new Date(isoString).getTime();
  if (Number.isNaN(created)) return "0m";
  const diffSec = Math.max(0, Math.floor((nowMs - created) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function downloadCsv(filename, headers, rows) {
  const escapeCell = (val) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
