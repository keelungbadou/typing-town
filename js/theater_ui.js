// 《紙雕小鎮：小鎮劇場》Phase 3 編劇創作室進階版（經 Edu/Debug/UI 審查全面精修）
// 1. 每幕獨立快取 AI coachResult，打字／改選角絕不覆蓋 AI 指導與示範句
// 2. AbortController + requestId 競態防護，切幕／切頁／切語／關窗安全取消
// 3. 局部 DOM diff 更新（不破壞 focus 與 scrollTop）+ 完整 IME destroy()

import {
  THEATER_ACTOR_GROUPS,
  THEATER_ACTORS,
  THEATER_ACTIONS,
  THEATER_RHETORIC,
  THEATER_EN_ACTIONS,
  THEATER_EN_VOCAB,
  THEATER_BACKDROPS,
  THEATER_STAGE_PROPS,
  THEATER_ECONOMY,
  THEATER_REVIEW_TAGS,
  THEATER_DEMO_SCRIPTS,
  getTheaterActorById,
  getTheaterActorsByGroup,
  getTheaterBackdropById,
  getTheaterRhetoricDef,
  detectTheaterLang,
  createEmptyScript,
} from "./theater_data.js";
import { parseSceneLocally, sanitizeCoachResult, checkSceneBackstageConsistency } from "./theater_parser.js";
import {
  renderActorPortraitHtml,
  setTheaterPlayerPaperDollConfig,
  ensureTheaterRealCutouts,
  getTheaterWardrobeCatalog,
  renderWardrobeCellHtml,
  renderScenicPropHtml,
} from "./theater_puppets.js";
import { createTheaterStage } from "./theater_stage.js";
import { theaterAudio } from "./theater_audio.js";
import { attachImeSafeInput } from "./typing_engine.js";
import { initRichTooltip, registerRichTip, setDynamicRichTip, hideRichTooltip } from "./rich_tooltip.js";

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

function formatFloorCaption() {
  return "按「預演」觀看演出與建議";
}

function setCtrlStatus(text = "", tone = "") {
  // 演出進度與謝幕拍手回饋已整合進左側「🤖 指導」分頁卡片內，不再佔用控制列！
  const box = _modalEl?.querySelector("#thCoachApplause");
  if (!box) return;
  if (!text) {
    box.className = "tt-th-coach-applause hidden";
    box.textContent = "";
    return;
  }
  box.textContent = String(text);
  box.className = `tt-th-coach-applause${tone ? ` is-${tone}` : ""}`;
}

function switchLeftTab(tab) {
  _leftTab = tab || "script";
  _modalEl?.querySelectorAll("[data-th-left-tab]").forEach((b) => {
    const act = b.dataset.thLeftTab === _leftTab;
    b.classList.toggle("active", act);
    b.setAttribute("aria-selected", act ? "true" : "false");
  });
  _modalEl?.querySelectorAll("[data-th-left-pane]").forEach((p) => {
    p.classList.toggle("hidden", p.dataset.thLeftPane !== _leftTab);
  });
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
let _cueEnTab = "pattern";
let _leftTab = "script";
let _rightTab = "cast";
let _propCat = "all";
let _wbCat = "hat";
let _autoPlayDemoOnStudio = false;
let _sampleOpen = false;
let _activeSceneIdx = 0;
let _draft = createEmptyScript({ title: "我的小鎮新劇", backdropId: "plaza", lang: "zh" });
let _statusText = "🎭 點擊角色、道具或直接寫劇本吧！";

// Phase 4 state: 正在熱映 / 放映廳短評 / 我的劇本雲端同步
let _showingItems = [];
let _showingLoaded = false;
let _showingLoading = false;
let _showingFilter = { q: "", lang: "all", sort: "score", featuredOnly: false };
let _showingReqSeq = 0;
let _mineItems = [];
let _mineLedger = { creatorEarnedCoins: 0, viewerRewardedPlays: 0 };
let _mineAssignments = [];
let _mineLoaded = false;
let _mineLoading = false;
let _mineReqSeq = 0;
let _mineCoins = null;
let _screening = null; // { script, ticketToken, reviews, unlockedReview, selectedTag, reviewText, submittingReview, ended }
let _screenReqSeq = 0;
let _saveBusy = false;
let _actionBusy = false;
let _lastPlayerUid = "";

async function apiTheaterGet(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const resp = await fetch(`/api/theater?${qs}`, { credentials: "same-origin" });
  const json = await resp.json().catch(() => ({ ok: false, error: "BAD_JSON" }));
  return { status: resp.status, ok: resp.ok && json?.ok !== false, json };
}

async function apiTheaterPost(payload = {}) {
  const resp = await fetch("/api/theater", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await resp.json().catch(() => ({ ok: false, error: "BAD_JSON" }));
  return { status: resp.status, ok: resp.ok && json?.ok !== false, json };
}

function syncProfileCoins(nextCoins) {
  if (!Number.isFinite(Number(nextCoins))) return;
  const val = Math.max(0, Math.floor(Number(nextCoins)));
  _mineCoins = val;
  if (_ctx?.profile) _ctx.profile.coins = val;
  try { _ctx?.onCoinsChanged?.(val); } catch {}
}

function getReviewTagDef(id) {
  return THEATER_REVIEW_TAGS.find((t) => t.id === id) || THEATER_REVIEW_TAGS[1];
}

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
  if (starEl) starEl.textContent = `✨ ${_draft.originalStars}`;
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
  const btn = _modalEl?.querySelector("#btnThPreviewPlay");
  if (btn?.isConnected) {
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
    btn.textContent = "▶ 預演";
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

let _demoMenuEl = null;

function closeDemoMenu() {
  if (_demoMenuEl) _demoMenuEl.classList.add("hidden");
}

function toggleDemoMenu(anchorBtn) {
  if (!anchorBtn) return;
  if (!_demoMenuEl || !_demoMenuEl.isConnected) {
    _demoMenuEl = document.createElement("div");
    _demoMenuEl.id = "thDemoMenu";
    _demoMenuEl.className = "tt-th-demo-menu hidden";
    _demoMenuEl.setAttribute("role", "menu");
    _demoMenuEl.setAttribute("aria-label", "挑選示範或接寫劇本");
    document.body.appendChild(_demoMenuEl);
    _demoMenuEl.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-th-demo-close]")) { closeDemoMenu(); return; }
      const playBtn = ev.target.closest("[data-th-demo-play]");
      if (playBtn) {
        const d = THEATER_DEMO_SCRIPTS.find((x) => x.id === playBtn.dataset.thDemoPlay);
        closeDemoMenu();
        if (d) runDemoPlayback(d);
        return;
      }
      const loadBtn = ev.target.closest("[data-th-demo-load]");
      if (loadBtn) {
        const demo = THEATER_DEMO_SCRIPTS.find((x) => x.id === loadBtn.dataset.thDemoLoad);
        closeDemoMenu();
        if (demo) {
          cancelInFlightCoach();
          const isStarter = demo.scriptKind === "starter";
          _draft = createEmptyScript({ title: isStarter ? `${demo.title}（我的續寫）` : `${demo.title}（練習）`, backdropId: demo.backdropId, lang: demo.lang || "zh" });
          _draft.castIds = [...demo.castIds];
          const demoProps = Array.isArray(demo.stageProps) ? demo.stageProps : [];
          _draft.stageProps = [];
          _draft.scenes = demo.scenes.map((s, si) => {
            const hasTxt = String(s.text || "").trim().length > 0;
            return {
              ...s,
              backdropId: s.backdropId !== undefined ? s.backdropId : (hasTxt ? (demo.backdropId || "plaza") : ""),
              castIds: Array.isArray(s.castIds) ? [...s.castIds] : (hasTxt ? [...(demo.castIds || [])] : []),
              stageProps: Array.isArray(s.stageProps)
                ? s.stageProps.map((p) => ({ ...p }))
                : (hasTxt ? demoProps.map((p) => ({ ...p })) : []),
              usedSample: isStarter ? (si === 0) : true,
              actions: [...(s.actions || [])],
              coachResult: null,
              coachDirty: false,
            };
          });
          _activeSceneIdx = isStarter && _draft.scenes.length > 1 ? 1 : 0;
          _leftTab = "script";
          _sampleOpen = false;
          _activeTab = "studio";
          _statusText = isStarter
            ? `✍️ ${demo.starterHint || "開頭已經鋪好笑點，在第 2 段自由接寫爆笑結局吧！"}`
            : `👀 已另存為練習草稿「${_draft.title}」，可點各段落學習起承轉合！`;
          render();
        }
      }
    });
    document.addEventListener("pointerdown", (ev) => {
      if (!_demoMenuEl || _demoMenuEl.classList.contains("hidden")) return;
      if (!ev.target.closest?.("#thDemoMenu") && !ev.target.closest?.("[data-th-play='demo']")) closeDemoMenu();
    });
  }
  if (!_demoMenuEl.classList.contains("hidden")) {
    closeDemoMenu();
    return;
  }
  hideRichTooltip();
  const complete = THEATER_DEMO_SCRIPTS.filter((d) => d.scriptKind !== "starter");
  const starters = THEATER_DEMO_SCRIPTS.filter((d) => d.scriptKind === "starter");
  const rowHtml = (d, isStarter) => `
    <div class="tt-th-demo-row">
      <div class="tt-th-demo-info">
        <strong>${d.lang === "en" ? "🇬🇧 " : ""}${esc(d.title)}</strong>
        <small>${esc(d.authorName || "")} · ${d.scenes.length} 段 · ${isStarter ? "保留第 2 段原創星" : "完整示範"}</small>
      </div>
      <div class="tt-th-demo-acts">
        <button type="button" data-th-demo-play="${esc(d.id)}">▶ 播放</button>
        <button type="button" class="is-main" data-th-demo-load="${esc(d.id)}">${isStarter ? "✍️ 接寫" : "👀 載入"}</button>
      </div>
    </div>
  `;
  _demoMenuEl.innerHTML = `
    <div class="tt-th-demo-head">
      <span>🌟 挑選示範／接寫劇本</span>
      <button type="button" class="tt-rt-close" data-th-demo-close aria-label="關閉清單">✕</button>
    </div>
    <div class="tt-th-demo-sec">🤣 完整搞笑範例（${complete.length}）</div>
    ${complete.map((d) => rowHtml(d, false)).join("")}
    <div class="tt-th-demo-sec is-starter">✍️ 接寫挑戰（${starters.length}）</div>
    ${starters.map((d) => rowHtml(d, true)).join("")}
  `;
  _demoMenuEl.classList.remove("hidden");
  const aRect = anchorBtn.getBoundingClientRect();
  const pRect = _demoMenuEl.getBoundingClientRect();
  const margin = 12;
  const left = Math.max(margin, Math.min(window.innerWidth - pRect.width - margin, aRect.left + aRect.width / 2 - pRect.width / 2));
  const fitBelow = aRect.bottom + 8 + pRect.height <= window.innerHeight - margin;
  const top = fitBelow ? aRect.bottom + 8 : Math.max(margin, aRect.top - pRect.height - 8);
  _demoMenuEl.style.left = `${Math.round(left)}px`;
  _demoMenuEl.style.top = `${Math.round(top)}px`;
}

let _theaterTipsReady = false;
function ensureTheaterRichTips() {
  initRichTooltip();
  if (_theaterTipsReady) return;
  _theaterTipsReady = true;
  registerRichTip("th_title", {
    icon: "🎭", title: "紙雕大劇場", badge: "創作＋寫作",
    sections: [
      { label: "怎麼玩？", items: ["選角色、換背景、擺道具與衣櫥配件", "在左側寫下故事，按「▶ 預演」直接拉幕並看指導建議"] },
      { label: "留意重點", tone: "gold", items: ["善用修辭與句型會觸發聚光燈、紙花與特效！"] },
    ],
  });
  registerRichTip("th_coach_play", {
    icon: "✨", title: "指導彩排", badge: "核心按鈕",
    sections: [
      { label: "按下後會做什麼", items: ["閱讀你寫的故事，自動幫角色編排動作與對白", "立刻拉開紅幕，把整段故事演出給你看！"] },
      { label: "留意重點", tone: "warn", items: ["改寫文字後按鈕會出現橘點「待更新」，記得再按一次重新排戲！"] },
    ],
  });
registerRichTip("th_play_cur", {
    icon: "▶", title: "預演本段", badge: "核心按鈕",
    sections: [
      { label: "按下後會做什麼", items: ["自動切到左側「🤖 指導」分頁並排戲演出", "文字有修改時會重新請 AI 給寫作建議並演出喔！"] },
    ],
  });
  registerRichTip("th_play_all", { icon: "🎬", title: "連播全文", sections: [{ label: "說明", text: "從第 1 段一口氣連播到最後一段，檢查整篇故事的節奏與笑點！" }] });
  registerRichTip("th_play_demo", {
    icon: "🌟", title: "挑選示範／接寫劇本", badge: "7 部範例",
    sections: [
      { label: "包含內容", items: ["4 部完整搞笑範例（中／英文）", "3 部留白接寫挑戰（開頭鋪梗、你寫結局）"] },
      { label: "留意重點", tone: "gold", items: ["點擊會打開清單讓你手動挑選「播放」或「載入編輯／接寫」。"] },
    ],
  });
  registerRichTip("th_stop", { icon: "⏹", title: "停止演出", sections: [{ label: "說明", text: "中斷播放並把舞台恢復成編輯狀態。" }] });
  registerRichTip("th_save", {
    icon: "💾", title: "儲存草稿",
    sections: [
      { label: "說明", text: "將劇本、角色、背景與擺放的道具位置／大小／層級存到雲端。" },
      { label: "留意重點", tone: "warn", items: ["關閉視窗前別忘了先儲存，才不會弄丟心血！"] },
    ],
  });
  registerRichTip("th_mute", { icon: "🔊", title: "切換音效", sections: [{ label: "說明", text: "開啟或靜音劇場音效（含 40 種擬聲詞與環境聲、動作、轉場與掌聲）。" }] });
  registerRichTip("th_orig_star", {
    icon: "✨", title: "原創星", badge: "售票加成",
    sections: [
      { label: "獲得條件", tone: "ok", items: ["本段「沒看過示範句」", "且演出等級達到 🥈 生動演出 或 🥇 大師聚光"] },
      { label: "留意重點", tone: "gold", items: ["有原創星的劇本在「熱映」上架後，才可以設定金幣門票喔！"] },
    ],
  });
  registerRichTip("th_dirty", { icon: "●", title: "內容已修改", sections: [{ label: "留意重點", tone: "warn", text: "文字已更動，記得再按一次「指導彩排」才會更新舞台動作與評等。" }] });
  registerRichTip("th_sample", {
    icon: "👀", title: "看一句示範",
    sections: [
      { label: "說明", text: "卡關時可以偷看一句改寫示範找靈感。" },
      { label: "留意重點", tone: "warn", items: ["參考示範不會扣分，但「這一段」將不會計入 ✨ 原創星喔！"] },
    ],
  });
  registerRichTip("th_add_scene", { icon: "＋", title: "新增一段", sections: [{ label: "說明", text: `最多可寫 ${THEATER_ECONOMY.maxScenes} 段（一段就是一幕），建議依起、承、轉、合分段更有條理！` }] });
  registerRichTip("th_del_scene", { icon: "🗑", title: "刪除此段", sections: [{ label: "留意重點", tone: "warn", text: "至少會保留 1 段，刪除前請確認文字是否還需要。" }] });
  registerRichTip("th_live_meta", {
    icon: "📊", title: "本段偵測統計",
    sections: [{ label: "圖示意思", items: ["🎬 動作指令拍數", "✨ 修辭法數量", "🧩 核心句型數量"] }],
  });
  registerRichTip("th_lang_zh", { icon: "中", title: "中文劇本", sections: [{ label: "說明", text: "偵測中文修辭法（譬喻、擬人、誇飾…）與核心句型。" }] });
  registerRichTip("th_lang_en", { icon: "EN", title: "英文短劇", sections: [{ label: "說明", text: "偵測問候、情緒、-ing 動作與禮貌請求等英文句型！" }] });
  registerRichTip("th_wb_hint", {
    icon: "👗", title: "衣櫥與道具操作",
    sections: [{ label: "小撇步", items: ["點擊道具放到舞台（最多 8 件）", "點選舞台上的道具會浮出工具列：縮小／放大、左右翻轉、移到角色前後、移除", "直接左右拖曳即可調整位置！"] }],
  });
  registerRichTip("th_tier", {
    icon: "🏅", title: "本段演出等級",
    sections: [{ label: "三種等級", items: ["🥉 初稿彩排：有基本角色／對話就能演", "🥈 生動演出：語句通順＋動作或修辭", "🥇 大師聚光：多種修辭＋句型，全場灑紙花！"] }],
  });
  registerRichTip("th_title_input", { icon: "📝", title: "劇本標題", sections: [{ label: "說明", text: "最多 28 字，取個好笑又吸睛的名稱會吸引更多同學買票看戲！" }] });
  registerRichTip("th_close", { icon: "✕", title: "關閉劇場", sections: [{ label: "留意重點", tone: "warn", text: "離開前記得先按「💾 儲存」，才不會遺失草稿。" }] });

  // Pre-register every action & rhetoric rich tooltip once
  THEATER_ACTIONS.forEach((act) => {
    registerRichTip(`th_cue_${act.id}`, {
      icon: act.icon, title: act.name, badge: "動作指令",
      sections: [
        { label: "可以這樣寫", tone: "ok", items: act.hints },
        { label: "操作小撇步", tone: "gold", text: "點擊這張晶片，會直接把提示詞插進劇本游標處！" },
      ],
    });
  });
  THEATER_RHETORIC.forEach((r) => {
    registerRichTip(`th_cue_${r.id}`, {
      icon: r.icon, title: r.name, badge: `${r.grade} 年級`,
      kv: [{ k: "句型骨架", v: r.skeleton }, { k: "舞台特效", v: r.stageDesc }],
      sections: [
        { label: "例句參考", tone: "ok", items: r.hints || [] },
        { label: "留意重點", tone: "gold", text: "點擊晶片直接插入骨架，把「……」或「＿＿」換成自己的句子就能拿高分！" },
      ],
    });
  });
}

function ensureModalDom() {
  ensureTheaterRichTips();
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
          <h2 id="theaterDialogTitle" data-tt-tip="th_title">🎭 紙雕大劇場</h2>
          <div class="tt-th-head-studio" id="thHeadStudio"></div>
        </div>
        <nav class="tt-th-tabs" role="tablist" aria-label="劇場分頁">
          <button type="button" role="tab" aria-selected="false" class="tt-th-tab" data-th-tab="showing">🎬 熱映</button>
          <button type="button" role="tab" aria-selected="false" class="tt-th-tab" data-th-tab="studio">✍️ 創作室</button>
          <button type="button" role="tab" aria-selected="false" class="tt-th-tab" data-th-tab="mine">📁 我的劇本</button>
        </nav>
        <button type="button" class="tt-th-close" id="btnCloseTheater" aria-label="關閉劇場" data-tt-tip="th_close">✕</button>
      </header>
      <main class="tt-th-body" id="theaterBody"></main>
      <footer class="tt-th-foot" id="theaterFoot" role="status" aria-live="polite"></footer>
    </div>
  `;
  document.body.appendChild(el);
  el.querySelector("#btnCloseTheater")?.addEventListener("click", () => { closeDemoMenu(); hideRichTooltip(); closeTheaterModal(); });
  el.addEventListener("mousedown", (e) => { _backdropDownOnSelf = (e.target === el); });
  el.addEventListener("click", (e) => {
    if (e.target === el && _backdropDownOnSelf) { closeDemoMenu(); hideRichTooltip(); closeTheaterModal(); }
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

function renderCueCardsHtml(parseRes, groupOverride = null) {
  const grp = groupOverride || (_cueTab === "en" ? "rhetoric" : _cueTab);
  const hitSet = new Set([
    ...(parseRes?.detectedRhetoric || []),
    ...(parseRes?.detectedPatterns || []),
    ...(parseRes?.actions || []).map((a) => a.cmd),
  ]);
  if (grp === "en_actions") {
    return THEATER_EN_ACTIONS.map((a) => {
      const tipId = setDynamicRichTip(`th_ena_${a.id}`, {
        icon: a.icon, title: `${a.word} · ${a.zh}`, badge: "英文動作",
        sections: [
          { label: "例句參考", tone: "ok", text: a.tip },
          { label: "小撇步", tone: "gold", text: "點擊直接插入英文動詞，預演時紙偶會跟著演出這個動作！" },
        ],
      });
      return `
        <button type="button" class="tt-th-cue-chip ${hitSet.has(a.id) ? "is-hit" : ""}" data-cue-id="${esc(a.id)}" data-cue-insert="${esc(a.insert)}" data-tt-tip="${esc(tipId)}">
          <span>${esc(a.icon)} ${esc(a.word)}</span>
          <small>${esc(a.zh)}</small>
        </button>
      `;
    }).join("");
  }
  if (grp === "en_vocab") {
    return THEATER_EN_VOCAB.map((v, vi) => {
      const tipId = setDynamicRichTip(`th_env_${vi}`, {
        icon: v.icon, title: `${v.word}（${v.zh}）`, badge: v.cat,
        sections: [{ label: "小撇步", tone: "gold", text: "點擊直接把這個實用英文單字插進故事裡！" }],
      });
      return `
        <button type="button" class="tt-th-cue-chip" data-cue-insert="${esc(v.word)} " data-tt-tip="${esc(tipId)}">
          <span>${esc(v.icon)} ${esc(v.word)}</span>
          <small>${esc(v.zh)}</small>
        </button>
      `;
    }).join("");
  }
  if (grp === "actions") {
    return THEATER_ACTIONS.map((act) => {
      const tpl = act.hints?.[0] || act.name;
      return `
        <button type="button" class="tt-th-cue-chip ${hitSet.has(act.id) ? "is-hit" : ""}" data-cue-id="${esc(act.id)}" data-cue-insert="${esc(tpl)}" data-tt-tip="th_cue_${esc(act.id)}">
          <span>${esc(act.icon)} ${esc(act.name)}</span>
        </button>
      `;
    }).join("");
  }
  const items = THEATER_RHETORIC.filter((r) => r.group === grp);
  return items.map((r) => {
    const tpl = String(r.skeleton || "").split("／")[0].replace(/（[^）]*）/g, "").trim() || r.hints?.[0] || r.name;
    return `
      <button type="button" class="tt-th-cue-chip ${hitSet.has(r.id) ? "is-hit" : ""}" data-cue-id="${esc(r.id)}" data-cue-insert="${esc(tpl)}" data-tt-tip="th_cue_${esc(r.id)}">
        <span>${esc(r.icon)} ${esc(r.name)}</span>
      </button>
    `;
  }).join("");
}

function updateThemeTargetBarInPlace(parseRes) {
  const bar = _modalEl?.querySelector("#thThemeTargetBar");
  if (!bar || !Array.isArray(_draft.themeSpec?.requiredPatterns) || !_draft.themeSpec.requiredPatterns.length) return;
  const hitSet = new Set([...(parseRes?.detectedRhetoric || []), ...(parseRes?.detectedPatterns || [])]);
  bar.querySelectorAll("[data-th-req-pat]").forEach((pill) => {
    const pid = pill.dataset.thReqPat;
    const def = getTheaterRhetoricDef(pid);
    const hit = hitSet.has(pid);
    pill.classList.toggle("t2", hit);
    pill.textContent = `${hit ? "✓ " : ""}${def ? `${def.icon} ${def.name}` : pid}`;
  });
}

function updateCueHitClassesInPlace(parseRes) {
  updateThemeTargetBarInPlace(parseRes);
  const hitSet = new Set([
    ...(parseRes?.detectedRhetoric || []),
    ...(parseRes?.detectedPatterns || []),
    ...(parseRes?.actions || []).map((a) => a.cmd),
  ]);
  ["#thCueList", "#thCueListEn"].forEach((sel) => {
    const list = _modalEl?.querySelector(sel);
    if (!list) return;
    list.querySelectorAll("[data-cue-id]").forEach((card) => {
      card.classList.toggle("is-hit", hitSet.has(card.dataset.cueId));
    });
  });
}

function renderBackstageHintsHtml(scene) {
  const chk = checkSceneBackstageConsistency(scene?.text || "", {
    backdropId: getCurSceneBg(),
    castIds: getCurSceneCast(),
    stageProps: getCurSceneProps(),
    lang: _draft?.lang || "zh",
  });
  if (!chk.hints.length) return `<div id="thBackstageHintsWrap"></div>`;
  return `<div id="thBackstageHintsWrap"><ul class="tt-th-bs-warn-list">${chk.hints.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></div>`;
}

function renderCoachPanelHtml(coachRes, scene) {
  const res = coachRes || getActiveCoachOrLocal(scene);
  const origStar = !scene.usedSample && (Number(res.performanceTier || scene.tier || 1) >= 2);
  const prompts = Array.isArray(res.guidedPrompts) ? res.guidedPrompts.filter(Boolean) : [];
  const vocabs = Array.isArray(res.vocabHints) ? res.vocabHints.filter(Boolean) : [];
  return `
    <div class="tt-th-coach-box" id="thCoachBox" aria-busy="${_coachBusy ? "true" : "false"}">
      <div class="tt-th-coach-head">
        <span class="tt-th-coach-head-main">
          <span>${res?.fallback === false ? "🤖 導演回饋" : "💡 靈感小提示"}</span>
          <span class="tt-th-coach-applause hidden" id="thCoachApplause" aria-live="polite"></span>
        </span>
        <span style="display:inline-flex;gap:5px;align-items:center;">
          <span class="tt-th-dirty-note ${scene.coachDirty ? "" : "hidden"}" id="thCoachDirtyNote" data-tt-tip="th_dirty">● 待更新</span>
          <span id="thCoachStarWrap">${origStar ? `<span class="tt-th-orig-pill" data-tt-tip="th_orig_star">✨ 原創星</span>` : (scene.usedSample ? `<span class="tt-th-small-muted">已看示範</span>` : "")}</span>
        </span>
      </div>
      ${renderBackstageHintsHtml(scene)}
      <p class="tt-th-coach-msg">${esc(res.stageFeedback)}</p>
      ${prompts.length ? `<ul class="tt-th-coach-list">${prompts.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}
      ${vocabs.length ? `<div class="tt-th-vocab-row">${vocabs.map((v) => `<span class="tt-th-vocab-chip">${esc(v)}</span>`).join("")}</div>` : ""}
      ${res.sampleSentence ? `
        <div class="tt-th-sample-box">
          <button type="button" class="tt-th-sample-btn" id="btnThToggleSample" data-th-toggle-sample="1" aria-expanded="${_sampleOpen ? "true" : "false"}" aria-controls="thSamplePanel" data-tt-tip="th_sample">
            ${_sampleOpen ? "🙈 收起示範句" : "👀 看一句示範"}
          </button>
          <div id="thSamplePanel" class="tt-th-sample-panel ${_sampleOpen ? "" : "hidden"}">
            <p class="tt-th-sample-txt">${esc(res.sampleSentence)}</p>
          </div>
        </div>
      ` : ""}
    </div>
  `;
}

const PARAGRAPH_ARC_LABELS = {
  1: ["總"],
  2: ["起", "合"],
  3: ["起", "轉", "合"],
  4: ["起", "承", "轉", "合"],
  5: ["起", "承", "轉", "開", "合"],
  6: ["起", "承", "續", "轉", "開", "合"],
};
const PARAGRAPH_ARC_TIPS = {
  "總": "完整說出時間、人物、事件與感想，寫成一段精巧小短文。",
  "起": "交代時間、地點、人物與故事開頭，吸引讀者看下去！",
  "承": "接續開頭，鋪陳事件的細節、動作與對話。",
  "續": "延伸情節，多寫一個小互動或鋪陳線索，讓故事更豐富。",
  "轉": "出現突發狀況、誤會或轉折，製造笑點或緊張感！",
  "開": "把轉折展開，推進到故事最精彩的高潮！",
  "合": "解開誤會、圓滿收尾，或留下溫馨／好笑的結尾！",
};
function getParagraphArcLabel(idx, total) {
  const arr = PARAGRAPH_ARC_LABELS[Math.max(1, Math.min(6, Number(total) || 1))] || PARAGRAPH_ARC_LABELS[4];
  return arr[idx] || "";
}

function renderSceneRailHtml() {
  const total = _draft.scenes.length;
  return `
    <div class="tt-th-scene-rail" id="thSceneRail" role="group" aria-label="段落切換">
      ${_draft.scenes.map((s, i) => {
        const arc = getParagraphArcLabel(i, total);
        const tipId = setDynamicRichTip(`th_arc_${total}_${i}`, {
          icon: "📝", title: `第 ${i + 1} 段 · ${arc}`, badge: `${total}段結構`,
          sections: [{ label: "這一段可以怎麼寫", text: PARAGRAPH_ARC_TIPS[arc] || "寫下這一段發生的事情！" }],
        });
        return `
        <button type="button" class="tt-th-scene-pill ${i === _activeSceneIdx ? "active" : ""}" data-th-scene="${i}" aria-current="${i === _activeSceneIdx ? "step" : "false"}" data-tt-tip="${esc(tipId)}">
          ${i + 1}段-${arc}${tierEmoji(s.tier || 1)}${!s.usedSample && (s.tier || 1) >= 2 ? "✨" : ""}
        </button>
      `;
      }).join("")}
      <button type="button" class="tt-th-scene-act" data-th-add-scene="1" data-tt-tip="th_add_scene" ${total >= THEATER_ECONOMY.maxScenes ? "disabled" : ""}>＋</button>
      <button type="button" class="tt-th-scene-act is-del" data-th-del-scene="1" data-tt-tip="th_del_scene" ${total <= 1 ? "disabled" : ""}>🗑</button>
    </div>
  `;
}

function renderHeadStudioHtml() {
  const scene = curScene();
  const displayCoach = scene.coachResult || parseSceneLocally(scene.text, { castIds: _draft.castIds, lang: _draft.lang, usedSample: scene.usedSample, grade: getEffectiveGrade() });
  const origCnt = syncDraftOriginalCount();
  return `
    <input id="thScriptTitle" type="text" class="tt-th-title-input" maxlength="28" value="${esc(_draft.title)}" aria-label="故事標題" placeholder="故事標題…" data-tt-tip="th_title_input" />
    <span class="tt-th-orig-pill" id="thOrigStarCount" data-tt-tip="th_orig_star" style="flex-shrink:0;">✨ ${origCnt}</span>
    <span id="thTierBadge" class="${tierBadgeCls(displayCoach.performanceTier)}" data-tt-tip="th_tier">${tierBadgeText(displayCoach.performanceTier)}</span>
    <button type="button" class="tt-th-head-btn" data-th-play="demo" data-tt-tip="th_play_demo">🌟 示範 ▾</button>
    <button type="button" class="tt-th-head-btn is-save" id="btnThSaveDraft" data-th-save-draft="1" ${_saveBusy ? "disabled" : ""} data-tt-tip="th_save">${_saveBusy ? "⏳" : "💾 儲存"}</button>
  `;
}

function updateSceneRailInPlace() {
  const rail = _modalEl?.querySelector("#thSceneRail");
  if (!rail) return;
  const total = _draft.scenes.length;
  rail.querySelectorAll("[data-th-scene]").forEach((btn) => {
    const i = Number(btn.dataset.thScene);
    const s = _draft.scenes[i];
    if (!s) return;
    const isAct = i === _activeSceneIdx;
    const arc = getParagraphArcLabel(i, total);
    btn.classList.toggle("active", isAct);
    btn.setAttribute("aria-current", isAct ? "step" : "false");
    btn.textContent = `${i + 1}段-${arc}${tierEmoji(s.tier || 1)}${!s.usedSample && (s.tier || 1) >= 2 ? "✨" : ""}`;
  });
}

function renderCastGridHtml() {
  const curCast = getCurSceneCast();
  return getTheaterActorsByGroup(_actorGroup).map((a) => {
    const isOn = curCast.includes(a.id);
    const tipId = setDynamicRichTip(`th_act_${a.id}`, {
      icon: a.emoji || "🎭", title: a.name, badge: isOn ? "已在後台" : "可放進後台",
      sections: [
        { label: "操作方式", items: ["點擊將角色放進本段後台或移出（最多 4 位）"] },
        ...(Array.isArray(a.aliases) && a.aliases.length ? [{ label: "劇本裡也可以叫他", tone: "gold", text: a.aliases.slice(0, 4).join("、") }] : []),
      ],
    });
    return `
      <button type="button" class="tt-th-actor-btn ${isOn ? "selected" : ""}" data-th-actor="${esc(a.id)}" data-tt-tip="${esc(tipId)}" aria-pressed="${isOn ? "true" : "false"}">
        <div class="tt-th-actor-mini is-cutout">${renderActorPortraitHtml(a, { mini: true, labelled: true })}</div>
        <span>${esc(a.name)}</span>
      </button>
    `;
  }).join("");
}

function getCurSceneBg() {
  return String(curScene()?.backdropId || "");
}

function getCurSceneCast() {
  const sc = curScene();
  if (!sc) return [];
  if (!Array.isArray(sc.castIds)) sc.castIds = [];
  return sc.castIds;
}

function getCurSceneProps() {
  const sc = curScene();
  if (!sc) return [];
  if (!Array.isArray(sc.stageProps)) sc.stageProps = [];
  return sc.stageProps;
}

function syncStageBackstage() {
  if (!_stage || _activeTab !== "studio") return;
  const sc = curScene();
  if (!sc) return;
  const total = _draft.scenes.length;
  const arc = getParagraphArcLabel(_activeSceneIdx, total);
  const label = `第 ${_activeSceneIdx + 1} 段${arc ? `-${arc}` : ""} · 後台準備區`;
  const hasText = String(sc.text || "").trim().length > 0;
  const check = checkSceneBackstageConsistency(sc.text || "", {
    backdropId: getCurSceneBg(),
    castIds: getCurSceneCast(),
    stageProps: getCurSceneProps(),
    lang: _draft.lang || "zh",
  });
  _stage.setBackstage({
    active: true,
    label,
    hasText,
    backdropId: getCurSceneBg(),
    castIds: getCurSceneCast(),
    stageProps: getCurSceneProps(),
    check,
  });
}

function renderPropsGridHtml() {
  const placedIds = new Set(getCurSceneProps().map((p) => p.id));
  const list = THEATER_STAGE_PROPS.filter((p) => _propCat === "all" || p.cat === _propCat);
  return list.map((p) => {
    const isOn = placedIds.has(p.id);
    const thumb = p.svg
      ? (renderScenicPropHtml(p.svg, p.name) || `<span class="tt-th-prop-emo">${esc(p.icon)}</span>`)
      : (p.img
          ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" draggable="false" />`
          : `<span class="tt-th-prop-emo">${esc(p.icon)}</span>`);
    const tipId = setDynamicRichTip(`th_sp_${p.id}`, {
      icon: p.icon || "🎁", title: p.name, badge: p.cat === "scene" ? "舞台造景" : "道具",
      sections: [{ label: "操作方式", items: ["點擊擺上舞台（最多 8 件）", "點選舞台上道具可縮小／放大、左右翻轉、調整前後層或移除"] }],
    });
    return `
      <button type="button" class="tt-th-actor-btn ${isOn ? "selected" : ""}" data-th-sprop="${esc(p.id)}" data-tt-tip="${esc(tipId)}" aria-pressed="${isOn ? "true" : "false"}">
        <div class="tt-th-actor-mini is-cutout">${thumb}</div>
        <span>${esc(p.name)}</span>
      </button>
    `;
  }).join("");
}

function renderWardrobeGridHtml() {
  const items = getTheaterWardrobeCatalog(_wbCat, _ctx?.profile || null);
  const placedIds = new Set(getCurSceneProps().map((p) => p.id));
  if (!items.length) return `<div class="tt-th-empty" style="grid-column:1/-1;padding:12px;">衣櫥載入中…</div>`;
  return items.map((it) => {
    const pid = `wb_${it.id}`;
    const isOn = placedIds.has(pid);
    const tipId = setDynamicRichTip(`th_wb_${it.id}`, {
      icon: "👗", title: it.label, badge: it.owned ? "已擁有" : "可試戲擺設",
      sections: [{ label: "操作方式", items: ["點擊擺上舞台當裝飾配件（最多 8 件）", "點選後可調整大小、翻轉、移到角色前後！"] }],
    });
    return `
      <button type="button" class="tt-th-actor-btn ${isOn ? "selected" : ""}" data-th-wb-item="${esc(it.id)}" data-th-wb-atlas="${esc(it.atlas)}" data-th-wb-cell="${it.cell}" data-th-wb-name="${esc(it.label)}" data-tt-tip="${esc(tipId)}" aria-pressed="${isOn ? "true" : "false"}">
        <div class="tt-th-actor-mini is-cutout">${renderWardrobeCellHtml(it.atlas, it.cell, it.label)}</div>
        <span>${esc(it.label)}</span>
      </button>
    `;
  }).join("");
}

function renderRightPaneBodyHtml() {
  if (_rightTab === "bg") {
    const curBg = getCurSceneBg();
    return `
      <div class="tt-th-bg-grid">
        ${THEATER_BACKDROPS.map((b) => {
          const isOn = curBg === b.id;
          const tipId = setDynamicRichTip(`th_bg_${b.id}`, {
            icon: b.icon, title: b.name, badge: isOn ? "已放入本段後台" : "背景幕",
            sections: [{ label: "說明", text: "點擊為本段挑選背景；每段可以獨立切換不同場景！" }],
          });
          return `
          <button type="button" class="tt-th-bg-card ${isOn ? "selected" : ""}" data-th-bg="${esc(b.id)}" aria-pressed="${isOn ? "true" : "false"}" data-tt-tip="${esc(tipId)}">
            <span class="tt-th-bg-swatch" style="${b.img ? `background-image:url('${esc(b.img)}');background-size:cover;background-position:center bottom;` : `background:linear-gradient(180deg, ${b.sky[0]} 0%, ${b.sky[1]} 48%, ${b.hills[1]} 48%, ${b.hills[0]} 74%, ${b.floor} 74%);`}"></span>
            <strong>${esc(b.icon)} ${esc(b.name)}</strong>
          </button>
        `;
        }).join("")}
      </div>
    `;
  }
  if (_rightTab === "props") {
    return `
      <div class="tt-th-chip-row">
        <button type="button" class="tt-th-chip ${_propCat === "all" ? "active" : ""}" data-th-prop-cat="all">全部</button>
        <button type="button" class="tt-th-chip ${_propCat === "item" ? "active" : ""}" data-th-prop-cat="item">物品</button>
        <button type="button" class="tt-th-chip ${_propCat === "scene" ? "active" : ""}" data-th-prop-cat="scene">造景</button>
        <span class="tt-th-small-muted" style="margin-left:auto;" id="thPropCount" data-tt-tip="th_wb_hint">${getCurSceneProps().length}/8</span>
      </div>
      <div class="tt-th-cast-grid" id="thPropsGrid">${renderPropsGridHtml()}</div>
    `;
  }
  if (_rightTab === "wardrobe") {
    return `
      <div class="tt-th-chip-row">
        <button type="button" class="tt-th-chip ${_wbCat === "hat" ? "active" : ""}" data-th-wb-cat="hat">帽子</button>
        <button type="button" class="tt-th-chip ${_wbCat === "prop" ? "active" : ""}" data-th-wb-cat="prop">手持</button>
        <button type="button" class="tt-th-chip ${_wbCat === "outfit" ? "active" : ""}" data-th-wb-cat="outfit">服裝</button>
        <button type="button" class="tt-th-chip ${_wbCat === "back" ? "active" : ""}" data-th-wb-cat="back">背飾</button>
        <span class="tt-th-small-muted" style="margin-left:auto;" data-tt-tip="th_wb_hint">${getCurSceneProps().length}/8</span>
      </div>
      <div class="tt-th-cast-grid" id="thWbGrid">${renderWardrobeGridHtml()}</div>
    `;
  }
  return `
    <div class="tt-th-chip-row" id="thGroupTabs" role="group" aria-label="角色分組">
      ${THEATER_ACTOR_GROUPS.map((g) => `
        <button type="button" class="tt-th-chip ${_actorGroup === g.id ? "active" : ""}" data-th-group="${esc(g.id)}" aria-pressed="${_actorGroup === g.id ? "true" : "false"}">${esc(g.icon)} ${esc(g.label)}</button>
      `).join("")}
      <span class="tt-th-small-muted" style="margin-left:auto;" id="thCastCount">${getCurSceneCast().length}/4</span>
    </div>
    <div class="tt-th-cast-grid" id="thCastGrid">${renderCastGridHtml()}</div>
  `;
}

function renderStudioTab() {
  const scene = curScene();
  const liveParsed = parseSceneLocally(scene.text, { castIds: getCurSceneCast(), lang: _draft.lang, usedSample: scene.usedSample, grade: getEffectiveGrade() });
  const displayCoach = scene.coachResult || liveParsed;
  const muted = theaterAudio.isMuted();
  return `
    ${_draft.themeSpec?.title ? `
      <div class="tt-th-meta tt-th-theme-bar" id="thThemeTargetBar">
        <strong>📝 ${esc(_draft.themeSpec.title)}</strong>
        ${Array.isArray(_draft.themeSpec.requiredPatterns) && _draft.themeSpec.requiredPatterns.length ? `
          <span>${_draft.themeSpec.requiredPatterns.map((pid) => {
            const def = getTheaterRhetoricDef(pid);
            const hit = [...(displayCoach.detectedRhetoric || []), ...(displayCoach.detectedPatterns || [])].includes(pid);
            return `<span class="tt-th-tier-pill ${hit ? "t2" : ""}" data-th-req-pat="${esc(pid)}">${hit ? "✓ " : ""}${esc(def ? `${def.icon} ${def.name}` : pid)}</span>`;
          }).join(" ")}</span>
        ` : ""}
      </div>
    ` : ""}
    <div id="thStageHost" class="tt-th-stage-host"></div>
    <div class="tt-th-ctrl-bar">
      <button type="button" class="tt-th-cta-primary" id="btnThPreviewPlay" data-th-play="current" aria-busy="${_coachBusy ? "true" : "false"}" ${_coachBusy ? "disabled" : ""} data-tt-tip="th_play_cur" aria-label="預演本段">${_coachBusy ? "⏳ 排戲中…" : "▶ 預演"}</button>
      <div class="tt-th-ctrl-sub">
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="all" data-tt-tip="th_play_all" aria-label="連播全文">🎬 全文</button>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="backstage" aria-label="回後台修改">↺ 後台</button>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-play="stop" data-tt-tip="th_stop" aria-label="停止演出">⏹</button>
      </div>
      <span class="tt-th-ctrl-sep" aria-hidden="true"></span>
      ${renderSceneRailHtml()}
      <button type="button" class="tt-pill tt-btn tt-btn-sm tt-th-mute-btn" id="btnThMute" data-th-mute="1" aria-pressed="${muted ? "true" : "false"}" aria-label="音效" data-tt-tip="th_mute">${muted ? "🔇" : "🔊"}</button>
    </div>
    <div class="tt-th-studio-grid">
      <section class="tt-th-card tt-th-dock-card">
        <div class="tt-th-dock-tabs" role="tablist" aria-label="寫作工具">
          <button type="button" role="tab" aria-selected="${_leftTab === "script" ? "true" : "false"}" class="tt-th-dock-tab ${_leftTab === "script" ? "active" : ""}" data-th-left-tab="script">✍️ 劇本</button>
          <button type="button" role="tab" aria-selected="${_leftTab === "coach" ? "true" : "false"}" class="tt-th-dock-tab ${_leftTab === "coach" ? "active" : ""}" data-th-left-tab="coach">🤖 指導${scene.coachDirty ? `<i class="tt-th-dot"></i>` : ""}</button>
          <button type="button" role="tab" aria-selected="${_leftTab === "cues" ? "true" : "false"}" class="tt-th-dock-tab ${_leftTab === "cues" ? "active" : ""}" data-th-left-tab="cues">✨ 技巧(中)</button>
          <button type="button" role="tab" aria-selected="${_leftTab === "cues_en" ? "true" : "false"}" class="tt-th-dock-tab ${_leftTab === "cues_en" ? "active" : ""}" data-th-left-tab="cues_en">🔤 技巧(英)</button>
          <div class="tt-th-meta-inline" id="thLiveMeta" data-tt-tip="th_live_meta">
            <span>🎬${displayCoach.actions.length}</span>
            <span>✨${displayCoach.detectedRhetoric.length}</span>
            <span>🧩${displayCoach.detectedPatterns.length}</span>
          </div>
        </div>
        <div class="tt-th-dock-pane ${_leftTab === "script" ? "" : "hidden"}" data-th-left-pane="script">
          <textarea id="thSceneInput" class="tt-th-textarea" aria-label="第 ${_activeSceneIdx + 1} 段故事" placeholder="${_draft.lang === "en"
            ? "Dr. Bear waves happily, \"Hello!\""
            : "例：吉古拉蹦跳進場，笑著說：「早安！」"}">${esc(scene.text)}</textarea>
        </div>
        <div class="tt-th-dock-pane ${_leftTab === "coach" ? "" : "hidden"}" data-th-left-pane="coach">
          ${renderCoachPanelHtml(displayCoach, scene)}
        </div>
        <div class="tt-th-dock-pane ${_leftTab === "cues" ? "" : "hidden"}" data-th-left-pane="cues">
          <div class="tt-th-chip-row" id="thCueTabs" role="group" aria-label="中文技巧分類">
            <button type="button" class="tt-th-chip ${_cueTab === "actions" ? "active" : ""}" data-th-cue="actions">動作</button>
            <button type="button" class="tt-th-chip ${_cueTab === "rhetoric" || _cueTab === "en" ? "active" : ""}" data-th-cue="rhetoric">修辭</button>
            <button type="button" class="tt-th-chip ${_cueTab === "pattern" ? "active" : ""}" data-th-cue="pattern">句型</button>
          </div>
          <div class="tt-th-cue-list" id="thCueList">${renderCueCardsHtml(displayCoach)}</div>
        </div>
        <div class="tt-th-dock-pane ${_leftTab === "cues_en" ? "" : "hidden"}" data-th-left-pane="cues_en">
          <div class="tt-th-chip-row" id="thCueEnTabs" role="group" aria-label="英文技巧分類">
            <button type="button" class="tt-th-chip ${_cueEnTab === "pattern" ? "active" : ""}" data-th-cue-en="pattern">句型</button>
            <button type="button" class="tt-th-chip ${_cueEnTab === "en_actions" ? "active" : ""}" data-th-cue-en="en_actions">動作</button>
            <button type="button" class="tt-th-chip ${_cueEnTab === "en_vocab" ? "active" : ""}" data-th-cue-en="en_vocab">單字</button>
          </div>
          <div class="tt-th-cue-list" id="thCueListEn">${renderCueCardsHtml(displayCoach, _cueEnTab === "pattern" ? "en" : _cueEnTab)}</div>
        </div>
      </section>

      <section class="tt-th-card tt-th-dock-card">
        <div class="tt-th-dock-tabs" role="tablist" aria-label="舞台素材">
          <button type="button" role="tab" aria-selected="${_rightTab === "cast" ? "true" : "false"}" class="tt-th-dock-tab ${_rightTab === "cast" ? "active" : ""}" data-th-right-tab="cast">🎭 角色</button>
          <button type="button" role="tab" aria-selected="${_rightTab === "bg" ? "true" : "false"}" class="tt-th-dock-tab ${_rightTab === "bg" ? "active" : ""}" data-th-right-tab="bg">🖼️ 背景</button>
          <button type="button" role="tab" aria-selected="${_rightTab === "props" ? "true" : "false"}" class="tt-th-dock-tab ${_rightTab === "props" ? "active" : ""}" data-th-right-tab="props">🎁 道具</button>
          <button type="button" role="tab" aria-selected="${_rightTab === "wardrobe" ? "true" : "false"}" class="tt-th-dock-tab ${_rightTab === "wardrobe" ? "active" : ""}" data-th-right-tab="wardrobe">👗 衣櫥</button>
        </div>
        <div class="tt-th-dock-pane" id="thRightPane">${renderRightPaneBodyHtml()}</div>
      </section>
    </div>
  `;
}

function syncDraftOriginalCount() {
  syncDraftSummary();
  return _draft.originalStars;
}

function renderScreeningView() {
  const s = _screening;
  if (!s?.script) return "";
  const sc = s.script;
  const stats = sc.stats || {};
  const canReview = !sc.isAuthor && !sc.isDemo;
  const unlocked = Boolean(s.unlockedReview);
  const revList = Array.isArray(s.reviews) ? s.reviews : [];
  const muted = theaterAudio.isMuted();
  return `
    <div class="tt-th-screen-head">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-exit-screen="1">← 返回海報牆</button>
        <strong style="color:#5a2220;font-size:1rem;">🎬 ${esc(sc.title)}</strong>
        ${sc.featured ? `<span class="tt-th-tier-pill is-feat">🌟 老師精選</span>` : ""}
        <span class="${tierBadgeCls(Math.floor(sc.avgTier || 1))}">${tierBadgeText(Math.floor(sc.avgTier || 1))}</span>
        <span class="tt-th-small-muted">編劇：${esc(sc.authorName || "匿名")} · 共 ${(sc.scenes || []).length} 段</span>
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-replay-screen="1">↻ 重播全劇</button>
        <button type="button" class="tt-pill tt-btn tt-btn-sm tt-th-mute-btn" id="btnThMute" data-th-mute="1" aria-pressed="${muted ? "true" : "false"}" aria-label="切換劇場音效">${muted ? "🔇" : "🔊"}</button>
      </div>
    </div>
    <div id="thScreeningStage" class="tt-th-stage-host"></div>
    <div class="tt-th-meta" style="padding:2px 4px;">
      <span>👀 播放 ${Number(stats.plays || 0)}</span>
      <span>👍 好評 ${Number(stats.likes || 0)}</span>
      <span>💬 短評 ${Number(stats.reviews || 0)}</span>
      <span>✨ 原創星 ×${Number(sc.originalStars || 0)}</span>
      ${sc.isDemo ? `<button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-load-demo="${esc(sc.id)}">👀 載入編劇室學習</button>` : ""}
    </div>
    ${canReview ? `
      <section class="tt-th-review-box ${unlocked ? "" : "is-locked"}" id="thReviewBox">
        <div class="tt-th-coach-head">
          <span>${unlocked ? "👏 謝幕啦！寫句友善短評鼓勵作者吧" : "🔒 看完謝幕，就能拍手送出短評囉！"}</span>
          <span class="tt-th-small-muted">至少 ${THEATER_ECONOMY.minReviewChars} 字＋1 個亮點標籤（每日最多 ${THEATER_ECONOMY.viewerDailyRewardedPlays} 場獎勵 +${THEATER_ECONOMY.viewerRewardXp} 經驗值(XP)＋學科原料 ×${THEATER_ECONOMY.viewerRewardMat}）</span>
        </div>
        <div class="tt-th-chip-row" role="group" aria-label="好評標籤">
          ${THEATER_REVIEW_TAGS.map((t) => `
            <button type="button" class="tt-th-chip ${s.selectedTag === t.id ? "active" : ""}" data-th-rev-tag="${esc(t.id)}" aria-pressed="${s.selectedTag === t.id ? "true" : "false"}" ${!unlocked ? "disabled" : ""}>${esc(t.emoji)} ${esc(t.label)}</button>
          `).join("")}
        </div>
        <div class="tt-th-chip-row" role="group" aria-label="兩顆星一個願望句型提示">
          <button type="button" class="tt-th-chip" data-th-rev-starter="我最喜歡" ${!unlocked ? "disabled" : ""}>＋ 我最喜歡…</button>
          <button type="button" class="tt-th-chip" data-th-rev-starter="我覺得寫得最棒的地方是" ${!unlocked ? "disabled" : ""}>＋ 最棒的地方是…</button>
          <button type="button" class="tt-th-chip" data-th-rev-starter="如果加上…會更精彩！" ${!unlocked ? "disabled" : ""}>＋ 如果加上…會更棒！</button>
        </div>
        <textarea id="thReviewInput" class="tt-th-review-input" maxlength="120" placeholder="寫下你最喜歡的動作、台詞，或一個友善的小點子吧！（例：我最喜歡吉古拉跳起來，如果多加一點聲音描寫會更精彩！）" ${!unlocked ? "disabled" : ""}>${esc(s.reviewText || "")}</textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="tt-th-small-muted" id="thReviewCharCount">目前 ${(s.reviewText || "").trim().length} 字（至少 ${THEATER_ECONOMY.minReviewChars} 字）${(s.reviewText || "").trim().length >= THEATER_ECONOMY.minReviewChars ? " ✓" : ""}</span>
          <button type="button" class="tt-btn-primary tt-btn-sm" id="btnThSubmitReview" data-th-submit-review="1" ${(!unlocked || s.submittingReview) ? "disabled" : ""}>${s.submittingReview ? "⏳ 送出中…" : "💌 送出短評＆拍手"}</button>
        </div>
      </section>
    ` : ""}
    <section class="tt-th-card">
      <h3><span>💬 觀眾謝幕短評（${revList.length}）</span></h3>
      <div class="tt-th-review-list" id="thReviewList">
        ${revList.length ? revList.map((r) => {
          const tg = getReviewTagDef(r.tag);
          return `
            <div class="tt-th-review-item">
              <div class="tt-th-review-item-head">
                <span>${esc(tg.emoji)} ${esc(tg.label)}</span>
                <strong>${esc(r.viewerName || "小鎮觀眾")}</strong>
                ${r.countedForRank === false ? `<span class="tt-th-tier-pill">💌 暖心鼓勵</span>` : `<span class="tt-th-tier-pill t2">✨ 人氣加一</span>`}
                ${r.isMine ? `<span class="tt-th-small-muted">（我）</span>` : ""}
              </div>
              <p>${esc(r.comment)}</p>
            </div>
          `;
        }).join("") : `<div class="tt-th-empty">還沒有人留言喔，看完來當第一位暖心影評家吧！</div>`}
      </div>
    </section>
  `;
}

function renderShowingTab() {
  if (_screening) return renderScreeningView();
  const f = _showingFilter;
  const items = _showingItems;
  const coinsNow = _mineCoins ?? Math.max(0, Number(_ctx?.profile?.coins || 0));
  return `
    <div class="tt-th-filter-bar">
      <input id="thShowSearch" type="search" class="tt-th-search-input" value="${esc(f.q)}" placeholder="搜尋劇名或編劇姓名…" aria-label="搜尋劇本" />
      <button type="button" class="tt-th-chip ${f.lang === "all" ? "active" : ""}" data-th-sh-lang="all" aria-pressed="${f.lang === "all" ? "true" : "false"}">全部</button>
      <button type="button" class="tt-th-chip ${f.lang === "zh" ? "active" : ""}" data-th-sh-lang="zh" aria-pressed="${f.lang === "zh" ? "true" : "false"}">中文</button>
      <button type="button" class="tt-th-chip ${f.lang === "en" ? "active" : ""}" data-th-sh-lang="en" aria-pressed="${f.lang === "en" ? "true" : "false"}">英文</button>
      <button type="button" class="tt-th-chip ${f.featuredOnly ? "active" : ""}" data-th-sh-feat="1" aria-pressed="${f.featuredOnly ? "true" : "false"}">🌟 精選</button>
      <select id="thShowSort" class="tt-th-price-sel" aria-label="排序方式">
        <option value="score" ${f.sort === "score" ? "selected" : ""}>口碑排行</option>
        <option value="newest" ${f.sort === "newest" ? "selected" : ""}>最新上映</option>
        <option value="popular" ${f.sort === "popular" ? "selected" : ""}>最熱門</option>
      </select>
      <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-sh-refresh="1">↻ 重整</button>
      <span class="tt-th-small-muted">🪙 ${coinsNow}</span>
    </div>
    <div class="tt-th-meta" style="padding:0 4px;">
      <span>🎟️ 購票 70% 支持小編劇，30% 存入戲院維護基金</span>
      <span>🤝 同位作者每週最多幫他集氣 ${THEATER_ECONOMY.friendWeeklyLimit} 次（每週一重置）</span>
      <span>🌟 老師精選全校免費欣賞</span>
    </div>
    ${_showingLoading ? `<div class="tt-th-empty">🎬 正在張貼本週熱映海報…</div>` : (items.length ? `
      <div class="tt-th-poster-grid">
        ${items.map((sc) => {
          const bg = getTheaterBackdropById(sc.backdropId);
          const stats = sc.stats || {};
          const price = Number(sc.ticketPrice || 0);
          const isFree = Boolean(sc.featured || price <= 0 || sc.isDemo);
          const isStarter = sc.scriptKind === "starter";
          const ctaText = sc.isDemo
            ? (isStarter ? "▶ 預演開頭" : "🎬 播放搞笑範例")
            : (sc.isAuthor ? "▶ 觀看我的演出" : (sc.owned ? "▶ 再次觀賞" : (isFree ? "🎬 免費入場" : `🎟️ 購票 ${price} 🪙`)));
          return `
            <article class="tt-th-poster">
              <div class="tt-th-poster-banner" style="background:linear-gradient(180deg, ${esc(bg.sky[0])}, ${esc(bg.hills[0])});">
                <span class="tt-th-poster-cast">${(sc.castIds || []).slice(0, 4).map((id) => esc(getTheaterActorById(id).emoji)).join(" ")}</span>
                ${isStarter ? `<span class="tt-th-tier-pill is-feat">✍️ 接寫挑戰</span>` : (sc.isDemo ? `<span class="tt-th-tier-pill is-feat">🤣 搞笑範例</span>` : (sc.featured ? `<span class="tt-th-tier-pill is-feat">🌟 老師精選</span>` : (isFree ? `<span class="tt-th-tier-pill t2">免費</span>` : `<span class="tt-th-tier-pill is-price">🪙 ${price}</span>`)))}
              </div>
              <div class="tt-th-poster-top">
                <span class="${tierBadgeCls(Math.floor(sc.avgTier || 1))}">${tierBadgeText(Math.floor(sc.avgTier || 1))}</span>
                <span class="tt-th-small-muted">${sc.lang === "en" ? "🇬🇧 EN" : "🇹🇼 中"} · ${Number(sc.sceneCount || sc.scenes?.length || 1)} 段</span>
              </div>
              <h3>${esc(sc.title)}</h3>
              <div class="tt-th-meta">
                <span>編劇：${esc(sc.authorName || "匿名")}</span>
                <span>✨ 原創星 ×${Number(sc.originalStars || 0)}</span>
              </div>
              <div class="tt-th-meta">
                <span>👀 ${Number(stats.plays || 0)}</span>
                <span>👍 ${Number(stats.likes || 0)}</span>
                <span>💬 ${Number(stats.reviews || 0)}</span>
                ${sc.reviewed ? `<span style="color:#1d6146;">✓ 已評</span>` : ""}
              </div>
              <div class="tt-th-poster-btns">
                <button type="button" class="tt-btn-primary tt-btn-sm" data-th-enter-script="${esc(sc.id)}">${ctaText}</button>
                ${sc.isDemo ? `<button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-load-demo="${esc(sc.id)}">${isStarter ? "✍️ 來接寫結局" : "👀 載入編輯"}</button>` : ""}
              </div>
            </article>
          `;
        }).join("")}
      </div>
    ` : `<div class="tt-th-empty">找不到符合條件的劇本喔，換個關鍵字試試看，或搶先登上第一張海報吧！</div>`)}
  `;
}

function renderMineTab() {
  syncDraftSummary();
  const coinsNow = _mineCoins ?? Math.max(0, Number(_ctx?.profile?.coins || 0));
  const earned = Number(_mineLedger?.creatorEarnedCoins || 0);
  const vPlays = Number(_mineLedger?.viewerRewardedPlays || 0);
  return `
    <div class="tt-th-ledger-bar">
      <span>💰 金幣：${coinsNow} 🪙</span>
      <span>🎟️ 今日票房收入：${earned} / ${THEATER_ECONOMY.creatorDailyCapCoins} 🪙（每天 00:00 重置）</span>
      <span>👏 今日觀戲獎勵：${vPlays} / ${THEATER_ECONOMY.viewerDailyRewardedPlays} 場</span>
      <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-new-script="1" style="margin-left:auto;">＋ 開新劇本</button>
      <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-mine-refresh="1">↻ 重整</button>
    </div>
    ${_mineAssignments.length ? `
      <section class="tt-th-card">
        <h3><span>📝 教師指派主題任務（${_mineAssignments.length}）</span></h3>
        ${_mineAssignments.map((a) => `
          <div class="tt-th-assign-card">
            <div>
              <strong>${esc(a.title || "主題劇本任務")}</strong>
              <div class="tt-th-small-muted">${esc(a.promptDesc || "")} · ${a.lang === "en" ? "英文" : "中文"}${Number(a.minScenes) > 0 ? ` · 至少 ${Number(a.minScenes)} 段` : ""}${a.dueDate ? ` · 截止 ${esc(a.dueDate)}` : ""}</div>
              ${Array.isArray(a.requiredPatterns) && a.requiredPatterns.length ? `
                <div class="tt-th-vocab-row" style="margin-top:4px;">
                  <span class="tt-th-small-muted">挑戰技巧：</span>
                  ${a.requiredPatterns.map((pid) => {
                    const def = getTheaterRhetoricDef(pid);
                    return `<span class="tt-th-vocab-chip">${esc(def ? `${def.icon} ${def.name}` : pid)}</span>`;
                  }).join("")}
                </div>
              ` : ""}
            </div>
            <button type="button" class="tt-btn-primary tt-btn-sm" data-th-start-assign="${esc(a.id)}">✍️ 開始創作</button>
          </div>
        `).join("")}
      </section>
    ` : ""}
    <section class="tt-th-card">
      <h3><span>🎭 目前編輯中草稿（尚未存到雲端）</span><button type="button" class="tt-th-save-btn" data-th-save-draft="1" ${_saveBusy ? "disabled" : ""}>${_saveBusy ? "⏳ 儲存中…" : "💾 存到雲端"}</button></h3>
      <div class="tt-th-poster">
        <h3>${esc(_draft.title)}</h3>
        <div class="tt-th-meta">
          <span>共 ${_draft.scenes.length} 段</span>
          <span>平均 ${tierBadgeText(Math.floor(_draft.avgTier || 1))}</span>
          <span>✨ 原創星 ×${_draft.originalStars}</span>
          <span>背景：${esc(getTheaterBackdropById(_draft.backdropId).name)}</span>
        </div>
        <div class="tt-th-poster-btns">
          <button type="button" class="tt-btn-primary tt-btn-sm" data-th-tab="studio">繼續編輯</button>
        </div>
      </div>
    </section>
    <section class="tt-th-card">
      <h3><span>📚 我的雲端劇本（${_mineItems.length}）</span><span class="tt-th-small-muted">寫滿 ${THEATER_ECONOMY.minScenesToPublish} 段、平均達 🥈 生動演出就能開門售票喔！（初稿也能隨時預演）</span></h3>
      ${_mineLoading ? `<div class="tt-th-empty">讀取雲端劇本中…</div>` : (_mineItems.length ? `
        <div class="tt-th-poster-grid">
          ${_mineItems.map((sc) => {
            const avg = Number(sc.avgTier || 1);
            const scenesCnt = Number(sc.sceneCount || sc.scenes?.length || 0);
            const origStars = Number(sc.originalStars || 0);
            const canPub = sc.status !== "hidden" && scenesCnt >= THEATER_ECONOMY.minScenesToPublish && avg >= THEATER_ECONOMY.minPublishAvgTier;
            const maxPrice = THEATER_ECONOMY.maxPriceByTier[Math.max(1, Math.min(3, Math.floor(avg)))] ?? 0;
            const curPrice = origStars < 1 ? 0 : Math.min(maxPrice, Number(sc.ticketPrice || 0));
            const stats = sc.stats || {};
            const priceOptions = origStars < 1
              ? [0]
              : [0, ...Array.from({ length: Math.max(0, maxPrice - 1) }, (_, i) => i + 2)];
            const lockHint = sc.status === "hidden"
              ? (sc.modNote ? `老師留言：${sc.modNote}` : "老師先幫你暫存起來囉，可以找老師聊聊！")
              : (scenesCnt < THEATER_ECONOMY.minScenesToPublish
                  ? `🌱 再寫 ${THEATER_ECONOMY.minScenesToPublish - scenesCnt} 段就能開演！`
                  : (avg < THEATER_ECONOMY.minPublishAvgTier ? "✨ 請 AI 導演幫忙加動作升上 🥈！" : ""));
            return `
              <article class="tt-th-poster">
                <div class="tt-th-poster-top">
                  ${sc.featured ? `<span class="tt-th-tier-pill is-feat">🌟 老師精選</span>` : (sc.status === "published" ? `<span class="tt-th-tier-pill t2">🎬 公演中</span>` : (sc.status === "hidden" ? `<span class="tt-th-tier-pill is-hidden">📌 老師暫存</span>` : `<span class="tt-th-tier-pill">草稿</span>`))}
                  <span class="${tierBadgeCls(Math.floor(avg))}">${tierEmoji(Math.floor(avg))} 均 ${avg.toFixed(1)}</span>
                </div>
                <h3>${esc(sc.title)}</h3>
                <div class="tt-th-meta">
                  <span>共 ${scenesCnt} 段</span>
                  <span>✨ 原創星 ×${origStars}</span>
                  ${sc.status === "published" ? `<span>票價 ${curPrice > 0 ? `${curPrice} 🪙` : "免費"}</span>` : ""}
                </div>
                <div class="tt-th-meta">
                  <span>👀 ${Number(stats.plays || 0)}</span>
                  <span>👍 ${Number(stats.likes || 0)}</span>
                  <span>💬 ${Number(stats.reviews || 0)}</span>
                  <span>💰 收入 ${Number(stats.revenueCoins || 0)}</span>
                </div>
                <div class="tt-th-poster-btns" style="align-items:center;">
                  <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-edit-mine="${esc(sc.id)}" ${sc.status === "hidden" ? "disabled" : ""}>✏️ 編輯</button>
                  ${sc.status !== "hidden" ? (sc.status === "published" ? `
                    <button type="button" class="tt-pill tt-btn tt-btn-sm" data-th-unpub="${esc(sc.id)}">📥 收進草稿</button>
                  ` : (canPub ? `
                    <select class="tt-th-price-sel" data-th-price-for="${esc(sc.id)}" aria-label="設定票價">
                      ${priceOptions.map((p) => {
                        const earn = Math.floor((p * 7) / 10);
                        return `<option value="${p}" ${p === (priceOptions.includes(curPrice) ? curPrice : 0) ? "selected" : ""}>${p === 0 ? "免費" : `${p} 🪙（可得 ${earn}）`}</option>`;
                      }).join("")}
                    </select>
                    <button type="button" class="tt-btn-primary tt-btn-sm" data-th-pub="${esc(sc.id)}">🎟️ 掛牌公演</button>
                  ` : `<span class="tt-th-small-muted">${esc(lockHint)}</span>`)) : ""}
                  ${sc.status === "draft" && Number(stats.plays || 0) === 0 ? `<button type="button" class="tt-th-btn-danger" data-th-del-mine="${esc(sc.id)}">🗑</button>` : ""}
                </div>
              </article>
            `;
          }).join("")}
        </div>
      ` : `<div class="tt-th-empty">還沒有雲端劇本喔！在編劇創作室寫好後按「💾 儲存草稿」，就能保存與掛牌公演啦！</div>`)}
    </section>
  `;
}

function syncFoot() {
  const foot = _modalEl?.querySelector("#theaterFoot");
  if (foot) foot.textContent = _statusText;
}

async function fetchShowingList() {
  const seq = ++_showingReqSeq;
  _showingLoading = true;
  if (_activeTab === "showing" && !_screening) {
    const body = _modalEl?.querySelector("#theaterBody");
    if (body) body.innerHTML = renderShowingTab();
  }
  try {
    const { ok, json } = await apiTheaterGet({
      action: "list",
      lang: _showingFilter.lang,
      sort: _showingFilter.sort,
      featuredOnly: _showingFilter.featuredOnly ? "1" : "0",
      q: _showingFilter.q,
    });
    if (seq !== _showingReqSeq) return;
    _showingLoading = false;
    _showingLoaded = true;
    const demoRows = THEATER_DEMO_SCRIPTS
      .filter((d) => _showingFilter.lang === "all" || (d.lang || "zh") === _showingFilter.lang)
      .filter((d) => {
        const q = _showingFilter.q.trim().toLowerCase();
        if (!q) return true;
        return d.title.toLowerCase().includes(q) || String(d.authorName || "").toLowerCase().includes(q);
      })
      .map((d) => ({ ...d, isDemo: true, owned: true, sceneCount: d.scenes.length, stats: { plays: 18, likes: 12, reviews: 3 } }));
    const cloudItems = ok && Array.isArray(json.items) ? json.items : [];
    const seenIds = new Set(cloudItems.map((it) => it.id));
    _showingItems = [...cloudItems, ...demoRows.filter((d) => !seenIds.has(d.id))];
    if (json?.offline) _statusText = "💡 目前為離線預覽模式，顯示官方搞笑範例與接寫挑戰。";
  } catch {
    if (seq !== _showingReqSeq) return;
    _showingLoading = false;
    _showingItems = THEATER_DEMO_SCRIPTS.map((d) => ({ ...d, isDemo: true, owned: true, sceneCount: d.scenes.length, stats: { plays: 18, likes: 12, reviews: 3 } }));
    _statusText = "🌧 讀取售票廳失敗，先顯示官方範例與接寫挑戰。";
  }
  if (_activeTab === "showing" && !_screening && isTheaterModalOpen()) {
    const body = _modalEl?.querySelector("#theaterBody");
    if (body) body.innerHTML = renderShowingTab();
    syncFoot();
  }
}

async function fetchMineList() {
  const seq = ++_mineReqSeq;
  _mineLoading = true;
  if (_activeTab === "mine") {
    const body = _modalEl?.querySelector("#theaterBody");
    if (body) body.innerHTML = renderMineTab();
  }
  try {
    const { status, ok, json } = await apiTheaterGet({ action: "mine" });
    if (seq !== _mineReqSeq) return;
    _mineLoading = false;
    _mineLoaded = true;
    if (status === 401) {
      _mineItems = [];
      _statusText = "🔐 登入學生帳號即可同步雲端劇本與掛牌售票喔！";
    } else if (ok) {
      _mineItems = Array.isArray(json.items) ? json.items : [];
      _mineLedger = json.ledger || { creatorEarnedCoins: 0, viewerRewardedPlays: 0 };
      _mineAssignments = Array.isArray(json.assignments) ? json.assignments : [];
      if (Number.isFinite(Number(json.coins))) syncProfileCoins(json.coins);
    }
  } catch {
    if (seq !== _mineReqSeq) return;
    _mineLoading = false;
    _statusText = "🌧 讀取我的劇本失敗，請稍後再試。";
  }
  if (_activeTab === "mine" && isTheaterModalOpen()) {
    const body = _modalEl?.querySelector("#theaterBody");
    if (body) body.innerHTML = renderMineTab();
    syncFoot();
  }
}

async function saveDraftToCloud() {
  if (_saveBusy) return;
  const title = String(_draft.title || "").trim();
  if (!title) { _statusText = "請先幫劇本取個標題再儲存喔！"; syncFoot(); return; }
  _saveBusy = true;
  const btns = [...(_modalEl?.querySelectorAll("[data-th-save-draft]") || [])];
  const origLabels = btns.map((b) => b.textContent);
  btns.forEach((b) => { b.disabled = true; b.textContent = "⏳ 儲存中…"; });
  try {
    const firstSceneBg = _draft.scenes.map((s) => s?.backdropId).find(Boolean) || _draft.backdropId || "plaza";
    const unionCast = [...new Set(_draft.scenes.flatMap((s) => (Array.isArray(s?.castIds) ? s.castIds : [])))].slice(0, 4);
    const { status, ok, json } = await apiTheaterPost({
      action: "save_draft",
      id: _draft.id?.startsWith("demo_") ? "" : _draft.id,
      title,
      lang: detectTheaterLang(_draft.scenes.map((s) => s?.text || "").join(" "), _draft.themeSpec?.lang || _draft.lang || "zh"),
      backdropId: firstSceneBg,
      castIds: unionCast.length ? unionCast : _draft.castIds,
      castFlips: (_draft.castFlips && typeof _draft.castFlips === "object") ? _draft.castFlips : {},
      stageProps: getCurSceneProps().slice(0, 8),
      assignmentId: _draft.assignmentId || null,
      scenes: _draft.scenes.map((s) => ({
        id: s.id,
        text: s.text,
        usedSample: Boolean(s.usedSample),
        backdropId: String(s.backdropId || ""),
        castIds: Array.isArray(s.castIds) ? s.castIds.slice(0, 4) : [],
        stageProps: Array.isArray(s.stageProps) ? s.stageProps.slice(0, 8) : [],
        actions: Array.isArray(s.actions) ? s.actions : [],
      })),
    });
    if (status === 401) {
      _statusText = "🔐 請先登入學生帳號才能將劇本存到雲端喔！";
    } else if (!ok) {
      _statusText = json?.message || "⚠️ 儲存失敗，請檢查內容後重試。";
    } else if (json?.script) {
      _draft.id = json.script.id;
      _draft.avgTier = json.script.avgTier;
      _draft.originalStars = json.script.originalStars;
      _draft.status = json.script.status;
      _mineLoaded = false;
      _showingLoaded = false;
      _statusText = json.downgraded
        ? "💾 已存回草稿區！等你補滿 3 段並讓平均達 🥈 生動演出，就能再拉開紅幕公演囉！"
        : `💾 已儲存「${json.script.title}」至雲端（平均 ${Number(json.script.avgTier).toFixed(1)} · ✨ 原創星 ×${json.script.originalStars}）！`;
    }
  } catch {
    _statusText = "🌧 連線不穩，草稿暫留本機，請稍後再存！";
  }
  _saveBusy = false;
  btns.forEach((b, i) => { b.disabled = false; b.textContent = origLabels[i] || "💾 儲存"; });
  if (_activeTab === "mine") fetchMineList();
  syncFoot();
}

async function enterScreeningRoom(scriptId) {
  const poster = _showingItems.find((x) => x.id === scriptId);
  const expPrice = poster ? (poster.featured || poster.isDemo || poster.owned ? 0 : Number(poster.ticketPrice || 0)) : undefined;
  if (poster && !poster.isDemo && !poster.owned && !poster.featured && Number(poster.ticketPrice || 0) > 0) {
    const p = Number(poster.ticketPrice || 0);
    const earn = Math.floor((p * 7) / 10);
    if (!window.confirm(`確定花費 ${p} 🪙 購票觀賞「${poster.title}」嗎？\n（${earn} 🪙 支持小編劇、${p - earn} 🪙 存入戲院維護基金；購買後可無限重看！）`)) return;
  }
  const reqSeq = ++_screenReqSeq;
  _statusText = "🎟️ 正在檢票入場…";
  syncFoot();
  try {
    const { status, ok, json } = await apiTheaterPost({
      action: "buy_ticket",
      id: scriptId,
      ...(expPrice !== undefined && !poster?.isAuthor ? { expectedPrice: expPrice } : {}),
    });
    if (reqSeq !== _screenReqSeq || !isTheaterModalOpen() || _activeTab !== "showing") return;
    if (status === 401) {
      _statusText = "🔐 請先登入學生帳號再購票入場喔！";
      syncFoot();
      return;
    }
    if (status === 409 && json?.error === "PRICE_CHANGED") {
      _statusText = json.message || "票價剛剛更新囉，正在幫你重新整理海報牆！";
      fetchShowingList();
      syncFoot();
      return;
    }
    if (!ok || !json?.script) {
      _statusText = json?.message || "⚠️ 入場失敗，請稍候再試。";
      syncFoot();
      return;
    }
    if (Number.isFinite(Number(json.coins))) syncProfileCoins(json.coins);
    const det = await apiTheaterGet({ action: "detail", id: scriptId }).catch(() => null);
    if (reqSeq !== _screenReqSeq || !isTheaterModalOpen() || _activeTab !== "showing") return;
    const reviews = det?.ok && Array.isArray(det.json?.reviews) ? det.json.reviews : [];
    const myRev = reviews.find((r) => r.isMine);
    _screening = {
      script: json.script,
      ticketToken: json.ticketToken || "",
      reviews,
      unlockedReview: Boolean(myRev),
      selectedTag: myRev?.tag || "",
      reviewText: myRev?.comment || "",
      submittingReview: false,
    };
    if (json.pricePaid > 0) {
      _statusText = json.creatorCapHit
        ? `🎟️ 購票成功（-${json.pricePaid} 🪙）！今天作者的票房小獎勵已集滿，這張票錢存入劇場基金，明天 00:00 重置！`
        : `🎟️ 購票成功（-${json.pricePaid} 🪙），其中 ${json.creatorEarned} 🪙 支持小編劇！紅幕拉開囉！`;
    } else {
      _statusText = myRev ? "🎬 歡迎重溫好戲！你也可以隨時修改自己的短評喔！" : "🎬 歡迎入場！看完謝幕就能拍手寫下暖心短評！";
    }
    _showingLoaded = false;
    render();
  } catch {
    if (reqSeq !== _screenReqSeq) return;
    _statusText = "🌧 檢票連線不穩，請稍後再試。";
    syncFoot();
  }
}

async function submitScreeningReview() {
  if (!_screening || _screening.submittingReview) return;
  if (!_screening.selectedTag) {
    _statusText = "請先點一個你最喜歡的亮點標籤喔！（例如：超好笑／描寫很美／動作超搭／結局驚喜）";
    syncFoot();
    return;
  }
  const comment = String(_screening.reviewText || "").trim();
  if (comment.length < THEATER_ECONOMY.minReviewChars) {
    _statusText = `短評至少需要 ${THEATER_ECONOMY.minReviewChars} 個字，多給作者一點具體鼓勵吧！`;
    syncFoot();
    return;
  }
  _screening.submittingReview = true;
  const btn = _modalEl?.querySelector("#btnThSubmitReview");
  if (btn) { btn.disabled = true; btn.textContent = "⏳ 送出中…"; }
  try {
    const { ok, json } = await apiTheaterPost({
      action: "submit_review",
      id: _screening.script.id,
      ticketToken: _screening.ticketToken,
      tag: _screening.selectedTag,
      comment,
    });
    if (!ok) {
      _statusText = json?.message || "⚠️ 送出失敗，請再檢查短評內容。";
    } else {
      if (json.viewerReward && _ctx?.profile) {
        _ctx.profile.xp = Math.max(0, Number(_ctx.profile.xp || 0)) + Number(json.viewerReward.xp || 0);
        const te = (_ctx.profile.townEconomy && typeof _ctx.profile.townEconomy === "object") ? _ctx.profile.townEconomy : (_ctx.profile.townEconomy = {});
        const mats = (te.materials && typeof te.materials === "object") ? te.materials : (te.materials = {});
        mats[json.viewerReward.matKey] = Math.max(0, Number(mats[json.viewerReward.matKey] || 0)) + Number(json.viewerReward.matQty || 1);
        try { _ctx?.onHudSync?.(); } catch {}
      }
      if (json.review) {
        _screening.reviews = [json.review, ..._screening.reviews.filter((r) => !r.isMine)];
        _showingLoaded = false;
      }
      _statusText = json.message || "💌 短評已送出！";
    }
  } catch {
    _statusText = "🌧 連線不穩，短評尚未送出，請再按一次！";
  }
  if (_screening) _screening.submittingReview = false;
  if (_activeTab === "showing" && _screening) {
    const body = _modalEl?.querySelector("#theaterBody");
    if (body) body.innerHTML = renderScreeningView();
  }
  syncFoot();
}

function restoreDraftToStage() {
  if (!_stage) return;
  const sc = curScene();
  const coach = getActiveCoachOrLocal(sc);
  _stage.setBackdrop(getCurSceneBg() || "plaza");
  _stage.setCastFlips(_draft.castFlips || {});
  _stage.setCast(getCurSceneCast());
  _stage.setStageProps(getCurSceneProps());
  _stage.setTierPreview(sc.tier || 1, formatFloorCaption(coach));
  syncStageBackstage();
}

// 局部更新即時指標：保留 AI 教練卡片不中斷閱讀，且不重置 #thCueList 捲軸！
function syncLiveStudioMetrics(val, { castOnly = false } = {}) {
  const sc = curScene();
  if (!castOnly && val !== sc.text) {
    sc.text = val;
    if (sc.coachResult?.fallback === false) sc.coachDirty = true;
    const allTxt = _draft.scenes.map((s) => s?.text || "").join(" ");
    _draft.lang = detectTheaterLang(allTxt, _draft.themeSpec?.lang || _draft.lang || "zh");
  }
  const parsed = parseSceneLocally(sc.text, { castIds: getCurSceneCast(), lang: _draft.lang, usedSample: sc.usedSample, grade: getEffectiveGrade() });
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
    meta.innerHTML = `<span>🎬${parsed.actions.length}</span><span>✨${parsed.detectedRhetoric.length}</span><span>🧩${parsed.detectedPatterns.length}</span>`;
  }
  const badge = _modalEl?.querySelector("#thTierBadge");
  if (badge && !keepAiCard) {
    badge.className = tierBadgeCls(parsed.performanceTier);
    badge.textContent = tierBadgeText(parsed.performanceTier);
  }
  const dirtyNote = _modalEl?.querySelector("#thCoachDirtyNote");
  if (dirtyNote) dirtyNote.classList.toggle("hidden", !sc.coachDirty);

  // 若目前沒有鎖定 AI 卡片才更新教練內文；有 AI 卡片時只即時刷新後台檢查提示！
  if (!keepAiCard) {
    const coachBox = _modalEl?.querySelector("#thCoachBox");
    if (coachBox && !_sampleOpen) {
      coachBox.outerHTML = renderCoachPanelHtml(parsed, sc);
    } else if (coachBox) {
      const starWrap = _modalEl?.querySelector("#thCoachStarWrap");
      if (starWrap) starWrap.innerHTML = sc.usedSample ? `<span class="tt-th-small-muted">已看示範</span>` : "";
      const bsWrap = _modalEl?.querySelector("#thBackstageHintsWrap");
      if (bsWrap) bsWrap.outerHTML = renderBackstageHintsHtml(sc);
    }
  } else {
    const bsWrap = _modalEl?.querySelector("#thBackstageHintsWrap");
    if (bsWrap) bsWrap.outerHTML = renderBackstageHintsHtml(sc);
  }
  updateSceneRailInPlace();
  updateCueHitClassesInPlace(parsed);
  if (_stage && !_stage.isPlaying()) {
    _stage.setTierPreview(keepAiCard ? sc.tier : parsed.performanceTier, formatFloorCaption(parsed));
    syncStageBackstage();
  }
}

async function runCoachAndPlay() {
  const sc = curScene();
  const text = String(sc.text || "").trim();
  if (!text) {
    _statusText = "先寫下這一段發生了什麼事，才能幫你排上舞台喔！";
    syncFoot();
    return;
  }
  if (_coachBusy) return;
  cancelInFlightCoach();

  const reqId = ++_coachReqId;
  const reqSceneId = sc.id;
  const reqText = text;
  const reqLang = detectTheaterLang(_draft.scenes.map((s) => s?.text || "").join(" "), _draft.themeSpec?.lang || _draft.lang || "zh");
  _draft.lang = reqLang;
  const reqCast = [...getCurSceneCast()];
  const reqBg = getCurSceneBg();
  const reqProps = [...getCurSceneProps()];
  const reqGrade = getEffectiveGrade();
  const controller = new AbortController();
  _coachAbort = controller;
  _coachBusy = true;

  const btn = _modalEl?.querySelector("#btnThPreviewPlay");
  if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); btn.textContent = "⏳ 排戲中…"; }
  _modalEl?.querySelector("#thCoachBox")?.setAttribute("aria-busy", "true");
  _statusText = "⏳ 導演排戲中…";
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
        backdropId: reqBg,
        castIds: reqCast,
        stageProps: reqProps,
        usedSample: sc.usedSample,
        themeSpec: _draft.themeSpec || null,
      }),
    });
    if (resp.status === 401) {
      noticeMsg = "🔐 登入帳號後即可啟用 AI 導演，目前先由小鎮小導演為你彩排！";
    } else if (resp.status === 429) {
      const j = await resp.json().catch(() => null);
      if (j?.data) result = sanitizeCoachResult({ ...j.data, fallback: true }, { castIds: reqCast, lang: reqLang, text: reqText, usedSample: sc.usedSample, grade: reqGrade });
      noticeMsg = "⏳ 呼叫 AI 導演太頻繁囉，先用小鎮小導演彩排，約 1 分鐘後再試！";
    } else if (resp.ok) {
      const json = await resp.json();
      if (json?.error === "PROFANITY_FILTERED") {
        if (reqId === _coachReqId) {
          _coachBusy = false;
          _coachAbort = null;
          _statusText = json.message || "⚠️ 內容含有不雅字眼，請修改後再送出喔！";
          syncFoot();
          const curBtn = _modalEl?.querySelector("#btnThPreviewPlay");
          if (curBtn) { curBtn.disabled = false; curBtn.removeAttribute("aria-busy"); curBtn.textContent = "▶ 預演"; }
          _modalEl?.querySelector("#thCoachBox")?.removeAttribute("aria-busy");
        }
        return;
      }
      if (json?.data) {
        result = sanitizeCoachResult({ ...json.data, fallback: Boolean(json.fallback) }, {
          castIds: reqCast, lang: reqLang, text: reqText, usedSample: sc.usedSample, grade: reqGrade,
        });
        usedAi = !json.fallback;
        if (json.fallback) noticeMsg = "💡 AI 導演暫時休假中，已由小鎮小導演完成排戲！";
      }
    } else {
      noticeMsg = "🌧 AI 導演暫時忙碌中，已先切換小鎮小導演彩排！";
    }
  } catch (err) {
    if (err?.name === "AbortError" || reqId !== _coachReqId) return;
    noticeMsg = "🌧 連線不穩，已先切換小鎮小導演為你彩排！";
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

  const curBtn = _modalEl?.querySelector("#btnThPreviewPlay");
  if (curBtn) { curBtn.disabled = false; curBtn.removeAttribute("aria-busy"); curBtn.textContent = "▶ 預演"; }

  if (_activeTab !== "studio" || curScene().id !== reqSceneId || _draft.lang !== reqLang) {
    updateSceneRailInPlace();
    return;
  }

  const coachBox = _modalEl?.querySelector("#thCoachBox");
  if (coachBox) coachBox.outerHTML = renderCoachPanelHtml(result, targetSc);
  const meta = _modalEl?.querySelector("#thLiveMeta");
  if (meta) {
    meta.innerHTML = `<span>🎬${result.actions.length}</span><span>✨${result.detectedRhetoric.length}</span><span>🧩${result.detectedPatterns.length}</span>`;
  }
  updateSceneRailInPlace();
  updateCueHitClassesInPlace(result);
  const badge = _modalEl?.querySelector("#thTierBadge");
  if (badge) { badge.className = tierBadgeCls(result.performanceTier); badge.textContent = tierBadgeText(result.performanceTier); }

  maybeScrollStageIntoView();
  _stage?.setBackdrop(getCurSceneBg() || "plaza");
  _stage?.setCast(getCurSceneCast());
  _statusText = noticeMsg || `${usedAi ? "🤖 AI 導演排戲完成" : "💡 小鎮小導演排戲完成"}（${tierBadgeText(result.performanceTier)}）— 正在開演！`;
  syncFoot();
  _stage?.playScene({
    ...result,
    text: targetSc.text,
    backdropId: getCurSceneBg() || "plaza",
    castIds: getCurSceneCast(),
    stageProps: getCurSceneProps(),
    strictProse: true,
  }, {
    caption: `第 ${_activeSceneIdx + 1} 段`,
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
      _statusText = `🎬 第 ${idx + 1}/${demo.scenes.length} 段：${sc.aiFeedback}`;
      syncFoot();
    },
    onComplete: () => {
      restoreDraftToStage();
      _statusText = "🎉 示範三段連播結束！快試著寫出屬於你的精彩故事吧！";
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
  const foot = el.querySelector("#theaterFoot");
  const headStudio = el.querySelector("#thHeadStudio");
  const isStudio = _activeTab === "studio";
  body.classList.toggle("is-studio", isStudio);
  if (foot) foot.classList.toggle("hidden", isStudio);
  if (headStudio) {
    headStudio.classList.toggle("hidden", !isStudio);
    headStudio.innerHTML = isStudio ? renderHeadStudioHtml() : "";
  }
  if (_activeTab === "showing") {
    body.innerHTML = renderShowingTab();
    if (_screening) {
      const host = el.querySelector("#thScreeningStage");
      if (host) {
        _stage = createTheaterStage(host, {
          backdropId: _screening.script.backdropId,
          castIds: _screening.script.castIds,
          castFlips: _screening.script.castFlips || {},
          stageProps: Array.isArray(_screening.script.scenes?.[0]?.stageProps)
            ? _screening.script.scenes[0].stageProps
            : (_screening.script.stageProps || []),
          onStatus: ({ text }) => { if (text) { _statusText = text; syncFoot(); } },
        });
        _stage.playScript(_screening.script, {
          onSceneChange: (idx) => {
            _statusText = `🎬 放映中：「${_screening?.script?.title || ""}」第 ${idx + 1}/${_screening?.script?.scenes?.length || 1} 段`;
            syncFoot();
          },
          onComplete: () => {
            if (!_screening) return;
            _screening.unlockedReview = true;
            _statusText = "👏 謝幕啦！現在可以選標籤並寫下暖心短評囉！";
            const box = _modalEl?.querySelector("#thReviewBox");
            if (box) {
              box.classList.remove("is-locked");
              box.querySelectorAll("button, textarea").forEach((ctrl) => { ctrl.disabled = false; });
              const headSpan = box.querySelector(".tt-th-coach-head span");
              if (headSpan) headSpan.textContent = "👏 謝幕啦！寫句友善短評鼓勵作者吧";
            }
            syncFoot();
          },
        });
      }
    } else if (!_showingLoaded && !_showingLoading) {
      fetchShowingList();
    }
  } else if (_activeTab === "mine") {
    body.innerHTML = renderMineTab();
    if (!_mineLoaded && !_mineLoading) fetchMineList();
  } else {
    body.innerHTML = renderStudioTab();
    bindStudioIme();
    const host = el.querySelector("#thStageHost");
    if (host) {
      const sc = curScene();
      _stage = createTheaterStage(host, {
        backdropId: getCurSceneBg() || "plaza",
        castIds: getCurSceneCast(),
        castFlips: _draft.castFlips || {},
        stageProps: getCurSceneProps(),
        editableProps: false,
        backstageMode: true,
        onBackstageRemove: (kind, id) => {
          const cur = curScene();
          if (!cur) return;
          if (kind === "bg") {
            cur.backdropId = "";
          } else if (kind === "cast") {
            cur.castIds = getCurSceneCast().filter((cid) => cid !== id);
            if (_draft.castFlips && typeof _draft.castFlips === "object") delete _draft.castFlips[id];
          } else if (kind === "prop") {
            cur.stageProps = getCurSceneProps().filter((p) => p.id !== id);
          }
          const rightPane = _modalEl?.querySelector("#thRightPane");
          if (rightPane) rightPane.innerHTML = renderRightPaneBodyHtml();
          syncLiveStudioMetrics(cur.text, { castOnly: true });
          syncStageBackstage();
          syncFoot();
        },
        onBackstageJumpTab: (tab) => {
          _rightTab = tab || "cast";
          _modalEl?.querySelectorAll("[data-th-right-tab]").forEach((b) => {
            const act = b.dataset.thRightTab === _rightTab;
            b.classList.toggle("active", act);
            b.setAttribute("aria-selected", act ? "true" : "false");
          });
          const pane = _modalEl?.querySelector("#thRightPane");
          if (pane) pane.innerHTML = renderRightPaneBodyHtml();
          if (_rightTab === "cast") {
            ensureTheaterRealCutouts(getTheaterActorsByGroup(_actorGroup).map((a) => a.id), () => {
              const g = _modalEl?.querySelector("#thCastGrid");
              if (g) g.innerHTML = renderCastGridHtml();
            });
          }
        },
        onStatus: ({ text, tone }) => {
          setCtrlStatus(text, tone);
        },
      });
      _stage?.setTierPreview(sc.tier || 1, formatFloorCaption(getActiveCoachOrLocal(sc)));
      syncStageBackstage();
      if (_autoPlayDemoOnStudio) {
        _autoPlayDemoOnStudio = false;
        runDemoPlayback(THEATER_DEMO_SCRIPTS[0]);
      }
    }
    if (_rightTab === "cast") {
      ensureTheaterRealCutouts(getTheaterActorsByGroup(_actorGroup).map((a) => a.id), () => {
        const g = _modalEl?.querySelector("#thCastGrid");
        if (g) g.innerHTML = renderCastGridHtml();
      });
    }
  }
  syncFoot();
}

function handleModalClick(e) {
  const tabBtn = e.target.closest("[data-th-tab]");
  if (tabBtn) {
    cancelInFlightCoach();
    _screening = null;
    _activeTab = tabBtn.dataset.thTab || "studio";
    render();
    return;
  }
  if (e.target.closest("[data-th-save-draft]")) { saveDraftToCloud(); return; }
  if (e.target.closest("[data-th-sh-refresh]")) { fetchShowingList(); return; }
  if (e.target.closest("[data-th-mine-refresh]")) { fetchMineList(); return; }
  if (e.target.closest("[data-th-new-script]")) {
    cancelInFlightCoach();
    _draft = createEmptyScript({ title: "我的小鎮新劇", backdropId: "plaza", lang: "zh" });
    _activeSceneIdx = 0;
    _sampleOpen = false;
    _activeTab = "studio";
    _statusText = "✨ 已開啟全新劇本！";
    render();
    return;
  }
  const shLang = e.target.closest("[data-th-sh-lang]");
  if (shLang) {
    _showingFilter.lang = shLang.dataset.thShLang || "all";
    fetchShowingList();
    return;
  }
  if (e.target.closest("[data-th-sh-feat]")) {
    _showingFilter.featuredOnly = !_showingFilter.featuredOnly;
    fetchShowingList();
    return;
  }
  const enterBtn = e.target.closest("[data-th-enter-script]");
  if (enterBtn) { enterScreeningRoom(enterBtn.dataset.thEnterScript); return; }
  if (e.target.closest("[data-th-exit-screen]")) { _screening = null; render(); return; }
  if (e.target.closest("[data-th-replay-screen]") && _screening && _stage) {
    _stage.playScript(_screening.script, {
      onSceneChange: (idx) => { _statusText = `🎬 重播中：第 ${idx + 1}/${_screening?.script?.scenes?.length || 1} 段`; syncFoot(); },
      onComplete: () => { _statusText = "👏 重播謝幕！"; syncFoot(); },
    });
    return;
  }
  const revTagBtn = e.target.closest("[data-th-rev-tag]");
  if (revTagBtn && _screening) {
    _screening.selectedTag = revTagBtn.dataset.thRevTag || "";
    _modalEl?.querySelectorAll("[data-th-rev-tag]").forEach((b) => {
      const act = b.dataset.thRevTag === _screening.selectedTag;
      b.classList.toggle("active", act);
      b.setAttribute("aria-pressed", act ? "true" : "false");
    });
    return;
  }
  const starterBtn = e.target.closest("[data-th-rev-starter]");
  if (starterBtn && _screening) {
    const inp = _modalEl?.querySelector("#thReviewInput");
    if (inp && !inp.disabled) {
      const add = starterBtn.dataset.thRevStarter || "";
      inp.value = inp.value ? `${inp.value.trim()} ${add}` : add;
      inp.value = inp.value.slice(0, 120);
      _screening.reviewText = inp.value;
      const cnt = _modalEl?.querySelector("#thReviewCharCount");
      const n = inp.value.trim().length;
      if (cnt) cnt.textContent = `目前 ${n} 字（至少 ${THEATER_ECONOMY.minReviewChars} 字）${n >= THEATER_ECONOMY.minReviewChars ? " ✓" : ""}`;
      inp.focus();
    }
    return;
  }
  if (e.target.closest("[data-th-submit-review]")) { submitScreeningReview(); return; }

  const editMineBtn = e.target.closest("[data-th-edit-mine]");
  if (editMineBtn) {
    const sc = _mineItems.find((x) => x.id === editMineBtn.dataset.thEditMine);
    if (!sc || !Array.isArray(sc.scenes) || !sc.scenes.length) {
      _statusText = "⚠️ 無法載入這部劇本的內容，請先重整再試一次。";
      syncFoot();
      return;
    }
    cancelInFlightCoach();
    const safeCast = Array.isArray(sc.castIds) ? [...sc.castIds] : [];
    const safeFlips = (sc.castFlips && typeof sc.castFlips === "object") ? { ...sc.castFlips } : {};
    const legacyBg = String(sc.backdropId || "");
    const legacyProps = Array.isArray(sc.stageProps) ? sc.stageProps : [];
    const safeScenes = sc.scenes.filter((s) => s && typeof s === "object").map((s) => ({
      ...s,
      backdropId: s.backdropId !== undefined ? String(s.backdropId || "") : legacyBg,
      castIds: Array.isArray(s.castIds) ? [...s.castIds] : [...safeCast],
      stageProps: Array.isArray(s.stageProps)
        ? s.stageProps.map((p) => ({ ...p }))
        : legacyProps.map((p) => ({ ...p })),
      coachResult: null,
      coachDirty: false,
    }));
    if (!safeScenes.length) {
      _statusText = "⚠️ 這部作品目前沒有可編輯的段落內容。";
      syncFoot();
      return;
    }
    _draft = {
      ...sc,
      castIds: safeCast,
      castFlips: safeFlips,
      stageProps: [],
      scenes: safeScenes,
    };
    _activeSceneIdx = 0;
    _sampleOpen = false;
    _activeTab = "studio";
    _statusText = `✏️ 已載入「${sc.title}」繼續編輯！`;
    render();
    return;
  }
  const pubBtn = e.target.closest("[data-th-pub]");
  if (pubBtn) {
    if (_actionBusy) return;
    const id = pubBtn.dataset.thPub;
    const escId = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id.replace(/["\\]/g, "\\$&");
    const sel = _modalEl?.querySelector(`[data-th-price-for="${escId}"]`);
    const price = Number(sel?.value || 0);
    const earn = Math.floor((price * 7) / 10);
    const msg = price === 0
      ? "確定以「免費」掛牌公演這部作品嗎？"
      : `確定以「${price} 🪙」掛牌公演嗎？\n（每張票你可得 ${earn} 🪙，其餘 ${price - earn} 🪙 存入戲院維護基金）`;
    if (!window.confirm(msg)) return;
    _actionBusy = true;
    pubBtn.disabled = true;
    apiTheaterPost({ action: "publish", id, ticketPrice: price })
      .then(({ ok, json }) => {
        if (!isTheaterModalOpen()) return;
        _statusText = ok
          ? (json?.forcedFree ? `🎉 「${json?.script?.title || "劇本"}」已免費公演（至少 1 段原創星才可收費喔）！` : `🎉 「${json?.script?.title || "劇本"}」已正式掛牌公演！`)
          : (json?.message || "掛牌失敗，請稍候再試。");
        if (ok) { _showingLoaded = false; fetchMineList(); } else syncFoot();
      })
      .catch(() => { if (isTheaterModalOpen()) { _statusText = "🌧 連線不穩，掛牌失敗。"; syncFoot(); } })
      .finally(() => { _actionBusy = false; if (pubBtn.isConnected) pubBtn.disabled = false; });
    return;
  }
  const unpubBtn = e.target.closest("[data-th-unpub]");
  if (unpubBtn) {
    if (_actionBusy) return;
    const id = unpubBtn.dataset.thUnpub;
    if (!window.confirm("確定要將這部劇本先收進草稿區嗎？")) return;
    _actionBusy = true;
    apiTheaterPost({ action: "unpublish", id })
      .then(({ ok, json }) => {
        if (!isTheaterModalOpen()) return;
        _statusText = ok ? "📥 已收進草稿區。" : (json?.message || "操作失敗。");
        if (ok) { _showingLoaded = false; fetchMineList(); } else syncFoot();
      })
      .catch(() => { if (isTheaterModalOpen()) { _statusText = "🌧 連線不穩，操作失敗。"; syncFoot(); } })
      .finally(() => { _actionBusy = false; });
    return;
  }
  const delMineBtn = e.target.closest("[data-th-del-mine]");
  if (delMineBtn) {
    if (_actionBusy) return;
    const id = delMineBtn.dataset.thDelMine;
    if (!window.confirm("確定要永久刪除這份草稿嗎？")) return;
    _actionBusy = true;
    apiTheaterPost({ action: "delete", id })
      .then(({ ok, json }) => {
        if (!isTheaterModalOpen()) return;
        _statusText = ok ? "🗑 已刪除草稿。" : (json?.message || "刪除失敗。");
        if (ok) fetchMineList(); else syncFoot();
      })
      .catch(() => { if (isTheaterModalOpen()) { _statusText = "🌧 連線不穩，刪除失敗。"; syncFoot(); } })
      .finally(() => { _actionBusy = false; });
    return;
  }
  const assignBtn = e.target.closest("[data-th-start-assign]");
  if (assignBtn) {
    const a = _mineAssignments.find((x) => x.id === assignBtn.dataset.thStartAssign);
    if (a) {
      cancelInFlightCoach();
      _draft = createEmptyScript({ title: a.title || "主題劇本任務", lang: a.lang || "zh", assignmentId: a.id, themeSpec: a });
      _activeSceneIdx = 0;
      _sampleOpen = false;
      _activeTab = "studio";
      _statusText = `📝 已開始教師主題任務「${a.title}」！`;
      render();
    }
    return;
  }
  if (e.target.closest("[data-th-lang]")) return;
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
    _draft.scenes.push({ id, text: "", usedSample: false, tier: 1, backdropId: "", castIds: [], stageProps: [], actions: [], detectedRhetoric: [], detectedPatterns: [], stageFx: [], aiFeedback: "", coachResult: null, coachDirty: false });
    _activeSceneIdx = _draft.scenes.length - 1;
    _sampleOpen = false;
    _statusText = `➕ 已新增第 ${_draft.scenes.length} 段！`;
    render();
    return;
  }
  if (e.target.closest("[data-th-del-scene]")) {
    if (_draft.scenes.length <= 1) return;
    const sc = curScene();
    if (String(sc.text || "").trim().length > 0 && !window.confirm(`確定要刪除第 ${_activeSceneIdx + 1} 段的內容嗎？`)) return;
    cancelInFlightCoach();
    _draft.scenes.splice(_activeSceneIdx, 1);
    _activeSceneIdx = Math.max(0, _activeSceneIdx - 1);
    _sampleOpen = false;
    syncDraftSummary();
    _statusText = "🗑 已刪除該段。";
    render();
    return;
  }
  // 局部切換示範句（絕不銷毀 button 焦點！）
  const sampleBtn = e.target.closest("[data-th-toggle-sample]");
  if (sampleBtn) {
    _sampleOpen = !_sampleOpen;
    if (_sampleOpen) curScene().usedSample = true;
    sampleBtn.setAttribute("aria-expanded", _sampleOpen ? "true" : "false");
    sampleBtn.textContent = _sampleOpen ? "🙈 收起示範句" : "👀 看一句示範";
    const panel = _modalEl?.querySelector("#thSamplePanel");
    if (panel) panel.classList.toggle("hidden", !_sampleOpen);
    const starWrap = _modalEl?.querySelector("#thCoachStarWrap");
    if (starWrap && curScene().usedSample) starWrap.innerHTML = `<span class="tt-th-small-muted">已看示範</span>`;
    updateSceneRailInPlace();
    syncDraftSummary();
    return;
  }
  if (e.target.closest("[data-th-coach]")) {
    _leftTab = "coach";
    _modalEl?.querySelectorAll("[data-th-left-tab]").forEach((b) => {
      const act = b.dataset.thLeftTab === "coach";
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", act ? "true" : "false");
    });
    _modalEl?.querySelectorAll("[data-th-left-pane]").forEach((p) => p.classList.toggle("hidden", p.dataset.thLeftPane !== "coach"));
    runCoachAndPlay();
    return;
  }

  const cueInsertBtn = e.target.closest("[data-cue-insert]");
  if (cueInsertBtn) {
    const tpl = String(cueInsertBtn.dataset.cueInsert || "").trim();
    const ta = _modalEl?.querySelector("#thSceneInput");
    if (tpl && ta) {
      const start = typeof ta.selectionStart === "number" ? ta.selectionStart : ta.value.length;
      const end = typeof ta.selectionEnd === "number" ? ta.selectionEnd : ta.value.length;
      const nextVal = `${ta.value.slice(0, start)}${tpl}${ta.value.slice(end)}`;
      ta.value = nextVal.slice(0, 260);
      const sc = curScene();
      sc.text = ta.value;
      sc.coachDirty = true;
      _leftTab = "script";
      _modalEl?.querySelectorAll("[data-th-left-tab]").forEach((b) => {
        const act = b.dataset.thLeftTab === "script";
        b.classList.toggle("active", act);
        b.setAttribute("aria-selected", act ? "true" : "false");
      });
      _modalEl?.querySelectorAll("[data-th-left-pane]").forEach((p) => p.classList.toggle("hidden", p.dataset.thLeftPane !== "script"));
      ta.focus?.();
      const pos = Math.min(ta.value.length, start + tpl.length);
      try { ta.setSelectionRange(pos, pos); } catch {}
      syncLiveStudioMetrics(ta.value);
      _statusText = `✍️ 已插入提示「${tpl}」，把＿＿換成你的創意吧！`;
      syncFoot();
    }
    return;
  }

  const leftTabBtn = e.target.closest("[data-th-left-tab]");
  if (leftTabBtn) {
    _leftTab = leftTabBtn.dataset.thLeftTab || "script";
    _modalEl?.querySelectorAll("[data-th-left-tab]").forEach((b) => {
      const act = b.dataset.thLeftTab === _leftTab;
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", act ? "true" : "false");
    });
    _modalEl?.querySelectorAll("[data-th-left-pane]").forEach((p) => p.classList.toggle("hidden", p.dataset.thLeftPane !== _leftTab));
    if (_leftTab === "script") _modalEl?.querySelector("#thSceneInput")?.focus?.();
    return;
  }

  const rightTabBtn = e.target.closest("[data-th-right-tab]");
  if (rightTabBtn) {
    _rightTab = rightTabBtn.dataset.thRightTab || "cast";
    _modalEl?.querySelectorAll("[data-th-right-tab]").forEach((b) => {
      const act = b.dataset.thRightTab === _rightTab;
      b.classList.toggle("active", act);
      b.setAttribute("aria-selected", act ? "true" : "false");
    });
    const pane = _modalEl?.querySelector("#thRightPane");
    if (pane) pane.innerHTML = renderRightPaneBodyHtml();
    if (_rightTab === "cast") {
      ensureTheaterRealCutouts(getTheaterActorsByGroup(_actorGroup).map((a) => a.id), () => {
        const g = _modalEl?.querySelector("#thCastGrid");
        if (g) g.innerHTML = renderCastGridHtml();
      });
    }
    return;
  }

  const propCatBtn = e.target.closest("[data-th-prop-cat]");
  if (propCatBtn) {
    _propCat = propCatBtn.dataset.thPropCat || "all";
    const pane = _modalEl?.querySelector("#thRightPane");
    if (pane) pane.innerHTML = renderRightPaneBodyHtml();
    return;
  }

  const wbCatBtn = e.target.closest("[data-th-wb-cat]");
  if (wbCatBtn) {
    _wbCat = wbCatBtn.dataset.thWbCat || "hat";
    const pane = _modalEl?.querySelector("#thRightPane");
    if (pane) pane.innerHTML = renderRightPaneBodyHtml();
    return;
  }

  const spropBtn = e.target.closest("[data-th-sprop]");
  if (spropBtn) {
    const pid = spropBtn.dataset.thSprop;
    const def = THEATER_STAGE_PROPS.find((x) => x.id === pid);
    if (!def) return;
    const props = getCurSceneProps();
    const idx = props.findIndex((p) => p.id === pid);
    if (idx >= 0) {
      props.splice(idx, 1);
    } else if (props.length < 8) {
      const slotX = 16 + ((props.length * 19) % 70);
      props.push({ id: def.id, name: def.name, cat: def.cat, icon: def.icon, img: def.img || "", svg: def.svg || "", x: slotX, scale: 1, flipX: false, zOrder: 0 });
    } else {
      _statusText = "每段舞台最多放 8 件道具喔，請先點掉一件！";
      syncFoot();
    }
    _stage?.setStageProps(props);
    syncLiveStudioMetrics(curScene().text, { castOnly: true });
    syncStageBackstage();
    const pane = _modalEl?.querySelector("#thRightPane");
    if (pane) pane.innerHTML = renderRightPaneBodyHtml();
    return;
  }

  const wbItemBtn = e.target.closest("[data-th-wb-item]");
  if (wbItemBtn) {
    const id = wbItemBtn.dataset.thWbItem;
    const atlas = wbItemBtn.dataset.thWbAtlas;
    const cell = Number(wbItemBtn.dataset.thWbCell);
    const name = wbItemBtn.dataset.thWbName || id;
    const pid = `wb_${id}`;
    const props = getCurSceneProps();
    const idx = props.findIndex((p) => p.id === pid);
    if (idx >= 0) {
      props.splice(idx, 1);
    } else if (props.length < 8) {
      const slotX = 20 + ((props.length * 18) % 64);
      props.push({ id: pid, name, cat: "item", icon: "👗", img: "", atlas, cell, x: slotX, scale: 1, flipX: false, zOrder: 0 });
    } else {
      _statusText = "每段舞台最多放 8 件道具喔，請先點掉一件！";
      syncFoot();
    }
    _stage?.setStageProps(props);
    syncLiveStudioMetrics(curScene().text, { castOnly: true });
    syncStageBackstage();
    const pane = _modalEl?.querySelector("#thRightPane");
    if (pane) pane.innerHTML = renderRightPaneBodyHtml();
    return;
  }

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
  const cueEnBtn = e.target.closest("[data-th-cue-en]");
  if (cueEnBtn) {
    _cueEnTab = cueEnBtn.dataset.thCueEn || "pattern";
    _modalEl?.querySelectorAll("[data-th-cue-en]").forEach((b) => b.classList.toggle("active", b.dataset.thCueEn === _cueEnTab));
    const cueListEn = _modalEl?.querySelector("#thCueListEn");
    if (cueListEn) cueListEn.innerHTML = renderCueCardsHtml(getActiveCoachOrLocal(curScene()), _cueEnTab === "pattern" ? "en" : _cueEnTab);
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
    ensureTheaterRealCutouts(getTheaterActorsByGroup(_actorGroup).map((a) => a.id), () => {
      const g = _modalEl?.querySelector("#thCastGrid");
      if (g) g.innerHTML = renderCastGridHtml();
    });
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
    if (mode === "backstage") {
      syncStageBackstage();
      _statusText = "🎭 已拉下布幕回到後台，調整本段背景、角色與道具吧！";
      syncFoot();
      return;
    }
    if (mode === "stop") {
      _stage.stop();
      restoreDraftToStage();
      _statusText = "⏹ 已停止演出並回到後台。";
      syncFoot();
      return;
    }
    if (mode === "demo") {
      toggleDemoMenu(playBtn);
      return;
    }
    if (mode === "all") {
      switchLeftTab("coach");
      _draft.scenes.forEach((sc) => {
        if (!sc.actions?.length && sc.text) {
          const p = parseSceneLocally(sc.text, { castIds: Array.isArray(sc.castIds) ? sc.castIds : _draft.castIds, lang: _draft.lang, usedSample: sc.usedSample, grade: getEffectiveGrade() });
          Object.assign(sc, { tier: p.performanceTier, actions: p.actions, detectedRhetoric: p.detectedRhetoric, detectedPatterns: p.detectedPatterns, stageFx: p.stageFx });
        }
      });
      maybeScrollStageIntoView();
      _stage.playScript({ ..._draft, strictProse: true }, {
        onSceneChange: (idx) => { _statusText = `🎬 正在演出「${_draft.title}」第 ${idx + 1}/${_draft.scenes.length} 段…`; syncFoot(); },
        onComplete: () => { _statusText = `🎉 全劇「${_draft.title}」演出完畢！（點「↺ 後台」即可繼續修改）`; syncFoot(); },
      });
      return;
    }
    // 預演時直接切到「🤖 指導」分頁；若文字未分析或已修改，先呼叫 AI 排戲再演！
    switchLeftTab("coach");
    const sc = curScene();
    const hasText = String(sc.text || "").trim().length > 0;
    if (hasText && (!sc.coachResult || sc.coachDirty)) {
      runCoachAndPlay();
      return;
    }
    const playData = (sc.actions && sc.actions.length)
      ? { ...sc, performanceTier: sc.tier || 1 }
      : parseSceneLocally(sc.text, { castIds: getCurSceneCast(), lang: _draft.lang, usedSample: sc.usedSample, grade: getEffectiveGrade() });
    maybeScrollStageIntoView();
    _stage.setBackdrop(getCurSceneBg() || "plaza");
    _stage.setCastFlips(_draft.castFlips || {});
    _stage.setCast(getCurSceneCast());
    _stage.playScene({
      ...playData,
      text: sc.text,
      backdropId: getCurSceneBg() || "plaza",
      castIds: getCurSceneCast(),
      stageProps: getCurSceneProps(),
      strictProse: true,
    }, {
      caption: `第 ${_activeSceneIdx + 1} 段`,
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
    const picked = bgBtn.dataset.thBg || "plaza";
    curScene().backdropId = picked;
    const bg = getTheaterBackdropById(picked);
    _modalEl?.querySelectorAll("[data-th-bg]").forEach((b) => {
      const act = b.dataset.thBg === picked;
      b.classList.toggle("active", act);
      b.classList.toggle("selected", act);
      b.setAttribute("aria-pressed", act ? "true" : "false");
    });
    _stage?.setBackdrop(picked);
    syncLiveStudioMetrics(curScene().text, { castOnly: true });
    syncStageBackstage();
    _statusText = `🎨 本段背景：${bg.name}`;
    syncFoot();
    return;
  }
  // 就地更新選角按鈕狀態，保留焦點與 #thCastGrid 捲軸位置！
  const actBtn = e.target.closest("[data-th-actor]");
  if (actBtn) {
    const id = actBtn.dataset.thActor;
    const curCast = getCurSceneCast();
    const idx = curCast.indexOf(id);
    if (idx >= 0) {
      curCast.splice(idx, 1);
      if (_draft.castFlips && typeof _draft.castFlips === "object") delete _draft.castFlips[id];
      actBtn.classList.remove("selected");
      actBtn.setAttribute("aria-pressed", "false");
      _statusText = `已將「${getTheaterActorById(id).name}」移出本段後台。`;
    } else if (curCast.length >= 4) {
      _statusText = "每段後台最多放 4 位角色喔，請先移開一位！";
    } else {
      curCast.push(id);
      actBtn.classList.add("selected");
      actBtn.setAttribute("aria-pressed", "true");
      _statusText = `🌟 「${getTheaterActorById(id).name}」已放進本段後台候場！`;
    }
    const castCnt = _modalEl?.querySelector("#thCastCount");
    if (castCnt) castCnt.textContent = `${curCast.length}/4`;
    _stage?.setCast(curCast);
    syncLiveStudioMetrics(curScene().text, { castOnly: true });
    syncStageBackstage();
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
      const isStarter = demo.scriptKind === "starter";
      // 建立全新草稿 ID 並清除舊 status/assignmentId/themeSpec，避免誤覆蓋玩家原稿或將示範劇本直接掛牌售票！
      _draft = createEmptyScript({ title: isStarter ? `${demo.title}（我的續寫）` : `${demo.title}（練習）`, backdropId: demo.backdropId, lang: demo.lang || "zh" });
      const demoProps = Array.isArray(demo.stageProps) ? demo.stageProps : [];
      _draft.castIds = [...demo.castIds];
      _draft.stageProps = [];
      _draft.scenes = demo.scenes.map((s, si) => {
        const hasTxt = String(s.text || "").trim().length > 0;
        return {
          ...s,
          backdropId: s.backdropId !== undefined ? s.backdropId : (hasTxt ? (demo.backdropId || "plaza") : ""),
          castIds: Array.isArray(s.castIds) ? [...s.castIds] : (hasTxt ? [...(demo.castIds || [])] : []),
          stageProps: Array.isArray(s.stageProps)
            ? s.stageProps.map((p) => ({ ...p }))
            : (hasTxt ? demoProps.map((p) => ({ ...p })) : []),
          usedSample: isStarter ? (si === 0) : true,
          actions: [...(s.actions || [])],
          coachResult: null,
          coachDirty: false,
        };
      });
      _activeSceneIdx = isStarter && _draft.scenes.length > 1 ? 1 : 0;
      _leftTab = "script";
      _sampleOpen = false;
      _activeTab = "studio";
      _statusText = isStarter
        ? `✍️ ${demo.starterHint || "開頭已經鋪好笑點，在第 2 段自由接寫爆笑結局吧！"}`
        : `👀 已另存為練習草稿「${_draft.title}」，可點各段落學習起承轉合！`;
      render();
    }
  }
}

function handleModalInput(e) {
  if (e.target?.id === "thScriptTitle") {
    _draft.title = String(e.target.value || "").slice(0, 28) || "未命名小鎮劇本";
    return;
  }
  if (e.target?.id === "thShowSearch") {
    _showingFilter.q = String(e.target.value || "").slice(0, 30);
    clearTimeout(handleModalInput._shTimer);
    handleModalInput._shTimer = setTimeout(() => fetchShowingList(), 260);
    return;
  }
  if (e.target?.id === "thShowSort") {
    _showingFilter.sort = String(e.target.value || "score");
    fetchShowingList();
    return;
  }
  if (e.target?.id === "thReviewInput" && _screening) {
    _screening.reviewText = String(e.target.value || "").slice(0, 120);
    const cnt = _modalEl?.querySelector("#thReviewCharCount");
    const n = _screening.reviewText.trim().length;
    if (cnt) cnt.textContent = `目前 ${n} 字（至少 ${THEATER_ECONOMY.minReviewChars} 字）${n >= THEATER_ECONOMY.minReviewChars ? " ✓" : ""}`;
  }
}

export function isTheaterModalOpen() {
  return Boolean(_modalEl && !_modalEl.classList.contains("hidden"));
}

export function openTheaterModal(ctx = null, tab = "studio") {
  if (ctx) {
    const nextUid = String(ctx?.profile?.uid || "");
    if (nextUid !== _lastPlayerUid) {
      _lastPlayerUid = nextUid;
      _showingLoaded = false;
      _mineLoaded = false;
      _mineItems = [];
      _mineAssignments = [];
      _mineLedger = { creatorEarnedCoins: 0, viewerRewardedPlays: 0 };
      _mineCoins = null;
      _screening = null;
      _draft = createEmptyScript({ title: "我的小鎮新劇", backdropId: "plaza", lang: "zh" });
      _activeSceneIdx = 0;
    }
    _ctx = ctx;
    setTheaterPlayerPaperDollConfig(ctx?.profile?.paperDoll || null);
  }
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
  clearTimeout(handleModalInput._shTimer);
  _showingReqSeq += 1;
  _mineReqSeq += 1;
  _screenReqSeq += 1;
  _screening = null;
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
