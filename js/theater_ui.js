// 《紙雕小鎮：小鎮劇場》Phase 3 編劇創作室進階版（經 Edu/Debug/UI 審查全面精修）
// 1. 每幕獨立快取 AI coachResult，打字／改選角絕不覆蓋 AI 指導與示範句
// 2. AbortController + requestId 競態防護，切幕／切頁／切語／關窗安全取消
// 3. 局部 DOM diff 更新（不破壞 focus 與 scrollTop）+ 完整 IME destroy()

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
import { parseSceneLocally, sanitizeCoachResult } from "./theater_parser.js";
import { renderActorPortraitHtml } from "./theater_puppets.js";
import { createTheaterStage } from "./theater_stage.js";
import { theaterAudio } from "./theater_audio.js";
import { attachImeSafeInput } from "./typing_engine.js";

export { renderActorPortraitHtml };

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tierEmoji(t) { return t >= 3 ? "🥇" : (t === 2 ? "🥈" : "🥉"); }
function tierBadgeText(t) { return t >= 3 ? "🥇 劇場大師" : (t === 2 ? "🥈 生動演出" : "🥉 初稿彩排"); }
function tierBadgeCls(t) { return t >= 3 ? "tt-th-tier-pill t3" : (t === 2 ? "tt-th-tier-pill t2" : "tt-th-tier-pill"); }

function formatFloorCaption(parseRes) {
  const ids = [...(parseRes?.detectedRhetoric || []), ...(parseRes?.detectedPatterns || [])];
  if (!ids.length) return "寫下動作或修辭，按下「✨ 請導演指導＆正式彩排」看紅幕拉開！";
  const names = ids.map((id) => getTheaterRhetoricDef(id)?.name).filter(Boolean);
  return `✨ 偵測觸發：${names.join("、")}`;
}

function getEffectiveGrade() {
  const g = Number(_ctx?.profile?.grade || _ctx?.profile?.schoolGrade || 4);
  return [1, 2, 3, 4, 5, 6].includes(g) ? g : 4;
}

let _modalEl = null;
let _stage = null;
let _imeBinding = null;
let _ctx = null;
let _prevFocusEl = null;
let _focusTimer = 0;
let _backdropDownOnSelf = false;
let _coachBusy = false;
let _coachReqId = 0;
let _coachAbort = null;
let _activeTab = "studio";
let _actorGroup = "special";
let _cueTab = "rhetoric";
let _autoPlayDemoOnStudio = false;
let _sampleOpen = false;
let _activeSceneIdx = 0;
let _draft = createEmptyScript({ title: "吉古拉的新朋友", backdropId: "plaza", lang: "zh" });
let _statusText = `🎭 歡迎來到紙雕大劇場！支援 1–${THEATER_ECONOMY.maxScenes} 幕創作、${THEATER_ACTORS.length} 位角色與 AI 導演雙層引導。`;

function curScene() {
  if (!_draft.scenes.length) {
    _draft.scenes.push({ id: "sc_1", text: "", usedSample: false, tier: 1, actions: [], detectedRhetoric: [], detectedPatterns: [], stageFx: [], aiFeedback: "", coachResult: null, coachDirty: false });
  }
  _activeSceneIdx = Math.max(0, Math.min(_draft.scenes.length - 1, _activeSceneIdx));
  return _draft.scenes[_activeSceneIdx];
}

function syncDraftSummary() {
  const tiers = _draft.scenes.map((s) => Number(s.tier || 1));
  _draft.avgTier = tiers.length ? Number((tiers.reduce((a, b) => a + b, 0) / tiers.length).toFixed(2)) : 1;
  _draft.originalStars = _draft.scenes.filter((s) => !s.usedSample && (s.tier || 1) >= 2).length;
  const starEl = _modalEl?.querySelector("#thOrigStarCount");
  if (starEl) starEl.textContent = `原創星：✨ ${_draft.originalStars}`;
}

function disposeStudioIme() {
  try { _imeBinding?.destroy?.(); } catch {}
  _imeBinding = null;
}

function cancelInFlightCoach() {
  _coachReqId += 1;
  if (_coachAbort) {
    try { _coachAbort.abort(); } catch {}
    _coachAbort = null;
  }
  _coachBusy = false;
  const btn = _modalEl?.querySelector("#btnThCoachPlay");
  if (btn?.isConnected) {
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
    btn.textContent = "✨ 請導演指導＆正式彩排";
  }
  const box = _modalEl?.querySelector("#thCoachBox");
  box?.removeAttribute("aria-busy");
}

function maybeScrollStageIntoView() {
  const host = _modalEl?.querySelector("#thStageHost");
  if (!host) return;
  const rect = host.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    host.scrollIntoView?.({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  }
}

function onDocVisChange() {
  if (document.hidden) {
    _stage?.stop();
    theaterAudio.stopAll();
  }
}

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
  el.addEventListener("input", handleModalInput);
  document.addEventListener("visibilitychange", onDocVisChange);
  _modalEl = el;
  return el;
}

function getActiveCoachOrLocal(scene) {
  if (scene?.coachResult) return scene.coachResult;
  return parseSceneLocally(scene.text, { castIds: _draft.castIds, lang: _draft.lang, usedSample: scene.usedSample, grade: getEffectiveGrade() });
}

function renderCueCardsHtml(parseRes) {
  const hitSet = new Set([
    ...(parseRes?.detectedRhetoric || []),
    ...(parseRes?.detectedPatterns || []),
    ...(parseRes?.actions || []).map((a) => a.cmd),
  ]);
  if (_cueTab === "actions") {
    return THEATER_ACTIONS.map((act) => `
      <div class="tt-th-cue-card ${hitSet.has(act.id) ? "is-hit" : ""}" data-cue-id="${esc(act.id)}">
        <strong>${esc(act.icon)} ${esc(act.name)}</strong>
        <small>可寫：${esc(act.hints.join("、"))}</small>
      </div>
    `).join("");
  }
  const items = THEATER_RHETORIC.filter((r) => r.group === _cueTab);
  return items.map((r) => `
    <div class="tt-th-cue-card ${hitSet.has(r.id) ? "is-hit" : ""}" data-cue-id="${esc(r.id)}">
      <strong>${esc(r.icon)} ${esc(r.name)} <span class="tt-th-small-muted">(${esc(r.grade)}年級)</span></strong>
      <small>句式：${esc(r.skeleton)}</small>
      <small>特效：${esc(r.stageDesc)}</small>
    </div>
  `).join("");
}

function updateCueHitClassesInPlace(parseRes) {
  const list = _modalEl?.querySelector("#thCueList");
  if (!list) return;
  const hitSet = new Set([
    ...(parseRes?.detectedRhetoric || []),
    ...(parseRes?.detectedPatterns || []),
    ...(parseRes?.actions || []).map((a) => a.cmd),
  ]);
  list.querySelectorAll("[data-cue-id]").forEach((card) => {
    card.classList.toggle("is-hit", hitSet.has(card.dataset.cueId));
  });
}

function renderCoachPanelHtml(coachRes, scene) {
  const res = coachRes || getActiveCoachOrLocal(scene);
  const isAi = Boolean(res && res.fallback === false);
  const origStar = !scene.usedSample && (Number(res.performanceTier || scene.tier || 1) >= 2);
  const adapted = Array.isArray(res.adaptedNotes) ? res.adaptedNotes.filter(Boolean) : [];
  const prompts = Array.isArray(res.guidedPrompts) ? res.guidedPrompts.filter(Boolean) : [];
  const vocabs = Array.isArray(res.vocabHints) ? res.vocabHints.filter(Boolean) : [];
  return `
    <div class="tt-th-coach-box" id="thCoachBox" aria-busy="${_coachBusy ? "true" : "false"}">
      <div class="tt-th-coach-head">
        <span>${isAi ? "🤖 AI 編劇導演回饋" : "💡 即時導演預解析（按上方按鈕啟動 AI）"}</span>
        <span style="display:inline-flex;gap:5px;align-items:center;">
          <span class="tt-th-dirty-note ${scene.coachDirty ? "" : "hidden"}" id="thCoachDirtyNote">✏️ 已修改，可重按指導更新</span>
          <span id="thCoachStarWrap">${origStar ? `<span class="tt-th-orig-pill">✨ 原創靈感星</span>` : (scene.usedSample ? `<span class="tt-th-small-muted">已參考靈感示範</span>` : "")}</span>
        </span>
      </div>
      <p class="tt-th-coach-msg">${esc(res.stageFeedback)}</p>
      ${adapted.length ? `<ul class="tt-th-coach-list">${adapted.map((n) => `<li>🎬 替代演出：${esc(n)}</li>`).join("")}</ul>` : ""}
      ${prompts.length ? `<ul class="tt-th-coach-list">${prompts.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}
      ${vocabs.length ? `<div class="tt-th-vocab-row"><span class="tt-th-small-muted">魔法詞：</span>${vocabs.map((v) => `<span class="tt-th-vocab-chip">${esc(v)}</span>`).join("")}</div>` : ""}
      ${res.sampleSentence ? `
        <div class="tt-th-sample-box">
          <button type="button" class="tt-th-sample-btn" id="btnThToggleSample" data-th-toggle-sample="1" aria-expanded="${_sampleOpen ? "true" : "false"}" aria-controls="thSamplePanel">
            ${_sampleOpen ? "🙈 收起靈感示範句" : "👀 卡關了？參考一句靈感示範（不扣分喔！）"}
          </button>
          <div id="thSamplePanel" class="tt-th-sample-panel ${_sampleOpen ? "" : "hidden"}">
            <p class="tt-th-sample-txt">${esc(res.sampleSentence)}</p>
            <p class="tt-th-sample-note">用自己的角色和話重打一次，本幕一樣可拿 🥈／🥇 滿場特效！（不計入原創靈感星）</p>
          </div>
        </div>
      ` : ""}
    </div>
  `;
}

function renderSceneRailHtml() {
  return `
    <div class="tt-th-scene-rail" id="thSceneRail" role="group" aria-label="幕次分鏡切換">
      ${_draft.scenes.map((s, i) => `
        <button type="button" class="tt-th-scene-pill ${i === _activeSceneIdx ? "active" : ""}" data-th-scene="${i}" aria-current="${i === _activeSceneIdx ? "step" : "false"}">
          第 ${i + 1} 幕 ${tierEmoji(s.tier || 1)}${!s.usedSample && (s.tier || 1) >= 2 ? "✨" : ""}
        </button>
      `).join("")}
      <button type="button" class="tt-th-scene-act" data-th-add-scene="1" ${_draft.scenes.length >= THEATER_ECONOMY.maxScenes ? "disabled" : ""}>＋ 新增一幕</button>
      <button type="button" class="tt-th-scene-act is-del" data-th-del-scene="1" ${_draft.scenes.length <= 1 ? "disabled" : ""}>🗑 刪除此幕</button>
    </div>
  `;
}

function updateSceneRailInPlace() {
  const rail = _modalEl?.querySelector("#thSceneRail");
  if (!rail) return;
  rail.querySelectorAll("[data-th-scene]").forEach((btn) => {
    const i = Number(btn.dataset.thScene);
    const s = _draft.scenes[i];
    if (!s) return;
    const isAct = i === _activeSceneIdx;
    btn.classList.toggle("active", isAct);
    btn.setAttribute("aria-current", isAct ? "step" : "false");
    btn.textContent = `第 ${i + 1} 幕 ${tierEmoji(s.tier || 1)}${!s.usedSample && (s.tier || 1) >= 2 ? "✨" : ""}`;
  });
}

function renderCastGridHtml() {
  return getTheaterActorsByGroup(_actorGroup).map((a) => `
    <button type="button" class="tt-th-actor-btn ${_draft.castIds.includes(a.id) ? "selected" : ""}" data-th-actor="${esc(a.id)}" title="${esc(a.name)}" aria-pressed="${_draft.castIds.includes(a.id) ? "true" : "false"}">
      <div class="tt-th-actor-mini">${renderActorPortraitHtml(a, { mini: true, labelled: true })}</div>
      <span>${esc(a.name)}</span>
    </button>
  `).join("");
}

function renderStudioTab() {
  const scene = curScene();
  const liveParsed = parseSceneLocally(scene.text, { castIds: _draft.castIds, lang: _draft.lang, usedSample: scene.usedSample, grade: getEffectiveGrade() });
  const displayCoach = scene.coachResult || liveParsed;
  const muted = theaterAudio.isMuted();
  return `
    <div class="tt-th-top-toolbar">
      <input id="thScriptTitle" type="text" class="tt-th-title-input" maxlength="28" value="${esc(_draft.title)}" aria-label="劇本標題" placeholder="幫你的劇本取個響亮的名字…" />
      <button type="button" class="tt-th-chip ${_draft.lang === "zh" ? "active" : ""}" data-th-lang="zh" aria-pressed="${_draft.lang === "zh" ? "true" : "false"}">🇹🇼 中文</button>
      <button type="button" class="tt-th-chip ${_draft.lang === "en" ? "active" : ""}" data-th-lang="en" aria-pressed="${_draft.lang === "en" ? "true" : "false"}">🇬🇧 English</button>
      <span class="tt-th-small-muted" id="thOrigStarCount">原創星：✨ ${syncDraftOriginalCount()}</span>
    </div>
    ${renderSceneRailHtml()}
    <div id="thStageHost" class="tt-th-stage-host"></div>
    <div class="tt-th-ctrl-bar">
      <button type="button" class="tt-th-cta-primary" id="btnThCoachPlay" data-th-coach="1" aria-busy="${_coachBusy ? "true" : "false"}" ${_coachBusy ? "disabled" : ""}>${_coachBusy ? "🤖 導演思考中…" : "✨ 請導演指導＆正式彩排"}</button>
      <div class="tt-th-ctrl-sub">
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="current">▶ 預演本幕</button>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="all">🎬 連播全劇</button>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="demo">🌟 示範三幕</button>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="stop">⏹ 停止</button>
      </div>
      <button type="button" class="tt-pill tt-btn tt-btn-sm tt-th-mute-btn" id="btnThMute" data-th-mute="1" aria-pressed="${muted ? "true" : "false"}" aria-label="切換劇場音效">${muted ? "🔇" : "🔊"}</button>
    </div>
    <div class="tt-th-studio-grid">
      <section class="tt-th-card">
        <h3>
          <span id="thSceneHeading">✍️ 第 ${_activeSceneIdx + 1} 幕劇本（${_draft.lang === "en" ? "English" : "自然中文"}）</span>
          <span id="thTierBadge" class="${tierBadgeCls(displayCoach.performanceTier)}">${tierBadgeText(displayCoach.performanceTier)}</span>
        </h3>
        <textarea id="thSceneInput" class="tt-th-textarea" aria-label="劇本輸入框" placeholder="${_draft.lang === "en"
          ? "Example: Dr. Bear is waving happily, \"Hello! Nice to meet you!\""
          : "試著寫：吉古拉蹦蹦跳跳進場，笑著對奶霜兔說：「早安！這盤可頌香噴噴的，彷彿剛曬過太陽的雲朵一樣！」"}">${esc(scene.text)}</textarea>
        <div class="tt-th-meta" id="thLiveMeta">
          <span>🎬 動作：${displayCoach.actions.length} 拍</span>
          <span>✨ 修辭：${displayCoach.detectedRhetoric.length} 項</span>
          <span>🧩 句型：${displayCoach.detectedPatterns.length} 項</span>
        </div>
        ${renderCoachPanelHtml(displayCoach, scene)}
        <div class="tt-th-chip-row" id="thCueTabs" role="group" aria-label="提示詞分類">
          <button type="button" class="tt-th-chip ${_cueTab === "actions" ? "active" : ""}" data-th-cue="actions" aria-pressed="${_cueTab === "actions" ? "true" : "false"}">🎬 動作 (16)</button>
          <button type="button" class="tt-th-chip ${_cueTab === "rhetoric" ? "active" : ""}" data-th-cue="rhetoric" aria-pressed="${_cueTab === "rhetoric" ? "true" : "false"}">🌟 修辭 (9)</button>
          <button type="button" class="tt-th-chip ${_cueTab === "pattern" ? "active" : ""}" data-th-cue="pattern" aria-pressed="${_cueTab === "pattern" ? "true" : "false"}">🧩 句型 (5)</button>
          <button type="button" class="tt-th-chip ${_cueTab === "en" ? "active" : ""}" data-th-cue="en" aria-pressed="${_cueTab === "en" ? "true" : "false"}">🇬🇧 英文 (4)</button>
        </div>
        <div class="tt-th-cue-list" id="thCueList">${renderCueCardsHtml(displayCoach)}</div>
      </section>

      <section class="tt-th-card">
        <h3><span>🎭 選角與背景幕</span><small class="tt-th-small-muted" id="thCastCount">已選 ${_draft.castIds.length}/4 位</small></h3>
        <div class="tt-th-chip-row" id="thBgTabs" role="group" aria-label="舞台背景切換">
          ${THEATER_BACKDROPS.map((b) => `
            <button type="button" class="tt-th-chip ${_draft.backdropId === b.id ? "active" : ""}" data-th-bg="${esc(b.id)}" aria-pressed="${_draft.backdropId === b.id ? "true" : "false"}">${esc(b.icon)} ${esc(b.name)}</button>
          `).join("")}
        </div>
        <div class="tt-th-chip-row" id="thGroupTabs" role="group" aria-label="角色分組">
          ${THEATER_ACTOR_GROUPS.map((g) => `
            <button type="button" class="tt-th-chip ${_actorGroup === g.id ? "active" : ""}" data-th-group="${esc(g.id)}" aria-pressed="${_actorGroup === g.id ? "true" : "false"}">${esc(g.icon)} ${esc(g.label)}</button>
          `).join("")}
        </div>
        <div class="tt-th-cast-grid" id="thCastGrid">${renderCastGridHtml()}</div>
      </section>
    </div>
  `;
}

function syncDraftOriginalCount() {
  syncDraftSummary();
  return _draft.originalStars;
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
          <div class="tt-th-poster-btns">
            <button type="button" class="tt-btn-primary tt-btn-sm" data-th-watch-demo="${esc(sc.id)}">🎬 直接播放三幕對照</button>
            <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-load-demo="${esc(sc.id)}">👀 載入編輯</button>
          </div>
        </article>
      `).join("")}
    </div>
  `;
}

function renderMineTab() {
  syncDraftSummary();
  return `
    <div class="tt-th-card">
      <h3><span>📁 我的劇本草稿</span><span class="tt-th-tier-pill">雲端同步：Phase 4</span></h3>
      <div class="tt-th-poster">
        <h3>${esc(_draft.title)}</h3>
        <div class="tt-th-meta">
          <span>共 ${_draft.scenes.length} 幕</span>
          <span>平均 ${tierBadgeText(Math.floor(_draft.avgTier || 1))}</span>
          <span>✨ 原創星 ×${_draft.originalStars}</span>
          <span>背景：${esc(getTheaterBackdropById(_draft.backdropId).name)}</span>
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

function restoreDraftToStage() {
  if (!_stage) return;
  const sc = curScene();
  const coach = getActiveCoachOrLocal(sc);
  _stage.setBackdrop(_draft.backdropId);
  _stage.setCast(_draft.castIds);
  _stage.setTierPreview(sc.tier || 1, formatFloorCaption(coach));
}

// 局部更新即時指標：保留 AI 教練卡片不中斷閱讀，且不重置 #thCueList 捲軸！
function syncLiveStudioMetrics(val, { castOnly = false } = {}) {
  const sc = curScene();
  if (!castOnly && val !== sc.text) {
    sc.text = val;
    if (sc.coachResult?.fallback === false) sc.coachDirty = true;
  }
  const parsed = parseSceneLocally(sc.text, { castIds: _draft.castIds, lang: _draft.lang, usedSample: sc.usedSample, grade: getEffectiveGrade() });
  const keepAiCard = Boolean(sc.coachResult && sc.coachResult.fallback === false);

  if (!keepAiCard) {
    sc.tier = parsed.performanceTier;
    sc.actions = parsed.actions;
    sc.detectedRhetoric = parsed.detectedRhetoric;
    sc.detectedPatterns = parsed.detectedPatterns;
    sc.stageFx = parsed.stageFx;
  }
  syncDraftSummary();

  const meta = _modalEl?.querySelector("#thLiveMeta");
  if (meta) {
    meta.innerHTML = `<span>🎬 動作：${parsed.actions.length} 拍</span><span>✨ 修辭：${parsed.detectedRhetoric.length} 項</span><span>🧩 句型：${parsed.detectedPatterns.length} 項</span>`;
  }
  const badge = _modalEl?.querySelector("#thTierBadge");
  if (badge && !keepAiCard) {
    badge.className = tierBadgeCls(parsed.performanceTier);
    badge.textContent = tierBadgeText(parsed.performanceTier);
  }
  const dirtyNote = _modalEl?.querySelector("#thCoachDirtyNote");
  if (dirtyNote) dirtyNote.classList.toggle("hidden", !sc.coachDirty);

  // 若目前沒有鎖定 AI 卡片才更新教練內文；有 AI 卡片時保留提示詞與示範句！
  if (!keepAiCard) {
    const coachBox = _modalEl?.querySelector("#thCoachBox");
    if (coachBox && !_sampleOpen) {
      coachBox.outerHTML = renderCoachPanelHtml(parsed, sc);
    } else if (coachBox) {
      const starWrap = _modalEl?.querySelector("#thCoachStarWrap");
      if (starWrap) starWrap.innerHTML = sc.usedSample ? `<span class="tt-th-small-muted">已參考靈感示範</span>` : "";
    }
  }
  updateSceneRailInPlace();
  updateCueHitClassesInPlace(parsed);
  if (_stage && !_stage.isPlaying()) {
    _stage.setTierPreview(keepAiCard ? sc.tier : parsed.performanceTier, formatFloorCaption(parsed));
  }
}

async function runCoachAndPlay() {
  const sc = curScene();
  const text = String(sc.text || "").trim();
  if (!text) {
    _statusText = "先寫下這一幕發生了什麼事，導演才能幫你排戲喔！";
    syncFoot();
    return;
  }
  if (_coachBusy) return;
  cancelInFlightCoach();

  const reqId = ++_coachReqId;
  const reqSceneId = sc.id;
  const reqText = text;
  const reqLang = _draft.lang;
  const reqCast = [..._draft.castIds];
  const reqGrade = getEffectiveGrade();
  const controller = new AbortController();
  _coachAbort = controller;
  _coachBusy = true;

  const btn = _modalEl?.querySelector("#btnThCoachPlay");
  if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); btn.textContent = "🤖 導演思考中…"; }
  _modalEl?.querySelector("#thCoachBox")?.setAttribute("aria-busy", "true");
  _statusText = "🤖 正在請 AI 編劇導演閱讀你的句子並編排舞台…";
  syncFoot();

  let result = null;
  let usedAi = false;
  let noticeMsg = "";

  try {
    const resp = await fetch("/api/theater-coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        text: reqText,
        lang: reqLang,
        grade: reqGrade,
        castIds: reqCast,
        usedSample: sc.usedSample,
        themeSpec: _draft.themeSpec || null,
      }),
    });
    if (resp.status === 401) {
      noticeMsg = "🔐 登入帳號後即可啟用 AI 導演，目前先由本地導演為你彩排！";
    } else if (resp.status === 429) {
      const j = await resp.json().catch(() => null);
      if (j?.data) result = sanitizeCoachResult({ ...j.data, fallback: true }, { castIds: reqCast, lang: reqLang, text: reqText, usedSample: sc.usedSample, grade: reqGrade });
      noticeMsg = "⏳ 呼叫 AI 導演太頻繁囉，先用本地導演彩排，約 1 分鐘後再試！";
    } else if (resp.ok) {
      const json = await resp.json();
      if (json?.error === "PROFANITY_FILTERED") {
        if (reqId === _coachReqId) {
          _coachBusy = false;
          _coachAbort = null;
          _statusText = json.message || "⚠️ 內容含有不雅字眼，請修改後再送出喔！";
          syncFoot();
          const curBtn = _modalEl?.querySelector("#btnThCoachPlay");
          if (curBtn) { curBtn.disabled = false; curBtn.removeAttribute("aria-busy"); curBtn.textContent = "✨ 請導演指導＆正式彩排"; }
          _modalEl?.querySelector("#thCoachBox")?.removeAttribute("aria-busy");
        }
        return;
      }
      if (json?.data) {
        result = sanitizeCoachResult({ ...json.data, fallback: Boolean(json.fallback) }, {
          castIds: reqCast, lang: reqLang, text: reqText, usedSample: sc.usedSample, grade: reqGrade,
        });
        usedAi = !json.fallback;
        if (json.fallback) noticeMsg = "💡 AI 導演暫時休假中，已由本地導演完成排戲！";
      }
    } else {
      noticeMsg = "🌧 AI 導演暫時忙碌中，已先切換本地導演彩排！";
    }
  } catch (err) {
    if (err?.name === "AbortError" || reqId !== _coachReqId) return;
    noticeMsg = "🌧 連線不穩，已先切換本地導演為你彩排！";
  }

  // 競態守衛：若等待期間已關閉、切頁、切語系、刪幕或改字，避免錯位回寫 UI
  if (reqId !== _coachReqId || !isTheaterModalOpen()) return;
  _coachAbort = null;
  _coachBusy = false;
  const targetSc = _draft.scenes.find((s) => s.id === reqSceneId);
  if (!targetSc) return;
  if (!result) result = parseSceneLocally(reqText, { castIds: reqCast, lang: reqLang, usedSample: targetSc.usedSample, grade: reqGrade });

  targetSc.tier = result.performanceTier;
  targetSc.actions = result.actions;
  targetSc.detectedRhetoric = result.detectedRhetoric;
  targetSc.detectedPatterns = result.detectedPatterns;
  targetSc.stageFx = result.stageFx;
  targetSc.aiFeedback = result.stageFeedback;
  targetSc.coachResult = result;
  targetSc.coachDirty = false;
  syncDraftSummary();

  const curBtn = _modalEl?.querySelector("#btnThCoachPlay");
  if (curBtn) { curBtn.disabled = false; curBtn.removeAttribute("aria-busy"); curBtn.textContent = "✨ 請導演指導＆正式彩排"; }

  if (_activeTab !== "studio" || curScene().id !== reqSceneId || _draft.lang !== reqLang) {
    updateSceneRailInPlace();
    return;
  }

  const coachBox = _modalEl?.querySelector("#thCoachBox");
  if (coachBox) coachBox.outerHTML = renderCoachPanelHtml(result, targetSc);
  const meta = _modalEl?.querySelector("#thLiveMeta");
  if (meta) {
    meta.innerHTML = `<span>🎬 動作：${result.actions.length} 拍</span><span>✨ 修辭：${result.detectedRhetoric.length} 項</span><span>🧩 句型：${result.detectedPatterns.length} 項</span>`;
  }
  updateSceneRailInPlace();
  updateCueHitClassesInPlace(result);
  const badge = _modalEl?.querySelector("#thTierBadge");
  if (badge) { badge.className = tierBadgeCls(result.performanceTier); badge.textContent = tierBadgeText(result.performanceTier); }

  maybeScrollStageIntoView();
  _stage?.setBackdrop(_draft.backdropId);
  _stage?.setCast(_draft.castIds);
  _statusText = noticeMsg || `${usedAi ? "🤖 AI 導演排戲完成" : "💡 本地導演排戲完成"}（${tierBadgeText(result.performanceTier)}）— 正在開演！`;
  syncFoot();
  _stage?.playScene(result, {
    caption: `第 ${_activeSceneIdx + 1} 幕`,
    onComplete: () => {
      const tip = result.guidedPrompts?.[0] ? ` ｜ 下一步：${result.guidedPrompts[0]}` : "";
      _statusText = `✨ ${result.stageFeedback}${tip}`;
      syncFoot();
    },
  });
}

function bindStudioIme() {
  disposeStudioIme();
  const inp = _modalEl?.querySelector("#thSceneInput");
  if (!inp) return;
  _imeBinding = attachImeSafeInput(inp, {
    strictAntiVoice: true,
    isExempt: () => _ctx?.profile?.role === "admin",
    onBlocked: (reason) => {
      _statusText = reason === "voice"
        ? "⚠️ 劇場寫作請親自打字輸入，勿使用語音輸入喔！"
        : "⚠️ 請親自打字輸入，無法貼上文字喔！";
      syncFoot();
    },
    onProgress: (val, composing) => {
      if (!composing) syncLiveStudioMetrics(val);
    },
    onSubmit: () => runCoachAndPlay(),
  });
}

function runDemoPlayback(demo) {
  if (!_stage || !demo) return;
  maybeScrollStageIntoView();
  _statusText = `🎬 正在連播示範劇「${demo.title}」（依序展示 🥉 初稿 → 🥈 生動 → 🥇 大師）！`;
  syncFoot();
  _stage.playScript(demo, {
    onSceneChange: (idx, sc) => {
      _statusText = `🎬 第 ${idx + 1}/${demo.scenes.length} 幕：${sc.aiFeedback}`;
      syncFoot();
    },
    onComplete: () => {
      restoreDraftToStage();
      _statusText = "🎉 示範三幕連播結束！快試著寫出屬於你的大師級句子吧！";
      syncFoot();
    },
  });
}

function render() {
  const el = ensureModalDom();
  disposeStudioIme();
  if (_stage) { _stage.dispose(); _stage = null; }
  theaterAudio.stopAll();
  el.querySelectorAll("[data-th-tab]").forEach((btn) => {
    const active = btn.dataset.thTab === _activeTab;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  const body = el.querySelector("#theaterBody");
  if (_activeTab === "showing") body.innerHTML = renderShowingTab();
  else if (_activeTab === "mine") body.innerHTML = renderMineTab();
  else {
    body.innerHTML = renderStudioTab();
    bindStudioIme();
    const host = el.querySelector("#thStageHost");
    if (host) {
      const sc = curScene();
      _stage = createTheaterStage(host, { backdropId: _draft.backdropId, castIds: _draft.castIds });
      _stage?.setTierPreview(sc.tier || 1, formatFloorCaption(getActiveCoachOrLocal(sc)));
      if (_autoPlayDemoOnStudio) {
        _autoPlayDemoOnStudio = false;
        runDemoPlayback(THEATER_DEMO_SCRIPTS[0]);
      }
    }
  }
  syncFoot();
}

function handleModalClick(e) {
  const tabBtn = e.target.closest("[data-th-tab]");
  if (tabBtn) {
    cancelInFlightCoach();
    _activeTab = tabBtn.dataset.thTab || "studio";
    render();
    return;
  }
  const langBtn = e.target.closest("[data-th-lang]");
  if (langBtn) {
    cancelInFlightCoach();
    _draft.lang = langBtn.dataset.thLang === "en" ? "en" : "zh";
    _cueTab = _draft.lang === "en" ? "en" : "rhetoric";
    curScene().coachResult = null;
    curScene().coachDirty = false;
    _sampleOpen = false;
    _statusText = _draft.lang === "en" ? "🇬🇧 已切換為英文短劇模式！" : "🇹🇼 已切換為繁體中文劇本模式！";
    render();
    return;
  }
  const sceneBtn = e.target.closest("[data-th-scene]");
  if (sceneBtn) {
    cancelInFlightCoach();
    _activeSceneIdx = Number(sceneBtn.dataset.thScene) || 0;
    _sampleOpen = false;
    render();
    return;
  }
  if (e.target.closest("[data-th-add-scene]")) {
    if (_draft.scenes.length >= THEATER_ECONOMY.maxScenes) return;
    cancelInFlightCoach();
    const id = `sc_${Date.now().toString(36)}_${_draft.scenes.length + 1}`;
    _draft.scenes.push({ id, text: "", usedSample: false, tier: 1, actions: [], detectedRhetoric: [], detectedPatterns: [], stageFx: [], aiFeedback: "", coachResult: null, coachDirty: false });
    _activeSceneIdx = _draft.scenes.length - 1;
    _sampleOpen = false;
    _statusText = `➕ 已新增第 ${_draft.scenes.length} 幕！`;
    render();
    return;
  }
  if (e.target.closest("[data-th-del-scene]")) {
    if (_draft.scenes.length <= 1) return;
    const sc = curScene();
    if (String(sc.text || "").trim().length > 0 && !window.confirm(`確定要刪除第 ${_activeSceneIdx + 1} 幕的內容嗎？`)) return;
    cancelInFlightCoach();
    _draft.scenes.splice(_activeSceneIdx, 1);
    _activeSceneIdx = Math.max(0, _activeSceneIdx - 1);
    _sampleOpen = false;
    syncDraftSummary();
    _statusText = "🗑 已刪除該幕。";
    render();
    return;
  }
  // 局部切換示範句（絕不銷毀 button 焦點！）
  const sampleBtn = e.target.closest("[data-th-toggle-sample]");
  if (sampleBtn) {
    _sampleOpen = !_sampleOpen;
    if (_sampleOpen) curScene().usedSample = true;
    sampleBtn.setAttribute("aria-expanded", _sampleOpen ? "true" : "false");
    sampleBtn.textContent = _sampleOpen ? "🙈 收起靈感示範句" : "👀 卡關了？參考一句靈感示範（不扣分喔！）";
    const panel = _modalEl?.querySelector("#thSamplePanel");
    if (panel) panel.classList.toggle("hidden", !_sampleOpen);
    const starWrap = _modalEl?.querySelector("#thCoachStarWrap");
    if (starWrap && curScene().usedSample) starWrap.innerHTML = `<span class="tt-th-small-muted">已參考靈感示範</span>`;
    updateSceneRailInPlace();
    syncDraftSummary();
    return;
  }
  if (e.target.closest("[data-th-coach]")) { runCoachAndPlay(); return; }

  const cueBtn = e.target.closest("[data-th-cue]");
  if (cueBtn) {
    _cueTab = cueBtn.dataset.thCue || "rhetoric";
    _modalEl?.querySelectorAll("[data-th-cue]").forEach((b) => {
      const act = b.dataset.thCue === _cueTab;
      b.classList.toggle("active", act);
      b.setAttribute("aria-pressed", act ? "true" : "false");
    });
    const cueList = _modalEl?.querySelector("#thCueList");
    if (cueList) cueList.innerHTML = renderCueCardsHtml(getActiveCoachOrLocal(curScene()));
    return;
  }
  const grpBtn = e.target.closest("[data-th-group]");
  if (grpBtn) {
    _actorGroup = grpBtn.dataset.thGroup || "special";
    _modalEl?.querySelectorAll("[data-th-group]").forEach((b) => {
      const act = b.dataset.thGroup === _actorGroup;
      b.classList.toggle("active", act);
      b.setAttribute("aria-pressed", act ? "true" : "false");
    });
    const castGrid = _modalEl?.querySelector("#thCastGrid");
    if (castGrid) castGrid.innerHTML = renderCastGridHtml();
    return;
  }
  const muteBtn = e.target.closest("[data-th-mute]");
  if (muteBtn) {
    const muted = theaterAudio.toggleMute();
    muteBtn.textContent = muted ? "🔇" : "🔊";
    muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    return;
  }
  const playBtn = e.target.closest("[data-th-play]");
  if (playBtn && _stage) {
    const mode = playBtn.dataset.thPlay;
    if (mode === "stop") {
      _stage.stop();
      restoreDraftToStage();
      _statusText = "⏹ 已停止演出並回到目前草稿。";
      syncFoot();
      return;
    }
    if (mode === "demo") { runDemoPlayback(THEATER_DEMO_SCRIPTS[0]); return; }
    if (mode === "all") {
      _draft.scenes.forEach((sc) => {
        if (!sc.actions?.length && sc.text) {
          const p = parseSceneLocally(sc.text, { castIds: _draft.castIds, lang: _draft.lang, usedSample: sc.usedSample, grade: getEffectiveGrade() });
          Object.assign(sc, { tier: p.performanceTier, actions: p.actions, detectedRhetoric: p.detectedRhetoric, detectedPatterns: p.detectedPatterns, stageFx: p.stageFx });
        }
      });
      maybeScrollStageIntoView();
      _stage.playScript(_draft, {
        onSceneChange: (idx) => { _statusText = `🎬 正在演出「${_draft.title}」第 ${idx + 1}/${_draft.scenes.length} 幕…`; syncFoot(); },
        onComplete: () => { restoreDraftToStage(); _statusText = `🎉 全劇「${_draft.title}」演出完畢！`; syncFoot(); },
      });
      return;
    }
    // 優先重播 AI 導演已編排好的本幕動作！
    const sc = curScene();
    const playData = (sc.actions && sc.actions.length)
      ? { ...sc, performanceTier: sc.tier || 1 }
      : parseSceneLocally(sc.text, { castIds: _draft.castIds, lang: _draft.lang, usedSample: sc.usedSample, grade: getEffectiveGrade() });
    maybeScrollStageIntoView();
    _stage.setBackdrop(_draft.backdropId);
    _stage.setCast(_draft.castIds);
    _stage.playScene(playData, {
      caption: `第 ${_activeSceneIdx + 1} 幕`,
      onComplete: () => {
        const fb = sc.aiFeedback || playData.stageFeedback || "";
        _statusText = `✨ 預演完成！${fb}`;
        syncFoot();
      },
    });
    return;
  }
  const bgBtn = e.target.closest("[data-th-bg]");
  if (bgBtn) {
    _draft.backdropId = bgBtn.dataset.thBg || "plaza";
    const bg = getTheaterBackdropById(_draft.backdropId);
    _modalEl?.querySelectorAll("[data-th-bg]").forEach((b) => {
      const act = b.dataset.thBg === _draft.backdropId;
      b.classList.toggle("active", act);
      b.setAttribute("aria-pressed", act ? "true" : "false");
    });
    _stage?.setBackdrop(_draft.backdropId);
    _statusText = `🎨 已切換舞台背景幕為「${bg.name}」`;
    syncFoot();
    return;
  }
  // 就地更新選角按鈕狀態，保留焦點與 #thCastGrid 捲軸位置！
  const actBtn = e.target.closest("[data-th-actor]");
  if (actBtn) {
    const id = actBtn.dataset.thActor;
    const idx = _draft.castIds.indexOf(id);
    if (idx >= 0) {
      if (_draft.castIds.length <= 1) {
        _statusText = "舞台上至少要留 1 位角色喔！";
      } else {
        _draft.castIds.splice(idx, 1);
        actBtn.classList.remove("selected");
        actBtn.setAttribute("aria-pressed", "false");
        _statusText = `已請「${getTheaterActorById(id).name}」先回後台休息。`;
      }
    } else if (_draft.castIds.length >= 4) {
      _statusText = "每幕舞台最多同時上場 4 位角色喔，請先換下一位！";
    } else {
      _draft.castIds.push(id);
      actBtn.classList.add("selected");
      actBtn.setAttribute("aria-pressed", "true");
      _statusText = `🌟 「${getTheaterActorById(id).name}」已站上紙偶舞台！`;
    }
    const castCnt = _modalEl?.querySelector("#thCastCount");
    if (castCnt) castCnt.textContent = `已選 ${_draft.castIds.length}/4 位`;
    _stage?.setCast(_draft.castIds);
    syncLiveStudioMetrics(curScene().text, { castOnly: true });
    syncFoot();
    return;
  }
  const watchBtn = e.target.closest("[data-th-watch-demo]");
  if (watchBtn) { cancelInFlightCoach(); _autoPlayDemoOnStudio = true; _activeTab = "studio"; render(); return; }
  const demoBtn = e.target.closest("[data-th-load-demo]");
  if (demoBtn) {
    const demo = THEATER_DEMO_SCRIPTS.find((s) => s.id === demoBtn.dataset.thLoadDemo);
    if (demo) {
      cancelInFlightCoach();
      _draft.title = demo.title;
      _draft.lang = demo.lang || "zh";
      _draft.backdropId = demo.backdropId;
      _draft.castIds = [...demo.castIds];
      _draft.scenes = demo.scenes.map((s) => ({ ...s, actions: [...(s.actions || [])], coachResult: null, coachDirty: false }));
      _activeSceneIdx = 0;
      _sampleOpen = false;
      _activeTab = "studio";
      _statusText = `👀 已載入完整 ${demo.scenes.length} 幕示範劇本「${demo.title}」，可點各幕分鏡比較差異！`;
      render();
    }
  }
}

function handleModalInput(e) {
  if (e.target?.id === "thScriptTitle") {
    _draft.title = String(e.target.value || "").slice(0, 28) || "未命名小鎮劇本";
  }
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
  if (_focusTimer) clearTimeout(_focusTimer);
  _focusTimer = setTimeout(() => {
    _focusTimer = 0;
    if (!isTheaterModalOpen()) return;
    (el.querySelector("#thSceneInput") || el.querySelector("#btnCloseTheater"))?.focus?.();
  }, 20);
}

export function closeTheaterModal() {
  if (_focusTimer) { clearTimeout(_focusTimer); _focusTimer = 0; }
  if (!_modalEl || _modalEl.classList.contains("hidden")) return;
  cancelInFlightCoach();
  disposeStudioIme();
  if (_stage) { _stage.dispose(); _stage = null; }
  theaterAudio.stopAll();
  _modalEl.classList.add("hidden");
  _ctx?.onClose?.();
  if (_prevFocusEl?.isConnected) _prevFocusEl.focus?.();
  _prevFocusEl = null;
}
