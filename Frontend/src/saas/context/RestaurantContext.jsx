import { useCallback, useEffect, useMemo, useState } from "react";
import { createInitialTenantsState } from "../data/mockTenants";
import { formatCurrency } from "../utils/formatters";
import { RestaurantContext } from "./useRestaurant";

const STORAGE_KEY = "restromate-saas-tenants-v1";

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialTenantsState();
    const parsed = JSON.parse(raw);
    if (!parsed?.tenants || !parsed?.activeTenantId || !parsed.tenants[parsed.activeTenantId]) {
      return createInitialTenantsState();
    }
    return parsed;
  } catch {
    return createInitialTenantsState();
  }
}

export function RestaurantProvider({ children }) {
  const [state, setState] = useState(loadPersistedState);
  const [toasts, setToasts] = useState([]);
  const [globalSearch, setGlobalSearch] = useState("");
  const [posPrefillTableId, setPosPrefillTableId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [state]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((title, message = "", type = "success") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const activeTenant = state.tenants[state.activeTenantId];
  const tenantsList = useMemo(() => Object.values(state.tenants), [state.tenants]);
  const currency = activeTenant?.settings?.currency || "INR";

  const formatMoney = useCallback(
    (amount, options) => formatCurrency(amount, currency, options),
    [currency],
  );

  const updateActiveTenant = useCallback((updater) => {
    setState((prev) => {
      const current = prev.tenants[prev.activeTenantId];
      if (!current) return prev;
      const nextTenant = typeof updater === "function" ? updater(current) : { ...current, ...updater };
      return {
        ...prev,
        tenants: {
          ...prev.tenants,
          [prev.activeTenantId]: nextTenant,
        },
      };
    });
  }, []);

  const switchTenant = useCallback(
    (tenantId) => {
      if (!state.tenants[tenantId]) return;
      setState((prev) => ({ ...prev, activeTenantId: tenantId }));
      setPosPrefillTableId(null);
      const next = state.tenants[tenantId];
      pushToast(`Switched to ${next.name}`, `${next.location} · ${next.settings.currency}`);
    },
    [state.tenants, pushToast],
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialTenantsState();
    setState(fresh);
    setPosPrefillTableId(null);
    pushToast("Demo workspace reset", "All restaurants restored to default sample data.");
  }, [pushToast]);

  // --- POS & Orders ---
  const createOrderFromPos = useCallback(
    (payload) => {
      const nowIso = new Date().toISOString();
      const orderNum = `ORD-${Math.floor(4100 + Math.random() * 5800)}`;
      const kotNum = `KOT-${Math.floor(910 + Math.random() * 880)}`;

      const createdOrder = {
        id: orderNum,
        orderNumber: orderNum,
        type: payload.type,
        tableId: payload.tableId || null,
        tableName: payload.tableName || (payload.type === "Takeaway" ? "Counter Pickup" : "Direct Delivery"),
        customerId: payload.customerId || null,
        customerName: payload.customerName || "Walk-in Guest",
        status: "new",
        paymentMethod: payload.paymentMethod || "UPI",
        paymentStatus: payload.markPaid ? "Paid" : "Pending",
        notes: payload.notes || "",
        discountAmount: payload.discountAmount || 0,
        couponCode: payload.couponCode || "",
        taxRate: payload.taxRate ?? 5,
        subtotal: payload.subtotal,
        taxAmount: payload.taxAmount,
        total: payload.total,
        createdAt: nowIso,
        items: payload.items,
      };

      const createdKot = {
        id: kotNum,
        orderId: orderNum,
        orderNumber: orderNum,
        tableLabel:
          payload.type === "Dine-in" && payload.tableName
            ? `${payload.tableName} · Dine-in`
            : `${payload.type} · ${createdOrder.tableName}`,
        station: payload.type === "Delivery" ? "Dispatch & Expo" : "Hot Kitchen",
        priority: payload.priority || "normal",
        status: "new",
        createdAt: nowIso,
        instructions: payload.notes || "",
        items: payload.items.map((it) => ({
          name: it.name,
          qty: it.qty,
          notes: it.notes || "",
        })),
      };

      updateActiveTenant((tenant) => {
        const nextDiningAreas = payload.tableId
          ? tenant.diningAreas.map((area) => ({
              ...area,
              tables: area.tables.map((tb) =>
                tb.id === payload.tableId
                  ? { ...tb, status: "occupied", orderId: orderNum, reservedFor: undefined }
                  : tb,
              ),
            }))
          : tenant.diningAreas;

        const nextCustomers = payload.customerId
          ? tenant.customers.map((cust) =>
              cust.id === payload.customerId
                ? {
                    ...cust,
                    visits: cust.visits + 1,
                    totalSpent: Number((cust.totalSpent + payload.total).toFixed(2)),
                    loyaltyPoints: cust.loyaltyPoints + Math.max(5, Math.round(payload.total * 0.05)),
                    lastVisit: nowIso,
                  }
                : cust,
            )
          : tenant.customers;

        const nextOffers = payload.couponCode
          ? tenant.offers.map((off) =>
              off.code.toUpperCase() === payload.couponCode.toUpperCase()
                ? { ...off, usageCount: off.usageCount + 1 }
                : off,
            )
          : tenant.offers;

        return {
          ...tenant,
          diningAreas: nextDiningAreas,
          customers: nextCustomers,
          offers: nextOffers,
          orders: [createdOrder, ...tenant.orders],
          kotTickets: [createdKot, ...tenant.kotTickets],
          activityFeed: [
            {
              id: `act-${Date.now()}`,
              text: `${orderNum} (${payload.type}) punched via POS`,
              time: "Just now",
            },
            ...tenant.activityFeed.slice(0, 9),
          ],
        };
      });

      pushToast(`Order ${orderNum} created`, `KOT ${kotNum} sent to kitchen display.`);
      return createdOrder;
    },
    [updateActiveTenant, pushToast],
  );

  const updateOrderFromPos = useCallback(
    (orderId, payload) => {
      const existingOrder = activeTenant.orders.find((order) => order.id === orderId);
      if (!existingOrder) {
        pushToast("Order not found", "This order may have been removed. Refresh Orders and try again.", "warning");
        return null;
      }

      const addedQuantities = new Map();
      existingOrder.items.forEach((item) => {
        const key = `${item.itemId || ""}|${item.name}|${item.price}|${item.notes || ""}`;
        addedQuantities.set(key, (addedQuantities.get(key) || 0) + Number(item.qty || 0));
      });

      const addedItems = [];
      payload.items.forEach((item) => {
        const key = `${item.itemId || ""}|${item.name}|${item.price}|${item.notes || ""}`;
        const existingQty = addedQuantities.get(key) || 0;
        const addedQty = Math.max(0, Number(item.qty || 0) - existingQty);
        if (addedQty > 0) addedItems.push({ ...item, qty: addedQty });
        addedQuantities.set(key, Math.max(0, existingQty - Number(item.qty || 0)));
      });

      const updatedOrder = {
        ...existingOrder,
        customerId: payload.customerId || null,
        customerName: payload.customerName || "Walk-in Guest",
        paymentMethod: payload.paymentMethod || existingOrder.paymentMethod,
        paymentStatus: payload.markPaid ? "Paid" : existingOrder.paymentStatus,
        notes: payload.notes,
        discountAmount: payload.discountAmount,
        couponCode: payload.couponCode || existingOrder.couponCode,
        taxRate: payload.taxRate,
        subtotal: payload.subtotal,
        taxAmount: payload.taxAmount,
        total: payload.total,
        items: payload.items,
      };
      const kotNum = addedItems.length ? `KOT-${Date.now()}` : null;
      const createdKot = kotNum
        ? {
            id: kotNum,
            orderId: existingOrder.id,
            orderNumber: existingOrder.orderNumber,
            tableLabel: `${existingOrder.tableName} · Dine-in`,
            station: "Hot Kitchen",
            priority: payload.priority || "normal",
            status: "new",
            createdAt: new Date().toISOString(),
            instructions: payload.notes || "",
            isAddon: true,
            items: addedItems.map((item) => ({
              name: item.name,
              qty: item.qty,
              notes: item.notes || "",
            })),
          }
        : null;

      updateActiveTenant((tenant) => ({
        ...tenant,
        orders: tenant.orders.map((order) =>
          order.id === orderId ? updatedOrder : order,
        ),
        kotTickets: createdKot
          ? [createdKot, ...tenant.kotTickets]
          : tenant.kotTickets,
        activityFeed: [
          {
            id: `act-${Date.now()}`,
            text: `${orderId} updated via POS${addedItems.length ? " with add-on items" : ""}`,
            time: "Just now",
          },
          ...tenant.activityFeed.slice(0, 9),
        ],
      }));

      pushToast(
        `Order ${orderId} updated`,
        createdKot
          ? `${kotNum} sent with ${addedItems.length} added item${addedItems.length === 1 ? "" : "s"}.`
          : "Bill details saved. No new items were sent to the kitchen.",
      );
      return updatedOrder;
    },
    [activeTenant.orders, updateActiveTenant, pushToast],
  );

  const updateOrderStatus = useCallback(
    (orderId, nextStatus) => {
      updateActiveTenant((tenant) => {
        const target = tenant.orders.find((o) => o.id === orderId);
        if (!target) return tenant;

        const nextOrders = tenant.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                paymentStatus:
                  nextStatus === "completed"
                    ? "Paid"
                    : nextStatus === "cancelled" && o.paymentStatus === "Paid"
                    ? "Refunded"
                    : o.paymentStatus,
              }
            : o,
        );

        const nextKots =
          nextStatus === "cancelled"
            ? tenant.kotTickets.filter((k) => k.orderId !== orderId)
            : tenant.kotTickets.map((k) =>
                k.orderId === orderId &&
                  !k.isAddon &&
                  ["new", "preparing", "ready"].includes(nextStatus)
                  ? { ...k, status: nextStatus }
                  : k,
              );

        const shouldFreeTable =
          target.tableId && (nextStatus === "completed" || nextStatus === "cancelled");

        const nextAreas = shouldFreeTable
          ? tenant.diningAreas.map((area) => ({
              ...area,
              tables: area.tables.map((tb) =>
                tb.id === target.tableId && tb.orderId === orderId
                  ? { ...tb, status: "available", orderId: null }
                  : tb,
              ),
            }))
          : tenant.diningAreas;

        return {
          ...tenant,
          orders: nextOrders,
          kotTickets: nextKots,
          diningAreas: nextAreas,
          activityFeed: [
            { id: `act-${Date.now()}`, text: `Order ${orderId} marked ${nextStatus}`, time: "Just now" },
            ...tenant.activityFeed.slice(0, 9),
          ],
        };
      });
      pushToast(`Order ${orderId} updated`, `Status changed to ${nextStatus}.`);
    },
    [updateActiveTenant, pushToast],
  );

  const updateKotStatus = useCallback(
    (kotId, nextStatus) => {
      updateActiveTenant((tenant) => {
        const ticket = tenant.kotTickets.find((k) => k.id === kotId);
        if (!ticket) return tenant;
        const nextKots = tenant.kotTickets.map((k) =>
          k.id === kotId ? { ...k, status: nextStatus } : k,
        );
        const nextOrders = tenant.orders.map((o) =>
          o.id === ticket.orderId ? { ...o, status: nextStatus } : o,
        );
        return {
          ...tenant,
          kotTickets: nextKots,
          orders: ticket.isAddon ? tenant.orders : nextOrders,
          activityFeed: [
            { id: `act-${Date.now()}`, text: `${kotId} marked ${nextStatus} in kitchen`, time: "Just now" },
            ...tenant.activityFeed.slice(0, 9),
          ],
        };
      });
      pushToast(`Kitchen ticket ${kotId}`, `Marked as ${nextStatus}.`);
    },
    [updateActiveTenant, pushToast],
  );

  // --- Tables ---
  const addTableToArea = useCallback(
    (areaId, name, capacity) => {
      const cleanName = name.trim();
      if (!cleanName) return;
      updateActiveTenant((tenant) => ({
        ...tenant,
        diningAreas: tenant.diningAreas.map((area) =>
          area.id === areaId
            ? {
                ...area,
                tables: [
                  ...area.tables,
                  {
                    id: `${tenant.id}-tb-${Date.now()}`,
                    name: cleanName,
                    capacity: Number(capacity) || 4,
                    status: "available",
                    orderId: null,
                  },
                ],
              }
            : area,
        ),
      }));
      pushToast("Table added", `${cleanName} added to floor plan.`);
    },
    [updateActiveTenant, pushToast],
  );

  const updateTableStatus = useCallback(
    (tableId, status, extra = {}) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        diningAreas: tenant.diningAreas.map((area) => ({
          ...area,
          tables: area.tables.map((tb) =>
            tb.id === tableId
              ? {
                  ...tb,
                  status,
                  orderId: status === "available" ? null : extra.orderId !== undefined ? extra.orderId : tb.orderId,
                  reservedFor: status === "reserved" ? extra.reservedFor || tb.reservedFor || "Guest Reservation" : undefined,
                }
              : tb,
          ),
        })),
      }));
      pushToast("Table status updated", `Table marked as ${status}.`);
    },
    [updateActiveTenant, pushToast],
  );

  // --- Menu ---
  const saveMenuItem = useCallback(
    (itemData) => {
      updateActiveTenant((tenant) => {
        const exists = tenant.menuItems.some((m) => m.id === itemData.id);
        const nextCategories = tenant.categories.includes(itemData.category)
          ? tenant.categories
          : [...tenant.categories, itemData.category];
        const nextItems = exists
          ? tenant.menuItems.map((m) => (m.id === itemData.id ? itemData : m))
          : [{ ...itemData, id: `${tenant.id}-m-${Date.now()}` }, ...tenant.menuItems];
        return { ...tenant, categories: nextCategories, menuItems: nextItems };
      });
      pushToast("Menu updated", `${itemData.name} saved.`);
    },
    [updateActiveTenant, pushToast],
  );

  const deleteMenuItem = useCallback(
    (itemId) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        menuItems: tenant.menuItems.filter((m) => m.id !== itemId),
      }));
      pushToast("Item removed", "Dish deleted from menu.");
    },
    [updateActiveTenant, pushToast],
  );

  const toggleMenuAvailability = useCallback(
    (itemId) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        menuItems: tenant.menuItems.map((m) =>
          m.id === itemId ? { ...m, available: !m.available } : m,
        ),
      }));
    },
    [updateActiveTenant],
  );

  // --- Inventory ---
  const adjustInventoryStock = useCallback(
    (itemId, delta, reason = "Manual stock adjustment") => {
      const numDelta = Number(delta);
      if (!Number.isFinite(numDelta) || numDelta === 0) return;
      const nowIso = new Date().toISOString();
      updateActiveTenant((tenant) => {
        const target = tenant.inventory.find((i) => i.id === itemId);
        if (!target) return tenant;
        const nextStock = Math.max(0, Number((target.stock + numDelta).toFixed(2)));
        const movement = {
          id: `mv-${Date.now()}`,
          itemId,
          itemName: target.name,
          type: numDelta > 0 ? "Restock" : "Adjustment",
          change: numDelta,
          unit: target.unit,
          reason,
          timestamp: nowIso,
        };
        return {
          ...tenant,
          inventory: tenant.inventory.map((i) =>
            i.id === itemId
              ? {
                  ...i,
                  stock: nextStock,
                  consumedToday:
                    numDelta < 0
                      ? Number((i.consumedToday + Math.abs(numDelta)).toFixed(2))
                      : i.consumedToday,
                  updatedAt: nowIso,
                }
              : i,
          ),
          stockMovements: [movement, ...tenant.stockMovements],
        };
      });
      pushToast("Inventory adjusted", `Stock updated (${numDelta > 0 ? "+" : ""}${numDelta}).`);
    },
    [updateActiveTenant, pushToast],
  );

  const addInventoryItem = useCallback(
    (item) => {
      const nowIso = new Date().toISOString();
      updateActiveTenant((tenant) => {
        const newItem = {
          ...item,
          id: `${tenant.id}-i-${Date.now()}`,
          consumedToday: 0,
          updatedAt: nowIso,
        };
        return {
          ...tenant,
          inventory: [newItem, ...tenant.inventory],
          stockMovements: [
            {
              id: `mv-${Date.now()}`,
              itemId: newItem.id,
              itemName: newItem.name,
              type: "Initial",
              change: Number(newItem.stock),
              unit: newItem.unit,
              reason: "Opening stock added",
              timestamp: nowIso,
            },
            ...tenant.stockMovements,
          ],
        };
      });
      pushToast("Ingredient added", `${item.name} added to inventory.`);
    },
    [updateActiveTenant, pushToast],
  );

  // --- Suppliers & Purchase Orders ---
  const addSupplier = useCallback(
    (supplier) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        suppliers: [{ ...supplier, id: `${tenant.id}-sup-${Date.now()}` }, ...tenant.suppliers],
      }));
      pushToast("Supplier added", `${supplier.name} added to directory.`);
    },
    [updateActiveTenant, pushToast],
  );

  const createPurchaseOrder = useCallback(
    (po) => {
      const id = `PO-${Math.floor(2100 + Math.random() * 7800)}`;
      updateActiveTenant((tenant) => ({
        ...tenant,
        purchaseOrders: [{ ...po, id, status: "ordered" }, ...tenant.purchaseOrders],
      }));
      pushToast(`Purchase order ${id} created`, `Sent to ${po.supplierName}.`);
    },
    [updateActiveTenant, pushToast],
  );

  const receivePurchaseOrder = useCallback(
    (poId) => {
      const nowIso = new Date().toISOString();
      updateActiveTenant((tenant) => {
        const po = tenant.purchaseOrders.find((p) => p.id === poId);
        if (!po || po.status === "received") return tenant;

        let nextInventory = [...tenant.inventory];
        const newMovements = [];
        po.items.forEach((line) => {
          const idx = nextInventory.findIndex((inv) => inv.id === line.itemId);
          if (idx !== -1) {
            const target = nextInventory[idx];
            nextInventory[idx] = {
              ...target,
              stock: Number((target.stock + Number(line.qty)).toFixed(2)),
              updatedAt: nowIso,
            };
            newMovements.push({
              id: `mv-${Date.now()}-${line.itemId}`,
              itemId: target.id,
              itemName: target.name,
              type: "Restock",
              change: Number(line.qty),
              unit: target.unit,
              reason: `${po.id} Stock Received`,
              timestamp: nowIso,
            });
          }
        });

        return {
          ...tenant,
          purchaseOrders: tenant.purchaseOrders.map((p) =>
            p.id === poId ? { ...p, status: "received" } : p,
          ),
          inventory: nextInventory,
          stockMovements: [...newMovements, ...tenant.stockMovements],
        };
      });
      pushToast(`Stock received (${poId})`, "Inventory quantities updated automatically.");
    },
    [updateActiveTenant, pushToast],
  );

  // --- Customers ---
  const saveCustomer = useCallback(
    (cust) => {
      updateActiveTenant((tenant) => {
        const exists = tenant.customers.some((c) => c.id === cust.id);
        return {
          ...tenant,
          customers: exists
            ? tenant.customers.map((c) => (c.id === cust.id ? cust : c))
            : [
                {
                  ...cust,
                  id: `${tenant.id}-c-${Date.now()}`,
                  visits: Number(cust.visits) || 0,
                  totalSpent: Number(cust.totalSpent) || 0,
                  loyaltyPoints: Number(cust.loyaltyPoints) || 0,
                  lastVisit: new Date().toISOString(),
                },
                ...tenant.customers,
              ],
        };
      });
      pushToast("Customer saved", `${cust.name} updated in directory.`);
    },
    [updateActiveTenant, pushToast],
  );

  // --- Staff ---
  const saveStaffMember = useCallback(
    (member) => {
      updateActiveTenant((tenant) => {
        const exists = tenant.staff.some((s) => s.id === member.id);
        return {
          ...tenant,
          staff: exists
            ? tenant.staff.map((s) => (s.id === member.id ? member : s))
            : [
                {
                  ...member,
                  id: `${tenant.id}-st-${Date.now()}`,
                  joined: new Date().toISOString().slice(0, 10),
                  lastActivity: "Added to roster",
                },
                ...tenant.staff,
              ],
        };
      });
      pushToast("Staff roster updated", `${member.name} saved.`);
    },
    [updateActiveTenant, pushToast],
  );

  const toggleStaffAttendance = useCallback(
    (staffId) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        staff: tenant.staff.map((s) =>
          s.id === staffId
            ? {
                ...s,
                attendance: s.attendance === "Present" ? "On Leave" : "Present",
                lastActivity: `Attendance marked ${s.attendance === "Present" ? "On Leave" : "Present"}`,
              }
            : s,
        ),
      }));
    },
    [updateActiveTenant],
  );

  const toggleRolePermission = useCallback(
    (role, moduleKey) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        settings: {
          ...tenant.settings,
          rolePermissions: {
            ...tenant.settings.rolePermissions,
            [role]: {
              ...tenant.settings.rolePermissions[role],
              [moduleKey]: !tenant.settings.rolePermissions[role]?.[moduleKey],
            },
          },
        },
      }));
    },
    [updateActiveTenant],
  );

  // --- Offers ---
  const saveOffer = useCallback(
    (offer) => {
      updateActiveTenant((tenant) => {
        const exists = tenant.offers.some((o) => o.id === offer.id);
        return {
          ...tenant,
          offers: exists
            ? tenant.offers.map((o) => (o.id === offer.id ? offer : o))
            : [{ ...offer, id: `${tenant.id}-off-${Date.now()}`, usageCount: 0 }, ...tenant.offers],
        };
      });
      pushToast("Offer saved", `${offer.code} is ready.`);
    },
    [updateActiveTenant, pushToast],
  );

  const toggleOfferActive = useCallback(
    (offerId) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        offers: tenant.offers.map((o) => (o.id === offerId ? { ...o, active: !o.active } : o)),
      }));
    },
    [updateActiveTenant],
  );

  const deleteOffer = useCallback(
    (offerId) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        offers: tenant.offers.filter((o) => o.id !== offerId),
      }));
      pushToast("Offer deleted", "Promotional offer removed.");
    },
    [updateActiveTenant, pushToast],
  );

  // --- Expenses ---
  const addExpense = useCallback(
    (expense) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        expenses: [{ ...expense, id: `${tenant.id}-exp-${Date.now()}` }, ...tenant.expenses],
      }));
      pushToast("Expense logged", `${expense.title} added.`);
    },
    [updateActiveTenant, pushToast],
  );

  const deleteExpense = useCallback(
    (expenseId) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        expenses: tenant.expenses.filter((e) => e.id !== expenseId),
      }));
      pushToast("Expense removed", "Record deleted.");
    },
    [updateActiveTenant, pushToast],
  );

  // --- Settings & Notifications ---
  const updateSettings = useCallback(
    (partialSettings, profileFields) => {
      updateActiveTenant((tenant) => ({
        ...tenant,
        ...(profileFields || {}),
        settings: {
          ...tenant.settings,
          ...(partialSettings || {}),
        },
      }));
      pushToast("Settings saved", "Restaurant configuration updated.");
    },
    [updateActiveTenant, pushToast],
  );

  const markAllNotificationsRead = useCallback(() => {
    updateActiveTenant((tenant) => ({
      ...tenant,
      notifications: tenant.notifications.map((n) => ({ ...n, unread: false })),
    }));
  }, [updateActiveTenant]);

  const value = {
    activeTenant,
    tenantsList,
    currency,
    formatMoney,
    switchTenant,
    resetDemoData,
    globalSearch,
    setGlobalSearch,
    posPrefillTableId,
    setPosPrefillTableId,
    toasts,
    pushToast,
    dismissToast,
    createOrderFromPos,
    updateOrderFromPos,
    updateOrderStatus,
    updateKotStatus,
    addTableToArea,
    updateTableStatus,
    saveMenuItem,
    deleteMenuItem,
    toggleMenuAvailability,
    adjustInventoryStock,
    addInventoryItem,
    addSupplier,
    createPurchaseOrder,
    receivePurchaseOrder,
    saveCustomer,
    saveStaffMember,
    toggleStaffAttendance,
    toggleRolePermission,
    saveOffer,
    toggleOfferActive,
    deleteOffer,
    addExpense,
    deleteExpense,
    updateSettings,
    markAllNotificationsRead,
  };

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}
