// 零依賴本機開發伺服器：同時提供靜態檔案與 /api/npc-chat 動態 AI 對話代理
// 金鑰僅在伺服器端記憶體讀取（不寫入前端、不印出日誌）
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import npcChatHandler from "./api/npc-chat.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);

// 若環境變數未設定，自動從會考網本機金鑰檔讀取（僅於記憶體暫存，絕不印出）
function ensureServerAiKey() {
  if (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY) return;
  const geminiKeyPath = "c:\\My_Project\\國中會考複習網\\api_key-gemini.txt";
  try {
    if (fs.existsSync(geminiKeyPath)) {
      const keys = [...new Set(
        fs.readFileSync(geminiKeyPath, "utf8")
          .split(/[\r\n,\s]+/)
          .map((s) => s.trim())
          .filter((s) => s.startsWith("AQ.") || s.startsWith("AIza"))
      )];
      if (keys.length > 0) {
        process.env.GEMINI_API_KEYS = keys.join(",");
        process.env.GEMINI_API_KEY = keys[0];
        console.log(`[AI] Loaded ${keys.length} Gemini API key(s) from local CAP config.`);
        return;
      }
    }
  } catch {}
  const openaiKeyPath = "c:\\My_Project\\國中會考複習網\\api_key.txt";
  try {
    if (fs.existsSync(openaiKeyPath)) {
      const m = fs.readFileSync(openaiKeyPath, "utf8").match(/sk-[A-Za-z0-9_-]{20,}/);
      if (m) {
        process.env.OPENAI_API_KEY = m[0];
        console.log("[AI] Loaded OpenAI API key from local CAP config.");
      }
    }
  } catch {}
}

ensureServerAiKey();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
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
    status(code) {
      res.statusCode = code;
      return this;
    },
    json(obj) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(obj));
    },
    setHeader(k, v) {
      res.setHeader(k, v);
    },
    end(x) {
      res.end(x);
    },
  };
}

const server = http.createServer(async (req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);

  if (urlPath === "/api/npc-chat") {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 200_000) req.destroy();
    });
    req.on("end", async () => {
      const reqShim = { method: req.method, headers: req.headers, body: raw };
      try {
        await npcChatHandler(reqShim, makeResShim(res));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ ok: false, fallback: true, error: err?.message || "server error" }));
      }
    });
    return;
  }

  let filePath = path.join(__dirname, urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, ""));
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(__dirname))) {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.statusCode = 404;
      res.end("Not found");
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    fs.createReadStream(resolved).pipe(res);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Typing Town server running at http://127.0.0.1:${PORT}/`);
});
