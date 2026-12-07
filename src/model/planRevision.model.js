import mongoose from "mongoose";

const planRevisionSchema = new mongoose.Schema(
  {
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Plan",
      required: true,
      index: true,
    },
    version: {
      type: Number,
      required: true,
    },
    // Full snapshot of the plan document before this change
    snapshot: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    // Human-readable summary of what changed, e.g. "monthlyInterest: 1.2 → 1.5"
    changeSummary: {
      type: [String],
      default: [],
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
    changedByName: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export default mongoose.model("PlanRevision", planRevisionSchema);
