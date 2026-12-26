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
  clearDynamicRichTips,
  setDynamicRichTip,
  renderTipBtn,
  hideRichTooltip,
} from "./rich_tooltip.js";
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
  hideRichTooltip();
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
  btn.innerHTML = `📊 城鎮中心 <span class="tt-tp-hud-tax">+${tax}🪙/回</span>${boostTag}`;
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
  hideRichTooltip();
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
  clearDynamicRichTips("tp_");
  setDynamicRichTip("tp_hub_guide", {
    icon: "🏗️",
    title: `${district.districtName}・玩法重點`,
    badge: "3 步驟",
    sections: [
      { label: "① 打字採集原料", items: ["到主小鎮商店、農田或競技場打字，穩定獲得學科原料"] },
      { label: "② 依規則建城收稅", items: ["在格線點選建築放置；符合規則即自動運作並於每次打字收稅"] },
      { label: "③ 擴張與升星", items: ["累積繁榮度開墾外圍迷霧、升星奇觀，並解鎖英語港與數學城"] },
    ],
    footer: district.districtSubtitle ? `✨ 本鎮特色：${district.districtSubtitle}` : "",
  });
  if (titleEl) {
    titleEl.innerHTML = `<img src="${esc(district.emblemSprite || "assets/district_sprites/world_eco.webp")}" class="tt-tp-title-ico" alt="" /> ${esc(district.districtName)} ${renderTipBtn("tp_hub_guide", { label: "知識城鎮玩法說明", compact: true })}`;
  }

  const unlockedLandCount = Object.keys(dState.unlockedCells || {}).length;
  const totalLandCount = size * size;
  const boostLeft = Math.max(0, DAILY_BOOST_ROUNDS - (te.dailyBoost?.used || 0));
  const summaryEl = document.getElementById("townPlannerSummary");
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">💰 每回稅收</span>
        <strong>+${evalRes.totalCoinsPerCycle} 🪙${evalRes.globalYieldMult > 1 ? ` <small>(×${evalRes.globalYieldMult})</small>` : ""}</strong>
      </div>
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">🏘️ 運作建築</span>
        <strong>${evalRes.activeCount} 棟${evalRes.inactiveCount > 0 ? ` <em class="is-warn">(${evalRes.inactiveCount}⚠️)</em>` : ""}</strong>
      </div>
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">✨ 繁榮 / 土地</span>
        <strong>${getTotalEmpireProsperity(p)} <small>(${unlockedLandCount}/${totalLandCount})</small></strong>
      </div>
      <div class="tt-tp-stat ${boostLeft > 0 ? "is-boost" : ""}">
        <span class="tt-tp-stat-lbl">🔥 雙倍原料</span>
        <strong>${boostLeft > 0 ? `剩 ${boostLeft}/${DAILY_BOOST_ROUNDS} 局` : "今日已用完 (1×)"}</strong>
      </div>
    `;
  }

  const tabsEl = document.getElementById("townPlannerTabs");
  const tabs = [
    { id: "grid", label: `🗺️ 俯視圖${evalRes.inactiveCount > 0 ? ` (${evalRes.inactiveCount}⚠️)` : ""}` },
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

const GRID_COL_LETTERS = ["A", "B", "C", "D", "E", "F", "G"];
function fmtCoord(district, r, c) {
  if (district?.districtId === "math_geometry_v1") {
    return `${GRID_COL_LETTERS[c] || c + 1}${r + 1} (${r + 1},${c + 1})`;
  }
  return `(${r + 1},${c + 1})`;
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

  // 頂部精簡原料庫存列（支援手機／平板直接點一下開啟結構化小知識彈窗！）
  const matsStrip = (district.materials || []).map((m) => {
    const qty = te.materials?.[m.id] || 0;
    const tipId = setDynamicRichTip(`tp_mat_${m.id}`, {
      icon: m.tier === 1 ? "🌱" : "⚙️",
      title: m.name,
      badge: m.tier === 1 ? "一階原料" : "二階產物",
      kv: [
        { k: "目前庫存", v: `${qty} 份` },
        { k: "取得方式", v: m.tier === 1 ? "商店／競技場打字" : "二階工坊產出" },
      ],
      sections: m.encyclopediaConcept ? [{ label: "📘 學科小知識", text: m.encyclopediaConcept }] : [],
    });
    return `
      <button type="button" class="tt-tp-mini-mat ${qty > 0 ? "has-stock" : ""}" data-tt-tip="${tipId}" aria-label="查看 ${esc(m.name)} 說明（庫存 ${qty}）" aria-expanded="false" aria-controls="richTooltipPopover">
        <img src="${esc(m.sprite)}" alt="${esc(m.name)}" />
        <span>${esc(m.name)}</span>
        <b>×${qty}</b>
      </button>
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

  // 精簡模式標題列（詳細規則與操作全移入結構化 ? 彈窗！）
  setDynamicRichTip("tp_grid_guide", {
    icon: "🗺️",
    title: "7×7 城鎮規劃操作",
    sections: [
      { label: "🏗️ 建造步驟", items: ["1. 先從下方「建築藍圖」點選想蓋的建築", "2. 格線會亮起 ✨ 綠框（立即可運作）與橘框（待補鄰居）", "3. 點空地立刻建造並同步顯示在 3D 城鎮中"] },
      { label: "🌫️ 外圍迷霧", items: ["點緊鄰已開發格的迷霧可開墾，有機會發現稀有加成地形"] },
    ],
  });
  setDynamicRichTip("tp_terrain_guide", {
    icon: "⛰️",
    title: "本鎮地形與加成",
    sections: [
      {
        label: "📍 地形效果",
        items: ["plain", "river", "highland", "coast", "mineral"].map((tk) => {
          const tm = district.terrainMeta?.[tk];
          if (!tm) return "";
          const bonus = tk === "mineral" ? "（稅收 +25%）" : (tk === "coast" ? "（繁榮 +20%）" : "");
          return `${tm.icon} ${tm.name}${bonus}：${tm.desc || "可建造地塊"}`;
        }).filter(Boolean),
      },
    ],
  });

  const selTileRes = _selectedCellKey ? evalRes.tileResults?.[_selectedCellKey] : null;
  const selBldDef = selTileRes ? bldById[selTileRes.buildingId] : null;
  let modeBannerHtml = "";
  if (relocDef) {
    modeBannerHtml = `
      <div class="tt-tp-mode-bar is-reloc">
        <span>🚜 <b>搬遷中：${esc(relocDef.name)} ★Lv.${relocCell.level || 1}</b> · ${validSpotCount > 0 ? `✨ ${validSpotCount} 格可運作` : "⚠️ 無立即運作格"}</span>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-cancel-mode>取消</button>
      </div>
    `;
  } else if (armedDef) {
    setDynamicRichTip("tp_armed_rule", {
      icon: "📐",
      title: `${armedDef.name}・建造規則`,
      badge: tierZh(armedDef.tier),
      kv: [
        { k: "每回稅收", v: `+${armedDef.activeOutput?.coinsPerCycle || 0} 🪙` },
        { k: "繁榮度", v: `+${armedDef.activeOutput?.prosperityScore || 0}` },
      ],
      sections: [
        { label: "📌 運作條件", items: (armedDef.rules?.length ? armedDef.rules.map((rl) => `${rl.icon || "•"} ${rl.failMessage}`) : ["無特殊空間限制，蓋在非溪流空地即運作"]) },
        { label: "✨ 綠框與橘框", items: ["綠框：蓋下立刻運作收稅", "橘框：可先建造，之後再補齊相鄰建築"] },
      ],
    });
    modeBannerHtml = `
      <div class="tt-tp-mode-bar is-build">
        <span class="tt-sec-head-left">📐 <b>建造：${esc(armedDef.name)}</b> · ${validSpotCount > 0 ? `<em class="is-ok">✨ ${validSpotCount} 格合規</em>` : `<em class="is-warn-txt">⚠️ 尚無合規空地</em>`} ${renderTipBtn("tp_armed_rule", { label: "查看建造規則", compact: true })}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-grid-hint="${esc(armedDef.id)}">🧭 找最佳格 (${te.freeHints > 0 ? `免×${te.freeHints}` : (isAdmin ? "免費" : `${ARCHITECT_HINT_COINS}🪙`)})</button>
          <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-cancel-mode>取消</button>
        </div>
      </div>
    `;
  } else if (selBldDef && selTileRes && !selTileRes.active) {
    setDynamicRichTip("tp_sel_alert", {
      icon: "⚠️",
      title: `${selBldDef.name}・停擺原因`,
      badge: "稅收 0 🪙",
      sections: [
        { label: "📌 尚缺條件", tone: "warn", items: (selTileRes.violations || []).map((v) => `${v.icon || "•"} ${v.message}`) },
        { label: "💡 解決方式", items: ["點「🧭 找落點」查看推薦位置，再用「🚜 搬遷」移動（保留星級）"] },
      ],
    });
    modeBannerHtml = `
      <div class="tt-tp-mode-bar is-alert">
        <span class="tt-sec-head-left">⚠️ <b>${esc(selBldDef.name)} 停擺</b> ${renderTipBtn("tp_sel_alert", { label: "查看停擺原因", compact: true })}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-grid-hint="${esc(selBldDef.id)}" data-tp-hint-exclude="${esc(_selectedCellKey)}">🧭 找落點</button>
          <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-grid-reloc="${esc(_selectedCellKey)}">🚜 搬遷</button>
        </div>
      </div>
    `;
  } else {
    modeBannerHtml = `
      <div class="tt-tp-mode-bar">
        <span class="tt-sec-head-left">🗺️ <b>7×7 城鎮藍圖</b> ${renderTipBtn("tp_grid_guide", { label: "城鎮規劃教學", compact: true })}</span>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-tab="techtree">🌳 科技樹</button>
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
    const prodName = b.activeOutput?.producesMaterial ? (getMaterialDef(b.activeOutput.producesMaterial.id)?.name || "") : "";
    const bpTipId = setDynamicRichTip(`tp_bp_${b.id}`, {
      icon: b.tier === 3 ? "👑" : "📐",
      title: b.name,
      badge: tierZh(b.tier),
      kv: [
        { k: "每回稅收", v: `+${b.activeOutput?.coinsPerCycle || 0} 🪙` },
        { k: "繁榮度", v: `+${b.activeOutput?.prosperityScore || 0}` },
      ],
      sections: [
        { label: "📌 運作規則", items: b.rules?.length ? b.rules.map((rl) => `${rl.icon || "•"} ${rl.failMessage}`) : ["無特殊空間限制・非溪流空地即運作"] },
        ...(!unlocked && chk.missing?.length ? [{ label: "🔒 解鎖前置", tone: "warn", items: chk.missing.map((m) => `需先運作：${m}`) }] : []),
        ...((prodName || b.buff || b.desc) ? [{
          label: "✨ 效果與介紹",
          items: [prodName ? `自動產出：${prodName}` : "", b.buff ? `強化效果：${b.buff.label}` : "", b.desc || ""].filter(Boolean),
        }] : []),
      ],
    });
    return `
      <div class="tt-tp-bp-slot">
        <button type="button"
          class="tt-tp-bp-card ${isArmed ? "is-armed" : ""} ${!unlocked ? "is-locked" : ""} ${capped ? "is-capped" : ""}"
          data-tp-pick-bp="${esc(b.id)}"
          data-tp-bp-unlocked="${unlocked ? "1" : "0"}"
          data-tp-bp-capped="${capped ? "1" : "0"}"
          aria-disabled="${capped ? "true" : "false"}">
          <div class="tt-tp-bp-head">
            <img src="${esc(b.sprite)}" class="tt-tp-bp-ico ${!unlocked ? "tt-tech-silhouette" : ""}" alt="${esc(b.name)}" />
            <div class="tt-tp-bp-meta" style="padding-right:24px;">
              <strong><span class="tt-tp-tier-tag t${b.tier}">${tierZh(b.tier)}</span> ${esc(b.name)}</strong>
              <small>${capped ? `上限 (${placedCnt}/${b.maxPerDistrict})` : (!unlocked ? `🔒 需運作：${esc(chk.missing.join("、"))}` : `+${b.activeOutput?.coinsPerCycle || 0}🪙${prodName ? `・產${esc(prodName)}` : ""}`)}</small>
            </div>
          </div>
          <div class="tt-tp-bp-costs">${isTier3Locked ? `<span class="tt-tp-cost-chip is-mystery">✨ 點我看科技樹剪影</span>` : costHtml}</div>
        </button>
        ${renderTipBtn(bpTipId, { label: `查看 ${b.name} 規則與說明`, compact: true, extraClass: "tt-tp-bp-tip" })}
      </div>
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
            return `<span>${esc(tm.icon)}${esc(tm.name)}</span>`;
          }).join("")}
          <span>🌫️迷霧</span>
          ${renderTipBtn("tp_terrain_guide", { label: "地形加成說明", compact: true })}
        </div>
      </div>

      <div class="tt-tp-side">
        ${inspectorHtml}
      </div>
    </div>

    <div class="tt-tp-bp-dock">
      <div class="tt-tp-bp-dock-head">
        <span class="tt-tp-sec-head tt-sec-head-left" style="margin:0;">📐 建築藍圖 ${renderTipBtn("tp_grid_guide", { label: "建造操作說明", compact: true })}</span>
        <div class="tt-tp-filter-row">
          ${[
            ["all", "全部"],
            ["1", "一階"],
            ["2", "二階"],
            ["3", "三階奇觀"],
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
    setDynamicRichTip("tp_insp_fog", {
      icon: "🌫️",
      title: `迷霧地塊 ${fmtCoord(district, r, c)}`,
      badge: tMeta.rare ? `稀有・${tMeta.name}` : "可開墾擴張",
      sections: [
        {
          label: "🗺️ 探索說明",
          items: [
            tMeta.rare ? `${tMeta.icon} ${tMeta.name}：${tMeta.desc}` : "開墾外圍迷霧有機會發現海岸（繁榮+20%）、高地、礦脈（稅收+25%）",
            "須從已開發土地的上下左右相鄰格逐步向外擴張",
          ],
        },
      ],
    });
    return `
      <div class="tt-tp-inspector is-fog-card">
        <div class="tt-tp-insp-head">
          <img src="assets/district_sprites/icon_fog.webp" class="tt-tp-sprite-md" alt="迷霧土地" />
          <div style="flex:1;min-width:0;">
            <strong class="tt-sec-head-left">🌫️ 迷霧 ${fmtCoord(district, r, c)} ${renderTipBtn("tp_insp_fog", { label: "迷霧開墾說明", compact: true })}</strong>
            <div class="tt-tp-insp-sub">${tMeta.rare ? `✨ 稀有「${esc(tMeta.icon)} ${esc(tMeta.name)}」` : (unlockable ? "相鄰可開墾" : "🔒 需先開相鄰格")}</div>
          </div>
        </div>
        <div class="tt-tp-insp-costs">
          <span class="tt-tp-cost-chip ${hasCoins ? "is-ok" : "is-lack"}">🪙 ${isAdmin ? "0" : fogCost.coins}</span>
          ${matCostHtml}
        </div>
        ${unlockable
          ? `<button type="button" class="tt-btn-primary tt-btn-sm" style="width:100%;" data-tp-unlock-fog="${r},${c}" ${canBuy ? "" : "disabled"}>
              ${canBuy ? "🌫️ 開墾土地" : (!hasCoins ? `金幣不足 (${fogCost.coins}🪙)` : "原料不足")}
            </button>`
          : `<button type="button" class="tt-pill tt-btn tt-btn-sm" style="width:100%;" disabled>🔒 需先開墾相鄰地塊</button>`}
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

      const bldSections = [];
      if (!tileRes.active && tileRes.violations?.length) {
        bldSections.push({
          label: "⚠️ 停擺原因",
          tone: "warn",
          items: tileRes.violations.map((v) => `${v.icon || "•"} ${v.message}`),
        });
      }
      bldSections.push({
        label: "📌 運作規則",
        items: def.rules?.length ? def.rules.map((rl) => `${rl.icon || "•"} ${rl.failMessage}`) : ["無空間限制・非溪流空地即運作"],
      });
      const bonusLines = [];
      if (prodDef) bonusLines.push(`每回產出「${prodDef.name}」×${Math.max(1, Math.round(Number(def.activeOutput.producesMaterial.amount || 1) * (tileRes.level >= 4 ? 2 : 1)))}（Lv.4 起產量翻倍）`);
      if (def.buff) bonusLines.push(`強化效果：${def.buff.label}`);
      if (def.activeOutput?.yieldMultiplier > 1) bonusLines.push(`全鎮稅收總倍率 ×${def.activeOutput.yieldMultiplier}`);
      if (def.desc) bonusLines.push(def.desc);
      if (bonusLines.length) bldSections.push({ label: "✨ 效果與介紹", items: bonusLines });

      setDynamicRichTip("tp_insp_bld", {
        icon: "🏗️",
        title: `${def.name} ★Lv.${tileRes.level}`,
        badge: tileRes.active ? "運作中" : "停擺中",
        kv: [
          { k: "每回稅收", v: tileRes.active ? `+${tileRes.tileCoins} 🪙` : "0 🪙" },
          { k: "繁榮度", v: tileRes.active ? `+${tileRes.tileProsperity}` : "0" },
          { k: "星級倍率", v: `×${tileRes.starMult}` },
          { k: "相鄰 / 地形", v: `×${tileRes.spatialMult}${terrBonusNote}` },
        ],
        sections: bldSections,
      });

      return `
        <div class="tt-tp-inspector ${tileRes.active ? "is-ok-card" : "is-warn-card"}">
          <div class="tt-tp-insp-head">
            <img src="${esc(def.sprite)}" class="tt-tp-sprite-md" alt="${esc(def.name)}" />
            <div style="flex:1;min-width:0;">
              <strong class="tt-sec-head-left">${esc(def.name)} <span class="tt-tp-star">${starsStr}</span> ${renderTipBtn("tp_insp_bld", { label: "查看建築詳情與規則", compact: true })}</strong>
              <div class="tt-tp-insp-sub">Lv.${tileRes.level}/${maxLv} · ${fmtCoord(district, r, c)} · ${esc(tMeta.icon)}${esc(tMeta.name)}</div>
            </div>
          </div>

          ${tileRes.active
            ? `<div class="tt-tp-ok-box">
                ✅ <b>+${tileRes.tileCoins} 🪙/回</b> · ✨ 繁榮 +${tileRes.tileProsperity}${prodDef ? ` · ⚙️ ${esc(prodDef.name)}` : ""}${def.activeOutput?.yieldMultiplier > 1 ? ` · 👑×${def.activeOutput.yieldMultiplier}` : ""}
              </div>`
            : `<div class="tt-tp-err-box">
                <div class="tt-tp-err-title">⚠️ 停擺中（0 🪙）</div>
                ${violationsHtml}
              </div>`}

          ${tileRes.active && canUpgrade ? `
            <div class="tt-tp-upgrade-box">
              <div class="tt-tp-up-head">
                <strong>⬆️ 升星 Lv.${tileRes.level}➔${upCost.nextLv}</strong>
                <span>×${tileRes.starMult}➔<b>×${nextStarMult}</b></span>
              </div>
              <div class="tt-tp-insp-costs">
                <span class="tt-tp-cost-chip ${upHasCoins ? "is-ok" : "is-lack"}">🪙 ${isAdmin ? "0" : upCost.coins}</span>
                ${renderCostChipsHtml(upCost.mats, te, isAdmin)}
              </div>
              <button type="button" class="tt-btn-primary tt-btn-sm" style="width:100%;" data-tp-upgrade-star="${r},${c}" ${upHasCoins && upHasMats ? "" : "disabled"}>
                ${upHasCoins && upHasMats ? `⭐ 升星至 Lv.${upCost.nextLv}` : "金幣或原料不足"}
              </button>
            </div>
          ` : (tileRes.active ? `<div class="tt-tp-max-star-badge">👑 已達滿星 Lv.${maxLv}</div>` : "")}

          <div class="tt-tp-insp-actions">
            ${!tileRes.active ? `<button type="button" class="tt-btn-primary tt-btn-sm" data-tp-grid-hint="${esc(def.id)}" data-tp-hint-exclude="${esc(k)}">🧭 找落點 (${te.freeHints > 0 ? `免×${te.freeHints}` : (isAdmin ? "免費" : `${ARCHITECT_HINT_COINS}🪙`)})</button>` : ""}
            <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-grid-reloc="${esc(k)}">🚜 搬遷 (${isAdmin ? "免費" : `${RELOCATE_FEE_COINS}🪙`})</button>
            <button type="button" class="tt-pill tt-btn tt-btn-sm tt-btn-danger-soft" data-tp-demolish="${esc(k)}" ${isLastActive ? 'disabled title="至少保留 1 棟運作建築"' : ""}>🧱 拆除 (${isAdmin ? "免費" : `${DEMOLISH_FEE_COINS}🪙`})</button>
          </div>
        </div>
      `;
    }
  }

  // 狀態 C：已開墾空地（含溪流）
  const isRiver = terrain === "river";
  setDynamicRichTip("tp_insp_empty", {
    icon: tMeta.icon || "🌿",
    title: `${tMeta.name} ${fmtCoord(district, r, c)}`,
    badge: isRiver ? "自然水系" : (tMeta.rare ? "稀有地形" : "可建造"),
    sections: [
      { label: "📍 地塊特性", items: [tMeta.desc || (isRiver ? "提供相鄰建築水源與水力，不可直接蓋屋" : "點選下方藍圖即可在此建造")] },
    ],
  });
  let armedPreviewHtml = "";
  if (armedDef && !isRiver) {
    const chk = previewPlacementRuleCheck(district, dState.placed, r, c, armedDef.id, dState.unlockedCells);
    armedPreviewHtml = `
      <div class="${chk.ok ? "tt-tp-ok-box" : "tt-tp-err-box"}" style="margin:6px 0;">
        ${chk.ok ? `✨ 符合規則・建造即運作` : `⚠️ ${esc(chk.violations[0]?.message || "尚未滿足規則")}`}
      </div>
      <button type="button" class="tt-btn-primary tt-btn-sm" style="width:100%;" data-tp-build-here="${r},${c}">
        🏗️ 建造「${esc(armedDef.name)}」
      </button>
    `;
  }

  return `
    <div class="tt-tp-inspector">
      <div class="tt-tp-insp-head">
        <span class="tt-tp-insp-terr-badge tt-terr-${esc(terrain)}">${esc(tMeta.icon)}</span>
        <div style="flex:1;min-width:0;">
          <strong class="tt-sec-head-left">${esc(tMeta.name)} ${fmtCoord(district, r, c)} ${renderTipBtn("tp_insp_empty", { label: "查看地塊特性", compact: true })}</strong>
          <div class="tt-tp-insp-sub">${isRiver ? "自然水系・提供水源" : "已開墾空地"}</div>
        </div>
      </div>
      ${armedPreviewHtml}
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

    const tipId = setDynamicRichTip(`tp_tech_${b.id}`, {
      icon: isTier3 ? "👑" : "🏗️",
      title: b.name,
      badge: tierZh(b.tier),
      kv: [
        { k: "每回稅收", v: `+${b.activeOutput?.coinsPerCycle || 0} 🪙` },
        { k: "繁榮度", v: `+${b.activeOutput?.prosperityScore || 0}` },
      ],
      sections: [
        { label: "📌 運作規則", items: b.rules?.length ? b.rules.map((rl) => `${rl.icon || "•"} ${rl.failMessage}`) : ["無空間限制・非溪流空地即運作"] },
        ...(b.requiresUnlocked?.length ? [{ label: "🔑 解鎖前置（須先運作）", items: b.requiresUnlocked.map((id) => `${ownedActive.has(id) ? "✅" : "⬜"} ${bldById[id]?.name || id}`) }] : []),
        ...((prodDef || b.buff || b.activeOutput?.yieldMultiplier > 1 || cosDef || titleDef || b.desc) ? [{
          label: "✨ 特殊產出與說明",
          items: [
            prodDef ? `自動產出二階產物：${prodDef.name}` : "",
            b.buff ? `強化效果：${b.buff.label}` : "",
            b.activeOutput?.yieldMultiplier > 1 ? `全鎮稅收總倍率 ×${b.activeOutput.yieldMultiplier}` : "",
            cosDef ? `榮譽配件：${cosDef.name}` : "",
            titleDef ? `解鎖稱號：${titleDef.name}` : "",
            b.desc || "",
          ].filter(Boolean),
        }] : []),
      ],
    });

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
                ${isBuiltAndActive ? `<span class="tt-tech-inline-done">✅</span>` : ""}
                <span class="tt-tp-tier-tag t${b.tier}">${tierZh(b.tier)}</span>
                ${renderTipBtn(tipId, { label: `查看 ${b.name} 規則與獎勵`, compact: true })}
              </span>
            </div>
            <div class="tt-tech-yield">
              💰 +${b.activeOutput?.coinsPerCycle || 0}🪙 · ✨+${b.activeOutput?.prosperityScore || 0}${b.activeOutput?.yieldMultiplier > 1 ? ` · <b>×${b.activeOutput.yieldMultiplier}</b>` : ""}${prodDef ? ` · ⚙️${esc(prodDef.name)}` : ""}
            </div>
            ${reqList ? `<div class="tt-tech-reqs">${reqList}</div>` : ""}
          </div>
        </div>

        <div class="tt-tech-costs">${renderCostChipsHtml(b.costMaterials, te, isAdmin)}</div>

        <div class="tt-tech-actions">
          ${unlocked
            ? `<button type="button" class="tt-btn-primary tt-btn-sm" data-tp-select-and-grid="${esc(b.id)}" ${capped ? "disabled" : ""}>
                ${capped ? `已建上限 (${placedCnt}/${b.maxPerDistrict})` : "🏗️ 前往俯視圖建造"}
              </button>`
            : `<span class="tt-tech-locked-hint">🔒 需先運作前置建築</span>`}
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

  setDynamicRichTip("tp_tech_guide", {
    icon: "🌳",
    title: "三階分歧科技樹",
    sections: [
      { label: "🌱 一階基礎（1×）", items: ["建造門檻低，提供穩定保底稅收與原料循環"] },
      { label: "⚙️ 二階分歧（2×–3×）", items: ["讓前置建築運作後解鎖，產出二階原料與打字強化 Buff"] },
      { label: "👑 三階奇觀（5×+）", items: ["匯流雙支線解鎖，帶來全鎮稅收倍率、稱號與榮譽頭飾"] },
    ],
  });

  return `
    <div class="tt-tp-mode-bar is-build">
      <span class="tt-sec-head-left">🌳 <b>三階分歧科技樹</b> ${renderTipBtn("tp_tech_guide", { label: "科技樹說明", compact: true })}</span>
      <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-tab="grid">🗺️ 回俯視圖</button>
    </div>

    <div class="tt-tech-tree">
      <section class="tt-tech-col">
        <div class="tt-tech-col-head t1">🌱 一階基礎</div>
        <div class="tt-tech-list">${t1.map((b) => renderNodeCard(b, false)).join("")}</div>
      </section>

      <div class="tt-tech-arrow" aria-hidden="true">➔</div>

      <section class="tt-tech-col">
        <div class="tt-tech-col-head t2">⚙️ 二階支線</div>
        ${t2GroupsHtml}
      </section>

      <div class="tt-tech-arrow" aria-hidden="true">➔</div>

      <section class="tt-tech-col">
        <div class="tt-tech-col-head t3">👑 三階奇觀</div>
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
    const tipId = setDynamicRichTip(`tp_mat_${m.id}`, {
      icon: m.tier === 1 ? "🌱" : "⚙️",
      title: m.name,
      badge: m.tier === 1 ? "一階原料" : "二階產物",
      kv: [{ k: "目前庫存", v: `${qty} 份` }, { k: "取得方式", v: m.tier === 1 ? "商店／競技場打字" : "二階工坊產出" }],
      sections: m.encyclopediaConcept ? [{ label: "📘 學科小知識", text: m.encyclopediaConcept }] : [],
    });
    return `
      <div class="tt-tp-mat-card ${qty > 0 ? "has-stock" : ""}">
        <img src="${esc(m.sprite)}" class="tt-tp-sprite" alt="${esc(m.name)}" />
        <div class="tt-tp-mat-info">
          <strong>${esc(m.name)}</strong>
          <span class="tt-tp-mat-tier">${m.tier === 1 ? "一階原料" : "二階產物"}</span>
        </div>
        ${renderTipBtn(tipId, { label: `查看 ${m.name} 說明`, compact: true })}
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
          <span>${res.active ? `✅ +${res.tileCoins}🪙/回 · 繁榮+${res.tileProsperity}` : `⚠️ 停擺中`}</span>
        </div>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-jump-cell="${esc(k)}">🗺️ 查看</button>
      </div>
    `;
  }).join("");

  setDynamicRichTip("tp_tax_guide", {
    icon: "📦",
    title: "原料採集與自動收稅",
    sections: [
      { label: "🔥 每日黃金時段", items: [`每天前 ${DAILY_BOOST_ROUNDS} 局打字享 2 倍一階原料`, "領完後仍可 1× 無限打字採集與收稅"] },
      { label: "💰 稅收結算", items: [`每完成一輪打字自動領取 +${evalRes.totalCoinsPerCycle} 🪙`, `累計已結算 ${te.stats?.taxCycles || 0} 回合（共 ${te.stats?.totalTaxCoins || 0} 🪙）`] },
    ],
  });

  return `
    <div class="tt-tp-mode-bar ${boostLeft > 0 ? "is-build" : ""}">
      <span class="tt-sec-head-left">
        ${boostLeft > 0 ? `🔥 <b>雙倍時段剩 ${boostLeft}/${DAILY_BOOST_ROUNDS} 局</b>` : "🌿 <b>自由打字 1× 採集</b>"}
        · 收稅 <b>+${evalRes.totalCoinsPerCycle}🪙/回</b>
        ${renderTipBtn("tp_tax_guide", { label: "原料與稅收說明", compact: true })}
      </span>
      <span class="tt-badge">累計 ${te.stats?.taxCycles || 0} 回・${te.stats?.totalTaxCoins || 0}🪙</span>
    </div>

    <div class="tt-tp-sec-head">✨ 強化建築狀態</div>
    <div class="tt-tp-mat-grid">
      ${(() => {
        const bf = getActiveBuffs(p);
        const findBuffName = (type, fallback) => (district.buildings || []).find((b) => b.buff?.type === type)?.name || fallback;
        const cards = [
          { id: "slow", icon: "🕰️", name: findBuffName("slow_timer", "紙雕鐘樓"), active: bf.slowTimer > 0, stat: bf.slowTimer > 0 ? `+${Math.round(bf.slowTimer * 100)}%` : "未建", detail: "延長限時委託、探險與吉古拉的倒數時間" },
          { id: "combo", icon: "⚒️", name: findBuffName("combo_material", "鐵匠工坊"), active: bf.comboMaterial > 0, stat: bf.comboMaterial > 0 ? `+${Math.round(bf.comboMaterial * 100)}%` : "未建", detail: "打字達 3 連擊以上時額外多採集學科原料" },
          { id: "hint", icon: "📚", name: findBuffName("free_hint_charge", "智慧圖書館"), active: bf.freeHintEvery > 0, stat: `剩 ${te.freeHints || 0} 次`, detail: `每連對 ${bf.freeHintEvery || 5} 題免費充能 1 次建築師提示（進度 ${te.hintChargeProgress || 0}/${bf.freeHintEvery || 5}）` },
          { id: "bank", icon: "🏦", name: findBuffName("perfect_interest", "小鎮金庫銀行"), active: bf.perfectInterest > 0, stat: bf.perfectInterest > 0 ? `+${Math.round(bf.perfectInterest * 100)}%` : "未建", detail: "零失誤完成打字結算時加發城鎮稅收利息" },
        ];
        return cards.map((c) => {
          const bTip = setDynamicRichTip(`tp_buff_${c.id}`, {
            icon: c.icon,
            title: c.name,
            badge: c.active ? "運作強化中" : "尚未建造",
            sections: [{ label: "✨ 強化效果", text: c.detail }],
          });
          return `
            <div class="tt-tp-mat-card ${c.active ? "has-stock" : ""}">
              <span style="font-size:1.35rem;">${c.icon}</span>
              <div class="tt-tp-mat-info"><strong>${esc(c.name)}</strong></div>
              ${renderTipBtn(bTip, { label: `${c.name}效果說明`, compact: true })}
              <span class="tt-badge">${esc(c.stat)}</span>
            </div>
          `;
        }).join("");
      })()}
    </div>

    <div class="tt-tp-sec-head">🌱 一階原料</div>
    <div class="tt-tp-mat-grid">${t1Mats.map(renderMatCard).join("")}</div>

    <div class="tt-tp-sec-head">⚙️ 二階產物</div>
    <div class="tt-tp-mat-grid">${t2Mats.map(renderMatCard).join("")}</div>

    <div class="tt-tp-sec-head">🏘️ 運作產線明細（總倍率 ×${evalRes.globalYieldMult}）</div>
    <div class="tt-tp-placed-list">${placedList || '<p class="muted">尚未建造建築</p>'}</div>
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

  setDynamicRichTip("tp_barter_guide", {
    icon: "🧺",
    title: "市集兌換規則",
    sections: [
      { label: "🔄 免金幣換料比例", items: ["同階交換：2 換 1", "一階換二階：5 換 1", "二階換一階：1 換 2（降階）"] },
      { label: "🔒 二階產物門禁", items: ["二階產物須先讓對應二階工坊成功運作才會開放市集補料"] },
    ],
  });

  return `
    <div class="tt-tp-swap-box">
      <div class="tt-sec-head-row" style="margin-bottom:8px;">
        <span class="tt-tp-sec-head tt-sec-head-left" style="margin:0;">🔄 免金幣以物易物 ${renderTipBtn("tp_barter_guide", { label: "市集換料規則", compact: true })}</span>
      </div>
      <div class="tt-tp-swap-row">
        <label>交出：
          <select id="selBarterGive" class="tt-pop-select" data-tp-swap-give>${optsGive}</select>
        </label>
        <span class="tt-tp-swap-arrow">➔</span>
        <label>換取：
          <select id="selBarterGet" class="tt-pop-select" data-tp-swap-get>${optsGet}</select>
        </label>
        <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-do-swap ${getUnlocked && giveDef && getDef && giveDef.id !== getDef.id ? "" : "disabled"}>交換</button>
      </div>
      <div class="tt-tp-swap-preview ${swapRate.isDowngrade ? "is-warn" : ""}">${esc(swapPreview)}</div>
    </div>

    <div class="tt-tp-sec-head">🪙 金幣救急補料（持有 ${p.coins || 0} 🪙）</div>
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
          <strong>${esc(def.name)} ★Lv.${res.level} <small>${fmtCoord(district, res.r, res.c)}</small></strong>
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
                ${fmtCoord(district, sp.r, sp.c)} ${esc(sp.terrain)}
              </button>
            `).join("") || "<em>目前沒有空地，可先拆除或開墾迷霧土地</em>"}
          </div>
        </div>
      ` : ""}
    `;
  }).join("");

  setDynamicRichTip("tp_hint_guide", {
    icon: "🧭",
    title: "建築師提示",
    sections: [
      { label: "✨ 功能說明", items: ["自動計算所選建築的最佳合規落點，並在 7×7 格線上發光標記", "優先消耗「智慧圖書館」免費提示充能"] },
    ],
  });
  setDynamicRichTip("tp_bulldoze_guide", {
    icon: "🚜",
    title: "搬遷與拆屋規則",
    sections: [
      { label: "🚜 搬遷", items: [`保留原本建築星級（${isAdmin ? "管理員免費" : `${RELOCATE_FEE_COINS} 🪙`}）`] },
      { label: "🧱 拆除退料", items: ["退還 50% 建造原料", "至少會保留最後 1 棟運作建築，避免稅收歸零"] },
    ],
  });

  return `
    <div class="tt-tp-hint-panel">
      <div class="tt-sec-head-row" style="margin-bottom:8px;">
        <span class="tt-tp-sec-head tt-sec-head-left" style="margin:0;">🧭 建築師落點提示 ${renderTipBtn("tp_hint_guide", { label: "建築師提示說明", compact: true })}</span>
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
          ${_lastArchitectHint.key ? `<button type="button" class="tt-btn-primary tt-btn-sm" data-tp-jump-cell="${esc(_lastArchitectHint.key)}">🗺️ 前往格線</button>` : ""}
        </div>
      ` : ""}
    </div>

    <div class="tt-tp-sec-head tt-sec-head-left">
      <img src="assets/district_sprites/icon_bulldozer.webp" style="width:22px;height:22px;" alt="" />
      <span>推土機搬遷與拆除</span>
      ${renderTipBtn("tp_bulldoze_guide", { label: "搬遷與拆除規則", compact: true })}
    </div>
    <div class="tt-tp-placed-list">${placedRows || '<p class="muted">目前沒有可調整的建築</p>'}</div>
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
