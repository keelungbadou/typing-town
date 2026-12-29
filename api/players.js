// /api/players — Leaderboard, Self-Save & Admin Management via Firebase RTDB
import crypto from "node:crypto";
import {
  defaultPlayer,
  getSession,
  getAdminSession,
  getStaffCookieSession,
  hashPassword,
  isRtdbConfigured,
  isValidUid,
  normalizeFarmPlots,
  normalizeUnlockedPlots,
  rtdbGet,
  rtdbSet,
  sanitizePublicPlayer,
  setSessionCookie,
  signSession,
  verifyPassword,
} from "./_firebase.js";
import { containsProfanity } from "../js/profanity_filter.js";
import { canViewerSeePlayer, getTownSettings, saveTownSettings, sanitizeSettings } from "./_settings.js";
import {
  canStaffManagePlayer,
  canStaffSeeMail,
  filterPlayersForStaff,
  getVerifiedStaffContext,
  normalizeAssignedClasses,
  normalizeAssignedUids,
  normalizeClassCode,
} from "./_rbac.js";

function usernameToUid(username) {
  return "u_" + crypto.createHash("sha256").update(String(username).toLowerCase().trim()).digest("hex").slice(0, 16);
}

function formatPublicLabel(p) {
  if (!p) return "小鎮居民";
  if (p.role === "student") {
    const nick = String(p.nickname || "").trim();
    const cls = String(p.className || "").trim();
    const seat = String(p.seatNo || "").trim();
    const meta = [cls, seat ? `${seat}號` : ""].filter(Boolean).join(" ");
    if (nick && meta) return `${meta} · ${nick}`;
    if (nick) return nick;
    if (meta) return meta;
    return "小鎮同學";
  }
  return String(p.nickname || p.displayName || "小鎮居民").trim();
}

const VISIT_SEED_META = {
  wheat_seed: { cropId: "wheat_crop", growSec: 60, boostPct: 35 },
  corn_seed: { cropId: "corn_crop", growSec: 90, boostPct: 25 },
  berry_seed: { cropId: "berry_crop", growSec: 120, boostPct: 20 },
};

const BUSINESS_BUILDING_META = {
  cart: { nameZh: "花車", price: 150 },
  house: { nameZh: "木屋", price: 280 },
  teahouse: { nameZh: "茶屋", price: 300 },
  cafe: { nameZh: "咖啡館", price: 320 },
  observatory: { nameZh: "觀星塔", price: 380 },
  church: { nameZh: "教堂", price: 420 },
};

function enforceSingleBusinessBuildingServer(target) {
  const rawEdits = target?.sceneEdits;
  if (!rawEdits || typeof rawEdits !== "object") return null;
  const rawAdded = rawEdits.added;
  const addedList = Array.isArray(rawAdded)
    ? rawAdded
    : (rawAdded && typeof rawAdded === "object" ? Object.values(rawAdded) : []);
  if (!addedList.length) return null;
  const seen = new Set();
  const kept = [];
  const removed = [];
  let refundCoins = 0;
  for (const prop of addedList) {
    if (!prop || typeof prop !== "object") continue;
    const meta = BUSINESS_BUILDING_META[prop.type];
    if (meta) {
      if (seen.has(prop.type)) {
        removed.push(prop);
        refundCoins += meta.price;
        continue;
      }
      seen.add(prop.type);
    }
    kept.push(prop);
  }
  if (!removed.length) return null;
  const nextSceneEdits = {
    moved: rawEdits.moved && typeof rawEdits.moved === "object" ? rawEdits.moved : {},
    deleted: Array.isArray(rawEdits.deleted) ? rawEdits.deleted : [],
    added: kept,
  };
  const nextRentDaily = target.rentDaily && typeof target.rentDaily === "object"
    ? {
        ...target.rentDaily,
        counts: target.rentDaily.counts && typeof target.rentDaily.counts === "object" ? { ...target.rentDaily.counts } : {},
        progress: target.rentDaily.progress && typeof target.rentDaily.progress === "object" ? { ...target.rentDaily.progress } : {},
      }
    : null;
  if (nextRentDaily) {
    for (const r of removed) {
      if (r.id) {
        delete nextRentDaily.counts[r.id];
        delete nextRentDaily.progress[r.id];
      }
    }
  }
  const prevPending = target.pendingBuildingRefund && typeof target.pendingBuildingRefund === "object"
    ? target.pendingBuildingRefund
    : null;
  const removedNames = [...new Set([
    ...(Array.isArray(prevPending?.names) ? prevPending.names : []),
    ...removed.map((r) => BUSINESS_BUILDING_META[r.type]?.nameZh || r.type),
  ])];
  const nextCoins = Math.max(0, Math.floor(Number(target.coins || 0))) + refundCoins;
  const pendingBuildingRefund = {
    removedCount: Math.max(0, Number(prevPending?.removedCount || 0)) + removed.length,
    refundCoins: Math.max(0, Number(prevPending?.refundCoins || 0)) + refundCoins,
    names: removedNames,
    at: Date.now(),
  };
  const patch = {
    sceneEdits: nextSceneEdits,
    coins: nextCoins,
    pendingBuildingRefund,
    updatedAt: Date.now(),
  };
  if (nextRentDaily) patch.rentDaily = nextRentDaily;
  return {
    patch,
    sceneEdits: nextSceneEdits,
    removedCount: removed.length,
    refundCoins,
    names: removedNames,
  };
}

const ALLOWED_SELF_FIELDS = [
  "displayName", "nickname", "xp", "coins", "energy", "maxEnergy", "lastEnergyAt",
  "xpBuffRounds", "xpBuffMult", "coinBuffRounds", "coinBuffMult", "energySaveRounds", "bonusCoinRounds", "bonusCoinAmt",
  "questStats", "claimedQuests", "questState", "streakDays", "lastCheckInDate", "bestCpm", "bestWpm",
  "avgAccuracy", "totalTypedChars", "totalRounds", "combo", "maxCombo",
  "typingStats",
  "weakChars", "affinity", "inventory", "farmPlots", "unlockedFarmPlots", "unlockedPlots", "visitTickets", "rentCollectedAt", "rentDaily",
  "paperDoll", "ownedWardrobe", "sceneEdits", "pendingBuildingRefund", "principalPenaltyCount", "lastTrainType", "townEngine", "lang", "zhuyin", "aiMode", "eduStats", "answerLog", "topicStats", "domainStats", "seenGuide", "dailyFirstWin", "ufoTubePremium",
];

export default async function handler(req, res) {
  if (!isRtdbConfigured()) {
    return res.status(200).json({ ok: false, fallback: true, error: "FIREBASE_NOT_CONFIGURED" });
  }

  try {
    if (req.method === "GET") {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      if (url.searchParams.get("settings") === "1") {
        const settings = await getTownSettings();
        res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=30");
        return res.status(200).json({ ok: true, settings });
      }
      const visitUid = url.searchParams.get("visit");
      if (visitUid) {
        if (!isValidUid(visitUid)) return res.status(400).json({ ok: false, error: "無效的玩家編號" });
        const sess = getSession(req);
        const [target, settings, viewer] = await Promise.all([
          rtdbGet(`players/${visitUid}`, null),
          getTownSettings(),
          sess && sess.role !== "admin" ? rtdbGet(`players/${sess.uid}`, null) : Promise.resolve(null),
        ]);
        if (!target || ((target.status === "pending" || target.status === "rejected" || target.hideFromPublic === true) && sess?.role !== "admin")) {
          return res.status(404).json({ ok: false, error: "找不到這位同學的小鎮" });
        }
        if (sess && sess.role !== "admin" && !canViewerSeePlayer(viewer || { uid: sess.uid, role: sess.role }, target, settings)) {
          return res.status(403).json({ ok: false, error: "你們不在同一個沙盒班級群組喔！" });
        }
        const cleaned = enforceSingleBusinessBuildingServer(target);
        if (cleaned) {
          await rtdbSet(`players/${visitUid}`, cleaned.patch, "PATCH");
          target.sceneEdits = cleaned.sceneEdits;
        }
        return res.status(200).json({
          ok: true,
          town: {
            uid: target.uid || visitUid,
            displayName: formatPublicLabel(target),
            className: String(target.className || ""),
            seatNo: String(target.seatNo || ""),
            role: target.role || "student",
            xp: Number(target.xp || 0),
            paperDoll: target.paperDoll || null,
            ownedWardrobe: Array.isArray(target.ownedWardrobe) ? target.ownedWardrobe : [],
            farmPlots: normalizeFarmPlots(target.farmPlots),
            unlockedFarmPlots: Number(target.unlockedFarmPlots || 0),
            unlockedPlots: normalizeUnlockedPlots(target.unlockedPlots, target.unlockedFarmPlots),
            sceneEdits: target.sceneEdits || null,
            townEngine: target.townEngine && typeof target.townEngine === "object"
              ? (() => {
                  const rawUnl = target.townEngine.unlockedDistricts;
                  const unlArr = Array.isArray(rawUnl)
                    ? rawUnl.filter((x) => typeof x === "string")
                    : (rawUnl && typeof rawUnl === "object" ? Object.values(rawUnl).filter((x) => typeof x === "string") : []);
                  const rawDists = target.townEngine.districts && typeof target.townEngine.districts === "object"
                    ? target.townEngine.districts
                    : {};
                  const safeDists = {};
                  for (const [did, ds] of Object.entries(rawDists)) {
                    if (!ds || typeof ds !== "object") continue;
                    const rawPers = Array.isArray(ds.personalScenery) ? ds.personalScenery : [];
                    const safePers = rawPers.slice(0, 60).filter((it) => it && typeof it === "object" && typeof it.type === "string").map((it) => ({
                      id: String(it.id || "").slice(0, 60),
                      kind: it.kind === "tree" ? "tree" : "prop",
                      type: String(it.type).slice(0, 32),
                      x: Math.max(-145, Math.min(145, Number(it.x) || 0)),
                      z: Math.max(-110, Math.min(110, Number(it.z) || 0)),
                      yaw: Math.max(-Math.PI, Math.min(Math.PI, Number(it.yaw) || 0)),
                      sc: Math.max(0.4, Math.min(2.0, Number(it.sc) || 1)),
                    }));
                    safeDists[did] = {
                      unlockedCells: ds.unlockedCells && typeof ds.unlockedCells === "object" ? ds.unlockedCells : {},
                      placed: ds.placed && typeof ds.placed === "object" ? ds.placed : {},
                      activeSkin: typeof ds.activeSkin === "string" ? ds.activeSkin : "",
                      personalScenery: safePers,
                    };
                  }
                  return {
                    activeDistrictId: typeof target.townEngine.activeDistrictId === "string" ? target.townEngine.activeDistrictId : "science_ecosystem_v1",
                    unlockedDistricts: unlArr.length ? unlArr : ["science_ecosystem_v1"],
                    districts: safeDists,
                  };
                })()
              : null,
          },
        });
      }
      const wantDir = url.searchParams.get("directory") === "1";
      const wantAdmin = url.searchParams.get("admin") === "1";
      const sess = getSession(req);
      const [allMapRaw, settings] = await Promise.all([rtdbGet("players", {}), getTownSettings()]);
      const allMap = allMapRaw || {};
      const viewer = sess ? (sess.role === "admin" ? { uid: sess.uid, role: "admin" } : (allMap[sess.uid] || { uid: sess.uid, role: sess.role })) : null;
      const list = Object.values(allMap).filter(Boolean).map(sanitizePublicPlayer);
      list.sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0));

      if (wantDir) {
        const directory = list
          .filter((p) => p.status !== "pending" && p.status !== "rejected" && p.hideFromPublic !== true)
          .filter((p) => canViewerSeePlayer(viewer, p, settings))
          .map((p) => ({
            uid: p.uid,
            displayName: formatPublicLabel(p),
            nickname: String(p.nickname || "").trim().slice(0, 12),
            className: String(p.className || ""),
            seatNo: String(p.seatNo || ""),
            role: p.role || "student",
          }));
        res.setHeader("Cache-Control", (settings.sandboxes.enabled || viewer) ? "private, no-store" : "public, s-maxage=30, stale-while-revalidate=60");
        return res.status(200).json({ ok: true, directory, settings });
      }

      if (url.searchParams.get("backup") === "1") {
        res.setHeader("Cache-Control", "private, no-store");
        const adm = getAdminSession(req);
        if (!adm) {
          return res.status(403).json({ ok: false, error: "需要管理員權限" });
        }
        const rawPlayers = (await rtdbGet("players", {})) || {};
        const rawMail = (await rtdbGet("mail", {})) || {};
        return res.status(200).json({
          ok: true,
          version: 1,
          exportedAt: new Date().toISOString(),
          players: rawPlayers,
          mail: rawMail,
          settings,
        });
      }

      if (url.searchParams.get("admin_mail") === "1") {
        res.setHeader("Cache-Control", "private, no-store");
        const staff = await getVerifiedStaffContext(req);
        if (!staff.ok) {
          return res.status(staff.status || 403).json({ ok: false, error: staff.error || "需要管理員或教師權限" });
        }
        const rawMail = (await rtdbGet("mail", {})) || {};
        const byUid = Object.fromEntries(list.map((p) => [p.uid, p]));
        const messages = [];
        for (const [boxUid, box] of Object.entries(rawMail)) {
          if (!box || typeof box !== "object") continue;
          for (const [mailId, m] of Object.entries(box)) {
            if (!m || typeof m !== "object") continue;
            const entry = {
              id: m.id || mailId,
              boxUid,
              fromUid: String(m.fromUid || ""),
              fromName: String(m.fromName || byUid[m.fromUid]?.displayName || "未知寄件人"),
              fromClass: String(m.fromClass || byUid[m.fromUid]?.className || ""),
              toUid: String(m.toUid || boxUid),
              toName: String(m.toName || byUid[m.toUid || boxUid]?.displayName || "未知收件人"),
              toClass: String(m.toClass || byUid[m.toUid || boxUid]?.className || ""),
              message: String(m.message || ""),
              createdAt: Number(m.createdAt || 0),
              read: Boolean(m.read),
              isNotice: Boolean(m.isNotice || String(m.fromUid || "").startsWith("notice_") || String(m.fromUid || "").startsWith("admin_")),
              flagged: Boolean(m.flagged || containsProfanity(String(m.message || ""))),
            };
            if (canStaffSeeMail(staff, entry, byUid)) {
              messages.push(entry);
            }
          }
        }
        messages.sort((a, b) => b.createdAt - a.createdAt);
        return res.status(200).json({ ok: true, mail: messages.slice(0, 600), profanityEnabled: true });
      }

      if (wantAdmin) {
        res.setHeader("Cache-Control", "private, no-store");
        const staff = await getVerifiedStaffContext(req);
        if (!staff.ok) {
          return res.status(staff.status || 403).json({ ok: false, error: staff.error || "需要管理員或教師權限" });
        }
        const visiblePlayers = staff.role === "admin" ? list : filterPlayersForStaff(staff, list);
        return res.status(200).json({
          ok: true,
          players: visiblePlayers,
          settings: staff.role === "admin" ? settings : { classLangMode: settings.classLangMode },
          staffRole: staff.role,
          staffProfile: staff,
        });
      }

      const publicBoard = list
        .filter((p) => p.status !== "pending" && p.status !== "rejected" && p.hideFromPublic !== true)
        .filter((p) => canViewerSeePlayer(viewer, p, settings))
        .slice(0, 200)
        .map((p) => ({
        uid: p.uid,
        displayName: formatPublicLabel(p),
        nickname: String(p.nickname || "").trim().slice(0, 12),
        className: String(p.className || ""),
        seatNo: String(p.seatNo || ""),
        role: p.role || "student",
        xp: Number(p.xp || 0),
        coins: Number(p.coins || 0),
        updatedAt: Number(p.updatedAt || 0),
        bestCpm: Number(p.bestCpm || 0),
        bestWpm: Number(p.bestWpm || 0),
        avgAccuracy: Number(p.avgAccuracy ?? 100),
        typingStats: p.typingStats ? {
          zh: {
            correctChars: Number(p.typingStats?.zh?.correctChars || 0),
            wrongChars: Number(p.typingStats?.zh?.wrongChars || 0),
            totalChars: Number(p.typingStats?.zh?.totalChars || 0),
            totalSec: Number(p.typingStats?.zh?.totalSec || 0),
            rounds: Number(p.typingStats?.zh?.rounds || 0),
            bestCpm: Number(p.typingStats?.zh?.bestCpm || 0),
          },
          en: {
            correctChars: Number(p.typingStats?.en?.correctChars || 0),
            wrongChars: Number(p.typingStats?.en?.wrongChars || 0),
            totalChars: Number(p.typingStats?.en?.totalChars || 0),
            totalSec: Number(p.typingStats?.en?.totalSec || 0),
            rounds: Number(p.typingStats?.en?.rounds || 0),
            bestCpm: Number(p.typingStats?.en?.bestCpm || 0),
          },
        } : null,
        paperDoll: p.paperDoll || null,
      }));
      res.setHeader("Cache-Control", (settings.sandboxes.enabled || viewer) ? "private, no-store" : "public, s-maxage=30, stale-while-revalidate=60");
      return res.status(200).json({ ok: true, leaderboard: publicBoard, settings });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const action = String(body.action || "save_self");
      const sess = action.startsWith("admin_") ? (getStaffCookieSession(req) || getSession(req)) : getSession(req);
      if (!sess) return res.status(401).json({ ok: false, error: "尚未登入" });

      if (action === "admin_save_settings") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const incoming = body.settings && typeof body.settings === "object" ? { ...body.settings } : {};
        if (!("perfProfiles" in incoming) || !("districtSceneryEdits" in incoming) || !("plazaDefaultScene" in incoming)) {
          const cur = await getTownSettings();
          if (!("perfProfiles" in incoming) && cur.perfProfiles && Object.keys(cur.perfProfiles).length > 0) incoming.perfProfiles = cur.perfProfiles;
          if (!("districtSceneryEdits" in incoming) && cur.districtSceneryEdits && Object.keys(cur.districtSceneryEdits).length > 0) incoming.districtSceneryEdits = cur.districtSceneryEdits;
          if (!("plazaDefaultScene" in incoming) && cur.plazaDefaultScene) incoming.plazaDefaultScene = cur.plazaDefaultScene;
        }
        const saved = await saveTownSettings(incoming);
        return res.status(200).json({ ok: true, settings: saved });
      }

      if (action === "admin_save_perf_profile") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const tier = String(body.tier || "").trim();
        if (!["smooth", "standard", "high"].includes(tier)) {
          return res.status(400).json({ ok: false, error: "無效的畫質檔位" });
        }
        const cur = await getTownSettings();
        const nextProfiles = { ...(cur.perfProfiles || {}) };
        if (body.profile === null) delete nextProfiles[tier];
        else nextProfiles[tier] = body.profile;
        const saved = await saveTownSettings({ ...cur, perfProfiles: nextProfiles });
        return res.status(200).json({ ok: true, settings: saved });
      }

      if (action === "admin_save_district_scenery") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const districtId = String(body.districtId || "").trim();
        if (!["science_ecosystem_v1", "english_harbor_v1", "math_geometry_v1"].includes(districtId)) {
          return res.status(400).json({ ok: false, error: "無效的分鎮 ID" });
        }
        const cur = await getTownSettings();
        const nextScenery = { ...(cur.districtSceneryEdits || {}) };
        if (body.edits === null) delete nextScenery[districtId];
        else nextScenery[districtId] = body.edits;
        const saved = await saveTownSettings({ ...cur, districtSceneryEdits: nextScenery });
        return res.status(200).json({ ok: true, settings: saved });
      }

      if (action === "admin_set_plaza_default_scene") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const cur = await getTownSettings();
        const saved = await saveTownSettings({ ...cur, plazaDefaultScene: body.sceneEdits || null });
        return res.status(200).json({ ok: true, plazaDefaultScene: saved.plazaDefaultScene, settings: saved });
      }

      if (action === "admin_set_visibility") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const targetUid = String(body.uid || "").trim();
        if (!targetUid || !isValidUid(targetUid)) return res.status(400).json({ ok: false, error: "參數錯誤" });
        const existing = await rtdbGet(`players/${targetUid}`, null);
        if (!existing) return res.status(404).json({ ok: false, error: "找不到此帳號" });
        await rtdbSet(`players/${targetUid}`, { hideFromPublic: Boolean(body.hideFromPublic), updatedAt: Date.now() }, "PATCH");
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_set_status") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const targetUid = String(body.uid || "").trim();
        const status = ["approved", "pending", "rejected"].includes(body.status) ? body.status : "";
        if (!targetUid || !isValidUid(targetUid) || targetUid.startsWith("admin_") || !status) return res.status(400).json({ ok: false, error: "參數錯誤" });
        const existing = await rtdbGet(`players/${targetUid}`, null);
        if (!existing || existing.role === "admin") return res.status(404).json({ ok: false, error: "找不到此帳號" });
        const patch = { status, updatedAt: Date.now() };
        if (status !== "approved") patch.sessionVer = Number(existing.sessionVer || 0) + 1;
        await rtdbSet(`players/${targetUid}`, patch, "PATCH");
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_batch_status") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const uids = Array.isArray(body.uids) ? body.uids.map(String).filter(isValidUid).slice(0, 1000) : [];
        const status = ["approved", "pending", "rejected"].includes(body.status) ? body.status : "";
        if (!uids.length || !status) return res.status(400).json({ ok: false, error: "參數錯誤" });
        const allMap = (await rtdbGet("players", {})) || {};
        for (const uid of uids) {
          const ex = allMap[uid];
          if (!ex || uid.startsWith("admin_") || ex.role === "admin") continue;
          const patch = { status, updatedAt: Date.now() };
          if (status !== "approved") patch.sessionVer = Number(ex.sessionVer || 0) + 1;
          await rtdbSet(`players/${uid}`, patch, "PATCH");
        }
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_bulk_import") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const rawUsers = Array.isArray(body.users) ? body.users.slice(0, 1000) : [];
        const passMode = body.passMode === "same_as_username" ? "same_as_username" : "fixed";
        const fixedPass = String(body.defaultPassword || "123456").trim();
        if (passMode === "fixed" && fixedPass.length < 4) {
          return res.status(400).json({ ok: false, error: "預設密碼至少需要 4 碼" });
        }
        const allowUpdate = Boolean(body.allowUpdate);
        const existingMap = (await rtdbGet("players", {})) || {};
        let created = 0;
        let updated = 0;
        let skipped = 0;
        const errors = [];
        for (const row of rawUsers) {
          const uname = String(row?.username || "").trim().toLowerCase();
          if (!uname) continue;
          const className = String(row?.className || "").slice(0, 16);
          const seatNo = String(row?.seatNo || "").slice(0, 6);
          const rawName = String(row?.displayName || "").trim().slice(0, 20);
          const fullName = rawName || [className, seatNo ? `${seatNo}號` : ""].filter(Boolean).join(" ") || uname;
          const uid = usernameToUid(uname);
          const rowPass = String(row?.password || "").trim();
          if (existingMap[uid]) {
            if (!allowUpdate || existingMap[uid].role === "admin" || existingMap[uid].role === "teacher") {
              skipped++;
              continue;
            }
            if (rowPass && rowPass.length < 4) {
              errors.push(`${uname}: 密碼至少需要 4 碼`);
              continue;
            }
            const patch = { updatedAt: Date.now() };
            if (className) patch.className = className;
            if (seatNo) patch.seatNo = seatNo;
            if (row?.hasExplicitName && rawName) patch.displayName = rawName;
            if (["approved", "pending", "rejected"].includes(row?.status)) patch.status = row.status;
            if (Number.isFinite(Number(row?.xp)) && row.xp !== "" && row.xp != null) patch.xp = Math.max(0, Math.floor(Number(row.xp)));
            if (Number.isFinite(Number(row?.coins)) && row.coins !== "" && row.coins != null) patch.coins = Math.max(0, Math.floor(Number(row.coins)));
            if (Number.isFinite(Number(row?.energy)) && row.energy !== "" && row.energy != null) patch.energy = Math.max(0, Math.min(200, Math.floor(Number(row.energy))));
            if (Number.isFinite(Number(row?.bestCpm)) && row.bestCpm !== "" && row.bestCpm != null) patch.bestCpm = Math.max(0, Math.min(300, Math.round(Number(row.bestCpm))));
            if (Number.isFinite(Number(row?.avgAccuracy)) && row.avgAccuracy !== "" && row.avgAccuracy != null) patch.avgAccuracy = Math.max(0, Math.min(100, Math.round(Number(row.avgAccuracy))));
            if (rowPass) {
              patch.passwordHash = hashPassword(rowPass);
              patch.sessionVer = Number(existingMap[uid].sessionVer || 0) + 1;
            }
            try {
              await rtdbSet(`players/${uid}`, patch, "PATCH");
              updated++;
            } catch (e) {
              errors.push(`${uname}: ${e.message}`);
            }
            continue;
          }
          const pwd = rowPass || (passMode === "same_as_username" ? uname : fixedPass);
          const profile = {
            ...defaultPlayer(uid, fullName, uname, "student"),
            status: ["approved", "pending", "rejected"].includes(row?.status) ? row.status : "approved",
            className,
            seatNo,
            passwordHash: hashPassword(pwd),
          };
          if (Number.isFinite(Number(row?.xp)) && row.xp !== "" && row.xp != null) profile.xp = Math.max(0, Math.floor(Number(row.xp)));
          if (Number.isFinite(Number(row?.coins)) && row.coins !== "" && row.coins != null) profile.coins = Math.max(0, Math.floor(Number(row.coins)));
          if (Number.isFinite(Number(row?.energy)) && row.energy !== "" && row.energy != null) profile.energy = Math.max(0, Math.min(200, Math.floor(Number(row.energy))));
          if (Number.isFinite(Number(row?.bestCpm)) && row.bestCpm !== "" && row.bestCpm != null) profile.bestCpm = Math.max(0, Math.min(300, Math.round(Number(row.bestCpm))));
          if (Number.isFinite(Number(row?.avgAccuracy)) && row.avgAccuracy !== "" && row.avgAccuracy != null) profile.avgAccuracy = Math.max(0, Math.min(100, Math.round(Number(row.avgAccuracy))));
          try {
            await rtdbSet(`players/${uid}`, profile);
            existingMap[uid] = profile;
            created++;
          } catch (e) {
            errors.push(`${uname}: ${e.message}`);
          }
        }
        return res.status(200).json({ ok: true, created, updated, skipped, errors });
      }

      if (action === "admin_restore_backup") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const data = body.data;
        if (!data || typeof data !== "object" || !data.players || typeof data.players !== "object" || Array.isArray(data.players)) {
          return res.status(400).json({ ok: false, error: "備份檔格式不正確（缺少 players 物件）" });
        }
        const entries = Object.entries(data.players).slice(0, 1000);
        let restoredPlayers = 0;
        let restoredMailBoxes = 0;
        const existingAll = (await rtdbGet("players", {})) || {};
        for (const [uid, pObj] of entries) {
          if (!isValidUid(uid) || uid.startsWith("admin_") || !pObj || typeof pObj !== "object" || pObj.role === "admin") continue;
          if (existingAll[uid]?.role === "teacher") continue;
          await rtdbSet(`players/${uid}`, { ...pObj, uid, updatedAt: Date.now() });
          restoredPlayers++;
        }
        if (data.mail && typeof data.mail === "object" && !Array.isArray(data.mail)) {
          const mailEntries = Object.entries(data.mail).slice(0, 1000);
          for (const [uid, box] of mailEntries) {
            if (!isValidUid(uid) || !box || typeof box !== "object" || Array.isArray(box)) continue;
            const cleanBox = {};
            for (const [mid, mObj] of Object.entries(box)) {
              if (/^m_\d+_[a-f0-9]{6}$/.test(mid) && mObj && typeof mObj === "object") cleanBox[mid] = mObj;
            }
            await rtdbSet(`mail/${uid}`, cleanBox);
            restoredMailBoxes++;
          }
        }
        if (data.settings && typeof data.settings === "object") {
          await saveTownSettings(sanitizeSettings(data.settings));
        }
        return res.status(200).json({ ok: true, restoredPlayers, restoredMailBoxes });
      }

      if (action === "admin_delete") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const uids = Array.isArray(body.uids)
          ? body.uids.map(String).filter(isValidUid).slice(0, 1000)
          : (body.uid && isValidUid(body.uid) ? [String(body.uid)] : []);
        if (!uids.length) return res.status(400).json({ ok: false, error: "缺少有效 uid" });
        for (const uid of uids) {
          if (uid.startsWith("admin_")) continue;
          await rtdbSet(`players/${uid}`, null, "DELETE");
        }
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_reset_password") {
        const staff = await getVerifiedStaffContext(req);
        if (!staff.ok) return res.status(staff.status || 403).json({ ok: false, error: staff.error || "權限不足" });
        const targetUid = String(body.uid || "").trim();
        const newPass = String(body.newPassword || "").trim();
        if (!targetUid || !isValidUid(targetUid) || targetUid.startsWith("admin_")) {
          return res.status(400).json({ ok: false, error: "無法重設此帳號密碼" });
        }
        if (newPass.length < 4) {
          return res.status(400).json({ ok: false, error: "新密碼至少需要 4 碼" });
        }
        const existing = await rtdbGet(`players/${targetUid}`, null);
        if (!existing || existing.role === "admin") {
          return res.status(404).json({ ok: false, error: "找不到此帳號" });
        }
        if (!canStaffManagePlayer(staff, existing)) {
          return res.status(403).json({ ok: false, error: "你只能重設所管理班級／學生的密碼！" });
        }
        await rtdbSet(`players/${targetUid}`, {
          passwordHash: hashPassword(newPass),
          sessionVer: Number(existing.sessionVer || 0) + 1,
          updatedAt: Date.now(),
        }, "PATCH");
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_set_role") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const targetUid = String(body.uid || "").trim();
        const nextRole = ["student", "teacher"].includes(body.role) ? body.role : "";
        if (!targetUid || !isValidUid(targetUid) || targetUid.startsWith("admin_") || !nextRole) {
          return res.status(400).json({ ok: false, error: "參數錯誤" });
        }
        const existing = await rtdbGet(`players/${targetUid}`, null);
        if (!existing || existing.role === "admin") {
          return res.status(404).json({ ok: false, error: "找不到此帳號" });
        }
        const patch = {
          role: nextRole,
          assignedClasses: nextRole === "teacher" ? normalizeAssignedClasses(body.assignedClasses) : [],
          assignedStudentUids: nextRole === "teacher" ? normalizeAssignedUids(body.assignedStudentUids) : [],
          updatedAt: Date.now(),
        };
        if (existing.role !== nextRole) {
          patch.sessionVer = Number(existing.sessionVer || 0) + 1;
        }
        await rtdbSet(`players/${targetUid}`, patch, "PATCH");
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_create_teacher") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const uname = String(body.username || "").trim().toLowerCase();
        const displayName = String(body.displayName || "").trim().slice(0, 20);
        const pass = String(body.password || "").trim();
        const reservedAdm = String(process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
        if (!uname || !/^[a-z0-9_.@-]{3,40}$/.test(uname) || uname === reservedAdm || uname.startsWith("admin_")) {
          return res.status(400).json({ ok: false, error: "教師帳號不可使用保留名稱，且需 3～40 碼英數" });
        }
        if (displayName && containsProfanity(displayName)) {
          return res.status(400).json({ ok: false, error: "教師名稱含有不雅字眼" });
        }
        if (pass.length < 6) return res.status(400).json({ ok: false, error: "教師密碼至少需要 6 碼" });
        const uid = usernameToUid(uname);
        const exists = await rtdbGet(`players/${uid}`, null);
        if (exists) return res.status(409).json({ ok: false, error: "此帳號已存在" });
        const teacherRec = {
          ...defaultPlayer(uid, displayName || uname, uname, "teacher"),
          status: "approved",
          passwordHash: hashPassword(pass),
          assignedClasses: normalizeAssignedClasses(body.assignedClasses),
          assignedStudentUids: normalizeAssignedUids(body.assignedStudentUids),
          hideFromPublic: true,
        };
        await rtdbSet(`players/${uid}`, teacherRec);
        return res.status(200).json({ ok: true, uid, teacher: sanitizePublicPlayer(teacherRec) });
      }

      if (action === "admin_set_student_class") {
        if (sess.role !== "admin") return res.status(403).json({ ok: false, error: "需要管理員權限" });
        const uids = Array.isArray(body.uids)
          ? body.uids.map(String).filter(isValidUid).slice(0, 500)
          : (body.uid && isValidUid(body.uid) ? [String(body.uid)] : []);
        const className = normalizeClassCode(body.className);
        if (!uids.length || !className) return res.status(400).json({ ok: false, error: "請選擇學生並輸入有效班級代碼" });
        const allMap = (await rtdbGet("players", {})) || {};
        let count = 0;
        for (const uid of uids) {
          const ex = allMap[uid];
          if (!ex || uid.startsWith("admin_") || ex.role === "admin" || ex.role === "teacher") continue;
          const patch = { className, updatedAt: Date.now() };
          if (uids.length === 1 && body.seatNo !== undefined) {
            patch.seatNo = String(body.seatNo || "").trim().slice(0, 10);
          }
          await rtdbSet(`players/${uid}`, patch, "PATCH");
          count += 1;
        }
        return res.status(200).json({ ok: true, count });
      }

      if (action === "admin_batch_reward") {
        const staff = await getVerifiedStaffContext(req);
        if (!staff.ok) return res.status(staff.status || 403).json({ ok: false, error: staff.error || "權限不足" });
        const uids = Array.isArray(body.uids) ? body.uids.map(String).filter(isValidUid).slice(0, 500) : [];
        const rawC = Number(body.coins);
        const rawE = Number(body.energy);
        const addCoins = Number.isFinite(rawC) ? Math.max(0, Math.min(2000, Math.floor(rawC))) : 0;
        const addEnergy = Number.isFinite(rawE) ? Math.max(0, Math.min(100, Math.floor(rawE))) : 0;
        if (!uids.length || (addCoins <= 0 && addEnergy <= 0)) {
          return res.status(400).json({ ok: false, error: "請選擇學生並填入有效獎勵數量" });
        }
        const allMap = (await rtdbGet("players", {})) || {};
        let updated = 0;
        const tasks = [];
        for (const uid of uids) {
          const target = allMap[uid];
          if (!target || !canStaffManagePlayer(staff, target)) continue;
          const maxE = Math.max(50, Math.min(200, Number(target.maxEnergy) || 100));
          tasks.push(() => rtdbSet(`players/${uid}`, {
            coins: Math.max(0, Math.floor(Number(target.coins || 0))) + addCoins,
            energy: Math.max(0, Math.min(maxE, Math.floor(Number(target.energy ?? 100)) + addEnergy)),
            updatedAt: Date.now(),
          }, "PATCH"));
          updated += 1;
        }
        for (let i = 0; i < tasks.length; i += 15) {
          await Promise.all(tasks.slice(i, i + 15).map((fn) => fn()));
        }
        return res.status(200).json({ ok: true, updated });
      }

      if (action === "admin_send_notice") {
        const staff = await getVerifiedStaffContext(req);
        if (!staff.ok) return res.status(staff.status || 403).json({ ok: false, error: staff.error || "權限不足" });
        const message = String(body.message || "").trim().slice(0, 200);
        if (!message) return res.status(400).json({ ok: false, error: "請輸入通知內容" });
        if (containsProfanity(message)) return res.status(400).json({ ok: false, error: "內容含有不雅字眼，請修改後再發送" });
        const hasUidFilter = Array.isArray(body.uids) && body.uids.length > 0;
        const uids = hasUidFilter ? body.uids.map(String).filter(isValidUid).slice(0, 500) : [];
        if (hasUidFilter && !uids.length) {
          return res.status(400).json({ ok: false, error: "選取的收件人無效，請重新選取" });
        }
        const targetClass = normalizeClassCode(body.className);
        if (!hasUidFilter && !targetClass) {
          return res.status(400).json({ ok: false, error: "請指定發送班級或勾選學生" });
        }
        const allMap = (await rtdbGet("players", {})) || {};
        const targets = Object.values(allMap).filter((p) => {
          if (!p || p.role !== "student" || p.status !== "approved") return false;
          if (!canStaffManagePlayer(staff, p)) return false;
          if (hasUidFilter) return uids.includes(p.uid);
          if (targetClass !== "ALL") return normalizeClassCode(p.className) === targetClass;
          return true;
        });
        if (!targets.length) return res.status(400).json({ ok: false, error: "找不到符合條件的收件學生" });
        const fromLabel = staff.role === "admin" ? "📢 管理員公告" : `👩‍🏫 ${staff.displayName}`;
        const fromCls = staff.role === "admin" ? "全校" : (targetClass && targetClass !== "ALL" ? targetClass : (staff.assignedClasses[0] || "教師"));
        let sent = 0;
        const tasks = targets.map((rec) => async () => {
          const mailId = `m_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
          await rtdbSet(`mail/${rec.uid}/${mailId}`, {
            id: mailId,
            fromUid: staff.uid,
            fromName: fromLabel.slice(0, 40),
            fromClass: fromCls,
            toUid: rec.uid,
            toName: formatPublicLabel(rec).slice(0, 40),
            toClass: String(rec.className || "").trim(),
            message,
            isNotice: true,
            flagged: false,
            createdAt: Date.now(),
            read: false,
          });
          sent += 1;
        });
        for (let i = 0; i < tasks.length; i += 15) {
          await Promise.all(tasks.slice(i, i + 15).map((fn) => fn()));
        }
        return res.status(200).json({ ok: true, sent });
      }

      if (action === "admin_delete_mail") {
        const staff = await getVerifiedStaffContext(req);
        if (!staff.ok) return res.status(staff.status || 403).json({ ok: false, error: staff.error || "權限不足" });
        const boxUid = String(body.boxUid || "").trim();
        const mailId = String(body.mailId || "").trim();
        if (!isValidUid(boxUid) || !/^m_\d+_[a-f0-9]{6}$/.test(mailId)) {
          return res.status(400).json({ ok: false, error: "無效的信件參數" });
        }
        if (staff.role !== "admin") {
          const mailRec = await rtdbGet(`mail/${boxUid}/${mailId}`, null);
          if (!mailRec) return res.status(404).json({ ok: false, error: "找不到該信件" });
          const targetRec = await rtdbGet(`players/${boxUid}`, null);
          const isFlagged = Boolean(mailRec.flagged || containsProfanity(String(mailRec.message || "")));
          if (!isFlagged || !targetRec || !canStaffManagePlayer(staff, targetRec)) {
            return res.status(403).json({ ok: false, error: "教師僅可刪除所管理學生的疑似不雅警示信件" });
          }
        }
        await rtdbSet(`mail/${boxUid}/${mailId}`, null, "DELETE");
        return res.status(200).json({ ok: true });
      }

      if (action === "change_self_password") {
        const oldPass = String(body.oldPassword || "").trim();
        const newPass = String(body.newPassword || "").trim();
        if (!oldPass || !newPass) {
          return res.status(400).json({ ok: false, error: "請輸入原本的密碼和新密碼" });
        }
        if (newPass.length < 4) {
          return res.status(400).json({ ok: false, error: "新密碼至少需要 4 個字或數字" });
        }
        const stored = await rtdbGet(`players/${sess.uid}`, null);
        if (!stored || stored.role === "admin" || stored.status !== "approved" || Number(stored.sessionVer || 0) !== Number(sess.ver || 0)) {
          return res.status(401).json({ ok: false, error: "登入狀態已失效或無法修改此帳號" });
        }
        if (!verifyPassword(oldPass, stored.passwordHash)) {
          return res.status(403).json({ ok: false, error: "原本的密碼不正確喔" });
        }
        const nextVer = Number(stored.sessionVer || 0) + 1;
        await rtdbSet(`players/${sess.uid}`, {
          passwordHash: hashPassword(newPass),
          sessionVer: nextVer,
          updatedAt: Date.now(),
        }, "PATCH");
        setSessionCookie(res, signSession({
          uid: sess.uid,
          role: stored.role || "student",
          displayName: stored.displayName,
          ver: nextVer,
        }));
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_update") {
        const staff = await getVerifiedStaffContext(req);
        if (!staff.ok) return res.status(staff.status || 403).json({ ok: false, error: staff.error || "權限不足" });
        const targetUid = String(body.uid || "").trim();
        if (!targetUid || !isValidUid(targetUid)) return res.status(400).json({ ok: false, error: "缺少有效 uid" });
        const existing = await rtdbGet(`players/${targetUid}`, null);
        if (!existing) return res.status(404).json({ ok: false, error: "找不到此帳號" });
        if (!canStaffManagePlayer(staff, existing)) {
          return res.status(403).json({ ok: false, error: "無權修改其他班級的學生資料" });
        }
        const maxE = Math.max(50, Math.min(200, Number(existing.maxEnergy) || 100));
        const patch = {
          xp: Math.max(0, Math.floor(Number(body.xp) || 0)),
          coins: Math.max(0, Math.floor(Number(body.coins) || 0)),
          energy: Math.max(0, Math.min(maxE, Math.floor(Number(body.energy) || 0))),
          updatedAt: Date.now(),
        };
        await rtdbSet(`players/${targetUid}`, patch, "PATCH");
        return res.status(200).json({ ok: true });
      }

      if (action === "admin_refill_all") {
        const staff = await getVerifiedStaffContext(req);
        if (!staff.ok) return res.status(staff.status || 403).json({ ok: false, error: staff.error || "權限不足" });
        const allMap = (await rtdbGet("players", {})) || {};
        for (const [uid, p] of Object.entries(allMap)) {
          if (!p || !canStaffManagePlayer(staff, p)) continue;
          await rtdbSet(`players/${uid}`, { energy: 100, updatedAt: Date.now() }, "PATCH");
        }
        return res.status(200).json({ ok: true });
      }

      if (action === "visit_farm_plant" || action === "visit_farm_care") {
        if (sess.role === "guest") {
          return res.status(403).json({ ok: false, error: "訪客模式無法幫同學種田喔，請先登入帳號！" });
        }
        const targetUid = String(body.targetUid || "").trim();
        const plotIdx = Math.floor(Number(body.plotIdx));
        if (!targetUid || !isValidUid(targetUid) || targetUid === sess.uid) {
          return res.status(400).json({ ok: false, error: "無效的參訪目標" });
        }
        if (!Number.isInteger(plotIdx) || plotIdx < 0 || plotIdx >= 5) {
          return res.status(400).json({ ok: false, error: "無效的農地編號" });
        }
        const [viewer, target, settings] = await Promise.all([
          rtdbGet(`players/${sess.uid}`, null),
          rtdbGet(`players/${targetUid}`, null),
          getTownSettings(),
        ]);
        if (sess.role !== "admin") {
          if (!viewer || viewer.status !== "approved" || Number(viewer.sessionVer || 0) !== Number(sess.ver || 0)) {
            return res.status(401).json({ ok: false, error: "登入狀態已失效，請重新登入" });
          }
        }
        if (!target || ((target.status === "pending" || target.status === "rejected" || target.hideFromPublic === true) && sess.role !== "admin")) {
          return res.status(404).json({ ok: false, error: "找不到這位同學的小鎮" });
        }
        if (sess.role !== "admin" && !canViewerSeePlayer(viewer, target, settings)) {
          return res.status(403).json({ ok: false, error: "你們不在同一個沙盒班級群組喔！" });
        }
        const unlocked = normalizeUnlockedPlots(target.unlockedPlots, target.unlockedFarmPlots);
        if (!unlocked[plotIdx]) {
          return res.status(400).json({ ok: false, error: "這位同學還沒開墾這塊農地喔！" });
        }
        const targetPlots = normalizeFarmPlots(target.farmPlots);
        const helperName = viewer ? formatPublicLabel(viewer) : "小鎮管理員";
        const now = Date.now();

        if (action === "visit_farm_plant") {
          const seedId = String(body.seedId || "").trim();
          const seedMeta = VISIT_SEED_META[seedId];
          if (!seedMeta) return res.status(400).json({ ok: false, error: "無效的種子種類" });
          if (targetPlots[plotIdx]) {
            return res.status(409).json({ ok: false, error: "這塊農地已經種有作物囉！", farmPlots: targetPlots });
          }
          const viewerInv = viewer?.inventory && typeof viewer.inventory === "object" ? { ...viewer.inventory } : {};
          const ownedQty = Math.max(0, Math.floor(Number(viewerInv[seedId] || 0)));
          if (ownedQty < 1 && sess.role !== "admin") {
            return res.status(400).json({ ok: false, error: "你背包裡沒有這種種子喔！" });
          }
          if (ownedQty >= 1) viewerInv[seedId] = ownedQty - 1;
          targetPlots[plotIdx] = {
            seedId,
            cropId: seedMeta.cropId,
            plantedAt: now,
            bonusPct: 0,
            plantedBy: helperName,
          };
          const writes = [rtdbSet(`players/${targetUid}`, { farmPlots: targetPlots, updatedAt: now }, "PATCH")];
          if (viewer) writes.push(rtdbSet(`players/${sess.uid}`, { inventory: viewerInv, updatedAt: now }, "PATCH"));
          await Promise.all(writes);
          return res.status(200).json({ ok: true, farmPlots: targetPlots, inventory: viewerInv });
        }

        // action === "visit_farm_care"（只能幫忙成長，絕不可收成！）
        const slot = targetPlots[plotIdx];
        if (!slot) {
          return res.status(409).json({ ok: false, error: "這塊農地目前是空的喔！", farmPlots: targetPlots });
        }
        const seedMeta = VISIT_SEED_META[slot.seedId] || { boostPct: 25 };
        const curPct = Math.min(100, Math.max(0, Math.floor(Number(slot.bonusPct || 0))));
        if (curPct >= 100) {
          return res.status(409).json({ ok: false, error: "作物已經成熟囉，留給原主人收成吧！", farmPlots: targetPlots });
        }
        const nextPct = Math.min(100, curPct + seedMeta.boostPct);
        targetPlots[plotIdx] = {
          ...slot,
          bonusPct: nextPct,
          caredBy: helperName,
        };
        const nextCoins = Math.max(0, Math.floor(Number(viewer?.coins || 0))) + 6;
        const nextXp = Math.max(0, Math.floor(Number(viewer?.xp || 0))) + 6;
        const writes = [rtdbSet(`players/${targetUid}`, { farmPlots: targetPlots, updatedAt: now }, "PATCH")];
        if (viewer) writes.push(rtdbSet(`players/${sess.uid}`, { coins: nextCoins, xp: nextXp, updatedAt: now }, "PATCH"));
        await Promise.all(writes);
        return res.status(200).json({
          ok: true,
          farmPlots: targetPlots,
          coins: nextCoins,
          xp: nextXp,
          boostPct: seedMeta.boostPct,
        });
      }

      // save_self — verify account is still active and sanitize numeric/text fields
      if (sess.role !== "admin") {
        const stored = await rtdbGet(`players/${sess.uid}`, null);
        if (!stored || stored.status !== "approved" || Number(stored.sessionVer || 0) !== Number(sess.ver || 0)) {
          return res.status(401).json({ ok: false, error: "登入狀態已失效，請重新登入" });
        }
      }
      const src = body.profile || {};
      const patch = { updatedAt: Date.now() };
      for (const k of ALLOWED_SELF_FIELDS) {
        if (src[k] !== undefined) patch[k] = src[k];
      }
      if (patch.displayName !== undefined) {
        const nm = String(patch.displayName || "").trim().slice(0, 20);
        if (!nm || containsProfanity(nm)) delete patch.displayName;
        else patch.displayName = nm;
      }
      if (patch.nickname !== undefined) {
        const nk = String(patch.nickname || "").trim().slice(0, 12);
        if (nk && containsProfanity(nk)) {
          return res.status(400).json({ ok: false, error: "暱稱含有不雅字眼，請換一個可愛的暱稱喔！" });
        }
        patch.nickname = nk;
      }
      if (patch.maxEnergy !== undefined) patch.maxEnergy = Math.max(50, Math.min(200, Number(patch.maxEnergy) || 100));
      if (patch.energy !== undefined) {
        const maxE = patch.maxEnergy || 100;
        patch.energy = Math.max(0, Math.min(maxE, Number(patch.energy) || 0));
      }
      if (patch.xp !== undefined) patch.xp = Math.max(0, Math.floor(Number(patch.xp) || 0));
      if (patch.coins !== undefined) patch.coins = Math.max(0, Math.floor(Number(patch.coins) || 0));
      if (patch.townEngine !== undefined) {
        if (!patch.townEngine || typeof patch.townEngine !== "object" || Array.isArray(patch.townEngine)) {
          delete patch.townEngine;
        } else if (patch.townEngine.districts && typeof patch.townEngine.districts === "object") {
          for (const ds of Object.values(patch.townEngine.districts)) {
            if (!ds || typeof ds !== "object" || !Array.isArray(ds.personalScenery)) continue;
            ds.personalScenery = ds.personalScenery
              .slice(0, 60)
              .filter((it) => it && typeof it === "object" && typeof it.type === "string")
              .map((it) => ({
                id: String(it.id || "").slice(0, 60),
                kind: it.kind === "tree" ? "tree" : "prop",
                type: String(it.type).slice(0, 32),
                x: Math.max(-145, Math.min(145, Number(it.x) || 0)),
                z: Math.max(-110, Math.min(110, Number(it.z) || 0)),
                yaw: Math.max(-Math.PI, Math.min(Math.PI, Number(it.yaw) || 0)),
                sc: Math.max(0.4, Math.min(2.0, Number(it.sc) || 1)),
                cost: Math.max(0, Math.min(500, Math.floor(Number(it.cost) || 0))),
              }));
          }
        }
      }
      if (patch.bestCpm !== undefined) patch.bestCpm = Math.max(0, Math.min(300, Math.round(Number(patch.bestCpm) || 0)));
      if (patch.bestWpm !== undefined) patch.bestWpm = Math.max(0, Math.min(250, Math.round(Number(patch.bestWpm) || 0)));
      if (patch.avgAccuracy !== undefined) patch.avgAccuracy = Math.max(0, Math.min(100, Math.round(Number(patch.avgAccuracy) || 0)));
      if (patch.weakChars !== undefined) {
        const clean = {};
        if (patch.weakChars && typeof patch.weakChars === "object" && !Array.isArray(patch.weakChars)) {
          Object.entries(patch.weakChars).slice(0, 30).forEach(([k, v]) => {
            const key = String(k || "").slice(0, 2);
            const val = Math.max(0, Math.min(999, Math.floor(Number(v) || 0)));
            if (key && val > 0) clean[key] = val;
          });
        }
        patch.weakChars = clean;
      }
      if (patch.answerLog !== undefined) {
        const cleanLog = [];
        if (Array.isArray(patch.answerLog)) {
          for (const item of patch.answerLog.slice(-60)) {
            if (!item || typeof item !== "object") continue;
            cleanLog.push({
              lm: String(item.lm || "townhall").slice(0, 24).replace(/[^a-z0-9_-]/gi, ""),
              dom: String(item.dom || "life").slice(0, 16).replace(/[^a-z0-9_-]/gi, ""),
              k: ["cloze", "scenario", "arena", "principal", "exam", "ai"].includes(item.k) ? item.k : "ai",
              l: item.l === "en" ? "en" : "zh",
              q: String(item.q || "").slice(0, 120),
              a: String(item.a || "").slice(0, 120),
              r: String(item.r || "").slice(0, 80),
              tp: String(item.tp || "").slice(0, 80),
              ok: item.ok ? 1 : 0,
              h: Math.max(0, Math.min(2, Math.floor(Number(item.h) || 0))),
              fb: String(item.fb || "").slice(0, 90),
              ts: Math.max(0, Math.floor(Number(item.ts) || Date.now())),
            });
          }
        }
        patch.answerLog = cleanLog;
      }
      const sanitizeStatsMap = (raw, maxKeys) => {
        const out = {};
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
        for (const [k, v] of Object.entries(raw).slice(0, maxKeys)) {
          const cleanKey = String(k || "").slice(0, 24).replace(/[^a-z0-9_-]/gi, "");
          if (!cleanKey || !v || typeof v !== "object") continue;
          out[cleanKey] = {
            tries: Math.max(0, Math.min(100000, Math.floor(Number(v.tries) || 0))),
            ok: Math.max(0, Math.min(100000, Math.floor(Number(v.ok) || 0))),
            ind: Math.max(0, Math.min(100000, Math.floor(Number(v.ind) || 0))),
            hint: Math.max(0, Math.min(100000, Math.floor(Number(v.hint) || 0))),
            fail: Math.max(0, Math.min(100000, Math.floor(Number(v.fail) || 0))),
            en: Math.max(0, Math.min(100000, Math.floor(Number(v.en) || 0))),
          };
        }
        return out;
      };
      if (patch.topicStats !== undefined) patch.topicStats = sanitizeStatsMap(patch.topicStats, 20);
      if (patch.domainStats !== undefined) patch.domainStats = sanitizeStatsMap(patch.domainStats, 10);
      if (patch.visitTickets !== undefined) patch.visitTickets = Math.max(0, Math.floor(Number(patch.visitTickets) || 0));
      if (patch.farmPlots !== undefined) patch.farmPlots = normalizeFarmPlots(patch.farmPlots);
      if (patch.unlockedFarmPlots !== undefined) patch.unlockedFarmPlots = Math.max(0, Math.min(5, Math.floor(Number(patch.unlockedFarmPlots) || 0)));
      if (patch.unlockedPlots !== undefined) {
        patch.unlockedPlots = normalizeUnlockedPlots(patch.unlockedPlots, patch.unlockedFarmPlots);
        patch.unlockedFarmPlots = patch.unlockedPlots.filter(Boolean).length;
      }
      if (patch.sceneEdits !== undefined && patch.sceneEdits && typeof patch.sceneEdits === "object") {
        const capRes = enforceSingleBusinessBuildingServer({ sceneEdits: patch.sceneEdits, coins: patch.coins });
        if (capRes) {
          patch.sceneEdits = capRes.sceneEdits;
        }
      }
      if (patch.dailyFirstWin !== undefined) {
        const dfw = patch.dailyFirstWin && typeof patch.dailyFirstWin === "object" ? patch.dailyFirstWin : {};
        patch.dailyFirstWin = {
          zh: /^\d{4}-\d{2}-\d{2}$/.test(String(dfw.zh || "")) ? String(dfw.zh) : "",
          en: /^\d{4}-\d{2}-\d{2}$/.test(String(dfw.en || "")) ? String(dfw.en) : "",
        };
      }
      if (patch.ufoTubePremium !== undefined) {
        patch.ufoTubePremium = Boolean(patch.ufoTubePremium);
      }
      await rtdbSet(`players/${sess.uid}`, patch, "PATCH");
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("[api/players]", err);
    return res.status(500).json({ ok: false, fallback: true, error: "資料庫暫時忙碌中，請稍後再試" });
  }
}
