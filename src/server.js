import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import mongoose from "mongoose";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpServer } from "./mcp/tools.js";
import { getJobForDownload, listJobs } from "./services/jobs.js";
import { requireBearerToken, requireDashboardLogin, requireEitherOwnerAuth } from "./auth.js";
import { startRenderWorker } from "./services/worker.js";

const {
  PORT = "3000",
  MONGODB_URI = "mongodb://127.0.0.1:27017/brouserengen",
  RENDER_ROOT = "/data/renders"
} = process.env;

const app = express();
app.disable("x-powered-by");
app.set("view engine", "ejs");
app.set("views", path.resolve(process.cwd(), "views"));

// Protect every route. Browser pages use the configured dashboard username and password;
// MCP, health and GraphQL use Bearer. Downloads accept either method.
app.use((req, res, next) => {
  if (req.path === "/" || req.path === "/dashboard" || req.path.startsWith("/assets/")) {
    return requireDashboardLogin(req, res, next);
  }
  if (req.path.startsWith("/downloads/")) {
    return requireEitherOwnerAuth(req, res, next);
  }
  return requireBearerToken(req, res, next);
});

app.use(express.json({ limit: "1mb" }));
app.use("/assets", express.static(path.resolve(process.cwd(), "public"), { fallthrough: false, index: false }));

app.get("/", (req, res) => res.redirect("/dashboard"));

app.get("/dashboard", async (req, res, next) => {
  try {
    const result = await listJobs({ limit: 30, offset: 0 });
    res.render("dashboard", { jobs: result.jobs, total: result.total });
  } catch (error) {
    next(error);
  }
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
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

app.use((req, res) => res.status(404).send("Not found."));

app.use((error, req, res, next) => {
  console.error("Request failed:", error?.message || "Unknown error");
  if (res.headersSent) return next(error);
  res.status(error.status || 500).json({
    error: error.status && error.status < 500 ? error.message : "Internal server error."
  });
});

await mongoose.connect(MONGODB_URI);
startRenderWorker();
const port = Number(PORT);
app.listen(port, "0.0.0.0", () => {
  console.log(`BrouserEngen API listening on port ${port}`);
});
