// Shared handler for every /v12-be/** route of the vote frontend.
//
// The vote app talks to a backend that only exposes plain HTTP on a
// non-standard port (http://154.37.215.62:18000), so this is a Node Function
// proxy instead of a plain `rewrites` entry: the rewrite layer of the platform
// is not guaranteed to dial arbitrary ports, while a Function can.
//
// The routes mirror packages/vote/vite.config.ts (dev) and
// Dockerfile.vote.template (nginx) of the Touhou-Vote repository:
//
//   /v12-be/vote-objects/*      -> /api/v1/vote-objects/*
//   /v12-be/questionnaire/*     -> /api/v1/questionnaire/*
//   /v12-be/doujin/api          -> /api/v1/scraper/scrape
//   /v12-be/<anything else>     -> /<anything else>   (graphql, user-token-status, ...)
//
// Each public path lives in its own Function file next to this one, because a
// Vercel Function is only reachable at its own path. Files starting with `_`
// are not deployed as Functions.
const http = require("node:http");
const https = require("node:https");

// Overridable per environment; the default is the current vote backend.
const BACKEND_ORIGIN = new URL(
  process.env.VOTE_BACKEND_ORIGIN || "http://154.37.215.62:18000"
);
if (BACKEND_ORIGIN.protocol !== "http:" && BACKEND_ORIGIN.protocol !== "https:") {
  throw new Error(`VOTE_BACKEND_ORIGIN must be http(s), got ${BACKEND_ORIGIN.protocol}`);
}
const BACKEND_TRANSPORT = BACKEND_ORIGIN.protocol === "https:" ? https : http;
const BACKEND_PORT =
  Number(BACKEND_ORIGIN.port) || (BACKEND_ORIGIN.protocol === "https:" ? 443 : 80);

// Long-running vote queries are cheap; keep a hard stop below the Function
// maximum so the client receives a real 502 instead of a platform timeout.
const UPSTREAM_TIMEOUT_MS = 120_000;

const agent = new BACKEND_TRANSPORT.Agent({ keepAlive: true, maxSockets: 64 });

// RFC 9110: a proxy must not forward hop-by-hop headers.
const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function copyEndToEndHeaders(source) {
  const headers = {};
  for (const [name, value] of Object.entries(source)) {
    if (value === undefined) continue;
    const key = name.toLowerCase();
    if (HOP_BY_HOP_HEADERS.has(key)) continue;
    headers[key] = value;
  }
  return headers;
}

function firstHeaderValue(value) {
  if (Array.isArray(value)) return (value[0] || "").trim();
  return (value || "").toString().split(",")[0].trim();
}

/**
 * Build the handler for one backend endpoint.
 *
 * @param {string} upstreamPath Absolute path on the vote backend.
 * @returns {(req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) => void}
 */
function createVoteProxy(upstreamPath) {
  if (!upstreamPath.startsWith("/")) {
    throw new Error(`upstreamPath must start with "/": ${upstreamPath}`);
  }

  return function voteProxyHandler(req, res) {
    const requestHeaders = copyEndToEndHeaders(req.headers);

    // Match the nginx reference: the backend sees the public host and the
    // original client address, not the Function's internal host.
    const publicHost =
      firstHeaderValue(req.headers["x-forwarded-host"]) ||
      firstHeaderValue(req.headers["host"]) ||
      "touhou.vote";
    const clientIp =
      firstHeaderValue(req.headers["x-real-ip"]) ||
      firstHeaderValue(req.headers["x-forwarded-for"]);

    requestHeaders.host = publicHost;
    requestHeaders["x-forwarded-host"] = publicHost;
    requestHeaders["x-forwarded-proto"] =
      firstHeaderValue(req.headers["x-forwarded-proto"]) || "https";
    if (clientIp) {
      requestHeaders["x-real-ip"] = clientIp;
      // Keep the whole chain Vercel received instead of collapsing it.
      requestHeaders["x-forwarded-for"] = Array.isArray(req.headers["x-forwarded-for"])
        ? req.headers["x-forwarded-for"].join(", ")
        : req.headers["x-forwarded-for"] || clientIp;
    }

    // The rewrite keeps the client query string; forward it untouched
    // (e.g. /v12-be/vote-objects/characters?vote_year=12).
    const url = req.url || "";
    const queryIndex = url.indexOf("?");
    const search = queryIndex === -1 ? "" : url.slice(queryIndex);

    const upstream = BACKEND_TRANSPORT.request(
      {
        host: BACKEND_ORIGIN.hostname,
        port: BACKEND_PORT,
        method: req.method,
        path: upstreamPath + search,
        headers: requestHeaders,
        agent,
      },
      (upstreamRes) => {
        const responseHeaders = copyEndToEndHeaders(upstreamRes.headers);
        res.writeHead(upstreamRes.statusCode || 502, responseHeaders);
        upstreamRes.pipe(res);
        upstreamRes.on("error", () => res.destroy());
      }
    );

    upstream.setTimeout(UPSTREAM_TIMEOUT_MS, () => {
      upstream.destroy(new Error("vote backend timeout"));
    });

    upstream.on("error", (error) => {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      res.writeHead(502, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "vote backend unavailable", detail: error.message }));
    });

    req.on("aborted", () => upstream.destroy());
    req.pipe(upstream);
  };
}

module.exports = { createVoteProxy };
