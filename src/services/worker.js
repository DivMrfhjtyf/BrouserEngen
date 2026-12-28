import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { randomUUID } from "node:crypto";
import { Job } from "../models/job.js";

const renderRoot = path.resolve(process.env.RENDER_ROOT || "/data/renders");
const blenderPath = process.env.BLENDER_PATH || "/usr/local/bin/blender";
const timeoutMs = Math.max(1, Number(process.env.JOB_TIMEOUT_SECONDS || 600)) * 1000;
const pollMs = Math.max(500, Number(process.env.WORKER_POLL_MS || 2000));
let stopping = false;
let active = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function claimJob() {
  return Job.findOneAndUpdate(
    { status: "queued" },
    { $set: { status: "running", startedAt: new Date(), errorMessage: null } },
    { sort: { createdAt: 1 }, returnDocument: "after" }
  ).select("+script");
}

function runBlender(scriptPath, outputPath) {
  return new Promise((resolve, reject) => {
    // Deliberately pass a minimal environment: application secrets are not inherited.
    const child = spawn(blenderPath, [
      "--background",
      "--factory-startup",
    // Without this, Blender exits with code 0 even when the script raises an error.
    "--python-exit-code",
    "1",
      "--python",
      scriptPath
    ], {
      cwd: os.tmpdir(),
      env: {
        PATH: "/usr/local/bin:/usr/bin:/bin",
        HOME: os.tmpdir(),
        TMPDIR: os.tmpdir(),
        LANG: "C.UTF-8",
        RENDER_OUTPUT: outputPath
      },
      stdio: ["ignore", "pipe", "pipe"]
    });

    let output = "";
    const collect = (chunk) => {
      output = (output + chunk.toString()).slice(-12000);
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);

    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), 5000).unref();
    }, timeoutMs);

    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once("close", (code, signal) => {
      clearTimeout(timer);
      if (code === 0) resolve(output);
      else reject(new Error(`Blender exited with code ${code ?? "unknown"} (signal ${signal ?? "none"}). ${output}`));
    });
  });
}

async function processOneJob() {
  const job = await claimJob();
  if (!job) return false;

  const jobId = String(job._id);
  const scriptPath = path.join(os.tmpdir(), `brouserengen-${jobId}-${randomUUID()}.py`);
  const outputName = `${jobId}.png`;
  const outputPath = path.join(renderRoot, outputName);

  try {
    await fs.mkdir(renderRoot, { recursive: true });
    // The submitted script builds the scene. The appended section performs one PNG render.
    const finalScript = `${job.script}\n\nimport bpy\n\nscene = bpy.context.scene\nscene.render.image_settings.file_format = "PNG"\nscene.render.filepath = bpy.path.abspath("${outputPath}")\nif scene.render.engine == "CYCLES":\n    scene.cycles.device = "CPU"\nbpy.ops.render.render(write_still=True)\n`;
    await fs.writeFile(scriptPath, finalScript, { mode: 0o600 });
    await runBlender(scriptPath, outputPath);

    const stat = await fs.stat(outputPath);
    if (!stat.isFile() || stat.size < 1) throw new Error("Blender finished but did not create a valid PNG file.");

    await Job.updateOne(
      { _id: job._id, status: "running" },
      { $set: { status: "completed", outputPath, outputName, finishedAt: new Date(), errorMessage: null } }
    );
  } catch (error) {
    await Job.updateOne(
      { _id: job._id, status: "running" },
      {
        $set: {
          status: "failed",
          finishedAt: new Date(),
          errorMessage: String(error?.message || "Render failed").slice(-2000)
        }
      }
    );
  } finally {
    await fs.rm(scriptPath, { force: true }).catch(() => {});
  }
  return true;
}

export function startRenderWorker() {
  if (active) return;
  active = true;
  console.log("Blender render worker started; polling MongoDB for queued jobs.");

  void (async () => {
    // A restart kills any render in progress. Close those jobs, or they block new submissions forever.
    try {
      await Job.updateMany(
        { status: "running" },
        { $set: { status: "failed", finishedAt: new Date(), errorMessage: "Server restarted during the render." } }
      );
    } catch (error) {
      console.error("Could not close interrupted jobs:", error?.message || error);
    }

    while (!stopping) {
      try {
        const processed = await processOneJob();
        if (!processed) await sleep(pollMs);
      } catch (error) {
        console.error("Render worker loop error:", error?.message || error);
        await sleep(pollMs);
      }
    }
  })();
}

export function stopRenderWorker() {
  stopping = true;
}
