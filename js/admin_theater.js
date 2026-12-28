// 《紙雕小鎮：小鎮劇場》Phase 5 後台管理模組（經 Debug RBAC / Edu / UI 三師審查精修版）
// 1. 對齊 .adm-kpi-box / .k-lbl / .k-val 樣式；搜尋與下拉篩選採局部 DOM 更新（不失焦、不中斷注音 IME）
// 2. postStaff 全程 try/catch 與 try/finally 防 _busy 卡死；完整 ARIA 與手機響應式
// 3. 修辭統計依「中文修辭／中文句型／英文句型」三群組分開呈現＋一鍵帶入派發任務

import { THEATER_RHETORIC, THEATER_REVIEW_TAGS, getTheaterActorById } from "./theater_data.js";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tierBadge(avg) {
  const num = Number.isFinite(Number(avg)) ? Number(avg) : 1;
  const n = Math.floor(num);
  if (n >= 3) return `<span class="badge" style="background:#fff0c2;color:#8c5a09;">🥇 大師 ${num.toFixed(1)}</span>`;
  if (n === 2) return `<span class="badge">🥈 生動 ${num.toFixed(1)}</span>`;
  return `<span class="badge badge-warn">🥉 初稿 ${num.toFixed(1)}</span>`;
}

function rhetName(id) {
  const d = THEATER_RHETORIC.find((x) => x.id === id);
  return d ? `${d.icon} ${d.name}` : id;
}

function tagLabel(id) {
  const t = THEATER_REVIEW_TAGS.find((x) => x.id === id);
  return t ? `${t.emoji} ${t.label}` : id;
}

function formatTs(ts) {
  const n = Number(ts || 0);
  if (!n) return "";
  try {
    const d = new Date(n);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  } catch { return ""; }
}

let _container = null;
let _toastFn = () => {};
let _subTab = "scripts"; // "scripts" | "assignments" | "analytics"
let _data = {
  staffRole: "admin",
  scripts: [],
  assignments: [],
  rhetoricTotals: {},
  validScriptCount: 0,
  publishedScriptCount: 0,
  availableClasses: [],
};
let _filter = { q: "", cls: "all", status: "all", lang: "all" };
let _previewId = "";
let _busy = false;
let _loadSeq = 0;
let _isComposing = false;
let _prefillAssign = null; // { lang, requiredPatterns }

function showToast(msg) {
  try { _toastFn(msg); } catch {}
}

async function fetchStaffTheater() {
  if (!_container) return;
  const seq = ++_loadSeq;
  try {
    const resp = await fetch("/api/theater?action=staff_list", { credentials: "same-origin" });
    const json = await resp.json().catch(() => ({ ok: false }));
    if (seq !== _loadSeq) return;
    if (!resp.ok || !json?.ok) {
      showToast(json?.error || "讀取劇場資料失敗");
      _container.innerHTML = `<div class="card"><p class="muted">⚠️ ${esc(json?.error || "尚未設定雲端資料庫或權限不足，無法載入劇場管理資料。")}</p></div>`;
      return;
    }
    _data = {
      staffRole: json.staffRole || "admin",
      scripts: Array.isArray(json.scripts) ? json.scripts : [],
      assignments: Array.isArray(json.assignments) ? json.assignments : [],
      rhetoricTotals: json.rhetoricTotals && typeof json.rhetoricTotals === "object" ? json.rhetoricTotals : {},
      validScriptCount: Number(json.validScriptCount || 0),
      publishedScriptCount: Number(json.publishedScriptCount || 0),
      availableClasses: Array.isArray(json.availableClasses) ? json.availableClasses : [],
    };
    renderPane();
  } catch {
    if (seq !== _loadSeq) return;
    _container.innerHTML = `<div class="card"><p class="muted">🌧 連線失敗，請稍後重新整理。</p></div>`;
  }
}

async function postStaff(payload) {
  try {
    const resp = await fetch("/api/theater", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await resp.json().catch(() => ({ ok: false }));
    return { ok: resp.ok && json?.ok !== false, json };
  } catch {
    return { ok: false, json: { error: "網路連線不穩，請稍後再試。" } };
  }
}

function getFilteredScripts() {
  const q = _filter.q.trim().toLowerCase();
  return (_data.scripts || []).filter((s) => {
    if (_filter.cls !== "all" && String(s.classCode || "") !== _filter.cls) return false;
    if (_filter.lang !== "all" && s.lang !== _filter.lang) return false;
    if (_filter.status === "featured" && !s.featured) return false;
    if (_filter.status === "published" && s.status !== "published") return false;
    if (_filter.status === "draft" && s.status !== "draft") return false;
    if (_filter.status === "hidden" && s.status !== "hidden") return false;
    if (_filter.status === "flagged" && !(Number(s.flaggedReviewCount || 0) > 0)) return false;
    if (q && !String(s.title || "").toLowerCase().includes(q) && !String(s.authorName || "").toLowerCase().includes(q)) return false;
    return true;
  });
}

function renderScriptRowsHtml() {
  const list = getFilteredScripts();
  if (!list.length) {
    return `<tr><td colspan="6" class="muted" style="text-align:center;padding:24px;">目前沒有符合條件的劇本。</td></tr>`;
  }
  return list.map((s) => {
    const flagCnt = Number(s.flaggedReviewCount || 0);
    const price = Number(s.ticketPrice || 0);
    return `
      <tr>
        <td>
          <strong>${esc(s.title)}</strong>
          <div class="muted" style="font-size:0.78rem;">${s.lang === "en" ? "🇬🇧 英文" : "🇹🇼 中文"} · ${Number(s.sceneCount || s.scenes?.length || 0)} 幕 ${flagCnt > 0 ? `<span class="badge badge-err">⚠️ ${flagCnt}</span>` : ""}</div>
        </td>
        <td>${esc(s.authorName)}<div class="muted" style="font-size:0.78rem;">${esc(s.classCode || "未分班")}</div></td>
        <td>${tierBadge(s.avgTier)}<div class="muted" style="font-size:0.78rem;">✨ ×${Number(s.originalStars || 0)}</div></td>
        <td>
          ${s.featured ? `<span class="badge" style="background:#ffe799;color:#5b3700;">🌟 老師精選</span>` : (s.status === "published" ? `<span class="badge">公演中</span>` : (s.status === "hidden" ? `<span class="badge badge-err">老師暫存</span>` : `<span class="badge badge-warn">草稿</span>`))}
          <div class="muted" style="font-size:0.78rem;">${s.featured || price <= 0 ? "免費" : `${price} 🪙`}</div>
        </td>
        <td>👀 ${Number(s.stats?.plays || 0)} · 👍 ${Number(s.stats?.likes || 0)} · 💬 ${Number(s.stats?.reviews || 0)}</td>
        <td>
          <div class="adm-th-actions-cell">
            <button type="button" class="btn btn-outline btn-sm" data-adm-th-prev="${esc(s.id)}">👁 預覽</button>
            ${s.status === "published" ? `<button type="button" class="btn btn-outline btn-sm" data-adm-th-feat="${esc(s.id)}" data-next="${s.featured ? "0" : "1"}">${s.featured ? "取消精選" : "🌟 設精選"}</button>` : ""}
            <button type="button" class="btn ${s.status === "hidden" ? "btn-primary" : "btn-danger"} btn-sm" data-adm-th-mod="${esc(s.id)}" data-next="${s.status === "hidden" ? "draft" : "hidden"}">${s.status === "hidden" ? "恢復草稿" : "暫存（不公開）"}</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function renderPreviewHtml(script) {
  if (!script) return "";
  const scenes = Array.isArray(script.scenes) ? script.scenes : [];
  const revs = Array.isArray(script.reviews) ? script.reviews : [];
  const asg = script.assignmentId ? _data.assignments.find((a) => a.id === script.assignmentId) : null;
  return `
    <div class="card" style="margin-top:12px; border:2px solid var(--primary); background:#fffdf8;" id="admThPreviewCard">
      <div class="card-header">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <h3 class="hand-title" style="font-size:1.05rem;">👁 預覽：${esc(script.title)}</h3>
          ${tierBadge(script.avgTier)}
          <span class="badge badge-blue">編劇：${esc(script.authorName)}（${esc(script.classCode || "未分班")}）</span>
          <span class="badge">✨ 原創星 ×${Number(script.originalStars || 0)}</span>
          ${asg ? `<span class="badge badge-warn">📝 ${esc(asg.title)}</span>` : ""}
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-adm-th-close-prev="1">✕ 關閉預覽</button>
      </div>
      ${script.modNote ? `<p class="badge badge-warn" style="margin-bottom:8px;display:inline-flex;">暫存備註：${esc(script.modNote)}</p>` : ""}
      <div style="display:grid; gap:8px; margin-bottom:12px;">
        <div class="muted" style="font-size:0.84rem;">
          角色：${(Array.isArray(script.castIds) ? script.castIds : []).map((id) => esc(`${getTheaterActorById(id).emoji} ${getTheaterActorById(id).name}`)).join("、")}
        </div>
        ${scenes.map((sc, i) => `
          <div style="padding:10px 12px; border-radius:12px; border:1px solid var(--border); background:#fff;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
              <strong>第 ${i + 1} 幕</strong>
              ${tierBadge(sc.tier || 1)}
              ${sc.usedSample ? `<span class="badge badge-warn">參考示範句</span>` : `<span class="badge">✨ 原創</span>`}
              ${[...(sc.detectedRhetoric || []), ...(sc.detectedPatterns || [])].map((rid) => `<span class="badge badge-blue">${esc(rhetName(rid))}</span>`).join("")}
            </div>
            <p style="margin:0; font-size:0.9rem; line-height:1.5;">${esc(sc.text || "（空白幕）")}</p>
          </div>
        `).join("")}
      </div>
      <h4 style="font-size:0.92rem; margin-bottom:6px;">💬 觀眾短評（${revs.length}）</h4>
      ${revs.length ? `
        <div style="display:grid; gap:6px;">
          ${revs.map((r) => `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;padding:8px 10px;border-radius:10px;border:1px solid ${r.flagged ? "#fda4af" : "var(--border)"};background:${r.flagged ? "#fff1f2" : "#fff"};">
              <div style="min-width:0;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:0.8rem;font-weight:700;">
                  <span>${esc(tagLabel(r.tag))}</span>
                  <span>${esc(r.viewerName)}（${esc(r.classCode || "未分班")}）</span>
                  <span class="muted" style="font-weight:500;">${esc(formatTs(r.ts))}</span>
                  ${r.flagged ? `<span class="badge badge-err">⚠️ 疑似不雅</span>` : ""}
                </div>
                <p style="margin:3px 0 0;font-size:0.86rem;">${esc(r.comment)}</p>
              </div>
              <button type="button" class="btn btn-danger btn-sm" data-adm-th-del-rev="${esc(script.id)}" data-adm-th-rev-uid="${esc(r.viewerUid)}">刪除短評</button>
            </div>
          `).join("")}
        </div>
      ` : `<p class="muted">目前尚無觀眾短評。</p>`}
    </div>
  `;
}

function renderScriptsSubTab() {
  const preview = _data.scripts.find((s) => s.id === _previewId) || null;
  return `
    <div class="card">
      <div class="card-header">
        <h2 class="hand-title" style="font-size:1.08rem;">📚 劇本審核、老師精選與短評管理</h2>
        <button type="button" class="btn btn-outline btn-sm" data-adm-th-refresh="1">↻ 重新整理</button>
      </div>
      <div class="adm-adv-filters" style="margin-bottom:10px;">
        <input type="search" id="admThSearch" class="adm-input adm-th-search" value="${esc(_filter.q)}" placeholder="搜尋劇名或學生姓名…" aria-label="搜尋劇名或學生姓名" />
        <select id="admThClass" class="adm-select" style="width:auto;" aria-label="篩選負責班級">
          <option value="all">全部負責班級</option>
          ${_data.availableClasses.map((c) => `<option value="${esc(c)}" ${_filter.cls === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
        <select id="admThStatus" class="adm-select" style="width:auto;" aria-label="篩選劇本狀態">
          <option value="all" ${_filter.status === "all" ? "selected" : ""}>全部狀態</option>
          <option value="published" ${_filter.status === "published" ? "selected" : ""}>公演中</option>
          <option value="featured" ${_filter.status === "featured" ? "selected" : ""}>🌟 老師精選</option>
          <option value="draft" ${_filter.status === "draft" ? "selected" : ""}>草稿</option>
          <option value="hidden" ${_filter.status === "hidden" ? "selected" : ""}>📌 老師暫存</option>
          <option value="flagged" ${_filter.status === "flagged" ? "selected" : ""}>⚠️ 含警示短評</option>
        </select>
        <select id="admThLang" class="adm-select" style="width:auto;" aria-label="篩選語言">
          <option value="all" ${_filter.lang === "all" ? "selected" : ""}>中／英全部</option>
          <option value="zh" ${_filter.lang === "zh" ? "selected" : ""}>中文</option>
          <option value="en" ${_filter.lang === "en" ? "selected" : ""}>英文</option>
        </select>
      </div>
      <div class="adm-table-wrap">
        <table>
          <thead>
            <tr>
              <th>劇名／語言</th>
              <th>編劇（班級）</th>
              <th>表現／原創星</th>
              <th>狀態／票價</th>
              <th>播放／讚／評</th>
              <th>管理操作</th>
            </tr>
          </thead>
          <tbody id="admThScriptsBody">${renderScriptRowsHtml()}</tbody>
        </table>
      </div>
    </div>
    <div id="admThPreviewWrap">${renderPreviewHtml(preview)}</div>
  `;
}

function renderAssignmentsSubTab() {
  const isAdm = _data.staffRole === "admin";
  const singleCls = !isAdm && _data.availableClasses.length === 1;
  const preLang = _prefillAssign?.lang || "zh";
  const prePats = new Set(_prefillAssign?.requiredPatterns || []);
  const zhRhet = THEATER_RHETORIC.filter((r) => r.group === "rhetoric");
  const zhPat = THEATER_RHETORIC.filter((r) => r.group === "pattern");
  const enPat = THEATER_RHETORIC.filter((r) => r.group === "en");

  const renderPatGroup = (label, items) => `
    <div style="margin-top:6px;">
      <div class="muted" style="font-size:0.76rem;font-weight:700;margin-bottom:4px;">${label}</div>
      <div class="sb-class-chips">
        ${items.map((r) => `
          <label class="sb-cls-chip" title="${esc(r.skeleton)}"><input type="checkbox" name="asgPat" value="${esc(r.id)}" ${prePats.has(r.id) ? "checked" : ""} /> ${esc(r.icon)} ${esc(r.name)} <small class="muted">(${esc(r.grade)})</small></label>
        `).join("")}
      </div>
    </div>
  `;

  return `
    <div class="adm-th-assign-grid">
      <div class="card">
        <h2 class="hand-title" style="font-size:1.08rem; margin-bottom:10px;">📝 派發主題劇本任務</h2>
        <form id="admThAssignForm" class="adm-form" style="max-width:none;">
          <div>
            <label for="asgTitle">任務標題</label>
            <input id="asgTitle" class="adm-input" maxlength="40" required placeholder="例：雨天的小鎮奇遇（挑戰轉折句）" />
          </div>
          <div>
            <label for="asgDesc">寫作引導說明</label>
            <textarea id="asgDesc" class="adm-textarea" maxlength="180" required placeholder="例：請寫出 3 幕故事，描述角色遇到小困難，後來如何互相幫忙！"></textarea>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <div style="flex:1;min-width:120px;">
              <label for="asgLang">語言</label>
              <select id="asgLang" class="adm-select">
                <option value="zh" ${preLang === "zh" ? "selected" : ""}>繁體中文</option>
                <option value="en" ${preLang === "en" ? "selected" : ""}>英文短劇</option>
              </select>
            </div>
            <div style="flex:1;min-width:120px;">
              <label for="asgMinScenes">最少幕數</label>
              <select id="asgMinScenes" class="adm-select">
                <option value="1">1 幕（低年級體驗）</option>
                <option value="2">2 幕（短篇）</option>
                <option value="3" selected>3 幕（可售票門檻）</option>
                <option value="4">4 幕</option>
                <option value="5">5 幕</option>
                <option value="6">6 幕</option>
              </select>
            </div>
            <div style="flex:1;min-width:140px;">
              <label for="asgDue">截止日（選填）</label>
              <input id="asgDue" type="date" class="adm-input" />
            </div>
          </div>
          <fieldset class="adm-th-fieldset">
            <legend>指派班級 ${isAdm ? "（不勾選＝全校）" : "（教師必選所屬班級）"}</legend>
            <div class="sb-class-chips">
              ${_data.availableClasses.length ? _data.availableClasses.map((c) => `
                <label class="sb-cls-chip"><input type="checkbox" name="asgCls" value="${esc(c)}" ${singleCls ? "checked" : ""} /> ${esc(c)}</label>
              `).join("") : `<span class="muted">目前尚未有指派班級資料</span>`}
            </div>
          </fieldset>
          <fieldset class="adm-th-fieldset">
            <legend>建議修辭／句型（選填，最多勾選 6 項）</legend>
            ${renderPatGroup("中文修辭（9）", zhRhet)}
            ${renderPatGroup("中文句型（5）", zhPat)}
            ${renderPatGroup("英文句型（4）", enPat)}
            <div id="asgPatHint" class="muted" style="font-size:0.76rem;margin-top:6px;">已選 ${prePats.size} / 6 項（將同步提示學生與 AI 編劇教練）</div>
          </fieldset>
          <button type="submit" class="btn btn-primary" id="btnAdmThSubmitAsg" ${(!isAdm && !_data.availableClasses.length) ? "disabled" : ""}>🚀 派發主題任務</button>
        </form>
      </div>
      <div class="card">
        <h2 class="hand-title" style="font-size:1.08rem; margin-bottom:10px;">📋 已派發任務（${_data.assignments.length}）</h2>
        <div id="admThAssignList" style="display:grid; gap:8px;">${renderAssignmentListHtml()}</div>
      </div>
    </div>
  `;
}

function renderAssignmentListHtml() {
  if (!_data.assignments.length) return `<p class="muted">目前尚未派發任何主題任務。</p>`;
  return _data.assignments.map((a) => `
    <div style="padding:10px 12px; border:1.5px solid var(--border); border-radius:12px; background:#fffdf8;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <strong>${esc(a.title)}</strong>
        <span class="badge ${a.active === false ? "badge-warn" : ""}">${a.active === false ? "已暫停" : "進行中"}</span>
      </div>
      <p class="muted" style="margin:4px 0;font-size:0.84rem;">${esc(a.promptDesc)}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:0.78rem;margin-bottom:6px;">
        <span class="badge badge-blue">${a.lang === "en" ? "英文" : "中文"} · ≥${Number(a.minScenes || 3)} 幕</span>
        <span class="badge">${Array.isArray(a.targetClasses) && a.targetClasses.length ? a.targetClasses.map(esc).join("、") : "全校班級"}</span>
        <span class="badge">繳交 ${Number(a.submissionCount || 0)} 部</span>
        ${a.dueDate ? `<span class="badge badge-warn">截止 ${esc(a.dueDate)}</span>` : ""}
      </div>
      ${Array.isArray(a.requiredPatterns) && a.requiredPatterns.length ? `
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px;">
          ${a.requiredPatterns.map((pid) => `<span class="badge badge-blue">${esc(rhetName(pid))}</span>`).join("")}
        </div>
      ` : ""}
      ${a.canEdit !== false ? `
        <div class="adm-th-actions-cell">
          <button type="button" class="btn btn-outline btn-sm" data-adm-th-asg-toggle="${esc(a.id)}" data-next="${a.active === false ? "1" : "0"}">${a.active === false ? "恢復開放" : "暫停任務"}</button>
          <button type="button" class="btn btn-danger btn-sm" data-adm-th-asg-del="${esc(a.id)}">刪除</button>
        </div>
      ` : `<div class="muted" style="font-size:0.75rem;">由管理員派發之全校任務</div>`}
    </div>
  `).join("");
}

function renderAnalyticsGroup(title, items, totals) {
  const rows = items.map((r) => ({ ...r, count: Number(totals[r.id] || 0) }))
    .sort((a, b) => b.count - a.count);
  const maxVal = Math.max(1, ...rows.map((r) => r.count));
  const usedCnt = rows.filter((r) => r.count > 0).length;
  return `
    <div style="margin-top:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
        <h3 style="font-size:0.96rem;margin:0;">${title}</h3>
        <span class="badge">已涵蓋 ${usedCnt} / ${rows.length} 種</span>
      </div>
      <div style="display:grid; gap:7px;">
        ${rows.map((r) => {
          const pct = Math.round((r.count / maxVal) * 100);
          return `
            <div class="adm-th-rhet-row">
              <div style="font-weight:700;">${esc(r.icon)} ${esc(r.name)} <span class="muted" style="font-size:0.74rem;">(${esc(r.grade)})</span></div>
              <div class="adm-th-rhet-track">
                <div class="adm-th-rhet-fill" style="width:${r.count > 0 ? pct : 0}%;"></div>
              </div>
              <div class="adm-th-rhet-cnt ${r.count === 0 ? "is-zero" : ""}">${r.count} 次</div>
              ${r.count === 0 ? `<button type="button" class="btn btn-outline btn-sm" data-adm-th-quick-asg="${esc(r.id)}" data-lang="${r.lang === "en" ? "en" : "zh"}">派發練習</button>` : `<span></span>`}
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function renderAnalyticsSubTab() {
  const totals = _data.rhetoricTotals || {};
  return `
    <div class="card">
      <div class="card-header">
        <h2 class="hand-title" style="font-size:1.08rem;">📊 班級修辭與句型使用分布</h2>
        <span class="badge">有效樣本 ${_data.validScriptCount} 部（公演 ${_data.publishedScriptCount} 部，已排除暫存）</span>
      </div>
      <p class="muted" style="margin-bottom:6px;">已分中文修辭、中文句型與英文句型呈現；同一詞句若符合多項修辭規則會分別計次。0 次項目可一鍵帶入「派發主題任務」！</p>
      ${renderAnalyticsGroup("🌟 中文修辭（9）", THEATER_RHETORIC.filter((r) => r.group === "rhetoric"), totals)}
      ${renderAnalyticsGroup("🧩 中文句型（5）", THEATER_RHETORIC.filter((r) => r.group === "pattern"), totals)}
      ${renderAnalyticsGroup("🇬🇧 英文句型（4）", THEATER_RHETORIC.filter((r) => r.group === "en"), totals)}
    </div>
  `;
}

function renderPane() {
  if (!_container) return;
  const scripts = _data.scripts || [];
  const pubCnt = scripts.filter((s) => s.status === "published").length;
  const featCnt = scripts.filter((s) => s.featured).length;
  const hiddenCnt = scripts.filter((s) => s.status === "hidden").length;
  const flagCnt = scripts.filter((s) => Number(s.flaggedReviewCount || 0) > 0).length;

  _container.innerHTML = `
    <div class="adm-kpi-strip" style="margin-bottom:12px;">
      <div class="adm-kpi-box"><div class="k-lbl">劇本總數</div><div class="k-val">${scripts.length}</div></div>
      <div class="adm-kpi-box"><div class="k-lbl">公演中</div><div class="k-val">${pubCnt}</div></div>
      <div class="adm-kpi-box"><div class="k-lbl">🌟 老師精選</div><div class="k-val">${featCnt}</div></div>
      <div class="adm-kpi-box"><div class="k-lbl">警示短評 / 暫存</div><div class="k-val">${flagCnt} / ${hiddenCnt}</div></div>
      <div class="adm-kpi-box"><div class="k-lbl">主題任務</div><div class="k-val">${_data.assignments.length}</div></div>
    </div>
    <div class="admin-filter-pills" role="tablist" aria-label="劇場管理子分頁" style="margin-bottom:12px;">
      <button type="button" role="tab" aria-selected="${_subTab === "scripts" ? "true" : "false"}" class="admin-filter-pill ${_subTab === "scripts" ? "is-active" : ""}" data-adm-th-sub="scripts">📚 劇本審核與精選</button>
      <button type="button" role="tab" aria-selected="${_subTab === "assignments" ? "true" : "false"}" class="admin-filter-pill ${_subTab === "assignments" ? "is-active" : ""}" data-adm-th-sub="assignments">📝 派發主題任務</button>
      <button type="button" role="tab" aria-selected="${_subTab === "analytics" ? "true" : "false"}" class="admin-filter-pill ${_subTab === "analytics" ? "is-active" : ""}" data-adm-th-sub="analytics">📊 修辭使用統計</button>
    </div>
    ${_subTab === "assignments" ? renderAssignmentsSubTab() : (_subTab === "analytics" ? renderAnalyticsSubTab() : renderScriptsSubTab())}
  `;
  _prefillAssign = null;
}

function updateScriptsTableInPlace() {
  const tbody = _container?.querySelector("#admThScriptsBody");
  if (tbody) tbody.innerHTML = renderScriptRowsHtml();
}

function updatePreviewInPlace() {
  const wrap = _container?.querySelector("#admThPreviewWrap");
  if (!wrap) return;
  const preview = _data.scripts.find((s) => s.id === _previewId) || null;
  wrap.innerHTML = renderPreviewHtml(preview);
}

function bindOnce(el) {
  if (el._admThBound) return;
  el._admThBound = true;

  el.addEventListener("compositionstart", (e) => {
    if (e.target?.id === "admThSearch") _isComposing = true;
  });
  el.addEventListener("compositionend", (e) => {
    if (e.target?.id === "admThSearch") {
      _isComposing = false;
      _filter.q = String(e.target.value || "");
      updateScriptsTableInPlace();
    }
  });

  el.addEventListener("click", async (e) => {
    const sub = e.target.closest("[data-adm-th-sub]");
    if (sub) { _subTab = sub.dataset.admThSub || "scripts"; renderPane(); return; }
    if (e.target.closest("[data-adm-th-refresh]")) { fetchStaffTheater(); return; }
    const prev = e.target.closest("[data-adm-th-prev]");
    if (prev) {
      _previewId = prev.dataset.admThPrev || "";
      updatePreviewInPlace();
      el.querySelector("#admThPreviewCard")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
    if (e.target.closest("[data-adm-th-close-prev]")) { _previewId = ""; updatePreviewInPlace(); return; }
    const qAsg = e.target.closest("[data-adm-th-quick-asg]");
    if (qAsg) {
      _prefillAssign = { lang: qAsg.dataset.lang || "zh", requiredPatterns: [qAsg.dataset.admThQuickAsg] };
      _subTab = "assignments";
      renderPane();
      return;
    }

    const feat = e.target.closest("[data-adm-th-feat]");
    if (feat && !_busy) {
      _busy = true;
      try {
        const next = feat.dataset.next === "1";
        const { ok, json } = await postStaff({ action: "staff_feature", id: feat.dataset.admThFeat, featured: next });
        showToast(ok ? (next ? "🌟 已設為老師精選（全校免費看）！" : "已取消精選標記（恢復原設定票價）。") : (json?.error || "操作失敗"));
        if (ok) await fetchStaffTheater();
      } finally { _busy = false; }
      return;
    }
    const mod = e.target.closest("[data-adm-th-mod]");
    if (mod && !_busy) {
      const next = mod.dataset.next;
      let modNote = "";
      if (next === "hidden") {
        if (!window.confirm("確定將此劇本設為「老師暫存（不公開）」嗎？\n・若原為老師精選，將自動取消精選\n・日後恢復時會回到「草稿」狀態（需由學生重新掛牌）")) return;
        const entered = window.prompt("（選填）留給學生的修改建議：", "");
        if (entered === null) return;
        modNote = entered.trim().slice(0, 120);
      }
      _busy = true;
      try {
        const { ok, json } = await postStaff({ action: "staff_moderate", id: mod.dataset.admThMod, status: next, modNote });
        showToast(ok ? (next === "hidden" ? "📌 已暫存（不公開）。" : "已恢復為草稿狀態。") : (json?.error || "操作失敗"));
        if (ok) await fetchStaffTheater();
      } finally { _busy = false; }
      return;
    }
    const delRev = e.target.closest("[data-adm-th-del-rev]");
    if (delRev && !_busy) {
      if (!window.confirm("確定刪除這則觀眾短評嗎？\n・刪除後無法復原，也不會自動通知留言學生\n・若此則原已計入人氣，將同步扣除 1 個讚數與排行榜分數")) return;
      _busy = true;
      try {
        const { ok, json } = await postStaff({ action: "staff_delete_review", id: delRev.dataset.admThDelRev, viewerUid: delRev.dataset.admThRevUid });
        showToast(ok ? "🗑 已刪除短評。" : (json?.error || "刪除失敗"));
        if (ok) await fetchStaffTheater();
      } finally { _busy = false; }
      return;
    }
    const asgTog = e.target.closest("[data-adm-th-asg-toggle]");
    if (asgTog && !_busy) {
      _busy = true;
      try {
        const { ok, json } = await postStaff({ action: "staff_toggle_assignment", id: asgTog.dataset.admThAsgToggle, active: asgTog.dataset.next === "1" });
        showToast(ok ? "已更新任務狀態。" : (json?.error || "更新失敗"));
        if (ok) await fetchStaffTheater();
      } finally { _busy = false; }
      return;
    }
    const asgDel = e.target.closest("[data-adm-th-asg-del]");
    if (asgDel && !_busy) {
      if (!window.confirm("確定永久刪除這項主題任務嗎？")) return;
      _busy = true;
      try {
        const { ok, json } = await postStaff({ action: "staff_delete_assignment", id: asgDel.dataset.admThAsgDel });
        showToast(ok ? "🗑 已刪除任務。" : (json?.error || "刪除失敗"));
        if (ok) await fetchStaffTheater();
      } finally { _busy = false; }
    }
  });

  el.addEventListener("input", (e) => {
    if (e.target?.id === "admThSearch") {
      if (_isComposing) return;
      _filter.q = String(e.target.value || "");
      clearTimeout(el._admThSearchTimer);
      el._admThSearchTimer = setTimeout(() => updateScriptsTableInPlace(), 150);
    }
  });
  el.addEventListener("change", (e) => {
    if (e.target?.id === "admThClass") { _filter.cls = e.target.value; updateScriptsTableInPlace(); return; }
    if (e.target?.id === "admThStatus") { _filter.status = e.target.value; updateScriptsTableInPlace(); return; }
    if (e.target?.id === "admThLang") { _filter.lang = e.target.value; updateScriptsTableInPlace(); return; }
    if (e.target?.name === "asgPat") {
      const checked = el.querySelectorAll('input[name="asgPat"]:checked');
      if (checked.length > 6) {
        e.target.checked = false;
        showToast("每項任務最多建議勾選 6 種修辭／句型喔！");
      }
      const n = el.querySelectorAll('input[name="asgPat"]:checked').length;
      const hint = el.querySelector("#asgPatHint");
      if (hint) hint.textContent = `已選 ${n} / 6 項（將同步提示學生與 AI 編劇教練）`;
    }
  });
  el.addEventListener("submit", async (e) => {
    if (e.target?.id !== "admThAssignForm" || _busy) return;
    e.preventDefault();
    const form = e.target;
    const title = form.querySelector("#asgTitle")?.value?.trim() || "";
    const promptDesc = form.querySelector("#asgDesc")?.value?.trim() || "";
    if (!title || !promptDesc) { showToast("請填寫任務標題與寫作引導說明！"); return; }
    const targetClasses = [...form.querySelectorAll('input[name="asgCls"]:checked')].map((x) => x.value);
    if (_data.staffRole === "teacher" && !targetClasses.length) {
      showToast("教師請至少勾選一個您負責的班級！");
      return;
    }
    const lang = form.querySelector("#asgLang")?.value || "zh";
    const minScenes = Number(form.querySelector("#asgMinScenes")?.value || 3);
    const dueDate = form.querySelector("#asgDue")?.value || "";
    const requiredPatterns = [...form.querySelectorAll('input[name="asgPat"]:checked')].map((x) => x.value).slice(0, 6);
    const btn = form.querySelector("#btnAdmThSubmitAsg");
    _busy = true;
    if (btn) btn.disabled = true;
    try {
      const { ok, json } = await postStaff({ action: "staff_create_assignment", title, promptDesc, lang, minScenes, dueDate, targetClasses, requiredPatterns });
      showToast(ok ? "🚀 主題任務已派發！學生會在「我的劇本」看見喔！" : (json?.error || "派發失敗"));
      if (ok) await fetchStaffTheater();
    } finally {
      _busy = false;
      if (btn?.isConnected) btn.disabled = false;
    }
  });
}

export function mountAdminTheaterPane(containerEl, toastFn) {
  _container = containerEl;
  _toastFn = toastFn || (() => {});
  if (!_container) return;
  bindOnce(_container);
  _container.innerHTML = `<div class="card"><p class="muted">🎭 載入劇場管理資料中…</p></div>`;
  fetchStaffTheater();
}
