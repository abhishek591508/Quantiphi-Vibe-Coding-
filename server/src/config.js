import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

function required(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing ${name}. Copy server/.env.example to server/.env and set it.`);
    process.exit(1);
  }
  return value;
}

export const uploadDir = path.resolve(root, "../uploads");

export const config = {
  port: Number(process.env.PORT || 5000),
  mongoUri: required("MONGODB_URI"),
  jwtSecret: required("JWT_SECRET"),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  googlePlacesKey: process.env.GOOGLE_PLACES_API_KEY || "",
  llmBaseUrl: (process.env.LLM_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
  llmApiKey: process.env.LLM_API_KEY || "",
  llmModel: process.env.LLM_MODEL || "gpt-4o-mini",
  nodeEnv: process.env.NODE_ENV || "development",
};
