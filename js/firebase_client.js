// 紙雕小鎮後端 Firebase RTDB 連線層（透過 /api/auth 與 /api/players，與會考網相同架構）
// 若後端尚未設定 Firebase 環境變數，自動無縫降級為 LocalStorage 本機模式

const LOCAL_PROFILE_KEY = "typing_town_profile_v1";
const SESSION_ALIVE_KEY = "tt_tab_session_alive_v1";
const LOCAL_USERS_KEY = "typing_town_local_users_v1";
const LOCAL_BOARD_KEY = "typing_town_local_board_v1";
const LOCAL_GUEST_SAVES_KEY = "typing_town_guest_saves_v1";

function guestSaveKey(nickname) {
  return String(nickname || "小鎮旅人").trim().toLowerCase().slice(0, 16) || "小鎮旅人";
}

function makeGuestUid(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return "guest_" + (h >>> 0).toString(36);
}

export function listGuestSaves() {
  const saves = readLocal(LOCAL_GUEST_SAVES_KEY, {});
  return Object.entries(saves || {})
    .map(([key, prof]) => ({
      key,
      displayName: prof?.displayName || key,
      xp: Number(prof?.xp || 0),
      coins: Number(prof?.coins || 0),
      updatedAt: Number(prof?.updatedAt || 0),
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function clearGuestSaves() {
  try {
    localStorage.removeItem(LOCAL_GUEST_SAVES_KEY);
    const cur = readLocal(LOCAL_PROFILE_KEY, null);
    if (cur && (cur.role === "guest" || cur.isGuest)) {
      localStorage.removeItem(LOCAL_PROFILE_KEY);
  markTabSessionAlive(false);
    }
  } catch {}
}

let _backendConfigured = false;

export function defaultProfile(uid, displayName, email = "", role = "student") {
  return {
    uid,
    displayName: displayName || "小鎮旅人",
    email,
    role,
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
    totalTypedChars: 0,
    totalRounds: 0,
    bestCpm: 0,
    bestWpm: 0,
    avgAccuracy: 100,
    combo: 0,
    maxCombo: 0,
    weakChars: {},
    affinity: {},
    lang: "zh",
    zhuyin: role !== "guest",
    paperDoll: null,
    ownedWardrobe: [],
    inventory: {},
    farmPlots: [null, null, null, null, null],
    unlockedFarmPlots: 0,
    visitTickets: 0,
    sceneEdits: null,
    updatedAt: Date.now(),
  };
}

export function getAuthMode() {
  return _backendConfigured ? "firebase" : "local";
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

function markTabSessionAlive(alive) {
  try {
    if (alive) sessionStorage.setItem(SESSION_ALIVE_KEY, "1");
    else sessionStorage.removeItem(SESSION_ALIVE_KEY);
  } catch {}
}

function isTabSessionAlive() {
  try { return sessionStorage.getItem(SESSION_ALIVE_KEY) === "1"; } catch { return false; }
}

export async function getCurrentSessionProfile() {
  // 關閉瀏覽器／PWA 重開後 sessionStorage 會自動清空 → 強制登出避免下一節誤用前一位學生帳號！
  // 按「更新遊戲」或 F5 重整時 sessionStorage 會保留，因此仍維持登入狀態。
  if (!isTabSessionAlive()) {
    try { localStorage.removeItem(LOCAL_PROFILE_KEY); } catch {}
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {}
    return null;
  }
  try {
    const resp = await fetch("/api/auth", { credentials: "same-origin" });
    if (resp.ok) {
      const json = await resp.json();
      _backendConfigured = Boolean(json.configured);
      if (json.user) {
        writeLocal(LOCAL_PROFILE_KEY, json.user);
        return json.user;
      }
      if (_backendConfigured) {
        const localSaved = readLocal(LOCAL_PROFILE_KEY, null);
        if (localSaved && (localSaved.role === "guest" || localSaved.isGuest)) {
          return localSaved;
        }
        return null;
      }
    }
  } catch {}
  return readLocal(LOCAL_PROFILE_KEY, null);
}

export async function loginWithEmail(email, password) {
  let backendMissingConfig = false;
  try {
    const resp = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "login", email, password }),
    });
    const ct = String(resp.headers.get("content-type") || "");
    if (!ct.includes("application/json")) {
      if (resp.status === 404) {
        throw new Error("登入服務無回應（404）：請確認網址與 Vercel 部署狀態是否正確。");
      }
      if (resp.status === 401 || resp.status === 403 || resp.redirected) {
        throw new Error("預覽網址受 Vercel 驗證保護，請先重新整理頁面完成 Vercel 驗證後再登入。");
      }
      throw new Error(`登入伺服器回應異常（HTTP ${resp.status}），請稍後再試。`);
    }
    const json = await resp.json();
    if (json.ok && json.user) {
      _backendConfigured = Boolean(json.configured);
      markTabSessionAlive(true);
      writeLocal(LOCAL_PROFILE_KEY, json.user);
      return json.user;
    }
    if (json.error === "FIREBASE_NOT_CONFIGURED") {
      backendMissingConfig = true;
    } else if (!json.fallback) {
      throw new Error(json.error || "帳號或密碼錯誤");
    }
  } catch (err) {
    if (err && !/Failed to fetch|NetworkError/i.test(String(err.message))) throw err;
  }

  // LocalStorage fallback
  const users = readLocal(LOCAL_USERS_KEY, {});
  const rec = users[String(email).toLowerCase()];
  if (!rec || rec.password !== password) {
    if (backendMissingConfig && !/^(localhost|127\.0\.0\.1)$/i.test(location.hostname)) {
      throw new Error("此預覽環境尚未套用 Firebase 環境變數（請到 Vercel Settings → Environment Variables 勾選 Preview 範圍後重新部署）。");
    }
    throw new Error("帳號或密碼錯誤");
  }
  if (rec.profile?.status === "pending") throw new Error("此帳號正在等待管理員核准，請稍後再試。");
  if (rec.profile?.status === "rejected") throw new Error("此帳號已被停用，請洽管理員。");
  markTabSessionAlive(true);
  writeLocal(LOCAL_PROFILE_KEY, rec.profile);
  return rec.profile;
}

export async function registerWithEmail(email, password, displayName) {
  try {
    const resp = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "register", email, password, displayName }),
    });
    const ct = String(resp.headers.get("content-type") || "");
    if (!ct.includes("application/json")) {
      throw new Error(`註冊服務回應異常（HTTP ${resp.status}），請重新整理頁面後再試。`);
    }
    const json = await resp.json();
    if (json.ok && json.pending) {
      return { pending: true, message: json.message || "註冊成功，請等待管理員核准！" };
    }
    if (json.ok && json.user) {
      _backendConfigured = Boolean(json.configured);
      markTabSessionAlive(true);
      writeLocal(LOCAL_PROFILE_KEY, json.user);
      return json.user;
    }
    if (!json.fallback) throw new Error(json.error || "註冊失敗");
  } catch (err) {
    if (err && !/Failed to fetch|NetworkError/i.test(String(err.message))) throw err;
  }

  const users = readLocal(LOCAL_USERS_KEY, {});
  const k = String(email).toLowerCase();
  if (users[k]) throw new Error("此帳號已註冊");
  const p = { ...defaultProfile("local_" + Date.now(), displayName || k.split("@")[0], k), status: "pending" };
  users[k] = { password, profile: p };
  writeLocal(LOCAL_USERS_KEY, users);
  return { pending: true, message: "註冊申請已送出！請等待管理員核准後再登入。" };
}

export async function loginAsGuest(nickname) {
  const cleanName = String(nickname || "小鎮旅人").trim().slice(0, 16) || "小鎮旅人";
  const key = guestSaveKey(cleanName);
  const saves = readLocal(LOCAL_GUEST_SAVES_KEY, {});
  if (saves && saves[key]) {
    const existing = { ...saves[key], role: "guest", isGuest: true, updatedAt: Date.now() };
    saves[key] = existing;
    writeLocal(LOCAL_GUEST_SAVES_KEY, saves);
    markTabSessionAlive(true);
    writeLocal(LOCAL_PROFILE_KEY, existing);
    return existing;
  }
  const p = {
    ...defaultProfile(makeGuestUid(key), cleanName, "", "guest"),
    isGuest: true,
    zhuyin: false,
  };
  saves[key] = p;
  writeLocal(LOCAL_GUEST_SAVES_KEY, saves);
  markTabSessionAlive(true);
  writeLocal(LOCAL_PROFILE_KEY, p);
  return p;
}

export async function saveProfile(profile) {
  if (!profile || !profile.uid) return;
  profile.updatedAt = Date.now();
  writeLocal(LOCAL_PROFILE_KEY, profile);

  // Guest trial saves stay 100% in localStorage per nickname (never uploaded to Firebase!)
  if (profile.role === "guest" || profile.isGuest) {
    const key = guestSaveKey(profile.displayName);
    const saves = readLocal(LOCAL_GUEST_SAVES_KEY, {});
    saves[key] = profile;
    writeLocal(LOCAL_GUEST_SAVES_KEY, saves);
    return;
  }

  const board = readLocal(LOCAL_BOARD_KEY, []);
  const idx = board.findIndex((b) => b.uid === profile.uid);
  const row = {
    uid: profile.uid,
    displayName: profile.displayName,
    xp: profile.xp || 0,
    coins: profile.coins || 0,
    bestCpm: profile.bestCpm || 0,
    bestWpm: profile.bestWpm || 0,
    avgAccuracy: profile.avgAccuracy || 100,
    paperDoll: profile.paperDoll || null,
    updatedAt: profile.updatedAt,
  };
  if (idx >= 0) board[idx] = row;
  else board.push(row);
  writeLocal(LOCAL_BOARD_KEY, board);

  try {
    await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "save_self", profile }),
    });
  } catch {}
}

const LOCAL_SETTINGS_KEY = "tt_town_settings_v1";
const BOARD_CACHE_TTL_MS = 20_000;
let _boardCache = null;
let _boardCacheAt = 0;
let _boardCacheUid = "";
let _boardInflight = null;
let _settingsCache = null;

export function getCachedTownSettings() {
  if (_settingsCache) return _settingsCache;
  return readLocal(LOCAL_SETTINGS_KEY, {
    classLangMode: "free",
    sandboxes: { enabled: false, unassignedMode: "own_class", groups: [] },
  });
}

export async function fetchTownSettings() {
  if (_settingsCache && (Date.now() - _boardCacheAt) < BOARD_CACHE_TTL_MS) return _settingsCache;
  try {
    const resp = await fetch("/api/players?settings=1", { credentials: "same-origin" });
    if (resp.ok) {
      const json = await resp.json();
      if (json.ok && json.settings) {
        _settingsCache = json.settings;
        writeLocal(LOCAL_SETTINGS_KEY, json.settings);
        return json.settings;
      }
    }
  } catch {}
  return getCachedTownSettings();
}

export async function savePerfProfilePreset(tier, profileCfg) {
  const resp = await fetch("/api/players", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "admin_save_perf_profile", tier, profile: profileCfg }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || !json.ok) {
    throw new Error(json.error || "儲存預設檔失敗");
  }
  if (json.settings) {
    _settingsCache = json.settings;
    writeLocal(LOCAL_SETTINGS_KEY, json.settings);
  }
  return json.settings;
}

export async function saveDistrictSceneryDefault(districtId, edits) {
  const cur = getCachedTownSettings();
  const nextLocal = {
    ...cur,
    districtSceneryEdits: { ...(cur?.districtSceneryEdits || {}), [districtId]: edits },
  };
  _settingsCache = nextLocal;
  writeLocal(LOCAL_SETTINGS_KEY, nextLocal);
  const resp = await fetch("/api/players", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "admin_save_district_scenery", districtId, edits }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || !json.ok) {
    throw new Error(json.error || "雲端儲存分鎮景物預設失敗（已暫存於本機）");
  }
  if (json.settings) {
    _settingsCache = json.settings;
    writeLocal(LOCAL_SETTINGS_KEY, json.settings);
  }
  return json.settings;
}

export async function fetchDirectory(currentProfile) {
  const board = await fetchLeaderboard(currentProfile);
  if (Array.isArray(board) && board.length > 0) return board;
  try {
    const resp = await fetch("/api/players?directory=1", { credentials: "same-origin" });
    if (resp.ok) {
      const json = await resp.json();
      if (json.settings) {
        _settingsCache = json.settings;
        writeLocal(LOCAL_SETTINGS_KEY, json.settings);
      }
      if (json.ok && Array.isArray(json.directory)) return json.directory;
    }
  } catch {}
  return board || [];
}

export async function fetchLeaderboard(currentProfile, force = false) {
  const uid = String(currentProfile?.uid || "");
  if (!force && _boardCache && _boardCacheUid === uid && (Date.now() - _boardCacheAt) < BOARD_CACHE_TTL_MS) {
    return _boardCache;
  }
  if (!force && _boardInflight && _boardCacheUid === uid) return _boardInflight;

  _boardCacheUid = uid;
  _boardInflight = (async () => {
    try {
      const resp = await fetch("/api/players", { credentials: "same-origin" });
      if (resp.ok) {
        const json = await resp.json();
        if (json.settings) {
          _settingsCache = json.settings;
          writeLocal(LOCAL_SETTINGS_KEY, json.settings);
        }
        if (json.ok && Array.isArray(json.leaderboard) && json.leaderboard.length > 0) {
          _boardCache = json.leaderboard;
          _boardCacheAt = Date.now();
          return json.leaderboard;
        }
      }
    } catch {}

    const localBoard = readLocal(LOCAL_BOARD_KEY, []);
    const map = new Map();
    localBoard.forEach((r) => map.set(r.uid, r));
    if (currentProfile?.uid) {
      map.set(currentProfile.uid, {
        uid: currentProfile.uid,
        displayName: currentProfile.displayName,
        xp: currentProfile.xp || 0,
        bestCpm: currentProfile.bestCpm || 0,
        bestWpm: currentProfile.bestWpm || 0,
        avgAccuracy: currentProfile.avgAccuracy || 100,
        paperDoll: currentProfile.paperDoll || null,
      });
    }
    return [...map.values()].sort((a, b) => (b.xp || 0) - (a.xp || 0)).slice(0, 200);
  })();

  try {
    return await _boardInflight;
  } finally {
    _boardInflight = null;
  }
}

export async function signOutPlayer() {
  try {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "logout" }),
    });
  } catch {}
  localStorage.removeItem(LOCAL_PROFILE_KEY);
  markTabSessionAlive(false);
  _boardCache = null;
  _boardCacheUid = "";
  _boardCacheAt = 0;
  _settingsCache = null;
}

export async function fetchPlayerTown(uid) {
  if (!uid) return null;
  try {
    const resp = await fetch(`/api/players?visit=${encodeURIComponent(uid)}`, { credentials: "same-origin" });
    if (resp.ok) {
      const json = await resp.json();
      if (json.ok && json.town) return json.town;
      if (json.error) throw new Error(json.error);
    }
  } catch (err) {
    if (err && !/Failed to fetch|NetworkError/i.test(String(err.message))) throw err;
  }
  return null;
}

export async function visitFarmPlant({ targetUid, plotIdx, seedId }) {
  const resp = await fetch("/api/players", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ action: "visit_farm_plant", targetUid, plotIdx, seedId }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || (!json.ok && !json.fallback)) {
    const err = new Error(json.error || "幫同學種植失敗，請稍後再試");
    if (json.farmPlots) err.farmPlots = json.farmPlots;
    throw err;
  }
  return json;
}

export async function visitFarmCare({ targetUid, plotIdx }) {
  const resp = await fetch("/api/players", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ action: "visit_farm_care", targetUid, plotIdx }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || (!json.ok && !json.fallback)) {
    const err = new Error(json.error || "幫同學照顧作物失敗，請稍後再試");
    if (json.farmPlots) err.farmPlots = json.farmPlots;
    throw err;
  }
  return json;
}

export async function fetchInbox() {
  try {
    const resp = await fetch("/api/mail", { credentials: "same-origin" });
    if (resp.ok) {
      const json = await resp.json();
      if (json.ok) return { inbox: json.inbox || [], unreadCount: Number(json.unreadCount || 0) };
    }
  } catch {}
  return { inbox: [], unreadCount: 0 };
}

export async function sendTownMail({ toUid, toName, message }) {
  const resp = await fetch("/api/mail", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ action: "send", toUid, toName, message }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || !json.ok) {
    throw new Error(json.error || "寄信失敗，請稍後再試");
  }
  return json;
}

export async function markTownMailRead(mailId = "") {
  try {
    await fetch("/api/mail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "mark_read", mailId }),
    });
  } catch {}
}

export async function deleteTownMail(mailId) {
  const resp = await fetch("/api/mail", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ action: "delete", mailId }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || !json.ok) throw new Error(json.error || "刪除失敗");
  return json;
}
