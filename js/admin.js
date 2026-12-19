// 《紙雕小鎮：打字物語》管理後台邏輯（比照會考網操作體驗，移除無關功能）
import { TOWN_LANDMARKS } from "./town_data.js";
import { calcLevelFromXp, getRankTitle } from "./typing_engine.js";

const AI_CFG_KEY = "typing_town_ai_cfg_v1";
const LOCAL_PROFILE_KEY = "typing_town_profile_v1";
const LOCAL_USERS_KEY = "typing_town_local_users_v1";
const LOCAL_BOARD_KEY = "typing_town_local_board_v1";

const $ = (id) => document.getElementById(id);
let allStudents = [];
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
        $("admModeSub").textContent = "✅ 已連線 Firebase Realtime Database（typing_town）";
        $("fbStatusBox").textContent = "✅ Firebase RTDB 雲端資料庫連線正常";
        $("fbStatusBox").classList.remove("badge-warn");
        renderAll();
        return;
      }
    }
  } catch {}

  backendOnline = false;
  $("admModeSub").textContent = "🧪 本機模式（部署並填入 Firebase 環境變數後自動同步）";
  $("fbStatusBox").textContent = "⚠️ 目前為本機 LocalStorage 模式";
  const map = new Map();
  const cur = readJson(LOCAL_PROFILE_KEY, null);
  if (cur?.uid) map.set(cur.uid, cur);
  const users = readJson(LOCAL_USERS_KEY, {});
  Object.values(users).forEach((u) => { if (u?.profile?.uid) map.set(u.profile.uid, u.profile); });
  const board = readJson(LOCAL_BOARD_KEY, []);
  board.forEach((b) => { if (b?.uid && !map.has(b.uid)) map.set(b.uid, b); });
  allStudents = [...map.values()];
  renderAll();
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
  renderStats();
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
  const badge = $("adminPendingBadge");
  badge.textContent = String(cnt.pending);
  badge.classList.toggle("hidden", cnt.pending === 0);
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

  box.innerHTML = list.map((u) => {
    const st = u.status || "approved";
    const isAdmin = u.role === "admin";
    const checked = selectedUids.has(u.uid);
    const { level } = calcLevelFromXp(u.xp || 0);
    const rk = getRankTitle(u.xp || 0);
    const stPill = st === "pending"
      ? '<span class="badge badge-warn">待核准</span>'
      : st === "rejected"
        ? '<span class="badge badge-err">已拒絕</span>'
        : '<span class="badge">已核准</span>';
    const weak = Object.entries(u.weakChars || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, n]) => `${esc(c)}(${n})`).join("、") || "無";

    return `
      <div class="admin-user-card${checked ? " is-selected" : ""}" data-uid="${esc(u.uid)}">
        ${isAdmin ? '<span style="width:18px;"></span>' : `<input type="checkbox" class="adm-row-chk" data-chk="${esc(u.uid)}" ${checked ? "checked" : ""} />`}
        <div class="tt-uc-main">
          <div class="tt-uc-top">
            <strong style="font-size:0.98rem;">${esc(u.displayName || "未命名")}</strong>
            ${u.seatNo ? `<span class="badge">${esc(u.seatNo)}號</span>` : ""}
            ${u.email ? `<span class="muted" style="font-size:0.8rem;">(${esc(u.email)})</span>` : ""}
            ${isAdmin ? '<span class="badge badge-warn">管理員</span>' : stPill}
            <span class="badge">Lv.${level} ${rk.title}</span>
            <span class="muted" style="font-size:0.8rem;">${u.bestCpm || 0} 字/分 · ${u.avgAccuracy ?? 100}% · 常錯字：${weak}</span>
          </div>
          <div class="tt-uc-fields">
            <label class="tt-uc-field">XP <input type="number" data-f="xp" value="${Number(u.xp || 0)}" min="0" /></label>
            <label class="tt-uc-field">🪙 <input type="number" data-f="coins" value="${Number(u.coins || 0)}" min="0" /></label>
            <label class="tt-uc-field">⚡ <input type="number" data-f="energy" value="${Number(u.energy ?? 100)}" min="0" max="100" /></label>
          </div>
        </div>
        <div class="tt-uc-actions">
          ${!isAdmin && st !== "approved" ? `<button type="button" class="btn btn-primary btn-sm" data-status="${esc(u.uid)}" data-next="approved">核准</button>` : ""}
          ${!isAdmin && st === "approved" ? `<button type="button" class="btn btn-outline btn-sm" data-status="${esc(u.uid)}" data-next="rejected">拒絕</button>` : ""}
          <button type="button" class="btn btn-outline btn-sm" data-save="${esc(u.uid)}">儲存</button>
          <button type="button" class="btn btn-outline btn-sm" data-bonus="${esc(u.uid)}">+100🪙</button>
          ${!isAdmin ? `<button type="button" class="btn btn-danger btn-sm" data-del="${esc(u.uid)}">刪除</button>` : ""}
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
      renderStats();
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

  box.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", () => deleteUsers([btn.getAttribute("data-del")]));
  });
}

async function applyStatus(uids, status) {
  if (!uids.length) return;
  if (backendOnline) {
    await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "admin_batch_status", uids, status }),
    });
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
    await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "admin_delete", uids }),
    });
  }
  allStudents = allStudents.filter((u) => !uids.includes(u.uid));
  selectedUids.clear();
  renderAll();
  toast(`已刪除 ${uids.length} 筆帳號`);
}

async function saveStudentStats(st) {
  if (backendOnline) {
    await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "admin_update", uid: st.uid, xp: st.xp, coins: st.coins, energy: st.energy }),
    });
    return;
  }
  const cur = readJson(LOCAL_PROFILE_KEY, null);
  if (cur?.uid === st.uid) writeJson(LOCAL_PROFILE_KEY, { ...cur, xp: st.xp, coins: st.coins, energy: st.energy });
}

function renderStats() {
  $("statCount").textContent = String(allStudents.length);
  $("statPending").textContent = String(allStudents.filter((u) => u.status === "pending").length);
  const avgAcc = allStudents.length ? Math.round(allStudents.reduce((s, u) => s + (u.avgAccuracy ?? 100), 0) / allStudents.length) : 0;
  $("statAcc").textContent = `${avgAcc}%`;
  const best = allStudents.reduce((m, u) => Math.max(m, Number(u.bestCpm || 0)), 0);
  $("statBestCpm").textContent = `${best} 字/分`;
  $("statXp").textContent = allStudents.reduce((s, u) => s + Number(u.xp || 0), 0).toLocaleString();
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
  const header = ["姓名", "帳號", "狀態", "等級", "階級", "XP", "金幣", "能量", "最高字速", "平均正確率"];
  const rows = allStudents.map((u) => {
    const { level } = calcLevelFromXp(u.xp || 0);
    return [u.displayName || "", u.email || "", u.status || "approved", level, getRankTitle(u.xp || 0).title, u.xp || 0, u.coins || 0, u.energy ?? 100, u.bestCpm || 0, u.avgAccuracy ?? 100];
  });
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  a.download = "紙雕小鎮_帳號與成績.csv";
  a.click();
}

function showWorkspace() {
  $("adminGate").classList.add("hidden");
  $("adminApp").classList.remove("hidden");
  loadStudents();
  renderCurriculum();
  const cfg = readJson(AI_CFG_KEY, {}) || {};
  $("aiProvider").value = cfg.provider || "gemini";
  $("aiModel").value = cfg.model || "";
  $("aiApiKey").value = cfg.apiKey || "";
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
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => {});
    location.reload();
  });

  // Subtabs
  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.getAttribute("data-admin-tab");
      document.querySelectorAll("[data-admin-tab]").forEach((b) => b.classList.toggle("active", b === btn));
      $("adminPaneUsers").classList.toggle("active", t === "users");
      $("adminPaneAnalytics").classList.toggle("active", t === "analytics");
      $("adminPaneSettings").classList.toggle("active", t === "settings");
    });
  });

  // Filters & search
  document.querySelectorAll("[data-admin-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.getAttribute("data-admin-filter");
      document.querySelectorAll("[data-admin-filter]").forEach((b) => b.classList.toggle("is-active", b === btn));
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

  $("btnSaveAi").addEventListener("click", () => {
    writeJson(AI_CFG_KEY, { provider: $("aiProvider").value, model: $("aiModel").value.trim(), apiKey: $("aiApiKey").value.trim() });
    toast("🤖 已儲存");
  });
  $("btnClearAi").addEventListener("click", () => {
    localStorage.removeItem(AI_CFG_KEY);
    $("aiApiKey").value = "";
    toast("已清除臨時金鑰");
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
  $("btnCancelCsvImport").addEventListener("click", () => $("csvImportModal").classList.add("hidden"));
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
    const iUser = Math.max(0, headers.findIndex((h) => h.includes("帳號")));
    const iName = Math.max(1, headers.findIndex((h) => h.includes("全名") || h.includes("姓名")));
    const iGender = headers.findIndex((h) => h.includes("性別"));
    const iSeat = headers.findIndex((h) => h.includes("座號"));

    parsedCsvUsers = [];
    for (let r = 1; r < lines.length; r++) {
      const cols = parseCsvLine(lines[r]);
      const username = (cols[iUser] || "").trim().toLowerCase();
      const displayName = (cols[iName] || "").trim();
      if (!username || !displayName) continue;
      parsedCsvUsers.push({
        username,
        displayName,
        gender: iGender >= 0 ? (cols[iGender] || "").trim() : "",
        seatNo: iSeat >= 0 ? (cols[iSeat] || "").trim() : "",
      });
    }

    $("csvPreviewMeta").textContent = `已解析 ${parsedCsvUsers.length} 位學生`;
    $("csvPreviewTbody").innerHTML = parsedCsvUsers.map((u) => `
      <tr>
        <td>${esc(u.seatNo || "—")}</td>
        <td><code>${esc(u.username)}</code></td>
        <td><strong>${esc(u.displayName)}</strong></td>
        <td>${esc(u.gender || "—")}</td>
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
    try {
      if (backendOnline) {
        const resp = await fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ action: "admin_bulk_import", users: parsedCsvUsers, passMode, defaultPassword }),
        });
        const json = await resp.json();
        if (!json.ok) throw new Error(json.error || "匯入失敗");
        toast(`✅ 匯入完成：新增 ${json.created} 位、略過 ${json.skipped} 位（已存在）`);
      } else {
        const users = readJson(LOCAL_USERS_KEY, {});
        let created = 0, skipped = 0;
        for (const row of parsedCsvUsers) {
          if (users[row.username]) { skipped++; continue; }
          users[row.username] = {
            password: passMode === "same_as_username" ? row.username : defaultPassword,
            profile: { uid: "local_" + row.username, displayName: row.displayName, email: row.username, seatNo: row.seatNo, gender: row.gender, role: "student", status: "approved", xp: 0, coins: 120, energy: 100 },
          };
          created++;
        }
        writeJson(LOCAL_USERS_KEY, users);
        toast(`✅ 本機匯入完成：新增 ${created} 位、略過 ${skipped} 位`);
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
}

bindEvents();
fetch("/api/auth", { credentials: "same-origin" })
  .then((r) => r.json())
  .then((j) => { if (j?.user?.role === "admin") showWorkspace(); })
  .catch(() => {});
