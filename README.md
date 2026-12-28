# BrouserEngen

A single-owner remote MCP server for submitting Blender renders from Claude or a browser dashboard. Blender runs on a Linux x86_64 server; the Android phone is only a client.

## Current implementation status

This repository is being built in parts. The first foundation commit establishes the Node.js project manifest, container foundations, environment template, and security defaults. The Express application, MCP tools, job queue, MongoDB models, GraphQL API, dashboard, and test scene are added in subsequent implementation steps.

## Planned architecture

- Express application with long-token authentication.
- Official MCP TypeScript SDK v2 using Streamable HTTP.
- MongoDB/Mongoose job history.
- One-at-a-time render queue with a hard job timeout.
- Separate headless Blender Linux x86_64 worker.
- EJS dashboard and GraphQL jobs API.
- Shared render volume for generated output.

## Security

- Never commit `.env`; it is ignored by Git.
- Do not put the application token in Blender command arguments or Blender environment variables.
- AI-generated Blender Python is arbitrary code and must be treated as untrusted. A worker container is a containment boundary, not a guarantee that arbitrary scripts are harmless.
- The Compose network is internal to the Docker project. Do not publish MongoDB or the worker to the public internet.
- Use a private server and a strong, unique token.

## Initial setup

1. Clone this repository in GitHub Codespaces or on a Linux x86_64 server.
2. Copy `.env.example` to `.env`.
3. Generate a high-entropy token and set `APP_TOKEN` in `.env`.
4. Start services with `docker compose up --build`.

The application entry point and worker orchestration are added in later parts, so this initial foundation is not yet a runnable service.

## Versions checked on 28 December 2026

- Node.js 26.13.1 LTS
- Official MCP server SDK 2.6.0
- MCP Express adapter 2.0.3
- MCP Node adapter 2.1.3 (Node Streamable HTTP transport)
- Express 5.3.0
- EJS 7.0.2
- GraphQL.js 17.1.0
- Mongoose 9.13.7
- Blender 5.3.0 Linux x86_64

Exact npm package versions are pinned in `package.json`. Blender's official Linux x86_64 archive is downloaded from the Blender 5.3 release directory.

## Not tested yet

No Docker image build, npm installation, Blender render, MCP client connection, database connection, or deployment has been run yet. This is a foundation commit, not a production-ready server.
