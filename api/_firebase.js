// Zero-dependency Firebase Realtime Database + Session Auth Helper
// Namespace: typing_town/ (isolated from CAP-TW's cap_blobs/ even on the same RTDB!)
import crypto from "node:crypto";

const COOKIE_NAME = "tt_session";
const ADMIN_COOKIE_NAME = "tt_admin_session";
let _cachedToken = { accessToken: "", expiresAt: 0 };
let _inFlight = null;
let _cachedCreds = null;
let _cachedRaw = "";

export function isRtdbConfigured() {
  return Boolean(
    String(process.env.FIREBASE_RTDB_URL || "").trim() &&
    String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim()
  );
}

export function getAdminCredentials(req) {
  const username = String(process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
  let password = String(process.env.ADMIN_PASSWORD || "").trim();
  const isProd = process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview";
  if (!password && !isProd && isLocalReq(req)) {
    password = "admin123";
  }
  return { username, password };
}

export function isLocalReq(req) {
  const host = String(req?.headers?.["x-forwarded-host"] || req?.headers?.host || "").toLowerCase().trim();
  return /^(localhost|127\.0\.0\.1|\[::1\]|::1)(:\d+)?$/.test(host);
}

function getAuthSecret() {
  const s = String(process.env.AUTH_SECRET || "").trim();
  const isProd = process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview";
  if (!s && isProd) {
    throw new Error("AUTH_SECRET_NOT_CONFIGURED");
  }
  return s || "typing-town-local-dev-secret";
}

function getRtdbConfig() {
  const dbUrl = String(process.env.FIREBASE_RTDB_URL || "").trim().replace(/\/+$/, "");
  const rawJson = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (!dbUrl || !rawJson) throw new Error("FIREBASE_NOT_CONFIGURED");
  if (!_cachedCreds || _cachedRaw !== rawJson) {
    const parsed = JSON.parse(rawJson);
    if (!parsed?.client_email || !parsed?.private_key) {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_INVALID");
    }
    _cachedCreds = {
      clientEmail: parsed.client_email,
      privateKey: String(parsed.private_key).replace(/\\n/g, "\n"),
      tokenUri: parsed.token_uri || "https://oauth2.googleapis.com/token",
    };
    _cachedRaw = rawJson;
    _cachedToken = { accessToken: "", expiresAt: 0 };
  }
  return { dbUrl, ..._cachedCreds };
}

async function getAccessToken(cfg, force = false) {
  if (!force && _cachedToken.accessToken && Date.now() < _cachedToken.expiresAt - 300_000) {
    return _cachedToken.accessToken;
  }
  if (!force && _inFlight) return _inFlight;
  const p = (async () => {
    const now = Math.floor(Date.now() / 1000);
    const b64 = (s) => Buffer.from(s).toString("base64url");
    const header = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const claim = b64(JSON.stringify({
      iss: cfg.clientEmail,
      sub: cfg.clientEmail,
      aud: cfg.tokenUri,
      scope: "https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.database",
      iat: now,
      exp: now + 3600,
    }));
    const signer = crypto.createSign("RSA-SHA256");
    signer.update(`${header}.${claim}`);
    const sig = signer.sign(cfg.privateKey, "base64url");
    const res = await fetch(cfg.tokenUri, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=${encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")}&assertion=${encodeURIComponent(`${header}.${claim}.${sig}`)}`,
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) throw new Error(`Firebase token error (${res.status})`);
    _cachedToken = {
      accessToken: data.access_token,
      expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
    };
    return _cachedToken.accessToken;
  })();
  _inFlight = p;
  try { return await p; } finally { if (_inFlight === p) _inFlight = null; }
}

function encodeKey(seg) {
  return encodeURIComponent(String(seg || "").replace(/[.#$\[\]\/]/g, (c) => `_${c.charCodeAt(0).toString(16)}_`));
}

export async function rtdbGet(pathStr, fallback = null) {
  const cfg = getRtdbConfig();
  const token = await getAccessToken(cfg);
  const safePath = pathStr.split("/").filter(Boolean).map(encodeKey).join("/");
  const res = await fetch(`${cfg.dbUrl}/typing_town/${safePath}.json?access_token=${encodeURIComponent(token)}`);
  if (!res.ok) throw new Error(`RTDB GET failed (${res.status})`);
  const txt = await res.text();
  if (!txt || txt === "null") return fallback;
  return JSON.parse(txt);
}

export async function rtdbSet(pathStr, value, method = "PUT") {
  const cfg = getRtdbConfig();
  const token = await getAccessToken(cfg);
  const safePath = pathStr.split("/").filter(Boolean).map(encodeKey).join("/");
  const res = await fetch(`${cfg.dbUrl}/typing_town/${safePath}.json?access_token=${encodeURIComponent(token)}&print=silent`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  });
  if (!res.ok) throw new Error(`RTDB ${method} failed (${res.status})`);
}

export async function rtdbGetWithEtag(pathStr, fallback = null) {
  const cfg = getRtdbConfig();
  let token = await getAccessToken(cfg);
  const safePath = pathStr.split("/").filter(Boolean).map(encodeKey).join("/");
  let res = await fetch(`${cfg.dbUrl}/typing_town/${safePath}.json?access_token=${encodeURIComponent(token)}`, {
    headers: { "X-Firebase-ETag": "true" },
  });
  if (res.status === 401) {
    token = await getAccessToken(cfg, true);
    res = await fetch(`${cfg.dbUrl}/typing_town/${safePath}.json?access_token=${encodeURIComponent(token)}`, {
      headers: { "X-Firebase-ETag": "true" },
    });
  }
  if (!res.ok) throw new Error(`RTDB GET(etag) failed (${res.status})`);
  const etag = res.headers.get("etag") || "";
  if (!etag) console.warn("[rtdbGetWithEtag] missing etag header on", safePath);
  const txt = await res.text();
  if (!txt || txt === "null") return { value: fallback, etag: etag || "null_etag" };
  return { value: JSON.parse(txt), etag: etag || "null_etag" };
}

export async function rtdbPutIfMatch(pathStr, value, etag) {
  const cfg = getRtdbConfig();
  let token = await getAccessToken(cfg);
  const safePath = pathStr.split("/").filter(Boolean).map(encodeKey).join("/");
  const opts = () => ({
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "If-Match": String(etag || "null_etag"),
    },
    body: JSON.stringify(value),
  });
  let res = await fetch(`${cfg.dbUrl}/typing_town/${safePath}.json?access_token=${encodeURIComponent(token)}&print=silent`, opts());
  if (res.status === 401) {
    token = await getAccessToken(cfg, true);
    res = await fetch(`${cfg.dbUrl}/typing_town/${safePath}.json?access_token=${encodeURIComponent(token)}&print=silent`, opts());
  }
  if (res.status === 412) return { ok: false, conflict: true, etag: res.headers.get("etag") || "" };
  if (!res.ok) throw new Error(`RTDB PUT(if-match) failed (${res.status})`);
  return { ok: true, conflict: false, etag: res.headers.get("etag") || "" };
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, orig] = String(stored || "").split(":");
  if (!salt || !orig) return false;
  const buf = crypto.scryptSync(String(password), salt, 64);
  const origBuf = Buffer.from(orig, "hex");
  return buf.length === origBuf.length && crypto.timingSafeEqual(buf, origBuf);
}

export function signSession(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString("base64url");
  const sig = crypto.createHmac("sha256", getAuthSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30;

export function verifySession(token) {
  if (!token || typeof token !== "string") return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  let secret;
  try { secret = getAuthSecret(); } catch { return null; }
  const exp = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(exp);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!payload || !payload.uid) return null;
    if (payload.iat && Date.now() - Number(payload.iat) > SESSION_MAX_AGE_MS) return null;
    return payload;
  } catch {
    return null;
  }
}

function readCookieToken(req, name) {
  const raw = req?.headers?.cookie || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) {
      try { return decodeURIComponent(part.slice(i + 1).trim()); } catch { return part.slice(i + 1).trim(); }
    }
  }
  return "";
}

function appendSetCookie(res, cookieStr) {
  const prev = res.getHeader("Set-Cookie");
  if (!prev) res.setHeader("Set-Cookie", cookieStr);
  else if (Array.isArray(prev)) res.setHeader("Set-Cookie", [...prev, cookieStr]);
  else res.setHeader("Set-Cookie", [String(prev), cookieStr]);
}

function buildCookieHeader(name, value, maxAge = null) {
  const isProd = process.env.VERCEL_ENV === "production" || process.env.VERCEL_ENV === "preview";
  const parts = [`${name}=${value}`, "Path=/", "HttpOnly", "SameSite=Lax"];
  if (maxAge !== null) parts.push(`Max-Age=${maxAge}`);
  if (isProd) parts.push("Secure");
  return parts.join("; ");
}

export function getSession(req) {
  // 學生分頁優先讀 tt_session，若無則讀 tt_admin_session（避免開管理後台時蓋掉學生測試沙盒）
  const stu = verifySession(readCookieToken(req, COOKIE_NAME));
  if (stu) return stu;
  return verifySession(readCookieToken(req, ADMIN_COOKIE_NAME));
}

export function getAdminSession(req) {
  // 管理後台 API 優先讀 tt_admin_session（讓後台與前台學生測試分頁可同時運作互不覆蓋）
  const adm = verifySession(readCookieToken(req, ADMIN_COOKIE_NAME));
  if (adm && adm.role === "admin") return adm;
  const main = verifySession(readCookieToken(req, COOKIE_NAME));
  return main && main.role === "admin" ? main : null;
}

export function getStaffCookieSession(req) {
  const adm = verifySession(readCookieToken(req, ADMIN_COOKIE_NAME));
  if (adm && (adm.role === "admin" || adm.role === "teacher")) return adm;
  const main = verifySession(readCookieToken(req, COOKIE_NAME));
  return main && (main.role === "admin" || main.role === "teacher") ? main : null;
}

export function setSessionCookie(res, token) {
  appendSetCookie(res, buildCookieHeader(COOKIE_NAME, encodeURIComponent(token)));
}

export function setAdminSessionCookie(res, token) {
  appendSetCookie(res, buildCookieHeader(ADMIN_COOKIE_NAME, encodeURIComponent(token)));
}

export function clearSessionCookie(res) {
  appendSetCookie(res, buildCookieHeader(COOKIE_NAME, "", 0));
}

export function clearAdminSessionCookie(res) {
  appendSetCookie(res, buildCookieHeader(ADMIN_COOKIE_NAME, "", 0));
}

export function isValidUid(uid) {
  return /^(u_[a-f0-9]{16}|admin_[a-z0-9_]+)$/.test(String(uid || ""));
}

export function safeEqualStr(a, b) {
  const ba = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function defaultPlayer(uid, displayName, email = "", role = "student") {
  return {
    uid,
    displayName: String(displayName || "小鎮旅人").trim().slice(0, 20) || "小鎮旅人",
    email: String(email || "").toLowerCase(),
    role,
    status: role === "admin" ? "approved" : "approved",
    xp: 0,
    coins: 80,
    energy: 100,
    maxEnergy: 100,
    xpBuffRounds: 0,
    xpBuffMult: 1,
    coinBuffRounds: 0,
    coinBuffMult: 1,
    questStats: { rounds: 0, bought_bakery: 0, bought_bookshop: 0, chars: 0, combo: 0 },
    claimedQuests: [],
    streakDays: 0,
    lastCheckInDate: "",
    bestCpm: 0,
    bestWpm: 0,
    avgAccuracy: 100,
    totalTypedChars: 0,
    totalRounds: 0,
    combo: 0,
    maxCombo: 0,
    weakChars: {},
    affinity: {},
    inventory: {},
    farmPlots: [null, null, null, null, null],
    unlockedFarmPlots: 0,
    visitTickets: 0,
    paperDoll: null,
    ownedWardrobe: [],
    sceneEdits: null,
    lang: "zh",
    zhuyin: true,
    updatedAt: Date.now(),
  };
}

export function normalizeFarmPlots(raw) {
  const out = [null, null, null, null, null];
  if (!raw || typeof raw !== "object") return out;
  for (let i = 0; i < 5; i++) {
    const slot = Array.isArray(raw) ? raw[i] : (raw[i] ?? raw[String(i)]);
    if (slot && typeof slot === "object" && (slot.seedId || slot.cropId)) {
      out[i] = { ...slot, bonusPct: Math.max(0, Number(slot.bonusPct || 0)) };
    }
  }
  return out;
}

export function normalizeUnlockedPlots(raw, fallbackCount = 0) {
  if (raw && typeof raw === "object") {
    const arr = Array.isArray(raw)
      ? raw.slice(0, 5)
      : Array.from({ length: 5 }, (_, i) => raw[i] ?? raw[String(i)]);
    if (arr.some((x) => x !== undefined)) {
      return Array.from({ length: 5 }, (_, i) => Boolean(arr[i]));
    }
  }
  const n = Math.max(0, Math.min(5, Math.floor(Number(fallbackCount) || 0)));
  return Array.from({ length: 5 }, (_, i) => i < n);
}

export function sanitizePublicPlayer(p) {
  if (!p) return null;
  const { passwordHash, ...safe } = p;
  if (safe.farmPlots !== undefined) safe.farmPlots = normalizeFarmPlots(safe.farmPlots);
  if (safe.unlockedPlots !== undefined || safe.unlockedFarmPlots !== undefined) {
    safe.unlockedPlots = normalizeUnlockedPlots(safe.unlockedPlots, safe.unlockedFarmPlots);
    safe.unlockedFarmPlots = safe.unlockedPlots.filter(Boolean).length;
  }
  return safe;
}
