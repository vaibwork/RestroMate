import { prisma, disconnectDatabase } from "./prisma.js";
import { hashPassword } from "../utils/crypto.js";

const DEFAULT_ROLE_PERMISSIONS = {
  OWNER: {
    pos: true,
    orders: true,
    kot: true,
    menu: true,
    tables: true,
    inventory: true,
    suppliers: true,
    customers: true,
    staff: true,
    offers: true,
    reports: true,
    expenses: true,
    settings: true,
  },
  MANAGER: {
    pos: true,
    orders: true,
    kot: true,
    menu: true,
    tables: true,
    inventory: true,
    suppliers: true,
    customers: true,
    staff: true,
    offers: true,
    reports: true,
    expenses: true,
    settings: false,
  },
  CASHIER: {
    pos: true,
    orders: true,
    kot: false,
    menu: false,
    tables: true,
    inventory: false,
    suppliers: false,
    customers: true,
    staff: false,
    offers: true,
    reports: false,
    expenses: false,
    settings: false,
  },
  CHEF: {
    pos: false,
    orders: true,
    kot: true,
    menu: true,
    tables: false,
    inventory: true,
    suppliers: false,
    customers: false,
    staff: false,
    offers: false,
    reports: false,
    expenses: false,
    settings: false,
  },
  WAITER: {
    pos: true,
    orders: true,
    kot: false,
    menu: false,
    tables: true,
    inventory: false,
    suppliers: false,
    customers: false,
    staff: false,
    offers: false,
    reports: false,
    expenses: false,
    settings: false,
  },
};

function makeDishThumb(bg, ring, accent, label) {
  const safe = String(label || "Dish").slice(0, 14);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="${ring}"/></linearGradient></defs><rect width="320" height="220" rx="20" fill="url(#g)"/><circle cx="160" cy="102" r="66" fill="#ffffff" fill-opacity="0.92"/><circle cx="160" cy="102" r="52" fill="${bg}" stroke="${accent}" stroke-width="3" stroke-dasharray="6 4"/><rect x="64" y="178" width="192" height="24" rx="12" fill="#20291f" fill-opacity="0.72"/><text x="160" y="194" text-anchor="middle" font-family="Inter,Segoe UI,sans-serif" font-size="11" font-weight="700" fill="#ffffff">${safe}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function seedRestaurantTenant(config, ownerUserId, managerBUserId = null) {
  const existing = await prisma.restaurant.findUnique({
    where: { slug: config.slug },
  });
  if (existing) {
    console.log(`Restaurant "${config.name}" already seeded — skipping.`);
    return existing;
  }

  return prisma.$transaction(async (tx) => {
    const restaurant = await tx.restaurant.create({
      data: {
        slug: config.slug,
        name: config.name,
        tagline: config.tagline,
        location: config.location,
        plan: config.plan,
        currency: config.currency,
        taxRate: config.taxRate,
        serviceChargeRate: "0.00",
        phone: config.phone,
        email: config.email,
        address: config.address,
        gstin: config.gstin,
        fssai: config.fssai,
        invoicePrefix: config.invoicePrefix,
        invoiceFooter: config.invoiceFooter,
        paymentMethods: config.paymentMethods,
        orderSettings: config.orderSettings,
        printers: config.printers,
        notificationsCfg: {
          lowStockAlerts: true,
          newOrderSound: true,
          kotDelayAlertMins: 15,
          dailySummaryEmail: true,
        },
      },
    });

    await tx.restaurantMember.create({
      data: {
        restaurantId: restaurant.id,
        userId: ownerUserId,
        role: "OWNER",
      },
    });

    if (managerBUserId) {
      await tx.restaurantMember.create({
        data: {
          restaurantId: restaurant.id,
          userId: managerBUserId,
          role: "MANAGER",
        },
      });
    }

    const permRows = [];
    for (const [role, modules] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
      for (const [moduleKey, allowed] of Object.entries(modules)) {
        permRows.push({
          restaurantId: restaurant.id,
          role,
          moduleKey,
          allowed,
        });
      }
    }
    await tx.rolePermission.createMany({ data: permRows });

    // Dining Areas & Tables
    const tablesByName = {};
    for (let i = 0; i < config.areas.length; i++) {
      const areaCfg = config.areas[i];
      const area = await tx.diningArea.create({
        data: {
          restaurantId: restaurant.id,
          name: areaCfg.name,
          sortOrder: i,
        },
      });
      for (const tb of areaCfg.tables) {
        const createdTable = await tx.diningTable.create({
          data: {
            restaurantId: restaurant.id,
            areaId: area.id,
            name: tb.name,
            capacity: tb.capacity,
            status: tb.status || "AVAILABLE",
            reservedFor: tb.reservedFor || null,
          },
        });
        tablesByName[tb.name] = createdTable;
      }
    }

    // Menu Categories & Items
    const categoriesByName = {};
    for (let i = 0; i < config.categories.length; i++) {
      const cat = await tx.menuCategory.create({
        data: {
          restaurantId: restaurant.id,
          name: config.categories[i],
          sortOrder: i,
        },
      });
      categoriesByName[cat.name] = cat;
    }

    const menuItemsByName = {};
    for (const item of config.menuItems) {
      const createdItem = await tx.menuItem.create({
        data: {
          restaurantId: restaurant.id,
          categoryId: categoriesByName[item.category].id,
          name: item.name,
          description: item.description,
          price: item.price,
          isVeg: item.isVeg,
          bestseller: item.bestseller,
          available: item.available ?? true,
          imageUrl: item.imageUrl,
          variants: item.variants || [{ name: "Regular", priceDelta: 0 }],
          addons: item.addons || [],
        },
      });
      menuItemsByName[item.name] = createdItem;
    }

    // Customers
    const customersByName = {};
    for (const cust of config.customers) {
      const createdCust = await tx.customer.create({
        data: {
          restaurantId: restaurant.id,
          name: cust.name,
          phone: cust.phone,
          email: cust.email,
          segment: cust.segment,
          loyaltyPoints: cust.loyaltyPoints,
          visits: cust.visits,
          totalSpent: cust.totalSpent,
          lastVisitAt: new Date(),
        },
      });
      customersByName[cust.name] = createdCust;
    }

    // Offers
    for (const off of config.offers) {
      await tx.offer.create({
        data: {
          restaurantId: restaurant.id,
          title: off.title,
          code: off.code,
          type: off.type,
          value: off.value,
          minOrder: off.minOrder,
          validFrom: new Date(Date.now() - 10 * 86400000),
          validTo: new Date(Date.now() + 45 * 86400000),
          active: off.active,
          usageCount: off.usageCount || 0,
        },
      });
    }

    // Inventory & Movements
    const inventoryByName = {};
    for (const inv of config.inventory) {
      const createdInv = await tx.inventoryItem.create({
        data: {
          restaurantId: restaurant.id,
          name: inv.name,
          category: inv.category,
          stock: inv.stock,
          minStock: inv.minStock,
          unit: inv.unit,
          unitCost: inv.unitCost,
          consumedToday: inv.consumedToday || "0.000",
        },
      });
      inventoryByName[inv.name] = createdInv;

      await tx.stockMovement.create({
        data: {
          restaurantId: restaurant.id,
          inventoryItemId: createdInv.id,
          type: "INITIAL",
          changeQty: inv.stock,
          unit: inv.unit,
          reason: "Opening stock seeded",
          createdByUserId: ownerUserId,
        },
      });
    }

    // Suppliers & Purchase Orders
    for (const sup of config.suppliers) {
      const supplier = await tx.supplier.create({
        data: {
          restaurantId: restaurant.id,
          name: sup.name,
          contactPerson: sup.contactPerson,
          phone: sup.phone,
          email: sup.email,
          category: sup.category,
          gstin: sup.gstin,
          rating: sup.rating,
          paymentTerms: sup.paymentTerms,
        },
      });

      if (sup.po) {
        const inv = inventoryByName[sup.po.itemName];
        if (inv) {
          const lineTotal = (Number(sup.po.qty) * Number(inv.unitCost)).toFixed(2);
          await tx.purchaseOrder.create({
            data: {
              restaurantId: restaurant.id,
              poNumber: sup.po.poNumber,
              supplierId: supplier.id,
              status: sup.po.status,
              orderDate: new Date(Date.now() - 86400000),
              expectedDate: new Date(),
              total: lineTotal,
              currency: config.currency,
              items: {
                create: {
                  restaurantId: restaurant.id,
                  inventoryItemId: inv.id,
                  itemNameSnapshot: inv.name,
                  qty: sup.po.qty,
                  unit: inv.unit,
                  unitPrice: inv.unitCost,
                  lineTotal,
                },
              },
            },
          });
        }
      }
    }

    // Staff
    for (const st of config.staff) {
      await tx.staffMember.create({
        data: {
          restaurantId: restaurant.id,
          userId: st.isOwner ? ownerUserId : null,
          name: st.name,
          role: st.role,
          phone: st.phone,
          shift: st.shift,
          attendance: st.attendance,
          salary: st.salary,
          lastActivity: st.lastActivity,
        },
      });
    }

    // Expenses
    for (const exp of config.expenses) {
      await tx.expense.create({
        data: {
          restaurantId: restaurant.id,
          title: exp.title,
          category: exp.category,
          amount: exp.amount,
          currency: config.currency,
          expenseDate: new Date(Date.now() - exp.daysAgo * 86400000),
          paymentMethod: exp.method,
          notes: exp.notes,
          createdByUserId: ownerUserId,
        },
      });
    }

    // Orders + KOT + Payments
    for (const ord of config.orders) {
      const table = ord.tableName ? tablesByName[ord.tableName] : null;
      const customer = ord.customerName ? customersByName[ord.customerName] : null;
      const createdOrder = await tx.order.create({
        data: {
          restaurantId: restaurant.id,
          orderNumber: ord.orderNumber,
          type: ord.type,
          tableId: table ? table.id : null,
          tableNameSnapshot: ord.tableName || (ord.type === "TAKEAWAY" ? "Counter Pickup" : "Direct Delivery"),
          customerId: customer ? customer.id : null,
          customerNameSnapshot: ord.customerName || "Walk-in Guest",
          createdByUserId: ownerUserId,
          status: ord.status,
          paymentMethod: ord.paymentMethod,
          paymentStatus: ord.paymentStatus,
          notes: ord.notes || "",
          couponCode: ord.couponCode || null,
          currency: config.currency,
          taxRate: config.taxRate,
          subtotal: ord.subtotal,
          discountAmount: ord.discountAmount,
          taxAmount: ord.taxAmount,
          total: ord.total,
          createdAt: new Date(Date.now() - ord.minsAgo * 60000),
          items: {
            create: ord.items.map((it) => {
              const menu = menuItemsByName[it.name];
              return {
                restaurantId: restaurant.id,
                menuItemId: menu ? menu.id : null,
                itemNameSnapshot: it.name,
                qty: it.qty,
                unitPrice: it.unitPrice,
                lineTotal: (Number(it.unitPrice) * it.qty).toFixed(2),
                notes: it.notes || "",
              };
            }),
          },
        },
      });

      if (table && ["NEW", "PREPARING", "READY"].includes(ord.status)) {
        await tx.diningTable.update({
          where: { id: table.id },
          data: { status: "OCCUPIED", activeOrderId: createdOrder.id },
        });
      }

      if (["NEW", "PREPARING", "READY"].includes(ord.status)) {
        await tx.kotTicket.create({
          data: {
            restaurantId: restaurant.id,
            ticketNumber: ord.kotNumber,
            orderId: createdOrder.id,
            tableLabel: `${createdOrder.tableNameSnapshot} · ${ord.type.replace("_", "-")}`,
            station: ord.station || "Hot Kitchen",
            priority: ord.priority || "NORMAL",
            status: ord.status,
            instructions: ord.notes || "",
            itemsSnapshot: ord.items.map((it) => ({
              name: it.name,
              qty: it.qty,
              notes: it.notes || "",
            })),
          },
        });
      }

      await tx.payment.create({
        data: {
          restaurantId: restaurant.id,
          orderId: createdOrder.id,
          method: ord.paymentMethod,
          status: ord.paymentStatus,
          amount: ord.total,
          currency: config.currency,
          reference: `TXN-${ord.orderNumber}`,
        },
      });
    }

    await tx.notification.create({
      data: {
        restaurantId: restaurant.id,
        title: "Welcome to RestroMate PostgreSQL",
        message: `${config.name} initialized with live database persistence.`,
        type: "info",
      },
    });

    await tx.auditLog.create({
      data: {
        restaurantId: restaurant.id,
        userId: ownerUserId,
        action: "SEED_TENANT",
        entityType: "Restaurant",
        entityId: restaurant.id,
        metadata: { currency: config.currency },
      },
    });

    console.log(`Seeded restaurant "${config.name}" (${config.currency}).`);
    return restaurant;
  });
}

async function main() {
  const ownerPasswordHash = await hashPassword("RestroOwner@2026");
  const managerPasswordHash = await hashPassword("TadkaManager@2026");

  const owner = await prisma.user.upsert({
    where: { email: "owner@restromate.com" },
    update: {},
    create: {
      email: "owner@restromate.com",
      fullName: "Alex Verma",
      passwordHash: ownerPasswordHash,
    },
  });

  const managerB = await prisma.user.upsert({
    where: { email: "manager.tadka@restromate.com" },
    update: {},
    create: {
      email: "manager.tadka@restromate.com",
      fullName: "Nikhil Sawant",
      passwordHash: managerPasswordHash,
    },
  });

  const tenantA = {
    slug: "saffron-cedar-bistro",
    name: "Saffron & Cedar Bistro",
    tagline: "Modern Indian & Wood-Fired Kitchen",
    location: "Indiranagar, Bengaluru",
    plan: "Pro Multi-Outlet",
    currency: "INR",
    taxRate: "5.00",
    phone: "+91 80 4128 9940",
    email: "hello@saffroncedar.in",
    address: "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
    gstin: "29AABCS1429B1Z5",
    fssai: "11223344001892",
    invoicePrefix: "SCB",
    invoiceFooter: "Thank you for dining at Saffron & Cedar Bistro!",
    paymentMethods: { Cash: true, UPI: true, Card: true, Wallet: true },
    orderSettings: {
      autoAcceptOnline: true,
      autoPrintKot: true,
      defaultOrderType: "DINE_IN",
      enableDineIn: true,
      enableTakeaway: true,
      enableDelivery: true,
    },
    printers: [
      { id: "pr-1", name: "Main Billing Counter (Epson TM-T82)", role: "Billing", paperSize: "80mm", status: "Connected" },
      { id: "pr-2", name: "Hot Kitchen & Tandoor KOT", role: "Kitchen", paperSize: "80mm", status: "Connected" },
    ],
    areas: [
      {
        name: "Indoor",
        tables: [
          { name: "Table 01", capacity: 2, status: "AVAILABLE" },
          { name: "Table 02", capacity: 4, status: "AVAILABLE" },
          { name: "Table 03", capacity: 4, status: "AVAILABLE" },
          { name: "Table 04", capacity: 6, status: "RESERVED", reservedFor: "Meera Nair · 8:30 PM" },
        ],
      },
      {
        name: "Outdoor",
        tables: [
          { name: "Patio 1", capacity: 2, status: "AVAILABLE" },
          { name: "Patio 2", capacity: 4, status: "AVAILABLE" },
        ],
      },
      {
        name: "Rooftop",
        tables: [
          { name: "Skyline 1", capacity: 4, status: "AVAILABLE" },
          { name: "Skyline 2", capacity: 6, status: "RESERVED", reservedFor: "Karan Kapoor · 9:00 PM" },
        ],
      },
      {
        name: "VIP",
        tables: [{ name: "The Cedar Room", capacity: 8, status: "AVAILABLE" }],
      },
    ],
    categories: ["Starters", "Main Course", "Breads", "Rice & Biryani", "Beverages", "Desserts"],
    menuItems: [
      {
        name: "Paneer Tikka Masala",
        category: "Main Course",
        price: "380.00",
        isVeg: true,
        bestseller: true,
        description: "Char-grilled cottage cheese simmered in tomato-cashew makhani gravy.",
        imageUrl: makeDishThumb("#fff0e8", "#f9d6c5", "#ef794d", "Paneer Tikka"),
        variants: [{ name: "Half", priceDelta: -80 }, { name: "Full", priceDelta: 0 }],
        addons: [{ name: "Extra Paneer", price: 70 }, { name: "Butter Drizzle", price: 30 }],
      },
      {
        name: "Butter Garlic Naan",
        category: "Breads",
        price: "95.00",
        isVeg: true,
        bestseller: true,
        description: "Tandoor-baked leavened flatbread brushed with roasted garlic butter.",
        imageUrl: makeDishThumb("#fdf5e2", "#f4e1b8", "#c9852b", "Garlic Naan"),
        variants: [{ name: "Single", priceDelta: 0 }, { name: "Basket (3 pcs)", priceDelta: 165 }],
        addons: [{ name: "Cheese Stuffed", price: 55 }],
      },
      {
        name: "Hyderabadi Chicken Dum Biryani",
        category: "Rice & Biryani",
        price: "460.00",
        isVeg: false,
        bestseller: true,
        description: "Long-grain saffron basmati layered with spiced chicken and mint.",
        imageUrl: makeDishThumb("#fdf1df", "#f5d7ab", "#d6682c", "Dum Biryani"),
        variants: [{ name: "Regular", priceDelta: 0 }, { name: "Family Pack", priceDelta: 420 }],
        addons: [{ name: "Mirchi Ka Salan", price: 50 }],
      },
      {
        name: "Crispy Lotus Stem",
        category: "Starters",
        price: "310.00",
        isVeg: true,
        bestseller: false,
        description: "Tossed in honey-chilli glaze with toasted sesame and scallions.",
        imageUrl: makeDishThumb("#edf4eb", "#d2e5ce", "#234a38", "Lotus Stem"),
      },
      {
        name: "Tandoori Chicken Half",
        category: "Starters",
        price: "420.00",
        isVeg: false,
        bestseller: true,
        description: "24-hour yogurt & Kashmiri chilli marinated chicken roasted in clay oven.",
        imageUrl: makeDishThumb("#ffe9e5", "#f8c7be", "#cf4f36", "Tandoori"),
        variants: [{ name: "Half (4 pcs)", priceDelta: 0 }, { name: "Full (8 pcs)", priceDelta: 360 }],
        addons: [{ name: "Mint Chutney Jar", price: 35 }],
      },
      {
        name: "Dal Makhani 24-Hr",
        category: "Main Course",
        price: "340.00",
        isVeg: true,
        bestseller: true,
        description: "Slow-simmered black urad lentils finished with cream and white butter.",
        imageUrl: makeDishThumb("#f7efe6", "#ead7c3", "#8a4f2d", "Dal Makhani"),
      },
      {
        name: "Mango Mint Cooler",
        category: "Beverages",
        price: "160.00",
        isVeg: true,
        bestseller: false,
        description: "Alphonso mango puree shaken with muddled mint and sparkling fizz.",
        imageUrl: makeDishThumb("#fff6dc", "#f7e3ab", "#d99b1e", "Mango Cooler"),
      },
      {
        name: "Saffron Rasmalai",
        category: "Desserts",
        price: "185.00",
        isVeg: true,
        bestseller: true,
        description: "Soft cottage cheese medallions soaked in chilled saffron milk.",
        imageUrl: makeDishThumb("#fff8e6", "#f7e7bf", "#d89228", "Rasmalai"),
      },
    ],
    customers: [
      { name: "Ananya Sharma", phone: "+91 98451 11220", email: "ananya.s@gmail.com", segment: "VIP", loyaltyPoints: 1420, visits: 24, totalSpent: "34850.00" },
      { name: "Rohan Deshmukh", phone: "+91 98860 33412", email: "rohan.d@outlook.com", segment: "REGULAR", loyaltyPoints: 640, visits: 11, totalSpent: "15200.00" },
      { name: "Priya Menon", phone: "+91 97390 55410", email: "priya.menon@yahoo.com", segment: "REGULAR", loyaltyPoints: 410, visits: 7, totalSpent: "8920.00" },
    ],
    offers: [
      { title: "15% Off Weekend Feast", code: "FEAST15", type: "PERCENTAGE", value: "15.00", minOrder: "1000.00", active: true, usageCount: 48 },
      { title: "Flat ₹100 Welcome Treat", code: "WELCOME100", type: "FIXED", value: "100.00", minOrder: "600.00", active: true, usageCount: 112 },
    ],
    inventory: [
      { name: "Fresh Paneer (Malai)", category: "Dairy", stock: "6.500", minStock: "10.000", unit: "kg", unitCost: "340.00", consumedToday: "4.500" },
      { name: "Basmati Rice (Aged)", category: "Grains", stock: "42.000", minStock: "15.000", unit: "kg", unitCost: "135.00", consumedToday: "8.000" },
      { name: "Roma Tomatoes", category: "Produce", stock: "8.000", minStock: "12.000", unit: "kg", unitCost: "48.00", consumedToday: "5.500" },
      { name: "Eco Kraft Takeaway Boxes", category: "Packaging", stock: "85.000", minStock: "120.000", unit: "pcs", unitCost: "14.00", consumedToday: "38.000" },
    ],
    suppliers: [
      {
        name: "Nandini Farm Fresh Dairy",
        contactPerson: "Rajesh Hegde",
        phone: "+91 98450 22109",
        email: "orders@nandinifarm.in",
        category: "Dairy",
        gstin: "29AAACN4120F1Z2",
        rating: "4.80",
        paymentTerms: "Net 7 Days",
        po: { poNumber: "PO-2043", itemName: "Fresh Paneer (Malai)", qty: "12.000", status: "ORDERED" },
      },
      {
        name: "Deccan Spice & Grain Co.",
        contactPerson: "Farhan Ali",
        phone: "+91 99001 44321",
        email: "supply@deccanspices.in",
        category: "Grains & Spices",
        gstin: "29AABCD7821K1Z9",
        rating: "4.90",
        paymentTerms: "Net 15 Days",
        po: { poNumber: "PO-2041", itemName: "Basmati Rice (Aged)", qty: "25.000", status: "RECEIVED" },
      },
    ],
    staff: [
      { isOwner: true, name: "Alex Verma", role: "OWNER", phone: "+91 98450 00001", shift: "Full Day", attendance: "PRESENT", salary: "0.00", lastActivity: "Reviewed daily revenue" },
      { name: "Meenakshi Iyer", role: "MANAGER", phone: "+91 98450 00112", shift: "Morning (9AM-6PM)", attendance: "PRESENT", salary: "48000.00", lastActivity: "Approved PO-2043" },
      { name: "Chef Devendra Singh", role: "CHEF", phone: "+91 98450 00234", shift: "Split (11AM-11PM)", attendance: "PRESENT", salary: "55000.00", lastActivity: "Prepped Tandoor station" },
    ],
    expenses: [
      { title: "Fresh Meat & Poultry Supply", category: "Ingredients", amount: "14500.00", daysAgo: 0, method: "UPI", notes: "Morning batch" },
      { title: "BESCOM Commercial Electricity", category: "Utilities", amount: "18400.00", daysAgo: 2, method: "Bank Transfer", notes: "Monthly bill" },
      { title: "Outlet Monthly Lease", category: "Rent", amount: "95000.00", daysAgo: 5, method: "Bank Transfer", notes: "Indiranagar outlet" },
    ],
    orders: [
      {
        orderNumber: "ORD-4083",
        kotNumber: "KOT-904",
        type: "DINE_IN",
        tableName: "Patio 2",
        customerName: "Ananya Sharma",
        status: "NEW",
        priority: "VIP",
        station: "Hot Kitchen",
        paymentMethod: "UPI",
        paymentStatus: "PENDING",
        notes: "Less spicy paneer",
        subtotal: "950.00",
        discountAmount: "0.00",
        taxAmount: "47.50",
        total: "997.50",
        minsAgo: 5,
        items: [
          { name: "Paneer Tikka Masala", qty: 2, unitPrice: "380.00", notes: "Mild spice" },
          { name: "Butter Garlic Naan", qty: 2, unitPrice: "95.00", notes: "" },
        ],
      },
      {
        orderNumber: "ORD-4082",
        kotNumber: "KOT-903",
        type: "DINE_IN",
        tableName: "Table 02",
        customerName: "Rohan Deshmukh",
        status: "PREPARING",
        priority: "RUSH",
        station: "Tandoor & Biryani",
        paymentMethod: "CARD",
        paymentStatus: "PENDING",
        couponCode: "WELCOME100",
        subtotal: "1340.00",
        discountAmount: "100.00",
        taxAmount: "62.00",
        total: "1302.00",
        minsAgo: 12,
        items: [
          { name: "Hyderabadi Chicken Dum Biryani", qty: 2, unitPrice: "460.00", notes: "Extra raita" },
          { name: "Tandoori Chicken Half", qty: 1, unitPrice: "420.00", notes: "" },
        ],
      },
      {
        orderNumber: "ORD-4079",
        kotNumber: "KOT-900",
        type: "TAKEAWAY",
        tableName: null,
        customerName: "Priya Menon",
        status: "COMPLETED",
        paymentMethod: "CASH",
        paymentStatus: "PAID",
        subtotal: "720.00",
        discountAmount: "0.00",
        taxAmount: "36.00",
        total: "756.00",
        minsAgo: 50,
        items: [
          { name: "Paneer Tikka Masala", qty: 1, unitPrice: "380.00", notes: "" },
          { name: "Dal Makhani 24-Hr", qty: 1, unitPrice: "340.00", notes: "" },
        ],
      },
    ],
  };

  const tenantB = {
    slug: "urban-tadka-kitchen",
    name: "Urban Tadka Kitchen",
    tagline: "Express North Indian & Mumbai Street Eats",
    location: "Bandra West, Mumbai",
    plan: "Growth SaaS",
    currency: "INR",
    taxRate: "5.00",
    phone: "+91 22 2640 7721",
    email: "care@urbantadka.in",
    address: "Pali Hill Road, Bandra West, Mumbai 400050",
    gstin: "27AABCU9603R1ZM",
    fssai: "11521006000419",
    invoicePrefix: "UTK",
    invoiceFooter: "Hot, fast & full of tadka!",
    paymentMethods: { Cash: true, UPI: true, Card: true, Wallet: true },
    orderSettings: {
      autoAcceptOnline: true,
      autoPrintKot: true,
      defaultOrderType: "DELIVERY",
      enableDineIn: true,
      enableTakeaway: true,
      enableDelivery: true,
    },
    printers: [
      { id: "ut-p1", name: "Dispatch Counter Printer", role: "Billing", paperSize: "80mm", status: "Connected" },
    ],
    areas: [
      {
        name: "Express Seating",
        tables: [
          { name: "Booth 01", capacity: 4, status: "AVAILABLE" },
          { name: "Booth 02", capacity: 4, status: "AVAILABLE" },
        ],
      },
    ],
    categories: ["Street Specials", "Combo Boxes", "Beverages"],
    menuItems: [
      {
        name: "Bombay Pav Bhaji Bowl",
        category: "Street Specials",
        price: "220.00",
        isVeg: true,
        bestseller: true,
        description: "Buttery spiced vegetable mash served with toasted pav.",
        imageUrl: makeDishThumb("#fff1e6", "#fad4b8", "#e86432", "Pav Bhaji"),
      },
      {
        name: "Butter Chicken Rice Box",
        category: "Combo Boxes",
        price: "340.00",
        isVeg: false,
        bestseller: true,
        description: "Smoky pulled tandoori chicken in makhani gravy over jeera rice.",
        imageUrl: makeDishThumb("#ffeae4", "#f8cabf", "#cf4f36", "Butter Chicken"),
      },
      {
        name: "Kullad Masala Chai",
        category: "Beverages",
        price: "75.00",
        isVeg: true,
        bestseller: true,
        description: "Strong Assam tea brewed with ginger and cardamom.",
        imageUrl: makeDishThumb("#f6efe7", "#e6d4c3", "#8a522d", "Masala Chai"),
      },
    ],
    customers: [
      { name: "Kabir Malhotra", phone: "+91 98200 71829", email: "kabir.m@gmail.com", segment: "VIP", loyaltyPoints: 980, visits: 19, totalSpent: "19400.00" },
    ],
    offers: [
      { title: "Tadka Delivery ₹50 Off", code: "TADKA50", type: "FIXED", value: "50.00", minOrder: "350.00", active: true, usageCount: 89 },
    ],
    inventory: [
      { name: "Ladi Pav Packs (6 pcs)", category: "Bakery", stock: "22.000", minStock: "30.000", unit: "pcs", unitCost: "38.00", consumedToday: "18.000" },
    ],
    suppliers: [
      {
        name: "Bandra Bakehouse Wholesale",
        contactPerson: "Cyril D'Souza",
        phone: "+91 98201 33900",
        email: "bakery@bandrabake.in",
        category: "Bakery",
        gstin: "27AAACB4411D1Z8",
        rating: "4.70",
        paymentTerms: "Net 7 Days",
        po: { poNumber: "PO-5011", itemName: "Ladi Pav Packs (6 pcs)", qty: "50.000", status: "ORDERED" },
      },
    ],
    staff: [
      { name: "Nikhil Sawant", role: "MANAGER", phone: "+91 98205 11022", shift: "Morning (10AM-7PM)", attendance: "PRESENT", salary: "42000.00", lastActivity: "Opened shift register" },
    ],
    expenses: [
      { title: "Daily Fresh Produce & Onions", category: "Ingredients", amount: "6800.00", daysAgo: 0, method: "Cash", notes: "Morning run" },
    ],
    orders: [
      {
        orderNumber: "ORD-7102",
        kotNumber: "KOT-311",
        type: "DINE_IN",
        tableName: "Booth 01",
        customerName: "Kabir Malhotra",
        status: "PREPARING",
        priority: "NORMAL",
        station: "Tawa Counter",
        paymentMethod: "UPI",
        paymentStatus: "PENDING",
        subtotal: "590.00",
        discountAmount: "0.00",
        taxAmount: "29.50",
        total: "619.50",
        minsAgo: 7,
        items: [
          { name: "Bombay Pav Bhaji Bowl", qty: 2, unitPrice: "220.00", notes: "Extra butter" },
          { name: "Kullad Masala Chai", qty: 2, unitPrice: "75.00", notes: "" },
        ],
      },
    ],
  };

  const tenantC = {
    slug: "coastal-harbor-grill",
    name: "Coastal Harbor Grill",
    tagline: "Waterfront Seafood & Wood-Oven Dining",
    location: "Santa Monica, CA",
    plan: "Pro Multi-Outlet",
    currency: "USD",
    taxRate: "9.50",
    phone: "+1 (310) 555-0194",
    email: "concierge@coastalharborgrill.com",
    address: "1420 Ocean Ave, Santa Monica, CA 90401",
    gstin: "US-EIN-84-2910482",
    fssai: "CA-HD-992014",
    invoicePrefix: "CHG",
    invoiceFooter: "Thank you for dining by the ocean with us!",
    paymentMethods: { Cash: true, UPI: false, Card: true, Wallet: true },
    orderSettings: {
      autoAcceptOnline: true,
      autoPrintKot: true,
      defaultOrderType: "DINE_IN",
      enableDineIn: true,
      enableTakeaway: true,
      enableDelivery: true,
    },
    printers: [
      { id: "ch-p1", name: "Host & Bar POS Thermal", role: "Billing", paperSize: "80mm", status: "Connected" },
    ],
    areas: [
      {
        name: "Ocean Deck",
        tables: [
          { name: "Deck 01", capacity: 4, status: "AVAILABLE" },
          { name: "Deck 02", capacity: 2, status: "AVAILABLE" },
        ],
      },
    ],
    categories: ["Starters", "Seafood Mains", "Pasta & Bowls"],
    menuItems: [
      {
        name: "Cedar-Plank Grilled Salmon",
        category: "Seafood Mains",
        price: "28.00",
        isVeg: false,
        bestseller: true,
        description: "Wild Pacific salmon glazed with citrus herb butter.",
        imageUrl: makeDishThumb("#fff0e8", "#f7d4c2", "#ef794d", "Grilled Salmon"),
      },
      {
        name: "Truffle Wild Mushroom Pasta",
        category: "Pasta & Bowls",
        price: "21.00",
        isVeg: true,
        bestseller: true,
        description: "House-made tagliatelle with roasted cremini and parmesan.",
        imageUrl: makeDishThumb("#f4f2eb", "#e3ded0", "#5a6352", "Truffle Pasta"),
      },
      {
        name: "Lobster Roll Brioche",
        category: "Starters",
        price: "26.00",
        isVeg: false,
        bestseller: true,
        description: "Chilled Maine lobster in lemon-chive aioli inside toasted brioche.",
        imageUrl: makeDishThumb("#fdf3e1", "#f4dcaf", "#d6772b", "Lobster Roll"),
      },
    ],
    customers: [
      { name: "Marcus Sterling", phone: "+1 (310) 555-0142", email: "marcus@sterling.co", segment: "VIP", loyaltyPoints: 890, visits: 14, totalSpent: "1480.00" },
    ],
    offers: [
      { title: "Sunset Takeaway $5 Off", code: "SUNSET5", type: "FIXED", value: "5.00", minOrder: "30.00", active: true, usageCount: 34 },
    ],
    inventory: [
      { name: "Wild Pacific Salmon Fillet", category: "Seafood", stock: "12.000", minStock: "10.000", unit: "kg", unitCost: "22.00", consumedToday: "4.500" },
    ],
    suppliers: [
      {
        name: "Pacific Pier Seafoods",
        contactPerson: "Daniel Brooks",
        phone: "+1 (310) 555-0831",
        email: "dock@pacificpier.com",
        category: "Seafood",
        gstin: "US-CA-33910",
        rating: "4.90",
        paymentTerms: "Net 7 Days",
        po: { poNumber: "PO-8810", itemName: "Wild Pacific Salmon Fillet", qty: "10.000", status: "ORDERED" },
      },
    ],
    staff: [
      { name: "Hannah Brooks", role: "MANAGER", phone: "+1 (310) 555-0115", shift: "Evening", attendance: "PRESENT", salary: "5200.00", lastActivity: "Confirmed VIP Deck reservation" },
    ],
    expenses: [
      { title: "Fresh Catch Morning Delivery", category: "Ingredients", amount: "640.00", daysAgo: 0, method: "Card", notes: "Salmon & lobster" },
    ],
    orders: [
      {
        orderNumber: "ORD-9201",
        kotNumber: "KOT-518",
        type: "DINE_IN",
        tableName: "Deck 01",
        customerName: "Marcus Sterling",
        status: "PREPARING",
        priority: "VIP",
        station: "Grill & Expo",
        paymentMethod: "CARD",
        paymentStatus: "PENDING",
        subtotal: "77.00",
        discountAmount: "0.00",
        taxAmount: "7.32",
        total: "84.32",
        minsAgo: 9,
        items: [
          { name: "Cedar-Plank Grilled Salmon", qty: 2, unitPrice: "28.00", notes: "Med-rare" },
          { name: "Truffle Wild Mushroom Pasta", qty: 1, unitPrice: "21.00", notes: "" },
        ],
      },
    ],
  };

  await seedRestaurantTenant(tenantA, owner.id, null);
  await seedRestaurantTenant(tenantB, owner.id, managerB.id);
  await seedRestaurantTenant(tenantC, owner.id, null);

  console.log("Development seed completed safely.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
