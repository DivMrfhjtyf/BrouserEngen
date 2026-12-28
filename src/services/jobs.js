import mongoose from "mongoose";
import { Job } from "../models/job.js";

function publicJob(job) {
  if (!job) return null;
  return {
    id: String(job._id),
    status: job.status,
    outputName: job.outputName ?? null,
    errorMessage: job.errorMessage ?? null,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt
  };
}

export async function createJob(script) {
  const active = await Job.exists({ status: { $in: ["queued", "running"] } });
  if (active) {
    const error = new Error("A render job is already queued or running. Wait for it to finish before submitting another.");
    error.status = 409;
    throw error;
  }

  const job = await Job.create({ script, status: "queued" });
  return publicJob(job);
}

export async function getJob(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const job = await Job.findById(id).select("-script").lean();
  return publicJob(job);
}

export async function listJobs({ limit = 20, offset = 0 } = {}) {
  const [rows, total] = await Promise.all([
    Job.find().select("-script").sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
    Job.countDocuments()
  ]);
  return {
    jobs: rows.map(publicJob),
    total,
    limit,
    offset,
    hasMore: offset + rows.length < total
  };
}

export async function getJobForDownload(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Job.findById(id).select("status outputPath outputName").lean();
}
