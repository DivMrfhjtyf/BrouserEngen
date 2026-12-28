import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed", "cancelled"],
      default: "queued",
      index: true
    },
    script: { type: String, required: true, select: false },
    outputPath: { type: String, default: null },
    outputName: { type: String, default: null },
    errorMessage: { type: String, default: null },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

jobSchema.index({ createdAt: -1 });

export const Job = mongoose.model("Job", jobSchema);
