import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import multer from "multer";
import { uploadDir } from "../config.js";
import { fail } from "../errors.js";
import { loadOwnedTrip } from "./trips.js";

const require = createRequire(import.meta.url);
const allowed = new Set([".pdf", ".txt", ".md", ".png", ".jpg", ".jpeg", ".webp"]);

export const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${crypto.randomUUID()}${allowed.has(ext) ? ext : ""}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.has(ext)) {
      cb(fail(400, "VALIDATION", "Upload a PDF, text file, or image."));
      return;
    }
    cb(null, true);
  },
});

// Import the library file directly. The package entrypoint runs a debug read
// that fails when the package is bundled as ESM.
async function extractText(filePath, mimeType) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".txt" || ext === ".md" || mimeType.startsWith("text/")) {
    return fs.readFile(filePath, "utf8");
  }
  if (ext === ".pdf" || mimeType === "application/pdf") {
    const pdfParse = require("pdf-parse/lib/pdf-parse.js");
    const buffer = await fs.readFile(filePath);
    const parsed = await pdfParse(buffer);
    return parsed.text || "";
  }
  return "";
}

export async function addDocument(userId, tripId, file) {
  const trip = await loadOwnedTrip(userId, tripId);
  const storedPath = path.join(uploadDir, file.filename);
  let extractedText = "";
  try {
    extractedText = await extractText(storedPath, file.mimetype || "");
  } catch (error) {
    console.error("Text extraction failed:", error.message);
  }

  trip.documents.push({
    originalName: path.basename(file.originalname).slice(0, 180),
    storedName: file.filename,
    mimeType: file.mimetype || "",
    extractedText: extractedText.slice(0, 50000),
  });

  try {
    await trip.save();
  } catch (error) {
    await fs.unlink(storedPath).catch(() => {});
    throw error;
  }
  return trip;
}

export async function resolveDocumentFile(userId, tripId, docId) {
  const trip = await loadOwnedTrip(userId, tripId);
  const document = trip.documents.id(docId);
  if (!document) throw fail(404, "NOT_FOUND", "Document not found.");
  return {
    absolutePath: path.join(uploadDir, path.basename(document.storedName)),
    originalName: document.originalName,
    mimeType: document.mimeType || "application/octet-stream",
  };
}

export async function removeDocument(userId, tripId, docId) {
  const trip = await loadOwnedTrip(userId, tripId);
  const document = trip.documents.id(docId);
  if (!document) throw fail(404, "NOT_FOUND", "Document not found.");
  const storedName = path.basename(document.storedName);
  trip.documents.pull(docId);
  await trip.save();
  await fs.unlink(path.join(uploadDir, storedName)).catch(() => {});
  return trip;
}
