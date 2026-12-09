import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CloseIcon,
  PlusIcon,
  PrinterIcon,
  SearchIcon,
} from "../components/Icons";
import { InvoiceModal } from "../components/InvoiceModal";
import {
  EmptyState,
  Modal,
  PageHeader,
  VegIndicator,
} from "../components/UIPrimitives";
import { useRestaurant } from "../context/useRestaurant";

export function PosPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const editOrderId = searchParams.get("edit");
  const {
    activeTenant,
    formatMoney,
    createOrderFromPos,
    updateOrderFromPos,
    posPrefillTableId,
    setPosPrefillTableId,
    pushToast,
  } = useRestaurant();
  const editingOrder =
    activeTenant.orders.find((order) => order.id === editOrderId) || null;
  const isEditableOrder = Boolean(
    editingOrder &&
      editingOrder.type === "Dine-in" &&
      editingOrder.tableId &&
      !["completed", "cancelled"].includes(editingOrder.status),
  );

  const [orderType, setOrderType] = useState(() =>
    editingOrder?.type || (posPrefillTableId
      ? "Dine-in"
      : activeTenant.settings.orderSettings.defaultOrderType || "Dine-in"),
  );
  const [selectedTableId, setSelectedTableId] = useState(
    () => editingOrder?.tableId || posPrefillTableId || "",
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    () => editingOrder?.customerId || "",
  );
  const [activeCategory, setActiveCategory] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [cart, setCart] = useState(() =>
    editingOrder
      ? editingOrder.items.map((item, index) => ({
          cartKey: `edit-${editingOrder.id}-${index}`,
          itemId: item.itemId,
          name: item.name,
          price: Number(item.price),
          qty: Number(item.qty || 1),
          originalQty: Number(item.qty || 1),
          isVeg:
            activeTenant.menuItems.find((menuItem) => menuItem.id === item.itemId)
              ?.isVeg ?? true,
          notes: item.notes || "",
        }))
      : [],
  );
  const [discountType, setDiscountType] = useState(() =>
    editingOrder?.discountAmount > 0 ? "fixed" : "none",
  );
  const [discountInput, setDiscountInput] = useState(() =>
    editingOrder?.discountAmount ? String(editingOrder.discountAmount) : "",
  );
  const [couponInput, setCouponInput] = useState(
    () => editingOrder?.couponCode || "",
  );
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [specialNotes, setSpecialNotes] = useState(
    () => editingOrder?.notes || "",
  );
  const [paymentMethod, setPaymentMethod] = useState(
    () => editingOrder?.paymentMethod || "UPI",
  );

  const [customizingItem, setCustomizingItem] = useState(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [itemNote, setItemNote] = useState("");

  const [generatedInvoice, setGeneratedInvoice] = useState(null);

  const allTables = useMemo(
    () =>
      activeTenant.diningAreas.flatMap((area) =>
        area.tables.map((t) => ({ ...t, areaName: area.name })),
      ),
    [activeTenant.diningAreas],
  );

  useEffect(() => {
    return () => {
      setPosPrefillTableId(null);
    };
  }, [setPosPrefillTableId]);

  const enabledPaymentMethods = useMemo(
    () =>
      Object.entries(activeTenant.settings.paymentMethods)
        .filter(([, isOn]) => isOn)
        .map(([name]) => name),
    [activeTenant.settings.paymentMethods],
  );

  const effectivePaymentMethod = enabledPaymentMethods.includes(paymentMethod)
    ? paymentMethod
    : enabledPaymentMethods[0] || "Cash";

  const filteredMenu = useMemo(() => {
    return activeTenant.menuItems.filter((item) => {
      if (activeCategory !== "All" && item.category !== activeCategory) return false;
      if (vegOnly && !item.isVeg) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTenant.menuItems, activeCategory, vegOnly, searchQuery]);

  function addItemDirectly(item, variant = null, addons = [], notes = "") {
    if (!item.available) {
      pushToast("Item unavailable", `${item.name} is currently out of stock.`, "warning");
      return;
    }

    const basePrice = Number(item.price) + (variant ? Number(variant.priceDelta) : 0);
    const addonsTotal = addons.reduce((s, a) => s + Number(a.price), 0);
    const unitPrice = Math.max(0, Number((basePrice + addonsTotal).toFixed(2)));
    const label = [
      item.name,
      variant && variant.name !== "Regular" && variant.name !== "Standard" ? `(${variant.name})` : "",
      addons.length ? `+ ${addons.map((a) => a.name).join(", ")}` : "",
    ]
      .filter(Boolean)
      .join(" ");

    const cartKey = `${item.id}-${variant?.name || "std"}-${addons.map((a) => a.name).join("+")}-${notes}`;

    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) => (c.cartKey === cartKey ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          cartKey,
          itemId: item.id,
          name: label,
          price: unitPrice,
          qty: 1,
          isVeg: item.isVeg,
          notes,
        },
      ];
    });
  }

  function handleCardClick(item) {
    if (!item.available) {
      pushToast("Out of stock", `${item.name} is marked unavailable in Menu.`, "warning");
      return;
    }
    const hasOptions = (item.variants?.length || 0) > 1 || (item.addons?.length || 0) > 0;
    if (hasOptions) {
      setCustomizingItem(item);
      setSelectedVariantIdx(0);
      setSelectedAddons([]);
      setItemNote("");
    } else {
      addItemDirectly(item, item.variants?.[0] || null, [], "");
    }
  }

  function confirmCustomizedItem() {
    if (!customizingItem) return;
    const variant = customizingItem.variants?.[selectedVariantIdx] || null;
    addItemDirectly(customizingItem, variant, selectedAddons, itemNote.trim());
    setCustomizingItem(null);
  }

  function updateCartQty(cartKey, delta) {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartKey === cartKey
            ? {
                ...c,
                qty: Math.max(Number(c.originalQty || 0), c.qty + delta),
              }
            : c,
        )
        .filter((c) => c.qty > 0),
    );
  }

  function removeCartItem(cartKey) {
    setCart((prev) =>
      prev.filter(
        (c) => c.cartKey !== cartKey || Number(c.originalQty || 0) > 0,
      ),
    );
  }

  function clearCart(force = false) {
    if (editingOrder && !force) return;
    setCart([]);
    setDiscountType("none");
    setDiscountInput("");
    setCouponInput("");
    setAppliedCoupon(null);
    setSpecialNotes("");
  }

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart],
  );

  const discountAmount = useMemo(() => {
    if (subtotal <= 0) return 0;
    if (appliedCoupon) {
      const val =
        appliedCoupon.type === "percentage"
          ? (subtotal * appliedCoupon.value) / 100
          : appliedCoupon.value;
      return Math.min(subtotal, Number(val.toFixed(2)));
    }
    const raw = Number(discountInput) || 0;
    if (raw <= 0 || discountType === "none") return 0;
    if (discountType === "percent") {
      return Math.min(subtotal, Number(((subtotal * Math.min(raw, 100)) / 100).toFixed(2)));
    }
    return Math.min(subtotal, Number(raw.toFixed(2)));
  }, [subtotal, appliedCoupon, discountType, discountInput]);

  const taxRate = Number(
    editingOrder?.taxRate ?? activeTenant.settings.taxRate ?? 0,
  );
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number(((taxableAmount * taxRate) / 100).toFixed(2));
  const grandTotal = Number((taxableAmount + taxAmount).toFixed(2));

  function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const found = activeTenant.offers.find(
      (o) => o.active && o.code.toUpperCase() === code,
    );
    if (!found) {
      pushToast("Invalid coupon", `No active offer found for "${code}".`, "warning");
      return;
    }
    if (subtotal < Number(found.minOrder || 0)) {
      pushToast(
        "Minimum order not met",
        `Add at least ${formatMoney(found.minOrder)} to use ${found.code}.`,
        "warning",
      );
      return;
    }
    setAppliedCoupon(found);
    setDiscountType("none");
    setDiscountInput("");
    pushToast("Coupon applied", `${found.code} (${found.title}) applied.`);
  }

  function handleCheckout(markPaid = true) {
    if (!cart.length) {
      pushToast("Cart is empty", "Add menu items before generating a bill.", "warning");
      return;
    }
    if (orderType === "Dine-in" && !selectedTableId) {
      pushToast("Select a table", "Choose a dining table for Dine-in orders.", "warning");
      return;
    }

    const tableObj = allTables.find((t) => t.id === selectedTableId);
    const customerObj = activeTenant.customers.find((c) => c.id === selectedCustomerId);

    const payload = {
      type: orderType,
      tableId: orderType === "Dine-in" ? tableObj?.id : null,
      tableName:
        orderType === "Dine-in"
          ? tableObj?.name
          : orderType === "Takeaway"
          ? "Counter Pickup"
          : "Direct Delivery",
      customerId: customerObj?.id || null,
      customerName: customerObj?.name || "Walk-in Guest",
      paymentMethod: effectivePaymentMethod,
      markPaid,
      notes: specialNotes.trim(),
      discountAmount,
      couponCode: appliedCoupon?.code || editingOrder?.couponCode || "",
      taxRate,
      subtotal: Number(subtotal.toFixed(2)),
      taxAmount,
      total: grandTotal,
      items: cart.map((c) => ({
        itemId: c.itemId,
        name: c.name,
        qty: c.qty,
        price: c.price,
        notes: c.notes,
      })),
    };

    const savedOrder = editingOrder
      ? updateOrderFromPos(editingOrder.id, payload)
      : createOrderFromPos(payload);
    if (!savedOrder) return;

    setGeneratedInvoice(savedOrder);
    clearCart(Boolean(editingOrder));
    setSelectedTableId("");
    if (editingOrder) setSearchParams({}, { replace: true });
  }

  if (editOrderId && !isEditableOrder) {
    return (
      <div className="space-y-5">
        <EmptyState
          title={editingOrder ? "Order is not available for add-ons" : "Order could not be found"}
          description="Return to Orders and choose an active dine-in order for an occupied table."
        />
        <button
          type="button"
          onClick={() => navigate("/orders")}
          className="rounded-full bg-[#234a38] px-4 py-2 text-xs font-bold text-white"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={editingOrder ? `Add Items · ${editingOrder.orderNumber}` : "POS & Billing Terminal"}
        subtitle={
          editingOrder
            ? "Existing items are preserved. Only newly added items will be sent to the kitchen."
            : "Fast touch-friendly billing with live KOT dispatch and simulated tax invoices"
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {editingOrder && (
              <button
                type="button"
                onClick={() => navigate("/orders")}
                className="rounded-full border border-[#dce2d8] bg-white px-4 py-2 text-xs font-bold text-[#687365]"
              >
                Cancel Add-on
              </button>
            )}
            <div className="inline-flex rounded-full border border-[#dce2d8] bg-white p-1">
              {["Dine-in", "Takeaway", "Delivery"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  disabled={Boolean(editingOrder)}
                  onClick={() => setOrderType(mode)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    orderType === mode
                      ? "bg-[#234a38] text-white"
                      : "text-[#687365] hover:text-[#20291f]"
                  } ${editingOrder ? "cursor-not-allowed opacity-70" : ""}`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.95fr]">
        {/* Left: Categories, Search & Product Grid */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-[#e8ece4] bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#899283]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search menu items by name or category..."
                  className="w-full rounded-xl border border-[#e6ebe2] bg-[#fafbf8] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#234a38] focus:bg-white"
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3.5 py-2.5 text-xs font-bold text-[#3d4c3e]">
                <input
                  type="checkbox"
                  checked={vegOnly}
                  onChange={(e) => setVegOnly(e.target.checked)}
                  className="accent-[#234a38]"
                />
                Veg Only
              </label>
            </div>

            <div className="saas-scroll mt-3 flex gap-2 overflow-x-auto pb-1">
              {["All", ...activeTenant.categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    activeCategory === cat
                      ? "bg-[#234a38] text-white"
                      : "bg-[#f3f6ef] text-[#5c6659] hover:bg-[#e7ede2]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredMenu.length ? (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMenu.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleCardClick(item)}
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-white text-left transition ${
                    item.available
                      ? "border-[#e8ece4] hover:-translate-y-0.5 hover:border-[#234a38]/40 hover:shadow-md"
                      : "cursor-not-allowed border-[#ecefe8] opacity-60"
                  }`}
                >
                  <div className="relative h-32 w-full overflow-hidden bg-[#f7f8f4]">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                      <VegIndicator isVeg={item.isVeg} />
                      {item.bestseller && (
                        <span className="rounded-full bg-[#ef794d] px-2 py-0.5 text-[10px] font-extrabold text-white">
                          Bestseller
                        </span>
                      )}
                    </div>
                    {!item.available && (
                      <span className="absolute right-2.5 top-2.5 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Out of Stock
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#899283]">
                        {item.category}
                      </p>
                      <h3 className="mt-0.5 line-clamp-1 text-sm font-extrabold text-[#20291f]">
                        {item.name}
                      </h3>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm font-black text-[#234a38]">
                        {formatMoney(item.price)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#edf4eb] px-2.5 py-1 text-[11px] font-bold text-[#234a38]">
                        <PlusIcon className="size-3" />
                        {(item.variants?.length || 0) > 1 || (item.addons?.length || 0) > 0
                          ? "Options"
                          : "Add"}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No matching dishes"
              description="Try clearing your search or switching food category."
            />
          )}
        </section>

        {/* Right: Active Billing Cart */}
        <aside className="saas-scroll flex flex-col rounded-2xl border border-[#e8ece4] bg-white p-5 xl:sticky xl:top-28 xl:max-h-[calc(100vh-8rem)] xl:overflow-y-auto">
          <div className="flex items-center justify-between border-b border-[#edf0e9] pb-3.5">
            <div>
              <h2 className="text-base font-extrabold text-[#20291f]">
                Current Bill · {orderType}
              </h2>
              <p className="text-xs text-[#758071]">
                {cart.reduce((s, c) => s + c.qty, 0)} items in cart
              </p>
            </div>
            {cart.length > 0 && !editingOrder && (
              <button
                type="button"
                onClick={clearCart}
                className="rounded-full border border-[#e6ebe2] px-3 py-1 text-xs font-bold text-[#cf5b32] hover:bg-[#fff0e8]"
              >
                Clear cart
              </button>
            )}
          </div>

          {/* Table & Customer selectors */}
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {orderType === "Dine-in" && (
              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#687365]">
                  Assign Table *
                </label>
                <select
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(e.target.value)}
                  disabled={Boolean(editingOrder)}
                  className="w-full rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-2 text-xs font-semibold outline-none focus:border-[#234a38]"
                >
                  <option value="">Select table...</option>
                  {allTables.map((tb) => (
                    <option key={tb.id} value={tb.id}>
                      {tb.areaName} · {tb.name} ({tb.status})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={orderType === "Dine-in" ? "" : "sm:col-span-2"}>
              <label className="mb-1 block text-[11px] font-bold text-[#687365]">
                Customer (Optional)
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-2 text-xs font-semibold outline-none focus:border-[#234a38]"
              >
                <option value="">Walk-in Guest</option>
                {activeTenant.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.loyaltyPoints} pts)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cart Items */}
          <div className="saas-scroll my-3 max-h-[240px] min-h-[110px] space-y-2.5 overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-[#dce2d8] bg-[#fafbf8] p-4 text-center">
                <p className="text-xs font-bold text-[#687365]">Cart is empty</p>
                <p className="mt-1 text-[11px] text-[#899283]">
                  Tap dishes on the left to build a customer order.
                </p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.cartKey}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#edf0e9] bg-[#fafbf8] p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <VegIndicator isVeg={item.isVeg} />
                      <p className="truncate text-xs font-bold text-[#20291f]">
                        {item.name}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#758071]">
                      {formatMoney(item.price)} each
                      {item.notes ? ` · "${item.notes}"` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.cartKey, -1)}
                      disabled={item.qty <= Number(item.originalQty || 0)}
                      className="grid size-7 place-items-center rounded-lg border border-[#dce2d8] bg-white text-xs font-black text-[#20291f] hover:bg-[#f1f4ee]"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-xs font-extrabold">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.cartKey, 1)}
                      className="grid size-7 place-items-center rounded-lg border border-[#dce2d8] bg-white text-xs font-black text-[#20291f] hover:bg-[#f1f4ee]"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCartItem(item.cartKey)}
                      disabled={Number(item.originalQty || 0) > 0}
                      className="ml-1 grid size-7 place-items-center rounded-lg text-[#99a193] hover:bg-red-50 hover:text-red-600"
                      aria-label="Remove item"
                    >
                      <CloseIcon className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Discounts, Coupons, Notes & Payment */}
          <div className="space-y-3 border-t border-[#edf0e9] pt-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon code (e.g. FEAST15)"
                className="flex-1 rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-2 text-xs font-semibold uppercase outline-none focus:border-[#234a38]"
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                  }}
                  className="rounded-xl border border-[#f5c7b5] bg-[#fff0e8] px-3 py-2 text-xs font-bold text-[#cf5b32]"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-xl bg-[#edf4eb] px-3.5 py-2 text-xs font-bold text-[#234a38] hover:bg-[#dfecd9]"
                >
                  Apply
                </button>
              )}
            </div>

            {!appliedCoupon && (
              <div className="flex items-center gap-2">
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                  className="rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-2.5 py-1.5 text-xs font-semibold outline-none"
                >
                  <option value="none">No manual discount</option>
                  <option value="percent">% Discount</option>
                  <option value="fixed">Flat Discount</option>
                </select>
                {discountType !== "none" && (
                  <input
                    type="number"
                    min="0"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder={discountType === "percent" ? "e.g. 10" : "Amount"}
                    className="w-28 rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-2.5 py-1.5 text-xs font-semibold outline-none"
                  />
                )}
              </div>
            )}

            <input
              type="text"
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder="Special kitchen instructions (e.g. Less spicy, allergy note)"
              className="w-full rounded-xl border border-[#e6ebe2] bg-[#fafbf8] px-3 py-2 text-xs outline-none focus:border-[#234a38]"
            />

            <div>
              <p className="mb-1.5 text-[11px] font-bold text-[#687365]">
                Payment Method
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {enabledPaymentMethods.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-xl border py-1.5 text-xs font-bold transition ${
                      effectivePaymentMethod === method
                        ? "border-[#234a38] bg-[#edf4eb] text-[#234a38]"
                        : "border-[#e6ebe2] bg-white text-[#687365] hover:bg-[#fafbf8]"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 rounded-2xl bg-[#f7f8f4] p-3 text-xs">
              <div className="flex justify-between text-[#687365]">
                <span>Subtotal</span>
                <span className="font-bold text-[#20291f]">
                  {formatMoney(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    Discount {appliedCoupon ? `(${appliedCoupon.code})` : ""}
                  </span>
                  <span className="font-bold">-{formatMoney(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#687365]">
                <span>Tax ({taxRate}%)</span>
                <span className="font-bold text-[#20291f]">
                  {formatMoney(taxAmount)}
                </span>
              </div>
              <div className="mt-1.5 flex justify-between border-t border-dashed border-[#dce2d8] pt-2 text-base font-black text-[#20291f]">
                <span>Total Payable</span>
                <span>{formatMoney(grandTotal)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleCheckout(false)}
                className="rounded-full border border-[#234a38] bg-white px-4 py-3 text-xs font-extrabold text-[#234a38] transition hover:bg-[#edf4eb]"
              >
                {editingOrder ? "Send Add-on KOT" : "Send KOT Only"}
              </button>
              <button
                type="button"
                onClick={() => handleCheckout(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#234a38] px-4 py-3 text-xs font-extrabold text-white shadow-md shadow-[#234a38]/15 transition hover:bg-[#193c2c]"
              >
                <PrinterIcon className="size-4" />
                {editingOrder ? "Update Bill & Print" : "Pay & Print Bill"}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Variant & Add-on Modal */}
      <Modal
        open={Boolean(customizingItem)}
        onClose={() => setCustomizingItem(null)}
        title={customizingItem?.name || "Customize Item"}
        subtitle="Select portion variant, add-ons, or preparation note"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCustomizingItem(null)}
              className="rounded-full border border-[#dce2d8] px-4 py-2 text-xs font-bold text-[#687365]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmCustomizedItem}
              className="rounded-full bg-[#234a38] px-5 py-2 text-xs font-bold text-white hover:bg-[#193c2c]"
            >
              Add to Cart
            </button>
          </>
        }
      >
        {customizingItem && (
          <div className="space-y-4">
            {customizingItem.variants?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#758071]">
                  Variant / Portion
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {customizingItem.variants.map((v, idx) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold ${
                        selectedVariantIdx === idx
                          ? "border-[#234a38] bg-[#edf4eb] text-[#234a38]"
                          : "border-[#e6ebe2] bg-white text-[#3d4c3e]"
                      }`}
                    >
                      <span>{v.name}</span>
                      <span>
                        {formatMoney(Number(customizingItem.price) + Number(v.priceDelta))}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {customizingItem.addons?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#758071]">
                  Optional Add-ons
                </p>
                <div className="space-y-2">
                  {customizingItem.addons.map((addon) => {
                    const checked = selectedAddons.some((a) => a.name === addon.name);
                    return (
                      <label
                        key={addon.name}
                        className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e6ebe2] px-3 py-2.5 text-xs font-semibold"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedAddons((prev) =>
                                checked
                                  ? prev.filter((a) => a.name !== addon.name)
                                  : [...prev, addon],
                              )
                            }
                            className="accent-[#234a38]"
                          />
                          {addon.name}
                        </span>
                        <span className="font-bold text-[#234a38]">
                          +{formatMoney(addon.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#758071]">
                Kitchen Note
              </label>
              <input
                type="text"
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                placeholder="e.g. No onion, extra crispy"
                className="w-full rounded-xl border border-[#e6ebe2] px-3 py-2 text-xs outline-none focus:border-[#234a38]"
              />
            </div>
          </div>
        )}
      </Modal>

      <InvoiceModal
        order={generatedInvoice}
        onClose={() => setGeneratedInvoice(null)}
      />
    </div>
  );
}
