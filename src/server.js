import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import mongoose from "mongoose";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpServer } from "./mcp/tools.js";
import { getJobForDownload } from "./services/jobs.js";

const {
  APP_TOKEN,
  PORT = "3000",
  MONGODB_URI = "mongodb://127.0.0.1:27017/brouserengen",
  RENDER_ROOT = "/data/renders"
} = process.env;

if (!APP_TOKEN || APP_TOKEN.length < 32) {
  throw new Error("APP_TOKEN is required and must contain at least 32 characters.");
}

function tokenMatches(candidate) {
  if (typeof candidate !== "string") return false;
  const expected = Buffer.from(APP_TOKEN);
  const received = Buffer.from(candidate);
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

function requireToken(req, res, next) {
  const header = req.get("authorization") || "";
  const match = /^Bearer (.+)$/i.exec(header);
  if (!match || !tokenMatches(match[1])) {
    return res.status(401).json({ error: "Unauthorized. Send Authorization: Bearer <APP_TOKEN>." });
  }
  next();
}

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(requireToken);

app.get("/health", (req, res) => {
  res.json({ ok: true, database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.get("/downloads/:jobId", async (req, res, next) => {
  try {
    const job = await getJobForDownload(req.params.jobId);
    if (!job) return res.status(404).json({ error: "Job not found." });
    if (job.status !== "completed" || !job.outputPath) {
      return res.status(409).json({ error: "The render is not ready for download." });
    }

    const root = path.resolve(RENDER_ROOT);
    const filePath = path.resolve(job.outputPath);
    if (!filePath.startsWith(root + path.sep) || !fs.existsSync(filePath)) {
      return res.status(404).json({ error: "Render file is unavailable." });
    }
    return res.download(filePath, job.outputName || path.basename(filePath));
  } catch (error) {
    next(error);
  }
});

const mcpHandler = createMcpHandler(createMcpServer);
const nodeMcpHandler = toNodeHandler(mcpHandler);
app.all("/mcp", (req, res) => {
  void nodeMcpHandler(req, res, req.body);
});

app.use((error, req, res, next) => {
  console.error("Request failed:", error?.message || "Unknown error");
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({
    error: error.status && error.status < 500 ? error.message : "Internal server error."
  });
});

await mongoose.connect(MONGODB_URI);
const port = Number(PORT);
app.listen(port, "0.0.0.0", () => {
  console.log(`BrouserEngen API listening on port ${port}`);
});
