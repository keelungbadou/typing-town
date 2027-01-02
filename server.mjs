// 零依賴本機開發伺服器：同時提供靜態檔案與 /api/npc-chat、/api/auth、/api/players
// 金鑰與 Firebase 憑證僅在伺服器端記憶體讀取（絕不寫入前端、絕不印出）
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import npcChatHandler from "./api/npc-chat.js";
import authHandler from "./api/auth.js";
import playersHandler from "./api/players.js";
import versionHandler from "./api/version.js";
import mailHandler from "./api/mail.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const CAP_DIR = "c:\\My_Project\\國中會考複習網";

function loadLocalEnv() {
  // 1) AGNES_API_KEYS (sk-...)
  if (!process.env.AGNES_API_KEYS) {
    try {
      const p = path.join(CAP_DIR, "api_key.txt");
      if (fs.existsSync(p)) {
        const keys = [...new Set(fs.readFileSync(p, "utf8").split(/[\r\n,\s]+/).map((s) => s.trim()).filter((s) => s.startsWith("sk-")))];
        if (keys.length) {
          process.env.AGNES_API_KEYS = keys.join(",");
          console.log(`[AI] Loaded ${keys.length} Agnes API key(s).`);
        }
      }
    } catch {}
  }
  // 2) GEMINI_API_KEYS (AQ. / AIza)
  if (!process.env.GEMINI_API_KEYS) {
    try {
      const p = path.join(CAP_DIR, "api_key-gemini.txt");
      if (fs.existsSync(p)) {
        const keys = [...new Set(fs.readFileSync(p, "utf8").split(/[\r\n,\s]+/).map((s) => s.trim()).filter((s) => s.startsWith("AQ.") || s.startsWith("AIza")))];
        if (keys.length) {
          process.env.GEMINI_API_KEYS = keys.join(",");
          console.log(`[AI] Loaded ${keys.length} Gemini API key(s).`);
        }
      }
    } catch {}
  }
  // 3) Firebase RTDB env from CAP .env.local
  if (!process.env.FIREBASE_RTDB_URL || !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      const envPath = path.join(CAP_DIR, ".env.local");
      if (fs.existsSync(envPath)) {
        for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
          const m = line.match(/^(FIREBASE_RTDB_URL|FIREBASE_SERVICE_ACCOUNT_JSON)=(.*)$/);
          if (!m) continue;
          let val = m[2].trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
          if (!process.env[m[1]]) process.env[m[1]] = val;
        }
        if (process.env.FIREBASE_RTDB_URL) console.log("[DB] Loaded Firebase RTDB config from local CAP .env.local.");
      }
    } catch {}
  }
}

loadLocalEnv();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

function makeResShim(res) {
  return {
    status(code) { res.statusCode = code; return this; },
    json(obj) { res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(obj)); },
    getHeader(k) { return res.getHeader(k); },
    setHeader(k, v) { res.setHeader(k, v); },
    end(x) { res.end(x); },
  };
}

const API_ROUTES = {
  "/api/npc-chat": npcChatHandler,
  "/api/auth": authHandler,
  "/api/players": playersHandler,
  "/api/version": versionHandler,
  "/api/mail": mailHandler,
};

const server = http.createServer(async (req, res) => {
  let urlPath = "/";
  try {
    urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch {
    res.statusCode = 400;
    res.end("Bad Request");
    return;
  }
  const apiHandler = API_ROUTES[urlPath];
  if (apiHandler) {
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 500_000) req.destroy(); });
    req.on("end", async () => {
      try {
        await apiHandler({ method: req.method, url: req.url, headers: req.headers, body: raw }, makeResShim(res));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ ok: false, fallback: true, error: err?.message || "server error" }));
      }
    });
    return;
  }

  const rootDir = path.resolve(__dirname);
  const relPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.join(rootDir, relPath);
  const resolved = path.resolve(filePath);
  const lowerRel = relPath.toLowerCase();
  const isBlocked = lowerRel.split(/[\\/]/).some((seg) => seg.startsWith("."))
    || lowerRel.startsWith("api/") || lowerRel.startsWith("api\\")
    || lowerRel === "server.mjs"
    || lowerRel.includes("adminsdk")
    || lowerRel.includes(".env");
  if (!resolved.startsWith(rootDir + path.sep) || isBlocked) {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }
  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) { res.statusCode = 404; res.end("Not found"); return; }
    const ext = path.extname(resolved).toLowerCase();
    res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
    const isImmutable = [".webp", ".png", ".jpg", ".jpeg", ".svg", ".ico", ".woff2", ".ttf"].includes(ext) || resolved.includes(`${path.sep}vendor${path.sep}`);
    res.setHeader("Cache-Control", isImmutable ? "public, max-age=604800, immutable" : "no-cache");
    fs.createReadStream(resolved).pipe(res);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Typing Town server running at http://127.0.0.1:${PORT}/`);
});
