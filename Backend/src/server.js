import { env } from "./config/env.js";
import { checkDatabaseConnection, disconnectDatabase } from "./db/prisma.js";
import { createApp } from "./app.js";

async function startServer() {
  try {
    await checkDatabaseConnection();
    console.log("PostgreSQL connection verified.");
  } catch (err) {
    console.error("Failed to connect to PostgreSQL:", err.message);
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`RestroMate API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer();
