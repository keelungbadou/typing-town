// /api/auth — Firebase RTDB + Admin Account Authentication
import crypto from "node:crypto";
import {
  clearSessionCookie,
  clearAdminSessionCookie,
  defaultPlayer,
  getAdminCredentials,
  getSession,
  getStaffCookieSession,
  hashPassword,
  isRtdbConfigured,
  rtdbGet,
  rtdbSet,
  safeEqualStr,
  sanitizePublicPlayer,
  setSessionCookie,
  setAdminSessionCookie,
  signSession,
  verifyPassword,
} from "./_firebase.js";
import { containsProfanity } from "../js/profanity_filter.js";

function emailToUid(email) {
  return "u_" + crypto.createHash("sha256").update(String(email).toLowerCase().trim()).digest("hex").slice(0, 16);
}

export default async function handler(req, res) {
  const configured = isRtdbConfigured();

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "private, no-store");
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const wantAdminScope = url.searchParams.get("scope") === "admin";
    const sess = wantAdminScope ? getStaffCookieSession(req) : getSession(req);
    if (!sess) {
      return res.status(200).json({ ok: true, configured, user: null });
    }
    if (sess.role === "admin") {
      if (configured) {
        const stored = await rtdbGet(`players/${sess.uid}`, null).catch(() => null);
        const profile = stored ? sanitizePublicPlayer(stored) : defaultPlayer(sess.uid, "管理員", "", "admin");
        return res.status(200).json({ ok: true, configured, user: profile });
      }
      return res.status(200).json({ ok: true, configured, user: defaultPlayer(sess.uid, "管理員", "", "admin") });
    }
    if (!configured) {
      return res.status(200).json({ ok: true, configured, user: null });
    }
    const stored = await rtdbGet(`players/${sess.uid}`, null).catch(() => null);
    if (!stored || stored.status !== "approved" || Number(stored.sessionVer || 0) !== Number(sess.ver || 0)) {
      if (wantAdminScope) clearAdminSessionCookie(res);
      else {
        clearSessionCookie(res);
        if (sess.role === "teacher") clearAdminSessionCookie(res);
      }
      return res.status(200).json({ ok: true, configured, user: null });
    }
    return res.status(200).json({ ok: true, configured, user: sanitizePublicPlayer(stored) });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = {};
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  } catch {
    return res.status(400).json({ ok: false, error: "請求格式錯誤" });
  }
  const action = String(body.action || "");

  if (action === "logout") {
    const scope = String(body.scope || "");
    if (scope === "admin") {
      clearAdminSessionCookie(res);
      const stu = getSession(req);
      if (stu?.role === "admin" || stu?.role === "teacher") clearSessionCookie(res);
    } else if (scope === "all") {
      clearSessionCookie(res);
      clearAdminSessionCookie(res);
    } else {
      const cur = getSession(req);
      clearSessionCookie(res);
      if (cur?.role === "admin" || cur?.role === "teacher" || !cur) clearAdminSessionCookie(res);
    }
    return res.status(200).json({ ok: true });
  }

  if (action === "admin_login") {
    const inputUser = String(body.username || "admin").trim().toLowerCase();
    const inputPass = String(body.password || "").trim();
    const { username: adminUser, password: adminPass } = getAdminCredentials(req);
    if (adminPass && safeEqualStr(inputUser, adminUser) && safeEqualStr(inputPass, adminPass)) {
      const uid = `admin_${adminUser}`;
      let profile = defaultPlayer(uid, "小鎮管理員", "", "admin");
      if (configured) {
        const existing = await rtdbGet(`players/${uid}`, null).catch(() => null);
        if (existing) profile = { ...profile, ...existing, role: "admin" };
        else await rtdbSet(`players/${uid}`, profile).catch(() => {});
      }
      setAdminSessionCookie(res, signSession({ uid, role: "admin", displayName: profile.displayName }));
      return res.status(200).json({ ok: true, configured, user: sanitizePublicPlayer(profile) });
    }
    // 支援已核准之「教師」帳號登入管理後台（僅能操作指派的班級／學生）
    if (configured && inputUser && inputPass) {
      const tUid = emailToUid(inputUser);
      const tStored = await rtdbGet(`players/${tUid}`, null).catch(() => null);
      if (tStored && tStored.role === "teacher" && tStored.status === "approved" && verifyPassword(inputPass, tStored.passwordHash)) {
        setAdminSessionCookie(res, signSession({
          uid: tStored.uid,
          role: "teacher",
          displayName: tStored.displayName,
          ver: Number(tStored.sessionVer || 0),
        }));
        return res.status(200).json({ ok: true, configured, user: sanitizePublicPlayer(tStored) });
      }
    }
    return res.status(401).json({ ok: false, error: !adminPass ? "後端尚未設定 ADMIN_PASSWORD 或查無此教師帳號" : "帳號或密碼錯誤" });
  }

  if (!configured) {
    return res.status(200).json({ ok: false, fallback: true, error: "FIREBASE_NOT_CONFIGURED" });
  }

  try {
    if (action === "guest") {
      return res.status(403).json({ ok: false, error: "已關閉訪客試玩，請先註冊帳號並等待管理員核准。" });
    }

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "").trim();
    if (!email || !password) {
      return res.status(400).json({ ok: false, error: "請輸入帳號與密碼" });
    }

    // 支援學生直接用管理員帳號從前台登入
    const { username: adminUser, password: adminPass } = getAdminCredentials(req);
    if (action === "login" && safeEqualStr(email, adminUser) && adminPass && safeEqualStr(password, adminPass)) {
      const uid = `admin_${adminUser}`;
      let profile = defaultPlayer(uid, "小鎮管理員", "", "admin");
      const existing = await rtdbGet(`players/${uid}`, null).catch(() => null);
      if (existing) profile = { ...profile, ...existing, role: "admin" };
      else await rtdbSet(`players/${uid}`, profile);
      // 前台直接以管理員登入時，清掉可能殘留的學生 Cookie，並寫入獨立管理員 Cookie
      clearSessionCookie(res);
      setAdminSessionCookie(res, signSession({ uid, role: "admin", displayName: profile.displayName }));
      return res.status(200).json({ ok: true, configured, user: sanitizePublicPlayer(profile) });
    }

    const uid = emailToUid(email);

    if (action === "register") {
      if (email === adminUser) {
        return res.status(400).json({ ok: false, error: "此帳號為系統保留名稱" });
      }
      if (password.length < 6) {
        return res.status(400).json({ ok: false, error: "密碼至少需要 6 碼" });
      }
      const existing = await rtdbGet(`players/${uid}`, null);
      if (existing) {
        return res.status(409).json({ ok: false, error: "此帳號已經註冊囉" });
      }
      const displayName = String(body.displayName || email.split("@")[0] || "小鎮旅人").trim().slice(0, 20);
      if (containsProfanity(displayName) || containsProfanity(email)) {
        return res.status(400).json({ ok: false, error: "帳號或姓名含有不雅字眼，請重新輸入！" });
      }
      const profile = {
        ...defaultPlayer(uid, displayName, email, "student"),
        status: "pending",
        passwordHash: hashPassword(password),
      };
      await rtdbSet(`players/${uid}`, profile);
      return res.status(200).json({
        ok: true,
        pending: true,
        configured,
        message: "註冊申請已送出！請等待管理員手動核准後再登入。",
      });
    }

    if (action === "login") {
      const existing = await rtdbGet(`players/${uid}`, null);
      if (!existing || !verifyPassword(password, existing.passwordHash)) {
        return res.status(401).json({ ok: false, error: "帳號或密碼錯誤" });
      }
      if (existing.status === "pending") {
        return res.status(403).json({ ok: false, error: "此帳號正在等待管理員審核核准，請稍後再試。" });
      }
      if (existing.status === "rejected") {
        return res.status(403).json({ ok: false, error: "此帳號尚未開放或已被停用，請洽管理員。" });
      }
      setSessionCookie(res, signSession({ uid, role: existing.role || "student", displayName: existing.displayName, ver: Number(existing.sessionVer || 0) }));
      return res.status(200).json({ ok: true, configured, user: sanitizePublicPlayer(existing) });
    }

    return res.status(400).json({ ok: false, error: "Unknown action" });
  } catch (err) {
    console.error("[api/auth]", err);
    return res.status(500).json({ ok: false, fallback: true, error: "伺服器暫時忙碌中，請稍後再試" });
  }
}
