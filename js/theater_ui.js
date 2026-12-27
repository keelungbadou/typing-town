// 《紙雕小鎮：小鎮劇場》整頁彈窗 UI 控制器（Phase 2 完整精修版）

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
import { renderActorPortraitHtml } from "./theater_puppets.js";
import { createTheaterStage } from "./theater_stage.js";
import { theaterAudio } from "./theater_audio.js";

export { renderActorPortraitHtml };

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
  if (!ids.length) return "寫下動作或修辭，按下「▶ 預演這一幕」看紅幕拉開！";
  const names = ids.map((id) => getTheaterRhetoricDef(id)?.name).filter(Boolean);
  return `✨ 偵測觸發：${names.join("、")}`;
}

let _modalEl = null;
let _stage = null;
let _ctx = null;
let _prevFocusEl = null;
let _focusTimer = 0;
let _backdropDownOnSelf = false;
let _isComposing = false;
let _activeTab = "studio";
let _actorGroup = "special";
let _cueTab = "rhetoric";
let _autoPlayDemoOnStudio = false;
let _draft = createEmptyScript({
  title: "吉古拉的新朋友",
  backdropId: "plaza",
  lang: "zh",
});
let _lastParse = null;
let _statusText = `🎭 歡迎來到紙雕大劇場！已載入全部 ${THEATER_ACTORS.length} 位角色與 ${THEATER_ACTIONS.length + THEATER_RHETORIC.length} 項動作／修辭句型規則。`;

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
  document.addEventListener("visibilitychange", onDocVisChange);
  _modalEl = el;
  return el;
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
  const muted = theaterAudio.isMuted();
  return `
    <div id="thStageHost" class="tt-th-stage-host"></div>
    <div class="tt-th-ctrl-bar">
      <button type="button" class="tt-btn-primary tt-btn-sm" data-th-play="current">▶ 預演這一幕</button>
      <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="demo">🎬 示範三幕連播（🥉→🥈→🥇）</button>
      <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="stop">⏹ 停止</button>
      <button type="button" class="tt-pill tt-btn tt-btn-sm" id="btnThMute" data-th-mute="1" aria-pressed="${muted ? "true" : "false"}" aria-label="切換劇場音效">${muted ? "🔇 音效關" : "🔊 音效開"}</button>
      <span class="tt-th-ctrl-tip">點「預演」看紅幕拉開與修辭特效！</span>
    </div>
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

function restoreDraftToStage() {
  if (!_stage) return;
  _stage.setBackdrop(_draft.backdropId);
  _stage.setCast(_draft.castIds);
  _stage.setTierPreview(_lastParse?.performanceTier || 1, formatFloorCaption(_lastParse));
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
  // 若正在播示範劇或預演，不搶寫舞台等級與狀態
  if (_stage && !_stage.isPlaying()) {
    _stage.setTierPreview(_lastParse.performanceTier, formatFloorCaption(_lastParse));
  }
  const cueList = _modalEl?.querySelector("#thCueList");
  if (cueList) cueList.innerHTML = renderCueCardsHtml(_lastParse);
}

function runDemoPlayback(demo) {
  if (!_stage || !demo) return;
  _modalEl?.querySelector("#thStageHost")?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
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
    const host = el.querySelector("#thStageHost");
    if (host) {
      _stage = createTheaterStage(host, { backdropId: _draft.backdropId, castIds: _draft.castIds });
      _stage?.setTierPreview(_lastParse?.performanceTier || 1, formatFloorCaption(_lastParse));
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
  const muteBtn = e.target.closest("[data-th-mute]");
  if (muteBtn) {
    const muted = theaterAudio.toggleMute();
    muteBtn.textContent = muted ? "🔇 音效關" : "🔊 音效開";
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
    if (mode === "demo") {
      runDemoPlayback(THEATER_DEMO_SCRIPTS[0]);
      return;
    }
    const text = _draft.scenes[0].text;
    const parsed = parseSceneLocally(text, {
      castIds: _draft.castIds,
      lang: _draft.lang,
      usedSample: _draft.scenes[0].usedSample,
    });
    _modalEl?.querySelector("#thStageHost")?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    _stage.setBackdrop(_draft.backdropId);
    _stage.setCast(_draft.castIds);
    _statusText = `▶ 正在預演目前這一幕（${tierBadgeText(parsed.performanceTier)}）…`;
    syncFoot();
    _stage.playScene(parsed, {
      onComplete: () => {
        const nextTip = parsed.guidedPrompts?.[0] ? ` ｜ 下一步試試：${parsed.guidedPrompts[0]}` : "";
        _statusText = `✨ 預演完成！${parsed.stageFeedback}${nextTip}`;
        syncFoot();
      },
    });
    return;
  }
  const bgBtn = e.target.closest("[data-th-bg]");
  if (bgBtn) {
    _draft.backdropId = bgBtn.dataset.thBg || "plaza";
    const bg = getTheaterBackdropById(_draft.backdropId);
    _modalEl?.querySelectorAll("[data-th-bg]").forEach((b) => b.classList.toggle("active", b.dataset.thBg === _draft.backdropId));
    _stage?.setBackdrop(_draft.backdropId);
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
    _stage?.setCast(_draft.castIds);
    syncLiveStudioMetrics(_draft.scenes[0].text);
    syncFoot();
    return;
  }
  const watchBtn = e.target.closest("[data-th-watch-demo]");
  if (watchBtn) {
    _autoPlayDemoOnStudio = true;
    _activeTab = "studio";
    render();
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
      const lastScene = demo.scenes[demo.scenes.length - 1];
      _draft.scenes[0].text = lastScene?.text || "";
      _draft.scenes[0].usedSample = false;
      _activeTab = "studio";
      _statusText = `👀 已載入示範劇本「${demo.title}」大師範例，點「▶ 預演這一幕」看效果！`;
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
  if (_focusTimer) clearTimeout(_focusTimer);
  _focusTimer = setTimeout(() => {
    _focusTimer = 0;
    if (!isTheaterModalOpen()) return;
    const focusTarget = el.querySelector("#thSceneInput") || el.querySelector("#btnCloseTheater");
    focusTarget?.focus?.();
  }, 20);
}

export function closeTheaterModal() {
  if (_focusTimer) { clearTimeout(_focusTimer); _focusTimer = 0; }
  if (!_modalEl || _modalEl.classList.contains("hidden")) return;
  if (_stage) { _stage.dispose(); _stage = null; }
  theaterAudio.stopAll();
  _modalEl.classList.add("hidden");
  _ctx?.onClose?.();
  if (_prevFocusEl?.isConnected) _prevFocusEl.focus?.();
  _prevFocusEl = null;
}
