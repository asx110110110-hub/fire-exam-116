import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json; charset=utf-8"
};

const BLOCKED_FILES = new Set([
  "server.js",
  "package.json",
  "package-lock.json",
  "bun.lock",
  "bun.lockb",
  "firestore.rules",
  "firebase-blueprint.json",
  "handoff.md",
  "readme.md"
]);

const BLOCKED_PREFIXES = [
  "/node_modules/",
  "/gas-sync/",
  "/functions/",
  "/.git/"
];

function resolveStaticPath(rawUrl) {
  let pathname = "/";
  try {
    pathname = decodeURIComponent(new URL(rawUrl || "/", "http://localhost").pathname);
  } catch {
    return null;
  }
  if (pathname === "/") pathname = "/index.html";
  const normalized = path.posix.normalize(pathname);
  if (!normalized.startsWith("/") || normalized.includes("..")) return null;
  const lower = normalized.toLowerCase();
  if (lower.split("/").some((seg) => seg.startsWith("."))) return null;
  if (BLOCKED_PREFIXES.some((prefix) => lower.startsWith(prefix))) return null;
  const base = path.posix.basename(lower);
  if (BLOCKED_FILES.has(base)) return null;

  const fullPath = path.join(__dirname, normalized);
  if (!fullPath.startsWith(__dirname + path.sep) && fullPath !== __dirname) return null;
  return fullPath;
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  const filePath = resolveStaticPath(req.url);
  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const headers = {
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // Allow Google Sign-In popup communication cleanly across browsers
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    "Cache-Control": ext === ".html" || ext === ".js" || ext === ".css" ? "no-cache" : "public, max-age=3600"
  };

  res.writeHead(200, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`FireExam 116 listening on http://localhost:${PORT}`);
});
