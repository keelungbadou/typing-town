// 《紙雕小鎮：打字物語》城鎮中心（宏觀資訊與系統 UI 控制器）
// 所有建造／開墾／升星／搬遷／旋轉／拆除皆已整合至 3D 小鎮「🏠 佈置」工具列；
// 本面板僅保留整體性資訊：總覽、科技樹、世界地圖、商船活動、競技場、圖鑑名片、市集與建築師提示。

import {
  DAILY_BOOST_ROUNDS,
  DISTRICT_ORDER,
  HONOR_COSMETICS,
  TITLES_CATALOG,
  loadAllDistricts,
  ensureTownEngineDefaults,
  getActiveDistrictAndState,
  getDistrictExact,
  unlockOrSwitchDistrict,
  getMaterialDef,
  checkBuildingUnlocked,
  isMaterialUnlockedForBarter,
  getBarterBuyPrice,
  getBarterSwapRatio,
  barterBuyMaterial,
  barterSwapMaterials,
  getTotalEmpireProsperity,
  getActiveBuffs,
  getManualTaxStatus,
  collectManualTax,
} from "./town_economy.js";
import {
  clearDynamicRichTips,
  setDynamicRichTip,
  hideRichTooltip,
} from "./rich_tooltip.js";
import {
  configureRetentionUI,
  stopRetentionTimers,
  isChallengeRunning,
  renderEventsTab,
  renderCodexTab,
  bindChallengeInputGuards,
  bindRetentionTypeBars,
  renderCallingCardCanvas,
  handleRetentionClick,
} from "./town_retention_ui.js";
import { attachImeSafeInput } from "./typing_engine.js";
import {
  configureWorldArenaUI,
  stopArenaTransientState,
  isArenaResultShowing,
  shouldArenaAutoFocusInput,
  renderWorldMapTab,
  drawWorldMapLeaders,
  renderArenaTab,
  bindArenaInputGuards,
  handleWorldArenaClick,
} from "./town_world_arena_ui.js";
import {
  parseCellKey,
  getGridDims,
  getBuildingMap,
} from "./rule_evaluator.js";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let _ctx = null;
let _activeTab = "overview";
let _viewingPlaza = false;
let _selectedCellKey = "";
let _swapGiveId = "";
let _swapGetId = "";
let _lastDistrictId = "";
let _busy = false;

const GLOBAL_NAV_TABS = new Set(["worldmap", "events", "arena", "codex"]);
const GLOBAL_TAB_TITLES = {
  worldmap: "🌍 世界地圖",
  events: "⛵ 商船活動",
  arena: "📚 知識競技場",
  codex: "📖 圖鑑名片",
};

function syncGlobalSidebarActive() {
  const isSideTab = GLOBAL_NAV_TABS.has(_activeTab) || _activeTab === "techtree";
  document.querySelectorAll("#townCenterQuickBar [data-tp-nav]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.tpNav === _activeTab);
  });
  const infoBtn = document.getElementById("btnTownInfo");
  if (infoBtn && isSideTab) infoBtn.classList.remove("is-active");
  else if (infoBtn && !isSideTab) infoBtn.classList.add("is-active");
}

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
      _swapGiveId = "";
      _swapGetId = "";
      _activeTab = "overview";
      if (isTownPlannerOpen()) renderTownPlanner();
    },
  });
  const modal = document.getElementById("townPlannerModal");
  if (!modal || modal._wired) return;
  modal._wired = true;
  document.getElementById("btnCloseTownPlanner")?.addEventListener("click", closeTownPlannerModal);
  modal.addEventListener("click", onModalClick);
  modal.addEventListener("change", onModalChange);
  modal.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const roleBtn = e.target.closest?.('[role="button"]');
    if (!roleBtn || roleBtn.tagName === "BUTTON") return;
    e.preventDefault();
    roleBtn.click();
  });
  window.addEventListener("resize", () => {
    if (isTownPlannerOpen() && _activeTab === "techtree") drawTechTreeEdges();
    if (isTownPlannerOpen() && _activeTab === "worldmap") drawWorldMapLeaders();
  });
  document.fonts?.ready?.then(() => {
    if (isTownPlannerOpen() && _activeTab === "worldmap") drawWorldMapLeaders();
  });
}

export function showTownInfoView({ viewPlaza = null } = {}) {
  if (typeof viewPlaza === "boolean") _viewingPlaza = viewPlaza;
  _activeTab = "overview";
  renderTownPlanner();
}

export function getTownPlannerViewTarget() {
  if (GLOBAL_NAV_TABS.has(_activeTab)) return "";
  if (_viewingPlaza && _activeTab !== "techtree") return "plaza";
  const p = _ctx?.getProfile?.();
  return p?.townEngine?.activeDistrictId || "";
}

export function isTownPlannerOpen() {
  const m = document.getElementById("townPlannerModal");
  return Boolean(m && !m.classList.contains("hidden"));
}

let _taxRefreshTimer = 0;

function buildManualTaxBtnHtml(p) {
  const taxSt = getManualTaxStatus(p);
  if (!(taxSt.coins > 0)) return "";
  return taxSt.ready
    ? `<button type="button" class="tt-btn-primary tt-btn-sm" data-tp-collect-tax="1" style="white-space:nowrap;">💰 主動收稅 +${taxSt.coins}</button>`
    : `<button type="button" class="tt-pill tt-btn tt-btn-sm" disabled style="opacity:0.65;white-space:nowrap;">⏳ ${taxSt.leftMin} 分後可收稅</button>`;
}

function stopTaxRefreshTimer() {
  if (_taxRefreshTimer) {
    clearInterval(_taxRefreshTimer);
    _taxRefreshTimer = 0;
  }
}

function startTaxRefreshTimer() {
  stopTaxRefreshTimer();
  _taxRefreshTimer = setInterval(() => {
    const modal = document.getElementById("townPlannerModal");
    if (!modal || modal.classList.contains("hidden")) {
      stopTaxRefreshTimer();
      return;
    }
    const slot = modal.querySelector("[data-tp-tax-slot]");
    const p = _ctx?.getProfile?.();
    if (!slot || !p) return;
    const html = buildManualTaxBtnHtml(p);
    if (slot.innerHTML !== html) slot.innerHTML = html;
  }, 10000);
}

export function openTownPlannerModal(tab = "", { selectCellKey = "", viewPlaza = false } = {}) {
  const p = _ctx?.getProfile?.();
  if (!p) return;
  ensureTownEngineDefaults(p);
  if (tab && tab !== "events") stopRetentionTimers();
  if (tab && tab !== "arena") stopArenaTransientState();
  _viewingPlaza = Boolean(viewPlaza) && !GLOBAL_NAV_TABS.has(tab);
  if (tab) _activeTab = tab === "grid" ? "overview" : tab;
  const modal = document.getElementById("townPlannerModal");
  if (!modal) return;
  modal.classList.remove("hidden");
  _ctx?.onOpen?.();
  renderTownPlanner({ forceCellKey: selectCellKey });
  startTaxRefreshTimer();
}

export function closeTownPlannerModal() {
  const modal = document.getElementById("townPlannerModal");
  if (!modal || modal.classList.contains("hidden")) return;
  hideRichTooltip();
  stopRetentionTimers();
  stopArenaTransientState();
  stopTaxRefreshTimer();
  _ctx?.onBeforeClose?.();
  modal.classList.add("hidden");
  _ctx?.onClose?.();
}

export function renderHudTownPill() {
  const p = _ctx?.getProfile?.();
  const btn = document.getElementById("btnOpenTownPlanner");
  if (!btn || !p) return;
  const lbl = btn.querySelector(".tt-seg-lbl");
  if (lbl) {
    lbl.textContent = "城鎮";
  } else {
    btn.innerHTML = `<span class="tt-seg-ico" aria-hidden="true">📊</span><span class="tt-seg-lbl">城鎮</span>`;
  }
}

function setPlannerFeedback(msg, isErr = false) {
  const el = document.getElementById("townPlannerFeedback");
  if (!el) return;
  el.textContent = msg || "";
  el.classList.toggle("is-err", Boolean(isErr));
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
    "data-tp-tab", "data-tp-select-and-grid", "data-tp-codex-sub", "data-tp-type-hint",
    "data-tp-world-go",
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
  }
  if (forceCellKey) {
    _selectedCellKey = forceCellKey;
  }

  const dims = getGridDims(district);
  if (_selectedCellKey) {
    const { r, c } = parseCellKey(_selectedCellKey);
    if (r < 0 || r >= dims.rows || c < 0 || c >= dims.cols) _selectedCellKey = "";
  }
  if (!_selectedCellKey) {
    const inactiveEntry = Object.entries(evalRes.tileResults || {}).find(([, tr]) => !tr.active);
    const anyPlacedKey = Object.keys(dState.placed || {})[0];
    _selectedCellKey = inactiveEntry?.[0] || anyPlacedKey || `${Math.floor(dims.rows / 2)},${Math.floor(dims.cols / 2)}`;
  }

  const titleEl = document.getElementById("townPlannerTitle");
  clearDynamicRichTips("tp_");
  const isGlobalTab = GLOBAL_NAV_TABS.has(_activeTab);
  const showPlazaNow = _viewingPlaza && !isGlobalTab && _activeTab !== "techtree";

  if (titleEl) {
    if (isGlobalTab) {
      let extraBadge = "";
      if (_activeTab === "events") {
        const slowPct = Math.round(Number(getActiveBuffs(p).slowTimer || 0) * 100);
        if (slowPct > 0) extraBadge = `<span class="tt-tp-title-slow">🕰️ 鐘樓慢時 +${slowPct}%</span>`;
      }
      titleEl.innerHTML = `<span class="tt-tp-title-inner">${esc(GLOBAL_TAB_TITLES[_activeTab] || "小鎮系統")}</span>${extraBadge}`;
    } else {
      const isAdmin = p.role === "admin";
      const cycleList = [...(_activeTab !== "techtree" ? ["plaza"] : []), ...DISTRICT_ORDER.filter((id) => Boolean(getDistrictExact(id)) && (isAdmin || (te.unlockedDistricts || []).includes(id)))];
      const canCycle = cycleList.length > 1;
      const prevBtn = canCycle
        ? `<button type="button" class="tt-tp-dist-tri" data-tp-cycle-dist="-1" aria-label="切換上一個城鎮" title="切換上一個城鎮">◀</button>`
        : "";
      const nextBtn = canCycle
        ? `<button type="button" class="tt-tp-dist-tri" data-tp-cycle-dist="1" aria-label="切換下一個城鎮" title="切換下一個城鎮">▶</button>`
        : "";
      const headName = showPlazaNow
        ? `🏡 主小鎮`
        : `<img src="${esc(district.emblemSprite || "assets/district_sprites/world_eco.webp")}" class="tt-tp-title-ico" alt="" />${esc(district.districtName)}`;
      titleEl.innerHTML = `${prevBtn}<span class="tt-tp-title-inner">${headName}</span>${nextBtn}`;
    }
  }

  const unlockedLandCount = Object.keys(dState.unlockedCells || {}).filter((k) => {
    const [rr, cc] = String(k).split(",").map(Number);
    return Number.isInteger(rr) && Number.isInteger(cc) && rr >= 0 && rr < dims.rows && cc >= 0 && cc < dims.cols;
  }).length;
  const totalLandCount = dims.total;
  const boostLeft = Math.max(0, DAILY_BOOST_ROUNDS - (te.dailyBoost?.used || 0));
  const summaryEl = document.getElementById("townPlannerSummary");
  if (summaryEl) {
    if (isGlobalTab) {
      summaryEl.innerHTML = "";
      summaryEl.classList.add("hidden");
      summaryEl.classList.remove("is-plaza-summary", "is-dist-summary");
    } else {
      summaryEl.classList.remove("hidden");
      summaryEl.classList.toggle("is-plaza-summary", showPlazaNow);
      summaryEl.classList.toggle("is-dist-summary", !showPlazaNow);
      if (showPlazaNow) {
      const ps = _ctx?.getPlazaSummary?.() || {};
      summaryEl.innerHTML = `
        <span class="tt-tp-hpill">🪙 <b>${ps.coins ?? Math.floor(p.coins || 0)}</b></span>
        <span class="tt-tp-hpill">⭐ <b>${ps.xp ?? Math.floor(p.xp || 0)} XP</b></span>
        <span class="tt-tp-hpill">⚡ <b>${ps.energy ?? p.energy ?? 0}/${ps.maxEnergy ?? p.maxEnergy ?? 100}</b></span>
        <span class="tt-tp-hpill ${boostLeft > 0 ? "is-boost" : ""}">🔥 <b>${boostLeft > 0 ? `${boostLeft}/${DAILY_BOOST_ROUNDS}` : "1×"}</b></span>
      `;
    } else {
      setDynamicRichTip("tp_sum_tax", {
        icon: "💰",
        title: "每回稅收",
        kv: [
          { k: "本次分鎮稅收", v: `+${evalRes.totalCoinsPerCycle} 🪙` },
          { k: "總倍率", v: `×${evalRes.globalYieldMult}` },
        ],
        sections: [{ label: "📌 說明", text: "每次完成打字練習，運作中的建築會自動發放稅收金幣（單回超過 180🪙 的部分以半額計算；能量不足時僅發 50%）。" }],
      });
      setDynamicRichTip("tp_sum_bld", {
        icon: "🏘️",
        title: "運作建築",
        kv: [
          { k: "正常運作", v: `${evalRes.activeCount} 棟` },
          { k: "停擺中", v: `${evalRes.inactiveCount} 棟` },
        ],
        sections: [{ label: "📌 說明", text: "停擺建築不計入稅收，請點「📊 城鎮資訊」或「🏗️ 建設」檢查相鄰規則。" }],
      });
      const allDistBlds = Array.isArray(district?.buildings) ? district.buildings : [];
      const activeTypeIds = new Set(
        Object.values(evalRes?.tileResults || {})
          .filter((tr) => tr?.active && tr.buildingId)
          .map((tr) => tr.buildingId)
      );
      const missingTypeNames = allDistBlds.filter((b) => !activeTypeIds.has(b.id)).map((b) => b.name);
      setDynamicRichTip("tp_sum_land", {
        icon: "✨",
        title: "繁榮與多樣性",
        kv: [
          { k: "本鎮繁榮度", v: `${evalRes.totalProsperity}` },
          { k: "帝國總繁榮", v: `${getTotalEmpireProsperity(p)}` },
          { k: "建築多樣性", v: `${evalRes.uniqueBuildingCount || 0}/${allDistBlds.length} 種 (×${evalRes.diversityMult || 1})` },
          { k: "本鎮已開墾", v: `${unlockedLandCount}/${totalLandCount} 格` },
        ],
        sections: [
          { label: "📌 說明", text: "本鎮繁榮度＝目前城鎮；帝國總繁榮＝全部已開分鎮加總。重複蓋同款建築第 3 棟起繁榮遞減，多蓋不同種類可拿多樣性加成！" },
          ...(missingTypeNames.length ? [{ label: "⏳ 尚未運作的類型", tone: "warn", items: missingTypeNames }] : []),
        ],
      });
      setDynamicRichTip("tp_sum_boost", {
        icon: "🔥",
        title: "黃金雙倍採集",
        kv: [{ k: "今日剩餘", v: boostLeft > 0 ? `${boostLeft}/${DAILY_BOOST_ROUNDS} 局` : "已用完 (1×)" }],
        sections: [{ label: "📌 說明", text: "每日最初幾局打字享 2× 雙倍學科原料採集。" }],
      });
      summaryEl.innerHTML = `
        <span class="tt-tp-hpill" data-tt-tip="tp_sum_tax">💰 <b>+${evalRes.totalCoinsPerCycle}</b><small>/回${evalRes.globalYieldMult > 1 ? ` ×${evalRes.globalYieldMult}` : ""}</small></span>
        <span class="tt-tp-hpill ${evalRes.inactiveCount > 0 ? "is-warn" : ""}" data-tt-tip="tp_sum_bld">🏘️ <b>${evalRes.activeCount}棟</b>${evalRes.inactiveCount > 0 ? ` <em>${evalRes.inactiveCount}⚠️</em>` : ""}</span>
        <span class="tt-tp-hpill" data-tt-tip="tp_sum_land">✨ <b>本鎮 ${evalRes.totalProsperity}</b><small> · 總 ${getTotalEmpireProsperity(p)}</small></span>
        <span class="tt-tp-hpill ${boostLeft > 0 ? "is-boost" : ""}" data-tt-tip="tp_sum_boost">🔥 <b>${boostLeft > 0 ? `${boostLeft}/${DAILY_BOOST_ROUNDS}` : "1×"}</b></span>
      `;
      }
    }
  }

  const tabsEl = document.getElementById("townPlannerTabs");
  if (tabsEl) {
    tabsEl.classList.add("hidden");
    tabsEl.innerHTML = "";
  }

  syncGlobalSidebarActive();
  if (!bodyEl) return;
  if (showPlazaNow) {
    bodyEl.innerHTML = renderPlazaOverview(p, te);
    bodyEl.querySelector("[data-tp-go-farm]")?.addEventListener("click", () => {
      closeTownPlannerModal();
      _ctx?.goToPlazaFarm?.();
    });
  } else if (_activeTab === "overview") bodyEl.innerHTML = renderOverviewTab(p, te, district, dState, evalRes);
  else if (_activeTab === "techtree") {
    bodyEl.innerHTML = renderTechTreeTab(p, te, district, dState);
    bindTechTypeBar(p);
    requestAnimationFrame(() => drawTechTreeEdges());
  }
  else if (_activeTab === "worldmap") {
    bodyEl.innerHTML = renderWorldMapTab(p, te);
    requestAnimationFrame(() => {
      drawWorldMapLeaders();
      const img = document.getElementById("wmAtlasImg");
      if (img && !img.complete) img.addEventListener("load", () => drawWorldMapLeaders(), { once: true });
    });
    setTimeout(() => drawWorldMapLeaders(), 120);
  }
  else if (_activeTab === "events") {
    bodyEl.innerHTML = renderEventsTab(p, te, district, dState);
    if (isChallengeRunning()) bindChallengeInputGuards();
    else bindRetentionTypeBars(p);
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
    bindRetentionTypeBars(p);
    renderCallingCardCanvas(p);
  }
  renderHudTownPill();
  if (!isChallengeRunning() && _activeTab !== "arena") restoreModalFocus(prevFocusSel);
}

const GRID_COL_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
function fmtCoord(district, r, c) {
  if (district?.districtId === "math_geometry_v1") {
    return `${GRID_COL_LETTERS[c] || c + 1}${r + 1} (${r + 1},${c + 1})`;
  }
  return `(${r + 1},${c + 1})`;
}

// =========================================================================
// TAB 2: 三階分歧科技路線圖（精簡 SVG 節點連線圖，滑鼠看詳情、點擊直達 3D）
// =========================================================================
function renderTechTreeTab(p, te, district, dState) {
  const allBlds = district.buildings || [];
  const bldById = getBuildingMap(district);
  const isAdmin = p.role === "admin";
  const ownedActive = new Set(dState.unlockedBuildings || []);

  const t1 = allBlds.filter((b) => b.tier === 1);
  const t2 = allBlds.filter((b) => b.tier === 2);
  const t3 = allBlds.filter((b) => b.tier === 3);

  // 將 Tier 2 按支線分群，且將「前置為 T2」的銀行節點放最後以免連線穿過鄰卡
  const branchGroups = new Map();
  t2.forEach((b) => {
    const bName = b.branchName || b.branch || "專業支線";
    if (!branchGroups.has(bName)) branchGroups.set(bName, []);
    branchGroups.get(bName).push(b);
  });

  const renderGraphNode = (b, isTier3 = false) => {
    const chk = checkBuildingUnlocked(p, district, b);
    const unlocked = isAdmin || chk.unlocked;
    const isBuiltAndActive = ownedActive.has(b.id);
    const placedCnt = countPlacedById(dState, b.id);
    const capped = Boolean(b.maxPerDistrict && placedCnt >= b.maxPerDistrict);
    const prodDef = b.activeOutput?.producesMaterial?.id ? getMaterialDef(b.activeOutput.producesMaterial.id) : null;
    const cosDef = b.unlockCosmeticId ? HONOR_COSMETICS.find((x) => x.id === b.unlockCosmeticId) : null;
    const titleDef = b.unlockTitleId ? TITLES_CATALOG.find((x) => x.id === b.unlockTitleId) : null;
    const costItems = Object.entries(b.costMaterials || {}).map(([mid, need]) => {
      const mDef = getMaterialDef(mid);
      const have = te?.materials?.[mid] || 0;
      const ok = isAdmin || have >= need;
      return `${ok ? "✅" : "⚠️"} ${mDef?.name || mid} ${have}/${need}`;
    });
    const reqIds = Array.isArray(b.requiresUnlocked) ? b.requiresUnlocked : [];

    const tipId = setDynamicRichTip(`tp_tech_${b.id}`, {
      icon: isTier3 ? "👑" : (b.tier === 2 ? "⚙️" : "🌱"),
      title: b.name,
      badge: capped ? `已達上限 ${placedCnt}/${b.maxPerDistrict}` : (isBuiltAndActive ? "運作中" : (unlocked ? "可建造" : "待解鎖")),
      kv: [
        { k: "每回稅收", v: `+${b.activeOutput?.coinsPerCycle || 0} 🪙${b.activeOutput?.yieldMultiplier > 1 ? ` (×${b.activeOutput.yieldMultiplier})` : ""}` },
        { k: "繁榮度", v: `+${b.activeOutput?.prosperityScore || 0}` },
      ],
      sections: [
        ...(costItems.length ? [{ label: "🧱 建造原料", items: costItems }] : []),
        { label: "📌 運作規則", items: b.rules?.length ? b.rules.map((rl) => `${rl.icon || "•"} 【${b.name}】${rl.failMessage}`) : ["非溪流空地即穩定運作"] },
        ...(reqIds.length ? [{ label: "🔑 前置建築", items: reqIds.map((id) => `${ownedActive.has(id) ? "✅" : "⬜"} ${bldById[id]?.name || id}`) }] : []),
        ...((prodDef || b.buff || cosDef || titleDef || b.desc) ? [{
          label: "✨ 特殊效果",
          items: [
            prodDef ? `產出：${prodDef.name}` : "",
            b.buff ? `增益：${b.buff.label}` : "",
            cosDef ? `配件：${cosDef.name}` : "",
            titleDef ? `稱號：${titleDef.name}` : "",
            b.desc || "",
          ].filter(Boolean),
        }] : []),
      ],
      footer: capped
        ? "已達本鎮上限，點此前往 3D 查看或升星"
        : (unlocked ? "點擊此節點即可前往 3D 場景直接建造" : ""),
    });

    const statusIco = isBuiltAndActive ? "✅" : (unlocked ? "🔓" : "🔒");
    const stateCls = `${isTier3 ? "is-tier3" : ""} ${isBuiltAndActive ? "is-achieved" : ""} ${unlocked ? "is-unlocked" : "is-locked"} ${capped ? "is-capped" : ""}`;

    return `
      <div class="tt-tgraph-node-slot">
        <button type="button"
          class="tt-tgraph-node ${stateCls}"
          data-tg-id="${esc(b.id)}"
          data-tg-reqs="${esc(reqIds.join(","))}"
          data-tp-select-and-grid="${esc(b.id)}">
          <img src="${esc(b.sprite)}" class="tt-tgraph-ico ${!unlocked ? "tt-tech-silhouette" : ""}" alt="" />
          <span class="tt-tgraph-name">${esc(b.name)}</span>
          <span class="tt-tgraph-state" aria-hidden="true">${statusIco}</span>
        </button>
        <button type="button"
          class="tt-info-btn is-compact tt-tgraph-q"
          data-tt-tip="${tipId}"
          data-tt-trigger="click"
          data-tt-side="right"
          aria-label="查看 ${esc(b.name)} 規則與原料"
          aria-expanded="false"
          aria-controls="richTooltipPopover"
          title="查看 ${esc(b.name)} 規則">?</button>
      </div>
    `;
  };

  const t2GroupsHtml = [...branchGroups.entries()].map(([branchTitle, list]) => `
    <div class="tt-tgraph-branch">
      <div class="tt-tgraph-branch-lbl">${esc(branchTitle)}</div>
      <div class="tt-tgraph-list">${list.map((b) => renderGraphNode(b, false)).join("")}</div>
    </div>
  `).join("");

  const firstSampleName = (t1[0] || district.buildings?.[0])?.name || "生態草地";
  return `
    <div class="tt-tgraph-top-panel">
      <div class="tt-tgraph-legend">
        <span class="tt-tg-chip"><i class="is-done"></i>✅ 已運作</span>
        <span class="tt-tg-chip"><i class="is-open"></i>🔓 可建造</span>
        <span class="tt-tg-chip"><i class="is-lock"></i>🔒 待解鎖</span>
        <span class="tt-tg-hint">打字解鎖前往 3D・點 ? 看規則</span>
      </div>

      <div class="tt-tp-typebar" role="group" aria-label="科技樹建築打字解鎖列">
        <span class="tt-tp-typebar-ico">⌨️ 打字解鎖</span>
        <input id="tpTechTypeInput" type="text" class="tt-tp-typebar-input" autocomplete="off" spellcheck="false"
          placeholder="輸入建築名稱（例如：${esc(firstSampleName)}）並按 Enter 前往 3D 建造…" />
        <button type="button" id="btnTpTechTypeSubmit" class="tt-btn-primary tt-btn-sm">前往建造</button>
      </div>
    </div>

    <div class="tt-tgraph-wrap" id="tpTechGraphWrap">
      <svg class="tt-tgraph-svg" id="tpTechGraphSvg" aria-hidden="true"></svg>
      <div class="tt-tgraph-grid">
        <section class="tt-tgraph-col">
          <div class="tt-tgraph-col-head t1">🌱 一階基礎</div>
          <div class="tt-tgraph-list is-centered">${t1.map((b) => renderGraphNode(b, false)).join("")}</div>
        </section>

        <section class="tt-tgraph-col">
          <div class="tt-tgraph-col-head t2">⚙️ 二階支線</div>
          ${t2GroupsHtml}
        </section>

        <section class="tt-tgraph-col">
          <div class="tt-tgraph-col-head t3">👑 三階奇觀</div>
          <div class="tt-tgraph-list is-centered">${t3.map((b) => renderGraphNode(b, true)).join("")}</div>
        </section>
      </div>
    </div>
  `;
}

function handleTechTypeSubmit(p, rawValue) {
  const val = String(rawValue || "").trim();
  if (!val) return;
  const { district, dState } = getActiveDistrictAndState(p);
  const def = (district?.buildings || []).find((b) => b.name === val);
  if (!def) {
    setPlannerFeedback(`找不到建築「${val}」，請輸入科技樹上的完整建築名稱！`, true);
    return;
  }
  const isAdmin = p.role === "admin";
  const chk = checkBuildingUnlocked(p, district, def);
  if (!isAdmin && !chk.unlocked) {
    setPlannerFeedback(`🔒 「${def.name}」尚未解鎖！請先讓前置建築運作：${chk.missing.join("、")}`, true);
    return;
  }
  if (def.maxPerDistrict && countPlacedById(dState, def.id) >= def.maxPerDistrict) {
    const existingKey = Object.entries(dState.placed || {}).find(([, cell]) => cell?.buildingId === def.id)?.[0] || "";
    closeTownPlannerModal();
    _ctx?.enterDistrict3DView?.(district.districtId, {
      openEditor: true,
      selectTileKey: existingKey,
      feedback: `📍 已為你選取「${def.name}」（本鎮上限 ${def.maxPerDistrict} 座），可直接升星或調整位置！`,
    });
    return;
  }
  closeTownPlannerModal();
  _ctx?.enterDistrict3DView?.(district.districtId, {
    openEditor: true,
    armedBldId: def.id,
    feedback: `📐 已解鎖並選取「${def.name}」藍圖！點選場景中綠點空地即可建造。`,
  });
}

function bindTechTypeBar(p) {
  const inp = document.getElementById("tpTechTypeInput");
  const btn = document.getElementById("btnTpTechTypeSubmit");
  if (!inp) return;
  const run = () => {
    const val = String(inp.value || "").trim();
    if (!val) return;
    handleTechTypeSubmit(p, val);
    if (inp.isConnected) inp.value = "";
  };
  attachImeSafeInput(inp, {
    strictAntiVoice: true,
    isExempt: () => p?.role === "admin",
    onBlocked: (reason) => {
      setPlannerFeedback(reason === "voice" ? "⚠️ 請親自打字輸入，勿使用語音輸入喔！" : "⚠️ 請親自打字輸入，勿使用貼上喔！", true);
    },
    onSubmit: () => run(),
  });
  btn?.addEventListener("click", () => run());
}

function drawTechTreeEdges() {
  const wrap = document.getElementById("tpTechGraphWrap");
  const svg = document.getElementById("tpTechGraphSvg");
  if (!wrap || !svg) return;
  const wRect = wrap.getBoundingClientRect();
  if (wRect.width < 10 || wRect.height < 10) return;

  svg.setAttribute("viewBox", `0 0 ${Math.round(wRect.width)} ${Math.round(wRect.height)}`);
  svg.setAttribute("width", `${Math.round(wRect.width)}`);
  svg.setAttribute("height", `${Math.round(wRect.height)}`);

  const nodeMap = new Map();
  wrap.querySelectorAll("[data-tg-id]").forEach((el) => {
    nodeMap.set(el.dataset.tgId, el);
  });

  // 取得同欄外緣安全繞道座標（避免 T2→T2 如「牧場 → 銀行」斜切穿過卡片！）
  const midCol = wrap.querySelector(".tt-tgraph-grid > .tt-tgraph-col:nth-child(2)");
  const midColRight = midCol ? (midCol.getBoundingClientRect().right - wRect.left) : 0;

  // 依一階起點配置柔和軌道分層，讓每條直角折線彼此不擠在同一條垂直線
  const laneMap = new Map();
  let laneIdx = 0;
  const getLaneOffset = (fromId) => {
    if (!laneMap.has(fromId)) laneMap.set(fromId, laneIdx++);
    const idx = laneMap.get(fromId);
    return (idx - 1) * 7;
  };

  const roundedElbow = (x1, y1, midX, y2, x2) => {
    const dy = y2 - y1;
    if (Math.abs(dy) < 2) return `M${x1.toFixed(1)},${y1.toFixed(1)} H${x2.toFixed(1)}`;
    const r = Math.max(0, Math.min(7, Math.abs(dy) / 2, Math.abs(midX - x1), Math.abs(x2 - midX)));
    const s = dy > 0 ? 1 : -1;
    return [
      `M${x1.toFixed(1)},${y1.toFixed(1)}`,
      `H${(midX - r).toFixed(1)}`,
      `Q${midX.toFixed(1)},${y1.toFixed(1)} ${midX.toFixed(1)},${(y1 + s * r).toFixed(1)}`,
      `V${(y2 - s * r).toFixed(1)}`,
      `Q${midX.toFixed(1)},${y2.toFixed(1)} ${(midX + r).toFixed(1)},${y2.toFixed(1)}`,
      `H${x2.toFixed(1)}`,
    ].join(" ");
  };

  const paths = [];
  nodeMap.forEach((toEl, toId) => {
    const reqs = (toEl.dataset.tgReqs || "").split(",").filter(Boolean);
    if (!reqs.length) return;
    const tRect = toEl.getBoundingClientRect();
    const toLeftX = tRect.left - wRect.left;
    const toRightX = tRect.right - wRect.left;
    const toY = tRect.top - wRect.top + tRect.height / 2;

    reqs.forEach((fromId) => {
      const fromEl = nodeMap.get(fromId);
      if (!fromEl) return;
      const fRect = fromEl.getBoundingClientRect();
      const fromRightX = fRect.right - wRect.left;
      const fromY = fRect.top - wRect.top + fRect.height / 2;
      const activeEdge = fromEl.classList.contains("is-achieved");
      const cls = `tt-tg-edge ${activeEdge ? "is-active" : "is-locked"}`;

      let d = "";
      if (Math.abs(tRect.left - fRect.left) < 40) {
        // 同欄前置依賴（如：牧場 → 銀行）：沿中欄右側外緣乾淨直角繞行，絕不穿過卡片！
        const outerX = Math.min(wRect.width - 2, Math.max(midColRight, fromRightX, toRightX) + 12);
        const r = Math.min(7, Math.abs(toY - fromY) / 2);
        const s = toY >= fromY ? 1 : -1;
        d = [
          `M${fromRightX.toFixed(1)},${fromY.toFixed(1)}`,
          `H${(outerX - r).toFixed(1)}`,
          `Q${outerX.toFixed(1)},${fromY.toFixed(1)} ${outerX.toFixed(1)},${(fromY + s * r).toFixed(1)}`,
          `V${(toY - s * r).toFixed(1)}`,
          `Q${outerX.toFixed(1)},${toY.toFixed(1)} ${(outerX - r).toFixed(1)},${toY.toFixed(1)}`,
          `H${toRightX.toFixed(1)}`,
        ].join(" ");
      } else {
        const baseMidX = (fromRightX + toLeftX) / 2;
        const offset = Math.max(-12, Math.min(12, getLaneOffset(fromId)));
        d = roundedElbow(fromRightX, fromY, baseMidX + offset, toY, toLeftX);
      }
      paths.push(`<path class="${cls}" data-from="${esc(fromId)}" data-to="${esc(toId)}" d="${d}" />`);
    });
  });

  svg.innerHTML = paths.join("");

  if (!wrap._tgHoverWired) {
    wrap._tgHoverWired = true;
    const clearHi = () => {
      wrap.classList.remove("is-tracing");
      wrap.querySelectorAll(".is-hi").forEach((n) => n.classList.remove("is-hi"));
    };
    wrap.addEventListener("mouseover", (ev) => {
      const node = ev.target.closest("[data-tg-id]");
      if (!node) return;
      const id = node.dataset.tgId;
      clearHi();
      wrap.classList.add("is-tracing");
      node.classList.add("is-hi");
      wrap.querySelectorAll(".tt-tg-edge").forEach((p) => {
        if (p.dataset.from === id || p.dataset.to === id) {
          p.classList.add("is-hi");
          wrap.querySelector(`[data-tg-id="${p.dataset.from}"]`)?.classList.add("is-hi");
          wrap.querySelector(`[data-tg-id="${p.dataset.to}"]`)?.classList.add("is-hi");
        }
      });
    });
    wrap.addEventListener("mouseleave", clearHi);
  }
}

function renderPlazaOverview(p, te) {
  const ps = _ctx?.getPlazaSummary?.() || { buildings: [], plots: [], readyCrops: 0, lamps: 0, unlockedCount: 0, totalDistricts: 3 };
  const bldHtml = ps.buildings.length
    ? ps.buildings.map((b) => `
        <div class="tt-ov-prod-row is-active">
          <span style="font-size:1.2rem;width:24px;text-align:center;">${esc(b.emoji || "🏠")}</span>
          <strong class="tt-ov-prod-name">${esc(b.name)}</strong>
          <span class="tt-ov-prod-stat">${b.rent > 0 ? `租 +${b.rent}🪙 / ${b.steps}詞` : "景觀裝飾"}</span>
        </div>
      `).join("")
    : `<div class="tt-ov-empty">尚未蓋自建營業建築，點左側「🏗️ 建設」開始打造主小鎮！</div>`;

  const plotsHtml = ps.plots.length
    ? ps.plots.map((pl) => `
        <div class="tt-plaza-plot-card ${pl.ready ? "is-ready" : (pl.locked ? "is-locked" : "")}">
          <span class="tt-pp-ico">${pl.locked ? "🔒" : (pl.empty ? "🟫" : (pl.ready ? "✨" : esc(pl.emoji || "🌿")))}</span>
          <strong>${pl.locked ? `農地 #${pl.idx + 1}` : (pl.empty ? `空地 #${pl.idx + 1}` : esc(pl.name))}</strong>
          ${!pl.locked && !pl.empty ? `<div class="tt-pp-bar"><i style="width:${pl.pct}%"></i></div>` : ""}
          <small>${pl.locked ? "未開墾" : (pl.empty ? "可播種" : (pl.ready ? "🎉 可收成" : `${pl.pct}%`))}</small>
        </div>
      `).join("")
    : `<div class="tt-ov-empty">暫無農田資料</div>`;

  return `
    <div class="tt-plaza-overview">
      <div class="tt-ov-grid">
        <section class="tt-ov-card">
          <div class="tt-ov-card-head">
            <strong>🏘️ 自建營業建築</strong>
            <span class="tt-ov-sub">${ps.buildings.length} 間</span>
          </div>
          <div class="tt-ov-prod-list">${bldHtml}</div>
        </section>

        <section class="tt-ov-card">
          <div class="tt-ov-card-head">
            <strong>🌱 農田作物狀態</strong>
            <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-go-farm>🌾 前往農田</button>
          </div>
          <div class="tt-plaza-plots-grid">${plotsHtml}</div>
        </section>
      </div>

      <div class="tt-ov-card tt-plaza-stats-strip">
        <span>💡 夜間燈具 <b>${ps.lamps}</b> 盞</span>
        <span>🌍 已開拓分鎮 <b>${ps.unlockedCount}/${ps.totalDistricts}</b></span>
        <span>✨ 帝國總繁榮 <b>${getTotalEmpireProsperity(p)}</b></span>
        <span>🌾 待收作物 <b>${ps.readyCrops}</b> 塊</span>
      </div>
    </div>
  `;
}

// =========================================================================
// TAB 3: 原料與稅收總覽（Phase 1 保留並強化直達格線）
// =========================================================================
function renderOverviewTab(p, te, district, dState, evalRes) {
  const t1Mats = (district.materials || []).filter((m) => m.tier === 1);
  const t2Mats = (district.materials || []).filter((m) => m.tier === 2);
  const bldById = getBuildingMap(district);
  const dims = getGridDims(district);
  const unlockedCnt = Object.keys(dState.unlockedCells || {}).filter((k) => {
    const [rr, cc] = String(k).split(",").map(Number);
    return Number.isInteger(rr) && Number.isInteger(cc) && rr >= 0 && rr < dims.rows && cc >= 0 && cc < dims.cols;
  }).length;
  const totalLand = dims.total;
  const landPct = totalLand > 0 ? Math.min(100, Math.round((unlockedCnt / totalLand) * 100)) : 0;

  // === SVG 甜甜圈圖（土地開墾進度 ＋ 建築運作率）===
  const placedEntries = Object.entries(dState.placed || {})
    .map(([k, cell]) => ({ k, cell, def: bldById[cell.buildingId], res: evalRes.tileResults[k] }))
    .filter((x) => x.def && x.res)
    .sort((a, b) => (b.res.tileCoins || 0) - (a.res.tileCoins || 0));
  const totalBlds = placedEntries.length;
  const activeCnt = placedEntries.filter((x) => x.res.active).length;
  const activePct = totalBlds > 0 ? Math.round((activeCnt / totalBlds) * 100) : 0;
  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;
  const landDash = (landPct / 100) * ringC;
  const actDash = (activePct / 100) * ringC;

  // === SVG 水平長條圖（各建築每回稅收貢獻）===
  const maxCoins = Math.max(10, ...placedEntries.map((x) => x.res.tileCoins || 0));
  const barsHtml = placedEntries.length
    ? placedEntries.slice(0, 7).map((x) => {
        const wPct = x.res.active ? Math.max(6, Math.round(((x.res.tileCoins || 0) / maxCoins) * 100)) : 4;
        const barCls = !x.res.active ? "is-warn" : (x.def.tier === 3 ? "is-t3" : (x.def.tier === 2 ? "is-t2" : "is-t1"));
        const tipId = setDynamicRichTip(`tp_bar_${x.k.replace(",", "_")}`, {
          icon: x.def.tier === 3 ? "👑" : "🏗️",
          title: `${x.def.name} ★Lv.${x.res.level}`,
          badge: x.res.active ? "運作中" : "停擺中",
          kv: [
            { k: "每回稅收", v: x.res.active ? `+${x.res.tileCoins} 🪙` : "0 🪙" },
            { k: "繁榮貢獻", v: `+${x.res.tileProsperity || 0}` },
          ],
          sections: [
            ...(Array.isArray(x.res.ruleProgress) && x.res.ruleProgress.length ? [{ label: "📊 目前條件進度", tone: x.res.active ? "ok" : "warn", items: x.res.ruleProgress.map((rp) => `${rp.ok ? "✅" : "⏳"} ${rp.icon || "📐"} ${rp.progress}`) }] : []),
            ...(x.res.active
              ? (x.def.desc ? [{ label: "✨ 建築特色", text: x.def.desc }] : [])
              : [{ label: "⚠️ 停擺原因", tone: "warn", items: (x.res.violations || []).map((v) => `【${x.def.name}】${v.message}`) }]),
          ],
        });
        return `
          <div class="tt-ov-bar-row" data-tt-tip="${tipId}" data-tp-jump-cell="${esc(x.k)}" role="button" tabindex="0">
            <span class="tt-ov-bar-lbl">${esc(x.def.name)}</span>
            <div class="tt-ov-bar-track">
              <div class="tt-ov-bar-fill ${barCls}" style="width:${wPct}%;"></div>
            </div>
            <span class="tt-ov-bar-val">${x.res.active ? `+${x.res.tileCoins}` : "⚠️0"}</span>
          </div>
        `;
      }).join("")
    : `<div class="tt-ov-empty">尚未建造建築，點左側「🏗️ 建設」開始打造城鎮！</div>`;

  // === 資源與強化樹狀圖（一階原料 → 二階產物 → 強化增益）===
  const renderTreeNode = (m) => {
    const qty = te.materials?.[m.id] || 0;
    const tipId = setDynamicRichTip(`tp_mat_${m.id}`, {
      icon: m.tier === 1 ? "🌱" : "⚙️",
      title: m.name,
      badge: m.tier === 1 ? "一階原料" : "二階產物",
      kv: [{ k: "目前庫存", v: `${qty} 份` }, { k: "取得方式", v: m.tier === 1 ? "主小鎮／競技場打字採集（也可在市集補料）" : "二階工坊產出" }],
      sections: m.encyclopediaConcept ? [{ label: "📘 學科小知識", text: m.encyclopediaConcept }] : [],
    });
    return `
      <div class="tt-tree-node ${qty > 0 ? "is-on" : ""}" data-tt-tip="${tipId}">
        <img src="${esc(m.sprite)}" alt="" class="tt-tree-ico" />
        <span class="tt-tree-name">${esc(m.name)}</span>
        <b class="tt-tree-qty">×${qty}</b>
      </div>
    `;
  };

  const bf = getActiveBuffs(p);
  const findBuffName = (type, fallback) => (district.buildings || []).find((b) => b.buff?.type === type)?.name || fallback;
  const buffNodes = [
    { id: "slow", icon: "🕰️", name: findBuffName("slow_timer", "紙雕鐘樓"), active: bf.slowTimer > 0, stat: bf.slowTimer > 0 ? `+${Math.round(bf.slowTimer * 100)}%` : "未建", detail: "延長限時委託、探險與吉古拉的倒數時間" },
    { id: "combo", icon: "⚒️", name: findBuffName("combo_material", "鐵匠工坊"), active: bf.comboMaterial > 0, stat: bf.comboMaterial > 0 ? `+${Math.round(bf.comboMaterial * 100)}%` : "未建", detail: "打字達 3 連擊以上時額外多採集學科原料" },
    { id: "hint", icon: "📚", name: findBuffName("free_hint_charge", "智慧圖書館"), active: bf.freeHintEvery > 0, stat: `剩 ${te.freeHints || 0}`, detail: `每連對 ${bf.freeHintEvery || 5} 題免費充能 1 次建築師提示（進度 ${te.hintChargeProgress || 0}/${bf.freeHintEvery || 5}）` },
    { id: "bank", icon: "🏦", name: findBuffName("perfect_interest", "小鎮金庫銀行"), active: bf.perfectInterest > 0, stat: bf.perfectInterest > 0 ? `+${Math.round(bf.perfectInterest * 100)}%` : "未建", detail: "零失誤完成打字結算時加發城鎮稅收利息" },
  ].map((c) => {
    const bTip = setDynamicRichTip(`tp_buff_${c.id}`, {
      icon: c.icon,
      title: c.name,
      badge: c.active ? "運作強化中" : "尚未建造",
      sections: [{ label: "✨ 強化效果", text: c.detail }],
    });
    return `
      <div class="tt-tree-node tt-tree-buff ${c.active ? "is-on" : "is-off"}" data-tt-tip="${bTip}">
        <span class="tt-tree-emoji">${c.icon}</span>
        <span class="tt-tree-name">${esc(c.name)}</span>
        <b class="tt-tree-qty">${esc(c.stat)}</b>
      </div>
    `;
  }).join("");

  // === 精簡產線清單 ===
  const placedRows = placedEntries.map((x) => {
    const rTip = setDynamicRichTip(`tp_row_${x.k.replace(",", "_")}`, {
      icon: x.res.active ? "✅" : "⚠️",
      title: `${x.def.name} ★Lv.${x.res.level}`,
      badge: x.res.active ? "運作中" : "停擺中",
      kv: [{ k: "座標", v: fmtCoord(district, x.res.r, x.res.c) }, { k: "稅收／繁榮", v: `+${x.res.tileCoins}🪙 / +${x.res.tileProsperity}` }],
      sections: [
        ...(Array.isArray(x.res.ruleProgress) && x.res.ruleProgress.length ? [{ label: "📊 目前條件進度", tone: x.res.active ? "ok" : "warn", items: x.res.ruleProgress.map((rp) => `${rp.ok ? "✅" : "⏳"} ${rp.icon || "📐"} ${rp.progress}`) }] : []),
        ...(x.res.active ? [] : [{ label: "⚠️ 停擺原因", tone: "warn", items: (x.res.violations || []).map((v) => `【${x.def.name}】${v.message}`) }]),
      ],
    });
    return `
      <div class="tt-ov-prod-row ${x.res.active ? "is-active" : "is-inactive"}" data-tt-tip="${rTip}">
        <img src="${esc(x.def.sprite)}" class="tt-tp-sprite-sm" alt="" />
        <strong class="tt-ov-prod-name">${esc(x.def.name)} <span class="tt-tp-star">★${x.res.level}</span></strong>
        <span class="tt-ov-prod-stat">${x.res.active ? `+${x.res.tileCoins}🪙 · ✨+${x.res.tileProsperity}` : "⚠️ 停擺中"}</span>
        <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-jump-cell="${esc(x.k)}">📍 3D 調整</button>
      </div>
    `;
  }).join("");

  const taxBtnHtml = `<span data-tp-tax-slot="1" style="margin-left:auto;">${buildManualTaxBtnHtml(p)}</span>`;

  return `
    <div class="tt-ov-grid">
      <section class="tt-ov-card">
        <div class="tt-ov-card-head" style="gap:8px;flex-wrap:wrap;">
          <strong>📈 城鎮統計圖表</strong>
          <span class="tt-ov-sub">累計 ${te.stats?.taxCycles || 0} 回・${te.stats?.totalTaxCoins || 0}🪙</span>
          ${taxBtnHtml}
        </div>
        <div class="tt-ov-donuts">
          <div class="tt-donut-item">
            <svg viewBox="0 0 68 68" class="tt-donut-svg" aria-hidden="true">
              <circle cx="34" cy="34" r="${ringR}" class="tt-donut-bg" />
              <circle cx="34" cy="34" r="${ringR}" class="tt-donut-fg is-land" stroke-dasharray="${landDash.toFixed(1)} ${ringC.toFixed(1)}" />
              <text x="34" y="38" text-anchor="middle" class="tt-donut-txt">${landPct}%</text>
            </svg>
            <div><strong>土地開墾</strong><small>${unlockedCnt} / ${totalLand} 格</small></div>
          </div>
          <div class="tt-donut-item">
            <svg viewBox="0 0 68 68" class="tt-donut-svg" aria-hidden="true">
              <circle cx="34" cy="34" r="${ringR}" class="tt-donut-bg" />
              <circle cx="34" cy="34" r="${ringR}" class="tt-donut-fg is-active" stroke-dasharray="${actDash.toFixed(1)} ${ringC.toFixed(1)}" />
              <text x="34" y="38" text-anchor="middle" class="tt-donut-txt">${activePct}%</text>
            </svg>
            <div><strong>建築運作率</strong><small>${activeCnt} / ${totalBlds} 棟正常</small></div>
          </div>
        </div>
        <div class="tt-ov-bars">${barsHtml}</div>
      </section>

      <section class="tt-ov-card">
        <div class="tt-ov-card-head">
          <strong>🌿 資源與強化樹狀圖</strong>
          <span class="tt-ov-sub">總倍率 ×${evalRes.globalYieldMult}</span>
        </div>
        <div class="tt-ov-tree">
          <div class="tt-tree-col">
            <div class="tt-tree-col-lbl">🌱 一階原料</div>
            ${t1Mats.map(renderTreeNode).join("")}
          </div>
          <div class="tt-tree-conn" aria-hidden="true">
            <svg viewBox="0 0 28 120" preserveAspectRatio="none">
              <path d="M0,24 C14,24 14,60 28,60 M0,60 L28,60 M0,96 C14,96 14,60 28,60" fill="none" stroke="rgba(124,108,82,0.45)" stroke-width="2" />
            </svg>
          </div>
          <div class="tt-tree-col">
            <div class="tt-tree-col-lbl">⚙️ 二階產物</div>
            ${t2Mats.map(renderTreeNode).join("")}
          </div>
          <div class="tt-tree-conn" aria-hidden="true">
            <svg viewBox="0 0 28 120" preserveAspectRatio="none">
              <path d="M0,30 C14,30 14,60 28,60 M0,90 C14,90 14,60 28,60" fill="none" stroke="rgba(45,126,94,0.45)" stroke-width="2" />
            </svg>
          </div>
          <div class="tt-tree-col">
            <div class="tt-tree-col-lbl">✨ 強化增益</div>
            ${buffNodes}
          </div>
        </div>
      </section>
    </div>

    <div class="tt-ov-card tt-ov-prod-card">
      <div class="tt-ov-card-head">
        <strong>🏘️ 建築產線清單</strong>
        <span class="tt-ov-sub">${totalBlds} 棟</span>
      </div>
      <div class="tt-ov-prod-list">${placedRows || '<div class="tt-ov-empty">尚未建造建築</div>'}</div>
    </div>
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
      ? `交出 ${swapRate.giveQty} 份「${giveDef.name}」➔ 換 ${swapRate.getQty} 份「${getDef.name}」${swapRate.isDowngrade ? " ⚠️（高換低・較不划算）" : ""}`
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
        <span class="tt-tp-sec-head tt-sec-head-left" data-tt-tip="tp_barter_guide" style="margin:0;cursor:help;">🔄 免金幣以物易物</span>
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

  const cycleBtn = e.target.closest("[data-tp-cycle-dist]");
  if (cycleBtn) {
    const dir = Number(cycleBtn.dataset.tpCycleDist || 1);
    const te = ensureTownEngineDefaults(p);
    const isAdmin = p.role === "admin";
    const cycleList = [...(_activeTab !== "techtree" ? ["plaza"] : []), ...DISTRICT_ORDER.filter((id) => Boolean(getDistrictExact(id)) && (isAdmin || (te.unlockedDistricts || []).includes(id)))];
    if (cycleList.length > 1) {
      const curKey = _viewingPlaza ? "plaza" : te.activeDistrictId;
      const curIdx = Math.max(0, cycleList.indexOf(curKey));
      const nextId = cycleList[(curIdx + dir + cycleList.length) % cycleList.length];
      _ctx?.onBeforeTabSwitch?.();
      if (nextId === "plaza") {
        _viewingPlaza = true;
        if (GLOBAL_NAV_TABS.has(_activeTab)) _activeTab = "overview";
        renderTownPlanner();
      } else {
        _busy = true;
        try {
          const res = unlockOrSwitchDistrict(p, nextId);
          if (res.ok) {
            _viewingPlaza = false;
            if (GLOBAL_NAV_TABS.has(_activeTab)) _activeTab = "overview";
            await _ctx.saveProfile(p);
            _ctx.renderHud();
            renderHudTownPill();
            renderTownPlanner();
          }
        } finally {
          _busy = false;
        }
      }
    }
    return;
  }

  const navBtn = e.target.closest("[data-tp-nav]");
  if (navBtn) {
    _ctx?.onBeforeTabSwitch?.();
    const nextTab = navBtn.dataset.tpNav;
    if (_activeTab === "events" && nextTab !== "events") stopRetentionTimers();
    if (_activeTab === "arena" && nextTab !== "arena") stopArenaTransientState();
    _viewingPlaza = false;
    _activeTab = nextTab;
    setPlannerFeedback("");
    renderTownPlanner();
    return;
  }

  const tabBtn = e.target.closest("[data-tp-tab]");
  if (tabBtn) {
    _ctx?.onBeforeTabSwitch?.();
    const nextTab = tabBtn.dataset.tpTab;
    if (_activeTab === "events" && nextTab !== "events") stopRetentionTimers();
    if (_activeTab === "arena" && nextTab !== "arena") stopArenaTransientState();
    _activeTab = nextTab;
    setPlannerFeedback("");
    renderTownPlanner();
    return;
  }

  const collectTaxBtn = e.target.closest("[data-tp-collect-tax]");
  if (collectTaxBtn) {
    const res = collectManualTax(p);
    if (res?.ok) {
      await _ctx?.saveProfile?.(p);
      _ctx?.onTownMutated?.();
      const prodTxt = res.produced?.length ? ` · 產物：${res.produced.join("、")}` : "";
      const xpTxt = res.xp > 0 ? ` · +${res.xp} XP` : "";
      setPlannerFeedback(`💰 已主動收取稅收 +${res.coins} 🪙${xpTxt}${prodTxt}！`, false);
      renderTownPlanner();
      if (res.triggerMonsterPity) {
        setTimeout(() => _ctx?.onTaxCyclePity?.(), 700);
      }
    } else if (res?.error) {
      setPlannerFeedback(res.error, true);
    }
    return;
  }

  const jumpCellBtn = e.target.closest("[data-tp-jump-cell]");
  if (jumpCellBtn) {
    const key = jumpCellBtn.dataset.tpJumpCell;
    const { district } = getActiveDistrictAndState(p);
    closeTownPlannerModal();
    _ctx?.enterDistrict3DView?.(district.districtId, { openEditor: true, selectTileKey: key });
    return;
  }

  const walk3dEditBtn = e.target.closest("[data-tp-walk-3d-edit]");
  if (walk3dEditBtn) {
    const targetDid = walk3dEditBtn.dataset.tpWalk3dEdit;
    closeTownPlannerModal();
    _ctx?.enterDistrict3DView?.(targetDid, { openEditor: true });
    return;
  }

  const walk3dBtn = e.target.closest("[data-tp-walk-3d]");
  if (walk3dBtn) {
    const targetDid = walk3dBtn.dataset.tpWalk3d;
    closeTownPlannerModal();
    _ctx?.enterDistrict3DView?.(targetDid);
    return;
  }

  const selAndGridBtn = e.target.closest("[data-tp-select-and-grid]");
  if (selAndGridBtn) {
    const id = selAndGridBtn.dataset.tpSelectAndGrid;
    const { district } = getActiveDistrictAndState(p);
    const def = getBuildingMap(district)[id];
    if (!def) return;
    const isAdmin = p.role === "admin";
    const chk = checkBuildingUnlocked(p, district, def);
    const inp = document.getElementById("tpTechTypeInput");
    if (inp) {
      inp.focus();
      inp.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }
    if (!isAdmin && !chk.unlocked) {
      setPlannerFeedback(`🔒 「${def.name}」尚未解鎖！請先讓前置建築運作：${chk.missing.join("、")}`, true);
    } else {
      setPlannerFeedback(`⌨️ 請在上方輸入框打出「${def.name}」並按 Enter 前往 3D 建造！`, false);
    }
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
