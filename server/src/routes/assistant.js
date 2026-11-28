import { Router } from "express";
import { asyncHandler, fail } from "../errors.js";
import { requireAuth } from "../middleware/auth.js";
import { chatSchema } from "../validation.js";
import { presentMessage, presentTrip } from "../services/present.js";
import {
  acceptSuggestion,
  askDocuments,
  askItinerary,
  dismissSuggestion,
  listMessages,
} from "../services/assistant.js";

const router = Router();
router.use(requireAuth);

router.get("/:id/assistant/messages", asyncHandler(async (req, res) => {
  const mode = String(req.query.mode || "");
  if (mode !== "itinerary" && mode !== "documents") {
    throw fail(400, "VALIDATION", "Use the itinerary or documents assistant.");
  }
  const messages = await listMessages(req.userId, req.params.id, mode);
  res.json({ messages: messages.map(presentMessage) });
}));

router.post("/:id/assistant/itinerary", asyncHandler(async (req, res) => {
  const input = chatSchema.parse(req.body);
  const message = await askItinerary(req.userId, req.params.id, input.text);
  res.json({ message: presentMessage(message) });
}));

router.post("/:id/assistant/documents", asyncHandler(async (req, res) => {
  const input = chatSchema.parse(req.body);
  const message = await askDocuments(req.userId, req.params.id, input.text);
  res.json({ message: presentMessage(message) });
}));

// Accept writes activities through insertActivity, the same function as the timeline form.
// The model never touches MongoDB itself.
router.post("/:id/assistant/messages/:messageId/accept", asyncHandler(async (req, res) => {
  const { trip, message } = await acceptSuggestion(req.userId, req.params.id, req.params.messageId);
  res.json({ trip: presentTrip(trip), message: presentMessage(message) });
}));

router.post("/:id/assistant/messages/:messageId/dismiss", asyncHandler(async (req, res) => {
  const message = await dismissSuggestion(req.userId, req.params.id, req.params.messageId);
  res.json({ message: presentMessage(message) });
}));

export default router;
