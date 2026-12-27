// 《紙雕小鎮：小鎮劇場》Phase 4 雲端儲存、正在熱映售票廳與五道防互刷經濟 API（經三審查師精修強化版）
// 1. 修復 isStaff = Boolean(staffCtx?.ok) 與 isValidPurchase(!p.pending) 杜絕占位白嫖
// 2. submit_review 補齊 ETag 原子搶鎖防併發雙領獎勵；無向 pairKey 防雙向互刷
// 3. safeInt 防 NaN 穿透、整數 70% 算式、expectedPrice 防變價、published 品質去重門檻、credit 失敗回滾

import {
  isRtdbConfigured,
  getSession,
  rtdbGet,
  rtdbSet,
  rtdbGetWithEtag,
  rtdbPutIfMatch,
  signSession,
  verifySession,
  isValidUid,
} from "./_firebase.js";
import {
  getVerifiedStaffContext,
  normalizeClassCode,
  canStaffManagePlayer,
} from "./_rbac.js";

function getPlayerClassCode(player) {
  return normalizeClassCode(player?.className || player?.classCode || "");
}

function canStaffManageScript(staffCtx, script, authorPlayer = null) {
  if (!staffCtx?.ok || !script) return false;
  if (staffCtx.role === "admin") return true;
  if (authorPlayer) {
    return canStaffManagePlayer(staffCtx, authorPlayer);
  }
  return canStaffManagePlayer(staffCtx, {
    uid: script.authorUid,
    className: script.classCode || "",
    role: "student",
  });
}
import { containsProfanity } from "../js/profanity_filter.js";
import {
  THEATER_ECONOMY,
  THEATER_REVIEW_TAGS,
  THEATER_ACTORS,
  THEATER_BACKDROP_IDS,
  THEATER_SCENIC_SVGS,
  THEATER_DEMO_SCRIPTS,
  detectTheaterLang,
} from "../js/theater_data.js";
import { parseSceneLocally, sanitizeCoachResult } from "../js/theater_parser.js";

const VALID_TAGS = new Set(THEATER_REVIEW_TAGS.map((t) => t.id));
const VALID_ACTORS = new Set(THEATER_ACTORS.map((a) => a.id));
const MAX_SCRIPTS_PER_USER = 20;
const MAX_PUBLISHED_PER_USER = 5;
const STALE_PENDING_MS = 30_000;
const TICKET_TTL_MS = 2 * 3600 * 1000;
const SCRIPT_ID_RE = /^[a-zA-Z0-9_-]{4,48}$/;

function safeInt(v, min = 0, max = Number.MAX_SAFE_INTEGER, fallback = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function clampTicketPrice(v, avgTier) {
  const tierKey = Math.max(1, Math.min(3, Math.floor(Number(avgTier) || 1)));
  const maxPrice = THEATER_ECONOMY.maxPriceByTier[tierKey] ?? 0;
  const p = safeInt(v, 0, maxPrice, 0);
  // 避免 1 🪙 經 70% 整數捨去變 0 🪙（收費票最低從 2 🪙 起跳）
  return p === 1 ? 0 : p;
}

function calcCreatorShare(price) {
  const p = safeInt(price, 0, 10, 0);
  return Math.floor((p * 7) / 10);
}

function isValidPurchase(p) {
  return Boolean(p && typeof p === "object" && !p.pending);
}

function isValidReview(r) {
  return Boolean(r && typeof r === "object" && !r.pending);
}

function twDateKey(ts = Date.now()) {
  const d = new Date(ts + 8 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function twWeekKey(ts = Date.now()) {
  const d = new Date(ts + 8 * 3600 * 1000);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function makeUndirectedPairKey(uidA, uidB) {
  return [String(uidA || "").trim().toLowerCase(), String(uidB || "").trim().toLowerCase()].sort().join("__");
}

function cleanText(s, maxLen = 80) {
  return String(s || "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, maxLen);
}

function isLowEffortReview(comment) {
  const compact = String(comment || "").replace(/\s+/g, "");
  if (compact.length < THEATER_ECONOMY.minReviewChars) return true;
  if (/^[\d\s\p{P}\p{S}]+$/u.test(compact)) return true;
  if (/(.)\1{4,}/.test(compact)) return true;
  const uniq = new Set([...compact]).size;
  if (uniq <= 2) return true;
  return false;
}

function computeReputationScore(script) {
  const stats = script?.stats || {};
  const likes = Math.max(0, Number(stats.likes || 0));
  const reviews = Math.max(0, Number(stats.reviews || 0));
  const plays = Math.max(0, Number(stats.plays || 0));
  const avgTier = Math.max(1, Math.min(3, Number(script?.avgTier || 1)));
  const featured = script?.featured ? THEATER_ECONOMY.featuredBonusScore : 0;
  const ageDays = Math.max(0, (Date.now() - Number(script?.publishedAt || script?.updatedAt || Date.now())) / 86400000);
  const recency = Math.max(0, 6 - ageDays * 0.4);
  return Number((featured + avgTier * 5 + Math.min(20, likes * 2) + Math.min(12, reviews * 1.5) + Math.min(10, Math.log2(1 + plays) * 2.5) + recency).toFixed(2));
}

function validateAndSanitizeScenes(rawScenes, { castIds, lang }) {
  if (!Array.isArray(rawScenes) || !rawScenes.length) {
    return { error: "故事至少需要 1 段內容。" };
  }
  if (rawScenes.length > THEATER_ECONOMY.maxScenes) {
    return { error: `故事最多 ${THEATER_ECONOMY.maxScenes} 段。` };
  }
  const out = [];
  const rhetoricCounts = {};
  for (let i = 0; i < rawScenes.length; i++) {
    const sc = rawScenes[i];
    if (!sc || typeof sc !== "object") continue;
    const text = cleanText(sc.text, 260);
    if (text && containsProfanity(text)) {
      return { error: `第 ${i + 1} 段含有不雅字眼，請修改後再儲存！` };
    }
    const sceneBackdrop = sc.backdropId && THEATER_BACKDROP_IDS.has(sc.backdropId) ? sc.backdropId : "";
    const sceneCast = Array.isArray(sc.castIds)
      ? [...new Set(sc.castIds.filter((id) => VALID_ACTORS.has(id)))].slice(0, 4)
      : [];
    const evalCast = sceneCast.length ? sceneCast : castIds;
    const usedSample = Boolean(sc.usedSample);
    const localEval = parseSceneLocally(text, { castIds: evalCast, lang, usedSample });
    const clientActions = Array.isArray(sc.actions) ? sc.actions : [];
    const safeFromClient = clientActions.length
      ? sanitizeCoachResult(
          {
            performanceTier: localEval.performanceTier,
            detectedRhetoric: localEval.detectedRhetoric,
            detectedPatterns: localEval.detectedPatterns,
            actions: clientActions.filter((a) => a && typeof a === "object").map((a) => ({
              ...a,
              text: a.text && !containsProfanity(String(a.text)) ? cleanText(a.text, 90) : undefined,
              note: a.note && !containsProfanity(String(a.note)) ? cleanText(a.note, 24) : undefined,
            })),
            stageFx: localEval.stageFx,
            stageFeedback: localEval.stageFeedback,
            guidedPrompts: localEval.guidedPrompts,
            vocabHints: localEval.vocabHints,
          },
          { castIds: evalCast, lang, text, usedSample }
        )
      : localEval;

    const tier = Math.max(1, Math.min(3, Number(localEval.performanceTier || 1)));
    const detectedRhetoric = localEval.detectedRhetoric || [];
    const detectedPatterns = localEval.detectedPatterns || [];
    for (const rId of [...detectedRhetoric, ...detectedPatterns]) {
      rhetoricCounts[rId] = (rhetoricCounts[rId] || 0) + 1;
    }

    out.push({
      id: SCRIPT_ID_RE.test(String(sc.id || "")) ? String(sc.id) : `sc_${i + 1}`,
      text,
      usedSample,
      tier,
      backdropId: sceneBackdrop,
      castIds: sceneCast,
      stageProps: sanitizeStageProps(sc.stageProps),
      actions: safeFromClient.actions?.length ? safeFromClient.actions : localEval.actions,
      detectedRhetoric,
      detectedPatterns,
      stageFx: localEval.stageFx || [],
      // 永遠使用伺服器評析回饋，防止偽造官方背書字樣
      aiFeedback: cleanText(localEval.stageFeedback, 120),
      updatedAt: Date.now(),
    });
  }
  if (!out.length) return { error: "故事至少需要 1 段有效內容。" };
  const tiers = out.map((s) => s.tier);
  const avgTier = Number((tiers.reduce((a, b) => a + b, 0) / tiers.length).toFixed(2));
  const originalStars = out.filter((s) => !s.usedSample && s.tier >= 2).length;
  return { scenes: out, avgTier, originalStars, rhetoricCounts };
}

function checkPublishQuality(script) {
  const scenes = Array.isArray(script?.scenes) ? script.scenes.filter(Boolean) : [];
  const topCast = Array.isArray(script?.castIds) ? script.castIds.filter(Boolean) : [];
  const sceneCast = scenes.flatMap((s) => (Array.isArray(s?.castIds) ? s.castIds.filter(Boolean) : []));
  if (topCast.length < 1 && sceneCast.length < 1) {
    return { ok: false, error: "EMPTY_CAST", message: "請先在右側「角色」挑選至少 1 位紙偶放入後台，再拉開紅幕公演喔！" };
  }
  if (scenes.length < THEATER_ECONOMY.minScenesToPublish) {
    const need = THEATER_ECONOMY.minScenesToPublish - scenes.length;
    return { ok: false, error: "MIN_SCENES", message: `再補寫 ${need} 段就能拉開紅幕公演囉！（目前 ${scenes.length} / ${THEATER_ECONOMY.minScenesToPublish} 段）` };
  }
  const isEn = script?.lang === "en";
  const normSet = new Set();
  for (let i = 0; i < scenes.length; i++) {
    const txt = String(scenes[i]?.text || "").trim();
    if (isEn) {
      const words = txt.split(/\s+/).filter(Boolean).length;
      if (words < 4) return { ok: false, error: "SCENE_TOO_SHORT", message: `第 ${i + 1} 段有點太短囉，試著寫滿至少 4 個英文單字！` };
    } else {
      const chars = txt.replace(/\s+/g, "").length;
      if (chars < 8) return { ok: false, error: "SCENE_TOO_SHORT", message: `第 ${i + 1} 段有點太短囉，試著寫滿至少 8 個字讓紙偶演得更生動！` };
    }
    normSet.add(txt.replace(/[\s\p{P}\p{S}]/gu, "").toLowerCase());
  }
  if (normSet.size < THEATER_ECONOMY.minScenesToPublish) {
    return { ok: false, error: "DUPLICATE_SCENES", message: "有兩段以上的內容一模一樣喔！試著加上不同的情節發展吧！" };
  }
  if (Number(script?.avgTier || 1) < THEATER_ECONOMY.minPublishAvgTier) {
    return { ok: false, error: "MIN_TIER", message: "還差一點點就達到 🥈 生動演出！先回編劇室請 AI 導演幫忙加點動作或表情吧！" };
  }
  return { ok: true };
}

function makeTicketToken({ scriptId, viewerUid, startedAt, sceneCount }) {
  const minSec = THEATER_ECONOMY.minPlaySecPerScene * Math.max(1, sceneCount);
  return signSession({
    uid: viewerUid,
    purpose: "theater_ticket",
    scriptId,
    startedAt,
    minSec,
    sceneCount,
    exp: Date.now() + TICKET_TTL_MS,
  });
}

function sanitizeCastFlips(raw, castIds) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  const allow = new Set(Array.isArray(castIds) ? castIds : []);
  for (const [k, v] of Object.entries(raw)) {
    if (allow.has(k) && VALID_ACTORS.has(k) && v === true) out[k] = true;
  }
  return out;
}

function sanitizeStageProps(raw) {
  if (!Array.isArray(raw)) return [];
  const SAFE_IMG = /^assets\/district_sprites\/[a-z0-9_]+\.webp$/i;
  const SAFE_ATLAS = /^(hats|hats_m|outfits|outfits_m|props|props_m)$/;
  const out = [];
  const seen = new Set();
  for (const item of raw) {
    if (!item || typeof item !== "object" || out.length >= 8) continue;
    const id = String(item.id || "").trim().slice(0, 32);
    if (!id || !/^[a-z0-9_-]+$/i.test(id) || seen.has(id)) continue;
    seen.add(id);
    const cat = item.cat === "scene" ? "scene" : "item";
    const name = cleanText(item.name || id, 16);
    const icon = cleanText(item.icon || "🎁", 4);
    const img = SAFE_IMG.test(String(item.img || "")) ? String(item.img) : "";
    const svg = THEATER_SCENIC_SVGS.has(String(item.svg || "")) ? String(item.svg) : "";
    const atlas = SAFE_ATLAS.test(String(item.atlas || "")) ? String(item.atlas) : "";
    const cell = atlas && Number.isInteger(Number(item.cell)) && Number(item.cell) >= 0 && Number(item.cell) <= 15 ? Number(item.cell) : null;
    const x = Math.max(4, Math.min(96, Math.round(Number(item.x ?? 50))));
    const rawScale = Number(item.scale ?? 1);
    const scale = rawScale <= 0.85 ? 0.75 : (rawScale >= 1.2 ? 1.35 : 1);
    const flipX = Boolean(item.flipX);
    const zOrder = Number(item.zOrder) === 1 ? 1 : 0;
    const rec = { id, name, cat, icon, img, x, scale, flipX, zOrder };
    if (svg) rec.svg = svg;
    if (atlas && cell !== null) { rec.atlas = atlas; rec.cell = cell; }
    out.push(rec);
  }
  return out;
}

function buildPublicSummary(script, { viewerUid = "", isStaff = false, purchase = null, review = null } = {}) {
  const isAuthor = Boolean(viewerUid && script.authorUid === viewerUid);
  const isFree = Boolean(script.featured || Number(script.ticketPrice || 0) <= 0);
  const validPurchase = isValidPurchase(purchase);
  const owned = Boolean(validPurchase || isAuthor || isStaff || isFree);
  const stats = script.stats || {};
  return {
    id: script.id,
    authorUid: script.authorUid,
    authorName: script.authorName || "匿名小編劇",
    classCode: script.classCode || "",
    title: script.title || "未命名劇本",
    lang: script.lang === "en" ? "en" : "zh",
    status: script.status || "draft",
    featured: Boolean(script.featured),
    assignmentId: script.assignmentId || null,
    themeSpec: script.themeSpec || null,
    backdropId: script.backdropId || "plaza",
    castIds: Array.isArray(script.castIds) ? script.castIds : [],
    castFlips: sanitizeCastFlips(script.castFlips, script.castIds),
    stageProps: sanitizeStageProps(script.stageProps),
    avgTier: Number(script.avgTier || 1),
    originalStars: Number(script.originalStars || 0),
    ticketPrice: Number(script.ticketPrice || 0),
    sceneCount: Array.isArray(script.scenes) ? script.scenes.length : 0,
    rhetoricCounts: script.rhetoricCounts || {},
    stats: {
      plays: Number(stats.plays || 0),
      likes: Number(stats.likes || 0),
      reviews: Number(stats.reviews || 0),
      revenueCoins: isAuthor || isStaff ? Number(stats.revenueCoins || 0) : 0,
      score: computeReputationScore(script),
    },
    isAuthor,
    owned,
    liked: Boolean(validPurchase && purchase?.liked),
    reviewed: Boolean(isValidReview(review)),
    createdAt: Number(script.createdAt || 0),
    updatedAt: Number(script.updatedAt || 0),
    publishedAt: Number(script.publishedAt || 0),
    scenes: (isAuthor || isStaff) ? script.scenes : (owned && isFree ? script.scenes : undefined),
  };
}

async function atomicAdjustCoins(uid, delta) {
  if (!Number.isFinite(delta)) return { ok: false, error: "INVALID_AMOUNT" };
  const intDelta = Math.trunc(delta);
  const path = `players/${uid}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { value: player, etag } = await rtdbGetWithEtag(path, null);
    if (!player) return { ok: false, error: "PLAYER_NOT_FOUND" };
    const cur = safeInt(player.coins, 0, 1_000_000_000, 0);
    const next = cur + intDelta;
    if (!Number.isFinite(next) || next < 0) return { ok: false, error: "INSUFFICIENT_COINS", coins: cur };
    const updated = { ...player, coins: next, updatedAt: Date.now() };
    const put = await rtdbPutIfMatch(path, updated, etag);
    if (put.ok) return { ok: true, coins: next, player: updated };
  }
  return { ok: false, error: "CONFLICT_RETRY" };
}

async function atomicGrantViewerReward(uid, { xp = 16, matKey = "mat_grass", matQty = 1 } = {}) {
  const path = `players/${uid}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { value: player, etag } = await rtdbGetWithEtag(path, null);
    if (!player) return { ok: false };
    const te = (player.townEconomy && typeof player.townEconomy === "object") ? { ...player.townEconomy } : {};
    const mats = (te.materials && typeof te.materials === "object") ? { ...te.materials } : {};
    mats[matKey] = safeInt(mats[matKey], 0, 999999, 0) + safeInt(matQty, 0, 100, 0);
    te.materials = mats;
    const nextXp = safeInt(player.xp, 0, 1_000_000_000, 0) + safeInt(xp, 0, 1000, 0);
    const updated = { ...player, xp: nextXp, townEconomy: te, updatedAt: Date.now() };
    const put = await rtdbPutIfMatch(path, updated, etag);
    if (put.ok) return { ok: true, xp: nextXp, matKey, matQty, matTotal: mats[matKey] };
  }
  return { ok: false };
}

async function bumpScriptStats(scriptId, updater) {
  const path = `theater/scripts/${scriptId}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { value: scr, etag } = await rtdbGetWithEtag(path, null);
    if (!scr) return null;
    const stats = {
      plays: safeInt(scr.stats?.plays, 0, 1_000_000, 0),
      likes: safeInt(scr.stats?.likes, 0, 1_000_000, 0),
      reviews: safeInt(scr.stats?.reviews, 0, 1_000_000, 0),
      revenueCoins: safeInt(scr.stats?.revenueCoins, 0, 10_000_000, 0),
    };
    const nextStats = updater(stats, scr) || stats;
    const updated = { ...scr, stats: nextStats };
    updated.stats.score = computeReputationScore(updated);
    const put = await rtdbPutIfMatch(path, updated, etag);
    if (put.ok) return updated;
  }
  return null;
}

async function bumpDailyLedger(dateKey, uid, updater) {
  const path = `theater/dailyLedger/${dateKey}/${uid}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { value: cur, etag } = await rtdbGetWithEtag(path, { creatorEarnedCoins: 0, viewerRewardedPlays: 0 });
    const next = updater({
      creatorEarnedCoins: safeInt(cur?.creatorEarnedCoins, 0, 10000, 0),
      viewerRewardedPlays: safeInt(cur?.viewerRewardedPlays, 0, 1000, 0),
    });
    if (!next) return { ok: false, limited: true, ledger: cur };
    const put = await rtdbPutIfMatch(path, next.value, etag);
    if (put.ok) return { ok: true, ledger: next.value, meta: next.meta };
  }
  return { ok: false, conflict: true, ledger: { creatorEarnedCoins: 0, viewerRewardedPlays: 0 } };
}

async function bumpFriendWeekly(weekKey, pairKey, limit) {
  const path = `theater/friendWeekly/${weekKey}/${pairKey}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { value: cur, etag } = await rtdbGetWithEtag(path, { countedPlays: 0 });
    const count = safeInt(cur?.countedPlays, 0, 1000, 0);
    if (count >= limit) return { ok: true, counted: false, countedPlays: count };
    const next = { countedPlays: count + 1, updatedAt: Date.now() };
    const put = await rtdbPutIfMatch(path, next, etag);
    if (put.ok) return { ok: true, counted: true, countedPlays: next.countedPlays };
  }
  return { ok: false, counted: false, countedPlays: limit };
}

function getDemoFallbackList() {
  return THEATER_DEMO_SCRIPTS.map((d) => ({
    ...d,
    authorUid: "demo_system",
    classCode: "",
    sceneCount: d.scenes.length,
    stats: { plays: 18, likes: 12, reviews: 3, revenueCoins: 0, score: 52 },
    owned: true,
    isAuthor: false,
    liked: false,
    reviewed: false,
    isDemo: true,
  }));
}

export default async function handler(req, res) {
  if (!isRtdbConfigured()) {
    if (process.env.VERCEL_ENV === "production") {
      return res.status(503).json({ ok: false, error: "BACKEND_UNCONFIGURED" });
    }
    if (req.method === "GET") {
      const action = String(req.query?.action || "list");
      if (action === "list") return res.status(200).json({ ok: true, offline: true, items: getDemoFallbackList() });
      if (action === "mine") return res.status(200).json({ ok: true, offline: true, items: [], ledger: { creatorEarnedCoins: 0, viewerRewardedPlays: 0 }, assignments: [] });
      if (action === "detail") {
        const d = getDemoFallbackList().find((x) => x.id === req.query?.id);
        return d ? res.status(200).json({ ok: true, offline: true, script: d, reviews: [] }) : res.status(404).json({ ok: false, error: "NOT_FOUND" });
      }
    }
    return res.status(503).json({ ok: false, offline: true, error: "BACKEND_UNCONFIGURED", message: "雲端資料庫尚未設定，目前先提供示範劇場體驗喔！" });
  }

  const sess = getSession(req);
  const viewerUid = sess && sess.role !== "guest" ? sess.uid : "";
  const staffCtx = await getVerifiedStaffContext(req).catch(() => null);
  const isStaff = Boolean(staffCtx?.ok);

  try {
    if (req.method === "GET") {
      const action = String(req.query?.action || "list");

      if (action === "list") {
        const lang = String(req.query?.lang || "all");
        const featuredOnly = req.query?.featuredOnly === "1" || req.query?.featuredOnly === "true";
        const q = String(req.query?.q || "").trim().toLowerCase();
        const sort = String(req.query?.sort || "score");
        const classCode = normalizeClassCode(String(req.query?.classCode || "").trim());

        const [scriptsMap, purchasesMap, reviewsMap, playersMap] = await Promise.all([
          rtdbGet("theater/scripts", {}) || {},
          viewerUid ? rtdbGet("theater/purchases", {}) : Promise.resolve({}),
          viewerUid ? rtdbGet("theater/reviews", {}) : Promise.resolve({}),
          isStaff ? rtdbGet("players", {}) : Promise.resolve({}),
        ]);
        const list = Object.values(scriptsMap || {})
          .filter((s) => s && s.status === "published")
          .filter((s) => lang === "all" || s.lang === lang)
          .filter((s) => !featuredOnly || s.featured)
          .filter((s) => !classCode || normalizeClassCode(s.classCode || "") === classCode)
          .filter((s) => !q || String(s.title || "").toLowerCase().includes(q) || String(s.authorName || "").toLowerCase().includes(q))
          .map((s) => {
            const pRec = viewerUid ? purchasesMap?.[s.id]?.[viewerUid] : null;
            const rRec = viewerUid ? reviewsMap?.[s.id]?.[viewerUid] : null;
            const canStaffSeeThis = Boolean(isStaff && canStaffManageScript(staffCtx, s, playersMap?.[s.authorUid] || null));
            const sum = buildPublicSummary(s, { viewerUid, isStaff: canStaffSeeThis, purchase: pRec, review: rRec });
            delete sum.scenes;
            return sum;
          });

        if (sort === "newest") list.sort((a, b) => (b.publishedAt || b.updatedAt) - (a.publishedAt || a.updatedAt));
        else if (sort === "popular") list.sort((a, b) => (b.stats.plays - a.stats.plays) || (b.stats.likes - a.stats.likes));
        else list.sort((a, b) => (b.stats.score - a.stats.score) || ((b.publishedAt || 0) - (a.publishedAt || 0)));

        const demoItems = getDemoFallbackList()
          .filter((d) => lang === "all" || d.lang === lang)
          .filter((d) => !q || d.title.toLowerCase().includes(q));
        return res.status(200).json({ ok: true, items: [...list, ...demoItems].slice(0, 80) });
      }

      if (action === "mine") {
        if (!viewerUid) return res.status(401).json({ ok: false, error: "AUTH_REQUIRED" });
        const today = twDateKey();
        const [scriptsMap, ledger, assignmentsMap, me] = await Promise.all([
          rtdbGet("theater/scripts", {}),
          rtdbGet(`theater/dailyLedger/${today}/${viewerUid}`, { creatorEarnedCoins: 0, viewerRewardedPlays: 0 }),
          rtdbGet("theater/assignments", {}),
          rtdbGet(`players/${viewerUid}`, null),
        ]);
        const myItems = Object.values(scriptsMap || {})
          .filter((s) => s && s.authorUid === viewerUid)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
          .map((s) => buildPublicSummary(s, { viewerUid, isStaff }));
        const myClass = getPlayerClassCode(me);
        const assignments = Object.values(assignmentsMap || {})
          .filter((a) => a && a.active !== false)
          .filter((a) => !Array.isArray(a.targetClasses) || !a.targetClasses.length || (myClass && a.targetClasses.map(normalizeClassCode).includes(myClass)));
        return res.status(200).json({ ok: true, items: myItems, ledger, assignments, coins: safeInt(me?.coins, 0, 1_000_000_000, 0) });
      }

      if (action === "detail") {
        const scriptId = String(req.query?.id || "").trim();
        if (!SCRIPT_ID_RE.test(scriptId)) return res.status(400).json({ ok: false, error: "INVALID_ID" });
        const demo = getDemoFallbackList().find((d) => d.id === scriptId);
        if (demo) return res.status(200).json({ ok: true, script: demo, reviews: [] });

        const script = await rtdbGet(`theater/scripts/${scriptId}`, null);
        if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
        const authorPlayer = isStaff ? await rtdbGet(`players/${script.authorUid}`, null) : null;
        const isAuthor = Boolean(viewerUid && script.authorUid === viewerUid);
        const canStaffView = Boolean(isStaff && canStaffManageScript(staffCtx, script, authorPlayer));
        if (script.status !== "published" && !isAuthor && !canStaffView) {
          return res.status(403).json({ ok: false, error: "FORBIDDEN" });
        }
        const [pRec, rMap] = await Promise.all([
          viewerUid ? rtdbGet(`theater/purchases/${scriptId}/${viewerUid}`, null) : Promise.resolve(null),
          rtdbGet(`theater/reviews/${scriptId}`, {}),
        ]);
        const validPurchase = isValidPurchase(pRec);
        const myReview = viewerUid && isValidReview(rMap?.[viewerUid]) ? rMap[viewerUid] : null;
        const canSeeContent = isAuthor || canStaffView || script.featured || Number(script.ticketPrice || 0) <= 0 || validPurchase;
        const sum = buildPublicSummary(script, { viewerUid, isStaff: canStaffView, purchase: pRec, review: myReview });
        if (canSeeContent) sum.scenes = script.scenes || [];
        else delete sum.scenes;
        const reviews = Object.entries(rMap || {})
          .filter(([, r]) => isValidReview(r))
          .map(([rUid, r]) => ({
            ...(canStaffView ? { viewerUid: rUid } : {}),
            viewerName: r?.viewerName || "小鎮觀眾",
            tag: VALID_TAGS.has(r?.tag) ? r.tag : "beauty",
            comment: cleanText(r?.comment, 120),
            countedForRank: r?.countedForRank !== false,
            ts: Number(r?.ts || 0),
            isMine: Boolean(viewerUid && rUid === viewerUid),
          }))
          .filter((r) => r.comment)
          .sort((a, b) => b.ts - a.ts)
          .slice(0, 30);
        return res.status(200).json({ ok: true, script: sum, locked: !canSeeContent, reviews });
      }

      if (action === "staff_list") {
        if (!staffCtx?.ok) return res.status(403).json({ ok: false, error: "STAFF_REQUIRED" });
        const [scriptsMap, reviewsMap, assignmentsMap, playersMap] = await Promise.all([
          rtdbGet("theater/scripts", {}),
          rtdbGet("theater/reviews", {}),
          rtdbGet("theater/assignments", {}),
          rtdbGet("players", {}),
        ]);
        const allScripts = Object.values(scriptsMap || {}).filter(Boolean);
        const scopedScripts = allScripts
          .filter((s) => canStaffManageScript(staffCtx, s, playersMap?.[s.authorUid] || null))
          .map((s) => {
            const pRec = playersMap?.[s.authorUid];
            const classCode = getPlayerClassCode(pRec) || normalizeClassCode(s.classCode || "");
            const rawRevs = reviewsMap?.[s.id] || {};
            const revs = Object.entries(rawRevs)
              .filter(([, r]) => isValidReview(r))
              .map(([rUid, r]) => ({
                viewerUid: rUid,
                viewerName: cleanText(r?.viewerName || "小鎮觀眾", 20),
                classCode: normalizeClassCode(r?.classCode || ""),
                tag: VALID_TAGS.has(r?.tag) ? r.tag : "beauty",
                comment: cleanText(r?.comment, 120),
                flagged: containsProfanity(String(r?.comment || "")),
                countedForRank: r?.countedForRank !== false,
                ts: Number(r?.ts || 0),
              }))
              .sort((a, b) => b.ts - a.ts);
            return {
              ...buildPublicSummary({ ...s, classCode }, { viewerUid: staffCtx.uid, isStaff: true }),
              modNote: cleanText(s.modNote || "", 120),
              scenes: Array.isArray(s.scenes) ? s.scenes : [],
              reviews: revs,
              flaggedReviewCount: revs.filter((r) => r.flagged).length,
            };
          })
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

        // 排除 hidden 劇本以免汙染修辭統計；同時提供 submissionCount 給任務列表
        const rhetoricTotals = {};
        const assignmentCounts = {};
        let validScriptCount = 0;
        let publishedScriptCount = 0;
        for (const s of scopedScripts) {
          if (s.assignmentId) assignmentCounts[s.assignmentId] = (assignmentCounts[s.assignmentId] || 0) + 1;
          if (s.status === "hidden") continue;
          validScriptCount += 1;
          if (s.status === "published") publishedScriptCount += 1;
          for (const [rid, cnt] of Object.entries(s.rhetoricCounts || {})) {
            rhetoricTotals[rid] = (rhetoricTotals[rid] || 0) + safeInt(cnt, 0, 1000, 0);
          }
        }

        const assignments = Object.values(assignmentsMap || {})
          .filter(Boolean)
          .filter((a) => {
            if (staffCtx.role === "admin") return true;
            const tCls = Array.isArray(a.targetClasses) ? a.targetClasses.map(normalizeClassCode) : [];
            if (!tCls.length) return true; // 全校任務可供老師瀏覽（但不可刪改）
            return tCls.some((c) => staffCtx.assignedClasses.includes(c));
          })
          .map((a) => ({
            ...a,
            submissionCount: assignmentCounts[a.id] || 0,
            canEdit: staffCtx.role === "admin" || a.createdByUid === staffCtx.uid,
          }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        const allClassCodes = [...new Set(
          Object.values(playersMap || {})
            .filter((p) => p && p.role === "student")
            .map(getPlayerClassCode)
            .filter(Boolean)
        )].sort();
        const uidClassCodes = (staffCtx.assignedStudentUids || [])
          .map((u) => getPlayerClassCode(playersMap?.[u]))
          .filter(Boolean);
        const availableClasses = staffCtx.role === "admin"
          ? allClassCodes
          : [...new Set([...(staffCtx.assignedClasses || []).map(normalizeClassCode), ...uidClassCodes].filter(Boolean))].sort();

        return res.status(200).json({
          ok: true,
          staffRole: staffCtx.role,
          scripts: scopedScripts,
          assignments,
          rhetoricTotals,
          validScriptCount,
          publishedScriptCount,
          availableClasses,
        });
      }

      return res.status(400).json({ ok: false, error: "UNKNOWN_ACTION" });
    }

    if (req.method !== "POST") {
      return res.status(405).json({ ok: false, error: "Method not allowed" });
    }

    if (!viewerUid && req.method === "POST") {
      // 允許 staff_* 操作僅靠 staff cookie 通過，其餘學生操作仍須非訪客學生 session
    }

    let body = {};
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    } catch {
      return res.status(400).json({ ok: false, error: "INVALID_JSON" });
    }

    const action = String(body.action || "");

    // ── Phase 5: 管理員／教師 RBAC 專屬操作（允許僅持 staff cookie 呼叫） ──
    if (action.startsWith("staff_")) {
      if (!staffCtx?.ok) {
        return res.status(staffCtx?.status || 403).json({ ok: false, error: staffCtx?.error || "STAFF_REQUIRED" });
      }
      if (action === "staff_feature") {
        const scriptId = String(body.id || "").trim();
        if (!SCRIPT_ID_RE.test(scriptId) || scriptId.startsWith("demo_")) return res.status(400).json({ ok: false, error: "INVALID_ID" });
        const path = `theater/scripts/${scriptId}`;
        for (let attempt = 0; attempt < 5; attempt++) {
          const { value: script, etag } = await rtdbGetWithEtag(path, null);
          if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
          const authorPlayer = await rtdbGet(`players/${script.authorUid}`, null);
          if (!canStaffManageScript(staffCtx, script, authorPlayer)) return res.status(403).json({ ok: false, error: "FORBIDDEN_CLASS" });
          const nextFeatured = Boolean(body.featured);
          if (nextFeatured && script.status !== "published") {
            return res.status(400).json({ ok: false, error: "只能將「公演中」的作品設為老師精選喔！" });
          }
          // 保留原 ticketPrice（精選時顯示與購買邏輯自動免費），取消精選後恢復原價
          const updated = {
            ...script,
            featured: nextFeatured,
            updatedAt: Date.now(),
          };
          updated.stats = { ...(script.stats || { plays: 0, likes: 0, reviews: 0, revenueCoins: 0 }) };
          updated.stats.score = computeReputationScore(updated);
          const put = await rtdbPutIfMatch(path, updated, etag);
          if (put.ok) return res.status(200).json({ ok: true, featured: nextFeatured, script: buildPublicSummary(updated, { viewerUid: staffCtx.uid, isStaff: true }) });
        }
        return res.status(409).json({ ok: false, error: "CONFLICT_RETRY" });
      }

      if (action === "staff_moderate") {
        const scriptId = String(body.id || "").trim();
        const nextStatus = body.status === "hidden" ? "hidden" : "draft";
        const modNote = cleanText(body.modNote || "", 120);
        if (!SCRIPT_ID_RE.test(scriptId) || scriptId.startsWith("demo_")) return res.status(400).json({ ok: false, error: "INVALID_ID" });
        const path = `theater/scripts/${scriptId}`;
        for (let attempt = 0; attempt < 5; attempt++) {
          const { value: script, etag } = await rtdbGetWithEtag(path, null);
          if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
          const authorPlayer = await rtdbGet(`players/${script.authorUid}`, null);
          if (!canStaffManageScript(staffCtx, script, authorPlayer)) return res.status(403).json({ ok: false, error: "FORBIDDEN_CLASS" });
          const updated = {
            ...script,
            status: nextStatus,
            featured: nextStatus === "hidden" ? false : Boolean(script.featured),
            modNote: nextStatus === "hidden" ? modNote : "",
            updatedAt: Date.now(),
          };
          const put = await rtdbPutIfMatch(path, updated, etag);
          if (put.ok) return res.status(200).json({ ok: true, status: nextStatus });
        }
        return res.status(409).json({ ok: false, error: "CONFLICT_RETRY" });
      }

      if (action === "staff_delete_review") {
        const scriptId = String(body.id || "").trim();
        const targetViewerUid = String(body.viewerUid || "").trim();
        if (!SCRIPT_ID_RE.test(scriptId) || !isValidUid(targetViewerUid)) {
          return res.status(400).json({ ok: false, error: "INVALID_ID" });
        }
        const script = await rtdbGet(`theater/scripts/${scriptId}`, null);
        if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
        const authorPlayer = await rtdbGet(`players/${script.authorUid}`, null);
        if (!canStaffManageScript(staffCtx, script, authorPlayer)) return res.status(403).json({ ok: false, error: "FORBIDDEN_CLASS" });
        const revPath = `theater/reviews/${scriptId}/${targetViewerUid}`;
        const revSnap = await rtdbGetWithEtag(revPath, null);
        const rev = revSnap.value;
        if (!isValidReview(rev)) return res.status(404).json({ ok: false, error: "REVIEW_NOT_FOUND" });
        const del = await rtdbPutIfMatch(revPath, null, revSnap.etag);
        if (!del.ok) return res.status(409).json({ ok: false, error: "此短評正在更新或已被刪除，請重新整理。" });
        await bumpScriptStats(scriptId, (st) => ({
          ...st,
          reviews: Math.max(0, st.reviews - 1),
          likes: rev.countedForRank === true ? Math.max(0, st.likes - 1) : st.likes,
        }));
        return res.status(200).json({ ok: true });
      }

      if (action === "staff_create_assignment") {
        const title = cleanText(body.title, 40);
        const promptDesc = cleanText(body.promptDesc, 180);
        if (!title || !promptDesc) return res.status(400).json({ ok: false, error: "請填寫任務標題與說明！" });
        if (containsProfanity(title) || containsProfanity(promptDesc)) {
          return res.status(400).json({ ok: false, error: "任務內容含有不雅字眼，請修改後再派發！" });
        }
        const lang = body.lang === "en" ? "en" : "zh";
        const minScenes = safeInt(body.minScenes, 1, THEATER_ECONOMY.maxScenes, 3);
        const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.dueDate || "")) ? String(body.dueDate) : "";
        const rawClasses = Array.isArray(body.targetClasses) ? body.targetClasses.map(normalizeClassCode).filter(Boolean) : [];
        let targetClasses = [...new Set(rawClasses)];
        if (staffCtx.role === "teacher") {
          const allowed = new Set((staffCtx.assignedClasses || []).map(normalizeClassCode));
          targetClasses = targetClasses.filter((c) => allowed.has(c));
          if (!targetClasses.length) {
            return res.status(403).json({ ok: false, error: "教師請至少選擇一個您負責的班級！" });
          }
        }
        const reqPatterns = Array.isArray(body.requiredPatterns)
          ? [...new Set(body.requiredPatterns.map((x) => cleanText(x, 30)).filter(Boolean))].slice(0, 6)
          : [];
        const id = `asg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const rec = {
          id,
          title,
          promptDesc,
          lang,
          minScenes,
          requiredPatterns: reqPatterns,
          targetClasses,
          dueDate,
          createdByUid: staffCtx.uid,
          createdByName: cleanText(staffCtx.displayName || "老師", 20),
          active: true,
          createdAt: Date.now(),
        };
        await rtdbSet(`theater/assignments/${id}`, rec);
        return res.status(200).json({ ok: true, assignment: rec });
      }

      if (action === "staff_toggle_assignment") {
        const id = String(body.id || "").trim();
        if (!SCRIPT_ID_RE.test(id)) return res.status(400).json({ ok: false, error: "INVALID_ID" });
        const cur = await rtdbGet(`theater/assignments/${id}`, null);
        if (!cur) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
        if (staffCtx.role !== "admin" && cur.createdByUid !== staffCtx.uid) {
          return res.status(403).json({ ok: false, error: "只能管理自己建立的任務喔！" });
        }
        const active = Boolean(body.active);
        await rtdbSet(`theater/assignments/${id}`, { active }, "PATCH");
        return res.status(200).json({ ok: true, active });
      }

      if (action === "staff_delete_assignment") {
        const id = String(body.id || "").trim();
        if (!SCRIPT_ID_RE.test(id)) return res.status(400).json({ ok: false, error: "INVALID_ID" });
        const cur = await rtdbGet(`theater/assignments/${id}`, null);
        if (!cur) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
        if (staffCtx.role !== "admin" && cur.createdByUid !== staffCtx.uid) {
          return res.status(403).json({ ok: false, error: "只能刪除自己建立的任務喔！" });
        }
        await rtdbSet(`theater/assignments/${id}`, null, "DELETE");
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ ok: false, error: "UNKNOWN_STAFF_ACTION" });
    }

    if (!viewerUid) {
      return res.status(401).json({ ok: false, error: "AUTH_REQUIRED", message: "請先登入學生帳號再進行此操作喔！" });
    }
    const me = await rtdbGet(`players/${viewerUid}`, null);
    if (!me) return res.status(401).json({ ok: false, error: "PLAYER_NOT_FOUND" });

    // ── 儲存草稿 / 更新劇本（ETag 保護不覆蓋並行 stats / featured / hidden） ──
    if (action === "save_draft") {
      const title = cleanText(body.title, 30);
      if (!title) return res.status(400).json({ ok: false, error: "EMPTY_TITLE", message: "請先為你的劇本取個好聽的標題！" });
      if (containsProfanity(title)) return res.status(400).json({ ok: false, error: "PROFANITY_FILTERED", message: "標題含有不雅字眼，請修改後再儲存！" });

      const rawAllText = Array.isArray(body.scenes) ? body.scenes.map((s) => s?.text || "").join(" ") : "";
      const lang = detectTheaterLang(rawAllText, body.lang === "en" ? "en" : "zh");
      const rawScenes = Array.isArray(body.scenes) ? body.scenes : [];
      const firstSceneBg = rawScenes.map((s) => s?.backdropId).find((id) => THEATER_BACKDROP_IDS.has(id));
      const backdropId = THEATER_BACKDROP_IDS.has(body.backdropId) ? body.backdropId : (firstSceneBg || "plaza");
      const rawTopCast = Array.isArray(body.castIds) ? body.castIds : [];
      const unionSceneCast = rawScenes.flatMap((s) => (Array.isArray(s?.castIds) ? s.castIds : []));
      const castIds = [...new Set([...rawTopCast, ...unionSceneCast].filter((id) => VALID_ACTORS.has(id)))].slice(0, 4);
      const castFlips = sanitizeCastFlips(body.castFlips, castIds);
      const stageProps = sanitizeStageProps(body.stageProps);

      const checked = validateAndSanitizeScenes(body.scenes, { castIds, lang });
      if (checked.error) return res.status(400).json({ ok: false, error: "INVALID_SCENES", message: checked.error });

      // 驗證指派任務 ID（若學生帶入）
      let validAssignId = null;
      if (body.assignmentId && SCRIPT_ID_RE.test(String(body.assignmentId))) {
        const assignObj = await rtdbGet(`theater/assignments/${String(body.assignmentId)}`, null);
        const myClass = getPlayerClassCode(me);
        if (assignObj && assignObj.active !== false && (!Array.isArray(assignObj.targetClasses) || !assignObj.targetClasses.length || (myClass && assignObj.targetClasses.map(normalizeClassCode).includes(myClass)))) {
          validAssignId = String(body.assignmentId);
        }
      }

      const rawId = String(body.id || "").trim();
      const isUpdating = SCRIPT_ID_RE.test(rawId) && !rawId.startsWith("demo_");

      if (isUpdating) {
        const path = `theater/scripts/${rawId}`;
        for (let attempt = 0; attempt < 5; attempt++) {
          const { value: existing, etag } = await rtdbGetWithEtag(path, null);
          if (!existing) break; // 若節點不存在則改走新建，防搶註自訂 ID
          if (existing.authorUid !== viewerUid) return res.status(403).json({ ok: false, error: "FORBIDDEN" });
          if (existing.status === "hidden") {
            return res.status(403).json({ ok: false, error: "SCRIPT_HIDDEN", message: "這部作品老師先幫你暫存起來囉，想修改可以找老師聊聊！" });
          }

          const wasPub = existing.status === "published";
          const pubCheck = wasPub ? checkPublishQuality({ lang, avgTier: checked.avgTier, scenes: checked.scenes }) : { ok: true };
          const finalStatus = (wasPub && pubCheck.ok) ? "published" : "draft";
          const safePrice = finalStatus === "published"
            ? (checked.originalStars < 1 ? 0 : clampTicketPrice(existing.ticketPrice, checked.avgTier))
            : clampTicketPrice(body.ticketPrice, checked.avgTier);

          const updated = {
            ...existing,
            authorName: cleanText(me.displayName || me.nickname || "小鎮編劇", 20),
            classCode: getPlayerClassCode(me),
            title,
            lang,
            status: finalStatus,
            assignmentId: validAssignId || existing.assignmentId || null,
            backdropId,
            castIds,
            castFlips,
            stageProps,
            avgTier: checked.avgTier,
            originalStars: checked.originalStars,
            ticketPrice: safePrice,
            rhetoricCounts: checked.rhetoricCounts,
            scenes: checked.scenes,
            stats: { ...(existing.stats || { plays: 0, likes: 0, reviews: 0, revenueCoins: 0 }) },
            updatedAt: Date.now(),
          };
          updated.stats.score = computeReputationScore(updated);
          const put = await rtdbPutIfMatch(path, updated, etag);
          if (put.ok) {
            return res.status(200).json({ ok: true, script: buildPublicSummary(updated, { viewerUid, isStaff }), downgraded: wasPub && finalStatus === "draft" });
          }
        }
        // 若連續衝突，明確回 409 請前端稍候再存
        const checkExist = await rtdbGet(`theater/scripts/${rawId}`, null);
        if (checkExist) {
          return res.status(409).json({ ok: false, error: "CONFLICT_RETRY", message: "劇本正在同步更新，請等一秒再儲存喔！" });
        }
      }

      // 新建一律由伺服器產生 ID
      const allScripts = await rtdbGet("theater/scripts", {}) || {};
      const myCount = Object.values(allScripts).filter((s) => s && s.authorUid === viewerUid).length;
      if (myCount >= MAX_SCRIPTS_PER_USER) {
        return res.status(400).json({ ok: false, error: "LIMIT_REACHED", message: `每位同學最多保存 ${MAX_SCRIPTS_PER_USER} 部劇本，可以先整理或刪除用不到的草稿喔！` });
      }
      const scriptId = `scr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      const record = {
        id: scriptId,
        authorUid: viewerUid,
        authorName: cleanText(me.displayName || me.nickname || "小鎮編劇", 20),
        classCode: getPlayerClassCode(me),
        title,
        lang,
        status: "draft",
        featured: false,
        assignmentId: validAssignId,
        themeSpec: null,
        backdropId,
        castIds,
        castFlips,
        stageProps,
        avgTier: checked.avgTier,
        originalStars: checked.originalStars,
        ticketPrice: clampTicketPrice(body.ticketPrice, checked.avgTier),
        rhetoricCounts: checked.rhetoricCounts,
        scenes: checked.scenes,
        stats: { plays: 0, likes: 0, reviews: 0, revenueCoins: 0, score: 0 },
        createdAt: Date.now(),
        updatedAt: Date.now(),
        publishedAt: 0,
      };
      record.stats.score = computeReputationScore(record);
      await rtdbSet(`theater/scripts/${scriptId}`, record);
      return res.status(200).json({ ok: true, script: buildPublicSummary(record, { viewerUid, isStaff }), downgraded: false });
    }

    // ── 掛牌公演（品質去重鎖 + 同時公演上限 + ETag 防覆蓋） ──
    if (action === "publish") {
      const scriptId = String(body.id || "").trim();
      if (!SCRIPT_ID_RE.test(scriptId) || scriptId.startsWith("demo_")) return res.status(400).json({ ok: false, error: "INVALID_ID" });
      const path = `theater/scripts/${scriptId}`;
      const allScripts = await rtdbGet("theater/scripts", {}) || {};
      const myPubCount = Object.values(allScripts).filter((s) => s && s.authorUid === viewerUid && s.status === "published" && s.id !== scriptId).length;
      if (myPubCount >= MAX_PUBLISHED_PER_USER) {
        return res.status(400).json({ ok: false, error: "PUB_LIMIT", message: `同時最多可以讓 ${MAX_PUBLISHED_PER_USER} 部作品在「正在熱映」演出，先將較舊的作品收進草稿區再換新片吧！` });
      }
      for (let attempt = 0; attempt < 5; attempt++) {
        const { value: script, etag } = await rtdbGetWithEtag(path, null);
        if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
        if (script.authorUid !== viewerUid) return res.status(403).json({ ok: false, error: "FORBIDDEN" });
        if (script.status === "hidden") {
          return res.status(403).json({ ok: false, error: "SCRIPT_HIDDEN", message: "這部作品老師先幫你暫存起來囉，想修改可以找老師聊聊！" });
        }
        const qCheck = checkPublishQuality(script);
        if (!qCheck.ok) return res.status(400).json({ ok: false, error: qCheck.error, message: qCheck.message });

        let ticketPrice = clampTicketPrice(body.ticketPrice, script.avgTier);
        // 若全部幕數皆參考示範句（原創星為 0），僅開放免費公演鼓勵原創創作
        if (ticketPrice > 0 && Number(script.originalStars || 0) < 1) {
          ticketPrice = 0;
        }
        const maxPrice = THEATER_ECONOMY.maxPriceByTier[Math.max(1, Math.min(3, Math.floor(Number(script.avgTier || 2))))] ?? 5;

        const updated = {
          ...script,
          status: "published",
          ticketPrice,
          publishedAt: script.publishedAt || Date.now(),
          updatedAt: Date.now(),
        };
        updated.stats = { ...(script.stats || { plays: 0, likes: 0, reviews: 0, revenueCoins: 0 }) };
        updated.stats.score = computeReputationScore(updated);
        const put = await rtdbPutIfMatch(path, updated, etag);
        if (put.ok) {
          return res.status(200).json({
            ok: true,
            script: buildPublicSummary(updated, { viewerUid, isStaff }),
            maxPrice,
            forcedFree: safeInt(body.ticketPrice, 0, 10, 0) > 0 && ticketPrice === 0,
          });
        }
      }
      return res.status(409).json({ ok: false, error: "CONFLICT_RETRY", message: "系統忙碌中，請稍候一秒再掛牌喔！" });
    }

    // ── 收回草稿 / 刪除草稿 ──
    if (action === "unpublish") {
      const scriptId = String(body.id || "").trim();
      if (!SCRIPT_ID_RE.test(scriptId) || scriptId.startsWith("demo_")) return res.status(400).json({ ok: false, error: "INVALID_ID" });
      const path = `theater/scripts/${scriptId}`;
      const { value: script, etag } = await rtdbGetWithEtag(path, null);
      if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
      if (script.authorUid !== viewerUid) return res.status(403).json({ ok: false, error: "FORBIDDEN" });
      if (script.status === "hidden") return res.status(403).json({ ok: false, error: "SCRIPT_HIDDEN" });
      const put = await rtdbPutIfMatch(path, { ...script, status: "draft", updatedAt: Date.now() }, etag);
      return put.ok ? res.status(200).json({ ok: true }) : res.status(409).json({ ok: false, error: "CONFLICT_RETRY" });
    }

    if (action === "delete") {
      const scriptId = String(body.id || "").trim();
      if (!SCRIPT_ID_RE.test(scriptId) || scriptId.startsWith("demo_")) return res.status(400).json({ ok: false, error: "INVALID_ID" });
      const script = await rtdbGet(`theater/scripts/${scriptId}`, null);
      if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
      if (script.authorUid !== viewerUid) return res.status(403).json({ ok: false, error: "FORBIDDEN" });
      if (script.status === "hidden") return res.status(403).json({ ok: false, error: "SCRIPT_HIDDEN", message: "這部作品老師先幫你暫存起來囉。" });
      if (safeInt(script.stats?.plays, 0, 1_000_000, 0) > 0) {
        return res.status(400).json({ ok: false, error: "HAS_PLAYS", message: "已經有觀眾看過這部劇了，不能刪除，請改用「收進草稿區」喔！" });
      }
      await rtdbSet(`theater/scripts/${scriptId}`, null, "DELETE");
      return res.status(200).json({ ok: true });
    }

    // ── 購票入場（pending 排除 + 逾時接管 + expectedPrice + 失敗回滾） ──
    if (action === "buy_ticket") {
      const scriptId = String(body.id || "").trim();
      if (!SCRIPT_ID_RE.test(scriptId)) return res.status(400).json({ ok: false, error: "INVALID_ID" });
      const demo = getDemoFallbackList().find((d) => d.id === scriptId);
      if (demo) {
        return res.status(200).json({
          ok: true,
          alreadyOwned: true,
          pricePaid: 0,
          creatorEarned: 0,
          burnedTax: 0,
          ticketToken: makeTicketToken({ scriptId, viewerUid, startedAt: Date.now(), sceneCount: demo.scenes.length }),
          script: demo,
          coins: safeInt(me.coins, 0, 1_000_000_000, 0),
        });
      }

      const script = await rtdbGet(`theater/scripts/${scriptId}`, null);
      if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
      const authorPlayer = isStaff ? await rtdbGet(`players/${script.authorUid}`, null) : null;
      const isAuthor = script.authorUid === viewerUid;
      const canStaffView = Boolean(isStaff && canStaffManageScript(staffCtx, script, authorPlayer));
      if (script.status !== "published" && !isAuthor && !canStaffView) {
        return res.status(403).json({ ok: false, error: "NOT_PUBLISHED", message: "這部劇本目前還沒開放公演喔！" });
      }

      const purchasePath = `theater/purchases/${scriptId}/${viewerUid}`;
      const existingPurchase = await rtdbGetWithEtag(purchasePath, null);
      const pVal = existingPurchase.value;
      const validOwned = isValidPurchase(pVal);
      const sceneCount = Array.isArray(script.scenes) ? script.scenes.length : 1;
      const now = Date.now();
      const price = (script.featured || isAuthor || canStaffView) ? 0 : clampTicketPrice(script.ticketPrice, script.avgTier);

      // 已購買（非 pending） / 作者 / 老師 / 老師精選 / 免費票
      if (validOwned || isAuthor || canStaffView || price <= 0) {
        if (!validOwned && !isAuthor && !canStaffView && (!pVal || (pVal.pending && now - Number(pVal.ts || 0) > STALE_PENDING_MS))) {
          const claim = await rtdbPutIfMatch(purchasePath, {
            pricePaid: 0, creatorEarned: 0, burnedTax: 0, startedAt: now, completedAt: 0, liked: false, counted: false, ts: now,
          }, existingPurchase.etag);
          if (claim.ok) {
            await bumpScriptStats(scriptId, (st) => ({ ...st, plays: st.plays + 1 }));
          }
        }
        return res.status(200).json({
          ok: true,
          alreadyOwned: validOwned,
          pricePaid: 0,
          creatorEarned: 0,
          burnedTax: 0,
          ticketToken: makeTicketToken({ scriptId, viewerUid, startedAt: now, sceneCount }),
          script: { ...buildPublicSummary(script, { viewerUid, isStaff: canStaffView, purchase: validOwned ? pVal : { ts: now } }), scenes: script.scenes || [] },
          coins: safeInt(me.coins, 0, 1_000_000_000, 0),
        });
      }

      // 變價防釣魚：比對前端看到的票價
      if (body.expectedPrice !== undefined && body.expectedPrice !== null) {
        const expPrice = safeInt(body.expectedPrice, 0, 10, -1);
        if (expPrice !== price) {
          return res.status(409).json({ ok: false, error: "PRICE_CHANGED", message: `這部劇的票價剛剛更新為 ${price === 0 ? "免費" : `${price} 🪙`}，請重新整理後再確認喔！`, currentPrice: price });
        }
      }

      // 檢查是否有未逾時的併發 pending 鎖
      if (pVal?.pending && now - Number(pVal.ts || 0) <= STALE_PENDING_MS) {
        return res.status(409).json({ ok: false, error: "PURCHASE_BUSY", message: "購票處理中，請稍候一秒再試喔！" });
      }

      const lockClaim = await rtdbPutIfMatch(purchasePath, {
        pending: true, pricePaid: price, creatorEarned: 0, burnedTax: price, startedAt: now, completedAt: 0, liked: false, counted: false, ts: now,
      }, existingPurchase.etag);
      if (!lockClaim.ok) {
        const fresh = await rtdbGet(purchasePath, null);
        if (isValidPurchase(fresh)) {
          return res.status(200).json({
            ok: true,
            alreadyOwned: true,
            pricePaid: 0,
            ticketToken: makeTicketToken({ scriptId, viewerUid, startedAt: now, sceneCount }),
            script: { ...buildPublicSummary(script, { viewerUid, isStaff: canStaffView, purchase: fresh }), scenes: script.scenes || [] },
            coins: safeInt(me.coins, 0, 1_000_000_000, 0),
          });
        }
        return res.status(409).json({ ok: false, error: "PURCHASE_BUSY", message: "購票處理中，請稍候一秒再試喔！" });
      }

      // 扣觀眾金幣
      const debit = await atomicAdjustCoins(viewerUid, -price);
      if (!debit.ok) {
        await rtdbSet(purchasePath, null, "DELETE").catch(() => {});
        const msg = debit.error === "INSUFFICIENT_COINS"
          ? `金幣不夠囉！需要 ${price} 🪙（目前 ${debit.coins ?? 0} 🪙）`
          : "系統忙碌中，請稍候一秒再試！";
        return res.status(400).json({ ok: false, error: debit.error, message: msg, coins: debit.coins });
      }

      // 鎖 5：創作者每日票房收入上限 40 🪙（整數 70% 算式）
      const today = twDateKey(now);
      const rawCreatorEarn = calcCreatorShare(price);
      let creatorEarned = 0;
      const ledgerRes = await bumpDailyLedger(today, script.authorUid, (cur) => {
        const allow = Math.min(rawCreatorEarn, Math.max(0, THEATER_ECONOMY.creatorDailyCapCoins - cur.creatorEarnedCoins));
        return { value: { ...cur, creatorEarnedCoins: cur.creatorEarnedCoins + allow }, meta: { allow } };
      });
      if (ledgerRes.ok) {
        creatorEarned = safeInt(ledgerRes.meta?.allow, 0, rawCreatorEarn, 0);
        if (creatorEarned > 0) {
          const credit = await atomicAdjustCoins(script.authorUid, creatorEarned);
          if (!credit.ok) {
            console.error("[theater] credit author failed, rolling back ledger:", script.authorUid, creatorEarned, credit.error);
            await bumpDailyLedger(today, script.authorUid, (cur) => ({
              value: { ...cur, creatorEarnedCoins: Math.max(0, cur.creatorEarnedCoins - creatorEarned) },
              meta: { rollback: true },
            })).catch(() => {});
            creatorEarned = 0;
          }
        }
      } else {
        console.warn("[theater] dailyLedger conflict on buy_ticket:", script.authorUid);
      }

      const burnedTax = Math.max(0, price - creatorEarned);
      const finalPurchase = {
        pricePaid: price,
        creatorEarned,
        burnedTax,
        startedAt: now,
        completedAt: 0,
        liked: false,
        counted: false,
        ts: now,
      };
      try {
        await rtdbSet(purchasePath, finalPurchase);
      } catch (err) {
        console.error("[theater] write finalPurchase failed, refunding viewer:", viewerUid, err?.message || err);
        await atomicAdjustCoins(viewerUid, price).catch(() => {});
        await rtdbSet(purchasePath, null, "DELETE").catch(() => {});
        return res.status(500).json({ ok: false, error: "SAVE_FAILED", message: "購票紀錄寫入失敗，金幣已為你全額退回！" });
      }

      const bumped = await bumpScriptStats(scriptId, (st) => ({
        ...st,
        plays: st.plays + 1,
        revenueCoins: st.revenueCoins + creatorEarned,
      }));
      return res.status(200).json({
        ok: true,
        alreadyOwned: false,
        pricePaid: price,
        creatorEarned,
        burnedTax,
        creatorCapHit: ledgerRes.ok && creatorEarned < rawCreatorEarn,
        ticketToken: makeTicketToken({ scriptId, viewerUid, startedAt: now, sceneCount }),
        script: { ...buildPublicSummary(bumped || script, { viewerUid, isStaff: canStaffView, purchase: finalPurchase }), scenes: script.scenes || [] },
        coins: debit.coins,
      });
    }

    // ── 謝幕短評好評（ETag 原子搶鎖 + 無向週上限 + 狀態檢查 + 低努力防灌水） ──
    if (action === "submit_review") {
      const scriptId = String(body.id || "").trim();
      const comment = cleanText(body.comment, 120);
      const tag = String(body.tag || "").trim();
      const tokenStr = String(body.ticketToken || "").trim();

      if (!SCRIPT_ID_RE.test(scriptId)) return res.status(400).json({ ok: false, error: "INVALID_ID" });
      if (scriptId.startsWith("demo_")) {
        return res.status(200).json({ ok: true, demo: true, message: "謝謝觀賞示範劇本！試試看寫你自己的故事吧！" });
      }
      if (!VALID_TAGS.has(tag)) return res.status(400).json({ ok: false, error: "INVALID_TAG", message: "請先點一個你最喜歡的亮點標籤喔！" });
      if (comment.length < THEATER_ECONOMY.minReviewChars) {
        return res.status(400).json({ ok: false, error: "REVIEW_TOO_SHORT", message: `短評至少要寫 ${THEATER_ECONOMY.minReviewChars} 個字，給作者一點具體鼓勵吧！` });
      }
      if (isLowEffortReview(comment)) {
        return res.status(400).json({ ok: false, error: "LOW_EFFORT", message: "試著多寫一個你喜歡的動作、台詞或小點子吧！" });
      }
      if (containsProfanity(comment)) {
        return res.status(400).json({ ok: false, error: "PROFANITY_FILTERED", message: "短評含有不雅字眼，請改成友善溫馨的鼓勵喔！" });
      }

      const tok = verifySession(tokenStr);
      if (!tok || tok.purpose !== "theater_ticket" || tok.uid !== viewerUid || tok.scriptId !== scriptId || (tok.exp && Date.now() > Number(tok.exp))) {
        return res.status(403).json({ ok: false, error: "INVALID_TICKET", message: "票券已過期或無效，請重新從「正在熱映」入場觀賞喔！" });
      }
      const script = await rtdbGet(`theater/scripts/${scriptId}`, null);
      if (!script) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
      if (script.status !== "published") {
        return res.status(403).json({ ok: false, error: "NOT_PUBLISHED", message: "這部作品目前已經收進草稿區囉，無法送出新短評。" });
      }
      if (script.authorUid === viewerUid) {
        return res.status(403).json({ ok: false, error: "SELF_REVIEW", message: "不能幫自己的作品按讚喔！快邀請同學來看戲吧！" });
      }

      const sceneCount = Array.isArray(script.scenes) ? script.scenes.length : 1;
      const minSecRequired = Math.max(Number(tok.minSec || 12), sceneCount * THEATER_ECONOMY.minPlaySecPerScene);
      const minMs = Math.max(4000, minSecRequired * 1000 - 1000);
      const elapsed = Date.now() - Number(tok.startedAt || 0);
      if (elapsed < minMs) {
        const waitSec = Math.ceil((minMs - elapsed) / 1000);
        return res.status(400).json({ ok: false, error: "TOO_FAST", message: `戲還沒演完喔！再看約 ${waitSec} 秒謝幕後就能送出短評。` });
      }

      const reviewPath = `theater/reviews/${scriptId}/${viewerUid}`;
      const purchasePath = `theater/purchases/${scriptId}/${viewerUid}`;
      const [revSnap, purchase] = await Promise.all([
        rtdbGetWithEtag(reviewPath, null),
        rtdbGet(purchasePath, null),
      ]);
      if (!isStaff && !isValidPurchase(purchase)) {
        return res.status(403).json({ ok: false, error: "NO_PURCHASE", message: "請先從「正在熱映」入場看完演出喔！" });
      }

      const now = Date.now();
      const existingRev = revSnap.value;
      const isEdit = isValidReview(existingRev);
      if (!isEdit && existingRev?.pending && now - Number(existingRev.ts || 0) <= STALE_PENDING_MS) {
        return res.status(409).json({ ok: false, error: "REVIEW_BUSY", message: "短評送出中，請稍候一秒！" });
      }

      let countedForRank = isEdit ? Boolean(existingRev?.countedForRank) : false;
      let viewerReward = null;
      let limitNote = "";

      if (!isEdit) {
        // 先以 ETag 搶下首評鎖（杜絕併發雙領 XP 與灌水讚數）
        const claim = await rtdbPutIfMatch(reviewPath, { pending: true, ts: now }, revSnap.etag);
        if (!claim.ok) {
          return res.status(409).json({ ok: false, error: "REVIEW_BUSY", message: "短評已送出或正在處理中喔！" });
        }

        if (isStaff) {
          // 教師／管理員留言視為鼓勵，不影響學生排行榜與不領取觀眾獎勵
          countedForRank = false;
        } else {
          // 鎖 4：無向好友對每週最多計入 2 部好評（每週一重置）
          const wk = twWeekKey(now);
          const pairKey = makeUndirectedPairKey(viewerUid, script.authorUid);
          const wkRes = await bumpFriendWeekly(wk, pairKey, THEATER_ECONOMY.friendWeeklyLimit);
          countedForRank = Boolean(wkRes.ok && wkRes.counted);
          if (wkRes.ok && !wkRes.counted) {
            limitNote = `暖心留言已送給作者！本週你們已經互相集滿 ${THEATER_ECONOMY.friendWeeklyLimit} 次人氣囉，下週一重置（也可以去看看其他同學的作品拿獎勵）！`;
          }
        }

        await rtdbSet(purchasePath, {
          ...(purchase || { pricePaid: 0, creatorEarned: 0, burnedTax: 0, startedAt: tok.startedAt }),
          completedAt: now,
          liked: countedForRank,
          counted: countedForRank,
          ts: purchase?.ts || now,
        }).catch(() => {});

        await bumpScriptStats(scriptId, (st) => ({
          ...st,
          likes: st.likes + (countedForRank ? 1 : 0),
          reviews: st.reviews + 1,
        }));

        // 鎖 5：觀眾每日觀戲獎勵上限 2 場（每天 00:00 重置）
        if (countedForRank && !isStaff) {
          const today = twDateKey(now);
          const vLed = await bumpDailyLedger(today, viewerUid, (cur) => {
            if (cur.viewerRewardedPlays >= THEATER_ECONOMY.viewerDailyRewardedPlays) return null;
            return { value: { ...cur, viewerRewardedPlays: cur.viewerRewardedPlays + 1 }, meta: { granted: true } };
          });
          if (vLed.ok && vLed.meta?.granted) {
            const matKey = script.lang === "en" ? "mat_subj_card" : "mat_grass";
            const gRes = await atomicGrantViewerReward(viewerUid, {
              xp: THEATER_ECONOMY.viewerRewardXp,
              matKey,
              matQty: THEATER_ECONOMY.viewerRewardMat,
            });
            if (gRes.ok) {
              viewerReward = { xp: THEATER_ECONOMY.viewerRewardXp, matKey, matQty: THEATER_ECONOMY.viewerRewardMat, totalXp: gRes.xp };
            } else {
              // 發獎失敗退回今日額度
              await bumpDailyLedger(today, viewerUid, (cur) => ({
                value: { ...cur, viewerRewardedPlays: Math.max(0, cur.viewerRewardedPlays - 1) },
                meta: { rollback: true },
              })).catch(() => {});
            }
          } else if (vLed.limited) {
            limitNote = `今天的觀戲小獎勵（${THEATER_ECONOMY.viewerDailyRewardedPlays}/${THEATER_ECONOMY.viewerDailyRewardedPlays} 場）已經領滿啦，謝謝你一樣給同學鼓勵！明天 00:00 再來看戲就能再領 XP＋素材喔！`;
          }
        }
      }

      const revRecord = {
        tag,
        comment,
        viewerName: cleanText(me.displayName || me.nickname || "小鎮觀眾", 20),
        classCode: getPlayerClassCode(me),
        countedForRank,
        ts: now,
      };
      await rtdbSet(reviewPath, revRecord);

      return res.status(200).json({
        ok: true,
        isEdit,
        countedForRank,
        viewerReward,
        review: { ...revRecord, isMine: true },
        message: limitNote || (viewerReward
          ? `感謝暖心短評！獲得 +${viewerReward.xp} 經驗值(XP)＋學科原料 ×${viewerReward.matQty} ✨`
          : (isEdit ? "短評已更新！" : "暖心短評已送出！謝謝你鼓勵小鎮編劇！")),
      });
    }

    return res.status(400).json({ ok: false, error: "UNKNOWN_ACTION" });
  } catch (err) {
    console.error("[api/theater]", err?.message || err);
    return res.status(500).json({ ok: false, error: "SERVER_ERROR", message: "劇場系統暫時忙碌中，請稍候再試。" });
  }
}
