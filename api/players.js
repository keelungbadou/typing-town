// /api/players — Leaderboard, Self-Save & Admin Management via Firebase RTDB
import {
  getSession,
  isRtdbConfigured,
  rtdbGet,
  rtdbSet,
  sanitizePublicPlayer,
} from "./_firebase.js";

const ALLOWED_SELF_FIELDS = [
  "displayName", "xp", "coins", "energy", "maxEnergy",
  "xpBuffRounds", "xpBuffMult", "coinBuffRounds", "coinBuffMult",
  "questStats", "claimedQuests", "bestCpm", "bestWpm",
  "avgAccuracy", "totalTypedChars", "totalRounds", "combo", "maxCombo",
  "weakChars", "affinity", "inventory", "farmPlots",
  "paperDoll", "ownedWardrobe", "sceneEdits", "lang", "zhuyin",
];

export default async function handler(req, res) {
  if (!isRtdbConfigured()) {
    return res.status(200).json({ ok: false, fallback: true, error: "FIREBASE_NOT_CONFIGURED" });
  }

  try {
    if (req.method === "GET") {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      const wantAdmin = url.searchParams.get("admin") === "1";
      const allMap = (await rtdbGet("players", {})) || {};
      const list = Object.values(allMap).filter(Boolean).map(sanitizePublicPlayer);
      list.sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0));

      if (wantAdmin) {
        const sess = getSession(req);
        if (!sess || sess.role !== "admin") {
          return res.status(403).json({ ok: false, error: "需要管理員權限" });
        }
        return res.status(200).json({ ok: true, players: list });
      }

      const publicBoard = list
        .filter((p) => p.status !== "pending" && p.status !== "rejected")
        .slice(0, 30)
        .map((p) => ({
        uid: p.uid,
        displayName: p.displayName || "小鎮居民",
        role: p.role || "student",
        xp: Number(p.xp || 0),
        bestCpm: Number(p.bestCpm || 0),
        bestWpm: Number(p.bestWpm || 0),
        avgAccuracy: Number(p.avgAccuracy ?? 100),
        paperDoll: p.paperDoll || null,
      }));
      return res.status(200).json({ ok: true, leaderboard: publicBoard });
    }

    if (req.method === "POST") {
      const sess = getSession(req);
      if (!sess) return res.status(401).json({ ok: false, error: "尚未登入" });
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const action = String(body.action || "save_self");

      if (action === "admin_set_status") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const targetUid = String(body.uid || "").trim();
        const status = ["approved", "pending", "rejected"].includes(body.status) ? body.status : "";
        if (!targetUid || !status) return res.status(400).json({ ok: false, error: "參數錯誤" });
        await rtdbSet(`players/${targetUid}`, { status, updatedAt: Date.now() }, "PATCH");
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_update") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const targetUid = String(body.uid || "").trim();
        if (!targetUid) return res.status(400).json({ ok: false, error: "缺少 uid" });
        const patch = {
          xp: Math.max(0, Number(body.xp) || 0),
          coins: Math.max(0, Number(body.coins) || 0),
          energy: Math.max(0, Math.min(100, Number(body.energy) || 0)),
          updatedAt: Date.now(),
        };
        await rtdbSet(`players/${targetUid}`, patch, "PATCH");
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_refill_all") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const allMap = (await rtdbGet("players", {})) || {};
        for (const uid of Object.keys(allMap)) {
          await rtdbSet(`players/${uid}`, { energy: 100, updatedAt: Date.now() }, "PATCH");
        }
        return res.status(200).json({ ok: true });
      }

      // save_self
      const src = body.profile || {};
      const patch = { updatedAt: Date.now() };
      for (const k of ALLOWED_SELF_FIELDS) {
        if (src[k] !== undefined) patch[k] = src[k];
      }
      await rtdbSet(`players/${sess.uid}`, patch, "PATCH");
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ ok: false, fallback: true, error: err?.message || "RTDB error" });
  }
}
