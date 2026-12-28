# BrouserEngen

A single-owner remote MCP server for submitting Blender renders from Claude or a browser dashboard. Blender is intended to run on a Linux x86_64 server; an Android phone is only a client.

## Current implementation status

The repository is being built in parts.

Implemented so far:
- Express application entry point and MongoDB connection.
- Owner-only HTTP authentication.
- MCP Streamable HTTP endpoint using the official MCP TypeScript SDK v2.
- MCP tools to queue a Blender script, check a job, list jobs, and request a download link.
- MongoDB job model and job-history service.
- EJS owner dashboard showing recent jobs.
- Authenticated render download route with path containment checks.
- Docker application image includes the EJS view and dashboard assets.

Not implemented yet:
- The isolated Blender worker and its one-job-at-a-time execution loop.
- GraphQL jobs API.
- Blender vertical 9:16 sample scene and render verification.
- End-to-end Docker / Codespaces / Claude connection tests.

A job can be stored as queued in MongoDB, but it will not render until the worker is added and running.

## Architecture

- Express application with a long random owner token.
- Official MCP TypeScript SDK v2 using Streamable HTTP at `/mcp`.
- MongoDB/Mongoose job history.
- One-at-a-time Blender worker (planned).
- Separate headless Blender Linux x86_64 container (planned).
- EJS dashboard at `/dashboard`.
- Authenticated render downloads under `/downloads/:jobId`.
- GraphQL jobs API (planned).

## Authentication

- MCP, health, and API routes use `Authorization: Bearer <APP_TOKEN>`.
- Browser dashboard uses HTTP Basic authentication with `DASHBOARD_USERNAME` (defaults to `owner`) and the private `DASHBOARD_PASSWORD` set in `.env`.
- Download links accept either Bearer authentication or the dashboard's Basic authentication.
- Use HTTPS whenever the service is reachable over the internet.
- Never put the token in a URL, Blender script, Blender process arguments, or Blender environment.

## Security notes

- Never commit `.env`; it is ignored by Git.
- AI-generated Blender Python is arbitrary code. It can read/write files, run subprocesses, consume all CPU/RAM, and may attempt network access. Only submit scripts you trust.
- The planned worker container is a containment boundary, not a guarantee that arbitrary scripts are harmless.
- Do not publish MongoDB or the Blender worker directly to the public internet.
- Use a strong, unique random token of at least 32 characters.

## Initial setup (not yet end-to-end verified)

1. Open this repository in GitHub Codespaces or on a Linux x86_64 server.
2. Copy `.env.example` to `.env`.
3. Generate a high-entropy random token and set `APP_TOKEN` in `.env`.
4. Start MongoDB and the app with Docker Compose.
5. Set `DASHBOARD_USERNAME=owner` and choose a private `DASHBOARD_PASSWORD` with at least 16 characters in `.env`. Do not commit this file.
6. Open the dashboard using HTTP Basic authentication with that username and password.

The render worker and GraphQL endpoint are still being implemented, so do not treat the project as a finished rendering service yet.

## Pinned versions

The project pins Node.js and package versions in `package.json` and the Dockerfiles. Verify the current official release versions again before production deployment.

## Testing status

The GitHub files have been updated, but no Docker image build, npm installation, live MongoDB connection, Blender render, MCP client connection, or deployment has been executed in this session. The dashboard and server code therefore remain unverified at runtime.
