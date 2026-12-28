import "dotenv/config";

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const appToken = required("APP_TOKEN");
if (appToken.length < 32) {
  throw new Error("APP_TOKEN must be at least 32 characters long. Generate a random secret; do not reuse a password.");
}
const dashboardUsername = process.env.DASHBOARD_USERNAME?.trim() || "owner";
const dashboardPassword = required("DASHBOARD_PASSWORD");
if (dashboardPassword.length < 16) {
  throw new Error("DASHBOARD_PASSWORD must be at least 16 characters long. Set a private password in .env.");
}

export const config = Object.freeze({
  appToken,
  dashboardUsername,
  dashboardPassword,
  port: Number(process.env.PORT || 3000),
  mongodbUri: required("MONGODB_URI"),
  renderRoot: process.env.RENDER_ROOT || "/data/renders",
  jobTimeoutSeconds: Number(process.env.JOB_TIMEOUT_SECONDS || 600),
  maxScriptBytes: Number(process.env.MAX_SCRIPT_BYTES || 20000),
  blenderWorkerImage: process.env.BLENDER_WORKER_IMAGE || "brouserengen-blender:5.3.0"
});

if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}
if (!Number.isInteger(config.jobTimeoutSeconds) || config.jobTimeoutSeconds < 1) {
  throw new Error("JOB_TIMEOUT_SECONDS must be a positive integer.");
}
if (!Number.isInteger(config.maxScriptBytes) || config.maxScriptBytes < 1) {
  throw new Error("MAX_SCRIPT_BYTES must be a positive integer.");
}
