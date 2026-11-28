import fs from "node:fs/promises";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { config, uploadDir } from "./config.js";
import { connectDb } from "./db.js";
import { errorHandler } from "./errors.js";
import authRoutes from "./routes/auth.js";
import placesRoutes from "./routes/places.js";
import tripRoutes from "./routes/trips.js";
import documentRoutes from "./routes/documents.js";
import assistantRoutes from "./routes/assistant.js";

const app = express();

app.use(cors({
  origin: config.clientOrigin,
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));

if (config.nodeEnv !== "production") {
  app.use((req, res, next) => {
    const started = Date.now();
    res.on("finish", () => {
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`);
    });
    next();
  });
}

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    mongo: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    places: config.googlePlacesKey ? "configured" : "missing",
    assistant: config.llmApiKey ? "configured" : "missing",
  });
});

app.use("/api", (req, res, next) => {
  if (req.originalUrl.startsWith("/api/health")) return next();
  if (mongoose.connection.readyState === 1) return next();
  res.status(503).json({
    error: {
      code: "MONGO_UNAVAILABLE",
      message: "The API is up, but MongoDB is not connected.",
    },
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/places", placesRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/trips", documentRoutes);
app.use("/api/trips", assistantRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: `No route for ${req.method} ${req.originalUrl}` },
  });
});

app.use(errorHandler);

await fs.mkdir(uploadDir, { recursive: true });

try {
  await connectDb();
} catch (error) {
  console.error("MongoDB connection failed:", error.message);
  console.error("The API will stay up. /api/health reports mongo as disconnected.");
}

app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
  console.log(`Places: ${config.googlePlacesKey ? "configured" : "not set"}`);
  console.log(`Assistant: ${config.llmApiKey ? "configured" : "not set"}`);
});
