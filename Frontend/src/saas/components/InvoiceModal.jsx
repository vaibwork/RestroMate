import { useRestaurant } from "../context/useRestaurant";
import { CloseIcon, PrinterIcon } from "./Icons";
import { formatDateTime } from "../utils/formatters";

export function InvoiceModal({ order, onClose }) {
  const { activeTenant, formatMoney } = useRestaurant();

  if (!order) return null;

  const { settings } = activeTenant;

  return (
    <div
      className="saas-print-overlay fixed inset-0 z-50 flex items-center justify-center bg-[#16231d]/50 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="saas-print-sheet flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#e6ebe2] bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Simulated tax invoice"
      >
        <div className="saas-no-print flex items-center justify-between border-b border-[#edf0e9] px-6 py-4">
          <span className="rounded-full bg-[#edf4eb] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#234a38]">
            Simulated Invoice Preview
          </span>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full bg-[#f5f7f2] text-[#687365] hover:bg-[#e8ede4]"
            aria-label="Close invoice"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <div className="saas-scroll flex-1 overflow-y-auto px-6 py-6 text-sm text-[#20291f]">
          <div className="border-b border-dashed border-[#dce2d8] pb-4 text-center">
            <p className="text-lg font-black tracking-tight">{activeTenant.name}</p>
            <p className="mt-0.5 text-xs text-[#687365]">{settings.address}</p>
            <p className="mt-0.5 text-xs text-[#687365]">
              Tel: {settings.phone} · Tax ID: {settings.gstin}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-y-1.5 border-b border-dashed border-[#dce2d8] py-3 text-xs">
            <span className="text-[#758071]">Invoice #</span>
            <span className="text-right font-bold">
              {settings.invoicePrefix}-{order.orderNumber}
            </span>
            <span className="text-[#758071]">Date & Time</span>
            <span className="text-right font-medium">{formatDateTime(order.createdAt)}</span>
            <span className="text-[#758071]">Order Type</span>
            <span className="text-right font-semibold">
              {order.type} ({order.tableName})
            </span>
            <span className="text-[#758071]">Guest</span>
            <span className="text-right font-semibold">{order.customerName || "Walk-in Guest"}</span>
            <span className="text-[#758071]">Payment</span>
            <span className="text-right font-semibold">
              {order.paymentMethod} · {order.paymentStatus}
            </span>
          </div>

          <div className="border-b border-dashed border-[#dce2d8] py-3">
            <div className="mb-2 flex justify-between text-[11px] font-bold uppercase tracking-wider text-[#899283]">
              <span>Item</span>
              <span>Amount</span>
            </div>
            <div className="space-y-2">
              {order.items.map((item, idx) => (
                <div key={`${item.name}-${idx}`} className="flex justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#20291f]">
                      {item.qty} × {item.name}
                    </p>
                    {item.notes && (
                      <p className="text-[11px] italic text-[#899283]">Note: {item.notes}</p>
                    )}
                  </div>
                  <span className="shrink-0 font-bold">
                    {formatMoney(item.price * item.qty)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 py-3 text-xs">
            <div className="flex justify-between text-[#687365]">
              <span>Subtotal</span>
              <span className="font-semibold">{formatMoney(order.subtotal)}</span>
            </div>
            {Number(order.discountAmount) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>
                  Discount {order.couponCode ? `(${order.couponCode})` : ""}
                </span>
                <span className="font-semibold">-{formatMoney(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#687365]">
              <span>Tax ({order.taxRate ?? settings.taxRate}%)</span>
              <span className="font-semibold">{formatMoney(order.taxAmount)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-[#e8ece4] pt-2.5 text-base font-black">
              <span>Grand Total</span>
              <span>{formatMoney(order.total)}</span>
            </div>
          </div>

          {order.notes && (
            <p className="mt-2 rounded-xl bg-[#f7f8f4] px-3 py-2 text-xs text-[#687365]">
              <span className="font-bold">Special Instructions:</span> {order.notes}
            </p>
          )}

          <p className="mt-4 text-center text-[11px] text-[#899283]">
            {settings.invoiceFooter}
          </p>
        </div>

        <div className="saas-no-print flex gap-3 border-t border-[#edf0e9] bg-[#fafbf8] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-[#dce2d8] bg-white px-4 py-2.5 text-xs font-bold text-[#53634d] transition hover:bg-[#f4f6f1]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#234a38] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#193c2c]"
          >
            <PrinterIcon className="size-4" />
            Print Invoice
          </button>
        </div>
      </div>
    </div>
  );
}
