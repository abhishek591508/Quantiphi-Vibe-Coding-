import mongoose from "mongoose";
import { Message } from "../models/Message.js";
import { fail } from "../errors.js";
import { complete } from "./llm.js";
import { calculateBudget } from "./budget.js";
import { insertActivity, loadOwnedTrip, matchDestinationId } from "./trips.js";

const ITINERARY_SYSTEM = `You are the itinerary copilot inside a trip planner.
You suggest activities. You cannot save them. The app saves only when the user accepts a suggestion.
Reply with JSON only, no markdown:
{
  "reply": "short helpful answer",
  "proposal": {
    "activities": [
      {
        "date": "YYYY-MM-DD",
        "title": "short title",
        "startTime": "HH:mm",
        "estimatedCost": 0,
        "notes": "",
        "destinationName": "exact destination name from the trip, or an empty string"
      }
    ]
  }
}
Use "proposal": null when the user did not ask you to add activities.
Dates must be one of the trip days. Costs are numbers in the trip currency.
Do not invent ticket numbers, opening hours, or bookings as facts.`;

const DOCUMENT_SYSTEM = `You answer questions about this trip's uploaded documents.
Use only the extracted text provided. If the text does not contain the answer, say you cannot find it in the uploaded documents.
Reply with JSON only: { "reply": "answer", "proposal": null }
Do not invent ticket numbers, times, or confirmation codes.`;

function compactTrip(trip) {
  const plain = typeof trip.toObject === "function" ? trip.toObject() : trip;
  return {
    title: plain.title,
    currency: plain.currency,
    startDate: plain.startDate,
    endDate: plain.endDate,
    budget: calculateBudget(plain),
    destinations: (plain.destinations || []).map((destination) => ({
      name: destination.name,
      address: destination.address,
      rating: destination.rating,
    })),
    days: (plain.days || []).map((day) => ({
      date: day.date,
      activities: (day.activities || []).map((activity) => ({
        title: activity.title,
        startTime: activity.startTime,
        estimatedCost: activity.estimatedCost,
        actualCost: activity.actualCost,
        notes: activity.notes,
      })),
    })),
  };
}

function documentContext(trip) {
  const docs = trip.documents.filter((document) => (document.extractedText || "").trim());
  if (docs.length === 0) {
    throw fail(
      400,
      "NO_DOCUMENT_TEXT",
      "Upload a PDF or text file with readable text before asking about documents. Images are stored, and this assistant can only read extracted text."
    );
  }
  return docs
    .map((document) => `--- ${document.originalName} ---\n${document.extractedText.slice(0, 6000)}`)
    .join("\n\n")
    .slice(0, 18000);
}

function normalizeProposal(value) {
  if (!value || !Array.isArray(value.activities)) return null;
  const activities = value.activities
    .filter((item) => item && typeof item.title === "string" && item.title.trim() && item.date)
    .slice(0, 8)
    .map((item) => ({
      date: String(item.date).slice(0, 10),
      title: String(item.title).trim().slice(0, 140),
      startTime: item.startTime ? String(item.startTime).slice(0, 5) : "",
      estimatedCost: Number(item.estimatedCost) || 0,
      notes: item.notes ? String(item.notes).slice(0, 500) : "",
      destinationName: item.destinationName ? String(item.destinationName).slice(0, 120) : "",
    }));
  return activities.length ? { activities } : null;
}

function parseModelJson(text) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : trimmed;
  try {
    const parsed = JSON.parse(raw);
    const reply = String(parsed.reply || "").trim().slice(0, 4000);
    return {
      reply: reply || "I could not phrase a suggestion.",
      proposal: normalizeProposal(parsed.proposal),
    };
  } catch {
    return { reply: trimmed.slice(0, 4000), proposal: null };
  }
}

async function priorMessages(tripId, mode) {
  const history = await Message.find({ tripId, mode }).sort({ createdAt: 1 }).limit(12);
  return history.map((message) => ({ role: message.role, content: message.content }));
}

async function ask(userId, tripId, mode, text, system, userContent) {
  const trip = await loadOwnedTrip(userId, tripId);
  const history = await priorMessages(trip._id, mode);
  const raw = await complete([
    { role: "system", content: system },
    ...history,
    { role: "user", content: userContent(trip, text) },
  ]);
  const parsed = parseModelJson(raw);
  const proposalStatus = parsed.proposal ? "pending" : "none";

  await Message.create({
    tripId: trip._id,
    userId,
    mode,
    role: "user",
    content: text,
    proposal: null,
    proposalStatus: "none",
  });
  const assistant = await Message.create({
    tripId: trip._id,
    userId,
    mode,
    role: "assistant",
    content: parsed.reply,
    proposal: parsed.proposal,
    proposalStatus,
  });
  return assistant;
}

export function listMessages(userId, tripId, mode) {
  return loadOwnedTrip(userId, tripId).then(() =>
    Message.find({ tripId, userId, mode }).sort({ createdAt: 1 }).limit(40)
  );
}

export function askItinerary(userId, tripId, text) {
  return ask(userId, tripId, "itinerary", text, ITINERARY_SYSTEM, (trip, question) => {
    return `Current trip:\n${JSON.stringify(compactTrip(trip))}\n\nUser:\n${question}`;
  });
}

export function askDocuments(userId, tripId, text) {
  return ask(userId, tripId, "documents", text, DOCUMENT_SYSTEM, (trip, question) => {
    return `Extracted documents:\n${documentContext(trip)}\n\nQuestion:\n${question}`;
  });
}

function requireMessageId(messageId) {
  if (!mongoose.isValidObjectId(messageId)) {
    throw fail(404, "NOT_FOUND", "Suggestion not found.");
  }
}

export async function acceptSuggestion(userId, tripId, messageId) {
  requireMessageId(messageId);
  const trip = await loadOwnedTrip(userId, tripId);
  const message = await Message.findOne({
    _id: messageId,
    tripId: trip._id,
    userId,
    role: "assistant",
  });
  if (!message) throw fail(404, "NOT_FOUND", "Suggestion not found.");
  if (message.proposalStatus !== "pending") {
    throw fail(409, "CONFLICT", "That suggestion was already handled.");
  }

  const activities = message.proposal?.activities || [];
  if (activities.length === 0) {
    throw fail(400, "VALIDATION", "That message has no activities to add.");
  }

  for (const item of activities) {
    insertActivity(trip, {
      date: item.date,
      title: item.title,
      startTime: item.startTime,
      notes: item.notes,
      estimatedCost: item.estimatedCost,
      actualCost: 0,
      destinationId: matchDestinationId(trip, item.destinationName),
    });
  }

  await trip.save();
  message.proposalStatus = "accepted";
  await message.save();
  return { trip, message };
}

export async function dismissSuggestion(userId, tripId, messageId) {
  requireMessageId(messageId);
  const trip = await loadOwnedTrip(userId, tripId);
  const message = await Message.findOne({
    _id: messageId,
    tripId: trip._id,
    userId,
    role: "assistant",
  });
  if (!message) throw fail(404, "NOT_FOUND", "Suggestion not found.");
  if (message.proposalStatus !== "pending") {
    throw fail(409, "CONFLICT", "That suggestion was already handled.");
  }
  message.proposalStatus = "dismissed";
  await message.save();
  return message;
}
