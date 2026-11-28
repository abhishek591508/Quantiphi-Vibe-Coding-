import { Router } from "express";
import { asyncHandler } from "../errors.js";
import { requireAuth } from "../middleware/auth.js";
import {
  activitySchema,
  customPlaceSchema,
  notesSchema,
  contactSchema,
  packingSchema,
  placeSchema,
  tripCreateSchema,
  tripPatchSchema,
} from "../validation.js";
import { presentSummary, presentTrip } from "../services/present.js";
import {
  addActivity,
  addContact,
  addCustomDestination,
  addPackingItem,
  addPlaceDestination,
  createTrip,
  deleteTrip,
  listTrips,
  loadOwnedTrip,
  removeActivity,
  removeContact,
  removeDestination,
  removePackingItem,
  togglePackingItem,
  updateActivity,
  updateDestinationNotes,
  updateTrip,
} from "../services/trips.js";

const router = Router();
router.use(requireAuth);

router.get("/", asyncHandler(async (req, res) => {
  const trips = await listTrips(req.userId);
  res.json({ trips: trips.map(presentSummary) });
}));

router.post("/", asyncHandler(async (req, res) => {
  const input = tripCreateSchema.parse(req.body);
  const trip = await createTrip(req.userId, input);
  res.status(201).json({ trip: presentTrip(trip) });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const trip = await loadOwnedTrip(req.userId, req.params.id);
  res.json({ trip: presentTrip(trip) });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const input = tripPatchSchema.parse(req.body);
  const trip = await updateTrip(req.userId, req.params.id, input);
  res.json({ trip: presentTrip(trip) });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  await deleteTrip(req.userId, req.params.id);
  res.json({ ok: true });
}));

router.post("/:id/destinations", asyncHandler(async (req, res) => {
  const trip = req.body?.placeId
    ? await addPlaceDestination(req.userId, req.params.id, placeSchema.parse(req.body).placeId)
    : await addCustomDestination(req.userId, req.params.id, customPlaceSchema.parse(req.body));
  res.status(201).json({ trip: presentTrip(trip) });
}));

router.patch("/:id/destinations/:destId", asyncHandler(async (req, res) => {
  const input = notesSchema.parse(req.body);
  const trip = await updateDestinationNotes(req.userId, req.params.id, req.params.destId, input.notes);
  res.json({ trip: presentTrip(trip) });
}));

router.delete("/:id/destinations/:destId", asyncHandler(async (req, res) => {
  const trip = await removeDestination(req.userId, req.params.id, req.params.destId);
  res.json({ trip: presentTrip(trip) });
}));

router.post("/:id/days/:date/activities", asyncHandler(async (req, res) => {
  const input = activitySchema.parse(req.body ?? {});
  const trip = await addActivity(req.userId, req.params.id, req.params.date, input);
  res.status(201).json({ trip: presentTrip(trip) });
}));

router.patch("/:id/days/:date/activities/:activityId", asyncHandler(async (req, res) => {
  const input = activitySchema.parse(req.body ?? {});
  const trip = await updateActivity(req.userId, req.params.id, req.params.date, req.params.activityId, input);
  res.json({ trip: presentTrip(trip) });
}));

router.post("/:id/packing", asyncHandler(async (req, res) => {
  const input = packingSchema.parse(req.body);
  const trip = await addPackingItem(req.userId, req.params.id, input.label);
  res.status(201).json({ trip: presentTrip(trip) });
}));

router.patch("/:id/packing/:itemId", asyncHandler(async (req, res) => {
  const trip = await togglePackingItem(req.userId, req.params.id, req.params.itemId);
  res.json({ trip: presentTrip(trip) });
}));

router.delete("/:id/packing/:itemId", asyncHandler(async (req, res) => {
  const trip = await removePackingItem(req.userId, req.params.id, req.params.itemId);
  res.json({ trip: presentTrip(trip) });
}));

router.post("/:id/contacts", asyncHandler(async (req, res) => {
  const input = contactSchema.parse(req.body);
  const trip = await addContact(req.userId, req.params.id, input);
  res.status(201).json({ trip: presentTrip(trip) });
}));

router.delete("/:id/contacts/:contactId", asyncHandler(async (req, res) => {
  const trip = await removeContact(req.userId, req.params.id, req.params.contactId);
  res.json({ trip: presentTrip(trip) });
}));

router.delete("/:id/days/:date/activities/:activityId", asyncHandler(async (req, res) => {
  const trip = await removeActivity(req.userId, req.params.id, req.params.date, req.params.activityId);
  res.json({ trip: presentTrip(trip) });
}));

export default router;
