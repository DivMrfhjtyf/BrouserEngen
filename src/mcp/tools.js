import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { createJob, getJob, listJobs } from "../services/jobs.js";

const jobIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Provide a valid job ID.");

function textResult(value) {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

export function createMcpServer() {
  const server = new McpServer({ name: "brouserengen", version: "0.2.0" });

  server.registerTool(
    "run_blender_script",
    {
      title: "Queue Blender Render",
      description: "Submit a Blender Python script for rendering. The script is stored as a queued job; it does not run until the isolated Blender worker is installed and active. Only submit scripts you trust.",
      inputSchema: z.strictObject({
        script: z.string().min(1).max(Number(process.env.MAX_SCRIPT_BYTES || 20000))
          .describe("Blender Python script source code.")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
    },
    async ({ script }) => {
      const job = await createJob(script);
      return textResult({ message: "Render job accepted and queued.", job });
    }
  );

  server.registerTool(
    "check_job",
    {
      title: "Check Render Job",
      description: "Check the current status and result details for a Blender render job.",
      inputSchema: z.strictObject({ job_id: jobIdSchema.describe("Job ID returned when the render was submitted.") }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
    },
    async ({ job_id }) => {
      const job = await getJob(job_id);
      if (!job) throw new Error("Job not found. Check the job ID.");
      return textResult(job);
    }
  );

  server.registerTool(
    "list_jobs",
    {
      title: "List Render Jobs",
      description: "List recent Blender render jobs, newest first.",
      inputSchema: z.strictObject({
        limit: z.number().int().min(1).max(50).default(20),
        offset: z.number().int().min(0).default(0)
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
    },
    async ({ limit, offset }) => textResult(await listJobs({ limit, offset }))
  );

  server.registerTool(
    "get_download_link",
    {
      title: "Get Render Download Link",
      description: "Get the authenticated download URL for a completed Blender render. The caller must send the same Bearer token when opening the URL.",
      inputSchema: z.strictObject({ job_id: jobIdSchema.describe("Completed job ID.") }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
    },
    async ({ job_id }) => {
      const job = await getJob(job_id);
      if (!job) throw new Error("Job not found. Check the job ID.");
      if (job.status !== "completed") throw new Error(`Render is not ready. Current status: ${job.status}.`);
      const base = (process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/+$/, "");
      return textResult({ job_id, download_url: `${base}/downloads/${job_id}` });
    }
  );

  return server;
}
