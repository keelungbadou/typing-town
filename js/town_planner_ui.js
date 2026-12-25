// 《紙雕小鎮：打字物語》知識城鎮規劃與經濟系統 UI 控制器（Phase 1 完整加固版）
// 支援：原料與稅收總覽、每日黃金時段、市集以物易物（含防套利與匯率預覽）、推土機保星搬遷／防卡關拆除、建築師提示

import {
  DAILY_BOOST_ROUNDS,
  RELOCATE_FEE_COINS,
  DEMOLISH_FEE_COINS,
  ARCHITECT_HINT_COINS,
  loadAllDistricts,
  ensureTownEngineDefaults,
  getActiveDistrictAndState,
  isMaterialUnlockedForBarter,
  getBarterBuyPrice,
  getBarterSwapRatio,
  barterBuyMaterial,
  barterSwapMaterials,
  relocateDistrictBuilding,
  demolishDistrictBuilding,
  requestArchitectHint,
  getTotalEmpireProsperity,
} from "./town_economy.js";
import { cellKey, getBuildingMap, getTerrainAt } from "./rule_evaluator.js";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let _ctx = null;
let _activeTab = "overview";
let _swapGiveId = "";
let _swapGetId = "";
let _relocateFromKey = "";
let _lastArchitectHint = null;
let _hintTargetBldId = "";
let _busy = false;

export function initTownPlannerUI(ctx) {
  _ctx = ctx;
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

export function openTownPlannerModal(tab = "") {
  const p = _ctx?.getProfile?.();
  if (!p) return;
  ensureTownEngineDefaults(p);
  if (tab) _activeTab = tab;
  const modal = document.getElementById("townPlannerModal");
  if (!modal) return;
  modal.classList.remove("hidden");
  _ctx?.onOpen?.();
  renderTownPlanner();
}

export function closeTownPlannerModal() {
  const modal = document.getElementById("townPlannerModal");
  if (!modal || modal.classList.contains("hidden")) return;
  modal.classList.add("hidden");
  _relocateFromKey = "";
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

export function renderTownPlanner() {
  const p = _ctx?.getProfile?.();
  if (!p) return;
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
    loadAllDistricts([te?.activeDistrictId || "science_ecosystem_v1"]).then((loaded) => {
      if (loaded?.length && isTownPlannerOpen()) renderTownPlanner();
    });
    return;
  }

  const titleEl = document.getElementById("townPlannerTitle");
  if (titleEl) {
    titleEl.innerHTML = `<img src="${esc(district.emblemSprite || "assets/district_sprites/world_eco.webp")}" class="tt-tp-title-ico" alt="" /> ${esc(district.districtName)} <span class="tt-tp-sub-badge">${esc(district.districtSubtitle || "")}</span>`;
  }

  const boostLeft = Math.max(0, DAILY_BOOST_ROUNDS - (te.dailyBoost?.used || 0));
  const summaryEl = document.getElementById("townPlannerSummary");
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">💰 每回合稅收</span>
        <strong>+${evalRes.totalCoinsPerCycle} 🪙</strong>
      </div>
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">🏘️ 運作建築</span>
        <strong>${evalRes.activeCount} 棟${evalRes.inactiveCount > 0 ? ` <em class="is-warn">(${evalRes.inactiveCount} 停擺)</em>` : ""}</strong>
      </div>
      <div class="tt-tp-stat">
        <span class="tt-tp-stat-lbl">✨ 繁榮度</span>
        <strong>${getTotalEmpireProsperity(p)}</strong>
      </div>
      <div class="tt-tp-stat ${boostLeft > 0 ? "is-boost" : ""}">
        <span class="tt-tp-stat-lbl">🔥 每日雙倍原料</span>
        <strong>${boostLeft > 0 ? `剩 ${boostLeft} / ${DAILY_BOOST_ROUNDS} 局` : "今日已領完 (1× 無限玩)"}</strong>
      </div>
    `;
  }

  const tabsEl = document.getElementById("townPlannerTabs");
  const tabs = [
    { id: "overview", label: "📦 原料與稅收" },
    { id: "barter", label: "🧺 市集以物易物" },
    { id: "tools", label: "🚜 搬遷與建築師提示" },
  ];
  if (!tabs.some((t) => t.id === _activeTab)) _activeTab = "overview";
  if (tabsEl) {
    tabsEl.innerHTML = tabs.map((t) => `
      <button type="button" role="tab" aria-selected="${_activeTab === t.id ? "true" : "false"}" class="tt-tp-tab ${_activeTab === t.id ? "active" : ""}" data-tp-tab="${t.id}">${t.label}</button>
    `).join("");
  }

  if (!bodyEl) return;
  if (_activeTab === "overview") bodyEl.innerHTML = renderOverviewTab(p, te, district, dState, evalRes);
  else if (_activeTab === "barter") bodyEl.innerHTML = renderBarterTab(p, te, district);
  else if (_activeTab === "tools") bodyEl.innerHTML = renderToolsTab(p, te, district, dState, evalRes);
  renderHudTownPill();
}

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

    <div class="tt-tp-sec-head">🌱 一階學科原料庫存（走進商店打字採集）</div>
    <div class="tt-tp-mat-grid">${t1Mats.map(renderMatCard).join("")}</div>

    <div class="tt-tp-sec-head">⚙️ 二階合成產物庫存（運作中工坊自動產出）</div>
    <div class="tt-tp-mat-grid">${t2Mats.map(renderMatCard).join("")}</div>

    <div class="tt-tp-sec-head">🏘️ 城鎮運作產線明細（總倍率 ×${evalRes.globalYieldMult}）</div>
    <div class="tt-tp-placed-list">${placedList || '<p class="muted">尚未建造核心建築喔！</p>'}</div>
  `;
}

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
      ? "🔒 需先蓋二階工坊"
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
      : `🔒 需先建成產出「${getDef.name}」的二階工坊才可兌換`)
    : "請選擇兩種不同的原料";

  return `
    <div class="tt-tp-banner">
      <img src="assets/district_sprites/icon_barter.webp" class="tt-tp-sprite-md" alt="" />
      <div class="tt-tp-banner-text">
        <strong>🧺 市集以物易物（防卡關潤滑劑）</strong><br/>
        缺料時可用 <b>2 份多餘原料免金幣換 1 份缺料</b>，或用城鎮稅收金幣救急補料（二階產物需先解鎖對應工坊）。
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
          不確定某棟建築要蓋在哪格最賺、或怎麼符合學科規則嗎？讓紙雕建築師直接幫你算出最佳落點！
        </div>
      </div>
      <div class="tt-tp-swap-row">
        <select class="tt-pop-select" data-tp-hint-bld>
          ${allBlds.map((b) => `<option value="${esc(b.id)}" ${b.id === _hintTargetBldId ? "selected" : ""}>T${b.tier} ${esc(b.name)}</option>`).join("")}
        </select>
        <button type="button" class="tt-btn-primary tt-btn-sm" data-tp-ask-hint>${hintFeeLabel}</button>
      </div>
      ${_lastArchitectHint ? `<div class="tt-tp-hint-result">${esc(_lastArchitectHint.reason)}</div>` : ""}
    </div>

    <div class="tt-tp-sec-head" style="display:flex;align-items:center;gap:6px;">
      <img src="assets/district_sprites/icon_bulldozer.webp" style="width:24px;height:24px;" alt="" />
      <span>推土機搬遷與拆屋重蓋（搬遷保留星級・拆除退還 50% 原料）</span>
    </div>
    <div class="tt-tp-placed-list">${placedRows || '<p class="muted">目前還沒有建築可以調整喔！</p>'}</div>
  `;
}

function onModalChange(e) {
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

async function onModalClick(e) {
  const modal = document.getElementById("townPlannerModal");
  if (e.target === modal) {
    closeTownPlannerModal();
    return;
  }
  const p = _ctx?.getProfile?.();
  if (!p) return;

  if (e.target.closest("[data-tp-retry-load]")) {
    await loadAllDistricts([p?.townEngine?.activeDistrictId || "science_ecosystem_v1"]);
    renderTownPlanner();
    return;
  }

  const tabBtn = e.target.closest("[data-tp-tab]");
  if (tabBtn) {
    _activeTab = tabBtn.dataset.tpTab;
    setPlannerFeedback("");
    renderTownPlanner();
    return;
  }

  const relocPick = e.target.closest("[data-tp-reloc-pick]");
  if (relocPick) {
    const k = relocPick.dataset.tpRelocPick;
    _relocateFromKey = (_relocateFromKey === k) ? "" : k;
    renderTownPlanner();
    return;
  }

  if (_busy) return;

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
      setPlannerFeedback(`✅ 市集補貨「${res.mat.name}」×1${res.price > 0 ? `（-${res.price} 🪙）` : "（管理員免費）"}！`);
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

  const relocTo = e.target.closest("[data-tp-reloc-to]");
  if (relocTo && _relocateFromKey) {
    _busy = true;
    try {
      const [fr, fc] = _relocateFromKey.split(",").map(Number);
      const [tr, tc] = relocTo.dataset.tpRelocTo.split(",").map(Number);
      const res = relocateDistrictBuilding(p, fr, fc, tr, tc);
      if (!res.ok) {
        setPlannerFeedback(res.error, true);
        return;
      }
      _relocateFromKey = "";
      _lastArchitectHint = null;
      await _ctx.saveProfile(p);
      _ctx.renderHud();
      setPlannerFeedback(`🚜 搬遷完成！星級已完整保留，目前城鎮稅收 +${res.evalRes.totalCoinsPerCycle} 🪙/回！`);
      renderTownPlanner();
    } finally {
      _busy = false;
    }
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
      if (!confirmed) return;
      const res = demolishDistrictBuilding(p, r, c);
      if (!res.ok) {
        setPlannerFeedback(res.error, true);
        return;
      }
      _relocateFromKey = "";
      _lastArchitectHint = null;
      await _ctx.saveProfile(p);
      _ctx.renderHud();
      setPlannerFeedback(`🧱 已拆除「${res.def?.name || "建築"}」，退還原料：${res.refunded.join("、") || "無"}！`);
      renderTownPlanner();
    } finally {
      _busy = false;
    }
    return;
  }

  if (e.target.closest("[data-tp-ask-hint]")) {
    _busy = true;
    try {
      const res = requestArchitectHint(p, _hintTargetBldId);
      if (!res.ok) {
        setPlannerFeedback(res.error, true);
        return;
      }
      _lastArchitectHint = res.hint;
      await _ctx.saveProfile(p);
      _ctx.renderHud();
      setPlannerFeedback(res.usedFree ? "🧭 已消耗 1 次免費建築師提示！" : `🧭 已支付 ${ARCHITECT_HINT_COINS} 🪙 取得建築師落點建議！`);
      renderTownPlanner();
    } finally {
      _busy = false;
    }
    return;
  }
}
