// 《紙雕小鎮：打字物語》管理與教師後台 v2（RBAC、進階篩選、郵局監看、教師指派、AI 適性化分析報告）
import { calcLevelFromXp, buildStandingRankMap, computeClassTypingScore } from "./typing_engine.js";

const LOCAL_PROFILE_KEY = "typing_town_profile_v1";
const LOCAL_USERS_KEY = "typing_town_local_users_v1";
const LOCAL_BOARD_KEY = "typing_town_local_board_v1";
const LOCAL_SETTINGS_KEY = "tt_town_settings_v1";

const $ = (id) => document.getElementById(id);
let allStudents = [];
let allMail = [];
let townSettings = {
  classLangMode: "free",
  sandboxes: { enabled: false, unassignedMode: "own_class", groups: [] },
};
let staffRole = "admin"; // "admin" | "teacher"
let staffProfile = null;
let backendOnline = false;
let currentTab = "users";
let currentFilter = "all";
let quickFilter = ""; // "" | "idle7" | "lowEnergy" | "highHint" | "lowAcc"
let mailFlaggedOnly = false;
let mailHideNotices = false;
let reportScope = "class"; // "class" | "student"
let currentReport = null;
let noticePresetUids = null;
let taEditingUid = "";
let toastTimer = null;
const selectedUids = new Set();

function toast(msg) {
  const el = $("admToast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[m]));
}

function readJson(key, fallback) {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; } catch { return fallback; }
}
function writeJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

function safeCsvCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function normClass(raw) {
  const s = String(raw || "").trim().replace(/\s+/g, "");
  if (!s) return "";
  const m = s.match(/^(\d+)\s*年\s*(\d+)\s*班?$/);
  if (m) return `${m[1]}${String(m[2]).padStart(2, "0")}`;
  return s.toUpperCase();
}

function daysSince(ts) {
  const n = Number(ts || 0);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.max(0, Math.floor((Date.now() - n) / 86400000));
}

function formatDateTime(ts) {
  const n = Number(ts || 0);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const d = new Date(n);
  const pad = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getIndRate(u) {
  const edu = u?.eduStats || {};
  const ind = Math.max(0, Number(edu.independentHits || 0));
  const hint = Math.max(0, Number(edu.hintedHits || 0));
  const tot = ind + hint;
  return tot > 0 ? Math.round((ind / tot) * 100) : null;
}

function getAllDetectedClasses() {
  const set = new Set();
  for (const s of allStudents) {
    if (s.role === "admin") continue;
    const c = normClass(s.className);
    if (c) set.add(c);
    if (Array.isArray(s.assignedClasses)) {
      s.assignedClasses.forEach((ac) => { const nc = normClass(ac); if (nc) set.add(nc); });
    }
  }
  for (const g of townSettings.sandboxes?.groups || []) {
    for (const c of g.classes || []) { const nc = normClass(c); if (nc) set.add(nc); }
  }
  if (Array.isArray(staffProfile?.assignedClasses)) {
    staffProfile.assignedClasses.forEach((c) => { const nc = normClass(c); if (nc) set.add(nc); });
  }
  return [...set].sort((a, b) => a.localeCompare(b, "zh-Hant", { numeric: true }));
}

function applyStaffRoleUi() {
  const isAdm = staffRole === "admin";
  const roleBadge = $("admRoleBadge");
  if (roleBadge) {
    if (isAdm) {
      roleBadge.textContent = "👑 管理員";
      roleBadge.classList.remove("is-teacher");
    } else {
      const clsTxt = (staffProfile?.assignedClasses || []).join("、") || "個別指派";
      roleBadge.textContent = `👩‍🏫 ${staffProfile?.displayName || "教師"}（${clsTxt}）`;
      roleBadge.classList.add("is-teacher");
    }
  }
  $("tabBtnSettings")?.classList.toggle("hidden", !isAdm);
  $("admFilterRole")?.classList.toggle("hidden", !isAdm);
  $("btnBatchClass")?.classList.toggle("hidden", !isAdm);
  $("btnBatchDelete")?.classList.toggle("hidden", !isAdm);
  $("btnSelectPending")?.classList.toggle("hidden", !isAdm);
  document.querySelector('[data-batch-op="approve"]')?.classList.toggle("hidden", !isAdm);
  document.querySelector('[data-batch-op="reject"]')?.classList.toggle("hidden", !isAdm);
  $("admCreateTeacherCard")?.classList.toggle("hidden", !isAdm);
  $("adminPaneTeachers")?.querySelector(".adm-split-grid")?.classList.toggle("is-single", !isAdm);
  if (!isAdm && currentTab === "settings") switchTab("users");
}

function syncMailBadge() {
  const badge = $("admMailTabBadge");
  if (!badge) return;
  const flagCnt = allMail.filter((m) => m.flagged).length;
  badge.textContent = String(flagCnt);
  badge.classList.toggle("hidden", flagCnt === 0);
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll("[data-adm-tab]").forEach((b) => {
    b.classList.toggle("is-active", b.getAttribute("data-adm-tab") === tab);
  });
  $("adminPaneUsers")?.classList.toggle("hidden", tab !== "users");
  $("adminPaneMail")?.classList.toggle("hidden", tab !== "mail");
  $("adminPaneTeachers")?.classList.toggle("hidden", tab !== "teachers");
  $("adminPaneReports")?.classList.toggle("hidden", tab !== "reports");
  $("adminPaneSettings")?.classList.toggle("hidden", tab !== "settings");
  if (tab === "mail" && backendOnline) loadMail();
  if (tab === "teachers") renderTeachersPane();
  if (tab === "reports") {
    populateReportSelectors();
    loadCachedReportOnly();
  }
}

async function loadStudents() {
  try {
    const resp = await fetch("/api/players?admin=1", { credentials: "same-origin" });
    if (resp.ok) {
      const json = await resp.json();
      if (json.ok && Array.isArray(json.players)) {
        backendOnline = true;
        allStudents = json.players;
        if (json.settings) townSettings = { ...townSettings, ...json.settings };
        staffRole = json.staffRole === "teacher" ? "teacher" : "admin";
        staffProfile = json.staffProfile || null;
        applyStaffRoleUi();
        populateClassDropdowns();
        renderSettingsPanel();
        renderAll();
        if (currentTab === "teachers") renderTeachersPane();
        if (currentTab === "reports") populateReportSelectors();
        // 背景預載郵局警示紅點
        fetch("/api/players?admin_mail=1", { credentials: "same-origin" })
          .then((r) => r.ok ? r.json() : null)
          .then((j) => {
            if (j?.ok && Array.isArray(j.mail)) {
              allMail = j.mail;
              syncMailBadge();
              if (currentTab === "mail") renderMailList();
            }
          })
          .catch(() => {});
        return;
      }
    }
  } catch {}

  backendOnline = false;
  staffRole = "admin";
  const map = new Map();
  const cur = readJson(LOCAL_PROFILE_KEY, null);
  if (cur?.uid) map.set(cur.uid, cur);
  const users = readJson(LOCAL_USERS_KEY, {});
  Object.values(users).forEach((u) => { if (u?.profile?.uid) map.set(u.profile.uid, u.profile); });
  const board = readJson(LOCAL_BOARD_KEY, []);
  board.forEach((b) => { if (b?.uid && !map.has(b.uid)) map.set(b.uid, b); });
  allStudents = [...map.values()];
  townSettings = readJson(LOCAL_SETTINGS_KEY, townSettings);
  applyStaffRoleUi();
  populateClassDropdowns();
  renderSettingsPanel();
  renderAll();
}

async function loadMail() {
  if (!backendOnline) { allMail = []; syncMailBadge(); renderMailList(); return; }
  const box = $("admMailList");
  if (box) box.innerHTML = `<div class="muted" style="text-align:center; padding:24px;">載入信件紀錄中…</div>`;
  try {
    const resp = await fetch("/api/players?admin_mail=1", { credentials: "same-origin" });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok || !json.ok) {
      if (box) box.innerHTML = `<div class="muted" style="text-align:center; padding:24px;">${esc(json.error || "讀取信件失敗")}</div>`;
      return;
    }
    allMail = Array.isArray(json.mail) ? json.mail : [];
    syncMailBadge();
    renderMailList();
  } catch {
    if (box) box.innerHTML = `<div class="muted" style="text-align:center; padding:24px;">無法連線伺服器</div>`;
  }
}

function populateClassDropdowns() {
  const classes = getAllDetectedClasses();
  const fill = (id, allLabel) => {
    const sel = $(id);
    if (!sel) return;
    const prev = sel.value || "all";
    sel.innerHTML = `<option value="all">${allLabel}</option>`
      + classes.map((c) => `<option value="${esc(c)}">${esc(c)} 班</option>`).join("");
    if (prev === "all" || classes.includes(prev)) sel.value = prev;
  };
  fill("admFilterClass", "全部班級");
  fill("admMailClassFilter", "全部班級");
  fill("repClassSelect", staffRole === "teacher" ? "全部所管學生" : "全校總覽");
  const ntChips = $("newTeacherClassChips");
  if (ntChips) {
    ntChips.innerHTML = classes.map((c) => `
      <label class="sb-cls-chip"><input type="checkbox" data-nt-cls value="${esc(c)}" /><span>${esc(c)}</span></label>
    `).join("") || `<span class="muted" style="font-size:0.82rem;">請在下方輸入框填寫班級代碼</span>`;
  }
}

function getFilteredStudents() {
  const q = String($("adminUserSearchInput")?.value || "").trim().toLowerCase();
  const fCls = $("admFilterClass")?.value || "all";
  const fRole = $("admFilterRole")?.value || "all";
  const sortBy = $("admSortBy")?.value || "xp";

  return allStudents
    .filter((u) => {
      const st = u.status || "approved";
      if (currentFilter !== "all" && st !== currentFilter) return false;
      if (fCls !== "all" && normClass(u.className) !== normClass(fCls)) return false;
      if (staffRole === "admin" && fRole !== "all" && (u.role || "student") !== fRole) return false;
      const idle = daysSince(u.updatedAt);
      if (quickFilter === "idle7" && idle !== null && idle < 7) return false;
      if (quickFilter === "lowEnergy" && Number(u.energy ?? 100) >= 20) return false;
      if (quickFilter === "highHint") {
        const ind = getIndRate(u);
        const tot = Number(u?.eduStats?.independentHits || 0) + Number(u?.eduStats?.hintedHits || 0);
        if (!(tot >= 5 && ind !== null && ind < 50)) return false;
      }
      if (quickFilter === "lowAcc") {
        const hasP = Number(u.totalRounds || 0) > 0 || Number(u.bestCpm || 0) > 0 || Number(u.bestWpm || 0) > 0;
        if (!hasP || Number(u.avgAccuracy ?? 100) >= 90) return false;
      }
      if (!q) return true;
      return String(u.displayName || "").toLowerCase().includes(q)
        || String(u.nickname || "").toLowerCase().includes(q)
        || String(u.email || "").toLowerCase().includes(q)
        || String(u.className || "").toLowerCase().includes(q)
        || String(u.seatNo || "").toLowerCase().includes(q)
        || String(u.uid || "").toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const pa = a.status === "pending" ? 0 : 1;
      const pb = b.status === "pending" ? 0 : 1;
      if (pa !== pb) return pa - pb;
      if (sortBy === "cpm") return (Number(b.bestCpm) || 0) - (Number(a.bestCpm) || 0);
      if (sortBy === "acc") return (Number(a.avgAccuracy ?? 100)) - (Number(b.avgAccuracy ?? 100));
      if (sortBy === "ind") return (getIndRate(a) ?? 999) - (getIndRate(b) ?? 999);
      if (sortBy === "last") return (Number(a.updatedAt) || 0) - (Number(b.updatedAt) || 0);
      if (sortBy === "class") {
        const cmp = String(a.className || "zzz").localeCompare(String(b.className || "zzz"), "zh-Hant", { numeric: true });
        if (cmp !== 0) return cmp;
        return String(a.seatNo || "").localeCompare(String(b.seatNo || ""), "zh-Hant", { numeric: true });
      }
      return (Number(b.xp) || 0) - (Number(a.xp) || 0);
    });
}

function renderKpiStrip(filtered) {
  const el = $("admKpiStrip");
  if (!el) return;
  const students = filtered.filter((u) => (u.role || "student") === "student");
  const practiced = students.filter((u) => Number(u.totalRounds || 0) > 0 || Number(u.bestCpm || 0) > 0 || Number(u.bestWpm || 0) > 0);
  const avgCpm = practiced.length ? Math.round(practiced.reduce((s, u) => s + (Number(u.bestCpm) || 0), 0) / practiced.length) : 0;
  const avgAcc = practiced.length ? Math.round(practiced.reduce((s, u) => s + Number(u.avgAccuracy ?? 100), 0) / practiced.length) : null;
  const idleCnt = students.filter((u) => { const d = daysSince(u.updatedAt); return d === null || d >= 7; }).length;
  el.innerHTML = `
    <div class="adm-kpi-box"><span class="k-lbl">篩選學生人數</span><span class="k-val">${students.length} 人</span></div>
    <div class="adm-kpi-box"><span class="k-lbl">已練習平均中打</span><span class="k-val">${avgCpm} 字/分</span></div>
    <div class="adm-kpi-box"><span class="k-lbl">已練習平均正確率</span><span class="k-val">${avgAcc !== null ? `${avgAcc}%` : "—"}</span></div>
    <div class="adm-kpi-box ${idleCnt > 0 ? "is-warn" : ""}"><span class="k-lbl">7天+未登／無紀錄</span><span class="k-val">${idleCnt} 人</span></div>
  `;
}

function renderAll() {
  renderCounters();
  renderUsersList();
}

function renderCounters() {
  const cnt = { all: allStudents.length, pending: 0, approved: 0, rejected: 0 };
  for (const u of allStudents) {
    const st = u.status || "approved";
    if (st === "pending") cnt.pending++;
    else if (st === "rejected") cnt.rejected++;
    else cnt.approved++;
  }
  document.querySelectorAll("[data-cnt]").forEach((el) => {
    el.textContent = String(cnt[el.getAttribute("data-cnt")] ?? 0);
  });
}

function syncBatchBar(filtered) {
  const selCount = selectedUids.size;
  const bar = $("adminBatchBar");
  bar.classList.toggle("has-selection", selCount > 0);
  $("adminSelBadge").classList.toggle("hidden", selCount === 0);
  $("btnClearSelection").classList.toggle("hidden", selCount === 0);
  $("adminSelectedCount").textContent = String(selCount);
  $("adminBatchIdleHint").classList.toggle("hidden", selCount > 0);
  $("adminBatchActions").classList.toggle("hidden", selCount === 0);
  const selectable = filtered.filter((u) => u.role !== "admin");
  $("adminSelectAllChk").checked = selectable.length > 0 && selectable.every((u) => selectedUids.has(u.uid));
}

function renderUsersList() {
  const list = getFilteredStudents();
  renderKpiStrip(list);
  const box = $("adminUsersList");
  syncBatchBar(list);

  if (!list.length) {
    box.innerHTML = `<div class="muted" style="text-align:center; padding:28px;">目前沒有符合條件的帳號</div>`;
    return;
  }

  const peersByCls = new Map();
  for (const s of allStudents) {
    if (s.role === "admin" || s.role === "teacher" || s.status === "pending" || s.status === "rejected" || s.hideFromPublic === true) continue;
    const key = normClass(s.className);
    if (!peersByCls.has(key)) peersByCls.set(key, []);
    peersByCls.get(key).push(s);
  }
  const rankedPool = allStudents.filter((s) => s.role !== "admin" && s.role !== "teacher" && s.status !== "pending" && s.status !== "rejected" && s.hideFromPublic !== true);
  const { map: rankMap } = buildStandingRankMap(rankedPool);

  box.innerHTML = list.map((u) => {
    const st = u.status || "approved";
    const isAdmin = u.role === "admin";
    const isTeacher = u.role === "teacher";
    const checked = selectedUids.has(u.uid);
    const { level } = calcLevelFromXp(u.xp || 0);
    const rk = isAdmin ? { title: "管理員" } : (isTeacher ? { title: "教師" } : (rankMap.get(u.uid) || { title: "未列榜" }));
    const clsPeers = peersByCls.get(normClass(u.className)) || [u];
    const hasP = Number(u.totalRounds || 0) > 0 || Number(u.bestCpm || 0) > 0 || Number(u.bestWpm || 0) > 0;
    const zhScore = (!isAdmin && !isTeacher && hasP) ? (computeClassTypingScore(u, clsPeers, "zh")?.score ?? null) : null;
    const enScore = (!isAdmin && !isTeacher && hasP) ? (computeClassTypingScore(u, clsPeers, "en")?.score ?? null) : null;
    const totalScore = (zhScore !== null && enScore !== null) ? Math.round(zhScore * 0.5 + enScore * 0.5) : null;
    const fmtSc = (v) => (v !== null ? `${v}分` : "—");
    const stPill = st === "pending"
      ? '<span class="badge badge-warn">待核准</span>'
      : st === "rejected"
        ? '<span class="badge badge-err">已拒絕</span>'
        : '<span class="badge">已核准</span>';
    const rolePill = isAdmin
      ? '<span class="badge badge-warn">管理員</span>'
      : (isTeacher ? `<span class="badge badge-blue">教師${(u.assignedClasses || []).length ? ` · ${esc(u.assignedClasses.join(","))}` : ""}</span>` : stPill);
    const idleDays = daysSince(u.updatedAt);
    const dotCls = idleDays !== null && idleDays <= 1 ? "is-online" : (idleDays !== null && idleDays <= 3 ? "is-recent" : "is-idle");
    const idleTip = idleDays === null ? "尚未上線" : (idleDays === 0 ? "24h內活躍" : `${idleDays}天前上線`);
    const weak = Object.entries(u.weakChars || {}).sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, 3).map(([c, n]) => `${esc(c)}(${Math.max(0, Number(n) || 0)})`).join("、") || "無";

    const menuItems = [
      !isTeacher ? `<button type="button" class="btn btn-outline btn-sm" data-bonus="${esc(u.uid)}">+100🪙 金幣</button>` : "",
      !isAdmin && !isTeacher ? `<button type="button" class="btn btn-outline btn-sm" data-send-one="${esc(u.uid)}">📨 寄提醒信</button>` : "",
      !isAdmin ? `<button type="button" class="btn btn-outline btn-sm" data-reset-pw="${esc(u.uid)}">🔑 重設密碼</button>` : "",
      staffRole === "admin" && !isAdmin && !isTeacher ? `<button type="button" class="btn btn-outline btn-sm" data-promote="${esc(u.uid)}">👩‍🏫 設為教師</button>` : "",
      staffRole === "admin" && isTeacher ? `<button type="button" class="btn btn-outline btn-sm" data-demote="${esc(u.uid)}">↩ 降回學生</button>` : "",
      staffRole === "admin" && !isAdmin && st === "approved" ? `<button type="button" class="btn btn-outline btn-sm" data-status="${esc(u.uid)}" data-next="rejected">🚫 拒絕／停用</button>` : "",
      staffRole === "admin" && !isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-del="${esc(u.uid)}">🗑️ 刪除帳號</button>` : "",
    ].filter(Boolean);

    return `
      <div class="admin-user-card${checked ? " is-selected" : ""}" data-uid="${esc(u.uid)}">
        ${isAdmin ? '<span style="width:18px;"></span>' : `<input type="checkbox" class="adm-row-chk" data-chk="${esc(u.uid)}" ${checked ? "checked" : ""} />`}
        <div class="tt-uc-main">
          <div class="tt-uc-top">
            <span class="adm-dot ${dotCls}" title="${esc(idleTip)}"></span>
            <strong style="font-size:0.98rem;">${esc(u.displayName || "未命名")}</strong>
            ${u.className ? `<span class="badge">${esc(u.className)}</span>` : ""}
            ${u.seatNo ? `<span class="badge">${esc(u.seatNo)}號</span>` : ""}
            ${u.email ? `<span class="muted" style="font-size:0.8rem; overflow-wrap:anywhere;">(${esc(u.email)})</span>` : ""}
            ${rolePill}
            ${!isAdmin && !isTeacher ? `<span class="badge">Lv.${level} ${rk.title}</span>` : ""}
          </div>
          <div class="tt-uc-meta-row">
            ${!isAdmin && !isTeacher ? `
              <span>${hasP ? `${Number(u.bestCpm) || 0} 字/分 · ${Number(u.avgAccuracy ?? 100)}%` : "尚未開始練習"}</span>
              <span>常錯字：${weak}</span>
              ${(u.eduStats && (u.eduStats.independentHits || u.eduStats.hintedHits || u.eduStats.enExpressHits)) ? `<span style="color:#2b6c5a; font-weight:600;">獨立 ${Number(u.eduStats.independentHits || 0)} · 提示 ${Number(u.eduStats.hintedHits || 0)} · 英答 ${Number(u.eduStats.enExpressHits || 0)}</span>` : ""}
            ` : ""}
            <span>${esc(idleTip)}</span>
          </div>
          ${!isTeacher ? `
          <div class="tt-uc-fields">
            <label class="tt-uc-field">XP <input type="number" data-f="xp" value="${Number(u.xp || 0)}" min="0" /></label>
            <label class="tt-uc-field">🪙 <input type="number" data-f="coins" value="${Number(u.coins || 0)}" min="0" /></label>
            <label class="tt-uc-field">⚡ <input type="number" data-f="energy" value="${Number(u.energy ?? 100)}" min="0" max="100" /></label>
            ${!isAdmin ? `<span class="tt-uc-score" title="同班正規化打字評分（70～95 分）">
              <span>中 ${fmtSc(zhScore)}</span><span class="sc-sep">|</span>
              <span>英 ${fmtSc(enScore)}</span><span class="sc-sep">|</span>
              <span class="sc-total">綜合 ${fmtSc(totalScore)}</span>
            </span>` : ""}
          </div>` : ""}
        </div>
        <div class="tt-uc-actions">
          ${!isAdmin && !isTeacher ? `<button type="button" class="btn btn-outline btn-sm" data-open-report="${esc(u.uid)}" title="查看或產生 AI 適性化報告">📊 報告</button>` : ""}
          ${staffRole === "admin" && !isTeacher ? `<label class="tt-uc-vis${u.hideFromPublic ? " is-hidden" : ""}" title="取消勾選則不列入排行榜、不顯示在車站／小鎮名單中">
            <input type="checkbox" data-vis="${esc(u.uid)}" ${u.hideFromPublic ? "" : "checked"} />
            <span>顯示</span>
          </label>` : ""}
          ${staffRole === "admin" && !isAdmin && st !== "approved" ? `<button type="button" class="btn btn-primary btn-sm" data-status="${esc(u.uid)}" data-next="approved">核准</button>` : ""}
          ${!isTeacher ? `<button type="button" class="btn btn-outline btn-sm" data-save="${esc(u.uid)}">儲存</button>` : ""}
          ${menuItems.length ? `
          <div class="tt-uc-more-wrap">
            <button type="button" class="btn btn-outline btn-sm tt-uc-more-btn" data-more-btn="${esc(u.uid)}" aria-label="更多操作" title="更多操作">⋮</button>
            <div class="tt-uc-menu hidden" data-more-menu="${esc(u.uid)}">${menuItems.join("")}</div>
          </div>` : ""}
        </div>
      </div>
    `;
  }).join("");

  wireUserCardActions(box);
}

function wireUserCardActions(box) {
  box.querySelectorAll("[data-chk]").forEach((chk) => {
    chk.addEventListener("change", () => {
      const uid = chk.getAttribute("data-chk");
      if (chk.checked) selectedUids.add(uid); else selectedUids.delete(uid);
      chk.closest(".admin-user-card")?.classList.toggle("is-selected", chk.checked);
      syncBatchBar(getFilteredStudents());
    });
  });

  box.querySelectorAll("[data-vis]").forEach((chk) => {
    chk.addEventListener("change", async () => {
      const uid = chk.getAttribute("data-vis");
      const nextHidden = !chk.checked;
      const st = allStudents.find((x) => x.uid === uid);
      const prevHidden = Boolean(st?.hideFromPublic);
      const lbl = chk.closest(".tt-uc-vis");
      lbl?.classList.toggle("is-hidden", nextHidden);
      if (st) st.hideFromPublic = nextHidden;
      try {
        if (backendOnline) {
          const r = await fetch("/api/players", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ action: "admin_set_visibility", uid, hideFromPublic: nextHidden }),
          });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.ok) throw new Error(j.error || "切換顯示失敗");
        } else {
          const users = readJson(LOCAL_USERS_KEY, {});
          Object.values(users).forEach((u) => { if (u?.profile?.uid === uid) u.profile.hideFromPublic = nextHidden; });
          writeJson(LOCAL_USERS_KEY, users);
        }
        toast(nextHidden ? "已設為隱藏" : "已恢復公開顯示");
      } catch (err) {
        chk.checked = !prevHidden;
        lbl?.classList.toggle("is-hidden", prevHidden);
        if (st) st.hideFromPublic = prevHidden;
        toast(err?.message || "切換顯示失敗");
      }
    });
  });

  box.querySelectorAll("[data-more-btn]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const uid = btn.getAttribute("data-more-btn");
      const card = btn.closest(".admin-user-card");
      const menu = box.querySelector(`[data-more-menu="${CSS.escape(uid)}"]`);
      const wasOpen = menu && !menu.classList.contains("hidden");
      box.querySelectorAll("[data-more-menu]").forEach((m) => m.classList.add("hidden"));
      box.querySelectorAll(".admin-user-card.menu-open").forEach((c) => c.classList.remove("menu-open"));
      if (menu && !wasOpen) {
        menu.classList.remove("hidden");
        card?.classList.add("menu-open");
      }
    });
  });

  box.querySelectorAll("[data-status]").forEach((btn) => {
    btn.addEventListener("click", () => applyStatus([btn.getAttribute("data-status")], btn.getAttribute("data-next")));
  });
  box.querySelectorAll("[data-save]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.getAttribute("data-save");
      const card = btn.closest(".admin-user-card");
      const st = allStudents.find((x) => x.uid === uid);
      if (!st || !card) return;
      st.xp = Math.max(0, Number(card.querySelector('[data-f="xp"]')?.value) || 0);
      st.coins = Math.max(0, Number(card.querySelector('[data-f="coins"]')?.value) || 0);
      st.energy = Math.max(0, Math.min(100, Number(card.querySelector('[data-f="energy"]')?.value) || 0));
      const ok = await saveStudentStats(st);
      if (ok) toast(`已儲存 ${st.displayName}`);
    });
  });
  box.querySelectorAll("[data-bonus]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.getAttribute("data-bonus");
      const st = allStudents.find((x) => x.uid === uid);
      if (!st) return;
      st.coins = (st.coins || 0) + 100;
      const ok = await saveStudentStats(st);
      if (ok) { renderUsersList(); toast(`已發放 +100🪙 給 ${st.displayName}`); }
    });
  });
  box.querySelectorAll("[data-open-report]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const uid = btn.getAttribute("data-open-report");
      reportScope = "student";
      switchTab("reports");
      populateReportSelectors();
      if ($("repStudentSelect")) $("repStudentSelect").value = uid;
      syncReportScopeUi();
      loadCachedReportOnly();
    });
  });
  box.querySelectorAll("[data-send-one]").forEach((btn) => {
    btn.addEventListener("click", () => openNoticeModal([btn.getAttribute("data-send-one")]));
  });
  box.querySelectorAll("[data-reset-pw]").forEach((btn) => {
    btn.addEventListener("click", () => resetPasswordFor(btn.getAttribute("data-reset-pw")));
  });
  box.querySelectorAll("[data-promote]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.getAttribute("data-promote");
      const st = allStudents.find((x) => x.uid === uid);
      if (!st) return;
      const clsRaw = window.prompt(`將「${st.displayName}」設為教師。\n請輸入負責班級（逗號分隔，如 601,602）：`, st.className || "");
      if (clsRaw === null) return;
      const assignedClasses = clsRaw.split(/[,，\s]+/).map(normClass).filter(Boolean);
      await setUserRole(uid, "teacher", assignedClasses, []);
    });
  });
  box.querySelectorAll("[data-demote]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("確定將此教師降回學生身分嗎？（其管理權限將立即失效）")) return;
      await setUserRole(btn.getAttribute("data-demote"), "student", [], []);
    });
  });
  box.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", () => deleteUsers([btn.getAttribute("data-del")]));
  });
}

async function resetPasswordFor(uid) {
  const st = allStudents.find((x) => x.uid === uid);
  if (!st) return;
  const defPw = String(st.email || "123456").trim();
  const nextPw = window.prompt(`請輸入「${st.displayName}」的新密碼（至少 4 碼）：`, defPw);
  if (nextPw === null) return;
  const cleanPw = nextPw.trim();
  if (cleanPw.length < 4) { toast("新密碼至少需要 4 碼"); return; }
  try {
    if (backendOnline) {
      const resp = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "admin_reset_password", uid, newPassword: cleanPw }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json.ok) throw new Error(json.error || "重設密碼失敗");
    } else {
      const users = readJson(LOCAL_USERS_KEY, {});
      Object.values(users).forEach((u) => { if (u?.profile?.uid === uid) u.password = cleanPw; });
      writeJson(LOCAL_USERS_KEY, users);
    }
    toast(`🔑 已重設「${st.displayName}」的密碼`);
  } catch (err) {
    toast(err?.message || "重設密碼失敗");
  }
}

async function setUserRole(uid, role, assignedClasses, assignedStudentUids) {
  if (!backendOnline) { toast("需要後端連線"); return; }
  try {
    const resp = await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "admin_set_role", uid, role, assignedClasses, assignedStudentUids }),
    });
    const j = await resp.json().catch(() => ({}));
    if (!resp.ok || !j.ok) throw new Error(j.error || "更新角色失敗");
    toast(role === "teacher" ? "✅ 已更新教師與班級指派" : "已降回學生身分");
    await loadStudents();
  } catch (err) {
    toast(err?.message || "更新角色失敗");
  }
}

// === Mail Moderation ===
function renderMailList() {
  const box = $("admMailList");
  if (!box) return;
  const q = String($("admMailSearch")?.value || "").trim().toLowerCase();
  const cls = $("admMailClassFilter")?.value || "all";
  const filtered = allMail.filter((m) => {
    if (mailFlaggedOnly && !m.flagged) return false;
    if (mailHideNotices && m.isNotice) return false;
    if (cls !== "all" && normClass(m.fromClass) !== normClass(cls) && normClass(m.toClass) !== normClass(cls)) return false;
    if (!q) return true;
    return String(m.fromName || "").toLowerCase().includes(q)
      || String(m.toName || "").toLowerCase().includes(q)
      || String(m.message || "").toLowerCase().includes(q);
  });
  const flagCnt = allMail.filter((m) => m.flagged).length;
  if ($("admMailCountMeta")) {
    $("admMailCountMeta").textContent = `顯示 ${filtered.length} / 共 ${allMail.length} 封${flagCnt ? `（⚠️ 警示 ${flagCnt} 封）` : ""}`;
  }
  if (!filtered.length) {
    box.innerHTML = `<div class="muted" style="text-align:center; padding:28px;">目前沒有符合條件的郵局訊息</div>`;
    return;
  }
  box.innerHTML = filtered.map((m) => {
    const canDel = staffRole === "admin" || m.flagged;
    return `
      <div class="adm-mail-card ${m.flagged ? "is-flagged" : ""} ${m.isNotice ? "is-notice" : ""}">
        <div class="adm-mail-head">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <strong>${esc(m.fromName)}</strong>
            ${m.fromClass ? `<span class="badge">${esc(m.fromClass)}</span>` : ""}
            <span class="muted">→</span>
            <strong>${esc(m.toName)}</strong>
            ${m.toClass ? `<span class="badge">${esc(m.toClass)}</span>` : ""}
            ${m.isNotice ? `<span class="badge badge-blue">官方公告</span>` : ""}
            ${m.flagged ? `<span class="badge badge-err">⚠️ 疑似不雅</span>` : ""}
            <span class="badge" style="opacity:.78;">${m.read ? "已讀" : "未讀"}</span>
          </div>
          <div style="display:flex; align-items:center; gap:6px; margin-left:auto; flex-wrap:wrap;">
            <span class="muted" style="font-size:0.78rem;">${esc(formatDateTime(m.createdAt))}</span>
            ${!m.isNotice && m.fromUid && /^u_[a-f0-9]{16}$/.test(m.fromUid) ? `<button type="button" class="btn btn-outline btn-sm" data-reply-mail="${esc(m.fromUid)}">回覆</button>` : ""}
            ${canDel ? `<button type="button" class="btn btn-danger btn-sm" data-del-mail="${esc(m.boxUid)}|${esc(m.id)}">刪除</button>` : ""}
          </div>
        </div>
        <div class="adm-mail-body">${esc(m.message)}</div>
      </div>
    `;
  }).join("");

  box.querySelectorAll("[data-reply-mail]").forEach((btn) => {
    btn.addEventListener("click", () => openNoticeModal([btn.getAttribute("data-reply-mail")]));
  });
  box.querySelectorAll("[data-del-mail]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const [boxUid, mailId] = String(btn.getAttribute("data-del-mail") || "").split("|");
      if (!boxUid || !mailId || !confirm("確定刪除此封信件？")) return;
      try {
        const r = await fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ action: "admin_delete_mail", boxUid, mailId }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.error || "刪除失敗");
        allMail = allMail.filter((x) => !(x.boxUid === boxUid && x.id === mailId));
        syncMailBadge();
        renderMailList();
        toast("🗑️ 已刪除該封信件");
      } catch (err) {
        toast(err?.message || "刪除失敗");
      }
    });
  });
}

function openNoticeModal(uids = null) {
  noticePresetUids = Array.isArray(uids) && uids.length ? uids : null;
  const sel = $("noticeClassSelect");
  if (sel) {
    if (noticePresetUids) {
      sel.innerHTML = `<option value="__UIDS__">已選取的 ${noticePresetUids.length} 位學生</option>`;
    } else {
      const classes = getAllDetectedClasses();
      const curCls = $("admFilterClass")?.value || "all";
      sel.innerHTML = `<option value="ALL">${staffRole === "teacher" ? "全部所管學生" : "全校已核准學生"}</option>`
        + classes.map((c) => `<option value="${esc(c)}">${esc(c)} 班</option>`).join("");
      if (curCls !== "all" && classes.includes(curCls)) sel.value = curCls;
    }
  }
  if ($("noticeMsgInput")) $("noticeMsgInput").value = "";
  if ($("noticeCharCount")) $("noticeCharCount").textContent = "0";
  $("noticeModal")?.classList.remove("hidden");
}

// === Teachers & Class Overview ===
function renderTeachersPane() {
  const listEl = $("admTeachersList");
  const clsGrid = $("admClassOverviewGrid");
  const classes = getAllDetectedClasses();
  const teachers = staffRole === "admin"
    ? allStudents.filter((u) => u.role === "teacher")
    : (staffProfile ? [staffProfile] : []);

  if (listEl) {
    if (!teachers.length) {
      listEl.innerHTML = `<div class="muted" style="padding:16px;">目前尚未建立教師帳號。可在右側表單新增，或在「學生與核准」將帳號設為教師。</div>`;
    } else {
      listEl.innerHTML = teachers.map((t) => {
        const tCls = new Set((Array.isArray(t.assignedClasses) ? t.assignedClasses : []).map(normClass));
        const tUids = Array.isArray(t.assignedStudentUids) ? t.assignedStudentUids : [];
        const chips = staffRole === "admin"
          ? classes.map((c) => `<label class="sb-cls-chip"><input type="checkbox" data-t-cls="${esc(t.uid)}" value="${esc(c)}" ${tCls.has(c) ? "checked" : ""} /><span>${esc(c)}</span></label>`).join("")
          : ([...tCls].map((c) => `<span class="badge badge-blue">${esc(c)} 班</span>`).join("") || `<span class="muted">無整班指派</span>`);
        return `
          <div class="adm-teacher-card" data-teacher-uid="${esc(t.uid)}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <div>
                <strong>${esc(t.displayName || "教師")}</strong>
                ${t.email ? `<span class="muted" style="font-size:0.82rem; margin-left:6px;">(${esc(t.email)})</span>` : ""}
                <span class="badge badge-blue" style="margin-left:6px;">個別指派 ${tUids.length} 人</span>
              </div>
              ${staffRole === "admin" ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-outline btn-sm" data-ta-students="${esc(t.uid)}">👤 個別學生</button>
                <button type="button" class="btn btn-outline btn-sm" data-reset-pw="${esc(t.uid)}">🔑 改密碼</button>
                <button type="button" class="btn btn-primary btn-sm" data-save-teacher="${esc(t.uid)}">💾 儲存班級</button>
                <button type="button" class="btn btn-danger btn-sm" data-demote="${esc(t.uid)}">降回學生</button>
              </div>` : ""}
            </div>
            <div class="sb-class-chips">${chips}</div>
          </div>
        `;
      }).join("");

      listEl.querySelectorAll("[data-save-teacher]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const uid = btn.getAttribute("data-save-teacher");
          const t = allStudents.find((x) => x.uid === uid);
          const picked = [...listEl.querySelectorAll(`[data-t-cls="${CSS.escape(uid)}"]:checked`)].map((x) => x.value);
          await setUserRole(uid, "teacher", picked, t?.assignedStudentUids || []);
        });
      });
      listEl.querySelectorAll("[data-ta-students]").forEach((btn) => btn.addEventListener("click", () => openTeacherAssignModal(btn.getAttribute("data-ta-students"))));
      listEl.querySelectorAll("[data-reset-pw]").forEach((btn) => btn.addEventListener("click", () => resetPasswordFor(btn.getAttribute("data-reset-pw"))));
      listEl.querySelectorAll("[data-demote]").forEach((btn) => {
        btn.addEventListener("click", async () => { if (confirm("確定降回學生身分？")) await setUserRole(btn.getAttribute("data-demote"), "student", [], []); });
      });
    }
  }

  if (clsGrid) {
    const stuOnly = allStudents.filter((u) => (u.role || "student") === "student" && u.status === "approved" && !u.hideFromPublic);
    clsGrid.innerHTML = classes.map((c) => {
      const members = stuOnly.filter((s) => normClass(s.className) === c);
      const practiced = members.filter((u) => Number(u.totalRounds || 0) > 0 || Number(u.bestCpm || 0) > 0);
      const avgCpm = practiced.length ? Math.round(practiced.reduce((s, u) => s + (Number(u.bestCpm) || 0), 0) / practiced.length) : 0;
      const avgAcc = practiced.length ? Math.round(practiced.reduce((s, u) => s + Number(u.avgAccuracy ?? 100), 0) / practiced.length) : null;
      const tNames = teachers.filter((t) => (t.assignedClasses || []).map(normClass).includes(c)).map((t) => t.displayName);
      return `
        <div class="adm-class-tile">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong>${esc(c)} 班</strong>
            <span class="badge">${members.length} 人</span>
          </div>
          <div class="muted" style="font-size:0.82rem;">已練習 ${practiced.length} 人 · ${avgCpm} 字/分${avgAcc !== null ? ` · ${avgAcc}%` : ""}</div>
          <div class="muted" style="font-size:0.8rem;">教師：${tNames.length ? esc(tNames.join("、")) : "尚未指派"}</div>
          <div style="display:flex; gap:6px; margin-top:4px;">
            <button type="button" class="btn btn-outline btn-sm" data-cls-rep="${esc(c)}">📊 班級分析</button>
          </div>
        </div>
      `;
    }).join("") || `<div class="muted">目前尚無班級資料</div>`;
    clsGrid.querySelectorAll("[data-cls-rep]").forEach((btn) => {
      btn.addEventListener("click", () => {
        reportScope = "class";
        switchTab("reports");
        populateReportSelectors();
        if ($("repClassSelect")) $("repClassSelect").value = btn.getAttribute("data-cls-rep");
        syncReportScopeUi();
        loadCachedReportOnly();
      });
    });
  }
}

function openTeacherAssignModal(uid) {
  taEditingUid = uid;
  const teacher = allStudents.find((x) => x.uid === uid);
  if (!teacher) return;
  $("taModalTitle").textContent = `指派個別學生給「${teacher.displayName}」`;
  if ($("taStudentSearch")) $("taStudentSearch").value = "";
  renderTaPicker(teacher, "");
  $("teacherAssignModal")?.classList.remove("hidden");
}

function renderTaPicker(teacher, query) {
  const box = $("taStudentPicker");
  if (!box) return;
  const q = String(query || "").trim().toLowerCase();
  const picked = new Set(Array.isArray(teacher.assignedStudentUids) ? teacher.assignedStudentUids : []);
  const students = allStudents
    .filter((u) => (u.role || "student") === "student")
    .filter((u) => !q || String(u.displayName || "").toLowerCase().includes(q) || String(u.className || "").toLowerCase().includes(q) || String(u.email || "").toLowerCase().includes(q))
    .slice(0, 200);
  box.innerHTML = students.map((u) => `
    <label class="sb-cls-chip">
      <input type="checkbox" data-ta-chk value="${esc(u.uid)}" ${picked.has(u.uid) ? "checked" : ""} />
      <span>${esc(u.className ? `[${u.className}] ` : "")}${esc(u.displayName || u.email)}</span>
    </label>
  `).join("") || `<span class="muted">找不到學生</span>`;
}

// === Adaptive AI Reports (會考網風格) ===
function populateReportSelectors() {
  populateClassDropdowns();
  const stuSel = $("repStudentSelect");
  if (stuSel) {
    const prev = stuSel.value;
    const students = allStudents
      .filter((u) => (u.role || "student") === "student" && u.status !== "rejected")
      .sort((a, b) => String(a.className || "zzz").localeCompare(String(b.className || "zzz"), "zh-Hant", { numeric: true }) || (b.xp || 0) - (a.xp || 0));
    stuSel.innerHTML = students.map((u) => `<option value="${esc(u.uid)}">${esc(u.className ? `[${u.className}] ` : "")}${esc(u.displayName || u.email)}</option>`).join("");
    if (prev && students.some((u) => u.uid === prev)) stuSel.value = prev;
  }
  syncReportScopeUi();
}

function syncReportScopeUi() {
  document.querySelectorAll("[data-rep-scope]").forEach((b) => {
    b.classList.toggle("is-active", b.getAttribute("data-rep-scope") === reportScope);
  });
  $("repClassSelect")?.classList.toggle("hidden", reportScope !== "class");
  $("repStudentSelect")?.classList.toggle("hidden", reportScope !== "student");
}

function currentReportKey() {
  if (reportScope === "student") {
    const uid = $("repStudentSelect")?.value || "";
    return uid ? `stu_${uid}` : "";
  }
  const raw = String($("repClassSelect")?.value || "all").trim();
  const cls = raw.toUpperCase() === "ALL" ? "ALL" : normClass(raw);
  if (cls === "ALL") return staffRole === "teacher" ? `cls_T_${staffProfile?.uid || ""}` : "cls_ALL";
  return `cls_${cls}`;
}

async function loadCachedReportOnly() {
  const key = currentReportKey();
  const bodyEl = $("admReportBody");
  currentReport = null;
  if (!key || !backendOnline) {
    if (bodyEl) bodyEl.innerHTML = `<div class="muted" style="text-align:center; padding:34px 12px;">選擇班級或學生後，點擊「✨ 產生／更新 AI 分析報告」。</div>`;
    return;
  }
  if (bodyEl) bodyEl.innerHTML = `<div class="muted" style="text-align:center; padding:28px;">檢查已存報告中…</div>`;
  try {
    const r = await fetch(`/api/admin-ai-report?key=${encodeURIComponent(key)}`, { credentials: "same-origin" });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok && j.report) {
      currentReport = j.report;
      renderReport(j.report);
      return;
    }
  } catch {}
  if (bodyEl) bodyEl.innerHTML = `<div class="muted" style="text-align:center; padding:34px 12px;">尚無此對象的快取報告，請點擊上方「✨ 產生／更新 AI 分析報告」。</div>`;
}

async function generateAiReport() {
  const bodyEl = $("admReportBody");
  const btn = $("btnGenerateAiReport");
  if (!backendOnline) { toast("需連線後端才能產生 AI 分析報告"); return; }
  const payload = reportScope === "student"
    ? { scope: "student", uid: $("repStudentSelect")?.value || "" }
    : { scope: "class", className: ($("repClassSelect")?.value || "ALL") };
  if (reportScope === "student" && !payload.uid) { toast("請先選擇學生"); return; }
  currentReport = null;
  if (btn) { btn.disabled = true; btn.textContent = "⏳ AI 分析中…"; }
  if (bodyEl) bodyEl.innerHTML = `<div class="muted" style="text-align:center; padding:36px;">✨ 正在彙整學習歷程並調用 AI 產生適性化分析報告，請稍候約 2～5 秒…</div>`;
  try {
    const r = await fetch("/api/admin-ai-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(payload),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok || !j.report) throw new Error(j.error || "報告產生失敗");
    currentReport = j.report;
    renderReport(j.report);
    toast(j.report.aiUsed ? "✨ 已完成 AI 適性化分析報告！" : "ℹ️ AI 暫時繁忙，已產生數據結構化報告");
  } catch (err) {
    if (bodyEl) bodyEl.innerHTML = `<div class="badge badge-err" style="padding:10px 14px;">${esc(err?.message || "產生報告失敗")}</div>`;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "✨ 產生／更新 AI 分析報告"; }
  }
}

function renderReport(rep) {
  const bodyEl = $("admReportBody");
  if (!bodyEl || !rep) return;
  const a = rep.analysis || {};
  const m = rep.metrics || {};
  const isCls = rep.scope === "class";
  const ul = (arr) => (Array.isArray(arr) && arr.length) ? `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="muted">尚無資料</p>`;

  let statsHtml = "";
  let extraHtml = "";
  if (isCls) {
    const total = Math.max(1, Number(m.studentCount || 0));
    const sb = m.scoreBands || { high: 0, mid: 0, low: 0, untested: 0 };
    const pct = (v) => Math.round((Number(v || 0) / total) * 100);
    const riskUids = (m.atRisk || []).map((r) => r.uid).filter(Boolean);
    statsHtml = `
      <div class="adm-kpi-strip" style="margin-bottom:14px;">
        <div class="adm-kpi-box"><span class="k-lbl">分析人數（已練習）</span><span class="k-val">${m.studentCount || 0}（${m.practicedCount ?? 0}）</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">平均綜合分</span><span class="k-val">${m.avgScore ?? "—"} 分</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">最佳中打 / 常態</span><span class="k-val">${m.avgCpm || 0} / ${m.avgRealCpm ?? "—"}</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">平均正確率</span><span class="k-val">${m.avgAccuracy ?? "—"}%</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">平均獨立率</span><span class="k-val">${m.avgIndependentRate ?? "—"}%</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">中/英回合均數</span><span class="k-val">${m.zhAvgRounds || 0} / ${m.enAvgRounds || 0}</span></div>
      </div>
    `;
    extraHtml = `
      <div class="adm-report-grid">
        <div class="adm-r-card">
          <h4>📊 班級成績區間分佈</h4>
          <div class="adm-bar-row"><span>A (90分+)</span><div class="adm-bar-track"><div class="adm-bar-fill is-high" style="width:${pct(sb.high)}%"></div></div><strong>${sb.high} 人</strong></div>
          <div class="adm-bar-row"><span>B (80-89)</span><div class="adm-bar-track"><div class="adm-bar-fill is-mid" style="width:${pct(sb.mid)}%"></div></div><strong>${sb.mid} 人</strong></div>
          <div class="adm-bar-row"><span>待加強(&lt;80)</span><div class="adm-bar-track"><div class="adm-bar-fill is-low" style="width:${pct(sb.low)}%"></div></div><strong>${sb.low} 人</strong></div>
          <div class="adm-bar-row"><span>尚未練習</span><div class="adm-bar-track"><div class="adm-bar-fill is-untested" style="width:${pct(sb.untested)}%"></div></div><strong>${sb.untested || 0} 人</strong></div>
        </div>
        <div class="adm-r-card">
          <h4>🔥 全班常錯字熱點 Top 10</h4>
          <div class="adm-weak-chips">
            ${(m.topWeakChars || []).map((w) => `<span class="adm-weak-chip">${esc(w.ch)} <small>×${w.cnt}</small></span>`).join("") || `<span class="muted">目前無顯著錯字紀錄</span>`}
          </div>
          <p class="muted" style="font-size:0.8rem; margin-top:4px;">平均每人建置 ${m.avgBuildings ?? 0} 棟知識城鎮建築 · 近 3 日活躍 ${m.activeLast3Days || 0} 人</p>
        </div>
      </div>
      ${(m.topPerformers || []).length ? `
        <div class="adm-r-card is-good" style="margin-bottom:14px;">
          <h4>🌟 標竿小老師 Top 5</h4>
          <div class="adm-weak-chips">
            ${m.topPerformers.map((t, i) => `<span class="badge" style="padding:5px 10px;">${i + 1}. ${esc(t.displayName)}（${t.totalScore ?? "—"}分 / ${t.bestCpm}字/分）</span>`).join("")}
          </div>
        </div>` : ""}
      ${(m.atRisk || []).length ? `
        <div class="adm-r-card is-warn" style="margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <h4>🚨 優先關懷學生名單（共 ${m.atRisk.length} 人）</h4>
            <button type="button" class="btn btn-primary btn-sm adm-no-print" id="btnNoticeAtRisk" data-risk-uids="${esc(riskUids.join(","))}">📨 一鍵寄關懷信</button>
          </div>
          <div style="display:grid; gap:6px;">
            ${m.atRisk.map((r) => `
              <div class="adm-risk-row">
                <span><strong>${esc(r.displayName)}</strong> <span class="muted">${esc(r.className)}${r.seatNo ? ` ${esc(r.seatNo)}號` : ""} · ${r.avgAccuracy !== null ? `正確率 ${r.avgAccuracy}%` : "未練習"} · 獨立 ${r.independentRate ?? "—"}%</span></span>
                <span style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  ${r.riskFlags.map((f) => `<span class="badge badge-err">${esc(f)}</span>`).join("")}
                  <button type="button" class="btn btn-outline btn-sm adm-no-print" data-jump-stu="${esc(r.uid)}">個人報告</button>
                </span>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}
    `;
  } else {
    const scoreLbl = m.totalScore !== null ? `${m.totalScore} 分` : (m.zhScore !== null ? `中 ${m.zhScore}` : (m.enScore !== null ? `英 ${m.enScore}` : "—"));
    statsHtml = `
      <div class="adm-kpi-strip" style="margin-bottom:14px;">
        <div class="adm-kpi-box"><span class="k-lbl">評分（中 ${m.zhScore ?? "—"} / 英 ${m.enScore ?? "—"}）</span><span class="k-val">${scoreLbl}</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">中打最佳 / 常態</span><span class="k-val">${m.bestCpm || 0} / ${m.realAvgCpm ?? "—"}</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">英打最佳 / 正確率</span><span class="k-val">${m.bestWpm || 0} / ${m.avgAccuracy ?? "—"}%</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">獨立率（共 ${m.totalAns || 0} 題）</span><span class="k-val">${m.independentRate ?? "—"}%</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">知識城鎮（分鎮/建築）</span><span class="k-val">${m.district?.unlockedDistricts || 1} 鎮 / ${m.district?.totalBuildings || 0} 棟</span></div>
      </div>
    `;
    extraHtml = `
      <div class="adm-report-grid">
        <div class="adm-r-card">
          <h4>🎯 個人常錯字元 Top 8</h4>
          <div class="adm-weak-chips">
            ${(m.weakChars || []).map((w) => `<span class="adm-weak-chip">${esc(w.ch)} <small>×${w.cnt}</small></span>`).join("") || `<span class="muted">表現穩定，無明顯常錯字！</span>`}
          </div>
        </div>
        <div class="adm-r-card">
          <h4>🏘️ 學習投入與城鎮進度</h4>
          <ul>
            <li>中打 ${m.zhRounds || 0} 回合 · 英打 ${m.enRounds || 0} 回合 · 英文表達 ${m.enExpressHits || 0} 次</li>
            <li>最高連擊 ${m.maxCombo || 0} · 連續登入 ${m.streakDays || 0} 天 · 繁榮度 ${m.district?.prosperity || 0}</li>
          </ul>
        </div>
      </div>
    `;
  }

  bodyEl.innerHTML = `
    <div class="adm-report-hero">
      <div class="adm-report-meta">
        <span>${isCls ? "🏫 班級適性化診斷報告" : "👤 個人適性化診斷報告"}</span>
        <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">${rep.aiUsed ? `✨ AI 生成（${esc(rep.provider || "LLM")}）` : "📊 數據結構化分析"}</span>
        <span>更新：${esc(formatDateTime(Date.parse(rep.updatedAt || "")))}</span>
      </div>
      <h3>${esc(rep.label || "學習分析報告")}</h3>
      <p style="margin:0; font-size:0.95rem; line-height:1.65;">${esc(a.overall_summary || "")}</p>
    </div>
    ${statsHtml}
    <div class="adm-report-grid">
      <div class="adm-r-card is-good"><h4>💪 優勢強項</h4>${ul(a.strengths)}</div>
      <div class="adm-r-card is-warn"><h4>⚠️ 待加強弱項</h4>${ul(a.weaknesses)}</div>
      <div class="adm-r-card is-focus"><h4>🎯 優先補強焦點</h4>${ul(a.focus_areas)}</div>
      <div class="adm-r-card is-plan"><h4>🗓️ 下週行動處方</h4><p>${esc(a.action_plan || "")}</p></div>
    </div>
    ${extraHtml}
    <div class="adm-report-grid">
      <div class="adm-r-card"><h4>👩‍🏫 給教師／家長的教學建議</h4>${ul(a.teacher_tips)}</div>
      <div class="adm-r-card"><h4>🧩 分組練習與個別化建議</h4>${ul(a.grouping_suggestions)}</div>
    </div>
  `;

  bodyEl.querySelector("#btnNoticeAtRisk")?.addEventListener("click", (e) => {
    const uids = String(e.currentTarget.getAttribute("data-risk-uids") || "").split(",").filter(Boolean);
    if (uids.length) openNoticeModal(uids);
  });
  bodyEl.querySelectorAll("[data-jump-stu]").forEach((btn) => {
    btn.addEventListener("click", () => {
      reportScope = "student";
      syncReportScopeUi();
      if ($("repStudentSelect")) $("repStudentSelect").value = btn.getAttribute("data-jump-stu");
      loadCachedReportOnly();
    });
  });
}

function downloadReportHtml() {
  if (!currentReport) { toast("請先產生報告"); return; }
  const dateStr = new Date().toISOString().slice(0, 10);
  const html = `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="UTF-8"><title>${esc(currentReport.label)} - 適性化分析報告 (${dateStr})</title><style>
    @page{size:A4;margin:12mm}*{box-sizing:border-box}
    body{font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;max-width:960px;margin:20px auto;padding:0 16px;color:#2e3440;line-height:1.6}
    h3,h4{margin:0 0 8px;color:#21574c}ul{margin:0;padding-left:20px}p{margin:0}
    .adm-report-hero{background:#2d6a5e;color:#fff;padding:18px;border-radius:14px;margin-bottom:14px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .adm-report-hero h3{color:#fff;font-size:1.25rem}.adm-report-meta{display:flex;flex-wrap:wrap;gap:8px;font-size:.82rem;opacity:.92;margin-bottom:6px}
    .adm-kpi-strip,.adm-report-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px}
    .adm-kpi-box{border:1px solid #d7d0c0;border-radius:10px;padding:10px;display:flex;flex-direction:column;break-inside:avoid}
    .adm-kpi-box .k-lbl{font-size:.78rem;color:#6c655d}.adm-kpi-box .k-val{font-size:1.2rem;font-weight:800;color:#21574c}
    .adm-r-card{border:1px solid #d7d0c0;border-radius:12px;padding:12px 14px;break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .adm-r-card.is-good{border-left:4px solid #1f8a5b}.adm-r-card.is-warn{border-left:4px solid #d97706}.adm-r-card.is-focus{border-left:4px solid #2563eb}.adm-r-card.is-plan{border-left:4px solid #3d7a6e}
    .adm-weak-chips{display:flex;flex-wrap:wrap;gap:6px}
    .adm-weak-chip{display:inline-block;padding:3px 9px;border-radius:999px;background:#fff2ee;border:1px solid #f5b7a7;color:#a93226;font-weight:700;font-size:.84rem;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .adm-risk-row{display:flex;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:9px;background:#f9f5ec;border:1px solid #e2dac9;margin-bottom:6px;flex-wrap:wrap;break-inside:avoid}
    .badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.76rem;font-weight:700;background:#e6f2ee;color:#21574c;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .badge-err{background:#fdecea;color:#a93b3b}
    .adm-bar-row{display:grid;grid-template-columns:96px 1fr 56px;gap:8px;align-items:center;margin:5px 0;font-size:.85rem}
    .adm-bar-track{height:10px;background:#ece5d5;border-radius:99px;overflow:hidden}.adm-bar-fill{height:100%;border-radius:99px;background:#3d7a6e;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .adm-bar-fill.is-high{background:#16a34a}.adm-bar-fill.is-mid{background:#d97706}.adm-bar-fill.is-low{background:#dc2626}.adm-bar-fill.is-untested{background:#94a3b8}
    .adm-no-print{display:none!important}.muted{color:#6c655d;font-size:.85rem}
    footer{margin-top:20px;padding-top:10px;border-top:1px solid #e2dac9;font-size:.78rem;color:#6c655d;text-align:center}
  </style></head><body>${$("admReportBody").innerHTML}<footer>紙雕小鎮：打字物語 ・ 適性化分析報告匯出日期：${dateStr}</footer></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `紙雕小鎮_適性化報告_${currentReport.label.replace(/[^\w\u4e00-\u9fa5]/g, "_")}_${dateStr}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// === Status / Delete / Save / Settings / CSV / JSON ===
async function applyStatus(uids, status) {
  if (!uids.length) return;
  try {
    if (backendOnline) {
      const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_batch_status", uids, status }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "更新狀態失敗");
    } else {
      const users = readJson(LOCAL_USERS_KEY, {});
      Object.values(users).forEach((u) => { if (uids.includes(u?.profile?.uid)) u.profile.status = status; });
      writeJson(LOCAL_USERS_KEY, users);
    }
    allStudents.forEach((u) => { if (uids.includes(u.uid) && u.role !== "admin") u.status = status; });
    selectedUids.clear();
    renderAll();
    toast(status === "approved" ? `✅ 已核准 ${uids.length} 筆帳號` : `已更新 ${uids.length} 筆帳號狀態`);
  } catch (err) { toast(err?.message || "更新狀態失敗"); }
}

async function deleteUsers(uids) {
  if (!uids.length || !confirm(`確定要刪除這 ${uids.length} 筆帳號嗎？刪除後無法復原。`)) return;
  try {
    if (backendOnline) {
      const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_delete", uids }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "刪除失敗");
    }
    allStudents = allStudents.filter((u) => !uids.includes(u.uid));
    selectedUids.clear();
    renderAll();
    toast(`已刪除 ${uids.length} 筆帳號`);
  } catch (err) { toast(err?.message || "刪除失敗"); }
}

async function saveStudentStats(st) {
  try {
    if (backendOnline) {
      const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_update", uid: st.uid, xp: st.xp, coins: st.coins, energy: st.energy }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "儲存失敗");
      return true;
    }
    const cur = readJson(LOCAL_PROFILE_KEY, null);
    if (cur?.uid === st.uid) writeJson(LOCAL_PROFILE_KEY, { ...cur, xp: st.xp, coins: st.coins, energy: st.energy });
    const users = readJson(LOCAL_USERS_KEY, {});
    Object.values(users).forEach((u) => { if (u?.profile?.uid === st.uid) Object.assign(u.profile, { xp: st.xp, coins: st.coins, energy: st.energy }); });
    writeJson(LOCAL_USERS_KEY, users);
    return true;
  } catch (err) { toast(err?.message || "儲存失敗"); return false; }
}

function exportCsv() {
  const list = getFilteredStudents();
  const peersByCls = new Map();
  for (const s of allStudents) {
    if (s.role === "admin" || s.role === "teacher") continue;
    const k = normClass(s.className);
    if (!peersByCls.has(k)) peersByCls.set(k, []);
    peersByCls.get(k).push(s);
  }
  const header = ["帳號", "姓名", "班級", "座號", "角色", "狀態", "XP", "金幣", "能量", "最佳中打", "最佳英打", "平均正確率", "獨立率%", "常錯字", "中打分數", "英打分數"];
  const rows = list.map((u) => {
    const isStu = (u.role || "student") === "student";
    const peers = peersByCls.get(normClass(u.className)) || [u];
    const zhScore = isStu ? (computeClassTypingScore(u, peers, "zh")?.score ?? "") : "";
    const enScore = isStu ? (computeClassTypingScore(u, peers, "en")?.score ?? "") : "";
    const weak = Object.entries(u.weakChars || {}).sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, 5).map(([c, n]) => `${c}(${n})`).join(" ");
    return [
      u.email || "", u.displayName || "", u.className || "", u.seatNo || "", u.role || "student", u.status || "approved",
      Number(u.xp || 0), Number(u.coins || 0), Number(u.energy ?? 100), Number(u.bestCpm || 0), Number(u.bestWpm || 0),
      Number(u.avgAccuracy ?? 100), getIndRate(u) ?? "", weak, zhScore, enScore,
    ];
  });
  const url = URL.createObjectURL(new Blob(["\uFEFF" + [header, ...rows].map((r) => r.map(safeCsvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `紙雕小鎮_帳號與成績_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function updateSettingsSummaryBadge() {
  const langLabel = townSettings.classLangMode === "en_only" ? "強制英文" : (townSettings.classLangMode === "bilingual" ? "雙語輪替" : "自由選擇");
  const sb = townSettings.sandboxes || {};
  if ($("settingsSummaryBadge")) $("settingsSummaryBadge").textContent = `${langLabel} · ${sb.enabled ? `沙盒啟用（${(sb.groups || []).length} 組）` : "沙盒關閉"}`;
}

function renderSettingsPanel() {
  if (!$("setClassLangMode")) return;
  const draftExtras = new Map();
  document.querySelectorAll("[data-sb-extra]").forEach((inp) => draftExtras.set(inp.getAttribute("data-sb-extra"), inp.value));

  $("setClassLangMode").value = townSettings.classLangMode || "free";
  $("setSandboxEnabled").checked = Boolean(townSettings.sandboxes?.enabled);
  $("setUnassignedMode").value = townSettings.sandboxes?.unassignedMode || "own_class";
  updateSettingsSummaryBadge();

  const allClasses = getAllDetectedClasses();
  const groups = townSettings.sandboxes?.groups || [];
  const assigned = new Set();
  groups.forEach((g) => (g.classes || []).forEach((c) => assigned.add(normClass(c))));
  const unassigned = allClasses.filter((c) => !assigned.has(c));
  if ($("sandboxInfoMeta")) {
    $("sandboxInfoMeta").textContent = allClasses.length
      ? `偵測 ${allClasses.length} 班${unassigned.length ? `（未分組：${unassigned.join("、")}）` : "（全部已分組）"}`
      : "尚未偵測到班級資料";
  }

  const listEl = $("sandboxGroupsList");
  if (!listEl) return;
  if (!groups.length) {
    listEl.innerHTML = `<div class="muted" style="font-size:0.84rem;">尚未建立沙盒群組；可點上方一鍵分組或新增群組。</div>`;
    return;
  }
  listEl.innerHTML = groups.map((g, gi) => {
    const gCls = new Set((g.classes || []).map(normClass));
    const chipsHtml = allClasses.map((cls) => `<label class="sb-cls-chip"><input type="checkbox" data-sb-chk="${gi}" value="${esc(cls)}" ${gCls.has(cls) ? "checked" : ""} /><span>${esc(cls)}</span></label>`).join("");
    return `
      <div class="sb-group-card">
        <div class="sb-group-head">
          <input type="text" class="adm-input" data-sb-name="${gi}" value="${esc(g.name || "")}" placeholder="群組名稱" style="max-width:200px; padding:6px 10px;" />
          <input type="text" class="adm-input" data-sb-extra="${gi}" value="${esc(draftExtras.get(String(gi)) || "")}" placeholder="補班級（逗號分隔）" style="flex:1; min-width:160px; padding:6px 10px; font-size:0.84rem;" />
          <button type="button" class="btn btn-danger btn-sm" data-sb-del="${gi}">刪除</button>
        </div>
        <div class="sb-class-chips">${chipsHtml}</div>
      </div>
    `;
  }).join("");
  listEl.querySelectorAll("[data-sb-name]").forEach((inp) => {
    inp.addEventListener("input", () => { const i = Number(inp.getAttribute("data-sb-name")); if (townSettings.sandboxes.groups[i]) townSettings.sandboxes.groups[i].name = inp.value; });
  });
  listEl.querySelectorAll("[data-sb-chk]").forEach((chk) => {
    chk.addEventListener("change", () => {
      const i = Number(chk.getAttribute("data-sb-chk"));
      const grp = townSettings.sandboxes.groups[i];
      if (!grp) return;
      const set = new Set((grp.classes || []).map(normClass));
      if (chk.checked) set.add(normClass(chk.value)); else set.delete(normClass(chk.value));
      grp.classes = [...set].sort((a, b) => a.localeCompare(b, "zh-Hant", { numeric: true }));
      renderSettingsPanel();
    });
  });
  listEl.querySelectorAll("[data-sb-del]").forEach((btn) => {
    btn.addEventListener("click", () => { townSettings.sandboxes.groups.splice(Number(btn.getAttribute("data-sb-del")), 1); renderSettingsPanel(); });
  });
}

function showWorkspace() {
  $("adminGate").classList.add("hidden");
  $("adminApp").classList.remove("hidden");
  loadStudents();
}

function bindModalDismiss(modalId) {
  const m = $(modalId);
  m?.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); });
}

function bindEvents() {
  fetch("/api/version").then((r) => r.json()).then((j) => { if (j?.sha && $("versionBadge")) $("versionBadge").textContent = `v ${j.sha}`; }).catch(() => {});

  ["noticeModal", "teacherAssignModal", "csvImportModal"].forEach(bindModalDismiss);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      ["noticeModal", "teacherAssignModal", "csvImportModal"].forEach((id) => $(id)?.classList.add("hidden"));
    }
  });

  $("gateForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("gateErr");
    errEl.classList.add("hidden");
    try {
      const resp = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "admin_login", username: $("gateUser").value.trim(), password: $("gatePass").value }),
      });
      const json = await resp.json();
      if (json.ok) { showWorkspace(); return; }
      errEl.textContent = json.error || "帳號或密碼錯誤";
      errEl.classList.remove("hidden");
    } catch {
      errEl.textContent = "無法連線驗證伺服器";
      errEl.classList.remove("hidden");
    }
  });

  $("btnAdminLogout")?.addEventListener("click", async () => {
    await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "logout", scope: "admin" }) }).catch(() => {});
    location.reload();
  });

  document.querySelectorAll("[data-adm-tab]").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.getAttribute("data-adm-tab"))));

  document.querySelectorAll("[data-admin-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.getAttribute("data-admin-filter");
      document.querySelectorAll("[data-admin-filter]").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-selected", String(b === btn)); });
      renderUsersList();
    });
  });

  const searchInp = $("adminUserSearchInput");
  searchInp?.addEventListener("input", () => { $("adminUserSearchClear")?.classList.toggle("hidden", !searchInp.value); renderUsersList(); });
  $("adminUserSearchClear")?.addEventListener("click", () => { searchInp.value = ""; $("adminUserSearchClear").classList.add("hidden"); renderUsersList(); });
  ["admFilterClass", "admFilterRole", "admSortBy"].forEach((id) => $(id)?.addEventListener("change", renderUsersList));
  document.querySelectorAll("[data-quick-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const f = btn.getAttribute("data-quick-filter");
      quickFilter = quickFilter === f ? "" : f;
      document.querySelectorAll("[data-quick-filter]").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-quick-filter") === quickFilter));
      renderUsersList();
    });
  });

  $("adminSelectAllChk")?.addEventListener("change", (e) => {
    const list = getFilteredStudents().filter((u) => u.role !== "admin");
    if (e.target.checked) list.forEach((u) => selectedUids.add(u.uid)); else list.forEach((u) => selectedUids.delete(u.uid));
    renderUsersList();
  });
  $("btnSelectPending")?.addEventListener("click", () => { selectedUids.clear(); allStudents.filter((u) => u.status === "pending").forEach((u) => selectedUids.add(u.uid)); renderUsersList(); });
  $("btnClearSelection")?.addEventListener("click", () => { selectedUids.clear(); renderUsersList(); });

  document.querySelectorAll("[data-batch-op]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const op = btn.getAttribute("data-batch-op");
      const uids = [...selectedUids];
      if (!uids.length) return;
      try {
        if (op === "approve") await applyStatus(uids, "approved");
        else if (op === "reject") await applyStatus(uids, "rejected");
        else if (op === "delete") await deleteUsers(uids);
        else if (op === "notice") openNoticeModal(uids);
        else if (op === "reward") {
          const rawC = window.prompt(`發放金幣給已選的 ${uids.length} 位學生（輸入 0 表示不發金幣）：`, "50");
          if (rawC === null) return;
          const coins = Math.max(0, Math.floor(Number(rawC) || 0));
          const rawE = window.prompt("同時補充能量（0～100，輸入 0 表示不補）：", "20");
          if (rawE === null) return;
          const energy = Math.max(0, Math.min(100, Math.floor(Number(rawE) || 0)));
          const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_batch_reward", uids, coins, energy }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.ok) throw new Error(j.error || "發放失敗");
          toast(`🎁 已發放獎勵給 ${j.updated} 位學生`);
          await loadStudents();
        } else if (op === "class") {
          const cls = window.prompt(`將已選的 ${uids.length} 位學生改到哪個班級？（如 601）：`, "");
          if (cls === null || !cls.trim()) return;
          const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_set_student_class", uids, className: cls.trim() }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.ok) throw new Error(j.error || "改班失敗");
          toast(`🏫 已更新 ${j.count} 位學生班級`);
          await loadStudents();
        }
      } catch (err) { toast(err?.message || "操作失敗"); }
    });
  });

  $("btnRefreshAdmin")?.addEventListener("click", () => { loadStudents(); if (currentTab === "mail") loadMail(); });
  $("btnExportCsv")?.addEventListener("click", exportCsv);
  $("btnRefillAllEnergy")?.addEventListener("click", async () => {
    try {
      if (backendOnline) {
        const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_refill_all" }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.error || "補滿能量失敗");
        await loadStudents();
      } else {
        allStudents.forEach((s) => { s.energy = 100; });
        renderUsersList();
      }
      toast("⚡ 已補滿所管學生能量！");
    } catch (err) { toast(err?.message || "補滿能量失敗"); }
  });

  // Mail controls
  $("btnReloadMail")?.addEventListener("click", loadMail);
  $("admMailSearch")?.addEventListener("input", renderMailList);
  $("admMailClassFilter")?.addEventListener("change", renderMailList);
  $("btnMailFlaggedOnly")?.addEventListener("click", (e) => { mailFlaggedOnly = !mailFlaggedOnly; e.currentTarget.classList.toggle("is-active", mailFlaggedOnly); renderMailList(); });
  $("btnMailHideNotices")?.addEventListener("click", (e) => { mailHideNotices = !mailHideNotices; e.currentTarget.classList.toggle("is-active", mailHideNotices); renderMailList(); });
  $("btnOpenNoticeModal")?.addEventListener("click", () => openNoticeModal(null));
  $("btnMailNewNotice")?.addEventListener("click", () => openNoticeModal(null));
  $("btnCloseNoticeModal")?.addEventListener("click", () => $("noticeModal")?.classList.add("hidden"));
  $("btnCancelNotice")?.addEventListener("click", () => $("noticeModal")?.classList.add("hidden"));
  $("noticeMsgInput")?.addEventListener("input", (e) => { if ($("noticeCharCount")) $("noticeCharCount").textContent = String(e.target.value.length); });
  document.querySelectorAll("[data-notice-tpl]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inp = $("noticeMsgInput");
      if (inp) { inp.value = btn.getAttribute("data-notice-tpl") || ""; if ($("noticeCharCount")) $("noticeCharCount").textContent = String(inp.value.length); inp.focus(); }
    });
  });
  $("btnSendNoticeConfirm")?.addEventListener("click", async () => {
    const btn = $("btnSendNoticeConfirm");
    const message = String($("noticeMsgInput")?.value || "").trim();
    if (!message) { toast("請先輸入訊息內容"); return; }
    btn.disabled = true;
    try {
      const selVal = $("noticeClassSelect")?.value || "ALL";
      const body = noticePresetUids
        ? { action: "admin_send_notice", uids: noticePresetUids, message }
        : { action: "admin_send_notice", className: selVal, message };
      const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "發送失敗");
      $("noticeModal")?.classList.add("hidden");
      toast(`📨 已發送給 ${j.sent} 位學生！`);
      if (currentTab === "mail") loadMail();
    } catch (err) { toast(err?.message || "發送失敗"); }
    finally { btn.disabled = false; }
  });

  // Teachers
  $("createTeacherForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const picked = [...document.querySelectorAll("[data-nt-cls]:checked")].map((x) => x.value);
      const extra = String($("newTeacherExtraCls")?.value || "").split(/[,，\s]+/).map(normClass).filter(Boolean);
      const assignedClasses = [...new Set([...picked, ...extra])];
      const r = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "admin_create_teacher",
          username: $("newTeacherUser").value.trim(),
          displayName: $("newTeacherName").value.trim(),
          password: $("newTeacherPass").value,
          assignedClasses,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "建立失敗");
      $("createTeacherForm").reset();
      toast("✅ 已建立教師帳號並指派班級！");
      await loadStudents();
    } catch (err) { toast(err?.message || "建立失敗"); }
  });
  $("btnCloseTaModal")?.addEventListener("click", () => $("teacherAssignModal")?.classList.add("hidden"));
  $("btnCancelTaModal")?.addEventListener("click", () => $("teacherAssignModal")?.classList.add("hidden"));
  $("taStudentSearch")?.addEventListener("input", () => { const t = allStudents.find((x) => x.uid === taEditingUid); if (t) renderTaPicker(t, $("taStudentSearch").value); });
  $("btnSaveTaModal")?.addEventListener("click", async () => {
    const t = allStudents.find((x) => x.uid === taEditingUid);
    if (!t) return;
    const uids = [...document.querySelectorAll("[data-ta-chk]:checked")].map((x) => x.value);
    await setUserRole(t.uid, "teacher", t.assignedClasses || [], uids);
    $("teacherAssignModal")?.classList.add("hidden");
  });

  // Reports
  document.querySelectorAll("[data-rep-scope]").forEach((btn) => {
    btn.addEventListener("click", () => {
      reportScope = btn.getAttribute("data-rep-scope");
      syncReportScopeUi();
      loadCachedReportOnly();
    });
  });
  $("repClassSelect")?.addEventListener("change", loadCachedReportOnly);
  $("repStudentSelect")?.addEventListener("change", loadCachedReportOnly);
  $("btnGenerateAiReport")?.addEventListener("click", generateAiReport);
  $("btnPrintReport")?.addEventListener("click", () => window.print());
  $("btnDownloadReportHtml")?.addEventListener("click", downloadReportHtml);

  // Settings / Sandbox
  $("setClassLangMode")?.addEventListener("change", (e) => { townSettings.classLangMode = e.target.value; updateSettingsSummaryBadge(); });
  $("setSandboxEnabled")?.addEventListener("change", (e) => { townSettings.sandboxes.enabled = e.target.checked; updateSettingsSummaryBadge(); });
  $("setUnassignedMode")?.addEventListener("change", (e) => { townSettings.sandboxes.unassignedMode = e.target.value; });
  $("btnSandboxPresetGrade")?.addEventListener("click", () => {
    const byGrade = new Map();
    const zhNum = { 1: "一", 2: "二", 3: "三", 4: "四", 5: "五", 6: "六", 7: "七", 8: "八", 9: "九" };
    for (const cls of getAllDetectedClasses()) { const k = (cls.match(/^(\d)/) || [])[1] || "其他"; if (!byGrade.has(k)) byGrade.set(k, []); byGrade.get(k).push(cls); }
    townSettings.sandboxes.groups = [...byGrade.entries()].map(([g, list], i) => ({ id: `grade_${g}_${i}`, name: zhNum[g] ? `${zhNum[g]}年級` : `${g}組`, classes: list }));
    townSettings.sandboxes.enabled = true;
    renderSettingsPanel();
  });
  $("btnSandboxPresetClass")?.addEventListener("click", () => {
    townSettings.sandboxes.groups = getAllDetectedClasses().map((cls, i) => ({ id: `cls_${i + 1}`, name: `${cls} 獨立班`, classes: [cls] }));
    townSettings.sandboxes.enabled = true;
    renderSettingsPanel();
  });
  $("btnSandboxAddGroup")?.addEventListener("click", () => {
    const n = (townSettings.sandboxes.groups || []).length + 1;
    townSettings.sandboxes.groups.push({ id: `sb_${Date.now().toString(36)}_${n}`, name: `自訂群組 ${n}`, classes: [] });
    renderSettingsPanel();
  });
  $("btnSaveTownSettings")?.addEventListener("click", async () => {
    document.querySelectorAll("[data-sb-extra]").forEach((inp) => {
      const grp = townSettings.sandboxes.groups[Number(inp.getAttribute("data-sb-extra"))];
      if (!grp) return;
      const extras = String(inp.value || "").split(/[,，\s]+/).map(normClass).filter(Boolean);
      if (extras.length) { grp.classes = [...new Set([...(grp.classes || []), ...extras])]; inp.value = ""; }
    });
    try {
      if (backendOnline) {
        const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_save_settings", settings: townSettings }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.error || "儲存失敗");
        townSettings = j.settings;
      } else {
        writeJson(LOCAL_SETTINGS_KEY, townSettings);
      }
      renderSettingsPanel();
      toast("✅ 課堂語言與沙盒設定已儲存！");
    } catch (err) { toast(err?.message || "儲存失敗"); }
  });

  if (window.self !== window.top) {
    document.querySelectorAll('a[href="index.html"]').forEach((a) => {
      a.addEventListener("click", (e) => { e.preventDefault(); window.parent.postMessage({ type: "tt_close_admin_modal" }, window.location.origin); });
    });
  }
  document.addEventListener("click", () => {
    document.querySelectorAll("[data-more-menu]").forEach((m) => m.classList.add("hidden"));
    document.querySelectorAll(".admin-user-card.menu-open").forEach((c) => c.classList.remove("menu-open"));
  });

  // CSV Bulk Account Import (chunked = 40!)
  let parsedCsvUsers = [];
  const parseCsvLine = (line) => {
    const out = []; let cur = ""; let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
      else if (ch === "," && !inQ) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim()); return out;
  };
  $("btnOpenCsvImport")?.addEventListener("click", () => { parsedCsvUsers = []; $("csvFileInput").value = ""; $("csvPreviewWrap").classList.add("hidden"); $("btnConfirmCsvImport").disabled = true; $("csvImportModal").classList.remove("hidden"); });
  $("btnCloseCsvModal")?.addEventListener("click", () => $("csvImportModal").classList.add("hidden"));
  $("btnCancelCsvImport")?.addEventListener("click", () => $("csvImportModal").classList.add("hidden"));
  $("csvPassMode")?.addEventListener("change", () => $("csvFixedPassWrap").classList.toggle("hidden", $("csvPassMode").value !== "fixed"));
  $("btnDownloadCsvTemplate")?.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob(["\uFEFF" + ["帳號,密碼,班級,座號", "st30101,123456,301,01", "st30102,123456,301,02"].join("\r\n")], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = "學生帳號匯入範本.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("csvFileInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const lines = (await file.text()).replace(/^\uFEFF/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) { toast("CSV 檔案內容不足"); return; }
    const headers = parseCsvLine(lines[0]).map((h) => h.replace(/\s+/g, ""));
    const iUser = Math.max(0, headers.findIndex((h) => h.includes("帳號")));
    const iPass = headers.findIndex((h) => h.includes("密碼"));
    const iName = headers.findIndex((h) => h.includes("全名") || h.includes("姓名"));
    const iClass = headers.findIndex((h) => h.includes("班級"));
    const iSeat = headers.findIndex((h) => h.includes("座號"));
    const iStatus = headers.findIndex((h) => h.includes("狀態"));
    const iXp = headers.findIndex((h) => h.toUpperCase() === "XP");
    const iCoins = headers.findIndex((h) => h.includes("金幣"));
    const iEnergy = headers.findIndex((h) => h.includes("能量"));
    const iCpm = headers.findIndex((h) => h.includes("最高字速"));
    const iAcc = headers.findIndex((h) => h.includes("平均正確率"));
    const fileClsMatch = String(file.name || "").match(/(\d+)\s*年[_\s-]*(\d+)\s*班/);
    const fileClassName = fileClsMatch ? `${fileClsMatch[1]}${String(fileClsMatch[2]).padStart(2, "0")}` : "";
    parsedCsvUsers = [];
    for (let r = 1; r < lines.length; r++) {
      const cols = parseCsvLine(lines[r]);
      const username = (cols[iUser] || "").trim().toLowerCase(); if (!username) continue;
      const className = (iClass >= 0 ? (cols[iClass] || "").trim() : "") || fileClassName;
      const seatNo = iSeat >= 0 ? (cols[iSeat] || "").trim() : "";
      const rawName = iName >= 0 ? (cols[iName] || "").trim() : "";
      const rec = { username, password: iPass >= 0 ? (cols[iPass] || "").trim() : "", displayName: rawName || [className, seatNo ? `${seatNo}號` : ""].filter(Boolean).join(" ") || username, hasExplicitName: Boolean(rawName), className, seatNo };
      if (iStatus >= 0 && cols[iStatus]) rec.status = cols[iStatus].trim();
      if (iXp >= 0 && cols[iXp] !== undefined && cols[iXp].trim() !== "") rec.xp = Number(cols[iXp]);
      if (iCoins >= 0 && cols[iCoins] !== undefined && cols[iCoins].trim() !== "") rec.coins = Number(cols[iCoins]);
      if (iEnergy >= 0 && cols[iEnergy] !== undefined && cols[iEnergy].trim() !== "") rec.energy = Number(cols[iEnergy]);
      if (iCpm >= 0 && cols[iCpm] !== undefined && cols[iCpm].trim() !== "") rec.bestCpm = Number(cols[iCpm]);
      if (iAcc >= 0 && cols[iAcc] !== undefined && cols[iAcc].trim() !== "") rec.avgAccuracy = Number(cols[iAcc]);
      parsedCsvUsers.push(rec);
    }
    $("csvPreviewMeta").textContent = `已解析 ${parsedCsvUsers.length} 位學生${parsedCsvUsers.length > 60 ? "（僅預覽前 60 筆）" : ""}`;
    $("csvPreviewTbody").innerHTML = parsedCsvUsers.slice(0, 60).map((u) => `<tr><td>${esc(u.className || "—")}</td><td>${esc(u.seatNo || "—")}</td><td><code>${esc(u.username)}</code></td><td>${u.password ? "已指定" : "依預設"}</td></tr>`).join("");
    $("csvPreviewWrap").classList.remove("hidden");
    $("btnConfirmCsvImport").disabled = parsedCsvUsers.length === 0;
  });
  $("btnConfirmCsvImport")?.addEventListener("click", async () => {
    if (!parsedCsvUsers.length) return;
    const btn = $("btnConfirmCsvImport"); btn.disabled = true;
    const passMode = $("csvPassMode").value;
    const defaultPassword = $("csvFixedPass").value.trim() || "123456";
    const allowUpdate = Boolean($("csvAllowUpdate")?.checked);
    try {
      if (backendOnline) {
        const CHUNK = 40;
        let created = 0, updated = 0, skipped = 0; const errs = [];
        for (let i = 0; i < parsedCsvUsers.length; i += CHUNK) {
          btn.textContent = `建立中… ${Math.min(i + CHUNK, parsedCsvUsers.length)}/${parsedCsvUsers.length}`;
          const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_bulk_import", users: parsedCsvUsers.slice(i, i + CHUNK), passMode, defaultPassword, allowUpdate }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.ok) throw new Error(j.error || "匯入失敗");
          created += Number(j.created || 0); updated += Number(j.updated || 0); skipped += Number(j.skipped || 0);
          if (Array.isArray(j.errors)) errs.push(...j.errors);
        }
        toast(`✅ 匯入完成：新增 ${created}、更新 ${updated}、略過 ${skipped}${errs.length ? `（錯誤 ${errs.length}）` : ""}`);
      } else {
        const users = readJson(LOCAL_USERS_KEY, {});
        let c = 0;
        for (const row of parsedCsvUsers) {
          if (users[row.username] && !allowUpdate) continue;
          users[row.username] = { password: row.password || (passMode === "same_as_username" ? row.username : defaultPassword), profile: { uid: "local_" + row.username, displayName: row.displayName, email: row.username, className: row.className, seatNo: row.seatNo, role: "student", status: "approved", xp: row.xp || 0, coins: row.coins || 120, energy: row.energy ?? 100 } };
          c++;
        }
        writeJson(LOCAL_USERS_KEY, users);
        toast(`✅ 本機匯入完成：${c} 筆`);
      }
      $("csvImportModal").classList.add("hidden");
      await loadStudents();
    } catch (err) { toast(err?.message || "匯入失敗"); }
    finally { btn.textContent = "確認批次建立（直接核准）"; btn.disabled = false; }
  });

  $("btnBackupJson")?.addEventListener("click", async () => {
    try {
      const r = await fetch("/api/players?backup=1", { credentials: "same-origin" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "備份失敗");
      const url = URL.createObjectURL(new Blob([JSON.stringify(j, null, 2)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = `紙雕小鎮_完整備份_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast("💾 已下載完整備份檔！");
    } catch (err) { toast(err?.message || "備份失敗"); }
  });
  $("btnRestoreJson")?.addEventListener("click", () => { const inp = $("restoreJsonInput"); if (inp) { inp.value = ""; inp.click(); } });
  $("restoreJsonInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !parsed.players || typeof parsed.players !== "object") {
        toast("備份檔格式不正確（找不到 players 物件）"); return;
      }
      const cnt = Object.keys(parsed.players).filter((k) => !k.startsWith("admin_")).length;
      if (!confirm(`確定要從此 JSON 備份檔還原約 ${cnt} 位學生資料嗎？`)) return;
      const r = await fetch("/api/players", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action: "admin_restore_backup", data: parsed }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "還原失敗");
      toast(`✅ 已還原 ${j.restoredPlayers} 位學生、${j.restoredMailBoxes} 個信箱`);
      await loadStudents();
    } catch (err) { toast(err?.message || "讀取或還原備份檔失敗"); }
  });
}

function startFpsMeter() {
  const el = $("admFpsBadge"); if (!el) return;
  let frames = 0; let last = performance.now();
  const loop = (now) => {
    frames++;
    if (now - last >= 500) {
      const fps = Math.round((frames * 1000) / (now - last));
      el.textContent = `${fps} FPS`;
      el.style.background = fps >= 50 ? "rgba(36,99,70,0.82)" : (fps >= 30 ? "rgba(140,90,18,0.82)" : "rgba(169,59,59,0.82)");
      frames = 0; last = now;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

bindEvents();
startFpsMeter();
fetch("/api/auth?scope=admin", { credentials: "same-origin" })
  .then((r) => r.json())
  .then((j) => { if (j?.user?.role === "admin" || j?.user?.role === "teacher") showWorkspace(); })
  .catch(() => {});
