import { prisma, checkDatabaseConnection, disconnectDatabase } from "./prisma.js";

async function verifyDatabase() {
  console.log("1. Testing PostgreSQL connectivity...");
  await checkDatabaseConnection();
  console.log("   -> Connection OK (SELECT 1 succeeded).");

  console.log("2. Checking seeded records & multi-tenant counts...");
  const [restaurants, users, menuItems, orders, tables] = await Promise.all([
    prisma.restaurant.findMany({
      select: { id: true, name: true, slug: true, currency: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.count(),
    prisma.menuItem.count(),
    prisma.order.count(),
    prisma.diningTable.count(),
  ]);

  console.log(`   -> Users: ${users}, Restaurants: ${restaurants.length}, MenuItems: ${menuItems}, Orders: ${orders}, Tables: ${tables}`);
  for (const r of restaurants) {
    console.log(`      - ${r.name} (${r.slug}) | Currency: ${r.currency}`);
  }

  if (restaurants.length === 0) {
    throw new Error("No restaurants found. Run npm run prisma:seed first.");
  }

  console.log("3. Verifying unique & foreign-key constraints inside rolled-back transaction...");
  const firstRestaurant = restaurants[0];

  // Test unique constraint (duplicate restaurant slug)
  let uniqueConstraintEnforced = false;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.restaurant.create({
        data: { slug: firstRestaurant.slug, name: "Duplicate Test" },
      });
    });
  } catch (err) {
    if (err.code === "P2002") {
      uniqueConstraintEnforced = true;
    } else {
      throw err;
    }
  }
  console.log(`   -> Unique constraint check (P2002 on duplicate slug): ${uniqueConstraintEnforced ? "PASSED" : "FAILED"}`);

  // Test foreign key constraint (invalid restaurantId on DiningArea)
  let fkConstraintEnforced = false;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.diningArea.create({
        data: {
          restaurantId: "00000000-0000-0000-0000-000000000000",
          name: "Invalid FK Area",
        },
      });
    });
  } catch (err) {
    if (err.code === "P2003") {
      fkConstraintEnforced = true;
    } else {
      throw err;
    }
  }
  console.log(`   -> Foreign-key constraint check (P2003 on invalid restaurantId): ${fkConstraintEnforced ? "PASSED" : "FAILED"}`);

  if (!uniqueConstraintEnforced || !fkConstraintEnforced) {
    throw new Error("Database constraint verification failed.");
  }

  console.log("All PostgreSQL connectivity and constraint checks PASSED.");
}

verifyDatabase()
  .catch((err) => {
    console.error("Verification failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await disconnectDatabase();
  });
