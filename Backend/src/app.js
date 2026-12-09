import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { checkDatabaseConnection } from "./db/prisma.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed by CORS policy"));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get("/api/health", async (_req, res) => {
    try {
      await checkDatabaseConnection();
      res.status(200).json({
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        status: "degraded",
        database: "disconnected",
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "Endpoint not found" });
  });

  app.use((err, _req, res, _next) => {
    const status = err.statusCode || 500;
    const message =
      status >= 500 && env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Request failed";
    if (status >= 500) {
      console.error("[API Error]", err.message);
    }
    res.status(status).json({ error: message });
  });

  return app;
}
