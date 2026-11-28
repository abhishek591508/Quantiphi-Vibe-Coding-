import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: "Trip", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    mode: { type: String, enum: ["itinerary", "documents"], required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    proposal: { type: mongoose.Schema.Types.Mixed, default: null },
    proposalStatus: {
      type: String,
      enum: ["none", "pending", "accepted", "dismissed"],
      default: "none",
    },
  },
  { timestamps: true }
);

export const Message = mongoose.model("Message", messageSchema);
