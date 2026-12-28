import { createHash, timingSafeEqual } from "node:crypto";
import { config } from "./config.js";

function sameSecret(candidate, expected) {
  const candidateHash = createHash("sha256").update(candidate).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(candidateHash, expectedHash);
}

function unauthorized(res, scheme = "Basic") {
  const challenge = scheme === "Basic"
    ? 'Basic realm="BrouserEngen owner dashboard", charset="UTF-8"'
    : 'Bearer realm="BrouserEngen MCP"';
  res.set("WWW-Authenticate", challenge);
  return res.status(401).send("Authentication required.");
}

export function requireBearerToken(req, res, next) {
  const header = req.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match || !sameSecret(match[1], config.appToken)) return unauthorized(res, "Bearer");
  return next();
}

export function requireDashboardLogin(req, res, next) {
  const header = req.get("authorization") || "";
  const match = /^Basic\s+([A-Za-z0-9+/=]+)$/i.exec(header);
  if (!match) return unauthorized(res);

  let decoded;
  try {
    decoded = Buffer.from(match[1], "base64").toString("utf8");
  } catch {
    return unauthorized(res);
  }

  const separator = decoded.indexOf(":");
  if (separator < 0) return unauthorized(res);
  const username = decoded.slice(0, separator);
  const password = decoded.slice(separator + 1);

  if (!sameSecret(username, config.dashboardUsername) || !sameSecret(password, config.dashboardPassword)) {
    return unauthorized(res);
  }
  return next();
}

export function requireEitherOwnerAuth(req, res, next) {
  const header = req.get("authorization") || "";
  const bearer = /^Bearer\s+(.+)$/i.exec(header);
  if (bearer && sameSecret(bearer[1], config.appToken)) return next();
  return requireDashboardLogin(req, res, next);
}
