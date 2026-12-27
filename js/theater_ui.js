// 《紙雕小鎮：小鎮劇場》Phase 1 整頁彈窗 UI 殼層（經 Debug/Edu/UI 審查精修）
// 三大分頁：🎬 正在熱映（示範劇本）／✍️ 編劇創作室（全角色＋16 動作＋18 修辭句型＋即時預解析）／📁 我的劇本（預留教師命題）

import {
  THEATER_ACTOR_GROUPS,
  THEATER_ACTORS,
  THEATER_ACTIONS,
  THEATER_RHETORIC,
  THEATER_BACKDROPS,
  THEATER_ECONOMY,
  THEATER_DEMO_SCRIPTS,
  getTheaterActorById,
  getTheaterActorsByGroup,
  getTheaterBackdropById,
  getTheaterRhetoricDef,
  createEmptyScript,
} from "./theater_data.js";
import { parseSceneLocally } from "./theater_parser.js";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tierBadgeText(t) {
  if (t >= 3) return "🥇 劇場大師";
  if (t === 2) return "🥈 生動演出";
  return "🥉 初稿彩排";
}

function tierBadgeCls(t) {
  if (t >= 3) return "tt-th-tier-pill t3";
  if (t === 2) return "tt-th-tier-pill t2";
  return "tt-th-tier-pill";
}

function formatFloorCaption(parseRes) {
  const ids = [...(parseRes?.detectedRhetoric || []), ...(parseRes?.detectedPatterns || [])];
  if (!ids.length) return "橫向 2.5D 紙偶戲台（Phase 2 將啟用完整動畫、幕簾開闔與音效）";
  const names = ids.map((id) => getTheaterRhetoricDef(id)?.name).filter(Boolean);
  return `✨ 偵測觸發：${names.join("、")}`;
}

export function renderActorPortraitHtml(actor, { mini = false, labelled = false } = {}) {
  const a = typeof actor === "string" ? getTheaterActorById(actor) : actor;
  if (!a) return `<span aria-hidden="true">❓</span>`;
  const hideAttr = labelled ? `aria-hidden="true"` : `role="img" aria-label="${esc(a.name)}"`;
  if (a.render === "player") {
    return `<span ${hideAttr}>🧑‍🎨</span>`;
  }
  if (a.render === "sheet2x2" && a.sheet) {
    return `<div class="tt-th-puppet-sheet2" style="background-image:url('${esc(a.sheet)}');" ${hideAttr}></div>`;
  }
  if (a.render === "sheet12x4" && a.sheet) {
    return `<div class="tt-th-puppet-sheet12" style="background-image:url('${esc(a.sheet)}');" ${hideAttr}></div>`;
  }
  if (a.render === "single" && a.sheet) {
    return `<img src="${esc(a.sheet)}" alt="${labelled ? "" : esc(a.name)}" loading="lazy" />`;
  }
  if (a.render === "svg_puppet") {
    const p = a.palette || { body: "#6f8d7a", belly: "#faf3e2", accent: "#e2b25c" };
    return `
      <svg viewBox="0 0 64 64" width="${mini ? 34 : 56}" height="${mini ? 34 : 56}" ${hideAttr}>
        <rect x="10" y="12" width="44" height="44" rx="14" fill="${esc(p.body)}" stroke="#3f2d1e" stroke-width="3"/>
        <ellipse cx="32" cy="40" rx="13" ry="11" fill="${esc(p.belly)}"/>
        <circle cx="24" cy="27" r="4" fill="#fff"/><circle cx="25" cy="27" r="2" fill="#2b2119"/>
        <circle cx="40" cy="27" r="4" fill="#fff"/><circle cx="39" cy="27" r="2" fill="#2b2119"/>
        <path d="M18 12 L24 4 L30 12 M34 12 L40 4 L46 12" fill="${esc(p.accent)}" stroke="#3f2d1e" stroke-width="2" stroke-linejoin="round"/>
        <text x="32" y="45" text-anchor="middle" font-size="14">${esc(a.emoji)}</text>
      </svg>
    `;
  }
  return `<span ${hideAttr}>${esc(a.emoji)}</span>`;
}

let _modalEl = null;
let _ctx = null;
let _prevFocusEl = null;
let _backdropDownOnSelf = false;
let _isComposing = false;
let _activeTab = "studio"; // "showing" | "studio" | "mine"
let _actorGroup = "special";
let _cueTab = "rhetoric";  // "actions" | "rhetoric" | "pattern" | "en"
let _draft = createEmptyScript({
  title: "吉古拉的新朋友",
  backdropId: "plaza",
  lang: "zh",
});
let _lastParse = null;
let _statusText = `🎭 歡迎來到紙雕大劇場！已載入全部 ${THEATER_ACTORS.length} 位角色與 ${THEATER_ACTIONS.length + THEATER_RHETORIC.length} 項動作／修辭句型規則。`;

function ensureModalDom() {
  if (_modalEl && _modalEl.isConnected) return _modalEl;
  const el = document.createElement("div");
  el.id = "theaterModal";
  el.className = "tt-modal-backdrop tt-theater-backdrop hidden";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "theaterDialogTitle");
  el.innerHTML = `
    <div class="tt-theater-shell">
      <header class="tt-th-head">
        <div class="tt-th-title-wrap">
          <h2 id="theaterDialogTitle">🎭 紙雕大劇場</h2>
          <span class="tt-th-badge">全角色 ${THEATER_ACTORS.length} 位</span>
        </div>
        <nav class="tt-th-tabs" role="tablist" aria-label="劇場分頁">
          <button type="button" role="tab" aria-selected="false" class="tt-th-tab" data-th-tab="showing">🎬 正在熱映</button>
          <button type="button" role="tab" aria-selected="false" class="tt-th-tab" data-th-tab="studio">✍️ 編劇創作室</button>
          <button type="button" role="tab" aria-selected="false" class="tt-th-tab" data-th-tab="mine">📁 我的劇本</button>
        </nav>
        <button type="button" class="tt-th-close" id="btnCloseTheater" aria-label="關閉劇場">✕</button>
      </header>
      <main class="tt-th-body" id="theaterBody"></main>
      <footer class="tt-th-foot" id="theaterFoot" role="status" aria-live="polite"></footer>
    </div>
  `;
  document.body.appendChild(el);
  el.querySelector("#btnCloseTheater")?.addEventListener("click", closeTheaterModal);
  el.addEventListener("mousedown", (e) => { _backdropDownOnSelf = (e.target === el); });
  el.addEventListener("click", (e) => {
    if (e.target === el && _backdropDownOnSelf) closeTheaterModal();
    else if (e.target !== el) handleModalClick(e);
    _backdropDownOnSelf = false;
  });
  el.addEventListener("compositionstart", (e) => {
    if (e.target?.id === "thSceneInput") _isComposing = true;
  });
  el.addEventListener("compositionend", (e) => {
    if (e.target?.id === "thSceneInput") {
      _isComposing = false;
      syncLiveStudioMetrics(e.target.value);
    }
  });
  el.addEventListener("input", handleModalInput);
  _modalEl = el;
  return el;
}

function renderStagePreviewHtml(backdrop, castIds, parseRes) {
  const bg = getTheaterBackdropById(backdrop);
  const cast = (castIds || []).slice(0, 4).map((id) => getTheaterActorById(id));
  const tier = parseRes?.performanceTier || 1;
  return `
    <div class="tt-th-stage-box" style="background:linear-gradient(180deg, ${esc(bg.sky[0])} 0%, ${esc(bg.sky[1])} 100%);">
      <div class="tt-th-curtain-top"></div>
      <div class="tt-th-curtain-side left"></div>
      <div class="tt-th-curtain-side right"></div>
      <div class="tt-th-stage-status" id="thStageStatus">${tier >= 3 ? "🥇 大師聚光" : (tier === 2 ? "🥈 生動演出" : "🥉 初稿彩排")} · ${esc(bg.name)}</div>
      <div class="tt-th-hills" style="background:linear-gradient(180deg, ${esc(bg.hills[0])} 0%, ${esc(bg.hills[1])} 100%);"></div>
      <div class="tt-th-actors-row" id="thActorsRow">
        ${cast.map((a) => `
          <div class="tt-th-puppet">
            <div class="tt-th-puppet-ava">${renderActorPortraitHtml(a, { labelled: true })}</div>
            <span class="tt-th-puppet-name">${esc(a.name)}</span>
          </div>
        `).join("")}
      </div>
      <div class="tt-th-floor" style="background:${esc(bg.floor)};">
        <span class="tt-th-floor-cap" id="thFloorCaption">${esc(formatFloorCaption(parseRes))}</span>
      </div>
    </div>
  `;
}

function renderCueCardsHtml(parseRes) {
  const hitSet = new Set([
    ...(parseRes?.detectedRhetoric || []),
    ...(parseRes?.detectedPatterns || []),
    ...(parseRes?.actions || []).map((a) => a.cmd),
  ]);
  if (_cueTab === "actions") {
    return THEATER_ACTIONS.map((act) => `
      <div class="tt-th-cue-card ${hitSet.has(act.id) ? "is-hit" : ""}">
        <strong>${esc(act.icon)} ${esc(act.name)}</strong>
        <small>可寫：${esc(act.hints.join("、"))}</small>
      </div>
    `).join("");
  }
  const items = THEATER_RHETORIC.filter((r) => r.group === _cueTab);
  return items.map((r) => `
    <div class="tt-th-cue-card ${hitSet.has(r.id) ? "is-hit" : ""}">
      <strong>${esc(r.icon)} ${esc(r.name)} <span class="tt-th-small-muted">(${esc(r.grade)}年級)</span></strong>
      <small>句式：${esc(r.skeleton)}</small>
      <small>特效：${esc(r.stageDesc)}</small>
    </div>
  `).join("");
}

function renderCastGridHtml() {
  const actorsInGroup = getTheaterActorsByGroup(_actorGroup);
  return actorsInGroup.map((a) => `
    <button type="button" class="tt-th-actor-btn ${_draft.castIds.includes(a.id) ? "selected" : ""}" data-th-actor="${esc(a.id)}" title="${esc(a.name)}" aria-pressed="${_draft.castIds.includes(a.id) ? "true" : "false"}">
      <div class="tt-th-actor-mini">${renderActorPortraitHtml(a, { mini: true, labelled: true })}</div>
      <span>${esc(a.name)}</span>
    </button>
  `).join("");
}

function renderStudioTab() {
  const scene = _draft.scenes[0];
  _lastParse = parseSceneLocally(scene.text, {
    castIds: _draft.castIds,
    lang: _draft.lang,
    usedSample: scene.usedSample,
  });
  return `
    ${renderStagePreviewHtml(_draft.backdropId, _draft.castIds, _lastParse)}
    <div class="tt-th-studio-grid">
      <section class="tt-th-card">
        <h3>
          <span>✍️ 第 1 幕劇本（自然句子即時偵測）</span>
          <span id="thTierBadge" class="${tierBadgeCls(_lastParse.performanceTier)}">${tierBadgeText(_lastParse.performanceTier)}</span>
        </h3>
        <textarea id="thSceneInput" class="tt-th-textarea" aria-label="劇本輸入框" placeholder="試著寫：吉古拉蹦蹦跳跳進場，笑著對奶霜兔說：「哇！這盤可頌香噴噴的，彷彿剛曬過太陽的雲朵一樣！」">${esc(scene.text)}</textarea>
        <div class="tt-th-meta" id="thLiveMeta">
          <span>🎬 動作：${_lastParse.actions.length} 拍</span>
          <span>✨ 修辭：${_lastParse.detectedRhetoric.length} 項</span>
          <span>🧩 句型：${_lastParse.detectedPatterns.length} 項</span>
        </div>
        <div class="tt-th-live-feedback" id="thLiveFeedback">💡 ${esc(_lastParse.stageFeedback)}</div>
        <div class="tt-th-chip-row" id="thCueTabs">
          <button type="button" class="tt-th-chip ${_cueTab === "actions" ? "active" : ""}" data-th-cue="actions">🎬 動作指令 (16)</button>
          <button type="button" class="tt-th-chip ${_cueTab === "rhetoric" ? "active" : ""}" data-th-cue="rhetoric">🌟 修辭法 (9)</button>
          <button type="button" class="tt-th-chip ${_cueTab === "pattern" ? "active" : ""}" data-th-cue="pattern">🧩 中文句型 (5)</button>
          <button type="button" class="tt-th-chip ${_cueTab === "en" ? "active" : ""}" data-th-cue="en">🇬🇧 英文句型 (4)</button>
        </div>
        <div class="tt-th-cue-list" id="thCueList">${renderCueCardsHtml(_lastParse)}</div>
      </section>

      <section class="tt-th-card">
        <h3><span>🎭 選角與背景幕</span><small class="tt-th-small-muted" id="thCastCount">已選 ${_draft.castIds.length}/4 位</small></h3>
        <div class="tt-th-chip-row" id="thBgTabs">
          ${THEATER_BACKDROPS.map((b) => `
            <button type="button" class="tt-th-chip ${_draft.backdropId === b.id ? "active" : ""}" data-th-bg="${esc(b.id)}">${esc(b.icon)} ${esc(b.name)}</button>
          `).join("")}
        </div>
        <div class="tt-th-chip-row" id="thGroupTabs">
          ${THEATER_ACTOR_GROUPS.map((g) => `
            <button type="button" class="tt-th-chip ${_actorGroup === g.id ? "active" : ""}" data-th-group="${esc(g.id)}">${esc(g.icon)} ${esc(g.label)}</button>
          `).join("")}
        </div>
        <div class="tt-th-cast-grid" id="thCastGrid">${renderCastGridHtml()}</div>
      </section>
    </div>
  `;
}

function renderShowingTab() {
  return `
    <div class="tt-th-card is-demo-rules">
      <h3><span>🎟️ 售票廳與防互刷規則預覽</span><span class="tt-th-badge">Phase 4 連線啟用</span></h3>
      <div class="tt-th-meta">
        <span>📌 均 🥈 票價上限 ${THEATER_ECONOMY.maxPriceByTier[2]} 🪙・均 🥇 上限 ${THEATER_ECONOMY.maxPriceByTier[3]} 🪙</span>
        <span>🔥 銷毀 30% 清潔稅防印鈔</span>
        <span>✍️ 看完謝幕＋≥${THEATER_ECONOMY.minReviewChars}字短評才算好評</span>
        <span>🛡️ 同好友每週最多計 ${THEATER_ECONOMY.friendWeeklyLimit} 部・日上限 ${THEATER_ECONOMY.creatorDailyCapCoins} 🪙</span>
      </div>
    </div>
    <div class="tt-th-poster-grid">
      ${THEATER_DEMO_SCRIPTS.map((sc) => `
        <article class="tt-th-poster">
          <div class="tt-th-poster-top">
            <span class="tt-th-tier-pill t3">🌟 官方示範劇</span>
            <span class="tt-th-meta">免費觀看</span>
          </div>
          <h3>${esc(sc.title)}</h3>
          <div class="tt-th-meta">
            <span>編劇：${esc(sc.authorName)}</span>
            <span>共 ${sc.scenes.length} 幕</span>
            <span>✨ 原創星 ×${sc.originalStars}</span>
          </div>
          <div class="tt-th-meta">
            ${sc.castIds.map((id) => `<span>${esc(getTheaterActorById(id).emoji)} ${esc(getTheaterActorById(id).name)}</span>`).join("")}
          </div>
          <button type="button" class="tt-btn-primary tt-btn-sm" data-th-load-demo="${esc(sc.id)}">👀 載入至創作室預覽</button>
        </article>
      `).join("")}
    </div>
  `;
}

function renderMineTab() {
  return `
    <div class="tt-th-card">
      <h3><span>📁 我的劇本草稿</span><span class="tt-th-tier-pill">雲端同步：Phase 4</span></h3>
      <div class="tt-th-poster">
        <h3>${esc(_draft.title)}</h3>
        <div class="tt-th-meta">
          <span>狀態：草稿</span>
          <span>背景：${esc(getTheaterBackdropById(_draft.backdropId).name)}</span>
          <span>演員：${_draft.castIds.length} 位</span>
        </div>
        <button type="button" class="tt-btn-primary tt-btn-sm" data-th-tab="studio">繼續編輯</button>
      </div>
    </div>
    <div class="tt-th-card">
      <h3><span>📝 教師指派主題區（預留）</span><span class="tt-th-tier-pill">Phase 5 啟用</span></h3>
      <p class="tt-th-card-note">教師派發的「指定情境／必用修辭或動作」寫作劇場任務將會顯示在這裡，完成後自動匯入演出與修辭學習歷程。</p>
    </div>
  `;
}

function syncFoot() {
  const foot = _modalEl?.querySelector("#theaterFoot");
  if (foot) foot.textContent = _statusText;
}

function syncLiveStudioMetrics(val) {
  _draft.scenes[0].text = val;
  _lastParse = parseSceneLocally(val, {
    castIds: _draft.castIds,
    lang: _draft.lang,
    usedSample: _draft.scenes[0].usedSample,
  });
  const meta = _modalEl?.querySelector("#thLiveMeta");
  if (meta) {
    meta.innerHTML = `<span>🎬 動作：${_lastParse.actions.length} 拍</span><span>✨ 修辭：${_lastParse.detectedRhetoric.length} 項</span><span>🧩 句型：${_lastParse.detectedPatterns.length} 項</span>`;
  }
  const fb = _modalEl?.querySelector("#thLiveFeedback");
  if (fb) fb.textContent = `💡 ${_lastParse.stageFeedback}`;
  const badge = _modalEl?.querySelector("#thTierBadge");
  if (badge) {
    badge.className = tierBadgeCls(_lastParse.performanceTier);
    badge.textContent = tierBadgeText(_lastParse.performanceTier);
  }
  const st = _modalEl?.querySelector("#thStageStatus");
  if (st) {
    const bg = getTheaterBackdropById(_draft.backdropId);
    const t = _lastParse.performanceTier;
    st.textContent = `${t >= 3 ? "🥇 大師聚光" : (t === 2 ? "🥈 生動演出" : "🥉 初稿彩排")} · ${bg.name}`;
  }
  const cap = _modalEl?.querySelector("#thFloorCaption");
  if (cap) cap.textContent = formatFloorCaption(_lastParse);
  const cueList = _modalEl?.querySelector("#thCueList");
  if (cueList) cueList.innerHTML = renderCueCardsHtml(_lastParse);
}

function render() {
  const el = ensureModalDom();
  el.querySelectorAll("[data-th-tab]").forEach((btn) => {
    const active = btn.dataset.thTab === _activeTab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  const body = el.querySelector("#theaterBody");
  if (_activeTab === "showing") body.innerHTML = renderShowingTab();
  else if (_activeTab === "mine") body.innerHTML = renderMineTab();
  else body.innerHTML = renderStudioTab();
  syncFoot();
}

function handleModalClick(e) {
  const tabBtn = e.target.closest("[data-th-tab]");
  if (tabBtn) {
    _activeTab = tabBtn.dataset.thTab || "studio";
    render();
    return;
  }
  const cueBtn = e.target.closest("[data-th-cue]");
  if (cueBtn) {
    _cueTab = cueBtn.dataset.thCue || "rhetoric";
    _modalEl?.querySelectorAll("[data-th-cue]").forEach((b) => b.classList.toggle("active", b.dataset.thCue === _cueTab));
    const cueList = _modalEl?.querySelector("#thCueList");
    if (cueList) cueList.innerHTML = renderCueCardsHtml(_lastParse);
    return;
  }
  const grpBtn = e.target.closest("[data-th-group]");
  if (grpBtn) {
    _actorGroup = grpBtn.dataset.thGroup || "npc";
    _modalEl?.querySelectorAll("[data-th-group]").forEach((b) => b.classList.toggle("active", b.dataset.thGroup === _actorGroup));
    const castGrid = _modalEl?.querySelector("#thCastGrid");
    if (castGrid) castGrid.innerHTML = renderCastGridHtml();
    return;
  }
  const bgBtn = e.target.closest("[data-th-bg]");
  if (bgBtn) {
    _draft.backdropId = bgBtn.dataset.thBg || "plaza";
    const bg = getTheaterBackdropById(_draft.backdropId);
    _modalEl?.querySelectorAll("[data-th-bg]").forEach((b) => b.classList.toggle("active", b.dataset.thBg === _draft.backdropId));
    const stage = _modalEl?.querySelector(".tt-th-stage-box");
    if (stage) stage.style.background = `linear-gradient(180deg, ${bg.sky[0]} 0%, ${bg.sky[1]} 100%)`;
    const hills = _modalEl?.querySelector(".tt-th-hills");
    if (hills) hills.style.background = `linear-gradient(180deg, ${bg.hills[0]} 0%, ${bg.hills[1]} 100%)`;
    const floor = _modalEl?.querySelector(".tt-th-floor");
    if (floor) floor.style.background = bg.floor;
    syncLiveStudioMetrics(_draft.scenes[0].text);
    _statusText = `🎨 已切換舞台背景幕為「${bg.name}」`;
    syncFoot();
    return;
  }
  const actBtn = e.target.closest("[data-th-actor]");
  if (actBtn) {
    const id = actBtn.dataset.thActor;
    const idx = _draft.castIds.indexOf(id);
    if (idx >= 0) {
      if (_draft.castIds.length <= 1) {
        _statusText = "舞台上至少要留 1 位角色喔！";
      } else {
        _draft.castIds.splice(idx, 1);
        _statusText = `已請「${getTheaterActorById(id).name}」先回後台休息。`;
      }
    } else if (_draft.castIds.length >= 4) {
      _statusText = "每幕舞台最多同時上場 4 位角色喔，請先換下一位！";
    } else {
      _draft.castIds.push(id);
      _statusText = `🌟 「${getTheaterActorById(id).name}」已站上紙偶舞台！`;
    }
    const castGrid = _modalEl?.querySelector("#thCastGrid");
    if (castGrid) castGrid.innerHTML = renderCastGridHtml();
    const castCnt = _modalEl?.querySelector("#thCastCount");
    if (castCnt) castCnt.textContent = `已選 ${_draft.castIds.length}/4 位`;
    const row = _modalEl?.querySelector("#thActorsRow");
    if (row) {
      row.innerHTML = _draft.castIds.slice(0, 4).map((cid) => {
        const a = getTheaterActorById(cid);
        return `<div class="tt-th-puppet"><div class="tt-th-puppet-ava">${renderActorPortraitHtml(a, { labelled: true })}</div><span class="tt-th-puppet-name">${esc(a.name)}</span></div>`;
      }).join("");
    }
    syncLiveStudioMetrics(_draft.scenes[0].text);
    syncFoot();
    return;
  }
  const demoBtn = e.target.closest("[data-th-load-demo]");
  if (demoBtn) {
    const demo = THEATER_DEMO_SCRIPTS.find((s) => s.id === demoBtn.dataset.thLoadDemo);
    if (demo) {
      _draft.title = demo.title;
      _draft.lang = demo.lang || "zh";
      _draft.backdropId = demo.backdropId;
      _draft.castIds = [...demo.castIds];
      _draft.scenes[0].text = demo.scenes[2].text;
      _draft.scenes[0].usedSample = false;
      _activeTab = "studio";
      _statusText = `👀 已載入示範劇本「${demo.title}」第 3 幕（🥇 大師等級範例）！`;
      render();
    }
  }
}

function handleModalInput(e) {
  if (e.target?.id !== "thSceneInput") return;
  if (_isComposing || e.isComposing) return;
  syncLiveStudioMetrics(e.target.value);
}

export function isTheaterModalOpen() {
  return Boolean(_modalEl && !_modalEl.classList.contains("hidden"));
}

export function openTheaterModal(ctx = null, tab = "studio") {
  if (ctx) _ctx = ctx;
  _prevFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  _activeTab = tab || "studio";
  const el = ensureModalDom();
  el.classList.remove("hidden");
  _ctx?.onOpen?.();
  render();
  setTimeout(() => {
    const focusTarget = el.querySelector("#thSceneInput") || el.querySelector("#btnCloseTheater");
    focusTarget?.focus?.();
  }, 20);
}

export function closeTheaterModal() {
  if (!_modalEl || _modalEl.classList.contains("hidden")) return;
  _modalEl.classList.add("hidden");
  _ctx?.onClose?.();
  if (_prevFocusEl?.isConnected) _prevFocusEl.focus?.();
  _prevFocusEl = null;
}
