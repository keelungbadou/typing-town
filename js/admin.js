// 《紙雕小鎮：打字物語》管理後台邏輯（帳號審核與學生進度管理）
import { calcLevelFromXp, buildStandingRankMap, computeClassTypingScore } from "./typing_engine.js";

const LOCAL_PROFILE_KEY = "typing_town_profile_v1";
const LOCAL_USERS_KEY = "typing_town_local_users_v1";
const LOCAL_BOARD_KEY = "typing_town_local_board_v1";
const LOCAL_SETTINGS_KEY = "tt_town_settings_v1";

const $ = (id) => document.getElementById(id);
let allStudents = [];
let townSettings = {
  classLangMode: "free",
  sandboxes: { enabled: false, unassignedMode: "own_class", groups: [] },
};
let backendOnline = false;
let currentFilter = "all";
const selectedUids = new Set();
let toastTimer = null;

function toast(msg) {
  const el = $("admToast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[m]));
}

function readJson(key, fallback) {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; } catch { return fallback; }
}
function writeJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

async function loadStudents() {
  try {
    const resp = await fetch("/api/players?admin=1", { credentials: "same-origin" });
    if (resp.ok) {
      const json = await resp.json();
      if (json.ok && Array.isArray(json.players)) {
        backendOnline = true;
        allStudents = json.players;
        if (json.settings) townSettings = json.settings;
        renderSettingsPanel();
        renderAll();
        return;
      }
    }
  } catch {}

  backendOnline = false;
  const map = new Map();
  const cur = readJson(LOCAL_PROFILE_KEY, null);
  if (cur?.uid) map.set(cur.uid, cur);
  const users = readJson(LOCAL_USERS_KEY, {});
  Object.values(users).forEach((u) => { if (u?.profile?.uid) map.set(u.profile.uid, u.profile); });
  const board = readJson(LOCAL_BOARD_KEY, []);
  board.forEach((b) => { if (b?.uid && !map.has(b.uid)) map.set(b.uid, b); });
  allStudents = [...map.values()];
  townSettings = readJson(LOCAL_SETTINGS_KEY, townSettings);
  renderSettingsPanel();
  renderAll();
}

function getAllDetectedClasses() {
  const set = new Set();
  for (const s of allStudents) {
    if (s.role === "admin") continue;
    const c = String(s.className || "").trim();
    if (c) set.add(c);
  }
  for (const g of townSettings.sandboxes?.groups || []) {
    for (const c of g.classes || []) {
      if (c) set.add(String(c));
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, "zh-Hant", { numeric: true }));
}

function updateSettingsSummaryBadge() {
  const langLabel = townSettings.classLangMode === "en_only"
    ? "強制英文"
    : townSettings.classLangMode === "bilingual"
      ? "雙語輪替"
      : "自由選擇";
  const sb = townSettings.sandboxes || {};
  const sbLabel = sb.enabled ? `沙盒啟用（${(sb.groups || []).length} 組）` : "沙盒關閉";
  const badge = $("settingsSummaryBadge");
  if (badge) badge.textContent = `${langLabel} · ${sbLabel}`;
}

function renderSettingsPanel() {
  if (!$("setClassLangMode")) return;
  $("setClassLangMode").value = townSettings.classLangMode || "free";
  $("setSandboxEnabled").checked = Boolean(townSettings.sandboxes?.enabled);
  $("setUnassignedMode").value = townSettings.sandboxes?.unassignedMode || "own_class";
  updateSettingsSummaryBadge();

  const allClasses = getAllDetectedClasses();
  const groups = townSettings.sandboxes?.groups || [];
  const assigned = new Set();
  groups.forEach((g) => (g.classes || []).forEach((c) => assigned.add(String(c))));
  const unassigned = allClasses.filter((c) => !assigned.has(c));

  const meta = $("sandboxInfoMeta");
  if (meta) {
    meta.textContent = allClasses.length
      ? `偵測 ${allClasses.length} 個班級${unassigned.length ? `（未分組：${unassigned.join("、")}）` : "（全部已分組）"}`
      : "目前尚未偵測到班級資料，可先手動輸入班級代碼（如 301）";
  }

  const listEl = $("sandboxGroupsList");
  if (!listEl) return;
  if (!groups.length) {
    listEl.innerHTML = '<div class="muted" style="font-size:0.84rem; padding:6px 2px;">尚未建立沙盒群組；可點上方「⚡ 一鍵按年級分組」、「🏫 一鍵每班獨立」或「＋ 新增群組」。</div>';
    return;
  }

  listEl.innerHTML = groups.map((g, gi) => {
    const gCls = new Set((g.classes || []).map(String));
    const chipsHtml = allClasses.map((cls) => `
      <label class="sb-cls-chip">
        <input type="checkbox" data-sb-chk="${gi}" value="${esc(cls)}" ${gCls.has(cls) ? "checked" : ""} />
        <span>${esc(cls)}</span>
      </label>
    `).join("");
    return `
      <div class="sb-group-card" data-sb-idx="${gi}">
        <div class="sb-group-head">
          <input type="text" class="adm-input" data-sb-name="${gi}" value="${esc(g.name || "")}" placeholder="群組名稱（如：三年級）" style="max-width:200px; padding:6px 10px;" />
          <input type="text" class="adm-input" data-sb-extra="${gi}" placeholder="手動補班級（逗號分隔，如 305,306）" style="flex:1; min-width:170px; padding:6px 10px; font-size:0.84rem;" />
          <button type="button" class="btn btn-danger btn-sm" data-sb-del="${gi}">刪除</button>
        </div>
        <div class="sb-class-chips">${chipsHtml || '<span class="muted" style="font-size:0.82rem;">請在上方輸入框填寫班級代碼</span>'}</div>
      </div>
    `;
  }).join("");

  listEl.querySelectorAll("[data-sb-name]").forEach((inp) => {
    inp.addEventListener("input", () => {
      const idx = Number(inp.getAttribute("data-sb-name"));
      if (townSettings.sandboxes.groups[idx]) townSettings.sandboxes.groups[idx].name = inp.value;
    });
  });
  listEl.querySelectorAll("[data-sb-chk]").forEach((chk) => {
    chk.addEventListener("change", () => {
      const idx = Number(chk.getAttribute("data-sb-chk"));
      const grp = townSettings.sandboxes.groups[idx];
      if (!grp) return;
      const set = new Set((grp.classes || []).map(String));
      if (chk.checked) set.add(chk.value);
      else set.delete(chk.value);
      grp.classes = [...set].sort((a, b) => a.localeCompare(b, "zh-Hant", { numeric: true }));
      renderSettingsPanel();
    });
  });
  listEl.querySelectorAll("[data-sb-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-sb-del"));
      townSettings.sandboxes.groups.splice(idx, 1);
      renderSettingsPanel();
    });
  });
}

function getFilteredStudents() {
  const q = String($("adminUserSearchInput")?.value || "").trim().toLowerCase();
  return allStudents
    .filter((u) => {
      const st = u.status || "approved";
      if (currentFilter !== "all" && st !== currentFilter) return false;
      if (!q) return true;
      return String(u.displayName || "").toLowerCase().includes(q)
        || String(u.email || "").toLowerCase().includes(q)
        || String(u.uid || "").toLowerCase().includes(q);
    })
    .sort((a, b) => {
      // 待核准排最上面
      const pa = (a.status === "pending") ? 0 : 1;
      const pb = (b.status === "pending") ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return (b.xp || 0) - (a.xp || 0);
    });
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
  const box = $("adminUsersList");
  syncBatchBar(list);

  if (!list.length) {
    box.innerHTML = `<div class="muted" style="text-align:center; padding:28px;">目前沒有符合條件的帳號</div>`;
    return;
  }

  // Pre-group peers by className once so computing scores for 360+ students stays instant (O(N))
  const peersByCls = new Map();
  for (const s of allStudents) {
    if (s.role === "admin" || s.status === "pending" || s.status === "rejected") continue;
    const key = String(s.className || "").trim();
    if (!peersByCls.has(key)) peersByCls.set(key, []);
    peersByCls.get(key).push(s);
  }

  const rankedPool = allStudents.filter((s) => s.role !== "admin" && s.status !== "pending" && s.status !== "rejected" && s.hideFromPublic !== true);
  const { map: rankMap } = buildStandingRankMap(rankedPool);

  box.innerHTML = list.map((u) => {
    const st = u.status || "approved";
    const isAdmin = u.role === "admin";
    const checked = selectedUids.has(u.uid);
    const { level } = calcLevelFromXp(u.xp || 0);
    const rk = isAdmin ? { title: "管理員" } : (rankMap.get(u.uid) || { title: "未列榜" });
    const clsPeers = peersByCls.get(String(u.className || "").trim()) || [u];
    const zhScore = computeClassTypingScore(u, clsPeers, "zh")?.score ?? null;
    const enScore = computeClassTypingScore(u, clsPeers, "en")?.score ?? null;
    const totalScore = (zhScore !== null && enScore !== null) ? Math.round(zhScore * 0.5 + enScore * 0.5) : null;
    const fmtSc = (v) => (v !== null ? `${v}分` : "—");
    const stPill = st === "pending"
      ? '<span class="badge badge-warn">待核准</span>'
      : st === "rejected"
        ? '<span class="badge badge-err">已拒絕</span>'
        : '<span class="badge">已核准</span>';
    const weak = Object.entries(u.weakChars || {}).sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, 3).map(([c, n]) => `${esc(c)}(${Math.max(0, Number(n) || 0)})`).join("、") || "無";

    return `
      <div class="admin-user-card${checked ? " is-selected" : ""}" data-uid="${esc(u.uid)}">
        ${isAdmin ? '<span style="width:18px;"></span>' : `<input type="checkbox" class="adm-row-chk" data-chk="${esc(u.uid)}" ${checked ? "checked" : ""} />`}
        <div class="tt-uc-main">
          <div class="tt-uc-top">
            <strong style="font-size:0.98rem;">${esc(u.displayName || "未命名")}</strong>
            ${u.className ? `<span class="badge">${esc(u.className)}</span>` : ""}
            ${u.seatNo ? `<span class="badge">${esc(u.seatNo)}號</span>` : ""}
            ${u.email ? `<span class="muted" style="font-size:0.8rem; overflow-wrap:anywhere;">(${esc(u.email)})</span>` : ""}
            ${isAdmin ? '<span class="badge badge-warn">管理員</span>' : stPill}
            <span class="badge">Lv.${level} ${rk.title}</span>
            <span class="muted" style="font-size:0.8rem; display:inline-flex; flex-wrap:wrap; gap:2px 8px;">
              <span style="white-space:nowrap;">${Number(u.bestCpm) || 0} 字/分</span>
              <span style="white-space:nowrap;">${Number(u.avgAccuracy ?? 100)}%</span>
              <span style="white-space:nowrap;">常錯字：${weak}</span>
              ${(u.eduStats && (u.eduStats.independentHits || u.eduStats.hintedHits || u.eduStats.enExpressHits)) ? `<span style="white-space:nowrap; color:#2b6c5a; font-weight:600;">獨立 ${Number(u.eduStats.independentHits || 0)} · 提示 ${Number(u.eduStats.hintedHits || 0)} · 英答 ${Number(u.eduStats.enExpressHits || 0)}</span>` : ""}
            </span>
          </div>
          <div class="tt-uc-fields">
            <label class="tt-uc-field">XP <input type="number" data-f="xp" value="${Number(u.xp || 0)}" min="0" /></label>
            <label class="tt-uc-field">🪙 <input type="number" data-f="coins" value="${Number(u.coins || 0)}" min="0" /></label>
            <label class="tt-uc-field">⚡ <input type="number" data-f="energy" value="${Number(u.energy ?? 100)}" min="0" max="100" /></label>
            <span class="tt-uc-score" title="同班正規化打字評分（70～95 分）">
              <span>中 ${fmtSc(zhScore)}</span><span class="sc-sep">|</span>
              <span>英 ${fmtSc(enScore)}</span><span class="sc-sep">|</span>
              <span class="sc-total">綜合 ${fmtSc(totalScore)}</span>
            </span>
          </div>
        </div>
        <div class="tt-uc-actions">
          <label class="tt-uc-vis${u.hideFromPublic ? " is-hidden" : ""}" title="取消勾選則不列入排行榜、不顯示在車站／小鎮名單中">
            <input type="checkbox" data-vis="${esc(u.uid)}" ${u.hideFromPublic ? "" : "checked"} />
            <span>顯示</span>
          </label>
          ${!isAdmin && st !== "approved" ? `<button type="button" class="btn btn-primary btn-sm" data-status="${esc(u.uid)}" data-next="approved">核准</button>` : ""}
          <button type="button" class="btn btn-outline btn-sm" data-save="${esc(u.uid)}">儲存</button>
          <div class="tt-uc-more-wrap">
            <button type="button" class="btn btn-outline btn-sm tt-uc-more-btn" data-more-btn="${esc(u.uid)}" aria-label="更多操作" title="更多操作">⋮</button>
            <div class="tt-uc-menu hidden" data-more-menu="${esc(u.uid)}">
              <button type="button" class="btn btn-outline btn-sm" data-bonus="${esc(u.uid)}">+100🪙 金幣</button>
              ${!isAdmin && st === "approved" ? `<button type="button" class="btn btn-outline btn-sm" data-status="${esc(u.uid)}" data-next="rejected">🚫 拒絕／停用</button>` : ""}
              ${!isAdmin ? `<button type="button" class="btn btn-outline btn-sm" data-reset-pw="${esc(u.uid)}">🔑 重設密碼</button>` : ""}
              ${!isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-del="${esc(u.uid)}">🗑️ 刪除帳號</button>` : ""}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");

  box.querySelectorAll("[data-chk]").forEach((chk) => {
    chk.addEventListener("change", () => {
      const uid = chk.getAttribute("data-chk");
      if (chk.checked) selectedUids.add(uid);
      else selectedUids.delete(uid);
      chk.closest(".admin-user-card")?.classList.toggle("is-selected", chk.checked);
      syncBatchBar(list);
    });
  });

  box.querySelectorAll("[data-vis]").forEach((chk) => {
    chk.addEventListener("change", async () => {
      const uid = chk.getAttribute("data-vis");
      const st = allStudents.find((x) => x.uid === uid);
      if (!st) return;
      const hideFromPublic = !chk.checked;
      const labelEl = chk.closest(".tt-uc-vis");
      if (backendOnline) {
        const resp = await fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ action: "admin_set_visibility", uid, hideFromPublic }),
        });
        const json = await resp.json().catch(() => ({}));
        if (!resp.ok || !json.ok) {
          chk.checked = !chk.checked;
          toast(json.error || "更新顯示狀態失敗");
          return;
        }
      } else {
        const users = readJson(LOCAL_USERS_KEY, {});
        Object.values(users).forEach((u) => { if (u?.profile?.uid === uid) u.profile.hideFromPublic = hideFromPublic; });
        writeJson(LOCAL_USERS_KEY, users);
      }
      st.hideFromPublic = hideFromPublic;
      labelEl?.classList.toggle("is-hidden", hideFromPublic);
      toast(hideFromPublic ? `🙈 已隱藏「${st.displayName}」（不列入排名與小鎮）` : `👀 已顯示「${st.displayName}」`);
    });
  });

  box.querySelectorAll("[data-more-btn]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const uid = btn.getAttribute("data-more-btn");
      const menu = box.querySelector(`[data-more-menu="${CSS.escape(uid)}"]`);
      const wasOpen = menu && !menu.classList.contains("hidden");
      box.querySelectorAll("[data-more-menu]").forEach((m) => m.classList.add("hidden"));
      if (menu && !wasOpen) menu.classList.remove("hidden");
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
      st.xp = Math.max(0, Number(card.querySelector('[data-f="xp"]').value) || 0);
      st.coins = Math.max(0, Number(card.querySelector('[data-f="coins"]').value) || 0);
      st.energy = Math.max(0, Math.min(100, Number(card.querySelector('[data-f="energy"]').value) || 0));
      await saveStudentStats(st);
      toast(`已儲存 ${st.displayName}`);
    });
  });

  box.querySelectorAll("[data-bonus]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.getAttribute("data-bonus");
      const st = allStudents.find((x) => x.uid === uid);
      if (!st) return;
      st.coins = (st.coins || 0) + 100;
      await saveStudentStats(st);
      renderUsersList();
      toast(`已發放 +100🪙 給 ${st.displayName}`);
    });
  });

  box.querySelectorAll("[data-reset-pw]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.getAttribute("data-reset-pw");
      const st = allStudents.find((x) => x.uid === uid);
      if (!st) return;
      const defPw = String(st.email || "123456").trim();
      const nextPw = window.prompt(`請輸入「${st.displayName}」的新密碼（至少 4 碼，預設為帳號或 123456）：`, defPw);
      if (nextPw === null) return;
      const cleanPw = nextPw.trim();
      if (cleanPw.length < 4) { toast("新密碼至少需要 4 碼"); return; }
      if (backendOnline) {
        const resp = await fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ action: "admin_reset_password", uid, newPassword: cleanPw }),
        });
        const json = await resp.json();
        if (!json.ok) { toast(json.error || "重設密碼失敗"); return; }
      } else {
        const users = readJson(LOCAL_USERS_KEY, {});
        Object.values(users).forEach((u) => { if (u?.profile?.uid === uid) u.password = cleanPw; });
        writeJson(LOCAL_USERS_KEY, users);
      }
      toast(`🔑 已重設「${st.displayName}」的密碼`);
    });
  });

  box.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", () => deleteUsers([btn.getAttribute("data-del")]));
  });
}

async function applyStatus(uids, status) {
  if (!uids.length) return;
  if (backendOnline) {
    const r = await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "admin_batch_status", uids, status }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) {
      toast(j.error || "更新狀態失敗，請重新整理再試");
      return;
    }
  } else {
    const users = readJson(LOCAL_USERS_KEY, {});
    Object.values(users).forEach((u) => { if (uids.includes(u?.profile?.uid)) u.profile.status = status; });
    writeJson(LOCAL_USERS_KEY, users);
  }
  allStudents.forEach((u) => { if (uids.includes(u.uid)) u.status = status; });
  selectedUids.clear();
  renderAll();
  toast(status === "approved" ? `✅ 已核准 ${uids.length} 筆帳號` : `已更新 ${uids.length} 筆帳號狀態`);
}

async function deleteUsers(uids) {
  if (!uids.length) return;
  if (!confirm(`確定要刪除這 ${uids.length} 筆帳號嗎？刪除後無法復原。`)) return;
  if (backendOnline) {
    const r = await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "admin_delete", uids }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) {
      toast(j.error || "刪除失敗，請重新整理再試");
      return;
    }
  }
  allStudents = allStudents.filter((u) => !uids.includes(u.uid));
  selectedUids.clear();
  renderAll();
  toast(`已刪除 ${uids.length} 筆帳號`);
}

async function saveStudentStats(st) {
  if (backendOnline) {
    const r = await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "admin_update", uid: st.uid, xp: st.xp, coins: st.coins, energy: st.energy }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) toast(j.error || "儲存失敗");
    return;
  }
  const cur = readJson(LOCAL_PROFILE_KEY, null);
  if (cur?.uid === st.uid) writeJson(LOCAL_PROFILE_KEY, { ...cur, xp: st.xp, coins: st.coins, energy: st.energy });
}

function safeCsvCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function exportCsv() {
  const header = ["姓名", "帳號", "班級", "座號", "狀態", "等級", "階級", "XP", "金幣", "能量", "最高字速", "平均正確率", "中文評分", "英文評分"];
  const rankedPool = allStudents.filter((s) => s.role !== "admin" && s.status !== "pending" && s.status !== "rejected" && s.hideFromPublic !== true);
  const { map: rankMap } = buildStandingRankMap(rankedPool);
  const rows = allStudents.map((u) => {
    const { level } = calcLevelFromXp(u.xp || 0);
    const zhScore = computeClassTypingScore(u, allStudents, "zh")?.score;
    const enScore = computeClassTypingScore(u, allStudents, "en")?.score;
    const rkTitle = u.role === "admin" ? "管理員" : (rankMap.get(u.uid)?.title || "未列榜");
    return [
      u.displayName || "", u.email || "", u.className || "", u.seatNo || "", u.status || "approved",
      level, rkTitle, Number(u.xp) || 0, Number(u.coins) || 0, Number(u.energy ?? 100),
      Number(u.bestCpm) || 0, Number(u.avgAccuracy ?? 100),
      zhScore == null ? "" : zhScore,
      enScore == null ? "" : enScore,
    ];
  });
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(safeCsvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "紙雕小鎮_帳號與成績.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showWorkspace() {
  $("adminGate").classList.add("hidden");
  $("adminApp").classList.remove("hidden");
  loadStudents();
}

function bindEvents() {
  fetch("/api/version").then((r) => r.json()).then((j) => {
    if (j?.sha) $("versionBadge").textContent = `v ${j.sha}`;
  }).catch(() => {});

  $("gateForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("gateErr");
    errEl.classList.add("hidden");
    const username = $("gateUser").value.trim();
    const password = $("gatePass").value;
    try {
      const resp = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "admin_login", username, password }),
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

  $("btnAdminLogout").addEventListener("click", async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "logout", scope: "admin" }),
    }).catch(() => {});
    location.reload();
  });

  // Filters & search
  document.querySelectorAll("[data-admin-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.getAttribute("data-admin-filter");
      document.querySelectorAll("[data-admin-filter]").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      renderUsersList();
    });
  });
  const searchInp = $("adminUserSearchInput");
  searchInp.addEventListener("input", () => {
    $("adminUserSearchClear").classList.toggle("hidden", !searchInp.value);
    renderUsersList();
  });
  $("adminUserSearchClear").addEventListener("click", () => {
    searchInp.value = "";
    $("adminUserSearchClear").classList.add("hidden");
    renderUsersList();
  });

  // Batch selection & ops
  $("adminSelectAllChk").addEventListener("change", (e) => {
    const list = getFilteredStudents().filter((u) => u.role !== "admin");
    if (e.target.checked) list.forEach((u) => selectedUids.add(u.uid));
    else list.forEach((u) => selectedUids.delete(u.uid));
    renderUsersList();
  });
  $("btnSelectPending").addEventListener("click", () => {
    selectedUids.clear();
    allStudents.filter((u) => u.status === "pending").forEach((u) => selectedUids.add(u.uid));
    renderUsersList();
  });
  $("btnClearSelection").addEventListener("click", () => {
    selectedUids.clear();
    renderUsersList();
  });
  document.querySelectorAll("[data-batch-op]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const op = btn.getAttribute("data-batch-op");
      const uids = [...selectedUids];
      if (op === "approve") applyStatus(uids, "approved");
      else if (op === "reject") applyStatus(uids, "rejected");
      else if (op === "delete") deleteUsers(uids);
    });
  });

  $("btnRefreshAdmin").addEventListener("click", loadStudents);

  if (window.self !== window.top) {
    document.querySelectorAll('a[href="index.html"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        window.parent.postMessage({ type: "tt_close_admin_modal" }, window.location.origin);
      });
    });
  }

  $("setClassLangMode")?.addEventListener("change", (e) => {
    townSettings.classLangMode = e.target.value;
    updateSettingsSummaryBadge();
  });
  $("setSandboxEnabled")?.addEventListener("change", (e) => {
    townSettings.sandboxes.enabled = e.target.checked;
    updateSettingsSummaryBadge();
  });
  $("setUnassignedMode")?.addEventListener("change", (e) => {
    townSettings.sandboxes.unassignedMode = e.target.value;
  });
  $("btnSandboxPresetGrade")?.addEventListener("click", () => {
    const classes = getAllDetectedClasses();
    if (!classes.length) { toast("目前還沒有班級資料喔！"); return; }
    const byGrade = new Map();
    const zhNum = { 1: "一", 2: "二", 3: "三", 4: "四", 5: "五", 6: "六", 7: "七", 8: "八", 9: "九" };
    for (const cls of classes) {
      const m = cls.match(/^(\d)/);
      const gKey = m ? m[1] : "其他";
      if (!byGrade.has(gKey)) byGrade.set(gKey, []);
      byGrade.get(gKey).push(cls);
    }
    townSettings.sandboxes.groups = [...byGrade.entries()].sort((a, b) => a[0].localeCompare(b[0], "zh-Hant", { numeric: true })).map(([g, list], i) => ({
      id: `grade_${g}_${i}`,
      name: zhNum[g] ? `${zhNum[g]}年級` : `${g}組`,
      classes: list,
    }));
    townSettings.sandboxes.enabled = true;
    renderSettingsPanel();
    toast("已套用年級分組，請記得按「儲存課堂與沙盒設定」！");
  });
  $("btnSandboxPresetClass")?.addEventListener("click", () => {
    const classes = getAllDetectedClasses();
    if (!classes.length) { toast("目前還沒有班級資料喔！"); return; }
    townSettings.sandboxes.groups = classes.map((cls, i) => ({
      id: `cls_${i + 1}`,
      name: `${cls} 獨立班`,
      classes: [cls],
    }));
    townSettings.sandboxes.enabled = true;
    renderSettingsPanel();
    toast("已套用每班獨立沙盒，請記得按「儲存課堂與沙盒設定」！");
  });
  $("btnSandboxAddGroup")?.addEventListener("click", () => {
    const n = (townSettings.sandboxes.groups || []).length + 1;
    townSettings.sandboxes.groups.push({ id: `sb_${Date.now().toString(36)}_${n}`, name: `自訂群組 ${n}`, classes: [] });
    renderSettingsPanel();
  });
  $("btnSaveTownSettings")?.addEventListener("click", async () => {
    // Merge any manually typed class inputs before saving
    document.querySelectorAll("[data-sb-extra]").forEach((inp) => {
      const idx = Number(inp.getAttribute("data-sb-extra"));
      const grp = townSettings.sandboxes.groups[idx];
      if (!grp) return;
      const extras = String(inp.value || "").split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean);
      if (extras.length) {
        grp.classes = [...new Set([...(grp.classes || []), ...extras])];
        inp.value = "";
      }
    });
    const btn = $("btnSaveTownSettings");
    btn.disabled = true;
    try {
      if (backendOnline) {
        const resp = await fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ action: "admin_save_settings", settings: townSettings }),
        });
        const j = await resp.json().catch(() => ({}));
        if (!j.ok) throw new Error(j.error || "儲存失敗");
        townSettings = j.settings;
      } else {
        writeJson(LOCAL_SETTINGS_KEY, townSettings);
      }
      renderSettingsPanel();
      toast("✅ 課堂語言模式與沙盒設定已儲存！");
    } catch (err) {
      toast(err?.message || "儲存失敗");
    } finally {
      btn.disabled = false;
    }
  });
  $("btnExportCsv").addEventListener("click", exportCsv);
  $("btnRefillAllEnergy").addEventListener("click", async () => {
    if (backendOnline) {
      await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "admin_refill_all" }),
      });
      await loadStudents();
    } else {
      allStudents.forEach((s) => { s.energy = 100; });
      renderUsersList();
    }
    toast("⚡ 已幫所有學生補滿能量！");
  });

  // === CSV Bulk Account Import ===
  let parsedCsvUsers = [];
  const parseCsvLine = (line) => {
    const out = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === "," && !inQ) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const resetCsvModal = () => {
    parsedCsvUsers = [];
    $("csvFileInput").value = "";
    $("csvPreviewWrap").classList.add("hidden");
    $("btnConfirmCsvImport").disabled = true;
    $("csvPreviewTbody").innerHTML = "";
  };

  $("btnOpenCsvImport").addEventListener("click", () => {
    resetCsvModal();
    $("csvImportModal").classList.remove("hidden");
  });
  $("btnCloseCsvModal").addEventListener("click", () => $("csvImportModal").classList.add("hidden"));
  document.addEventListener("click", () => {
    document.querySelectorAll("[data-more-menu]").forEach((m) => m.classList.add("hidden"));
  });
  $("btnCancelCsvImport").addEventListener("click", () => $("csvImportModal").classList.add("hidden"));
  $("btnDownloadCsvTemplate")?.addEventListener("click", () => {
    const csv = [
      "帳號,密碼,班級,座號",
      "st30101,123456,301,01",
      "st30102,123456,301,02",
    ].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "學生帳號匯入範本.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("已下載 CSV 範本（可用 Excel 直接開啟編輯）");
  });
  $("csvPassMode").addEventListener("change", () => {
    $("csvFixedPassWrap").classList.toggle("hidden", $("csvPassMode").value !== "fixed");
  });

  $("csvFileInput").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = (await file.text()).replace(/^\uFEFF/, "");
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      toast("CSV 檔案內容不足");
      return;
    }
    const headers = parseCsvLine(lines[0]).map((h) => h.replace(/\s+/g, ""));
    const rawUserIdx = headers.findIndex((h) => h.includes("帳號"));
    const iUser = rawUserIdx >= 0 ? rawUserIdx : 0;
    const iPass = headers.findIndex((h) => h.includes("密碼"));
    const rawNameIdx = headers.findIndex((h) => h.includes("全名") || h.includes("姓名"));
    const iName = rawNameIdx;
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
      const username = (cols[iUser] || "").trim().toLowerCase();
      if (!username) continue;
      const password = iPass >= 0 ? (cols[iPass] || "").trim() : "";
      const className = (iClass >= 0 ? (cols[iClass] || "").trim() : "") || fileClassName;
      const seatNo = iSeat >= 0 ? (cols[iSeat] || "").trim() : "";
      const rawName = iName >= 0 ? (cols[iName] || "").trim() : "";
      const displayName = rawName || [className, seatNo ? `${seatNo}號` : ""].filter(Boolean).join(" ") || username;
      const rec = {
        username,
        password,
        displayName,
        hasExplicitName: Boolean(rawName),
        className,
        seatNo,
      };
      if (iStatus >= 0 && cols[iStatus]) rec.status = cols[iStatus].trim();
      if (iXp >= 0 && cols[iXp] !== undefined && cols[iXp].trim() !== "") rec.xp = Number(cols[iXp]);
      if (iCoins >= 0 && cols[iCoins] !== undefined && cols[iCoins].trim() !== "") rec.coins = Number(cols[iCoins]);
      if (iEnergy >= 0 && cols[iEnergy] !== undefined && cols[iEnergy].trim() !== "") rec.energy = Number(cols[iEnergy]);
      if (iCpm >= 0 && cols[iCpm] !== undefined && cols[iCpm].trim() !== "") rec.bestCpm = Number(cols[iCpm]);
      if (iAcc >= 0 && cols[iAcc] !== undefined && cols[iAcc].trim() !== "") rec.avgAccuracy = Number(cols[iAcc]);
      parsedCsvUsers.push(rec);
    }

    $("csvPreviewMeta").textContent = `已解析 ${parsedCsvUsers.length} 位學生`;
    $("csvPreviewTbody").innerHTML = parsedCsvUsers.map((u) => `
      <tr>
        <td>${esc(u.className || "—")}</td>
        <td>${esc(u.seatNo || "—")}</td>
        <td><code>${esc(u.username)}</code></td>
        <td>${u.password ? `已指定（${u.password.length} 碼）` : '<span class="muted">依預設規則</span>'}</td>
      </tr>
    `).join("");
    $("csvPreviewWrap").classList.remove("hidden");
    $("btnConfirmCsvImport").disabled = parsedCsvUsers.length === 0;
  });

  $("btnConfirmCsvImport").addEventListener("click", async () => {
    if (!parsedCsvUsers.length) return;
    const btn = $("btnConfirmCsvImport");
    btn.disabled = true;
    btn.textContent = "建立中…";
    const passMode = $("csvPassMode").value;
    const defaultPassword = $("csvFixedPass").value.trim() || "123456";
    const allowUpdate = Boolean($("csvAllowUpdate")?.checked);
    try {
      if (backendOnline) {
        const CHUNK = 40;
        let created = 0, updated = 0, skipped = 0;
        const allErrs = [];
        for (let i = 0; i < parsedCsvUsers.length; i += CHUNK) {
          const slice = parsedCsvUsers.slice(i, i + CHUNK);
          btn.textContent = `建立中… ${Math.min(i + slice.length, parsedCsvUsers.length)}/${parsedCsvUsers.length}`;
          const resp = await fetch("/api/players", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ action: "admin_bulk_import", users: slice, passMode, defaultPassword, allowUpdate }),
          });
          const json = await resp.json();
          if (!json.ok) throw new Error(json.error || "匯入失敗");
          created += Number(json.created || 0);
          updated += Number(json.updated || 0);
          skipped += Number(json.skipped || 0);
          if (Array.isArray(json.errors)) allErrs.push(...json.errors);
        }
        toast(`✅ 匯入完成：新增 ${created} 位、更新 ${updated} 位、略過 ${skipped} 位${allErrs.length ? `（錯誤 ${allErrs.length}）` : ""}`);
      } else {
        const users = readJson(LOCAL_USERS_KEY, {});
        let created = 0, updated = 0, skipped = 0;
        for (const row of parsedCsvUsers) {
          if (users[row.username]) {
            if (!allowUpdate) { skipped++; continue; }
            const p = users[row.username].profile;
            if (row.className) p.className = row.className;
            if (row.seatNo) p.seatNo = row.seatNo;
            if (row.hasExplicitName && row.displayName) p.displayName = row.displayName;
            if (["approved", "pending", "rejected"].includes(row.status)) p.status = row.status;
            if (Number.isFinite(row.xp)) p.xp = Math.max(0, Math.floor(row.xp));
            if (Number.isFinite(row.coins)) p.coins = Math.max(0, Math.floor(row.coins));
            if (Number.isFinite(row.energy)) p.energy = Math.max(0, Math.min(200, Math.floor(row.energy)));
            if (row.password) users[row.username].password = row.password;
            updated++;
            continue;
          }
          users[row.username] = {
            password: row.password || (passMode === "same_as_username" ? row.username : defaultPassword),
            profile: { uid: "local_" + row.username, displayName: row.displayName, email: row.username, className: row.className || "", seatNo: row.seatNo, role: "student", status: "approved", xp: Number.isFinite(row.xp) ? row.xp : 0, coins: Number.isFinite(row.coins) ? row.coins : 120, energy: Number.isFinite(row.energy) ? row.energy : 100 },
          };
          created++;
        }
        writeJson(LOCAL_USERS_KEY, users);
        toast(`✅ 本機匯入完成：新增 ${created} 位、更新 ${updated} 位、略過 ${skipped} 位`);
      }
      $("csvImportModal").classList.add("hidden");
      await loadStudents();
    } catch (err) {
      toast(err?.message || "匯入失敗");
    } finally {
      btn.textContent = "確認批次建立（直接核准）";
      btn.disabled = false;
    }
  });

  // Full JSON Backup & Restore (admin only!)
  $("btnBackupJson")?.addEventListener("click", async () => {
    try {
      if (!backendOnline) {
        const localData = {
          version: 1,
          exportedAt: new Date().toISOString(),
          players: readJson(LOCAL_USERS_KEY, {}),
          mail: {},
        };
        const blob = new Blob([JSON.stringify(localData, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `紙雕小鎮_本機備份_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast("已下載本機 JSON 備份檔");
        return;
      }
      const r = await fetch("/api/players?backup=1", { credentials: "same-origin" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "備份失敗");
      const blob = new Blob([JSON.stringify(j, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `紙雕小鎮_完整備份_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      const cnt = Object.keys(j.players || {}).length;
      toast(`💾 已下載完整備份檔（含 ${cnt} 筆帳號與信件資料，請妥善保管勿公開！）`);
    } catch (err) {
      toast(err?.message || "備份失敗");
    }
  });

  $("btnRestoreJson")?.addEventListener("click", () => {
    const inp = $("restoreJsonInput");
    if (inp) { inp.value = ""; inp.click(); }
  });
  $("restoreJsonInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !parsed.players || typeof parsed.players !== "object") {
        toast("備份檔格式不正確（找不到 players 資料）");
        return;
      }
      const cnt = Object.keys(parsed.players).filter((k) => !k.startsWith("admin_")).length;
      if (!confirm(`確定要從此 JSON 備份檔還原約 ${cnt} 位學生資料嗎？\n（同帳號的進度、背包、農田、佈置與密碼會被備份內容覆蓋，不影響管理員帳號）`)) return;
      if (!backendOnline) {
        writeJson(LOCAL_USERS_KEY, parsed.players);
        toast("✅ 本機資料還原完成！");
        await loadStudents();
        return;
      }
      const r = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "admin_restore_backup", data: parsed }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "還原失敗");
      toast(`✅ 還原完成：共還原 ${j.restoredPlayers} 位學生、${j.restoredMailBoxes} 個信箱！`);
      await loadStudents();
    } catch (err) {
      toast(err?.message || "讀取或還原備份檔失敗");
    }
  });
}

function startFpsMeter() {
  const el = $("admFpsBadge");
  if (!el) return;
  let frames = 0;
  let last = performance.now();
  const loop = (now) => {
    frames++;
    const diff = now - last;
    if (diff >= 500) {
      const fps = Math.round((frames * 1000) / diff);
      el.textContent = `${fps} FPS`;
      el.style.background = fps >= 50 ? "#e6f5ec" : fps >= 30 ? "#fff4d8" : "#fae8e8";
      el.style.color = fps >= 50 ? "#246346" : fps >= 30 ? "#8c5a12" : "#a93b3b";
      frames = 0;
      last = now;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

bindEvents();
startFpsMeter();
fetch("/api/auth", { credentials: "same-origin" })
  .then((r) => r.json())
  .then((j) => { if (j?.user?.role === "admin") showWorkspace(); })
  .catch(() => {});
