import fs from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";
import { Trip } from "../models/Trip.js";
import { Message } from "../models/Message.js";
import { uploadDir } from "../config.js";
import { fail } from "../errors.js";
import { eachDate, mergeDayPlan } from "./dates.js";
import { fetchPlace } from "./places.js";

export async function loadOwnedTrip(userId, tripId) {
  if (!mongoose.isValidObjectId(tripId)) {
    throw fail(404, "NOT_FOUND", "Trip not found.");
  }
  // A missing trip and someone else's trip look the same, so ids are not enumerable.
  const trip = await Trip.findOne({ _id: tripId, userId });
  if (!trip) throw fail(404, "NOT_FOUND", "Trip not found.");
  return trip;
}

function cleanLimit(value) {
  if (value == null || value <= 0) return null;
  return roundMoney(value);
}

function roundMoney(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    throw fail(400, "VALIDATION", "Costs must be zero or a positive number.");
  }
  if (number > 1_000_000_000) {
    throw fail(400, "VALIDATION", "That cost is too large.");
  }
  return Math.round(number * 100) / 100;
}

function normalizeTime(value) {
  if (!value) return "";
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(value).trim());
  if (!match) {
    throw fail(400, "VALIDATION", "Times use HH:mm, for example 09:30.");
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) {
    throw fail(400, "VALIDATION", "Times use HH:mm, for example 09:30.");
  }
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
}

function requireDay(trip, date) {
  const day = trip.days.find((item) => item.date === date);
  if (!day) throw fail(400, "VALIDATION", "That date is not part of this trip.");
  return day;
}

function sortActivities(day) {
  day.activities.sort((a, b) => (a.startTime || "99:99").localeCompare(b.startTime || "99:99"));
}

export async function listTrips(userId) {
  return Trip.find({ userId }).sort({ updatedAt: -1 });
}

export async function createTrip(userId, input) {
  const days = eachDate(input.startDate, input.endDate).map((date) => ({ date, activities: [] }));
  return Trip.create({
    userId,
    title: input.title,
    currency: input.currency,
    budgetLimit: cleanLimit(input.budgetLimit),
    startDate: input.startDate,
    endDate: input.endDate,
    days,
  });
}

export async function updateTrip(userId, tripId, input) {
  const trip = await loadOwnedTrip(userId, tripId);
  if (input.title != null) trip.title = input.title;
  if (input.currency) trip.currency = input.currency;
  if (input.budgetLimit !== undefined) trip.budgetLimit = cleanLimit(input.budgetLimit);

  if (input.startDate || input.endDate) {
    if (!input.startDate || !input.endDate) {
      throw fail(400, "VALIDATION", "Send both a start date and an end date.");
    }
    trip.days = mergeDayPlan(trip.days, input.startDate, input.endDate);
    trip.startDate = input.startDate;
    trip.endDate = input.endDate;
  }

  await trip.save();
  return trip;
}

export async function deleteTrip(userId, tripId) {
  const trip = await loadOwnedTrip(userId, tripId);
  await Promise.all(
    trip.documents.map((document) =>
      fs.unlink(path.join(uploadDir, path.basename(document.storedName))).catch(() => {})
    )
  );
  await Message.deleteMany({ tripId: trip._id });
  await trip.deleteOne();
}

function assertNewPlace(trip, placeId) {
  if (placeId && trip.destinations.some((destination) => destination.placeId === placeId)) {
    throw fail(409, "DUPLICATE", "That place is already on this trip.");
  }
}

export async function addPlaceDestination(userId, tripId, placeId) {
  const trip = await loadOwnedTrip(userId, tripId);
  const place = await fetchPlace(placeId);
  assertNewPlace(trip, place.placeId);
  trip.destinations.push(place);
  await trip.save();
  return trip;
}

export async function addCustomDestination(userId, tripId, input) {
  const trip = await loadOwnedTrip(userId, tripId);
  trip.destinations.push({
    placeId: "",
    name: input.name,
    address: input.address || "",
    lat: input.lat,
    lng: input.lng,
    rating: null,
    notes: "",
  });
  await trip.save();
  return trip;
}

export async function updateDestinationNotes(userId, tripId, destId, notes) {
  const trip = await loadOwnedTrip(userId, tripId);
  const destination = trip.destinations.id(destId);
  if (!destination) throw fail(404, "NOT_FOUND", "Destination not found.");
  destination.notes = notes;
  await trip.save();
  return trip;
}

export async function removeDestination(userId, tripId, destId) {
  const trip = await loadOwnedTrip(userId, tripId);
  const destination = trip.destinations.id(destId);
  if (!destination) throw fail(404, "NOT_FOUND", "Destination not found.");

  for (const day of trip.days) {
    for (const activity of day.activities) {
      if (activity.destinationId && String(activity.destinationId) === String(destId)) {
        activity.destinationId = null;
      }
    }
  }
  trip.destinations.pull(destId);
  await trip.save();
  return trip;
}

function resolveDestination(trip, destinationId) {
  if (!destinationId) return null;
  const destination = trip.destinations.id(destinationId);
  if (!destination) throw fail(400, "VALIDATION", "Pick a destination from this trip.");
  return destination._id;
}

// Mutates the in-memory trip and does not save. The timeline route and the
// copilot Accept button both call this, then save once.
export function insertActivity(trip, input) {
  const title = String(input.title || "").trim();
  if (!title) throw fail(400, "VALIDATION", "Name the activity.");
  const day = requireDay(trip, input.date);
  day.activities.push({
    destinationId: resolveDestination(trip, input.destinationId),
    title,
    startTime: normalizeTime(input.startTime),
    notes: input.notes || "",
    estimatedCost: roundMoney(input.estimatedCost ?? 0),
    actualCost: roundMoney(input.actualCost ?? 0),
  });
  sortActivities(day);
}

export async function addActivity(userId, tripId, date, input) {
  const trip = await loadOwnedTrip(userId, tripId);
  insertActivity(trip, { ...input, date });
  await trip.save();
  return trip;
}

export async function updateActivity(userId, tripId, date, activityId, input) {
  const trip = await loadOwnedTrip(userId, tripId);
  const day = requireDay(trip, date);
  const activity = day.activities.id(activityId);
  if (!activity) throw fail(404, "NOT_FOUND", "Activity not found.");

  if (input.title != null) {
    const title = input.title.trim();
    if (!title) throw fail(400, "VALIDATION", "Name the activity.");
    activity.title = title;
  }
  if (input.startTime != null) activity.startTime = normalizeTime(input.startTime);
  if (input.notes != null) activity.notes = input.notes;
  if (input.estimatedCost != null) activity.estimatedCost = roundMoney(input.estimatedCost);
  if (input.actualCost != null) activity.actualCost = roundMoney(input.actualCost);
  if (input.destinationId !== undefined) {
    activity.destinationId = resolveDestination(trip, input.destinationId);
  }
  sortActivities(day);
  await trip.save();
  return trip;
}

export async function removeActivity(userId, tripId, date, activityId) {
  const trip = await loadOwnedTrip(userId, tripId);
  const day = requireDay(trip, date);
  const before = day.activities.length;
  day.activities.pull(activityId);
  if (day.activities.length === before) throw fail(404, "NOT_FOUND", "Activity not found.");
  await trip.save();
  return trip;
}

export async function addPackingItem(userId, tripId, label) {
  const trip = await loadOwnedTrip(userId, tripId);
  trip.packingItems.push({ label, packed: false });
  await trip.save();
  return trip;
}

export async function togglePackingItem(userId, tripId, itemId) {
  const trip = await loadOwnedTrip(userId, tripId);
  const item = trip.packingItems.id(itemId);
  if (!item) throw fail(404, "NOT_FOUND", "Packing item not found.");
  item.packed = !item.packed;
  await trip.save();
  return trip;
}

export async function removePackingItem(userId, tripId, itemId) {
  const trip = await loadOwnedTrip(userId, tripId);
  const before = trip.packingItems.length;
  trip.packingItems.pull(itemId);
  if (trip.packingItems.length === before) throw fail(404, "NOT_FOUND", "Packing item not found.");
  await trip.save();
  return trip;
}

export async function addContact(userId, tripId, input) {
  const trip = await loadOwnedTrip(userId, tripId);
  trip.contacts.push(input);
  await trip.save();
  return trip;
}

export async function removeContact(userId, tripId, contactId) {
  const trip = await loadOwnedTrip(userId, tripId);
  const before = trip.contacts.length;
  trip.contacts.pull(contactId);
  if (trip.contacts.length === before) throw fail(404, "NOT_FOUND", "Contact not found.");
  await trip.save();
  return trip;
}

export function matchDestinationId(trip, name) {
  if (!name) return null;
  const found = trip.destinations.find(
    (destination) => destination.name.toLowerCase() === String(name).trim().toLowerCase()
  );
  return found ? found._id : null;
}
