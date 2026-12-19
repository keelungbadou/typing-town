// Firebase Auth + Firestore 整合層（未填寫 firebase_config.js 時自動降級為 LocalStorage 本機模式）
import { FIREBASE_CONFIG, isFirebaseConfigured } from "./firebase_config.js";

const LOCAL_PROFILE_KEY = "typing_town_profile_v1";
const LOCAL_USERS_KEY = "typing_town_local_users_v1";
const LOCAL_BOARD_KEY = "typing_town_local_board_v1";

let _fbPromise = null;
let _mode = "local"; // "firebase" | "local"

export function defaultProfile(uid, displayName, email = "") {
  return {
    uid,
    displayName: displayName || "小鎮旅人",
    email,
    xp: 0,
    coins: 120,
    energy: 100,
    maxEnergy: 100,
    xpBuffRounds: 0,
    xpBuffMult: 1,
    coinBuffRounds: 0,
    coinBuffMult: 1,
    questStats: { rounds: 0, bought_bakery: 0, bought_bookshop: 0, chars: 0, combo: 0 },
    claimedQuests: [],
    streakDays: 1,
    totalTypedChars: 0,
    totalRounds: 0,
    bestCpm: 0,
    bestWpm: 0,
    avgAccuracy: 100,
    combo: 0,
    maxCombo: 0,
    weakChars: {}, // { char: errorCount }
    affinity: {},  // { landmarkKey: count }
    companionId: "mentor_goddess",
    lang: "zh",    // "zh" | "en"
    zhuyin: true,
    difficulty: 1, // 1=簡單, 2=普通, 3=挑戰（國小三年級分級）
    paperDoll: null,
    ownedWardrobe: [],
    inventory: {},
    farmPlots: [null, null, null, null],
    sceneEdits: null,
    updatedAt: Date.now(),
  };
}

async function initFirebase() {
  if (!isFirebaseConfigured()) {
    _mode = "local";
    return null;
  }
  if (!_fbPromise) {
    _fbPromise = (async () => {
      const [appMod, authMod, dbMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js"),
      ]);
      const app = appMod.initializeApp(FIREBASE_CONFIG);
      const auth = authMod.getAuth(app);
      const db = dbMod.getFirestore(app);
      _mode = "firebase";
      return { auth, db, authMod, dbMod };
    })().catch((err) => {
      console.warn("[TypingTown] Firebase 載入失敗，切換為本機模式：", err);
      _mode = "local";
      return null;
    });
  }
  return _fbPromise;
}

export function getAuthMode() {
  return isFirebaseConfigured() ? "firebase" : "local";
}

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

export async function getCurrentSessionProfile() {
  const fb = await initFirebase();
  if (fb) {
    return new Promise((resolve) => {
      const unsub = fb.authMod.onAuthStateChanged(fb.auth, async (user) => {
        unsub();
        if (!user) return resolve(null);
        const snap = await fb.dbMod.getDoc(fb.dbMod.doc(fb.db, "players", user.uid)).catch(() => null);
        if (snap && snap.exists()) {
          resolve({ ...defaultProfile(user.uid, user.displayName || "小鎮旅人", user.email || ""), ...snap.data() });
        } else {
          const p = defaultProfile(user.uid, user.displayName || user.email?.split("@")[0] || "小鎮旅人", user.email || "");
          await fb.dbMod.setDoc(fb.dbMod.doc(fb.db, "players", user.uid), p, { merge: true }).catch(() => {});
          resolve(p);
        }
      });
    });
  }
  return readLocalJson(LOCAL_PROFILE_KEY, null);
}

export async function loginWithEmail(email, password) {
  const fb = await initFirebase();
  if (fb) {
    const cred = await fb.authMod.signInWithEmailAndPassword(fb.auth, email, password);
    const snap = await fb.dbMod.getDoc(fb.dbMod.doc(fb.db, "players", cred.user.uid));
    return snap.exists()
      ? { ...defaultProfile(cred.user.uid, cred.user.displayName, cred.user.email), ...snap.data() }
      : defaultProfile(cred.user.uid, cred.user.displayName || email.split("@")[0], email);
  }
  const users = readLocalJson(LOCAL_USERS_KEY, {});
  const rec = users[email.toLowerCase()];
  if (!rec || rec.password !== password) {
    throw new Error("本機模式：找不到此帳號或密碼錯誤（可切換註冊或直接訪客體驗）");
  }
  writeLocalJson(LOCAL_PROFILE_KEY, rec.profile);
  return rec.profile;
}

export async function registerWithEmail(email, password, displayName) {
  const fb = await initFirebase();
  if (fb) {
    const cred = await fb.authMod.createUserWithEmailAndPassword(fb.auth, email, password);
    if (displayName) {
      await fb.authMod.updateProfile(cred.user, { displayName }).catch(() => {});
    }
    const p = defaultProfile(cred.user.uid, displayName || email.split("@")[0], email);
    await fb.dbMod.setDoc(fb.dbMod.doc(fb.db, "players", cred.user.uid), p, { merge: true });
    return p;
  }
  const users = readLocalJson(LOCAL_USERS_KEY, {});
  const k = email.toLowerCase();
  if (users[k]) throw new Error("此帳號已註冊");
  const p = defaultProfile("local_" + Date.now(), displayName || email.split("@")[0], email);
  users[k] = { password, profile: p };
  writeLocalJson(LOCAL_USERS_KEY, users);
  writeLocalJson(LOCAL_PROFILE_KEY, p);
  return p;
}

export async function loginAsGuest(nickname) {
  const cleanName = String(nickname || "小鎮旅人").trim().slice(0, 16) || "小鎮旅人";
  const fb = await initFirebase();
  if (fb) {
    const cred = await fb.authMod.signInAnonymously(fb.auth);
    const p = defaultProfile(cred.user.uid, cleanName, "");
    await fb.dbMod.setDoc(fb.dbMod.doc(fb.db, "players", cred.user.uid), p, { merge: true });
    return p;
  }
  const existing = readLocalJson(LOCAL_PROFILE_KEY, null);
  if (existing && existing.displayName === cleanName) return existing;
  const p = defaultProfile("guest_" + Math.random().toString(36).slice(2, 8), cleanName, "");
  writeLocalJson(LOCAL_PROFILE_KEY, p);
  return p;
}

export async function saveProfile(profile) {
  if (!profile || !profile.uid) return;
  profile.updatedAt = Date.now();
  writeLocalJson(LOCAL_PROFILE_KEY, profile);

  // 同步更新本機排行榜快照
  const board = readLocalJson(LOCAL_BOARD_KEY, []);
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
  writeLocalJson(LOCAL_BOARD_KEY, board);

  const fb = await initFirebase();
  if (fb) {
    await fb.dbMod.setDoc(fb.dbMod.doc(fb.db, "players", profile.uid), profile, { merge: true }).catch((err) => {
      console.warn("[TypingTown] Firestore save failed:", err);
    });
  }
}

export async function fetchLeaderboard(currentProfile) {
  const seedResidents = [
    { uid: "npc_1", displayName: "林小晨", xp: 1850, bestCpm: 62, bestWpm: 48, avgAccuracy: 97, paperDoll: null },
    { uid: "npc_2", displayName: "陳宇恩", xp: 1240, bestCpm: 54, bestWpm: 41, avgAccuracy: 95, paperDoll: null },
    { uid: "npc_3", displayName: "張可樂", xp: 820, bestCpm: 47, bestWpm: 35, avgAccuracy: 94, paperDoll: null },
    { uid: "npc_4", displayName: "黃小星", xp: 460, bestCpm: 38, bestWpm: 28, avgAccuracy: 92, paperDoll: null },
    { uid: "npc_5", displayName: "王大寶", xp: 210, bestCpm: 29, bestWpm: 22, avgAccuracy: 90, paperDoll: null },
  ];

  const fb = await initFirebase();
  if (fb) {
    try {
      const q = fb.dbMod.query(
        fb.dbMod.collection(fb.db, "players"),
        fb.dbMod.orderBy("xp", "desc"),
        fb.dbMod.limit(16)
      );
      const snap = await fb.dbMod.getDocs(q);
      const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
      if (list.length > 0) return list;
    } catch (err) {
      console.warn("[TypingTown] Firestore leaderboard fallback:", err);
    }
  }

  const localBoard = readLocalJson(LOCAL_BOARD_KEY, []);
  const map = new Map();
  seedResidents.forEach((r) => map.set(r.uid, r));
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
  return [...map.values()].sort((a, b) => (b.xp || 0) - (a.xp || 0)).slice(0, 16);
}

export async function signOutPlayer() {
  const fb = await initFirebase();
  if (fb) {
    await fb.authMod.signOut(fb.auth).catch(() => {});
  }
  localStorage.removeItem(LOCAL_PROFILE_KEY);
}
