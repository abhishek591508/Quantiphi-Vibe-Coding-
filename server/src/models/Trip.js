import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  destinationId: { type: mongoose.Schema.Types.ObjectId, default: null },
  title: { type: String, required: true, trim: true },
  startTime: { type: String, default: "" },
  notes: { type: String, default: "" },
  estimatedCost: { type: Number, default: 0 },
  actualCost: { type: Number, default: 0 },
});

const daySchema = new mongoose.Schema({
  date: { type: String, required: true },
  activities: { type: [activitySchema], default: [] },
});

const destinationSchema = new mongoose.Schema({
  placeId: { type: String, default: "" },
  name: { type: String, required: true, trim: true },
  address: { type: String, default: "" },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  rating: { type: Number, default: null },
  notes: { type: String, default: "" },
});

const packingItemSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  packed: { type: Boolean, default: false },
});

const contactSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  note: { type: String, default: "" },
});

const documentSchema = new mongoose.Schema({
  originalName: { type: String, required: true },
  storedName: { type: String, required: true },
  mimeType: { type: String, default: "" },
  extractedText: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

// One trip document holds destinations, days, and files.
// Chat messages live in their own collection because they grow on every question.
const tripSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    currency: { type: String, default: "INR" },
    budgetLimit: { type: Number, default: null },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    destinations: { type: [destinationSchema], default: [] },
    days: { type: [daySchema], default: [] },
    documents: { type: [documentSchema], default: [] },
    packingItems: { type: [packingItemSchema], default: [] },
    contacts: { type: [contactSchema], default: [] },
  },
  { timestamps: true }
);

export const Trip = mongoose.model("Trip", tripSchema);
