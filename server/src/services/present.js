import { calculateBudget } from "./budget.js";

function presentDocument(document) {
  const text = document.extractedText || "";
  return {
    _id: document._id,
    originalName: document.originalName,
    mimeType: document.mimeType,
    hasText: text.trim().length > 0,
    extractedTextPreview: text.trim().slice(0, 280),
    createdAt: document.createdAt,
  };
}

// Full extracted text stays in Mongo for the document assistant.
// The browser receives a short preview so a ticket PDF does not flood the network tab.
export function presentTrip(doc) {
  const trip = doc.toObject({ versionKey: false });
  trip.budget = calculateBudget(trip);
  trip.documents = (trip.documents || []).map(presentDocument);
  return trip;
}

export function presentSummary(doc) {
  const trip = doc.toObject({ versionKey: false });
  const activityCount = (trip.days || []).reduce(
    (count, day) => count + (day.activities || []).length,
    0
  );
  return {
    _id: trip._id,
    title: trip.title,
    startDate: trip.startDate,
    endDate: trip.endDate,
    currency: trip.currency,
    destinationCount: (trip.destinations || []).length,
    activityCount,
    budget: calculateBudget(trip),
  };
}

export function presentMessage(doc) {
  return doc.toObject({ versionKey: false });
}
