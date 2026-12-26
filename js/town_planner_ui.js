// 《紙雕小鎮：打字物語》知識城鎮規劃與經濟系統 UI 控制器（Phase 2：互動 7×7 格線、白話錯誤氣泡、迷霧開墾、三階分歧合成科技樹）
// 完整整合 Phase 1（原料與稅收、每日黃金時段、市集以物易物、推土機搬遷／拆屋退料、建築師提示）
// 與 Phase 2（互動 7×7 格線、RuleEvaluator 即時規則預覽、白話視覺錯誤氣泡、迷霧土地漸進解鎖、三階分歧合成科技樹與 Tier 3 灰色剪影）

import {
  DAILY_BOOST_ROUNDS,
  RELOCATE_FEE_COINS,
  DEMOLISH_FEE_COINS,
  ARCHITECT_HINT_COINS,
  HONOR_COSMETICS,
  TITLES_CATALOG,
  loadAllDistricts,
  ensureTownEngineDefaults,
  getActiveDistrictAndState,
  getMaterialDef,
  checkBuildingUnlocked,
  buildOnDistrictCell,
  getStarUpgradeCost,
  upgradeBuildingStar,
  getFogUnlockCost,
  canUnlockFogCell,
  unlockFogCell,
  isMaterialUnlockedForBarter,
  getBarterBuyPrice,
  getBarterSwapRatio,
  barterBuyMaterial,
  barterSwapMaterials,
  relocateDistrictBuilding,
  demolishDistrictBuilding,
  requestArchitectHint,
  getTotalEmpireProsperity,
  getActiveBuffs,
} from "./town_economy.js";
import {
  configureRetentionUI,
  stopRetentionTimers,
  isChallengeRunning,
  renderEventsTab,
  renderCodexTab,
  bindChallengeInputGuards,
  renderCallingCardCanvas,
  handleRetentionClick,
} from "./town_retention_ui.js";
import {
  configureWorldArenaUI,
  stopArenaTransientState,
  isArenaResultShowing,
  shouldArenaAutoFocusInput,
  renderWorldMapTab,
  renderArenaTab,
  bindArenaInputGuards,
  handleWorldArenaClick,
} from "./town_world_arena_ui.js";
import {
  cellKey,
  parseCellKey,
  getBuildingMap,
  getTerrainAt,
  previewPlacementRuleCheck,
} from "./rule_evaluator.js";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let _ctx = null;
let _activeTab = "grid";
let _selectedCellKey = "";
let _selectedBuildId = "";
let _bpTierFilter = "all"; // "all" | "1" | "2" | "3"
let _hintHighlightKey = "";
let _swapGiveId = "";
let _swapGetId = "";
let _relocateFromKey = "";
let _lastArchitectHint = null;
let _hintTargetBldId = "";
let _lastDistrictId = "";
let _busy = false;

function tierZh(t) {
  return t === 3 ? "三階" : (t === 2 ? "二階" : "一階");
}

async function runWithBusyLock(fn) {
  if (_busy) return;
  _busy = true;
  try {
    return await fn();
  } finally {
    _busy = false;
  }
}

export function initTownPlannerUI(ctx) {
  _ctx = ctx;
  configureRetentionUI({
    ctx,
    rerender: renderTownPlanner,
    setFeedback: setPlannerFeedback,
    isPlannerOpen: isTownPlannerOpen,
    isEventsViewActive: () => isTownPlannerOpen() && _activeTab === "events",
    runWithBusyLock,
  });
  configureWorldArenaUI({
    ctx,
    rerender: renderTownPlanner,
    setFeedback: setPlannerFeedback,
    isPlannerOpen: isTownPlannerOpen,
    isArenaViewActive: () => isTownPlannerOpen() && _activeTab === "arena",
    runWithBusyLock,
    onDistrictSwitched: () => {
      _selectedCellKey = "";
      _selectedBuildId = "";
      _relocateFromKey = "";
      _hintHighlightKey = "";
      _lastArchitectHint = null;
      _swapGiveId = "";
      _swapGetId = "";
      _activeTab = "grid";
      if (isTownPlannerOpen()) renderTownPlanner();
    },
  });
  const modal = document.getElementById("townPlannerModal");
  if (!modal || modal._wired) return;
  modal._wired = true;
  document.getElementById("btnCloseTownPlanner")?.addEventListener("click", closeTownPlannerModal);
  modal.addEventListener("click", onModalClick);
  modal.addEventListener("change", onModalChange);
}

export function isTownPlannerOpen() {
  const m = document.getElementById("townPlannerModal");
  return Boolean(m && !m.classList.contains("hidden"));
}

export function openTownPlannerModal(tab = "", { selectCellKey = "" } = {}) {
  const p = _ctx?.getProfile?.();
  if (!p) return;
  ensureTownEngineDefaults(p);
  if (tab && tab !== "events") stopRetentionTimers();
  if (tab && tab !== "arena") stopArenaTransientState();
  if (tab) _activeTab = tab;
  const modal = document.getElementById("townPlannerModal");
  if (!modal) return;
  modal.classList.remove("hidden");
  _ctx?.onOpen?.();
  renderTownPlanner({ forceCellKey: selectCellKey });
}

export function closeTownPlannerModal() {
  const modal = document.getElementById("townPlannerModal");
  if (!modal || modal.classList.contains("hidden")) return;
  stopRetentionTimers();
  stopArenaTransientState();
  modal.classList.add("hidden");
  _relocateFromKey = "";
  _selectedBuildId = "";
  _ctx?.onClose?.();
}

export function renderHudTownPill() {
  const p = _ctx?.getProfile?.();
  const btn = document.getElementById("btnOpenTownPlanner");
  if (!btn || !p) return;
  const te = ensureTownEngineDefaults(p);
  const { evalRes } = getActiveDistrictAndState(p);
  const left = Math.max(0, DAILY_BOOST_ROUNDS - (te?.dailyBoost?.used || 0));
  const tax = evalRes?.totalCoinsPerCycle || 0;
  const boostTag = left > 0 ? `<span class="tt-tp-hud-boost">🔥×2(${left})</span>` : "";
  btn.innerHTML = `🏗️ 知識城鎮 <span class="tt-tp-hud-tax">+${tax}🪙/回</span>${boostTag}`;
}

function setPlannerFeedback(msg, isErr = false) {
  const el = document.getElementById("townPlannerFeedback");
  if (!el) return;
  el.textContent = msg || "";
  el.classList.toggle("is-err", Boolean(isErr));
}

function renderCostChipsHtml(costMap, te, isAdmin = false) {
  const entries = Object.entries(costMap || {});
  if (!entries.length) return `<span class="tt-tp-cost-chip is-ok">無消耗</span>`;
  return entries.map(([mid, need]) => {
    const mDef = getMaterialDef(mid);
    const have = te?.materials?.[mid] || 0;
    const ok = isAdmin || have >= need;
    return `
      <span class="tt-tp-cost-chip ${ok ? "is-ok" : "is-lack"}" title="${esc(mDef?.name || mid)}">
        ${mDef?.sprite ? `<img src="${esc(mDef.sprite)}" alt="" />` : ""}
        <span>${esc(mDef?.name || mid)} ${have}/${need}</span>
      </span>
    `;
  }).join("");
}

function summarizeRuleText(def) {
  const rules = Array.isArray(def?.rules) ? def.rules : [];
  if (!rules.length) {
    return def?.tier === 1
      ? "無空間限制・蓋在任一非溪流空地即穩定運作（1× 新手保底）"
      : "無空間限制・蓋在任一非溪流空地即可啟動強化效果";
  }
  return rules.map((r) => `${r.icon || "📌"} ${r.failMessage || "需符合學科建造規則"}`).join("｜");
}

function captureModalFocusSelector() {
  const modal = document.getElementById("townPlannerModal");
  const act = document.activeElement;
  if (!modal || !act || !modal.contains(act)) return "";
  for (const attr of [
    "data-tp-cell", "data-tp-tab", "data-tp-pick-bp", "data-tp-bp-filter",
    "data-tp-select-and-grid", "data-tp-codex-sub", "data-tp-equip-title",
    "data-tp-toggle-skin", "data-tp-upgrade-star", "data-tp-world-go",
    "data-tp-arena-subj", "data-tp-arena-grade", "data-tp-arena-hint", "data-tp-arena-next",
  ]) {
    const val = act.getAttribute(attr);
    if (val !== null) return `[${attr}="${val.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]`;
  }
  return "";
}

function restoreModalFocus(selector) {
  if (!selector) return;
  try {
    const modal = document.getElementById("townPlannerModal");
    const el = modal?.querySelector(selector);
    if (el && typeof el.focus === "function") el.focus({ preventScroll: true });
  } catch {}
}

function countPlacedById(dState, bldId) {
  return Object.values(dState?.placed || {}).filter((x) => x?.buildingId === bldId).length;
}

export function renderTownPlanner({ forceCellKey = "" } = {}) {
  const p = _ctx?.getProfile?.();
  if (!p) return;
  const prevFocusSel = captureModalFocusSelector();
  const te = ensureTownEngineDefaults(p);
  const { district, dState, evalRes } = getActiveDistrictAndState(p);
  const bodyEl = document.getElementById("townPlannerBody");
  if (!district || !dState || !evalRes) {
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="tt-tp-banner">
          <div class="tt-tp-banner-text">⏳ 正在載入分鎮資料，請稍候…</div>
          <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-retry-load>重新載入</button>
        </div>
      `;
    }
    loadAllDistricts().then((loaded) => {
      if (loaded?.length && isTownPlannerOpen()) renderTownPlanner({ forceCellKey });
    });
    return;
  }

  // 分鎮切換時自動重置暫存選取狀態；若本次由 3D 點擊指定地塊則保留該格！
  if (_lastDistrictId !== district.districtId) {
    _lastDistrictId = district.districtId;
    _selectedCellKey = "";
    _selectedBuildId = "";
    _relocateFromKey = "";
    _hintHighlightKey = "";
    _lastArchitectHint = null;
  }
  if (forceCellKey) {
    _selectedCellKey = forceCellKey;
  }

  const size = Number(district.gridSize || 7);
  const bldById = getBuildingMap(district);
  if (_selectedBuildId && !bldById[_selectedBuildId]) _selectedBuildId = "";
  if (_selectedBuildId) {
    const armedDef = bldById[_selectedBuildId];
    if (armedDef?.maxPerDistrict && countPlacedById(dState, armedDef.id) >= armedDef.maxPerDistrict) {
      _selectedBuildId = "";
    }
  }
  if (_relocateFromKey && !dState.placed?.[_relocateFromKey]?.buildingId) {
    _relocateFromKey = "";
  }
  if (_selectedCellKey) {
    const { r, c } = parseCellKey(_selectedCellKey);
    if (r < 0 || r >= size || c < 0 || c >= size) _selectedCellKey = "";
  }
  if (!_selectedCellKey) {
    // 優先選取停擺中的建築以便零教師引導排錯，否則選第一棟建築或中央格
    const inactiveEntry = Object.entries(evalRes.tileResults || {}).find(([, tr]) => !tr.active);
    const anyPlacedKey = Object.keys(dState.placed || {})[0];
    _selectedCellKey = inactiveEntry?.[0] || anyPlacedKey || "3,3";
  }

  const titleEl = document.getElementById("townPlannerTitle");
  if (titleEl) {
    titleEl.innerHTML = `<img src="${esc(district.emblemSprite || "assets/district_sprites/world_eco.webp")}" class="tt-tp-title-ico" alt="" /> ${esc(district.districtName)} <span class="tt-tp-sub-badge">${esc(district.districtSubtitle || "")}</span>`;
  }

  const unlockedLandCount = Object.keys(dState.unlockedCells || {}).length;
  const totalLandCount = size * size;
  const boostLeft = Math.max(0, DAILY_BOOST_ROUNDS - (te.dailyBoost?.used || 0));
  const summaryEl = document.getElementById("townPlannerSummary");
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">💰 每回合稅收</span>
        <strong>+${evalRes.totalCoinsPerCycle} 🪙${evalRes.globalYieldMult > 1 ? ` <small>(×${evalRes.globalYieldMult})</small>` : ""}</strong>
      </div>
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">🏘️ 運作建築</span>
        <strong>${evalRes.activeCount} 棟${evalRes.inactiveCount > 0 ? ` <em class="is-warn">(${evalRes.inactiveCount} 停擺)</em>` : ""}</strong>
      </div>
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">✨ 繁榮 / 土地</span>
        <strong>${getTotalEmpireProsperity(p)} <small>(${unlockedLandCount}/${totalLandCount}格)</small></strong>
      </div>
      <div class="tt-tp-stat ${boostLeft > 0 ? "is-boost" : ""}">
        <span class="tt-tp-stat-lbl">🔥 每日雙倍原料</span>
        <strong>${boostLeft > 0 ? `剩 ${boostLeft} / ${DAILY_BOOST_ROUNDS} 局` : "今日已領完 (1× 無限玩)"}</strong>
      </div>
    `;
  }

  const tabsEl = document.getElementById("townPlannerTabs");
  const tabs = [
    { id: "grid", label: `🗺️ 城鎮格線${evalRes.inactiveCount > 0 ? ` (${evalRes.inactiveCount}⚠️)` : ""}` },
    { id: "techtree", label: "🌳 科技樹" },
    { id: "worldmap", label: "🌍 世界地圖" },
    { id: "events", label: "⛵ 商船活動" },
    { id: "arena", label: "📚 競技場" },
    { id: "codex", label: "📖 圖鑑名片" },
    { id: "overview", label: "📦 原料稅收" },
    { id: "barter", label: "🧺 市集" },
    { id: "tools", label: "🚜 搬遷提示" },
  ];
  if (!tabs.some((t) => t.id === _activeTab)) _activeTab = "grid";
  if (tabsEl) {
    tabsEl.innerHTML = tabs.map((t) => `
      <button type="button" role="tab" aria-selected="${_activeTab === t.id ? "true" : "false"}" class="tt-tp-tab ${_activeTab === t.id ? "active" : ""}" data-tp-tab="${t.id}">${t.label}</button>
    `).join("");
    tabsEl.querySelector(".tt-tp-tab.active")?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }

  if (!bodyEl) return;
  if (_activeTab === "grid") bodyEl.innerHTML = renderGridTab(p, te, district, dState, evalRes);
  else if (_activeTab === "techtree") bodyEl.innerHTML = renderTechTreeTab(p, te, district, dState);
  else if (_activeTab === "worldmap") bodyEl.innerHTML = renderWorldMapTab(p, te);
  else if (_activeTab === "events") {
    bodyEl.innerHTML = renderEventsTab(p, te, district, dState);
    if (isChallengeRunning()) bindChallengeInputGuards();
  } else if (_activeTab === "arena") {
    bodyEl.innerHTML = renderArenaTab(p, te, district);
    const keepControlFocus = prevFocusSel && /^\[data-tp-arena-(subj|grade|hint)=/.test(prevFocusSel);
    const autoFocusInput = !keepControlFocus && shouldArenaAutoFocusInput();
    bindArenaInputGuards({ shouldFocusInput: autoFocusInput });
    if (keepControlFocus) {
      restoreModalFocus(prevFocusSel);
    } else if (isArenaResultShowing()) {
      restoreModalFocus('[data-tp-arena-next="1"]');
    } else if (!autoFocusInput && prevFocusSel) {
      restoreModalFocus(prevFocusSel);
    }
  } else if (_activeTab === "codex") {
    bodyEl.innerHTML = renderCodexTab(p, te, district);
    renderCallingCardCanvas(p);
  } else if (_activeTab === "overview") bodyEl.innerHTML = renderOverviewTab(p, te, district, dState, evalRes);
  else if (_activeTab === "barter") bodyEl.innerHTML = renderBarterTab(p, te, district);
  else if (_activeTab === "tools") bodyEl.innerHTML = renderToolsTab(p, te, district, dState, evalRes);
  renderHudTownPill();
  if (!isChallengeRunning() && _activeTab !== "arena") restoreModalFocus(prevFocusSel);
}

// =========================================================================
// TAB 1: 互動 7×7 城鎮格線（即時規則預覽 + 白話視覺錯誤氣泡 + 迷霧土地開墾）
// =========================================================================
function renderGridTab(p, te, district, dState, evalRes) {
  const size = Number(district.gridSize || 7);
  const bldById = getBuildingMap(district);
  const isAdmin = p.role === "admin";
  const fogCost = getFogUnlockCost(district, dState);
  const armedDef = _selectedBuildId ? bldById[_selectedBuildId] : null;
  const relocCell = _relocateFromKey ? dState.placed?.[_relocateFromKey] : null;
  const relocDef = relocCell ? bldById[relocCell.buildingId] : null;

  // 頂部精簡原料庫存列（不必切分頁就能邊看庫存邊蓋）
  const matsStrip = (district.materials || []).map((m) => {
    const qty = te.materials?.[m.id] || 0;
    return `
      <span class="tt-tp-mini-mat ${qty > 0 ? "has-stock" : ""}" title="${esc(m.name)}：${esc(m.encyclopediaConcept || "")}">
        <img src="${esc(m.sprite)}" alt="${esc(m.name)}" />
        <span>${esc(m.name)}</span>
        <b>×${qty}</b>
      </span>
    `;
  }).join("");

  // 預先掃描已選取藍圖／搬遷的即時合規格數（讓零教師引導橫幅準確呈現！）
  let validSpotCount = 0;
  const activePreviewId = relocDef ? relocDef.id : (armedDef ? armedDef.id : "");
  const previewResultByKey = {};
  if (activePreviewId) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const k = cellKey(r, c);
        if (!dState.unlockedCells?.[k]) continue;
        if (dState.placed?.[k]?.buildingId) continue;
        if (getTerrainAt(district, r, c) === "river") continue;
        const chk = previewPlacementRuleCheck(district, dState.placed, r, c, activePreviewId, dState.unlockedCells, relocDef ? _relocateFromKey : "");
        previewResultByKey[k] = chk;
        if (chk.ok) validSpotCount += 1;
      }
    }
  }

  // 模式提示列（行動端與平板一眼看懂停擺原因或規則條件！）
  const selTileRes = _selectedCellKey ? evalRes.tileResults?.[_selectedCellKey] : null;
  const selBldDef = selTileRes ? bldById[selTileRes.buildingId] : null;
  let modeBannerHtml = "";
  if (relocDef) {
    modeBannerHtml = `
      <div class="tt-tp-mode-bar is-reloc">
        <span>🚜 <b>推土機搬遷中：</b>點選任一空地放下 <b>${esc(relocDef.name)} ★Lv.${relocCell.level || 1}</b>（保留星級・${isAdmin ? "管理員免費" : `${RELOCATE_FEE_COINS}🪙`}｜${validSpotCount > 0 ? `✨ 綠框有 ${validSpotCount} 格可立刻運作` : "⚠️ 目前無立刻運作的綠框空地"}）</span>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-cancel-mode>取消搬遷</button>
      </div>
    `;
  } else if (armedDef) {
    const ruleSummary = summarizeRuleText(armedDef);
    const spotHint = validSpotCount > 0
      ? `<em class="is-ok">✨ 綠框（${validSpotCount} 格）點一下立刻建造運作；橘框點一下可先看缺什麼！</em>`
      : `<em class="is-warn-txt">⚠️ 目前尚無立刻符合規則的 ✨ 綠框空地，請先依條件補蓋鄰居或開墾迷霧！</em>`;
    modeBannerHtml = `
      <div class="tt-tp-mode-bar is-build">
        <div class="tt-tp-mode-txt">
          <div>📐 <b>建造模式：${esc(armedDef.name)}</b> — ${spotHint}</div>
          <div class="tt-tp-mode-rule">規則：${esc(ruleSummary)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-grid-hint="${esc(armedDef.id)}">🧭 幫找最佳格 (${te.freeHints > 0 ? `免費×${te.freeHints}` : (isAdmin ? "免費" : `${ARCHITECT_HINT_COINS}🪙`)})</button>
          <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-cancel-mode>取消選取</button>
        </div>
      </div>
    `;
  } else if (selBldDef && selTileRes && !selTileRes.active) {
    const v0 = selTileRes.violations?.[0];
    modeBannerHtml = `
      <div class="tt-tp-mode-bar is-alert">
        <span>⚠️ <b>${esc(selBldDef.name)} 停擺中：</b>${esc(v0?.message || "尚未滿足學科建造規則")}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-grid-hint="${esc(selBldDef.id)}" data-tp-hint-exclude="${esc(_selectedCellKey)}">🧭 找最佳落點</button>
          <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-grid-reloc="${esc(_selectedCellKey)}">🚜 搬遷</button>
        </div>
      </div>
    `;
  } else {
    modeBannerHtml = `
      <div class="tt-tp-mode-bar">
        <span>🗺️ 點選格線可查看規則或開墾外圍迷霧稀有地形；從下方藍圖選建築即可建造！</span>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-tab="techtree">🌳 看完整科技樹</button>
      </div>
    `;
  }

  // 生成 7×7 格線按鈕
  const cellsHtml = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const k = cellKey(r, c);
      const unlocked = Boolean(dState.unlockedCells?.[k]);
      const terrain = getTerrainAt(district, r, c);
      const tMeta = district.terrainMeta?.[terrain] || { name: "平地", icon: "🌿" };
      const placed = dState.placed?.[k];
      const def = placed ? bldById[placed.buildingId] : null;
      const tileRes = evalRes.tileResults?.[k];
      const isSelected = _selectedCellKey === k;
      const isHint = _hintHighlightKey === k;
      const isRelocSrc = _relocateFromKey === k;
      const edgeCls = `${r <= 1 ? "is-edge-top" : ""}${c <= 1 ? " is-edge-left" : ""}${c >= size - 2 ? " is-edge-right" : ""}`;

      if (!unlocked) {
        const unlockable = canUnlockFogCell(district, dState, r, c, isAdmin);
        const rareBadgeHtml = unlockable && tMeta.rare ? `<span class="tt-grid-fog-rare">${esc(tMeta.icon)}</span>` : "";
        const priceTag = unlockable ? (isAdmin ? "免費" : `🪙${fogCost.coins}`) : "🔒";
        const ariaLbl = unlockable
          ? `第 ${r + 1} 列第 ${c + 1} 欄 迷霧地塊${tMeta.rare ? ` 稀有${tMeta.name}` : ""} 可開墾 需 ${fogCost.coins} 金幣`
          : `第 ${r + 1} 列第 ${c + 1} 欄 深層迷霧 需先開墾相鄰土地`;
        cellsHtml.push(`
          <button type="button"
            class="tt-grid-cell is-fog ${unlockable ? "is-fog-unlockable" : "is-fog-locked"} ${isSelected ? "is-selected" : ""}"
            data-tp-cell="${r},${c}"
            aria-pressed="${isSelected ? "true" : "false"}"
            aria-label="${esc(ariaLbl)}">
            <img src="assets/district_sprites/icon_fog.webp" class="tt-grid-fog-img" alt="" />
            ${rareBadgeHtml}
            <span class="tt-grid-fog-tag">${esc(priceTag)}</span>
          </button>
        `);
        continue;
      }

      // 已開墾格：檢視建造／搬遷預覽狀態
      let previewCls = "";
      let previewBadge = "";
      if (!placed && terrain !== "river" && previewResultByKey[k]) {
        if (previewResultByKey[k].ok) {
          previewCls = "is-rule-valid";
          previewBadge = `<span class="tt-grid-preview-ok">✨</span>`;
        } else {
          previewCls = "is-rule-warn";
        }
      }

      if (def && tileRes) {
        const v0 = tileRes.violations?.[0];
        const statusCls = tileRes.active ? "is-active-bld" : "is-inactive-bld";
        const shortProg = /^\d+\/\d+$/.test(String(v0?.progress || "")) ? String(v0.progress) : "";
        const ariaLbl = `第 ${r + 1} 列第 ${c + 1} 欄 ${tMeta.name} ${def.name} Lv.${tileRes.level} ${tileRes.active ? `運作中 稅收+${tileRes.tileCoins}` : `停擺 ${v0?.message || ""}`}`;
        cellsHtml.push(`
          <button type="button"
            class="tt-grid-cell tt-terr-${esc(terrain)} ${statusCls} tt-star-lv-${tileRes.level} ${isSelected ? "is-selected" : ""} ${isHint ? "is-hint-beacon" : ""} ${isRelocSrc ? "is-reloc-src" : ""} ${edgeCls}"
            data-tp-cell="${r},${c}"
            aria-pressed="${isSelected ? "true" : "false"}"
            aria-label="${esc(ariaLbl)}">
            <img src="${esc(def.sprite)}" class="tt-grid-bld-img" alt="${esc(def.name)}" />
            <span class="tt-grid-star-pill">★${tileRes.level}</span>
            ${tileRes.active
              ? `<span class="tt-grid-coin-pill">+${tileRes.tileCoins}</span>`
              : `<span class="tt-grid-warn-pill" title="${esc(v0?.message || "未滿足規則")}">⚠️${esc(v0?.icon || "")}${shortProg ? esc(shortProg) : ""}</span>
                 <span class="tt-grid-err-bubble" role="tooltip"><b>⚠️ ${esc(def.name)} 停擺中</b><br/>${esc(v0?.message || "尚未滿足學科建造條件")}</span>`}
            ${isHint ? `<span class="tt-grid-hint-tag">🧭推薦</span>` : ""}
          </button>
        `);
      } else {
        const highlandTag = district.subject === "science"
          ? "風電佳"
          : (tMeta.name ? String(tMeta.name).slice(0, 4) : "高地");
        const rareBadge = tMeta.rare
          ? `<span class="tt-grid-rare-tag">${terrain === "mineral" ? "+25%稅" : (terrain === "coast" ? "+20%繁" : esc(highlandTag))}</span>`
          : "";
        const ariaLbl = `第 ${r + 1} 列第 ${c + 1} 欄 ${tMeta.name}${terrain === "river" ? " 不可建造" : " 空地"}`;
        cellsHtml.push(`
          <button type="button"
            class="tt-grid-cell tt-terr-${esc(terrain)} is-empty ${previewCls} ${isSelected ? "is-selected" : ""} ${isHint ? "is-hint-beacon" : ""}"
            data-tp-cell="${r},${c}"
            aria-pressed="${isSelected ? "true" : "false"}"
            aria-label="${esc(ariaLbl)}">
            <span class="tt-grid-terr-ico">${esc(tMeta.icon)}</span>
            ${rareBadge}
            ${previewBadge}
            ${isHint ? `<span class="tt-grid-hint-tag">🧭推薦</span>` : ""}
          </button>
        `);
      }
    }
  }

  // 右側／下方：格子檢視器（Tile Inspector）
  const inspectorHtml = renderCellInspector(p, te, district, dState, evalRes, _selectedCellKey, armedDef, fogCost);

  // 底部／右側：快速藍圖列（支援篩選 T1 / T2 / T3 + 未解鎖剪影）
  const allBlds = district.buildings || [];
  const filteredBlds = allBlds.filter((b) => _bpTierFilter === "all" || String(b.tier) === _bpTierFilter);
  const bpCardsHtml = filteredBlds.map((b) => {
    const chk = checkBuildingUnlocked(p, district, b);
    const unlocked = isAdmin || chk.unlocked;
    const placedCnt = countPlacedById(dState, b.id);
    const capped = Boolean(b.maxPerDistrict && placedCnt >= b.maxPerDistrict);
    const isArmed = _selectedBuildId === b.id;
    const isTier3Locked = b.tier === 3 && !unlocked;
    const costHtml = renderCostChipsHtml(b.costMaterials, te, isAdmin);
    return `
      <button type="button"
        class="tt-tp-bp-card ${isArmed ? "is-armed" : ""} ${!unlocked ? "is-locked" : ""} ${capped ? "is-capped" : ""}"
        data-tp-pick-bp="${esc(b.id)}"
        data-tp-bp-unlocked="${unlocked ? "1" : "0"}"
        data-tp-bp-capped="${capped ? "1" : "0"}"
        aria-disabled="${capped ? "true" : "false"}"
        title="${esc(b.desc)}">
        <div class="tt-tp-bp-head">
          <img src="${esc(b.sprite)}" class="tt-tp-bp-ico ${!unlocked ? "tt-tech-silhouette" : ""}" alt="${esc(b.name)}" />
          <div class="tt-tp-bp-meta">
            <strong><span class="tt-tp-tier-tag t${b.tier}">${tierZh(b.tier)}</span> ${esc(b.name)}</strong>
            <small>${capped ? `已達上限 (${placedCnt}/${b.maxPerDistrict})` : (!unlocked ? `🔒 需運作：${esc(chk.missing.join("、"))}` : `+${b.activeOutput?.coinsPerCycle || 0}🪙/回${b.activeOutput?.producesMaterial ? `・產${esc(getMaterialDef(b.activeOutput.producesMaterial.id)?.name || "")}` : ""}`)}</small>
          </div>
        </div>
        <div class="tt-tp-bp-costs">${isTier3Locked ? `<span class="tt-tp-cost-chip is-mystery">✨ 點我看科技樹剪影</span>` : costHtml}</div>
      </button>
    `;
  }).join("");

  return `
    <div class="tt-tp-mini-mat-bar">
      <div class="tt-tp-mini-mat-list">${matsStrip}</div>
      <div class="tt-tp-mini-mat-right">
        <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-walk-3d="${esc(district.districtId)}" title="關閉規劃器並直接走進此分鎮的 3D 紙雕實景世界">🚶 走進 3D 實景</button>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-tab="barter">🧺 缺料換料</button>
      </div>
    </div>

    ${modeBannerHtml}

    <div class="tt-tp-grid-layout">
      <div class="tt-tp-grid-wrap ${dState.activeSkin ? `tt-skin-${esc(dState.activeSkin)}` : ""}">
        <div class="tt-tp-grid" role="group" aria-label="${esc(district.districtName)} 7乘7城鎮藍圖">
          ${cellsHtml.join("")}
        </div>
        <div class="tt-tp-grid-legend">
          ${["plain", "river", "highland", "coast", "mineral"].map((tk) => {
            const tm = district.terrainMeta?.[tk];
            if (!tm) return "";
            const suffix = tk === "mineral" ? "(+25%稅收)" : (tk === "coast" ? "(+20%繁榮)" : (tk === "highland" && district.subject === "science" ? "(風電佳)" : ""));
            return `<span>${esc(tm.icon)}${esc(tm.name)}${suffix}</span>`;
          }).join("")}
          <span>🌫️迷霧(可開墾)</span>
        </div>
      </div>

      <div class="tt-tp-side">
        ${inspectorHtml}
      </div>
    </div>

    <div class="tt-tp-bp-dock">
      <div class="tt-tp-bp-dock-head">
        <span class="tt-tp-sec-head" style="margin:0;">📐 建築藍圖（點選後再點空地即可建造）</span>
        <div class="tt-tp-filter-row">
          ${[
            ["all", "全部"],
            ["1", "一階基礎"],
            ["2", "二階工坊/功能"],
            ["3", "三階終極地標"],
          ].map(([k, lbl]) => `
            <button type="button" class="tt-tp-filter-chip ${_bpTierFilter === k ? "active" : ""}" data-tp-bp-filter="${k}">${lbl}</button>
          `).join("")}
        </div>
      </div>
      <div class="tt-tp-bp-grid">${bpCardsHtml}</div>
    </div>
  `;
}

function renderCellInspector(p, te, district, dState, evalRes, selKey, armedDef, fogCost) {
  const { r, c } = parseCellKey(selKey || "3,3");
  const k = cellKey(r, c);
  const unlocked = Boolean(dState.unlockedCells?.[k]);
  const terrain = getTerrainAt(district, r, c);
  const tMeta = district.terrainMeta?.[terrain] || { name: "肥沃平地", icon: "🌿", desc: "" };
  const placed = dState.placed?.[k];
  const bldById = getBuildingMap(district);
  const isAdmin = p.role === "admin";

  // 狀態 A：迷霧土地
  if (!unlocked) {
    const unlockable = canUnlockFogCell(district, dState, r, c, isAdmin);
    const hasCoins = isAdmin || (p.coins || 0) >= fogCost.coins;
    const matEntries = Object.entries(fogCost.mats || {});
    const hasMats = isAdmin || matEntries.every(([mid, need]) => (te.materials?.[mid] || 0) >= need);
    const canBuy = unlockable && hasCoins && hasMats;
    const matCostHtml = matEntries.length
      ? renderCostChipsHtml(fogCost.mats, te, isAdmin)
      : `<span class="tt-tp-cost-chip is-ok">無需中階產物</span>`;
    return `
      <div class="tt-tp-inspector is-fog-card">
        <div class="tt-tp-insp-head">
          <img src="assets/district_sprites/icon_fog.webp" class="tt-tp-sprite-md" alt="迷霧土地" />
          <div>
            <strong>🌫️ 迷霧地塊（第 ${r + 1} 列第 ${c + 1} 欄）</strong>
            <div class="tt-tp-insp-sub">${tMeta.rare ? `✨ 迷霧中偵測到稀有地形「${esc(tMeta.icon)} ${esc(tMeta.name)}」！` : "開墾後可擴張城鎮版圖！"}</div>
          </div>
        </div>
        <p class="tt-tp-insp-desc">${tMeta.rare ? esc(tMeta.desc) : `逐步向外開墾迷霧地塊，探索${esc(district.terrainMeta?.coast?.name || "海岸")}（繁榮+20%）、${esc(district.terrainMeta?.highland?.name || "高地")}與${esc(district.terrainMeta?.mineral?.name || "礦脈")}（稅收+25%）等稀有地形！`}</p>
        <div class="tt-tp-insp-costs">
          <span class="tt-tp-cost-chip ${hasCoins ? "is-ok" : "is-lack"}">🪙 ${isAdmin ? "0（管理員）" : fogCost.coins} 金幣</span>
          ${matCostHtml}
        </div>
        ${unlockable
          ? `<button type="button" class="tt-btn-primary tt-btn-sm" style="width:100%;" data-tp-unlock-fog="${r},${c}" ${canBuy ? "" : "disabled"}>
              ${canBuy ? "🌫️ 立即開墾這塊土地！" : (!hasCoins ? `🪙 金幣不足（需 ${fogCost.coins}）` : "原料不足（可去市集換料）")}
            </button>`
          : `<div class="tt-tp-err-box">🔒 需先開墾與此格上下左右相鄰的迷霧地塊，才能繼續向外擴張喔！</div>`}
      </div>
    `;
  }

  // 狀態 B：已建造建築
  if (placed?.buildingId) {
    const def = bldById[placed.buildingId];
    const tileRes = evalRes.tileResults?.[k];
    if (def && tileRes) {
      const isLastActive = tileRes.active && evalRes.activeCount <= 1;
      const prodDef = def.activeOutput?.producesMaterial?.id ? getMaterialDef(def.activeOutput.producesMaterial.id) : null;
      const violationsHtml = (tileRes.violations || []).map((v) => `
        <div class="tt-tp-err-item">
          <span class="tt-tp-err-ico">${esc(v.icon || "⚠️")}</span>
          <div>
            <strong>規則未滿足${v.progress ? `（${esc(v.progress)}）` : ""}</strong>
            <div>${esc(v.message)}</div>
          </div>
        </div>
      `).join("");

      const maxLv = Math.max(1, Number(def.maxLevel || 5));
      const starsStr = "★".repeat(tileRes.level) + "☆".repeat(Math.max(0, maxLv - tileRes.level));
      const starMultTable = [1.0, 1.35, 1.75, 2.2, 2.8];
      const canUpgrade = tileRes.level < maxLv;
      const upCost = canUpgrade ? getStarUpgradeCost(district, def, tileRes.level) : null;
      const upHasCoins = upCost ? (isAdmin || (p.coins || 0) >= upCost.coins) : false;
      const upHasMats = upCost ? (isAdmin || Object.entries(upCost.mats).every(([mid, need]) => (te.materials?.[mid] || 0) >= need)) : false;
      const nextStarMult = canUpgrade ? (starMultTable[upCost.nextLv - 1] || 2.8) : tileRes.starMult;
      const terrBonusNote = terrain === "mineral" ? " · 💎礦脈×1.25" : (terrain === "coast" ? " · 🏖️海岸繁榮×1.20" : "");

      return `
        <div class="tt-tp-inspector ${tileRes.active ? "is-ok-card" : "is-warn-card"}">
          <div class="tt-tp-insp-head">
            <img src="${esc(def.sprite)}" class="tt-tp-sprite-md" alt="${esc(def.name)}" />
            <div>
              <strong>${esc(def.name)} <span class="tt-tp-star">${starsStr}</span></strong>
              <div class="tt-tp-insp-sub">Lv.${tileRes.level}/${maxLv} · 第 ${r + 1} 列第 ${c + 1} 欄 · ${esc(tMeta.icon)} ${esc(tMeta.name)}</div>
            </div>
          </div>

          ${tileRes.active
            ? `<div class="tt-tp-ok-box">
                ✅ <b>運作中！</b>每回合稅收 <b>+${tileRes.tileCoins} 🪙</b>｜繁榮度 <b>+${tileRes.tileProsperity}</b>
                <br/><small>📐 佈局倍率：星級 ×${tileRes.starMult} · 相鄰加成 ×${tileRes.spatialMult}${terrBonusNote}</small>
                ${prodDef ? `<br/>⚙️ 每回合自動產出：<b>${esc(prodDef.name)} ×${Math.max(1, Math.round(Number(def.activeOutput.producesMaterial.amount || 1) * (tileRes.level >= 4 ? 2 : 1)))}</b>${tileRes.level < 4 ? " <small>(Lv.4起×2)</small>" : " <small>(Lv.4+翻倍!)</small>"}` : ""}
                ${def.buff ? `<br/>✨ 啟動強化：<b>${esc(def.buff.label)}</b>${tileRes.level > 1 ? ` <small>(Lv.${tileRes.level} 加強中!)</small>` : ""}` : ""}
                ${def.activeOutput?.yieldMultiplier > 1 ? `<br/>👑 全鎮稅收總倍率 <b>×${def.activeOutput.yieldMultiplier}</b>！` : ""}
              </div>`
            : `<div class="tt-tp-err-box">
                <div class="tt-tp-err-title">⚠️ 建築目前停擺（稅收 0 🪙）——依下方提示補齊鄰居或搬遷即可啟動！</div>
                ${violationsHtml}
              </div>`}

          ${!tileRes.active
            ? `<div class="tt-tp-insp-tip">⭐ 請先讓「${esc(def.name)}」滿足學科規則開始運作，就能進行升星強化囉！</div>`
            : (canUpgrade ? `
            <div class="tt-tp-upgrade-box">
              <div class="tt-tp-up-head">
                <strong>⬆️ 建築升星：Lv.${tileRes.level} ➔ Lv.${upCost.nextLv}</strong>
                <span>稅收 ×${tileRes.starMult} ➔ <b>×${nextStarMult}</b>${prodDef && upCost.nextLv === 4 ? " · 🎉產量×2" : ""}${def.buff ? " · ✨強化升級" : ""}</span>
              </div>
              <div class="tt-tp-insp-costs">
                <span class="tt-tp-cost-chip ${upHasCoins ? "is-ok" : "is-lack"}">🪙 ${isAdmin ? "0" : upCost.coins} 金幣</span>
                ${renderCostChipsHtml(upCost.mats, te, isAdmin)}
              </div>
              <button type="button" class="tt-btn-primary tt-btn-sm" style="width:100%;" data-tp-upgrade-star="${r},${c}" ${upHasCoins && upHasMats ? "" : "disabled"}>
                ${upHasCoins && upHasMats ? `⭐ 立即升星至 Lv.${upCost.nextLv}！` : "升星金幣或原料不足"}
              </button>
            </div>
          ` : `<div class="tt-tp-max-star-badge">👑 已達滿星 Lv.${maxLv}・外觀與稅收最大化！</div>`)}

          <p class="tt-tp-insp-desc">${esc(def.desc)}</p>

          <div class="tt-tp-insp-actions">
            ${!tileRes.active ? `<button type="button" class="tt-btn-primary tt-btn-sm" data-tp-grid-hint="${esc(def.id)}" data-tp-hint-exclude="${esc(k)}">🧭 找最佳落點 (${te.freeHints > 0 ? `免費×${te.freeHints}` : (isAdmin ? "免費" : `${ARCHITECT_HINT_COINS}🪙`)})</button>` : ""}
            <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-grid-reloc="${esc(k)}">🚜 格線搬遷 (${isAdmin ? "免費" : `${RELOCATE_FEE_COINS}🪙`})</button>
            <button type="button" class="tt-pill tt-btn tt-btn-sm tt-btn-danger-soft" data-tp-demolish="${esc(k)}" ${isLastActive ? 'disabled title="至少保留 1 棟運作建築以免稅收歸零"' : ""}>🧱 拆除退料</button>
          </div>
        </div>
      `;
    }
  }

  // 狀態 C：已開墾空地（含溪流）
  const isRiver = terrain === "river";
  let armedPreviewHtml = "";
  if (armedDef && !isRiver) {
    const chk = previewPlacementRuleCheck(district, dState.placed, r, c, armedDef.id, dState.unlockedCells);
    armedPreviewHtml = `
      <div class="${chk.ok ? "tt-tp-ok-box" : "tt-tp-err-box"}" style="margin:6px 0;">
        ${chk.ok
          ? `✨ <b>完美落點！</b>在此建造「${esc(armedDef.name)}」會立刻滿足所有學科規則並開始收稅！`
          : `⚠️ 若蓋在此格目前會先停擺：${esc(chk.violations[0]?.message || "")}（建議改選✨綠框格，或先放下再補鄰居！）`}
      </div>
      <button type="button" class="tt-btn-primary tt-btn-sm" style="width:100%;" data-tp-build-here="${r},${c}">
        ${chk.ok ? `🏗️ 在第 ${r + 1} 列第 ${c + 1} 欄建造「${esc(armedDef.name)}」` : `🏗️ 仍要先蓋在第 ${r + 1} 列第 ${c + 1} 欄`}
      </button>
    `;
  }

  return `
    <div class="tt-tp-inspector">
      <div class="tt-tp-insp-head">
        <span class="tt-tp-insp-terr-badge tt-terr-${esc(terrain)}">${esc(tMeta.icon)}</span>
        <div>
          <strong>${esc(tMeta.name)}（第 ${r + 1} 列第 ${c + 1} 欄）</strong>
          <div class="tt-tp-insp-sub">${isRiver ? "自然水系・提供相鄰建築水源與水力" : "已開墾空地・可放置核心建築"}</div>
        </div>
      </div>
      <p class="tt-tp-insp-desc">${esc(tMeta.desc || "選擇下方建築藍圖，再點此格即可建造！")}</p>
      ${armedPreviewHtml || (isRiver ? "" : `<div class="tt-tp-insp-tip">💡 請從下方「📐 建築藍圖」選擇想蓋的建築，格線會自動用 ✨ 綠框標出符合規則的好位置！</div>`)}
    </div>
  `;
}

// =========================================================================
// TAB 2: 三階分歧合成科技樹（Tier 1 保底 → Tier 2 分歧 → Tier 3 酷炫灰色剪影）
// =========================================================================
function renderTechTreeTab(p, te, district, dState) {
  const allBlds = district.buildings || [];
  const bldById = getBuildingMap(district);
  const isAdmin = p.role === "admin";
  const ownedActive = new Set(dState.unlockedBuildings || []);

  const t1 = allBlds.filter((b) => b.tier === 1);
  const t2 = allBlds.filter((b) => b.tier === 2);
  const t3 = allBlds.filter((b) => b.tier === 3);

  // 將 Tier 2 按支線分群
  const branchGroups = new Map();
  t2.forEach((b) => {
    const bName = b.branchName || b.branch || "專業工坊支線";
    if (!branchGroups.has(bName)) branchGroups.set(bName, []);
    branchGroups.get(bName).push(b);
  });

  const renderNodeCard = (b, isTier3 = false) => {
    const chk = checkBuildingUnlocked(p, district, b);
    const unlocked = isAdmin || chk.unlocked;
    const isBuiltAndActive = ownedActive.has(b.id);
    const placedCnt = countPlacedById(dState, b.id);
    const capped = Boolean(b.maxPerDistrict && placedCnt >= b.maxPerDistrict);
    const reqList = (b.requiresUnlocked || []).map((reqId) => {
      const done = ownedActive.has(reqId);
      return `<span class="tt-tech-req ${done ? "is-done" : ""}">${done ? "✅" : "⬜"} ${esc(bldById[reqId]?.name || reqId)}</span>`;
    }).join("");
    const prodDef = b.activeOutput?.producesMaterial?.id ? getMaterialDef(b.activeOutput.producesMaterial.id) : null;
    const cosDef = b.unlockCosmeticId ? HONOR_COSMETICS.find((x) => x.id === b.unlockCosmeticId) : null;
    const titleDef = b.unlockTitleId ? TITLES_CATALOG.find((x) => x.id === b.unlockTitleId) : null;

    return `
      <div class="tt-tech-node ${isTier3 ? "is-tier3" : ""} ${unlocked ? "is-unlocked" : "is-locked"} ${isBuiltAndActive ? "is-achieved" : ""}">
        <div class="tt-tech-node-top">
          <div class="tt-tech-art-box ${!unlocked && isTier3 ? "is-mystery-bg" : ""}">
            <img src="${esc(b.sprite)}" class="tt-tech-art ${!unlocked ? "tt-tech-silhouette" : ""}" alt="${esc(b.name)}" />
          </div>
          <div class="tt-tech-meta">
            <div class="tt-tech-title-row">
              <strong>${!unlocked && isTier3 ? `🔒 ${esc(b.name)}` : esc(b.name)}</strong>
              <span class="tt-tech-badges-inline">
                ${!unlocked && isTier3 ? `<span class="tt-tech-inline-lock">🔒 神秘剪影</span>` : ""}
                ${isBuiltAndActive ? `<span class="tt-tech-inline-done">✅ 已運作</span>` : ""}
                <span class="tt-tp-tier-tag t${b.tier}">${tierZh(b.tier)}</span>
              </span>
            </div>
            <div class="tt-tech-yield">
              💰 +${b.activeOutput?.coinsPerCycle || 0}🪙/回 · ✨ 繁榮+${b.activeOutput?.prosperityScore || 0}
              ${b.activeOutput?.yieldMultiplier > 1 ? ` · <b>👑 全鎮×${b.activeOutput.yieldMultiplier}</b>` : ""}
              ${prodDef ? ` · ⚙️ 產出「${esc(prodDef.name)}」` : ""}
              ${b.buff ? ` · <b>${esc(b.buff.label)}</b>` : ""}
            </div>
            ${reqList ? `<div class="tt-tech-reqs">前置運作：${reqList}</div>` : ""}
          </div>
        </div>

        <div class="tt-tech-rule-line">${esc(summarizeRuleText(b))}</div>
        <div class="tt-tech-costs">${renderCostChipsHtml(b.costMaterials, te, isAdmin)}</div>

        ${isTier3 && (cosDef || titleDef) ? `
          <div class="tt-tech-milestone">
            🏆 運作解鎖：${cosDef ? `🎖️ 榮譽配件「${esc(cosDef.name)}」` : ""}${cosDef && titleDef ? " ＋ " : ""}${titleDef ? `🏷️ 稱號「${esc(titleDef.name)}」` : ""}
          </div>
        ` : ""}

        <div class="tt-tech-actions">
          ${unlocked
            ? `<button type="button" class="tt-btn-primary tt-btn-sm" data-tp-select-and-grid="${esc(b.id)}" ${capped ? "disabled" : ""}>
                ${capped ? `已建上限 (${placedCnt}/${b.maxPerDistrict})` : "📐 選擇此藍圖前往格線建造"}
              </button>`
            : `<span class="tt-tech-locked-hint">🔒 請先讓前置建築成功運作即可解鎖！</span>`}
        </div>
      </div>
    `;
  };

  const t2GroupsHtml = [...branchGroups.entries()].map(([branchTitle, list]) => `
    <div class="tt-tech-branch-box">
      <div class="tt-tech-branch-title">${esc(branchTitle)}</div>
      <div class="tt-tech-list">${list.map((b) => renderNodeCard(b, false)).join("")}</div>
    </div>
  `).join("");

  return `
    <div class="tt-tp-banner is-golden">
      <div class="tt-tp-banner-text">
        <strong>🌳 三階分歧合成科技樹（一階保底 ➔ 二階支線分歧 ➔ 三階匯流奇觀）</strong><br/>
        先蓋 <b>一階基礎建築</b>保底賺稅，再依喜好發展不同 <b>二階專業支線</b>產出二階產物，最後匯流解鎖 <b>三階神秘剪影終極地標</b>（全鎮稅收爆發＋榮譽頭飾）！
      </div>
    </div>

    <div class="tt-tech-tree">
      <section class="tt-tech-col">
        <div class="tt-tech-col-head t1">🌱 一階基礎保底層（1× 穩定產稅）</div>
        <div class="tt-tech-list">${t1.map((b) => renderNodeCard(b, false)).join("")}</div>
      </section>

      <div class="tt-tech-arrow" aria-hidden="true">➔</div>

      <section class="tt-tech-col">
        <div class="tt-tech-col-head t2">⚙️ 二階分歧支線與強化（2×–3×）</div>
        ${t2GroupsHtml}
      </section>

      <div class="tt-tech-arrow" aria-hidden="true">➔</div>

      <section class="tt-tech-col">
        <div class="tt-tech-col-head t3">👑 三階匯流終極地標（5×+ 奇觀）</div>
        <div class="tt-tech-list">${t3.map((b) => renderNodeCard(b, true)).join("")}</div>
      </section>
    </div>
  `;
}

// =========================================================================
// TAB 3: 原料與稅收總覽（Phase 1 保留並強化直達格線）
// =========================================================================
function renderOverviewTab(p, te, district, dState, evalRes) {
  const boostLeft = Math.max(0, DAILY_BOOST_ROUNDS - (te.dailyBoost?.used || 0));
  const t1Mats = (district.materials || []).filter((m) => m.tier === 1);
  const t2Mats = (district.materials || []).filter((m) => m.tier === 2);
  const bldById = getBuildingMap(district);

  const renderMatCard = (m) => {
    const qty = te.materials?.[m.id] || 0;
    const tip = m.encyclopediaConcept || "";
    return `
      <div class="tt-tp-mat-card ${qty > 0 ? "has-stock" : ""}" title="${esc(tip)}">
        <img src="${esc(m.sprite)}" class="tt-tp-sprite" alt="${esc(m.name)}" />
        <div class="tt-tp-mat-info">
          <strong>${esc(m.name)}</strong>
          <span class="tt-tp-mat-tier">${m.tier === 1 ? "一階原料・打字採集" : "二階產物・工坊合成"}</span>
          ${tip ? `<span class="tt-tp-mat-tip">${esc(tip)}</span>` : ""}
        </div>
        <span class="tt-tp-mat-qty">×${qty}</span>
      </div>
    `;
  };

  const placedList = Object.entries(dState.placed || {}).map(([k, cell]) => {
    const def = bldById[cell.buildingId];
    const res = evalRes.tileResults[k];
    if (!def || !res) return "";
    return `
      <div class="tt-tp-placed-row ${res.active ? "is-active" : "is-inactive"}">
        <img src="${esc(def.sprite)}" class="tt-tp-sprite-sm" alt="${esc(def.name)}" />
        <div class="tt-tp-placed-meta">
          <strong>${esc(def.name)} <span class="tt-tp-star">★Lv.${res.level}</span></strong>
          <span>${res.active ? `✅ 運作中・每回合稅收 +${res.tileCoins} 🪙（繁榮 +${res.tileProsperity}）` : `⚠️ ${esc(res.violations[0]?.message || "尚未滿足條件")}`}</span>
        </div>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-jump-cell="${esc(k)}">🗺️ 查看</button>
      </div>
    `;
  }).join("");

  return `
    <div class="tt-tp-banner ${boostLeft > 0 ? "is-golden" : ""}">
      <div class="tt-tp-banner-text">
        ${boostLeft > 0
          ? `<strong>🔥 每日黃金時段啟動中（剩 ${boostLeft} / ${DAILY_BOOST_ROUNDS} 局）</strong><br/>前往小鎮商店打字即可採集 <b>2 倍一階學科原料</b>，同時結算城鎮運作稅收 <b>+${evalRes.totalCoinsPerCycle} 🪙</b>！`
          : `<strong>🌿 自由打字採集中</strong><br/>今日雙倍時段已領完，仍可無限打字採集 1 倍原料，並於每次結算領取城鎮稅收 <b>+${evalRes.totalCoinsPerCycle} 🪙</b>！`}
      </div>
      <div class="tt-tp-banner-kpi">
        <span>累計結算</span>
        <strong>${te.stats?.taxCycles || 0} 回合</strong>
        <small>共收稅 ${te.stats?.totalTaxCoins || 0} 🪙</small>
      </div>
    </div>

    <div class="tt-tp-sec-head">✨ 功能強化建築反饋狀態（蓋好即自動強化打字體驗！）</div>
    <div class="tt-tp-mat-grid">
      ${(() => {
        const bf = getActiveBuffs(p);
        const findBuffName = (type, fallback) => (district.buildings || []).find((b) => b.buff?.type === type)?.name || fallback;
        const cards = [
          { icon: "🕰️", name: findBuffName("slow_timer", "紙雕鐘樓"), active: bf.slowTimer > 0, txt: bf.slowTimer > 0 ? `啟用中：限時挑戰倒數減緩 +${Math.round(bf.slowTimer * 100)}%` : "尚未建造（減緩委託／探險／吉古拉倒數）" },
          { icon: "⚒️", name: findBuffName("combo_material", "鐵匠工坊"), active: bf.comboMaterial > 0, txt: bf.comboMaterial > 0 ? `啟用中：3連擊以上額外多採原料（倍率 +${Math.round(bf.comboMaterial * 100)}%）` : "尚未建造（連擊達 3 以上多採學科原料）" },
          { icon: "📚", name: findBuffName("free_hint_charge", "智慧圖書館"), active: bf.freeHintEvery > 0, txt: bf.freeHintEvery > 0 ? `啟用中：充能進度 ${te.hintChargeProgress || 0}/${bf.freeHintEvery}（免費提示剩 ${te.freeHints || 0} 次）` : `尚未建造（每連對 5 題免費充能提示・目前剩 ${te.freeHints || 0} 次）` },
          { icon: "🏦", name: findBuffName("perfect_interest", "小鎮金庫銀行"), active: bf.perfectInterest > 0, txt: bf.perfectInterest > 0 ? `啟用中：零失誤結算稅收利息 +${Math.round(bf.perfectInterest * 100)}%` : "尚未建造（零失誤打字結算加發稅收利息）" },
        ];
        return cards.map((c) => `
          <div class="tt-tp-mat-card ${c.active ? "has-stock" : ""}">
            <span style="font-size:1.5rem;">${c.icon}</span>
            <div class="tt-tp-mat-info">
              <strong>${c.name}</strong>
              <span class="tt-tp-mat-tip">${c.txt}</span>
            </div>
            <span class="tt-badge">${c.active ? "已啟用" : "未建造"}</span>
          </div>
        `).join("");
      })()}
    </div>

    <div class="tt-tp-sec-head">🌱 一階學科原料庫存（走進商店打字採集）</div>
    <div class="tt-tp-mat-grid">${t1Mats.map(renderMatCard).join("")}</div>

    <div class="tt-tp-sec-head">⚙️ 二階合成產物庫存（運作中工坊自動產出）</div>
    <div class="tt-tp-mat-grid">${t2Mats.map(renderMatCard).join("")}</div>

    <div class="tt-tp-sec-head">🏘️ 城鎮運作產線明細（總倍率 ×${evalRes.globalYieldMult}）</div>
    <div class="tt-tp-placed-list">${placedList || '<p class="muted">尚未建造核心建築喔！</p>'}</div>
  `;
}

// =========================================================================
// TAB 4: 市集以物易物（Phase 1 防卡關）
// =========================================================================
function renderBarterTab(p, te, district) {
  const mats = district.materials || [];
  const t1Mats = mats.filter((m) => m.tier === 1);
  if (!mats.some((m) => m.id === _swapGiveId)) _swapGiveId = t1Mats[0]?.id || mats[0]?.id || "";
  if (!mats.some((m) => m.id === _swapGetId) || _swapGetId === _swapGiveId) {
    _swapGetId = t1Mats.find((m) => m.id !== _swapGiveId)?.id || mats.find((m) => m.id !== _swapGiveId)?.id || "";
  }
  const isAdmin = p.role === "admin";
  const giveDef = mats.find((m) => m.id === _swapGiveId);
  const getDef = mats.find((m) => m.id === _swapGetId);
  const swapRate = getBarterSwapRatio(giveDef, getDef);
  const getUnlocked = isMaterialUnlockedForBarter(p, district, getDef);

  const buyCards = mats.map((m) => {
    const qty = te.materials?.[m.id] || 0;
    const price = getBarterBuyPrice(m);
    const unlocked = isMaterialUnlockedForBarter(p, district, m);
    const canAfford = unlocked && (isAdmin || (p.coins || 0) >= price);
    const btnLabel = !unlocked
      ? "🔒 需先運作二階工坊"
      : (isAdmin ? "免費補料" : `🪙 ${price} 補 1 份`);
    return `
      <div class="tt-tp-barter-card ${unlocked ? "" : "is-locked"}">
        <img src="${esc(m.sprite)}" class="tt-tp-sprite" alt="${esc(m.name)}" />
        <div class="tt-tp-barter-info">
          <strong>${esc(m.name)}</strong>
          <small>庫存：${qty} 份｜${m.tier === 1 ? "一階原料" : "二階產物"}</small>
        </div>
        <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-buy-mat="${esc(m.id)}" ${canAfford ? "" : "disabled"}>
          ${btnLabel}
        </button>
      </div>
    `;
  }).join("");

  const optsGive = mats.map((m) => `<option value="${esc(m.id)}" ${m.id === _swapGiveId ? "selected" : ""}>${esc(m.name)}（庫存 ${te.materials?.[m.id] || 0}）</option>`).join("");
  const optsGet = mats.map((m) => {
    const lockTag = isMaterialUnlockedForBarter(p, district, m) ? "" : " 🔒";
    return `<option value="${esc(m.id)}" ${m.id === _swapGetId ? "selected" : ""}>${esc(m.name)}${lockTag}</option>`;
  }).join("");

  const swapPreview = (giveDef && getDef && giveDef.id !== getDef.id)
    ? (getUnlocked
      ? `交出 ${swapRate.giveQty} 份「${giveDef.name}」➔ 換 ${swapRate.getQty} 份「${getDef.name}」${swapRate.isDowngrade ? " ⚠️（注意：二階換一階）" : ""}`
      : `🔒 需先讓產出「${getDef.name}」的二階工坊運作後才可兌換`)
    : "請選擇兩種不同的原料";

  return `
    <div class="tt-tp-banner">
      <img src="assets/district_sprites/icon_barter.webp" class="tt-tp-sprite-md" alt="" />
      <div class="tt-tp-banner-text">
        <strong>🧺 市集以物易物（防卡關潤滑劑）</strong><br/>
        缺料時可用 <b>2 份多餘原料免金幣換 1 份缺料</b>，或用城鎮稅收金幣救急補料（二階產物需先讓對應工坊運作解鎖）。
      </div>
    </div>

    <div class="tt-tp-swap-box">
      <div class="tt-tp-sec-head" style="margin-top:0;">🔄 免金幣以物易物（同階 2 換 1｜一階換二階 5 換 1｜二階換一階 1 換 2）</div>
      <div class="tt-tp-swap-row">
        <label>交出：
          <select id="selBarterGive" class="tt-pop-select" data-tp-swap-give>${optsGive}</select>
        </label>
        <span class="tt-tp-swap-arrow">➔</span>
        <label>換取：
          <select id="selBarterGet" class="tt-pop-select" data-tp-swap-get>${optsGet}</select>
        </label>
        <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-do-swap ${getUnlocked && giveDef && getDef && giveDef.id !== getDef.id ? "" : "disabled"}>立即交換</button>
      </div>
      <div class="tt-tp-swap-preview ${swapRate.isDowngrade ? "is-warn" : ""}">${esc(swapPreview)}</div>
    </div>

    <div class="tt-tp-sec-head">🪙 金幣救急補料（目前持有 ${p.coins || 0} 🪙）</div>
    <div class="tt-tp-barter-grid">${buyCards}</div>
  `;
}

// =========================================================================
// TAB 5: 推土機搬遷與建築師提示（Phase 1 + 與 7×7 格線聯動高亮）
// =========================================================================
function renderToolsTab(p, te, district, dState, evalRes) {
  const bldById = getBuildingMap(district);
  const allBlds = district.buildings || [];
  if (!allBlds.some((b) => b.id === _hintTargetBldId)) {
    _hintTargetBldId = allBlds.find((b) => b.tier === 2)?.id || allBlds[0]?.id || "";
  }
  const isAdmin = p.role === "admin";
  const hintFeeLabel = te.freeHints > 0
    ? `免費使用（剩 ${te.freeHints} 次充能）`
    : (isAdmin ? "管理員免費提示" : `🪙 ${ARCHITECT_HINT_COINS} 取得最佳落點`);

  const emptySpots = [];
  const size = Number(district.gridSize || 7);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const k = cellKey(r, c);
      if (dState.unlockedCells?.[k] && !dState.placed?.[k]?.buildingId && getTerrainAt(district, r, c) !== "river") {
        emptySpots.push({ r, c, k, terrain: district.terrainMeta?.[getTerrainAt(district, r, c)]?.name || "平地" });
      }
    }
  }

  const placedRows = Object.entries(dState.placed || {}).map(([k, cell]) => {
    const def = bldById[cell.buildingId];
    const res = evalRes.tileResults[k];
    if (!def || !res) return "";
    const isPickingDest = _relocateFromKey === k;
    const isLastActive = res.active && evalRes.activeCount <= 1;
    return `
      <div class="tt-tp-tool-card ${isPickingDest ? "is-selected" : ""}">
        <img src="${esc(def.sprite)}" class="tt-tp-sprite-sm" alt="${esc(def.name)}" />
        <div class="tt-tp-tool-meta">
          <strong>${esc(def.name)} ★Lv.${res.level} <small>（第 ${res.r + 1} 列第 ${res.c + 1} 欄）</small></strong>
          <span>${res.active ? `✅ 運作中 (+${res.tileCoins}🪙)` : `⚠️ ${esc(res.violations[0]?.message || "停擺中")}`}</span>
        </div>
        <div class="tt-tp-tool-actions">
          <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-reloc-pick="${esc(k)}">
            ${isPickingDest ? "取消搬遷" : `🚜 搬遷 (${isAdmin ? "免費" : `${RELOCATE_FEE_COINS}🪙`})`}
          </button>
          <button type="button" class="tt-pill tt-btn tt-btn-sm tt-btn-danger-soft" data-tp-demolish="${esc(k)}" ${isLastActive ? 'disabled title="至少保留 1 棟運作建築以免稅收歸零"' : ""}>
            🧱 拆除退料 (${isAdmin ? "免費" : `${DEMOLISH_FEE_COINS}🪙`})
          </button>
        </div>
      </div>
      ${isPickingDest ? `
        <div class="tt-tp-reloc-targets">
          <span>請點選要搬去的新空地（保留 Lv.${res.level} 星級）：</span>
          <div class="tt-tp-spot-chips">
            ${emptySpots.map((sp) => `
              <button type="button" class="tt-tp-spot-chip" data-tp-reloc-to="${sp.r},${sp.c}">
                (${sp.r + 1},${sp.c + 1}) ${esc(sp.terrain)}
              </button>
            `).join("") || "<em>目前沒有空地，可先拆除或開墾迷霧土地</em>"}
          </div>
        </div>
      ` : ""}
    `;
  }).join("");

  return `
    <div class="tt-tp-hint-panel">
      <div class="tt-tp-banner" style="margin-bottom:8px;">
        <img src="assets/district_sprites/icon_architect.webp" class="tt-tp-sprite-md" alt="" />
        <div class="tt-tp-banner-text">
          <strong>🧭 建築師提示（零挫折落點建議）</strong><br/>
          不確定某棟建築要蓋在哪格最賺、或怎麼符合學科規則嗎？讓紙雕建築師直接幫你算出最佳落點，並在 7×7 格線上發光標記！
        </div>
      </div>
      <div class="tt-tp-swap-row">
        <select class="tt-pop-select" data-tp-hint-bld>
          ${allBlds.map((b) => `<option value="${esc(b.id)}" ${b.id === _hintTargetBldId ? "selected" : ""}>${tierZh(b.tier)} ${esc(b.name)}</option>`).join("")}
        </select>
        <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-ask-hint>${hintFeeLabel}</button>
      </div>
      ${_lastArchitectHint ? `
        <div class="tt-tp-hint-result" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
          <span>${esc(_lastArchitectHint.reason)}</span>
          ${_lastArchitectHint.key ? `<button type="button" class="tt-btn-primary tt-btn-sm" data-tp-jump-cell="${esc(_lastArchitectHint.key)}">🗺️ 前往格線查看發光位置</button>` : ""}
        </div>
      ` : ""}
    </div>

    <div class="tt-tp-sec-head" style="display:flex;align-items:center;gap:6px;">
      <img src="assets/district_sprites/icon_bulldozer.webp" style="width:24px;height:24px;" alt="" />
      <span>推土機搬遷與拆屋重蓋（搬遷保留星級・拆除退還 50% 原料）</span>
    </div>
    <div class="tt-tp-placed-list">${placedRows || '<p class="muted">目前還沒有建築可以調整喔！</p>'}</div>
  `;
}

// =========================================================================
// 事件委派與互動控制
// =========================================================================
function onModalChange(e) {
  if (_busy) return;
  if (e.target.matches("[data-tp-swap-give]")) {
    _swapGiveId = e.target.value;
    renderTownPlanner();
  } else if (e.target.matches("[data-tp-swap-get]")) {
    _swapGetId = e.target.value;
    renderTownPlanner();
  } else if (e.target.matches("[data-tp-hint-bld]")) {
    _hintTargetBldId = e.target.value;
    _lastArchitectHint = null;
    renderTownPlanner();
  }
}

async function performBuild(p, r, c, bldId) {
  _busy = true;
  try {
    const res = buildOnDistrictCell(p, r, c, bldId);
    if (!res.ok) {
      setPlannerFeedback(res.error, true);
      return;
    }
    _selectedCellKey = cellKey(r, c);
    _hintHighlightKey = "";
    _lastArchitectHint = null;
    await _ctx.saveProfile(p);
    _ctx.renderHud();
    _ctx.onTownMutated?.();
    const rewardNote = res.rewards?.length ? ` 🎉 獲得 ${res.rewards.join("、")}！` : "";
    if (res.tileRes?.active) {
      setPlannerFeedback(`✅ 已建成「${res.def.name}」並立刻運作（+${res.tileRes.tileCoins}🪙/回）！${rewardNote}`);
      _ctx.showToast?.(`🏗️ 建成「${res.def.name}」開始收稅！${rewardNote}`, 3400);
    } else {
      const vMsg = res.tileRes?.violations?.[0]?.message || "尚未滿足相鄰或地形條件";
      setPlannerFeedback(`⚠️ 已放下「${res.def.name}」，但目前停擺：${vMsg}（可補齊鄰居或搬遷！）`, true);
      _ctx.showToast?.(`⚠️ 「${res.def.name}」暫時停擺：${vMsg}`, 4200);
    }
    if (res.newTitles?.length) {
      setTimeout(() => _ctx.showToast?.(`🏷️ 解鎖新稱號：${res.newTitles.map((t) => `${t.icon}${t.name}`).join("、")}！`, 4200), 900);
    }
    renderTownPlanner();
  } finally {
    _busy = false;
  }
}

async function performRelocate(p, fromR, fromC, toR, toC) {
  _busy = true;
  try {
    const res = relocateDistrictBuilding(p, fromR, fromC, toR, toC);
    if (!res.ok) {
      setPlannerFeedback(res.error, true);
      return;
    }
    _relocateFromKey = "";
    _selectedCellKey = cellKey(toR, toC);
    _hintHighlightKey = "";
    _lastArchitectHint = null;
    await _ctx.saveProfile(p);
    _ctx.renderHud();
    _ctx.onTownMutated?.();
    const rewardNote = res.rewards?.length ? ` 🎉 獲得 ${res.rewards.join("、")}！` : "";
    setPlannerFeedback(res.tileRes?.active
      ? `🚜 搬遷成功並立刻運作（保留星級・+${res.tileRes.tileCoins}🪙/回）！${rewardNote}`
      : `🚜 搬遷成功（保留星級），目前提示：${res.tileRes?.violations?.[0]?.message || "請確認相鄰條件"}`);
    if (res.rewards?.length) _ctx.showToast?.(`🎉 搬遷啟動地標！獲得 ${res.rewards.join("、")}！`, 4200);
    renderTownPlanner();
  } finally {
    _busy = false;
  }
}

async function performHint(p, bldId, jumpToGrid = false, excludeKey = "") {
  _busy = true;
  try {
    const res = requestArchitectHint(p, bldId, excludeKey);
    if (!res.ok) {
      setPlannerFeedback(res.error, true);
      return;
    }
    _lastArchitectHint = res.hint;
    _hintHighlightKey = res.hint?.key || "";
    if (_hintHighlightKey) _selectedCellKey = _hintHighlightKey;
    if (jumpToGrid) _activeTab = "grid";
    await _ctx.saveProfile(p);
    _ctx.renderHud();
    setPlannerFeedback(`🧭 ${res.hint.reason}${res.usedFree ? "（使用免費充能！）" : ""}`);
    renderTownPlanner();
  } finally {
    _busy = false;
  }
}

async function onModalClick(e) {
  if (_busy) return;
  const modal = document.getElementById("townPlannerModal");
  if (e.target === modal) {
    closeTownPlannerModal();
    return;
  }
  const p = _ctx?.getProfile?.();
  if (!p) return;

  if (e.target.closest("[data-tp-retry-load]")) {
    _busy = true;
    try {
      await loadAllDistricts();
      renderTownPlanner();
    } finally {
      _busy = false;
    }
    return;
  }

  const tabBtn = e.target.closest("[data-tp-tab]");
  if (tabBtn) {
    const nextTab = tabBtn.dataset.tpTab;
    if (_activeTab === "events" && nextTab !== "events") stopRetentionTimers();
    if (_activeTab === "arena" && nextTab !== "arena") stopArenaTransientState();
    _activeTab = nextTab;
    setPlannerFeedback("");
    renderTownPlanner();
    return;
  }

  const jumpCellBtn = e.target.closest("[data-tp-jump-cell]");
  if (jumpCellBtn) {
    _selectedCellKey = jumpCellBtn.dataset.tpJumpCell;
    _activeTab = "grid";
    renderTownPlanner();
    return;
  }

  if (e.target.closest("[data-tp-cancel-mode]")) {
    _relocateFromKey = "";
    _selectedBuildId = "";
    setPlannerFeedback("");
    renderTownPlanner();
    return;
  }

  const walk3dBtn = e.target.closest("[data-tp-walk-3d]");
  if (walk3dBtn) {
    const targetDid = walk3dBtn.dataset.tpWalk3d;
    closeTownPlannerModal();
    _ctx?.enterDistrict3DView?.(targetDid);
    return;
  }

  const filterBtn = e.target.closest("[data-tp-bp-filter]");
  if (filterBtn) {
    _bpTierFilter = filterBtn.dataset.tpBpFilter || "all";
    renderTownPlanner();
    return;
  }

  const selAndGridBtn = e.target.closest("[data-tp-select-and-grid]");
  if (selAndGridBtn) {
    const id = selAndGridBtn.dataset.tpSelectAndGrid;
    const { district, dState } = getActiveDistrictAndState(p);
    const def = getBuildingMap(district)[id];
    if (!def) return;
    const isAdmin = p.role === "admin";
    const chk = checkBuildingUnlocked(p, district, def);
    if (!isAdmin && !chk.unlocked) {
      setPlannerFeedback(`🔒 尚未解鎖！請先讓前置建築運作：${chk.missing.join("、")}`, true);
      return;
    }
    if (def.maxPerDistrict && countPlacedById(dState, def.id) >= def.maxPerDistrict) {
      setPlannerFeedback(`「${def.name}」在每個分鎮限蓋 ${def.maxPerDistrict} 座喔！`, true);
      return;
    }
    _selectedBuildId = id;
    _relocateFromKey = "";
    _activeTab = "grid";
    setPlannerFeedback(`📐 已選取「${def.name}」藍圖！點選 ✨ 綠框空地即可直接建造，點橘框可先查看缺少條件！`);
    renderTownPlanner();
    return;
  }

  const pickBpBtn = e.target.closest("[data-tp-pick-bp]");
  if (pickBpBtn) {
    const id = pickBpBtn.dataset.tpPickBp;
    const { district, dState } = getActiveDistrictAndState(p);
    const def = getBuildingMap(district)[id];
    if (!def) return;
    const isAdmin = p.role === "admin";
    const chk = checkBuildingUnlocked(p, district, def);
    if (!isAdmin && !chk.unlocked) {
      _activeTab = "techtree";
      setPlannerFeedback(`🔒 「${def.name}」尚未解鎖，請先運作：${chk.missing.join("、")}`);
      renderTownPlanner();
      return;
    }
    if (def.maxPerDistrict && countPlacedById(dState, def.id) >= def.maxPerDistrict) {
      setPlannerFeedback(`「${def.name}」在每個分鎮限蓋 ${def.maxPerDistrict} 座喔！`, true);
      return;
    }
    _selectedBuildId = _selectedBuildId === id ? "" : id;
    _relocateFromKey = "";
    setPlannerFeedback(_selectedBuildId ? `📐 已選取「${def.name}」藍圖！點選格線上的 ✨ 綠框空地即可建造！` : "");
    renderTownPlanner();
    return;
  }

  const gridRelocBtn = e.target.closest("[data-tp-grid-reloc]");
  if (gridRelocBtn) {
    const srcKey = gridRelocBtn.dataset.tpGridReloc;
    const { dState } = getActiveDistrictAndState(p);
    if (!dState?.placed?.[srcKey]?.buildingId) {
      setPlannerFeedback("這格目前沒有建築可以搬遷喔！", true);
      renderTownPlanner();
      return;
    }
    _relocateFromKey = srcKey;
    _selectedBuildId = "";
    setPlannerFeedback("🚜 請直接點選 7×7 格線上任一已開墾空地放下建築（保留星級）！");
    renderTownPlanner();
    return;
  }

  // 7×7 格線點擊
  const cellBtn = e.target.closest("[data-tp-cell]");
  if (cellBtn) {
    const [r, c] = cellBtn.dataset.tpCell.split(",").map(Number);
    if (!Number.isInteger(r) || !Number.isInteger(c)) return;
    const k = cellKey(r, c);
    const { district, dState } = getActiveDistrictAndState(p);
    if (!district || !dState) return;
    const unlocked = Boolean(dState.unlockedCells?.[k]);
    const terrain = getTerrainAt(district, r, c);
    const hasPlaced = Boolean(dState.placed?.[k]?.buildingId);

    // 1) 若正在格線搬遷模式且點到已開墾空地 → 先驗活來源格再搬遷！
    if (_relocateFromKey && unlocked && !hasPlaced && terrain !== "river") {
      if (!dState.placed?.[_relocateFromKey]?.buildingId) {
        _relocateFromKey = "";
        _selectedCellKey = k;
        renderTownPlanner();
        return;
      }
      const [fr, fc] = _relocateFromKey.split(",").map(Number);
      await performRelocate(p, fr, fc, r, c);
      return;
    }
    // 2) 若已選取藍圖且點到已開墾空地：綠框（立刻合規）一鍵建造；非綠框先選取讓學生看懂為何停擺再確認！
    if (_selectedBuildId && unlocked && !hasPlaced && terrain !== "river") {
      const chk = previewPlacementRuleCheck(district, dState.placed, r, c, _selectedBuildId, dState.unlockedCells);
      if (chk.ok) {
        await performBuild(p, r, c, _selectedBuildId);
        return;
      }
      _selectedCellKey = k;
      setPlannerFeedback(`⚠️ 此格尚未滿足規則：${chk.violations[0]?.message || ""}（可在檢視器確認是否先放下，或改點 ✨ 綠框格！）`, true);
      renderTownPlanner();
      return;
    }
    // 3) 否則選取該格顯示檢視器（含迷霧開墾卡／白話錯誤詳情卡）
    _selectedCellKey = k;
    renderTownPlanner();
    if (window.innerWidth <= 860) {
      setTimeout(() => {
        document.querySelector("#townPlannerModal .tt-tp-inspector")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 20);
    }
    return;
  }

  const buildHereBtn = e.target.closest("[data-tp-build-here]");
  if (buildHereBtn && _selectedBuildId) {
    const [r, c] = buildHereBtn.dataset.tpBuildHere.split(",").map(Number);
    if (!Number.isInteger(r) || !Number.isInteger(c)) return;
    await performBuild(p, r, c, _selectedBuildId);
    return;
  }

  const fogBtn = e.target.closest("[data-tp-unlock-fog]");
  if (fogBtn) {
    const [r, c] = fogBtn.dataset.tpUnlockFog.split(",").map(Number);
    if (!Number.isInteger(r) || !Number.isInteger(c)) return;
    _busy = true;
    try {
      const res = unlockFogCell(p, r, c);
      if (!res.ok) {
        setPlannerFeedback(res.error, true);
        return;
      }
      _selectedCellKey = cellKey(r, c);
      await _ctx.saveProfile(p);
      _ctx.renderHud();
      _ctx.onTownMutated?.();
      const rareTxt = res.tMeta?.rare ? `✨ 發現稀有地形「${res.tMeta.icon} ${res.tMeta.name}」— ${res.tMeta.desc}` : `發現「${res.tMeta?.icon || "🌿"} ${res.tMeta?.name || "平地"}」`;
      const rewardNote = res.rewards?.length ? ` 🎉 順帶啟動獲得 ${res.rewards.join("、")}！` : "";
      setPlannerFeedback(`🌫️ 開墾成功！${rareTxt}${rewardNote}`);
      _ctx.showToast?.(`🌫️ 土地開墾成功！${rareTxt}${rewardNote}`, 3800);
      renderTownPlanner();
    } finally {
      _busy = false;
    }
    return;
  }

  const gridHintBtn = e.target.closest("[data-tp-grid-hint]");
  if (gridHintBtn) {
    await performHint(p, gridHintBtn.dataset.tpGridHint, true, gridHintBtn.dataset.tpHintExclude || "");
    return;
  }

  const buyBtn = e.target.closest("[data-tp-buy-mat]");
  if (buyBtn) {
    _busy = true;
    try {
      const res = barterBuyMaterial(p, buyBtn.dataset.tpBuyMat);
      if (!res.ok) {
        setPlannerFeedback(res.error, true);
        return;
      }
      await _ctx.saveProfile(p);
      _ctx.renderHud();
      setPlannerFeedback(`✅ 市集補料成功！獲得「${res.mat.name}」×1${res.price > 0 ? `（-${res.price} 🪙）` : "（管理員免費）"}`);
      renderTownPlanner();
    } finally {
      _busy = false;
    }
    return;
  }

  if (e.target.closest("[data-tp-do-swap]")) {
    _busy = true;
    try {
      const res = barterSwapMaterials(p, _swapGiveId, _swapGetId);
      if (!res.ok) {
        setPlannerFeedback(res.error, true);
        return;
      }
      await _ctx.saveProfile(p);
      _ctx.renderHud();
      setPlannerFeedback(`🔄 以物易物成功！用 ${res.giveQty} 份「${res.giveDef.name}」換到 ${res.getQty} 份「${res.getDef.name}」！`);
      renderTownPlanner();
    } finally {
      _busy = false;
    }
    return;
  }

  const relocPick = e.target.closest("[data-tp-reloc-pick]");
  if (relocPick) {
    const k = relocPick.dataset.tpRelocPick;
    _relocateFromKey = _relocateFromKey === k ? "" : k;
    renderTownPlanner();
    return;
  }

  const relocTo = e.target.closest("[data-tp-reloc-to]");
  if (relocTo && _relocateFromKey) {
    const [fr, fc] = _relocateFromKey.split(",").map(Number);
    const [tr, tc] = relocTo.dataset.tpRelocTo.split(",").map(Number);
    await performRelocate(p, fr, fc, tr, tc);
    return;
  }

  const demBtn = e.target.closest("[data-tp-demolish]");
  if (demBtn) {
    const [r, c] = demBtn.dataset.tpDemolish.split(",").map(Number);
    _busy = true;
    try {
      const confirmed = typeof window.ttConfirm === "function"
        ? await window.ttConfirm(`確定要花 ${p.role === "admin" ? "0" : DEMOLISH_FEE_COINS} 🪙 拆除這棟建築並退還 50% 原料嗎？`, {
            title: "推土機拆除確認",
            okText: "確定拆除",
            cancelText: "先不要",
            danger: true,
          })
        : true;
      if (!confirmed || !isTownPlannerOpen()) return;
      const res = demolishDistrictBuilding(p, r, c);
      if (!res.ok) {
        setPlannerFeedback(res.error, true);
        return;
      }
      _relocateFromKey = "";
      _hintHighlightKey = "";
      _lastArchitectHint = null;
      await _ctx.saveProfile(p);
      _ctx.renderHud();
      _ctx.onTownMutated?.();
      const rewardNote = res.rewards?.length ? ` 🎉 順帶啟動獲得 ${res.rewards.join("、")}！` : "";
      setPlannerFeedback(`🧱 已拆除「${res.def?.name || "建築"}」，退還原料：${res.refunded.join("、") || "無"}！${rewardNote}`);
      if (res.rewards?.length) _ctx.showToast?.(`🎉 清除阻擋後地標啟動！獲得 ${res.rewards.join("、")}！`, 4000);
      renderTownPlanner();
    } finally {
      _busy = false;
    }
    return;
  }

  const upStarBtn = e.target.closest("[data-tp-upgrade-star]");
  if (upStarBtn) {
    const [r, c] = upStarBtn.dataset.tpUpgradeStar.split(",").map(Number);
    if (!Number.isInteger(r) || !Number.isInteger(c)) return;
    _busy = true;
    try {
      const res = upgradeBuildingStar(p, r, c);
      if (!res.ok) {
        setPlannerFeedback(res.error, true);
        return;
      }
      await _ctx.saveProfile(p);
      _ctx.renderHud();
      _ctx.onTownMutated?.();
      const tNote = res.newTitles?.length ? ` 🏷️ 解鎖新稱號：${res.newTitles.map((t) => `${t.icon}${t.name}`).join("、")}！` : "";
      setPlannerFeedback(`⭐ 升星成功！「${res.def.name}」已升級為 ★Lv.${res.level}！${tNote}`);
      _ctx.showToast?.(`⭐ 「${res.def.name}」升至 Lv.${res.level}！稅收與繁榮度大幅提升！`, 3400);
      renderTownPlanner();
    } finally {
      _busy = false;
    }
    return;
  }

  if (e.target.closest("[data-tp-ask-hint]")) {
    await performHint(p, _hintTargetBldId, false);
    return;
  }

  // Phase 4（世界地圖、知識競技場）與 Phase 3（商船、委託、探險、季節商店、圖鑑、稱號、名片）委派
  _busy = true;
  try {
    const handledWorldArena = await handleWorldArenaClick(e.target, p);
    if (handledWorldArena) return;
    const handled = await handleRetentionClick(e, p);
    if (handled) return;
  } finally {
    _busy = false;
  }
}
