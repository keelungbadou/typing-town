// 《紙雕小鎮：打字物語》Phase 4 世界地圖（多主題分鎮切換）＋ 知識競技場（舊跨年段題庫獨立懸賞入口）
// 嚴格遵守《Typing-Town 遊戲核心重構設計規格書》§4.2、§5.4 與經濟紅線：
// 1) 世界地圖跨分鎮完全共享金幣、紙娃娃衣櫥、稱號、全圖鑑與等級，絕不洗掉重來
// 2) 既有 1,145+ 跨年段學科題庫獨立收納於「📚 知識競技場」，答對僅發放 XP 與每日限量一階原料，零直接撒幣、不干擾主線商店打字心流

import {
  ARENA_DAILY_MAT_CAP,
  ensureTownEngineDefaults,
  getWorldDistrictCards,
  unlockOrSwitchDistrict,
  claimArenaQuizReward,
  computeEncyclopediaStats,
  getTotalEmpireProsperity,
  getActiveTitleObj,
} from "./town_economy.js";
import {
  ensureGradeQuestionBanks,
  isGradeQuestionBankLoaded,
  getLegacyArenaCounts,
  drawLegacyArenaQuestion,
} from "./town_data.js";
import { attachImeSafeInput } from "./typing_engine.js";
import { clearDynamicRichTips, setDynamicRichTip } from "./rich_tooltip.js";
import { appendEduAttemptToProfile } from "./edu_domains.js";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const DISTRICT_RULE_BADGE = {
  science_ecosystem_v1: { badge: "生態鏈與地形", detail: "生態食物鏈、水源與綠能選址" },
  english_harbor_v1: { badge: "句型排列與配方", detail: "英文 S → V → O 句型商店街與句子成分配方" },
  math_geometry_v1: { badge: "幾何與分數配平", detail: "面積周長最優化、分數供水 1.0 與預算配平" },
};

let _ctxRef = null;
let _renderCb = null;
let _setFeedbackCb = null;
let _isPlannerOpenCb = () => false;
let _isArenaViewActiveCb = () => false;
let _runWithBusyLockCb = async (fn) => fn();
let _onDistrictSwitchedCb = null;

// 知識競技場本地互動狀態
let _arenaSubject = "math";
let _arenaGrade = 0; // 0 表示尚未初始化，首次打開跟隨學生年段
let _arenaLoading = false;
let _arenaLoadSeq = 0;
const _arenaLoadFailedGrades = new Set();
let _arenaQuestion = null;
let _arenaShowHint = false;
let _arenaResult = null; // null | { ok, userAnswer, answer, knowledge, rewardMsg }
let _arenaSubmitting = false;
let _arenaImeBinding = null;
let _arenaCleanupFns = [];
let _arenaFocusTimer = 0;
let _arenaIsComposing = false;
let _arenaLastCompEndAt = 0;
let _arenaWantAutoFocusInput = true;

function formatAntiCheatMsg(reason) {
  if (reason === "voice") {
    return "🎤 知識競技場禁止語音聽寫或自動填入，請親手用鍵盤逐字輸入喔！";
  }
  return "🛡️ 請親手鍵盤打字作答，不可複製貼上或拖曳喔！";
}

export function configureWorldArenaUI({
  ctx,
  rerender,
  setFeedback,
  isPlannerOpen,
  isArenaViewActive,
  runWithBusyLock,
  onDistrictSwitched,
}) {
  _ctxRef = ctx;
  _renderCb = rerender;
  _setFeedbackCb = setFeedback;
  _isPlannerOpenCb = typeof isPlannerOpen === "function" ? isPlannerOpen : () => true;
  _isArenaViewActiveCb = typeof isArenaViewActive === "function" ? isArenaViewActive : () => false;
  _runWithBusyLockCb = typeof runWithBusyLock === "function" ? runWithBusyLock : async (fn) => fn();
  _onDistrictSwitchedCb = typeof onDistrictSwitched === "function" ? onDistrictSwitched : null;
}

export function stopArenaTransientState() {
  _arenaIsComposing = false;
  _arenaSubmitting = false;
  if (_arenaFocusTimer) {
    clearTimeout(_arenaFocusTimer);
    _arenaFocusTimer = 0;
  }
  while (_arenaCleanupFns.length) {
    const fn = _arenaCleanupFns.pop();
    try { fn(); } catch (_) {}
  }
  if (_arenaImeBinding) {
    try { _arenaImeBinding.destroy?.(); } catch (_) {}
    _arenaImeBinding = null;
  }
}

export function isArenaResultShowing() {
  return Boolean(_arenaResult);
}

export function shouldArenaAutoFocusInput() {
  return Boolean(_arenaWantAutoFocusInput && !_arenaLoading && !_arenaResult && _arenaQuestion);
}

/**
 * 競技場答案正規化：
 * - 全形英數與數學符號（．：／－）轉半形
 * - 保留小數點 `.`、時間冒號 `:`、分數斜線 `/` 與負號 `-`，杜絕 314 誤判為 31.4 或全形 ３：４０ 誤判錯！
 */
function normalizeArenaAnswer(s) {
  return String(s || "")
    .trim()
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/．/g, ".")
    .replace(/：/g, ":")
    .replace(/／/g, "/")
    .replace(/[－—]/g, "-")
    .replace(/[\s　,?!，。？！、；;「」『』（）()~～'"]/g, "")
    .replace(/\.+$/g, "")
    .toLowerCase();
}

function isPureFractionText(raw) {
  return /^\s*-?\d+\s*[/／]\s*\d+\s*$/.test(String(raw || ""));
}

function isArenaAnswerCorrect(userRaw, targetRaw) {
  const u = normalizeArenaAnswer(userRaw);
  const t = normalizeArenaAnswer(targetRaw);
  if (!u || !t) return false;
  if (u === t) return true;
  // 數值精準比對（支援等值小數如 6.20 === 6.2，但嚴格區分 314 !== 31.4）
  const numRe = /^-?\d+(\.\d+)?$/;
  if (numRe.test(u) && numRe.test(t)) {
    return Number(u) === Number(t);
  }
  // 支援多解格式（如 "5｜五" 或 "am / is"），但絕不切割純分數（如 "1/2"）！
  if (!isPureFractionText(targetRaw)) {
    const alts = String(targetRaw || "")
      .split(/[|｜]|\s+[/／]\s+|／/)
      .map((x) => normalizeArenaAnswer(x))
      .filter(Boolean);
    if (alts.length > 1) {
      if (alts.includes(u)) return true;
      if (numRe.test(u) && alts.some((a) => numRe.test(a) && Number(a) === Number(u))) return true;
    }
  }
  return false;
}

// =========================================================================
// TAB: 🌍 世界地圖（多主題分鎮切換 + 全帳號共通典藏看板）
// =========================================================================
export function renderWorldMapTab(p, te) {
  clearDynamicRichTips("wm_");
  const cards = getWorldDistrictCards(p);
  const empireProsperity = getTotalEmpireProsperity(p);
  const enc = computeEncyclopediaStats(p);
  const activeTitle = getActiveTitleObj(p);
  const wardrobeCnt = Array.isArray(p?.ownedWardrobe) ? p.ownedWardrobe.length : 0;
  const isAdmin = p?.role === "admin";

  setDynamicRichTip("wm_empire_tip", {
    icon: "🌍",
    title: "跨學科城鎮帝國說明",
    badge: "跨分鎮共享進度",
    sections: [
      { label: "🚂 自由往返", items: ["隨時透過世界地圖、螢幕左右「‹ / ›」或標題「◀ / ▶」穿梭所有已開拓分鎮"] },
      { label: "💎 100% 共通典藏", items: ["金幣、紙娃娃衣櫥、稱號、全圖鑑與等級全帳號完全共享"] },
    ],
  });

  const cardsHtml = cards.map((item) => {
    const d = item.district;
    const ruleMeta = DISTRICT_RULE_BADGE[d.districtId] || { badge: "資料驅動分鎮", detail: d.districtSubtitle || "" };
    const wonders = (d.buildings || []).filter((b) => Number(b.tier) === 3);
    const wonderTxt = wonders.map((w) => w.name).join("、") || "終極奇觀";

    const gate = item.gate || { mode: "plaza", reqCoins: item.reqCoins || 0, coinsHave: Math.max(0, Math.floor(Number(p?.coins || 0))), reqs: [], townChecks: [] };
    const coinsHave = gate.coinsHave;
    const coinsPct = gate.reqCoins > 0 ? Math.min(100, Math.round((coinsHave / gate.reqCoins) * 100)) : 100;

    const dStatusBadge = item.active ? "📍 目前所在" : (item.unlocked ? "✅ 已開拓" : (item.canUnlock ? "✨ 可開拓" : "🔒 尚未達標"));
    const dTipSections = [
      { label: "📐 核心玩法", items: [ruleMeta.detail, d.districtSubtitle || ""].filter(Boolean) },
      { label: "👑 終極奇觀", items: [wonderTxt] },
    ];
    if (!item.unlocked) {
      const reqItems = [];
      if (gate.mode === "plaza") {
        (gate.reqs || []).forEach((r) => reqItems.push(`${r.done ? "✅" : "⏳"} ${r.label}：${r.cur}/${r.need}${r.unit === "Lv." ? "" : r.unit}`));
      } else {
        (gate.townChecks || []).forEach((c) => {
          reqItems.push(`${c.doneBld ? "✅" : "⏳"} ${c.districtName}運作建築：${c.activeCount}/${c.needActive}`);
          reqItems.push(`${c.doneProsp ? "✅" : "⏳"} ${c.districtName}繁榮度：${c.prosperity}/${c.needProsperity}`);
        });
      }
      if (gate.reqCoins > 0) reqItems.push(`${coinsHave >= gate.reqCoins ? "✅" : "🪙"} 船票金幣：${coinsHave}/${gate.reqCoins}`);
      if (reqItems.length) dTipSections.push({ label: "🔓 開拓條件", tone: item.canUnlock ? "ok" : "warn", items: reqItems });
    }
    const dTip = setDynamicRichTip(`wm_dist_${d.districtId}`, {
      icon: d.districtId === "science_ecosystem_v1" ? "🌿" : (d.districtId === "english_harbor_v1" ? "⚓" : "📐"),
      title: d.districtName,
      badge: dStatusBadge,
      kv: item.unlocked ? [
        { k: "💰 每回稅收", v: `+${item.coinsPerCycle} 🪙` },
        { k: "✨ 繁榮度", v: `${item.prosperity}` },
        { k: "🏘️ 運作建築", v: `${item.activeBuildings}棟${item.inactiveBuildings > 0 ? ` (${item.inactiveBuildings}⚠️)` : ""}` },
        { k: "🗺️ 已開土地", v: `${item.unlockedLand}/${item.totalLand}` },
      ] : undefined,
      sections: dTipSections,
      footer: item.unlocked ? "點擊地標直接前往此城鎮" : (item.canUnlock ? (isAdmin ? "點擊免費開拓此城鎮" : "點擊立即開拓此城鎮") : "達成上述條件後即可開拓"),
    });

    let actionHtml = "";
    if (!item.unlocked && item.canUnlock) {
      const btnText = isAdmin
        ? "管理員免費開拓"
        : (gate.reqCoins > 0 ? `開拓本鎮（${gate.reqCoins} 🪙）` : "免費開拓（任選第一座）");
      actionHtml = `<div class="tt-wm-actions"><button type="button" class="tt-btn tt-btn-primary tt-wm-btn" data-tp-world-go="${esc(d.districtId)}">🚢 ${btnText}</button></div>`;
    } else if (!item.unlocked) {
      let lackTxt = "尚未達標";
      if (gate.mode === "plaza") {
        const miss = (gate.reqs || []).filter((r) => !r.done).map((r) => `${r.label} ${r.cur}/${r.need}`);
        lackTxt = miss.length ? `先經營主鎮（${miss.join("・")}）` : (coinsHave < gate.reqCoins ? `金幣差 ${gate.reqCoins - coinsHave}🪙` : "尚未達標");
      } else {
        const unready = (gate.townChecks || []).find((c) => !c.done);
        if (unready) {
          const ps = [];
          if (!unready.doneBld) ps.push(`建築 ${unready.activeCount}/${unready.needActive}`);
          if (!unready.doneProsp) ps.push(`繁榮 ${unready.prosperity}/${unready.needProsperity}`);
          lackTxt = `先完成「${unready.districtName}」（${ps.join("・")}）`;
        } else if (coinsHave < gate.reqCoins) {
          lackTxt = `船票差 ${gate.reqCoins - coinsHave}🪙`;
        }
      }
      actionHtml = `<div class="tt-wm-actions"><button type="button" class="tt-btn tt-btn-ghost tt-wm-btn" disabled>🔒 ${esc(lackTxt)}</button></div>`;
    }

    const reqRowsHtml = (() => {
      if (gate.mode === "plaza") {
        return (gate.reqs || []).map((r) => {
          const pct = r.need > 0 ? Math.min(100, Math.round((r.cur / r.need) * 100)) : 100;
          return `
            <div class="tt-wm-req-row">
              <span>${r.done ? "✅" : "⏳"} ${esc(r.label)}（${r.cur}/${r.need}${esc(r.unit === "Lv." ? "" : r.unit)}）</span>
              <div class="tt-wm-bar" role="progressbar" aria-label="${esc(r.label)}進度" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
            </div>`;
        }).join("");
      }
      const townRows = (gate.townChecks || []).map((c) => {
        const bPct = Math.min(100, Math.round((c.activeCount / c.needActive) * 100));
        const pPct = Math.min(100, Math.round((c.prosperity / c.needProsperity) * 100));
        return `
          <div class="tt-wm-req-row">
            <span>${c.doneBld ? "✅" : "⏳"} ${esc(c.districtName)}運作建築（${c.activeCount}/${c.needActive}）</span>
            <div class="tt-wm-bar" role="progressbar" aria-valuenow="${bPct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${bPct}%"></i></div>
          </div>
          <div class="tt-wm-req-row">
            <span>${c.doneProsp ? "✅" : "⏳"} ${esc(c.districtName)}繁榮度（${c.prosperity}/${c.needProsperity}）</span>
            <div class="tt-wm-bar" role="progressbar" aria-valuenow="${pPct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pPct}%"></i></div>
          </div>`;
      }).join("");
      const ticketRow = gate.reqCoins > 0 ? `
        <div class="tt-wm-req-row">
          <span>${coinsHave >= gate.reqCoins ? "✅" : "🪙"} 船票（${coinsHave}/${gate.reqCoins}）</span>
          <div class="tt-wm-bar" role="progressbar" aria-label="船票金幣進度" aria-valuenow="${coinsPct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${coinsPct}%"></i></div>
        </div>` : "";
      return townRows + ticketRow;
    })();

    const cardClickAttrs = item.unlocked
      ? `data-tp-walk-3d="${esc(d.districtId)}" role="button" tabindex="0"`
      : "";

    return `
      <div class="tt-wm-card ${item.active ? "is-active" : (item.unlocked ? "is-unlocked is-clickable" : "is-locked")}" ${cardClickAttrs} data-tt-tip="${dTip}">
        <div class="tt-wm-card-top">
          <div class="tt-wm-island-wrap">
            <img src="${esc(d.emblemSprite)}" alt="${esc(d.districtName)}" class="tt-wm-island-img ${item.unlocked ? "" : "is-locked-img"}" />
          </div>
          <div class="tt-wm-card-head">
            <div class="tt-wm-title-row">
              <h4 class="tt-sec-head-left">${esc(d.districtName)}</h4>
              <span class="tt-badge ${item.active ? "is-ok" : (item.unlocked ? "is-ok" : "is-warn")}">${item.active ? "📍 目前所在" : (item.unlocked ? "✅ 已開拓" : (item.canUnlock ? "✨ 可自由開拓" : "🔒 尚未達標"))}</span>
            </div>
            <div class="tt-wm-rule-pill">${esc(ruleMeta.badge)}</div>
          </div>
        </div>

        ${item.unlocked ? `
          <div class="tt-wm-metrics">
            <div class="tt-wm-metric"><span>💰 稅收</span><b>+${item.coinsPerCycle}🪙</b></div>
            <div class="tt-wm-metric"><span>✨ 繁榮</span><b>${item.prosperity}</b></div>
            <div class="tt-wm-metric"><span>🏘️ 建築</span><b>${item.activeBuildings}棟${item.inactiveBuildings > 0 ? `(${item.inactiveBuildings}⚠️)` : ""}</b></div>
            <div class="tt-wm-metric"><span>🗺️ 土地</span><b>${item.unlockedLand}/${item.totalLand}</b></div>
          </div>
        ` : `
          <div class="tt-wm-reqs">
            ${reqRowsHtml}
          </div>
        `}

        ${actionHtml}
      </div>
    `;
  }).join("");

  const ps = _ctxRef?.getPlazaSummary?.() || {};
  const isPlazaActive = !cards.some((c) => c.active);
  const plazaTip = setDynamicRichTip("wm_dist_plaza", {
    icon: "🏡",
    title: "紙雕主小鎮",
    badge: isPlazaActive ? "📍 目前所在 · 主基地" : "✅ 主基地",
    kv: [
      { k: "🏘️ 商店", v: `${(ps.buildings || []).length} 間` },
      { k: "🌾 待收作物", v: `${ps.readyCrops || 0} 塊` },
      { k: "💡 燈具", v: `${ps.lamps || 0} 盞` },
      { k: "⚡ 能量", v: `${ps.energy ?? p?.energy ?? 0}` },
    ],
    sections: [
      { label: "✨ 核心機能", items: ["市政廳、麵包店、書局、郵局、車站與農田皆在此", "打字完成商店與農田任務可採集學科原料"] },
    ],
    footer: "點擊地標直接回到主小鎮",
  });

  // Top row cards (plaza + eco), bottom row cards (harbor + math), joined to map pins by SVG leader lines!
  const plazaStripHtml = `
    <button type="button" class="tt-wm-strip is-unlocked ${isPlazaActive ? "is-active" : ""}" data-wm-card="plaza" data-tp-walk-3d="plaza" data-tt-tip="${plazaTip}">
      <div class="tt-wm-strip-head">
        <span class="tt-wm-strip-title">🏡 紙雕主小鎮</span>
        <span class="tt-badge is-ok">${isPlazaActive ? "📍 目前所在" : "✅ 主基地"}</span>
      </div>
      <div class="tt-wm-strip-stats">
        <span>商店 <b>${(ps.buildings || []).length}間</b></span>
        <span>待收 <b>${ps.readyCrops || 0}塊</b></span>
        <span>燈具 <b>${ps.lamps || 0}盞</b></span>
        <span>能量 <b>⚡${ps.energy ?? p?.energy ?? 0}</b></span>
      </div>
    </button>
  `;
  const buildDistStrip = (item) => {
    if (!item) return `<div></div>`;
    const d = item.district;
    const ico = d.districtId === "science_ecosystem_v1" ? "🌿" : (d.districtId === "english_harbor_v1" ? "⚓" : "📐");
    const cls = item.active ? "is-active is-unlocked" : (item.unlocked ? "is-unlocked" : (item.canUnlock ? "is-can-unlock" : "is-locked"));
    const attr = item.unlocked
      ? `data-tp-walk-3d="${esc(d.districtId)}"`
      : (item.canUnlock ? `data-tp-world-go="${esc(d.districtId)}"` : "disabled");
    const badgeTxt = item.active ? "📍 目前所在" : (item.unlocked ? "✅ 已開拓" : (item.canUnlock ? "✨ 可開拓" : "🔒 未開拓"));
    const bodyHtml = item.unlocked
      ? `<div class="tt-wm-strip-stats">
          <span>稅收 <b>+${item.coinsPerCycle}🪙</b></span>
          <span>繁榮 <b>${item.prosperity}</b></span>
          <span>建築 <b>${item.activeBuildings}棟</b></span>
          <span>土地 <b>${item.unlockedLand}/${item.totalLand}</b></span>
        </div>`
      : `<div class="tt-wm-strip-stats is-lock">
          <span>${item.canUnlock ? (isAdmin ? "點擊免費開拓" : (item.gate?.reqCoins > 0 ? `點擊開拓（${item.gate.reqCoins}🪙）` : "點擊免費開拓")) : "滑過地標查看解鎖條件"}</span>
        </div>`;
    return `
      <button type="button" class="tt-wm-strip ${cls}" data-wm-card="${esc(d.districtId)}" ${attr} data-tt-tip="wm_dist_${esc(d.districtId)}">
        <div class="tt-wm-strip-head">
          <span class="tt-wm-strip-title">${item.unlocked ? ico : "🔒"} ${esc(d.districtName)}</span>
          <span class="tt-badge ${item.unlocked ? "is-ok" : "is-warn"}">${badgeTxt}</span>
        </div>
        ${bodyHtml}
      </button>
    `;
  };
  const cardById = Object.fromEntries(cards.map((c) => [c.district.districtId, c]));

  // Pure clickable anchor dots right on each landmark heart (NO text pills covering the artwork; tooltips live on the 4 stat cards!)
  const WORLD_PIN_POS = {
    plaza: { left: 26, top: 27, label: "紙雕主小鎮" },
    science_ecosystem_v1: { left: 85, top: 26, label: "翡翠生態鎮" },
    english_harbor_v1: { left: 26, top: 73, label: "英語商業港" },
    math_geometry_v1: { left: 81, top: 62, label: "數學幾何城" },
  };
  const pinsHtml = [
    `<button type="button" class="tt-wm-pin is-dot-only is-unlocked ${isPlazaActive ? "is-active" : ""}" data-wm-pin="plaza" style="left:${WORLD_PIN_POS.plaza.left}%;top:${WORLD_PIN_POS.plaza.top}%;" data-tp-walk-3d="plaza" aria-label="前往${WORLD_PIN_POS.plaza.label}"></button>`,
    ...cards.map((item) => {
      const d = item.district;
      const pos = WORLD_PIN_POS[d.districtId];
      if (!pos) return "";
      const cls = item.active ? "is-active is-unlocked" : (item.unlocked ? "is-unlocked" : (item.canUnlock ? "is-can-unlock" : "is-locked"));
      const attr = item.unlocked
        ? `data-tp-walk-3d="${esc(d.districtId)}"`
        : (item.canUnlock ? `data-tp-world-go="${esc(d.districtId)}"` : "disabled");
      return `<button type="button" class="tt-wm-pin is-dot-only ${cls}" data-wm-pin="${esc(d.districtId)}" style="left:${pos.left}%;top:${pos.top}%;" ${attr} aria-label="${esc(d.districtName)}"></button>`;
    }),
  ].join("");

  return `
    <div class="tt-wm-atlas" id="wmAtlasWrap" role="region" aria-label="紙雕小鎮群島互動世界地圖">
      <svg id="wmLeaderSvg" class="tt-wm-leader-svg" aria-hidden="true"></svg>
      <div class="tt-wm-strip-row is-top">
        ${plazaStripHtml}
        ${buildDistStrip(cardById.science_ecosystem_v1)}
      </div>
      <div class="tt-wm-map-wrap is-atlas">
        <img id="wmAtlasImg" src="assets/district_sprites/world_map_bg.webp" alt="紙雕小鎮群島手繪地圖" class="tt-wm-map-img" draggable="false" />
        <div class="tt-wm-map-pins">${pinsHtml}</div>
      </div>
      <div class="tt-wm-strip-row is-bottom">
        ${buildDistStrip(cardById.english_harbor_v1)}
        ${buildDistStrip(cardById.math_geometry_v1)}
      </div>
    </div>
  `;
}

export function drawWorldMapLeaders() {
  const wrap = document.getElementById("wmAtlasWrap");
  const svg = document.getElementById("wmLeaderSvg");
  if (!wrap || !svg) return;
  const wRect = wrap.getBoundingClientRect();
  if (wRect.width < 10 || wRect.height < 10) return;
  svg.setAttribute("viewBox", `0 0 ${wRect.width} ${wRect.height}`);
  const pairs = [
    ["plaza", "top"],
    ["science_ecosystem_v1", "top"],
    ["english_harbor_v1", "bottom"],
    ["math_geometry_v1", "bottom"],
  ];
  const parts = [];
  for (const [id, side] of pairs) {
    const card = wrap.querySelector(`[data-wm-card="${id}"]`);
    const pin = wrap.querySelector(`[data-wm-pin="${id}"]`);
    if (!card || !pin) continue;
    const cRect = card.getBoundingClientRect();
    const pRect = pin.getBoundingClientRect();
    const x1 = (cRect.left + cRect.width / 2) - wRect.left;
    const y1 = (side === "top" ? cRect.bottom : cRect.top) - wRect.top;
    const x2 = (pRect.left + pRect.width / 2) - wRect.left;
    const y2 = (side === "top" ? pRect.top : pRect.bottom) - wRect.top;
    const isAct = pin.classList.contains("is-active");
    const col = isAct ? "#c98512" : "#7c6548";
    const midY = (y1 + y2) / 2;
    const dPath = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    parts.push(`<path d="${dPath}" fill="none" stroke="rgba(255,250,238,0.85)" stroke-width="${isAct ? 4.5 : 3.5}" stroke-linecap="round"/>`);
    parts.push(`<path d="${dPath}" fill="none" stroke="${col}" stroke-width="${isAct ? 2.4 : 1.7}" stroke-dasharray="${isAct ? "none" : "5 4"}" stroke-linecap="round"/>`);
    parts.push(`<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="3.2" fill="${col}" stroke="#fffaf0" stroke-width="1.2"/>`);
    parts.push(`<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.4" fill="${col}" stroke="#fffaf0" stroke-width="1.2"/>`);
  }
  svg.innerHTML = parts.join("");
}

// =========================================================================
// TAB: 📚 知識競技場（舊跨年段題庫獨立懸賞入口，與主線商店完全隔離！）
// =========================================================================
export function ensureArenaReady(p) {
  const userGrade = Number(_ctxRef?.getEffectiveGrade?.() || 5);
  if (!_arenaGrade) _arenaGrade = [3, 4, 5, 6].includes(userGrade) ? userGrade : 5;
  const loaded = isGradeQuestionBankLoaded(_arenaGrade);
  if (!loaded && !_arenaLoading && !_arenaLoadFailedGrades.has(_arenaGrade)) {
    loadArenaBankForGrade(_arenaGrade);
    return;
  }
  const stats = getLegacyArenaCounts(_arenaGrade);
  if (!_arenaQuestion && (stats.counts[_arenaSubject] || 0) > 0) {
    _arenaQuestion = drawLegacyArenaQuestion(_arenaSubject, _arenaGrade);
    _arenaShowHint = false;
    _arenaResult = null;
  }
}

async function loadArenaBankForGrade(grade) {
  const mySeq = ++_arenaLoadSeq;
  _arenaLoading = true;
  _arenaLoadFailedGrades.delete(grade);
  _arenaQuestion = null;
  _arenaResult = null;
  _arenaShowHint = false;
  if (_isArenaViewActiveCb()) _renderCb?.();
  let ok = false;
  try {
    ok = Boolean(await ensureGradeQuestionBanks(grade));
  } catch (_) {
    ok = false;
  } finally {
    if (mySeq !== _arenaLoadSeq) return;
    _arenaLoading = false;
    if (!ok && !isGradeQuestionBankLoaded(grade)) {
      _arenaLoadFailedGrades.add(grade);
    } else {
      _arenaQuestion = drawLegacyArenaQuestion(_arenaSubject, grade);
    }
    if (_isArenaViewActiveCb()) _renderCb?.();
  }
}

export function renderArenaTab(p, te, district) {
  ensureArenaReady(p);
  const stats = getLegacyArenaCounts(_arenaGrade || 5);
  const dailyLeft = Math.max(0, ARENA_DAILY_MAT_CAP - (te?.dailyEvents?.arenaMatClaimed || 0));
  const totalSolved = te?.stats?.arenaCorrect || 0;
  const isAdmin = p?.role === "admin";
  const failedThisGrade = _arenaLoadFailedGrades.has(_arenaGrade);

  const subjBtns = Object.values(stats.subjects).map((s) => {
    const cnt = stats.counts[s.id] || 0;
    const isAct = _arenaSubject === s.id;
    return `
      <button type="button" class="tt-arena-pill ${isAct ? "active" : ""}" aria-pressed="${isAct ? "true" : "false"}" data-tp-arena-subj="${s.id}">
        ${s.icon} ${s.label} <small>(${cnt})</small>
      </button>
    `;
  }).join("");

  const gradeBtns = [3, 4, 5, 6].map((g) => {
    const isAct = _arenaGrade === g;
    return `
      <button type="button" class="tt-arena-grade-pill ${isAct ? "active" : ""}" aria-pressed="${isAct ? "true" : "false"}" data-tp-arena-grade="${g}">
        ${g} 年級
      </button>
    `;
  }).join("");

  let bodyHtml = "";
  if (_arenaLoading) {
    bodyHtml = `<div class="tt-arena-loading">📚 正在載入 ${_arenaGrade} 年級五科懸賞題庫…</div>`;
  } else if (!_arenaQuestion) {
    bodyHtml = `
      <div class="tt-arena-loading">
        <p>${failedThisGrade ? "⚠️ 目前網路暫時無法下載該年級題庫，請確認連線後重試！" : "目前此科目題庫尚未載入或沒有題目，請點下方重新載入或切換科目！"}</p>
        <button type="button" class="tt-btn tt-btn-primary" data-tp-arena-next="1">🔄 重新載入懸賞題</button>
      </div>
    `;
  } else {
    const q = _arenaQuestion;
    const isEnQ = q.subject === "en";
    const hintText = q.hint
      ? q.hint
      : `答案共 ${[...String(q.answer || "").trim()].length} 個字${isEnQ ? "（英文單字，大小寫皆可）" : ""}`;
    bodyHtml = `
      <div class="tt-arena-qcard">
        <div class="tt-arena-qhead">
          <span class="tt-badge">${esc(q.badge)} · ${_arenaGrade} 年級</span>
          <div class="tt-arena-qtools">
            <button type="button" class="tt-btn tt-btn-ghost tt-tp-mini-btn" aria-expanded="${_arenaShowHint ? "true" : "false"}" data-tp-arena-hint="1">${_arenaShowHint ? "🙈 隱藏提示" : "💡 免費提示"}</button>
            <button type="button" class="tt-btn tt-btn-ghost tt-tp-mini-btn" data-tp-arena-next="1">🔄 換一題</button>
          </div>
        </div>

        <div id="tpArenaPrompt" class="tt-arena-prompt">${esc(q.question)}</div>
        ${_arenaShowHint ? `<div class="tt-arena-hint">💡 提示：${esc(hintText)}</div>` : ""}

        ${!_arenaResult ? `
          <div class="tt-input-bar tt-arena-input-bar">
            <input type="text" id="tpArenaInput" class="tt-typing-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${isEnQ ? "請輸入英文答案後按 Enter 送出…" : "請輸入答案後按 Enter 送出…"}" />
            <button type="button" class="tt-btn tt-btn-primary" data-tp-arena-submit="1">送出答案</button>
          </div>
        ` : `
          <div class="tt-arena-result ${_arenaResult.ok ? "is-ok" : "is-wrong"}">
            <div class="tt-arena-res-title">
              ${_arenaResult.ok ? "🎉 答對了！太厲害了！" : `💪 差一點！正確答案是「${esc(_arenaResult.answer)}」`}
            </div>
            ${_arenaResult.rewardMsg ? `<div class="tt-arena-res-reward">${esc(_arenaResult.rewardMsg)}</div>` : ""}
            ${_arenaResult.knowledge ? `<div class="tt-arena-res-know">📘 知識小解析：${esc(_arenaResult.knowledge)}</div>` : ""}
            <div class="tt-arena-res-actions">
              <button type="button" class="tt-btn tt-btn-primary" data-tp-arena-next="1">➡️ 挑戰下一題</button>
            </div>
          </div>
        `}
      </div>
    `;
  }

  setDynamicRichTip("wm_arena_tip", {
    icon: "📚",
    title: "知識競技場規則",
    badge: "3–6 年級五科",
    sections: [
      { label: "🎁 答對獎勵（防刷遞減）", items: [
        isAdmin ? "管理員每題 +16 XP 與原料不設上限" : `前 ${ARENA_DAILY_MAT_CAP} 題：+16 XP ＋ 最少庫存一階原料`,
        "第 16–30 題：+8 XP（無原料）",
        "第 31 題起：+4 XP 保底練習獎勵",
      ] },
      { label: "🛡️ 獨立設計", items: ["完整收納國、英、數、社、自舊題庫，不干擾主線商店打字"] },
    ],
  });

  return `
    <div class="tt-arena-hero">
      <img src="assets/district_sprites/icon_arena.webp" alt="知識競技場" class="tt-arena-crest" />
      <div class="tt-arena-hero-info">
        <div class="tt-ev-head" style="margin:0;">
          <h4 class="tt-sec-head-left" data-tt-tip="wm_arena_tip">📚 知識競技場</h4>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="tt-badge is-ok">答對 ${totalSolved} 題</span>
            <span class="tt-badge">${isAdmin ? "原料 ∞" : `今日原料 ${dailyLeft}/${ARENA_DAILY_MAT_CAP}`}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="tt-arena-filters">
      <div class="tt-arena-filter-row" role="group" aria-label="選擇挑戰科目">${subjBtns}</div>
      <div class="tt-arena-filter-row tt-arena-grade-row" role="group" aria-label="選擇年級難度">${gradeBtns}</div>
    </div>

    ${bodyHtml}
  `;
}

export function bindArenaInputGuards({ shouldFocusInput = false } = {}) {
  stopArenaTransientState();
  const promptEl = document.getElementById("tpArenaPrompt");
  if (promptEl && !promptEl._copyGuarded) {
    promptEl._copyGuarded = true;
    const onBlockCopy = (e) => e.preventDefault();
    promptEl.addEventListener("copy", onBlockCopy);
    promptEl.addEventListener("contextmenu", onBlockCopy);
  }
  const inp = document.getElementById("tpArenaInput");
  if (!inp) return;
  _arenaIsComposing = false;
  _arenaLastCompEndAt = 0;

  const isExempt = () => _ctxRef?.getProfile?.()?.role === "admin";
  _arenaImeBinding = attachImeSafeInput(inp, {
    strictAntiVoice: true,
    isExempt,
    onBlocked: (reason) => _setFeedbackCb?.(formatAntiCheatMsg(reason), true),
    onSubmit: () => {
      if (_arenaIsComposing || (Date.now() - _arenaLastCompEndAt) < 80) return;
      _runWithBusyLockCb(handleArenaSubmit);
    },
  });

  const onBeforeInput = (e) => {
    if (isExempt()) return;
    const it = String(e.inputType || "");
    if (it === "insertFromPaste" || it === "insertFromDrop" || it === "insertFromDictation") {
      e.preventDefault();
      _setFeedbackCb?.(formatAntiCheatMsg(it === "insertFromDictation" ? "voice" : "paste"), true);
    }
  };
  const onCompStart = () => { _arenaIsComposing = true; };
  const onCompEnd = () => {
    _arenaIsComposing = false;
    _arenaLastCompEndAt = Date.now();
  };
  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      if (_arenaIsComposing || e.isComposing || e.keyCode === 229 || (Date.now() - _arenaLastCompEndAt) < 80) {
        e.stopPropagation();
      }
    }
  };

  inp.addEventListener("beforeinput", onBeforeInput);
  inp.addEventListener("compositionstart", onCompStart);
  inp.addEventListener("compositionend", onCompEnd);
  inp.addEventListener("keydown", onKeyDown);
  _arenaCleanupFns.push(
    () => inp.removeEventListener("beforeinput", onBeforeInput),
    () => inp.removeEventListener("compositionstart", onCompStart),
    () => inp.removeEventListener("compositionend", onCompEnd),
    () => inp.removeEventListener("keydown", onKeyDown),
  );

  if (shouldFocusInput) {
    _arenaWantAutoFocusInput = false;
    _arenaFocusTimer = setTimeout(() => {
      _arenaFocusTimer = 0;
      if (inp.isConnected && _isArenaViewActiveCb()) inp.focus();
    }, 30);
  }
}

async function handleArenaSubmit() {
  if (!_arenaQuestion || _arenaResult || _arenaSubmitting) return;
  const p = _ctxRef?.getProfile?.();
  if (!p) return;
  const inp = document.getElementById("tpArenaInput");
  const raw = String(inp?.value || "").trim();
  if (!raw) {
    _setFeedbackCb?.("請先輸入答案再送出喔！", true);
    return;
  }
  if (_arenaImeBinding?.checkAntiCheat) {
    const chk = _arenaImeBinding.checkAntiCheat(raw);
    if (chk && !chk.ok) {
      if (inp) inp.value = "";
      _arenaImeBinding.resetTimer?.();
      _setFeedbackCb?.(formatAntiCheatMsg(chk.reason), true);
      return;
    }
  }
  _arenaSubmitting = true;
  try {
    const ok = isArenaAnswerCorrect(raw, _arenaQuestion.answer);
    const subjKey = String(_arenaQuestion.subject || "math").toLowerCase();
    const isEnSubj = subjKey === "en";
    const domMap = { zh: "zh_lang", en: "en_lang", math: "math", science: "science", social: "social" };
    if (p.role !== "guest") {
      appendEduAttemptToProfile(p, {
        landmarkKey: "arena",
        domainKey: domMap[subjKey] || "life",
        kind: "arena",
        lang: isEnSubj ? "en" : "zh",
        question: _arenaQuestion.question || "",
        studentAns: raw,
        refAns: _arenaQuestion.answer || "",
        knowledge: _arenaQuestion.knowledge || "",
        passed: ok,
        hintLevel: _arenaShowHint ? 1 : 0,
        feedback: ok ? "" : (_arenaQuestion.knowledge || ""),
      });
    }
    if (ok) {
      const rw = claimArenaQuizReward(p);
      let rewardMsg = `✨ 獲得 +${rw.xp} XP`;
      if (rw.matGranted) {
        const capNote = p.role === "admin" ? "管理員無限領" : `今日剩 ${rw.dailyLeft}/${ARENA_DAILY_MAT_CAP}`;
        rewardMsg += ` ＋ 「${rw.matGranted.name}」×${rw.matGranted.amount}（${capNote}）`;
      } else {
        rewardMsg += `（${rw.tierLabel || "今日懸賞遞減期"}，歡迎繼續練習！）`;
      }
      if (rw.newTitles?.length) {
        rewardMsg += ` · 🏷️ 新稱號：${rw.newTitles.map((t) => t.name).join("、")}`;
      }
      _ctxRef?.grantArenaXp?.(rw.xp);
      _arenaResult = {
        ok: true,
        userAnswer: raw,
        answer: _arenaQuestion.answer,
        knowledge: _arenaQuestion.knowledge || "",
        rewardMsg,
      };
      _setFeedbackCb?.(rewardMsg, false);
      await _ctxRef.saveProfile(p);
      _ctxRef.onTownMutated?.();
    } else {
      _arenaResult = {
        ok: false,
        userAnswer: raw,
        answer: _arenaQuestion.answer,
        knowledge: _arenaQuestion.knowledge || "",
        rewardMsg: "沒關係，看看下方解析再挑戰下一題！",
      };
      _setFeedbackCb?.("💪 差一點點！看解析學會後再來一題！", true);
      if (p.role !== "guest") await _ctxRef.saveProfile(p).catch(() => {});
    }
    if (_isPlannerOpenCb()) _renderCb?.();
  } finally {
    _arenaSubmitting = false;
  }
}

// =========================================================================
// 統一點擊事件處理（由 town_planner_ui.js 委派，外層已持有 _busy 鎖）
// =========================================================================
export async function handleWorldArenaClick(target, p) {
  const worldGoBtn = target.closest("[data-tp-world-go]");
  if (worldGoBtn) {
    const targetId = worldGoBtn.getAttribute("data-tp-world-go");
    const te = ensureTownEngineDefaults(p);
    const wasActive = te.activeDistrictId === targetId;
    if (wasActive) {
      _onDistrictSwitchedCb?.(targetId, false);
      return true;
    }
    const res = unlockOrSwitchDistrict(p, targetId);
    if (!res.ok) {
      _setFeedbackCb?.(res.error, true);
      return true;
    }
    const msg = res.unlocked
      ? `🎉 成功開拓「${res.district.districtName}」！已自動贈送啟動原料包${res.newTitles?.length ? `，解鎖稱號「${res.newTitles.map((t) => t.name).join("、")}」` : ""}！`
      : `🚂 已搭乘紙雕列車抵達「${res.district.districtName}」！`;
    _setFeedbackCb?.(msg, false);
    _ctxRef?.showToast?.(msg, 3400);
    await _ctxRef.saveProfile(p);
    _ctxRef.onTownMutated?.();
    _onDistrictSwitchedCb?.(res.district.districtId, true);
    return true;
  }

  const subjBtn = target.closest("[data-tp-arena-subj]");
  if (subjBtn) {
    const nextSubj = subjBtn.getAttribute("data-tp-arena-subj");
    if (nextSubj && nextSubj !== _arenaSubject) {
      _arenaSubject = nextSubj;
      _arenaShowHint = false;
      _arenaResult = null;
      _arenaWantAutoFocusInput = false; // 保留鍵盤使用者在科目膠囊上的焦點！
      if (!isGradeQuestionBankLoaded(_arenaGrade || 5)) {
        await loadArenaBankForGrade(_arenaGrade || 5);
      } else {
        _arenaQuestion = drawLegacyArenaQuestion(_arenaSubject, _arenaGrade || 5);
        _setFeedbackCb?.("", false);
        if (_isPlannerOpenCb()) _renderCb?.();
      }
    }
    return true;
  }

  const gradeBtn = target.closest("[data-tp-arena-grade]");
  if (gradeBtn) {
    const g = Number(gradeBtn.getAttribute("data-tp-arena-grade"));
    if ([3, 4, 5, 6].includes(g) && g !== _arenaGrade) {
      _arenaGrade = g;
      _arenaWantAutoFocusInput = false; // 保留鍵盤使用者在年級膠囊上的焦點！
      _setFeedbackCb?.("", false);
      await loadArenaBankForGrade(g);
    }
    return true;
  }

  if (target.closest("[data-tp-arena-hint]")) {
    _arenaShowHint = !_arenaShowHint;
    _arenaWantAutoFocusInput = false; // 保留焦點在提示按鈕上，符合無障礙操作習慣
    if (_isPlannerOpenCb()) _renderCb?.();
    return true;
  }

  if (target.closest("[data-tp-arena-next]")) {
    _arenaShowHint = false;
    _arenaResult = null;
    _arenaWantAutoFocusInput = true; // 進入下一題自動將游標帶入答題輸入框
    const gNow = _arenaGrade || 5;
    const stats = getLegacyArenaCounts(gNow);
    if (!isGradeQuestionBankLoaded(gNow) || (stats.counts[_arenaSubject] || 0) === 0) {
      await loadArenaBankForGrade(gNow);
    } else {
      _arenaQuestion = drawLegacyArenaQuestion(_arenaSubject, gNow);
      _setFeedbackCb?.("", false);
      if (_isPlannerOpenCb()) _renderCb?.();
    }
    return true;
  }

  if (target.closest("[data-tp-arena-submit]")) {
    await handleArenaSubmit();
    return true;
  }

  return false;
}
