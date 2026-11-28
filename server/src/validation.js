import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use dates as YYYY-MM-DD.");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(60, "Name is too long."),
  email: z.string().trim().email("Enter a valid email.").transform((value) => value.toLowerCase()),
  password: z.string().min(8, "Use at least 8 characters.").max(72, "Password is too long."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email.").transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Password is required."),
});

export const tripCreateSchema = z.object({
  title: z.string().trim().min(1, "Give the trip a title.").max(80, "Title is too long."),
  startDate: isoDate,
  endDate: isoDate,
  currency: z.enum(["INR", "USD", "EUR", "GBP"]).default("INR"),
  budgetLimit: z.number().min(0).nullable().optional(),
});

export const tripPatchSchema = z.object({
  title: z.string().trim().min(1, "Give the trip a title.").max(80).optional(),
  startDate: isoDate.optional(),
  endDate: isoDate.optional(),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]).optional(),
  budgetLimit: z.number().min(0).nullable().optional(),
});

export const placeSchema = z.object({
  placeId: z.string().trim().min(1, "Choose a place from the search results."),
});

export const customPlaceSchema = z.object({
  name: z.string().trim().min(1, "Name the place.").max(120),
  address: z.string().trim().max(200).optional().default(""),
  lat: z.number().gte(-90, "Latitude must be between -90 and 90.").lte(90),
  lng: z.number().gte(-180, "Longitude must be between -180 and 180.").lte(180),
});

export const notesSchema = z.object({
  notes: z.string().max(2000, "Notes are too long."),
});

export const activitySchema = z.object({
  title: z.string().trim().min(1, "Name the activity.").max(140),
  startTime: z.string().optional().default(""),
  notes: z.string().max(2000).optional().default(""),
  estimatedCost: z.number().min(0).max(1_000_000_000).optional().default(0),
  actualCost: z.number().min(0).max(1_000_000_000).optional().default(0),
  destinationId: z.string().nullable().optional(),
});

export const packingSchema = z.object({
  label: z.string().trim().min(1, "Name the item.").max(80),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Name the contact.").max(80),
  phone: z.string().trim().min(3, "Add a phone number.").max(40),
  note: z.string().trim().max(120).optional().default(""),
});

export const chatSchema = z.object({
  text: z.string().trim().min(1, "Write a message.").max(2000, "Message is too long."),
});
