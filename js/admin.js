// 《紙雕小鎮：打字物語》管理後台邏輯（同時支援 Firebase Firestore 與本機 LocalStorage）
import { TOWN_LANDMARKS } from "./town_data.js";
import { calcLevelFromXp, getRankTitle } from "./typing_engine.js";
import { FIREBASE_CONFIG, isFirebaseConfigured } from "./firebase_config.js";

const AI_CFG_KEY = "typing_town_ai_cfg_v1";
const LOCAL_PROFILE_KEY = "typing_town_profile_v1";
const LOCAL_USERS_KEY = "typing_town_local_users_v1";
const LOCAL_BOARD_KEY = "typing_town_local_board_v1";
const ADMIN_PASS_KEY = "typing_town_admin_pass_v1";

const $ = (id) => document.getElementById(id);
let fbPromise = null;
let allStudents = [];
let toastTimer = null;

function toast(msg) {
  const el = $("admToast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2500);
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[m]));
}

async function getFb() {
  if (!isFirebaseConfigured()) return null;
  if (!fbPromise) {
    fbPromise = Promise.all([
      import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js"),
    ]).then(([appMod, dbMod]) => {
      const app = appMod.getApps?.().length ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG);
      return { db: dbMod.getFirestore(app), dbMod };
    }).catch(() => null);
  }
  return fbPromise;
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

async function loadStudents() {
  const fb = await getFb();
  if (fb) {
    $("admModeSub").textContent = "✅ 已連線 Firebase Firestore（雲端即時學生資料）";
    const snap = await fb.dbMod.getDocs(fb.dbMod.collection(fb.db, "players"));
    allStudents = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
  } else {
    $("admModeSub").textContent = "🧪 目前為本機 LocalStorage 模式（填入 js/firebase_config.js 即切換雲端）";
    const map = new Map();
    const cur = readJson(LOCAL_PROFILE_KEY, null);
    if (cur?.uid) map.set(cur.uid, cur);
    const users = readJson(LOCAL_USERS_KEY, {});
    Object.values(users).forEach((u) => { if (u?.profile?.uid) map.set(u.profile.uid, u.profile); });
    const board = readJson(LOCAL_BOARD_KEY, []);
    board.forEach((b) => { if (b?.uid && !map.has(b.uid)) map.set(b.uid, b); });
    allStudents = [...map.values()];
  }
  allStudents.sort((a, b) => (b.xp || 0) - (a.xp || 0));
  renderStats();
  renderStudentsTable();
}

async function saveStudentUpdate(student) {
  const fb = await getFb();
  if (fb) {
    await fb.dbMod.setDoc(fb.dbMod.doc(fb.db, "players", student.uid), {
      xp: student.xp,
      coins: student.coins,
      energy: student.energy,
      updatedAt: Date.now(),
    }, { merge: true });
  }
  const cur = readJson(LOCAL_PROFILE_KEY, null);
  if (cur?.uid === student.uid) {
    writeJson(LOCAL_PROFILE_KEY, { ...cur, xp: student.xp, coins: student.coins, energy: student.energy });
  }
  const users = readJson(LOCAL_USERS_KEY, {});
  Object.values(users).forEach((u) => {
    if (u?.profile?.uid === student.uid) {
      u.profile.xp = student.xp;
      u.profile.coins = student.coins;
      u.profile.energy = student.energy;
    }
  });
  writeJson(LOCAL_USERS_KEY, users);
  const board = readJson(LOCAL_BOARD_KEY, []);
  const bi = board.findIndex((b) => b.uid === student.uid);
  if (bi >= 0) {
    board[bi].xp = student.xp;
    board[bi].coins = student.coins;
    writeJson(LOCAL_BOARD_KEY, board);
  }
}

function renderStats() {
  $("statCount").textContent = String(allStudents.length);
  const avgAcc = allStudents.length
    ? Math.round(allStudents.reduce((s, u) => s + (u.avgAccuracy ?? 100), 0) / allStudents.length)
    : 0;
  $("statAcc").textContent = `${avgAcc}%`;
  const bestCpm = allStudents.reduce((m, u) => Math.max(m, Number(u.bestCpm || 0)), 0);
  $("statBestCpm").textContent = `${bestCpm} 字/分`;
  const totalXp = allStudents.reduce((s, u) => s + Number(u.xp || 0), 0);
  $("statXp").textContent = totalXp.toLocaleString();
}

function renderStudentsTable() {
  const q = String($("searchInput").value || "").trim().toLowerCase();
  const list = q ? allStudents.filter((u) => String(u.displayName || "").toLowerCase().includes(q)) : allStudents;
  const tb = $("studentsTbody");
  if (!list.length) {
    tb.innerHTML = `<tr><td colspan="8" style="text-align:center;color:#6c655d;padding:24px;">目前尚無學生資料</td></tr>`;
    return;
  }
  tb.innerHTML = list.map((u) => {
    const { level } = calcLevelFromXp(u.xp || 0);
    const rk = getRankTitle(u.xp || 0);
    const weak = Object.entries(u.weakChars || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([c, n]) => `${esc(c)}(${n})`)
      .join("、") || "—";
    return `
      <tr data-uid="${esc(u.uid)}">
        <td><strong>${esc(u.displayName || "未命名")}</strong></td>
        <td><span class="adm-pill">Lv.${level} ${rk.title}</span></td>
        <td><input type="number" class="adm-num-inp" data-f="xp" value="${Number(u.xp || 0)}" min="0" /></td>
        <td><input type="number" class="adm-num-inp" data-f="coins" value="${Number(u.coins || 0)}" min="0" /></td>
        <td><input type="number" class="adm-num-inp" data-f="energy" value="${Number(u.energy ?? 100)}" min="0" max="100" /></td>
        <td>${u.bestCpm || 0} 字/分 · ${u.avgAccuracy ?? 100}%</td>
        <td>${weak}</td>
        <td style="white-space:nowrap;">
          <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-save="${esc(u.uid)}">儲存</button>
          <button type="button" class="adm-btn adm-btn-sm" data-bonus="${esc(u.uid)}">+100🪙</button>
        </td>
      </tr>
    `;
  }).join("");

  tb.querySelectorAll("[data-save]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.getAttribute("data-save");
      const tr = btn.closest("tr");
      const st = allStudents.find((x) => x.uid === uid);
      if (!st || !tr) return;
      st.xp = Math.max(0, Number(tr.querySelector('[data-f="xp"]').value) || 0);
      st.coins = Math.max(0, Number(tr.querySelector('[data-f="coins"]').value) || 0);
      st.energy = Math.max(0, Math.min(100, Number(tr.querySelector('[data-f="energy"]').value) || 0));
      await saveStudentUpdate(st);
      renderStats();
      toast(`已更新 ${st.displayName} 的資料！`);
    });
  });

  tb.querySelectorAll("[data-bonus]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.getAttribute("data-bonus");
      const st = allStudents.find((x) => x.uid === uid);
      if (!st) return;
      st.coins = (st.coins || 0) + 100;
      await saveStudentUpdate(st);
      renderStudentsTable();
      toast(`已發放 +100 金幣給 ${st.displayName}！`);
    });
  });
}

function renderCurriculum() {
  $("curriculumTbody").innerHTML = TOWN_LANDMARKS.map((lm) => `
    <tr>
      <td><strong>${lm.icon} ${esc(lm.nameZh)}</strong></td>
      <td>${esc(lm.npcNameZh)}</td>
      <td>${esc(lm.roleDescZh)}</td>
      <td>${esc(lm.lessonTheme || "")}</td>
      <td>${(lm.shopItems || []).map((i) => `${i.emoji}${esc(i.nameZh)}`).join("、") || "—"}</td>
    </tr>
  `).join("");
}

function exportCsv() {
  const header = ["姓名", "等級", "階級", "XP", "金幣", "能量", "最高字速", "平均正確率", "累積字數"];
  const rows = allStudents.map((u) => {
    const { level } = calcLevelFromXp(u.xp || 0);
    const rk = getRankTitle(u.xp || 0);
    return [u.displayName || "", level, rk.title, u.xp || 0, u.coins || 0, u.energy ?? 100, u.bestCpm || 0, u.avgAccuracy ?? 100, u.totalTypedChars || 0];
  });
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "紙雕小鎮_學生成績.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function loadSettingsUi() {
  const fbOk = isFirebaseConfigured();
  const box = $("fbStatusBox");
  box.textContent = fbOk ? `✅ 已連接 Firebase 專案：${FIREBASE_CONFIG.projectId}` : "⚠️ 尚未填寫 js/firebase_config.js（目前為本機 LocalStorage 模式）";
  box.classList.toggle("warn", !fbOk);

  const cfg = readJson(AI_CFG_KEY, {}) || {};
  $("aiProvider").value = cfg.provider || "gemini";
  $("aiModel").value = cfg.model || "";
  $("aiBaseUrl").value = cfg.baseUrl || "";
  $("aiApiKey").value = cfg.apiKey || "";
  $("aiBaseUrlWrap").classList.toggle("hidden", $("aiProvider").value !== "custom");
}

function bindEvents() {
  $("gateForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const expected = localStorage.getItem(ADMIN_PASS_KEY) || "admin123";
    if ($("gatePass").value === expected) {
      $("adminGate").classList.add("hidden");
      $("adminApp").classList.remove("hidden");
      sessionStorage.setItem("tt_admin_ok", "1");
      loadStudents();
      renderCurriculum();
      loadSettingsUi();
    } else {
      $("gateErr").classList.remove("hidden");
    }
  });

  document.querySelectorAll(".adm-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.getAttribute("data-tab");
      document.querySelectorAll(".adm-tab").forEach((b) => b.classList.toggle("active", b === btn));
      $("tabStudents").classList.toggle("hidden", t !== "students");
      $("tabCurriculum").classList.toggle("hidden", t !== "curriculum");
      $("tabSettings").classList.toggle("hidden", t !== "settings");
    });
  });

  $("searchInput").addEventListener("input", renderStudentsTable);
  $("btnRefresh").addEventListener("click", loadStudents);
  $("btnExportCsv").addEventListener("click", exportCsv);
  $("btnRefillAllEnergy").addEventListener("click", async () => {
    for (const st of allStudents) {
      st.energy = 100;
      await saveStudentUpdate(st);
    }
    renderStudentsTable();
    toast("⚡ 已幫所有學生補滿能量！");
  });

  $("aiProvider").addEventListener("change", () => {
    $("aiBaseUrlWrap").classList.toggle("hidden", $("aiProvider").value !== "custom");
  });
  $("btnSaveAi").addEventListener("click", () => {
    writeJson(AI_CFG_KEY, {
      provider: $("aiProvider").value,
      model: $("aiModel").value.trim(),
      baseUrl: $("aiBaseUrl").value.trim(),
      apiKey: $("aiApiKey").value.trim(),
    });
    toast("🤖 AI 設定已儲存！");
  });
  $("btnClearAi").addEventListener("click", () => {
    localStorage.removeItem(AI_CFG_KEY);
    $("aiApiKey").value = "";
    toast("已清除個人 API Key");
  });
}

bindEvents();
if (sessionStorage.getItem("tt_admin_ok") === "1") {
  $("adminGate").classList.add("hidden");
  $("adminApp").classList.remove("hidden");
  loadStudents();
  renderCurriculum();
  loadSettingsUi();
}
