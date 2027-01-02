// 《紙雕小鎮：打字物語》Phase 3 長線留存介面模組（加固精修版）
// 涵蓋：每日商船高倍率收購、年段適齡限時委託佈告欄（含鐘樓慢時、防語音/貼上與完整注音組字保護）、
// 見好就收秘境探險（多句遞增張力＋二階門禁）、月份自動季節活動＋跨季皮膚衣櫃、
// 全圖鑑進度與套裝展示、稱號切換、2× HiDPI 無競態小鎮名片 Canvas PNG 匯出

import {
  HONOR_COSMETICS,
  SEASONS_CATALOG,
  TITLES_CATALOG,
  EXPEDITION_MAX_DAILY,
  EXPEDITION_STAGES,
  getAllDistricts,
  ensureTownEngineDefaults,
  getActiveDistrictAndState,
  getActiveBuffs,
  getCurrentSeason,
  getDailyMerchantDeal,
  tradeWithMerchantShip,
  getDailyCommissions,
  completeCommissionReward,
  getExpeditionStageTime,
  consumeExpeditionAttempt,
  claimExpeditionLoot,
  getChallengePromptPool,
  buySeasonalItem,
  toggleDistrictSkin,
  setActiveTitle,
  getActiveTitleObj,
  syncUnlockedTitles,
  computeEncyclopediaStats,
  getUnlockedCosmeticSets,
  getTotalEmpireProsperity,
  getLocalDateKey,
  isMaterialUnlockedForBarter,
} from "./town_economy.js";
import { getBuildingMap } from "./rule_evaluator.js";
import { attachImeSafeInput } from "./typing_engine.js";
import { clearDynamicRichTips, setDynamicRichTip } from "./rich_tooltip.js";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function tierZh(t) {
  return t === 3 ? "三階" : (t === 2 ? "二階" : "一階");
}

function normChallengeText(raw) {
  return String(raw || "")
    .trim()
    .replace(/[\s\u3000，。！？、,.!?；;：:「」『』()（）]/g, "")
    .toLowerCase();
}

let _codexSubTab = "card"; // "card" | "titles" | "concepts" | "buildings" | "terrains_cosmetics"
let _challengeState = null;
let _challengeTimer = 0;
let _isComposing = false;
let _chalSubmitting = false;
let _chalImeBinding = null;
let _cardRenderSeq = 0;
let _renderCb = null;
let _ctxRef = null;
let _setFeedbackCb = null;
let _isPlannerOpenCb = null;
let _isEventsViewActiveCb = null;
let _runWithBusyLockCb = null;
const _imgCache = new Map();

export function configureRetentionUI({ ctx, rerender, setFeedback, isPlannerOpen, isEventsViewActive, runWithBusyLock }) {
  _ctxRef = ctx;
  _renderCb = rerender;
  _setFeedbackCb = setFeedback;
  _isPlannerOpenCb = isPlannerOpen;
  _isEventsViewActiveCb = isEventsViewActive;
  _runWithBusyLockCb = runWithBusyLock;
}

function clearChallengeTimerOnly() {
  if (_challengeTimer) {
    clearInterval(_challengeTimer);
    _challengeTimer = 0;
  }
}

export function stopRetentionTimers() {
  clearChallengeTimerOnly();
  _challengeState = null;
  _isComposing = false;
  _chalSubmitting = false;
  _chalImeBinding = null;
}

export function isChallengeRunning() {
  return Boolean(_challengeState);
}

function startCountdownTick(onExpire) {
  clearChallengeTimerOnly();
  _challengeTimer = setInterval(() => {
    if (!_challengeState || (_isEventsViewActiveCb && !_isEventsViewActiveCb())) {
      stopRetentionTimers();
      return;
    }
    if (_challengeState.mode === "expedition" && _challengeState.awaitingChoice) {
      clearChallengeTimerOnly();
      return;
    }
    _challengeState.secLeft = Math.max(0, _challengeState.secLeft - 1);
    const badge = document.getElementById("tpChallengeTimer");
    if (badge) {
      badge.textContent = `⏱️ ${_challengeState.secLeft} 秒`;
      badge.classList.toggle("is-urgent", _challengeState.secLeft <= 8);
    }
    if (_challengeState.secLeft <= 0) {
      clearChallengeTimerOnly();
      onExpire();
    }
  }, 1000);
}

function drawShuffledPrompts(p, count) {
  const grade = _ctxRef?.getEffectiveGrade?.() || 5;
  const pool = [...getChallengePromptPool(p, grade)];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const out = [];
  for (let i = 0; i < count; i++) out.push(pool[i % pool.length]);
  return out;
}

function getAllSeasonSkinsCatalog() {
  const out = [];
  for (const s of Object.values(SEASONS_CATALOG)) {
    for (const it of (s.shopItems || [])) {
      if (it.kind === "skin") out.push({ ...it, seasonName: s.name });
    }
  }
  return out;
}

// =========================================================================
// TAB: ⛵ 商船與活動（每日商船 + 委託佈告欄 + 見好就收探險 + 季節限定商店）
// =========================================================================
export function renderEventsTab(p, te, district, dState) {
  const isAdmin = p.role === "admin";
  const grade = _ctxRef?.getEffectiveGrade?.() || 5;
  const buffs = getActiveBuffs(p);
  const slowPct = Math.round(Math.max(0, Number(buffs.slowTimer || 0)) * 100);

  if (_challengeState) {
    return renderActiveChallengeCard(p, grade, buffs.slowTimer || 0, slowPct);
  }

  clearDynamicRichTips("ev_");
  const deal = getDailyMerchantDeal(p);
  const wantMat = deal.wantMat;
  const haveQty = wantMat ? (te.materials?.[wantMat.id] || 0) : 0;
  const shipLeft = Math.max(0, deal.maxTrades - deal.traded);
  const canShipTrade = Boolean(wantMat && (isAdmin || (shipLeft > 0 && haveQty >= deal.needQty)));

  const comms = getDailyCommissions(p, grade);
  const expUsed = te.dailyEvents?.expeditionRuns || 0;
  const expLeft = Math.max(0, EXPEDITION_MAX_DAILY - expUsed);
  const hasAnyT2Unlocked = (district?.materials || []).some((m) => m.tier === 2 && isMaterialUnlockedForBarter(p, district, m));

  const season = getCurrentSeason();
  setDynamicRichTip("ev_ship_tip", {
    icon: "⛵",
    title: "每日高倍率商船",
    badge: `🔥 ×${deal.bonusMult}`,
    sections: [
      { label: "📌 規則", items: ["每天依日期刷新高倍率收購訂單", `一般玩家每日限交易 ${deal.maxTrades} 趟（管理員無上限）`] },
    ],
  });
  setDynamicRichTip("ev_exp_tip", {
    icon: "🧭",
    title: "見好就收・秘境探險",
    badge: `${grade} 年級調校`,
    sections: [
      { label: "📌 玩法規則", items: ["共 5 層遞進限時打字尋寶（依年段自動調整秒數）", "每過 1 層可選擇「帶走戰利品」或「繼續深入翻倍」", "失敗僅沒收本趟探險袋，絕不扣原本原料與金幣"] },
    ],
  });
  setDynamicRichTip("ev_comm_tip", {
    icon: "📋",
    title: "每日委託佈告欄",
    badge: `${grade} 年級調校`,
    sections: [
      { label: "📌 風險分級", items: ["🟢 低風險：輕鬆練習拿基礎原料", "🟡 中風險：最多錯 1 次，獎勵更豐厚", "🔴 高風險：零失誤通關，累計計入王牌稱號！"] },
    ],
  });
  setDynamicRichTip("ev_season_tip", {
    icon: season.icon || "✨",
    title: season.name,
    badge: `${season.months.map((m) => `${m}月`).join("・")}限定`,
    sections: [
      { label: "🎉 活動說明", items: [season.desc, "純城鎮稅收金幣兌換，零測驗門禁！已收藏皮膚換季後仍可自由切換"] },
    ],
  });

  const seasonCards = (season.shopItems || []).map((item) => {
    const owned = item.kind === "skin"
      ? te.ownedSkins.includes(item.id)
      : te.ownedHonorCosmetics.includes(item.id);
    const equipped = item.kind === "skin" && dState.activeSkin === item.id;
    const canBuy = !owned && (isAdmin || (p.coins || 0) >= item.price);
    const sTip = setDynamicRichTip(`ev_sitem_${item.id}`, {
      icon: item.icon,
      title: item.name,
      badge: item.kind === "skin" ? "建築皮膚" : "名片徽章＋頭飾",
      sections: [{ label: "✨ 物品介紹", text: item.desc }],
    });
    const priceTag = isAdmin ? "免費" : `🪙${item.price}`;
    return `
      <div class="tt-ev-season-item ${owned ? "is-owned" : ""}" data-tt-tip="${sTip}">
        <div class="tt-ev-season-ico">${esc(item.icon)}</div>
        <div class="tt-ev-season-meta">
          <strong class="tt-sec-head-left">${esc(item.name)} <span class="tt-tp-tier-tag ${item.kind === "skin" ? "t2" : "t3"}">${item.kind === "skin" ? "皮膚" : "飾品"}</span></strong>
          ${owned ? "" : `<small>${priceTag}</small>`}
        </div>
        <div class="tt-ev-season-act">
          ${owned
            ? (item.kind === "skin"
              ? `<button type="button" class="tt-tp-type-hint ${equipped ? "active" : ""}" data-tp-type-hint="${esc(item.name)}" data-tp-hint-target="tpEventsTypeInput" data-tp-hint-label="${equipped ? "切回預設" : "套用皮膚"}">${equipped ? "✅ 套用中" : `打「${esc(item.name)}」`}</button>`
              : `<span class="tt-badge">✅ 已收藏</span>`)
            : `<button type="button" class="tt-tp-type-hint" data-tp-type-hint="${esc(item.name)}" data-tp-hint-target="tpEventsTypeInput" data-tp-hint-label="兌換（${priceTag}）" ${canBuy ? "" : "disabled"}>${canBuy ? `打「${esc(item.name)}」` : `不足 ${priceTag}`}</button>`}
        </div>
      </div>
    `;
  }).join("");

  // 跨季建築皮膚衣櫃（確保換季後已買的過季建築皮膚永遠能自由切換！）
  const allSkins = getAllSeasonSkinsCatalog();
  const ownedSkinsList = allSkins.filter((sk) => isAdmin || (te.ownedSkins || []).includes(sk.id));
  const skinClosetHtml = ownedSkinsList.length ? `
    <div class="tt-ev-skin-closet">
      <span class="tt-ev-skin-closet-lbl">🎨 四季皮膚收藏（打字切換）：</span>
      <div class="tt-tp-filter-row">
        ${ownedSkinsList.map((sk) => {
          const active = dState.activeSkin === sk.id;
          return `<button type="button" class="tt-tp-type-hint ${active ? "active" : ""}" data-tp-type-hint="${esc(sk.name)}" data-tp-hint-target="tpEventsTypeInput" data-tp-hint-label="${active ? "切回預設" : "套用皮膚"}">${esc(sk.icon)} ${esc(sk.name)}${active ? " ✓" : ""}</button>`;
        }).join("")}
      </div>
    </div>
  ` : "";

  const shipExample = wantMat ? wantMat.name : "探險";
  return `
    <div class="tt-ev-page">
    <div class="tt-tp-typebar" role="group" aria-label="商船活動打字指令列">
      <span class="tt-tp-typebar-ico">⌨️ 打字執行</span>
      <input id="tpEventsTypeInput" type="text" class="tt-tp-typebar-input" autocomplete="off" spellcheck="false"
        placeholder="輸入「${esc(shipExample)}」出貨、「探險」、「委託 1」或季節商品名稱…" />
      <button type="button" id="btnTpEventsTypeSubmit" class="tt-btn-primary tt-btn-sm">送出</button>
    </div>

    <div class="tt-ev-grid-2">
      <!-- 1. 每日商船收購 -->
      <section class="tt-ev-card is-merchant">
        <div class="tt-ev-head">
          <img src="assets/district_sprites/icon_merchant_ship.webp" class="tt-tp-sprite-md" alt="每日商船" />
          <div>
            <h3 class="tt-sec-head-left" data-tt-tip="ev_ship_tip">⛵ 每日商船</h3>
            <small>今日剩 <b>${isAdmin ? "∞（管理員）" : `${shipLeft}/${deal.maxTrades}`}</b> 趟</small>
          </div>
          <span class="tt-ev-mult-pill">🔥 ×${deal.bonusMult}</span>
        </div>
        ${wantMat ? `
          <div class="tt-ev-deal-box">
            <img src="${esc(wantMat.sprite)}" class="tt-tp-sprite" alt="${esc(wantMat.name)}" />
            <div class="tt-ev-deal-info">
              <strong>${esc(wantMat.name)} ×${deal.needQty}</strong>
              <small>庫存 ${haveQty} ➔ <b style="color:#9e5c10;">+${deal.rewardCoins} 🪙</b></small>
            </div>
            <button type="button" class="tt-tp-type-hint" data-tp-type-hint="${esc(wantMat.name)}" data-tp-hint-target="tpEventsTypeInput" data-tp-hint-label="商船出售 (+${deal.rewardCoins}🪙)" ${canShipTrade ? "" : "disabled"}>
              ${canShipTrade ? `打「${esc(wantMat.name)}」` : (shipLeft <= 0 ? "今日已滿" : "庫存不足")}
            </button>
          </div>
        ` : `<p class="muted">商船航行中…</p>`}
      </section>

      <!-- 2. 見好就收探險模式（Push Your Luck） -->
      <section class="tt-ev-card is-expedition">
        <div class="tt-ev-head">
          <img src="assets/district_sprites/icon_expedition.webp" class="tt-tp-sprite-md" alt="秘境探險" />
          <div>
            <h3 class="tt-sec-head-left" data-tt-tip="ev_exp_tip">🧭 秘境探險</h3>
            <small>5 層遞進尋寶 · ${grade} 年級調校</small>
          </div>
          <span class="tt-badge">剩 ${isAdmin ? "∞" : `${expLeft}/${EXPEDITION_MAX_DAILY}`}</span>
        </div>
        <div class="tt-ev-exp-ladder">
          ${EXPEDITION_STAGES.map((st) => {
            const bonusTxt = st.potT2 > 0
              ? (hasAnyT2Unlocked ? `+${st.potT2}二階` : `+${st.potT2 === 1 ? 3 : 5}料`)
              : "";
            return `<span class="tt-ev-ladder-step"><b>${st.stage}層</b> +${st.potT1}料 +${st.potCoins}🪙${bonusTxt}</span>`;
          }).join("")}
        </div>
        <button type="button" class="tt-tp-type-hint" style="width:100%;justify-content:center;" data-tp-type-hint="探險" data-tp-hint-target="tpEventsTypeInput" data-tp-hint-label="出發秘境探險" ${isAdmin || expLeft > 0 ? "" : "disabled"}>
          ${isAdmin || expLeft > 0 ? "⌨️ 打「探險」出發（免費）" : "今日次數已用完"}
        </button>
      </section>
    </div>

    <!-- 3. 委託佈告欄（低／中／高風險） -->
    <div class="tt-tp-sec-head tt-sec-head-left" data-tt-tip="ev_comm_tip">
      <img src="assets/district_sprites/icon_commission.webp" style="width:22px;height:22px;" alt="" />
      <span>📋 每日委託佈告欄</span>
    </div>
    <div class="tt-ev-comm-grid">
      ${comms.map((c, idx) => {
        const effSec = Math.round(c.timeLimitSec * (1 + slowPct / 100));
        const cTip = setDynamicRichTip(`ev_comm_${c.id}`, {
          icon: "📋",
          title: c.title,
          badge: c.riskLabel,
          kv: [
            { k: "題數 / 限時", v: `${c.targetCount} 句・${effSec} 秒` },
            { k: "失誤條件", v: c.maxMistakes === 0 ? "零失誤" : (c.maxMistakes < 10 ? `最多錯 ${c.maxMistakes} 次` : "不限") },
          ],
          sections: [{ label: "📜 任務說明", text: c.desc }],
        });
        return `
          <div class="tt-ev-comm-card is-${c.risk} ${c.completed ? "is-done" : ""}" data-tt-tip="${cTip}">
            <div class="tt-ev-comm-top">
              <span class="tt-ev-risk-badge is-${c.risk}">${esc(c.riskLabel)}</span>
              <strong style="flex:1;">${esc(c.title)}</strong>
            </div>
            <div class="tt-ev-comm-meta">
              <span>📝 ${c.targetCount}句</span>
              <span>⏱️ ${effSec}秒</span>
              <span>${c.maxMistakes === 0 ? "🎯 零誤" : (c.maxMistakes < 10 ? `⚠️ 錯≤${c.maxMistakes}` : "🌿 不限")}</span>
            </div>
            <div class="tt-ev-comm-foot">
              <span class="tt-ev-comm-reward">🎁 +${c.rewardMat.amount}${esc(c.rewardMat.name)} · +${c.rewardCoins}🪙</span>
              <button type="button" class="tt-tp-type-hint" data-tp-type-hint="委託 ${idx + 1}" data-tp-hint-target="tpEventsTypeInput" data-tp-hint-label="接取「${esc(c.title)}」" ${c.completed ? "disabled" : ""}>
                ${c.completed ? "✅ 已完成" : `打「委託 ${idx + 1}」`}
              </button>
            </div>
          </div>
        `;
      }).join("")}
    </div>

    <!-- 4. 依真實月份自動切換之季節限定活動 -->
    <div class="tt-tp-sec-head tt-sec-head-left" data-tt-tip="ev_season_tip">
      <span>${esc(season.icon)} 季節限定・${esc(season.name)}</span>
      <span class="tt-badge">${season.months.map((m) => `${m}月`).join("・")}</span>
    </div>
    <section class="tt-ev-season-box">
      <div class="tt-ev-season-list">${seasonCards}</div>
      ${skinClosetHtml}
    </section>
    </div>
  `;
}

function renderActiveChallengeCard(p, grade, slowTimer, slowPct) {
  const st = _challengeState;
  if (!st) return "";
  const { district } = getActiveDistrictAndState(p);
  const hasAnyT2Unlocked = (district?.materials || []).some((m) => m.tier === 2 && isMaterialUnlockedForBarter(p, district, m));

  if (st.mode === "expedition" && st.awaitingChoice) {
    const curStageObj = EXPEDITION_STAGES.find((s) => s.stage === st.clearedStage);
    const nextStageObj = EXPEDITION_STAGES.find((s) => s.stage === st.clearedStage + 1);
    const curExtraTxt = curStageObj.potT2 > 0
      ? (hasAnyT2Unlocked ? `｜⚙️ 二階產物 +${curStageObj.potT2} 份` : `（含未開工坊折算 +${curStageObj.potT2 === 1 ? 3 : 5} 原料）`)
      : "";
    const nextSec = nextStageObj ? getExpeditionStageTime(nextStageObj, grade, slowTimer) : 0;
    const nextExtraTxt = nextStageObj?.potT2 > 0
      ? (hasAnyT2Unlocked ? ` · +${nextStageObj.potT2} 二階產物` : ` · +${nextStageObj.potT2 === 1 ? 3 : 5} 額外原料`)
      : "";
    return `
      <div class="tt-ev-challenge-card is-choice">
        <div class="tt-ev-chal-head">
          <h3>🎉 成功通過「${esc(curStageObj?.title || `第 ${st.clearedStage} 層`)}」！</h3>
          <span class="tt-badge">見好就收抉擇</span>
        </div>
        <div class="tt-ev-pot-box">
          <div>🎒 目前探險袋裡未帶回的戰利品：</div>
          <strong>🌿 一階原料 +${curStageObj.potT1} 份｜🪙 +${curStageObj.potCoins} 金幣${curExtraTxt}</strong>
        </div>
        ${nextStageObj ? `
          <div class="tt-ev-next-preview">
            🧭 深入下一層「<b>${esc(nextStageObj.title)}</b>」（連打 ${nextStageObj.sentences} 句・限時 ${nextSec} 秒・${nextStageObj.maxMistakes === 0 ? "零失誤" : `最多錯 ${nextStageObj.maxMistakes} 次`}）：<br/>
            戰利品升級為 <b>+${nextStageObj.potT1} 一階原料 · +${nextStageObj.potCoins} 🪙${nextExtraTxt}</b>，但若超時或失誤過多將空手而歸（原本的原料和金幣不會少）！
          </div>
        ` : ""}
        <div class="tt-ev-choice-btns">
          <button type="button" class="tt-btn-primary" data-tp-exp-cashout>💰 見好就收！立刻安全帶走</button>
          ${nextStageObj ? `<button type="button" class="tt-pill tt-btn tt-btn-danger-soft" data-tp-exp-push>🧭 勇闖下一層！深入第 ${nextStageObj.stage} 層</button>` : ""}
        </div>
      </div>
    `;
  }

  const curPrompt = st.prompts[st.idx] || { text: "植物行光合作用釋放氧氣", matName: "自然生態", concept: "" };
  const isComm = st.mode === "commission";
  const stageObj = !isComm ? EXPEDITION_STAGES.find((x) => x.stage === st.stage) : null;
  const totalInStage = st.prompts.length;
  const stepTag = totalInStage > 1 ? `（第 ${st.idx + 1}/${totalInStage} 句）` : "";
  const title = isComm
    ? `${st.comm.riskLabel} ${st.comm.title}（第 ${st.idx + 1}/${st.comm.targetCount} 句）`
    : `🧭 ${stageObj?.title || `探險第 ${st.stage} 層`}${stepTag}`;
  const mistakeTxt = st.maxMistakes >= 50
    ? "不限失誤"
    : (st.maxMistakes === 0 ? "🎯 零失誤挑戰" : `失誤 ${st.mistakes}/${st.maxMistakes}`);

  return `
    <div class="tt-ev-challenge-card">
      <div class="tt-ev-chal-head">
        <h3>${esc(title)}</h3>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <span id="tpChallengeMistakes" class="tt-badge">${esc(mistakeTxt)}</span>
          <span id="tpChallengeTimer" class="tt-badge tt-gz-timer ${st.secLeft <= 8 ? "is-urgent" : ""}">⏱️ ${st.secLeft} 秒</span>
          <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-chal-abort>放棄離開</button>
        </div>
      </div>
      ${slowPct > 0 ? `<div class="tt-ev-chal-sub">🕰️ 已套用紙雕鐘樓慢時加成 +${slowPct}%</div>` : ""}
      <div class="tt-ev-chal-concept">📘 學科概念（${esc(curPrompt.matName)}）：${esc(curPrompt.concept || "請正確打出下方句子完成任務！")}</div>
      <div id="tpChallengeTarget" class="tt-ev-chal-target" aria-label="請打出此句">${esc(curPrompt.text)}</div>
      <div class="tt-input-bar" style="margin-top:8px;">
        <input type="text" id="tpChallengeInput" class="tt-typing-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="請親手打出上方句子並按 Enter（禁止複製貼上與語音）…" />
        <button type="button" class="tt-btn-primary" data-tp-chal-submit>送出</button>
      </div>
      <div id="tpChallengeFb" class="tt-feedback ${st.isErr ? "is-err" : ""}">${esc(st.feedback || "")}</div>
    </div>
  `;
}

export function bindChallengeInputGuards() {
  const inp = document.getElementById("tpChallengeInput");
  const tgt = document.getElementById("tpChallengeTarget");
  if (tgt && !tgt._copyWired) {
    tgt._copyWired = true;
    tgt.addEventListener("copy", (e) => e.preventDefault());
    tgt.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  if (!inp || inp._chalWired) return;
  inp._chalWired = true;
  _isComposing = false;
  let lastCompEndAt = 0;

  const p = _ctxRef?.getProfile?.();
  const isExempt = () => p?.role === "admin";
  const showBlockedMsg = (reason) => {
    const fb = document.getElementById("tpChallengeFb");
    if (fb) {
      fb.textContent = reason === "voice"
        ? "🎤 挑戰模式禁止語音聽寫喔，請親手用鍵盤打出來！"
        : "🛡️ 挑戰模式禁止複製貼上或拖曳喔，請親手打出來！";
      fb.classList.add("is-err");
    }
  };

  // 複用主遊戲完整 IME + 防貼上 + 防語音聽寫偵測器
  _chalImeBinding = attachImeSafeInput(inp, {
    strictAntiVoice: true,
    isExempt,
    onBlocked: showBlockedMsg,
    onSubmit: () => {
      if (performance.now() - lastCompEndAt < 80) return;
      if (_runWithBusyLockCb) _runWithBusyLockCb(handleChallengeSubmit);
      else handleChallengeSubmit();
    },
  });

  // 補上 beforeinput 攔截平板／瀏覽器剪貼簿與語音聽寫事件
  inp.addEventListener("beforeinput", (e) => {
    if (isExempt()) return;
    const t = String(e.inputType || "");
    if (t === "insertFromPaste" || t === "insertFromDrop" || t === "insertFromDictation") {
      e.preventDefault();
      showBlockedMsg(t === "insertFromDictation" ? "voice" : "paste");
    }
  });
  inp.addEventListener("copy", (e) => { if (!isExempt()) e.preventDefault(); });
  inp.addEventListener("compositionstart", () => { _isComposing = true; });
  inp.addEventListener("compositionend", () => {
    _isComposing = false;
    lastCompEndAt = performance.now();
  });
  // 注音組字按 Esc 僅取消候選字，不冒泡關閉整個彈窗中斷探險！
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (_isComposing || e.isComposing || e.keyCode === 229 || (performance.now() - lastCompEndAt) < 80)) {
      e.stopPropagation();
    }
  });
  setTimeout(() => inp.focus(), 30);
}

async function handleChallengeSubmit() {
  if (_chalSubmitting) return;
  const st = _challengeState;
  const p = _ctxRef?.getProfile?.();
  if (!st || !p) return;
  const inp = document.getElementById("tpChallengeInput");
  const raw = String(inp?.value || "").trim();
  if (!raw) return;
  const curPrompt = st.prompts[st.idx];
  if (!curPrompt) return;

  // 防語音聽寫按鍵比對（與主遊戲商店／罰寫同等級防護）
  if (_chalImeBinding?.checkAntiCheat) {
    const ac = _chalImeBinding.checkAntiCheat(raw);
    if (!ac.ok) {
      const fb = document.getElementById("tpChallengeFb");
      if (fb) {
        fb.textContent = "🎤 偵測到疑似語音聽寫或自動填入，請親手用鍵盤打出來喔！";
        fb.classList.add("is-err");
      }
      if (inp) inp.value = "";
      _chalImeBinding.resetTimer?.();
      return;
    }
  }

  _chalSubmitting = true;
  try {
    if (normChallengeText(raw) !== normChallengeText(curPrompt.text)) {
      st.mistakes += 1;
      if (st.mistakes > st.maxMistakes) {
        const wasMode = st.mode;
        stopRetentionTimers();
        _setFeedbackCb?.(wasMode === "commission"
          ? "💪 差一點就過關了！超過委託容錯次數，別灰心，調整呼吸隨時能再挑戰一次！"
          : "💪 差一點點！本次探險未帶回的戰利品遺失在迷霧中（你原本的原料和金幣都沒有少喔！）", true);
        if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
        return;
      }
      st.feedback = `差一點點喔！請對照「${curPrompt.text}」修正後再送出（目前失誤 ${st.mistakes}${st.maxMistakes < 50 ? `/${st.maxMistakes}` : ""}）`;
      st.isErr = true;
      const fb = document.getElementById("tpChallengeFb");
      if (fb) { fb.textContent = st.feedback; fb.classList.add("is-err"); }
      const mBadge = document.getElementById("tpChallengeMistakes");
      if (mBadge && st.maxMistakes < 50 && st.maxMistakes > 0) {
        mBadge.textContent = `失誤 ${st.mistakes}/${st.maxMistakes}`;
      }
      return;
    }

    // 本句答對 → 同步登錄該自然科學概念至全圖鑑！
    const te = ensureTownEngineDefaults(p);
    if (curPrompt.matId && te?.encyclopedia?.concepts && !te.encyclopedia.concepts.includes(curPrompt.matId)) {
      te.encyclopedia.concepts.push(curPrompt.matId);
    }

    if (st.mode === "commission") {
      st.idx += 1;
      if (st.idx >= st.comm.targetCount) {
        const commId = st.comm.id;
        const grade = _ctxRef?.getEffectiveGrade?.() || 5;
        stopRetentionTimers();
        const res = completeCommissionReward(p, commId, grade);
        if (res.ok) {
          await _ctxRef.saveProfile(p);
          _ctxRef.renderHud();
          const tNote = res.newTitles?.length ? ` 🏷️ 解鎖新稱號：${res.newTitles.map((t) => `${t.icon}${t.name}`).join("、")}！` : "";
          _setFeedbackCb?.(`🎉 委託「${res.comm.title}」圓滿達成！獲得 +${res.comm.rewardMat.amount} ${res.comm.rewardMat.name}、+${res.comm.rewardCoins} 🪙！${tNote}`);
          _ctxRef.showToast?.(`🎉 委託達成！+${res.comm.rewardMat.amount} ${res.comm.rewardMat.name} · +${res.comm.rewardCoins} 🪙！${tNote}`, 4200);
        } else {
          _setFeedbackCb?.(res.error, true);
        }
        if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
        return;
      }
      st.feedback = `✅ 第 ${st.idx} 句完成！繼續下一句！`;
      st.isErr = false;
      if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
      return;
    }

    // 見好就收探險模式：支援每層多句遞進（L1–L5: 1/1/2/2/3 句）！
    st.idx += 1;
    if (st.idx < st.prompts.length) {
      st.feedback = `✅ 第 ${st.idx}/${st.prompts.length} 句通過！快打下一句衝出這層！`;
      st.isErr = false;
      if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
      return;
    }

    const cleared = st.stage;
    if (cleared >= EXPEDITION_STAGES.length) {
      stopRetentionTimers();
      const res = claimExpeditionLoot(p, cleared);
      if (res.ok) {
        await _ctxRef.saveProfile(p);
        _ctxRef.renderHud();
        const t2Txt = res.t2Granted ? `、⚙️ ${res.t2Granted.name}+${res.t2Granted.amount}` : "";
        const tNote = res.newTitles?.length ? ` 🏷️ 解鎖稱號：${res.newTitles.map((t) => `${t.icon}${t.name}`).join("、")}！` : "";
        _setFeedbackCb?.(`👑 制霸秘境第 5 層！帶回 🌿 ${res.t1Granted.name}+${res.t1Granted.amount}${t2Txt}、+${res.coins} 🪙！${tNote}`);
        _ctxRef.showToast?.(`👑 秘境 5 層全制霸！帶回豐厚戰利品！`, 4400);
      }
      if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
      return;
    }

    // 進入「見好就收」抉擇畫面時立即停掉倒數計時器（零背景空轉）
    clearChallengeTimerOnly();
    st.clearedStage = cleared;
    st.awaitingChoice = true;
    st.feedback = "";
    st.isErr = false;
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
  } finally {
    _chalSubmitting = false;
  }
}

// =========================================================================
// TAB: 📖 圖鑑與名片（全圖鑑進度 + 套裝 + 稱號系統 + 2× HiDPI 小鎮名片 PNG）
// =========================================================================
export function renderCodexTab(p, te, district) {
  // 打開圖鑑前自動同步最新稱號（如連續登入 7 天、繁榮度門檻等）
  syncUnlockedTitles(p);
  const stats = computeEncyclopediaStats(p);
  const sets = getUnlockedCosmeticSets(p);
  const activeTitle = getActiveTitleObj(p);
  const isAdmin = p.role === "admin";
  const unlockedTitleSet = new Set(te.unlockedTitles || ["title_newcomer"]);
  const loadedDistrictIds = new Set(getAllDistricts().map((d) => d.districtId));

  const subTabs = [
    ["card", "🖼️", "我的名片", "名片", ""],
    ["titles", "🏷️", "稱號皮膚", "稱號", ""],
    ["concepts", "📘", "學科概念", "學科", `${stats.concepts.got}/${stats.concepts.list.length}`],
    ["buildings", "🏗️", "建築藍圖", "建築", `${stats.buildings.got}/${stats.buildings.list.length}`],
    ["terrains_cosmetics", "🗺️", "地形飾品", "地形", `${stats.terrains.got + stats.cosmetics.got}/${stats.terrains.list.length + stats.cosmetics.list.length}`],
  ];

  clearDynamicRichTips("cx_");
  const { dState } = getActiveDistrictAndState(p);
  const ownedSkinsList = getAllSeasonSkinsCatalog().filter((sk) => isAdmin || (te.ownedSkins || []).includes(sk.id));

  let pageHtml = "";
  if (_codexSubTab === "card") {
    pageHtml = `
      <div class="tt-card-studio is-codex-solo">
        <canvas id="townCallingCardCanvas" width="1520" height="880" class="tt-calling-card-canvas" aria-label="我的紙雕小鎮名片預覽"></canvas>
        <div class="tt-card-actions">
          <button type="button" class="tt-btn-primary" data-tp-download-card>📸 匯出我的小鎮名片 PNG</button>
          <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-redraw-card>🔄 重新繪製預覽</button>
        </div>
      </div>
    `;
  } else if (_codexSubTab === "titles") {
    pageHtml = `
      <div class="tt-codex-sets is-compact">
        ${sets.map((s) => `
          <div class="tt-codex-set-card ${s.completed ? "is-done" : ""}">
            <div>
              <strong>${esc(s.name)}</strong>
              <small>${s.haveCount}/${s.totalCount} · ${esc(s.rewardFrame)}</small>
            </div>
            <span class="tt-badge">${s.completed ? "✨ 已點亮" : "收集中"}</span>
          </div>
        `).join("")}
      </div>
      ${ownedSkinsList.length ? `
        <div class="tt-ev-skin-closet is-compact">
          <span class="tt-ev-skin-closet-lbl">🎨 四季皮膚：</span>
          <div class="tt-tp-filter-row">
            ${ownedSkinsList.map((sk) => {
              const active = dState?.activeSkin === sk.id;
              return `<button type="button" class="tt-tp-type-hint ${active ? "active" : ""}" data-tp-type-hint="${esc(sk.name)}" data-tp-hint-target="tpCodexTypeInput" data-tp-hint-label="${active ? "切回預設" : "套用皮膚"}">${esc(sk.icon)} ${esc(sk.name)}${active ? " ✓" : ""}</button>`;
            }).join("")}
          </div>
        </div>
      ` : ""}
      <div class="tt-tp-typebar is-compact" role="group" aria-label="稱號與皮膚打字裝備列">
        <span class="tt-tp-typebar-ico">⌨️ 配戴</span>
        <input id="tpCodexTypeInput" type="text" class="tt-tp-typebar-input" autocomplete="off" spellcheck="false"
          placeholder="輸入已解鎖稱號名稱（目前：${esc(activeTitle.name)}）或皮膚名稱…" />
        <button type="button" id="btnTpCodexTypeSubmit" class="tt-btn-primary tt-btn-sm">送出</button>
      </div>
      <div class="tt-titles-grid is-compact">
        ${TITLES_CATALOG.map((t) => {
          const isFutureDistrict = Boolean(t.requiresDistrictId && !loadedDistrictIds.has(t.requiresDistrictId));
          const unlocked = !isFutureDistrict && (isAdmin || unlockedTitleSet.has(t.id));
          const equipped = activeTitle.id === t.id;
          const tTip = setDynamicRichTip(`cx_title_${t.id}`, {
            icon: t.icon,
            title: t.name,
            badge: unlocked ? "已解鎖" : "解鎖條件",
            sections: [{ label: "🏆 取得條件", text: `${t.desc}${isFutureDistrict ? "（未來分鎮即將開放）" : ""}` }],
          });
          return `
            <div class="tt-title-card ${unlocked ? "is-unlocked" : "is-locked"} ${equipped ? "is-equipped" : ""}" data-tt-tip="${tTip}">
              <div class="tt-title-meta">
                <strong class="tt-sec-head-left">${esc(t.icon)} ${esc(t.name)}</strong>
              </div>
              <button type="button" class="tt-tp-type-hint ${equipped ? "active" : ""}" data-tp-type-hint="${esc(t.name)}" data-tp-hint-target="tpCodexTypeInput" data-tp-hint-label="配戴稱號" ${unlocked && !equipped ? "" : "disabled"}>
                ${equipped ? "✅ 配戴中" : (unlocked ? `打「${esc(t.name)}」` : (isFutureDistrict ? "🔜 即將開放" : "🔒 未解鎖"))}
              </button>
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else if (_codexSubTab === "concepts") {
    const cardsHtml = stats.concepts.list.map((m, idx) => {
      const ok = stats.concepts.unlockedIds.has(m.id);
      const lockedHint = m.tier === 2
        ? "讓對應分鎮的二階工坊運作，或完成委託／探險即可解鎖"
        : "到商店打字採集，或在競技場／探險練習即可解鎖";
      const tipId = setDynamicRichTip(`cx_c_${idx}`, {
        icon: "📘",
        title: ok ? m.name : "尚未收錄概念",
        badge: m.districtName,
        sections: [{ label: ok ? "📘 學科知識" : "🔒 解鎖方式", text: ok ? (m.encyclopediaConcept || m.typingPrompt) : lockedHint }],
      });
      return `
        <div class="tt-codex-card is-compact ${ok ? "is-unlocked" : "is-locked"}" data-tt-tip="${tipId}">
          <img src="${esc(m.sprite)}" class="tt-tp-sprite ${ok ? "" : "tt-tech-silhouette"}" alt="${esc(m.name)}" />
          <div class="tt-codex-meta">
            <strong>${ok ? esc(m.name) : "🔒 未收錄"}</strong>
            <small>${esc(m.districtName)}</small>
          </div>
        </div>
      `;
    }).join("");
    pageHtml = `<div class="tt-codex-grid is-cols-4">${cardsHtml}</div>`;
  } else if (_codexSubTab === "buildings") {
    const cardsHtml = stats.buildings.list.map((b, idx) => {
      const ok = stats.buildings.unlockedIds.has(b.id);
      const tipId = setDynamicRichTip(`cx_b_${idx}`, {
        icon: "🏗️",
        title: ok ? b.name : `${tierZh(b.tier)}神秘建築`,
        badge: tierZh(b.tier),
        sections: [{ label: ok ? "📖 建築介紹" : "🔒 解鎖方式", text: ok ? b.desc : "在城鎮格線成功建造並運作後點亮圖鑑" }],
      });
      return `
        <div class="tt-codex-card is-mini ${ok ? "is-unlocked" : "is-locked"}" data-tt-tip="${tipId}">
          <img src="${esc(b.sprite)}" class="tt-tp-sprite ${ok ? "" : "tt-tech-silhouette"}" alt="${esc(b.name)}" />
          <div class="tt-codex-meta">
            <strong>${ok ? esc(b.name) : "🔒 神秘建築"}</strong>
            <span class="tt-tp-tier-tag t${b.tier}">${tierZh(b.tier)}</span>
          </div>
        </div>
      `;
    }).join("");
    pageHtml = `<div class="tt-codex-grid is-cols-5">${cardsHtml}</div>`;
  } else {
    const terrHtml = stats.terrains.list.map((t, idx) => {
      const ok = stats.terrains.unlockedIds.has(t.id);
      const tipId = setDynamicRichTip(`cx_t_${idx}`, {
        icon: ok ? t.icon : "🌫️",
        title: ok ? t.name : "迷霧未知地形",
        badge: t.rare ? "稀有地形" : "基礎地形",
        sections: [{ label: ok ? "🗺️ 地形效果" : "🔒 探索方式", text: ok ? t.desc : "開墾外圍迷霧土地即可探索稀有地形奇觀" }],
      });
      return `
        <div class="tt-codex-card is-compact ${ok ? "is-unlocked" : "is-locked"}" data-tt-tip="${tipId}">
          <div class="tt-codex-terr-ico tt-terr-${esc(t.id)}">${ok ? esc(t.icon) : "🌫️"}</div>
          <div class="tt-codex-meta">
            <strong>${ok ? esc(t.name) : "🔒 未知地形"}</strong>
            ${t.rare ? `<span class="tt-tp-tier-tag t3">稀有</span>` : ""}
          </div>
        </div>
      `;
    }).join("");
    const cosHtml = stats.cosmetics.list.map((c, idx) => {
      const ok = stats.cosmetics.unlockedIds.has(c.id);
      const tipId = setDynamicRichTip(`cx_m_${idx}`, {
        icon: "🎖️",
        title: ok ? c.name : "未解鎖榮譽飾品",
        badge: ok ? "已收藏" : "待解鎖",
        sections: [{ label: "✨ 取得與說明", text: c.desc || "達成三階地標里程碑或季節限定商店兌換解鎖" }],
      });
      return `
        <div class="tt-codex-card is-compact ${ok ? "is-unlocked" : "is-locked"}" data-tt-tip="${tipId}">
          <img src="${esc(c.sprite)}" class="tt-tp-sprite ${ok ? "" : "tt-tech-silhouette"}" alt="${esc(c.name)}" />
          <div class="tt-codex-meta">
            <strong>${ok ? esc(c.name) : "🔒 未解鎖"}</strong>
          </div>
        </div>
      `;
    }).join("");
    pageHtml = `
      <div class="tt-tp-sec-head" style="margin:2px 0 4px;">🗺️ 地形奇觀 (${stats.terrains.got}/${stats.terrains.list.length})</div>
      <div class="tt-codex-grid is-cols-5" style="margin-bottom:10px;">${terrHtml}</div>
      <div class="tt-tp-sec-head" style="margin:2px 0 4px;">🎖️ 榮譽與季節飾品 (${stats.cosmetics.got}/${stats.cosmetics.list.length})</div>
      <div class="tt-codex-grid is-cols-4">${cosHtml}</div>
    `;
  }

  const finale = _ctxRef?.getGrandFinaleSummary?.() || null;
  const canReplayFinale = Boolean(finale?.unlocked || p?.role === "admin");
  const finaleBtnHtml = canReplayFinale
    ? `<button type="button" class="tt-pill tt-btn tt-btn-sm tt-btn-primary" data-tp-replay-finale title="在廣場播放全角色與怪獸齊聚的破關慶典！">🎉 破關慶典</button>`
    : "";
  return `
    <div class="tt-codex-page">
      <div class="tt-codex-hero is-compact">
        <div class="tt-codex-hero-main">
          <img src="assets/district_sprites/icon_encyclopedia.webp" class="tt-tp-sprite-md" alt="全圖鑑" />
          <div class="tt-codex-hero-prog">
            <div class="tt-codex-hero-row">
              <strong>📖 全圖鑑進度</strong>
              <strong class="tt-codex-hero-pct">${stats.unlocked}/${stats.total}（${stats.pct}%）</strong>
            </div>
            <div class="tt-codex-bar"><div class="tt-codex-fill" style="width:${stats.pct}%;"></div></div>
          </div>
        </div>
        <div class="tt-codex-hero-actions">
          ${finaleBtnHtml}
          <button type="button" class="tt-pill tt-btn tt-btn-sm" data-tp-open-wardrobe>👔 紙娃娃衣櫥</button>
        </div>
      </div>

      <div class="tt-codex-tabs" role="tablist" aria-label="圖鑑名片分頁">
        ${subTabs.map(([id, ico, fullLbl, shortLbl, cnt]) => `
          <button type="button" role="tab" class="tt-codex-tab ${_codexSubTab === id ? "active" : ""}" aria-selected="${_codexSubTab === id ? "true" : "false"}" data-tp-codex-sub="${id}">
            <span class="tt-codex-tab-ico" aria-hidden="true">${ico}</span>
            <span class="tt-codex-tab-full">${fullLbl}${cnt ? ` (${cnt})` : ""}</span>
            <span class="tt-codex-tab-short">${shortLbl}</span>
            ${cnt ? `<span class="tt-codex-tab-cnt">${cnt}</span>` : ""}
          </button>
        `).join("")}
      </div>

      <div class="tt-codex-body">${pageHtml}</div>
    </div>
  `;
}

function loadImgSafe(src) {
  if (!src) return Promise.resolve(null);
  if (_imgCache.has(src)) return Promise.resolve(_imgCache.get(src));
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 3500);
    img.onload = () => { clearTimeout(timer); _imgCache.set(src, img); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderCallingCardCanvas(p) {
  const canvas = document.getElementById("townCallingCardCanvas");
  if (!canvas || !p) return false;
  const seq = ++_cardRenderSeq;

  const te = ensureTownEngineDefaults(p);
  const { district, dState, evalRes } = getActiveDistrictAndState(p);
  const season = getCurrentSeason();
  const title = getActiveTitleObj(p);
  const stats = computeEncyclopediaStats(p);
  const sets = getUnlockedCosmeticSets(p);
  const hasEmpireFrame = sets.find((s) => s.id === "set_empire_triad")?.completed;
  const hasEcoFrame = sets.find((s) => s.id === "set_eco_pioneer")?.completed;
  const hasSeasonFrame = sets.find((s) => s.id === "set_seasonal")?.completed;
  const nick = _ctxRef?.getPlayerNickname?.() || p.nickname || p.displayName || "小鎮旅人";
  const prosperity = getTotalEmpireProsperity(p);
  const tax = evalRes?.totalCoinsPerCycle || 0;

  const bldById = getBuildingMap(district);
  const placedDefs = Object.values(dState?.placed || {})
    .map((x) => ({ def: bldById[x.buildingId], lv: x.level || 1 }))
    .filter((x) => x.def)
    .sort((a, b) => (b.def.tier - a.def.tier) || (b.lv - a.lv));
  const bestLandmark = placedDefs[0] || { def: district?.buildings?.[0], lv: 1 };

  // 合併榮譽勳章＋季節限定飾品（讓季節商店買的飾品也立刻出現在名片勳章列！）
  const allPossibleCosmetics = [
    ...HONOR_COSMETICS,
    ...Object.values(SEASONS_CATALOG).flatMap((s) => (s.shopItems || [])
      .filter((x) => x.kind === "cosmetic")
      .map((x) => ({ ...x, sprite: s.sprite }))),
  ];
  const ownedCosList = allPossibleCosmetics.filter((c) => te.ownedHonorCosmetics.includes(c.id)).slice(0, 6);

  // 1) 所有非同步資源（字型、圖片、離屏 2× 紙娃娃）在單一繪製前全數預載完畢（杜絕交錯競態！）
  const fontWait = document.fonts?.ready
    ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))])
    : Promise.resolve();

  const offDoll = document.createElement("canvas");
  offDoll.width = 460;
  offDoll.height = 628;
  const offCtx = offDoll.getContext("2d");
  if (offCtx) offCtx.setTransform(2, 0, 0, 2, 0, 0);

  const [crestImg, landmarkImg, seasonImg, cosImgs, dollDrawn] = await Promise.all([
    loadImgSafe("assets/district_sprites/icon_card_crest.webp"),
    loadImgSafe(bestLandmark?.def?.sprite || district?.emblemSprite),
    loadImgSafe(season?.sprite),
    Promise.all(ownedCosList.map((c) => loadImgSafe(c.sprite))),
    (typeof window.renderPaperDollToCanvas === "function" && offCtx)
      ? window.renderPaperDollToCanvas(offCtx, p.paperDoll, { cx: 115, baseY: 302, scale: 66 })
      : Promise.resolve(false),
    fontWait,
  ]);

  if (seq !== _cardRenderSeq || !canvas.isConnected) return false;

  // 2) 單一同步繪製區塊（2× HiDPI，全程無 await，零疊影、零 textAlign 汙染！）
  const W = 760;
  const H = 440;
  const DPR = 2;
  if (canvas.width !== W * DPR || canvas.height !== H * DPR) {
    canvas.width = W * DPR;
    canvas.height = H * DPR;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  ctx.save();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // 底紙
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#fffdf6");
  bg.addColorStop(1, "#f3e8d2");
  ctx.fillStyle = bg;
  drawRoundedRect(ctx, 0, 0, W, H, 24);
  ctx.fill();

  // 雙層木紋／套裝流光邊框（最高優先級：三大分鎮總督星光框 > 四季流轉框 > 翡翠流光框 > 經典木框）
  ctx.lineWidth = 8;
  if (hasEmpireFrame) {
    const empGrad = ctx.createLinearGradient(0, 0, W, H);
    empGrad.addColorStop(0, "#d4961e");
    empGrad.addColorStop(0.5, "#7048a8");
    empGrad.addColorStop(1, "#2a7c8c");
    ctx.strokeStyle = empGrad;
  } else {
    ctx.strokeStyle = hasSeasonFrame ? "#d9822b" : (hasEcoFrame ? "#2d8a64" : "#bfa37a");
  }
  drawRoundedRect(ctx, 10, 10, W - 20, H - 20, 20);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = hasEmpireFrame ? "#f5c84c" : (hasSeasonFrame ? "#f4b942" : (hasEcoFrame ? "#55b689" : "#d7c3a1"));
  drawRoundedRect(ctx, 22, 22, W - 44, H - 44, 14);
  ctx.stroke();
  ctx.setLineDash([]);
  if (hasEmpireFrame) {
    ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
    ctx.fillStyle = "#c98b14";
    ctx.textAlign = "center";
    ctx.fillText("✦", 28, 34);
    ctx.fillText("✦", W - 28, 34);
    ctx.fillText("✦", 28, H - 22);
    ctx.fillText("✦", W - 28, H - 22);
    ctx.textAlign = "left";
  }

  // 左側紙娃娃展示框
  ctx.fillStyle = "rgba(255, 250, 239, 0.94)";
  drawRoundedRect(ctx, 38, 40, 230, 358, 18);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(176, 149, 110, 0.45)";
  ctx.stroke();

  // 嚴格裁切紙娃娃安全區（絕不溢出左框或蓋到稱號膠囊！）
  ctx.save();
  drawRoundedRect(ctx, 38, 40, 230, 314, 18);
  ctx.clip();
  const halo = ctx.createRadialGradient(153, 206, 12, 153, 206, 116);
  halo.addColorStop(0, "rgba(255, 244, 214, 0.92)");
  halo.addColorStop(1, "rgba(210, 234, 218, 0.28)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(153, 206, 108, 0, Math.PI * 2);
  ctx.fill();

  if (dollDrawn) {
    ctx.drawImage(offDoll, 0, 0, 460, 628, 38, 40, 230, 314);
  } else if (seasonImg) {
    ctx.drawImage(seasonImg, 78, 122, 150, 150);
  }
  ctx.restore();

  // 紙娃娃底部稱號膠囊
  ctx.fillStyle = "#2d765a";
  drawRoundedRect(ctx, 56, 358, 194, 30, 15);
  ctx.fill();
  ctx.fillStyle = "#fffdf6";
  ctx.font = "700 14px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${title.icon} ${title.name}`, 153, 378, 178);

  // 右側城鎮名片資訊
  ctx.textAlign = "left";
  if (crestImg) ctx.drawImage(crestImg, 286, 40, 52, 52);
  ctx.fillStyle = "#234a3b";
  ctx.font = "900 28px 'Noto Serif TC', 'Noto Sans TC', serif";
  ctx.fillText(String(nick).slice(0, 16), 348, 72, 364);

  ctx.fillStyle = "#7a5e3a";
  ctx.font = "700 14px 'Noto Sans TC', sans-serif";
  ctx.fillText(`${district?.districtName || "翡翠生態鎮"} · ${season.icon} ${season.name}`, 348, 96, 364);

  // 3 格核心 KPI
  const kpis = [
    { lbl: "✨ 城鎮繁榮度", val: String(prosperity) },
    { lbl: "💰 每回合稅收", val: `+${tax} 🪙` },
    { lbl: "📖 圖鑑進度", val: `${stats.pct}%` },
  ];
  kpis.forEach((k, idx) => {
    const kx = 290 + idx * 144;
    ctx.fillStyle = "rgba(255, 253, 248, 0.94)";
    drawRoundedRect(ctx, kx, 114, 134, 72, 12);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(154, 128, 96, 0.35)";
    ctx.stroke();
    ctx.fillStyle = "#6b5d4d";
    ctx.font = "700 12px 'Noto Sans TC', sans-serif";
    ctx.fillText(k.lbl, kx + 12, 138, 110);
    ctx.fillStyle = "#1f5a43";
    ctx.font = "900 22px 'Outfit', 'Noto Sans TC', sans-serif";
    ctx.fillText(k.val, kx + 12, 170, 110);
  });

  // 最高階代表地標卡片
  ctx.fillStyle = "rgba(255, 251, 241, 0.96)";
  drawRoundedRect(ctx, 290, 202, 422, 126, 16);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "rgba(202, 148, 52, 0.45)";
  ctx.stroke();

  if (landmarkImg) ctx.drawImage(landmarkImg, 306, 214, 100, 100);
  ctx.fillStyle = "#8a5a14";
  ctx.font = "800 13px 'Noto Sans TC', sans-serif";
  ctx.fillText("👑 代表地標建築", 420, 236, 278);
  ctx.fillStyle = "#224637";
  ctx.font = "900 21px 'Noto Serif TC', 'Noto Sans TC', serif";
  const lmName = bestLandmark?.def ? `${bestLandmark.def.name} ★Lv.${bestLandmark.lv}` : "紙雕生態起點";
  ctx.fillText(lmName, 420, 268, 278);
  ctx.fillStyle = "#5c5042";
  ctx.font = "600 13px 'Noto Sans TC', sans-serif";
  ctx.fillText(`運作中建築：${evalRes?.activeCount || 0} 棟｜累計收稅：${te.stats?.totalTaxCoins || 0} 🪙`, 420, 296, 278);

  // 榮譽與季節勳章徽章列（最多 6 枚，確保全部不超出 x=712）
  ctx.fillStyle = "#6c5d4c";
  ctx.font = "700 13px 'Noto Sans TC', sans-serif";
  if (ownedCosList.length) {
    ctx.fillText("🎖️ 榮譽勳章：", 292, 366, 92);
    ownedCosList.forEach((cos, idx) => {
      const im = cosImgs[idx];
      const bx = 386 + idx * 46;
      if (im) {
        ctx.drawImage(im, bx, 338, 40, 40);
      } else if (cos.icon) {
        ctx.font = "700 24px sans-serif";
        ctx.fillText(cos.icon, bx + 8, 368);
        ctx.font = "700 13px 'Noto Sans TC', sans-serif";
      }
    });
  } else {
    ctx.fillText("🌱 持續建設三階終極地標或季節商店收藏專屬榮譽勳章！", 292, 366, 418);
  }

  // 右下明信片郵戳
  ctx.textAlign = "right";
  ctx.fillStyle = "#8c7a64";
  ctx.font = "700 12px 'Noto Sans TC', sans-serif";
  ctx.fillText(`紙雕小鎮：打字物語 · ${getLocalDateKey()}`, W - 40, H - 34, 240);
  ctx.restore();
  return true;
}

// =========================================================================
// Phase 3 打字操作綁定（商船活動 / 圖鑑稱號與皮膚）
// =========================================================================
function startCommissionChallenge(p, comm) {
  if (!comm || comm.completed) return;
  const buffs = getActiveBuffs(p);
  const slowPct = Math.round(Math.max(0, Number(buffs.slowTimer || 0)) * 100);
  const effSec = Math.round(comm.timeLimitSec * (1 + slowPct / 100));
  _challengeState = {
    mode: "commission",
    comm,
    prompts: drawShuffledPrompts(p, comm.targetCount),
    idx: 0,
    mistakes: 0,
    maxMistakes: comm.maxMistakes,
    secLeft: effSec,
    slowPct,
    feedback: "",
    isErr: false,
  };
  startCountdownTick(() => {
    stopRetentionTimers();
    _setFeedbackCb?.("⏱️ 時間到！本次委託未能在限時內完成，調整呼吸再挑戰一次吧！", true);
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
  });
  _setFeedbackCb?.("");
  _renderCb?.();
}

async function startExpeditionChallenge(p) {
  const grade = _ctxRef?.getEffectiveGrade?.() || 5;
  const att = consumeExpeditionAttempt(p);
  if (!att.ok) {
    _setFeedbackCb?.(att.error, true);
    return;
  }
  await _ctxRef.saveProfile(p);
  if (_isEventsViewActiveCb && !_isEventsViewActiveCb()) return;
  const buffs = getActiveBuffs(p);
  const slowTimer = Number(buffs.slowTimer || 0);
  const slowPct = Math.round(Math.max(0, slowTimer) * 100);
  const s1 = EXPEDITION_STAGES[0];
  _challengeState = {
    mode: "expedition",
    stage: 1,
    clearedStage: 0,
    awaitingChoice: false,
    prompts: drawShuffledPrompts(p, s1.sentences || 1),
    idx: 0,
    mistakes: 0,
    maxMistakes: s1.maxMistakes,
    secLeft: getExpeditionStageTime(s1, grade, slowTimer),
    slowPct,
    feedback: "",
    isErr: false,
  };
  startCountdownTick(() => {
    stopRetentionTimers();
    _setFeedbackCb?.("⏱️ 探險超時！迷霧吞沒了本次未帶回的戰利品（你原本的原料和金幣都沒有少喔！）", true);
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
  });
  _setFeedbackCb?.("");
  _renderCb?.();
}

async function handleEventsTypeSubmit(p, rawValue) {
  const val = String(rawValue || "").trim();
  if (!val) return;
  const grade = _ctxRef?.getEffectiveGrade?.() || 5;
  const deal = getDailyMerchantDeal(p);
  const wantMat = deal.wantMat;

  // 1. 每日商船出售
  if (wantMat && (val === wantMat.name || val === "出售" || val === "裝船" || val === "商船")) {
    const res = tradeWithMerchantShip(p);
    if (!res.ok) {
      _setFeedbackCb?.(res.error, true);
      return;
    }
    await _ctxRef.saveProfile(p);
    _ctxRef.renderHud();
    _setFeedbackCb?.(`⛵ 商船裝船完成！售出 ${res.deal.needQty} 份「${res.deal.wantMat.name}」獲得 +${res.deal.rewardCoins} 🪙（🔥×${res.deal.bonusMult}）！`);
    _ctxRef.showToast?.(`⛵ 商船收購成交！+${res.deal.rewardCoins} 🪙！`, 3400);
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
    return;
  }

  // 2. 秘境探險
  if (val === "探險" || val === "出發探險" || val === "秘境探險") {
    await startExpeditionChallenge(p);
    return;
  }

  // 3. 每日委託（支援「委託 1」/「委託1」/「1」或完整委託標題）
  const comms = getDailyCommissions(p, grade);
  const numM = val.match(/^(?:委託|接取)?\s*(\d+)$/);
  const matchedComm = numM
    ? comms[Number(numM[1]) - 1]
    : comms.find((c) => c.title === val);
  if (matchedComm) {
    if (matchedComm.completed) {
      _setFeedbackCb?.(`「${matchedComm.title}」今天已經完成囉！`, true);
      return;
    }
    startCommissionChallenge(p, matchedComm);
    return;
  }

  // 4. 季節限定商品兌換 / 已擁有皮膚切換
  const season = getCurrentSeason();
  const matchedSeason = (season.shopItems || []).find((it) => it.name === val);
  if (matchedSeason) {
    const te = ensureTownEngineDefaults(p);
    const owned = matchedSeason.kind === "skin"
      ? te.ownedSkins.includes(matchedSeason.id)
      : te.ownedHonorCosmetics.includes(matchedSeason.id);
    if (owned && matchedSeason.kind === "skin") {
      const res = toggleDistrictSkin(p, matchedSeason.id);
      if (!res.ok) { _setFeedbackCb?.(res.error, true); return; }
      await _ctxRef.saveProfile(p);
      _ctxRef.onTownMutated?.();
      _setFeedbackCb?.(res.activeSkin ? `🎨 已套用皮膚「${matchedSeason.name}」！` : "已恢復經典手作木紋格線風格。");
      if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
      return;
    }
    if (owned) {
      _setFeedbackCb?.(`「${matchedSeason.name}」已經收藏囉！`, true);
      return;
    }
    const res = buySeasonalItem(p, matchedSeason.id);
    if (!res.ok) { _setFeedbackCb?.(res.error, true); return; }
    await _ctxRef.saveProfile(p);
    _ctxRef.renderHud();
    _ctxRef.onTownMutated?.();
    const extraTxt = res.item.kind === "skin"
      ? "並自動套用到 3D 知識城鎮！"
      : `（已同步登上小鎮名片${res.item.wardrobeLabel ? `，並免費解鎖衣櫥頭飾「${res.item.wardrobeLabel}」` : ""}）！`;
    _setFeedbackCb?.(`✨ 季節限定兌換成功！已收藏「${res.item.name}」${extraTxt}`);
    _ctxRef.showToast?.(`✨ 已兌換季節限定「${res.item.name}」！`, 3600);
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
    return;
  }

  // 5. 跨季已收藏皮膚切換
  const skinHit = getAllSeasonSkinsCatalog().find((sk) => sk.name === val);
  if (skinHit) {
    const res = toggleDistrictSkin(p, skinHit.id);
    if (!res.ok) { _setFeedbackCb?.(res.error, true); return; }
    await _ctxRef.saveProfile(p);
    _ctxRef.onTownMutated?.();
    _setFeedbackCb?.(res.activeSkin ? `🎨 已套用皮膚「${skinHit.name}」！` : "已恢復經典手作木紋格線風格。");
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
    return;
  }

  _setFeedbackCb?.(`找不到指令「${val}」，請輸入商船原料名、「探險」、「委託 1」或季節商品名稱！`, true);
}

async function handleCodexTypeSubmit(p, rawValue) {
  const val = String(rawValue || "").trim();
  if (!val) return;
  // 1. 稱號配戴
  const titleHit = TITLES_CATALOG.find((t) => t.name === val);
  if (titleHit) {
    const res = setActiveTitle(p, titleHit.id);
    if (!res.ok) {
      _setFeedbackCb?.(res.error, true);
      return;
    }
    await _ctxRef.saveProfile(p);
    _ctxRef.renderHud();
    _setFeedbackCb?.(`🏷️ 已配戴稱號「${res.title.icon} ${res.title.name}」！已同步顯示在頂部頭銜與小鎮名片！`);
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
    return;
  }
  // 2. 四季皮膚切換
  const skinHit = getAllSeasonSkinsCatalog().find((sk) => sk.name === val);
  if (skinHit) {
    const res = toggleDistrictSkin(p, skinHit.id);
    if (!res.ok) { _setFeedbackCb?.(res.error, true); return; }
    await _ctxRef.saveProfile(p);
    _ctxRef.onTownMutated?.();
    _setFeedbackCb?.(res.activeSkin ? `🎨 已套用皮膚「${skinHit.name}」！` : "已恢復經典手作木紋格線風格。");
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
    return;
  }
  _setFeedbackCb?.(`找不到稱號或皮膚「${val}」，請輸入完整的稱號或皮膚名稱！`, true);
}

export function bindRetentionTypeBars(p) {
  const isExempt = () => p?.role === "admin";
  const bindBar = (inputId, btnId, handler) => {
    const inp = document.getElementById(inputId);
    const btn = document.getElementById(btnId);
    if (!inp) return;
    const run = async () => {
      const val = String(inp.value || "").trim();
      if (!val) return;
      if (_runWithBusyLockCb) {
        await _runWithBusyLockCb(() => handler(p, val));
      } else {
        await handler(p, val);
      }
      if (inp.isConnected) inp.value = "";
    };
    attachImeSafeInput(inp, {
      strictAntiVoice: true,
      isExempt,
      onBlocked: (reason) => {
        _setFeedbackCb?.(reason === "voice" ? "⚠️ 請親自打字輸入，勿使用語音輸入喔！" : "⚠️ 請親自打字輸入，勿使用貼上喔！", true);
      },
      onSubmit: () => run(),
    });
    btn?.addEventListener("click", () => run());
  };
  bindBar("tpEventsTypeInput", "btnTpEventsTypeSubmit", handleEventsTypeSubmit);
  bindBar("tpCodexTypeInput", "btnTpCodexTypeSubmit", handleCodexTypeSubmit);
}

// =========================================================================
// Phase 3 事件委派處理器（回傳 true 表示事件已處理）
// =========================================================================
export async function handleRetentionClick(e, p) {
  const grade = _ctxRef?.getEffectiveGrade?.() || 5;

  // 打字操作提示膠囊：僅聚焦輸入框並提示要打的內容（絕不直接點擊執行！）
  const hintBtn = e.target.closest("[data-tp-type-hint]");
  if (hintBtn) {
    const phrase = hintBtn.dataset.tpTypeHint || "";
    const targetId = hintBtn.dataset.tpHintTarget || "tpEventsTypeInput";
    const label = hintBtn.dataset.tpHintLabel || "執行";
    const inp = document.getElementById(targetId);
    if (inp) {
      inp.focus();
      inp.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }
    _setFeedbackCb?.(`⌨️ 請在上方輸入框打出「${phrase}」並按 Enter ${label}！`, false);
    return true;
  }

  // 探險：見好就收帶走戰利品
  if (e.target.closest("[data-tp-exp-cashout]") && _challengeState?.mode === "expedition" && _challengeState.clearedStage > 0) {
    const stageCleared = _challengeState.clearedStage;
    stopRetentionTimers();
    const res = claimExpeditionLoot(p, stageCleared);
    if (res.ok) {
      await _ctxRef.saveProfile(p);
      _ctxRef.renderHud();
      const t2Txt = res.t2Granted ? `、⚙️ ${res.t2Granted.name}+${res.t2Granted.amount}` : "";
      const tNote = res.newTitles?.length ? ` 🏷️ 解鎖稱號：${res.newTitles.map((t) => `${t.icon}${t.name}`).join("、")}！` : "";
      _setFeedbackCb?.(`💰 見好就收！安全帶回第 ${stageCleared} 層戰利品：🌿 ${res.t1Granted.name}+${res.t1Granted.amount}${t2Txt}、+${res.coins} 🪙！${tNote}`);
      _ctxRef.showToast?.(`💰 探險滿載而歸！+${res.t1Granted.amount} ${res.t1Granted.name} · +${res.coins} 🪙！`, 3800);
    }
    if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
    return true;
  }

  // 探險：勇闖下一層
  if (e.target.closest("[data-tp-exp-push]") && _challengeState?.mode === "expedition" && _challengeState.awaitingChoice) {
    const nextStageNum = _challengeState.clearedStage + 1;
    const nextStage = EXPEDITION_STAGES.find((s) => s.stage === nextStageNum);
    if (!nextStage) return true;
    const buffs = getActiveBuffs(p);
    const slowTimer = Number(buffs.slowTimer || 0);
    const slowPct = Math.round(Math.max(0, slowTimer) * 100);
    _challengeState = {
      mode: "expedition",
      stage: nextStage.stage,
      clearedStage: _challengeState.clearedStage,
      awaitingChoice: false,
      prompts: drawShuffledPrompts(p, nextStage.sentences || 1),
      idx: 0,
      mistakes: 0,
      maxMistakes: nextStage.maxMistakes,
      secLeft: getExpeditionStageTime(nextStage, grade, slowTimer),
      slowPct,
      feedback: "",
      isErr: false,
    };
    startCountdownTick(() => {
      stopRetentionTimers();
      _setFeedbackCb?.("💪 深入探險超時了！未帶回的戰利品留在迷霧中，下次看準時機見好就收喔！", true);
      if (!_isPlannerOpenCb || _isPlannerOpenCb()) _renderCb?.();
    });
    _renderCb?.();
    return true;
  }

  if (e.target.closest("[data-tp-chal-submit]")) {
    await handleChallengeSubmit();
    return true;
  }

  if (e.target.closest("[data-tp-chal-abort]")) {
    stopRetentionTimers();
    _setFeedbackCb?.("已離開挑戰。");
    _renderCb?.();
    return true;
  }

  // 圖鑑子分頁切換
  const codexSub = e.target.closest("[data-tp-codex-sub]");
  if (codexSub) {
    _codexSubTab = codexSub.dataset.tpCodexSub || "card";
    _renderCb?.();
    return true;
  }

  // 紙娃娃自由衣櫥直達（純表達零測驗）
  if (e.target.closest("[data-tp-open-wardrobe]")) {
    _ctxRef?.openWardrobe?.();
    return true;
  }

  // 重播破關大滿貫慶典劇場
  if (e.target.closest("[data-tp-replay-finale]")) {
    _ctxRef?.replayGrandFinale?.();
    return true;
  }

  // 重新繪製小鎮名片
  if (e.target.closest("[data-tp-redraw-card]")) {
    const ok = await renderCallingCardCanvas(p);
    if (ok) _setFeedbackCb?.("🔄 已更新高畫質小鎮名片預覽！");
    return true;
  }

  // 下載小鎮名片 PNG
  if (e.target.closest("[data-tp-download-card]")) {
    const ok = await renderCallingCardCanvas(p);
    if (!ok || (_isPlannerOpenCb && !_isPlannerOpenCb())) return true;
    const canvas = document.getElementById("townCallingCardCanvas");
    if (!canvas || !canvas.isConnected) return true;
    try {
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      const nick = String(_ctxRef?.getPlayerNickname?.() || p.nickname || p.displayName || "小鎮旅人").replace(/[\\/:*?"<>|]/g, "");
      a.download = `紙雕小鎮名片_${nick || "旅人"}.png`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      a.remove();
      _setFeedbackCb?.("📸 已匯出高畫質紙雕小鎮名片 PNG！快跟同學分享你的城鎮成就吧！");
      _ctxRef.showToast?.("📸 小鎮名片 PNG 下載完成！", 3200);
    } catch {
      _setFeedbackCb?.("匯出名片失敗，請再試一次！", true);
    }
    return true;
  }

  return false;
}
