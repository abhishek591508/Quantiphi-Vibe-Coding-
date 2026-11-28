import { Router } from "express";
import { asyncHandler } from "../errors.js";
import { requireAuth } from "../middleware/auth.js";
import { presentTrip } from "../services/present.js";
import { addDocument, removeDocument, resolveDocumentFile, upload } from "../services/documents.js";

const router = Router();
router.use(requireAuth);

// Files are not served from a public folder. This route checks the trip owner,
// then sends the file. The stored name never leaves the server.
router.post("/:id/documents", upload.single("file"), asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: { code: "VALIDATION", message: "Choose a file to upload." } });
    return;
  }
  const trip = await addDocument(req.userId, req.params.id, req.file);
  res.status(201).json({ trip: presentTrip(trip) });
}));

router.get("/:id/documents/:docId/file", asyncHandler(async (req, res) => {
  const file = await resolveDocumentFile(req.userId, req.params.id, req.params.docId);
  const safeName = file.originalName.replace(/[^\w.\- ()]+/g, "_");
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
  res.sendFile(file.absolutePath, (error) => {
    if (error && !res.headersSent) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "The file is missing from disk." } });
    }
  });
}));

router.delete("/:id/documents/:docId", asyncHandler(async (req, res) => {
  const trip = await removeDocument(req.userId, req.params.id, req.params.docId);
  res.json({ trip: presentTrip(trip) });
}));

export default router;
