# BrouserEngen

A single-owner remote MCP server for submitting Blender renders from Claude or a browser dashboard. Blender runs headlessly on a Linux x86_64 server; an Android phone is only a client.

## Current implementation status

Implemented in the repository:
- Express application entry point and MongoDB connection.
- Owner-only HTTP authentication.
- MCP Streamable HTTP endpoint and tools to queue a Blender script, check a job, list jobs, and request a download link.
- MongoDB job model and job-history service.
- EJS owner dashboard and authenticated render download route.
- A MongoDB polling worker that claims one queued job at a time.
- A Docker application image that installs Blender and starts the worker with the web application.

Still to do:
- GraphQL jobs API.
- Vertical 9:16 sample scene and verified render.
- End-to-end Docker / Render / Claude connection tests.
- Video rendering (the current worker produces PNG still images).

A queued job should be processed automatically after the updated Docker image is built and deployed, provided MongoDB and the render storage are available.

## Architecture

- Express application and owner authentication.
- MCP Streamable HTTP endpoint at `/mcp`.
- MongoDB/Mongoose job history and atomic job claiming.
- One render worker loop started after MongoDB connects.
- Blender installed in the same Docker image as the web application.
- EJS dashboard at `/dashboard`.
- Authenticated PNG downloads under `/downloads/:jobId`.

## Authentication

- MCP, health, and API routes use `Authorization: Bearer <APP_TOKEN>`.
- Browser dashboard uses HTTP Basic authentication with `DASHBOARD_USERNAME` (defaults to `owner`) and the private `DASHBOARD_PASSWORD` set in the deployment environment.
- Download links accept either Bearer authentication or dashboard Basic authentication.
- Use HTTPS whenever the service is reachable over the internet.
- The Blender child process receives a minimal environment and is not passed the application token.

## Security warning

Blender Python scripts are arbitrary code. A submitted script can read and write files available to the worker user, run subprocesses, consume CPU/RAM, and may attempt network access. The worker has a timeout, but this does not make untrusted scripts safe. Only submit scripts you trust. The worker currently runs in the same container as the web application; this is a practical first deployment step, not a strong isolation boundary. Do not expose MongoDB publicly.

## Deploying the worker

1. Commit/push the latest repository changes (the worker is already committed by the assistant).
2. In Render, open the existing BrouserEngen web service.
3. Confirm it is configured to build from this GitHub repository using the root `Dockerfile`.
4. Trigger **Manual Deploy → Deploy latest commit** (or wait for automatic deploy).
5. Wait for the Docker build and deployment to finish. The build now downloads Blender, so it will take longer and use more disk than the previous image.
6. Open the dashboard again. Submit a trusted Blender Python script through the MCP tool; the job should move from queued to running and then completed or failed.
7. If the build fails, open Render's deploy logs and share the first error section. Do not share secret environment values.

Required Render environment variables:
- `APP_TOKEN`: random secret of at least 32 characters.
- `DASHBOARD_USERNAME`: optional; defaults to `owner`.
- `DASHBOARD_PASSWORD`: private password of at least 16 characters.
- `MONGODB_URI`: connection string to a reachable MongoDB database.
- `PUBLIC_BASE_URL`: public HTTPS base URL, used to build download links.
- `RENDER_ROOT`: defaults to `/data/renders`; configure persistent storage if your hosting plan supports it.

The current worker writes PNG files to `RENDER_ROOT`. On Render, make sure this path is on a persistent disk attached to the web service if you need renders to survive restarts or redeploys. A separate Render service does not automatically share this filesystem.

## Local Docker setup

1. Copy `.env.example` to `.env`.
2. Generate a random token (for example, `openssl rand -hex 32`) and set `APP_TOKEN`.
3. Set a private `DASHBOARD_PASSWORD` with at least 16 characters.
4. Set `MONGODB_URI=mongodb://mongo:27017/brouserengen` for Docker Compose.
5. Run `docker compose up --build`.
6. Open the dashboard at `http://localhost:3000` and sign in with your dashboard username/password.

Never commit `.env`.

## Pinned versions

Node.js and npm dependencies are pinned in `package.json`; Blender is pinned in the Dockerfile build arguments. Verify official releases before changing these pins.

## Testing status

The repository files have been updated, but no Docker build, npm install/check, live MongoDB connection, Blender render, or Render deployment has been run in this session. The worker implementation is therefore not yet runtime-verified.
