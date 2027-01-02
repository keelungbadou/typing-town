// 《紙雕小鎮：打字物語》主控制器
// 特色：真實建築座標觸發 + 伴讀動態立繪 RPG 對話框（無選項純打字）+ 連續 AI 對話 + 能量/任務/背包系統
import {
  DIFFICULTY_META,
  FARM_PLOT_PRICES,
  FARM_PLOT_COORDS,
  FARM_CARE_TERMS,
  STUDY_ZH_BY_GRADE,
  STUDY_EN_BY_GRADE,
  GODZILLA_CHANTS,
  GODZILLA_CHANTS_EN,
  WATER_SAFETY_CHANTS,
  WATER_SAFETY_CHANTS_EN,
  PRINCIPAL_ZH_BY_GRADE,
  PRINCIPAL_MATH_BY_GRADE,
  PRINCIPAL_EN_BY_GRADE,
  PRINCIPAL_IDIOM_PUNISHMENTS,
  PRINCIPAL_IDIOM_PUNISHMENTS_BY_GRADE,
  PRINCIPAL_MATH_FORMULAS,
  PRINCIPAL_MATH_FORMULAS_BY_GRADE,
  PRINCIPAL_EN_WORDS,
  PRINCIPAL_EN_WORDS_BY_GRADE,
  TOWN_LANDMARKS,
  ALL_SHOP_ITEMS,
  DECOR_SHOP_ITEMS,
  RENT_MAX_PER_TYPE,
  RENT_DIMINISH_TIERS,
  BUILDING_RENT_MAP,
  RENT_TASK_TERMS,
  RENT_TASK_TERMS_EN,
  RENT_TYPING_SENTENCES,
  RENT_TYPING_SENTENCES_EN,
  TOWN_QUESTS,
  buildDailyQuests,
  resolveLandmarkByPos,
  resolveFarmPlotByPos,
  getLandmarkByKey,
  resolveStudentGrade,
  buildLocalFallbackReply,
  initQuestionBanks,
  ensureGradeQuestionBanks,
} from "./town_data.js";
import { buildEnGlossPairs } from "./en_gloss.js";
import {
  compareTypingProgress,
  classifyTypingIntent,
  normalizeText,
  attachImeSafeInput,
  calcSpeedMetric,
  calcLevelFromXp,
  getRankByStanding,
  buildStandingRankMap,
  computeClassTypingScore,
} from "./typing_engine.js";
import {
  getAuthMode,
  getCurrentSessionProfile,
  loginWithEmail,
  registerWithEmail,
  loginAsGuest,
  clearGuestSaves,
  saveProfile,
  fetchLeaderboard,
  fetchDirectory,
  fetchTownSettings,
  getCachedTownSettings,
  savePerfProfilePreset,
  saveDistrictSceneryDefault,
  fetchPlayerTown,
  visitFarmPlant,
  visitFarmCare,
  fetchInbox,
  sendTownMail,
  markTownMailRead,
  deleteTownMail,
  signOutPlayer,
} from "./firebase_client.js";
import { containsProfanity } from "./profanity_filter.js";
import { townAudio } from "./audio_manager.js";
import { resolveEduDomain, appendEduAttemptToProfile } from "./edu_domains.js";
import { checkAndRunExamMode, isExamModeLocked } from "./exam_mode.js";
import {
  DAILY_BOOST_ROUNDS,
  loadAllDistricts,
  ensureTownEngineDefaults,
  getActiveDistrictAndState,
  getDistrictExact,
  getWorldSwitchTargets,
  buildDistrict3DSnapshot,
  getActiveBuffs,
  getCurrentSeason,
  getActiveTitleObj,
  syncUnlockedTitles,
  computeDistrictFinaleProgress,
  pickHarvestMaterialPrompt,
  settleTypingHarvestAndTaxCycle,
  checkBuildingUnlocked,
  buildOnDistrictCell,
  upgradeBuildingStar,
  getStarUpgradeCost,
  getTotalEmpireProsperity,
  getFogUnlockCost,
  canUnlockFogCell,
  unlockFogCell,
  relocateDistrictBuilding,
  demolishDistrictBuilding,
  setTargetDistrictBuilding,
  pickSmartTier1Material,
  toggleCustomDistrictRoad,
  CUSTOM_ROAD_COST,
  CUSTOM_ROAD_REFUND,
  requestArchitectHint,
  isMaterialUnlockedForBarter,
  getBarterBuyPrice,
  getBarterSwapRatio,
  barterBuyMaterial,
  barterSwapMaterials,
  RELOCATE_FEE_COINS,
  DEMOLISH_FEE_COINS,
  ARCHITECT_HINT_COINS,
} from "./town_economy.js";
import { buildOccupancyMap, getBuildingMap, getTerrainAt, previewPlacementRuleCheck } from "./rule_evaluator.js";
import {
  initTownPlannerUI,
  openTownPlannerModal,
  closeTownPlannerModal,
  showTownInfoView,
  getTownPlannerViewTarget,
  isTownPlannerOpen,
  renderHudTownPill,
} from "./town_planner_ui.js";
import {
  initRichTooltip,
  registerRichTip,
  setDynamicRichTip,
  clearDynamicRichTips,
  hideRichTooltip,
} from "./rich_tooltip.js";

const AI_CFG_KEY = "typing_town_ai_cfg_v1";
const TIME_MODES = ["realtime", "morning", "day", "sunset", "night"];
const TIME_LABELS = { realtime: "🕒 即時", morning: "🌅 早晨", day: "☀️ 正午", sunset: "🌇 黃昏", night: "🌙 星空" };
const TIME_ICONS = { realtime: "🕒", morning: "🌅", day: "☀️", sunset: "🌇", night: "🌙" };

let profile = null;
let plaza = null;
let timeIdx = 0;
let authTab = "guest";
let visitingPlayer = null; // { uid, displayName, role, sceneEdits, ... }
let unreadMailCount = 0;
let mailSelectedUid = "";
let mailRecipientsCache = [];
let lastLeaderboardCache = [];
let inboxCache = [];
let stationPage = 0;
let stationSearchQuery = "";
let bagPage = 0;
let _defaultSceneCache = null;
let bgTickTimer = 0;
let adminFpsRaf = 0;
let lastReadyCropToastCnt = 0;
let lastFreeRestAt = 0;
let lastRegenAt = Date.now();
let activeHarvestPrompt = null; // { material, promptText, district }
let currentTurnMistakes = 0;
let godzillaTimer = 0;
let godzillaSecLeft = 0;
let godzillaChant = "";
let godzillaChantLang = "zh";
let godzillaMistakes = 0;
let townSettings = {
  classLangMode: "free",
  sandboxes: { enabled: false, unassignedMode: "own_class", groups: [] },
};
let activeChatLang = "zh";
let rentGoalLang = "zh";
let goalHintLevel = 0;

const keysDown = new Set();
const hasCoarsePrimary = Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
let isTouchDevice = hasCoarsePrimary;
let joyMoveX = 0;
let joyMoveZ = 0;
let joyPointerId = null;
let nearestZone = null;
let nearestFarmPlot = null;
let nearestRentProp = null;
let active3DWorldView = "plaza";
let nearestDistrictTile = null;
let worldCurtainTimer = 0;
let worldCurtainHideTimer = 0;
let activeRentProp = null;
let rentGoalSentence = "";
let rentGoalExplain = "";
let rentTickTimer = 0;
let rentMarkerEl = null;
let activeFieldPlotIdx = -1;
let fieldGoalSentence = "";
let fieldGoalLang = "zh";
let fieldGoalExplain = "";
let fieldTickTimer = 0;
let farmMarkerEl = null;
let bagActionMode = "use";
let previewFullTownOn = false;
let proxTimer = null;

// RPG Dialogue state
let panelOpen = false;
let activeLandmark = null;
let currentGoal = null;
let portraitPose = "idle";
let npcHistory = {}; // { landmarkKey: [{role, text}] }
let imeBinding = null;
let toastTimer = null;
let lastRewardAt = 0;
let lastSubmittedByZone = {};
let recentGoalsByZone = {};
let shopChatTurns = 0;
let autoCloseTimer = 0;
let isChatSubmitting = false;
let chatReqSeq = 0;
let lastMarkerProjAt = 0;
const MAX_SHOP_CHAT_TURNS = 3;
let markerRaf = 0;
let markerEls = {};
let poseTimer = 0;
let farmTickTimer = 0;
const POSES = ["idle", "happy", "think", "sleep"];

const $ = (id) => document.getElementById(id);

function showToast(msg, ms = 2600) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), ms);
}

function getAiConfig() {
  try {
    const raw = localStorage.getItem(AI_CFG_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveAiConfig(cfg) {
  try {
    if (!cfg || !cfg.apiKey) localStorage.removeItem(AI_CFG_KEY);
    else localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg));
  } catch {}
}

function getAdminPreviewGrade() {
  if (!isStaffRole(profile)) return 0;
  try {
    const g = Number(localStorage.getItem("tt_admin_preview_grade") || 0);
    return [3, 4, 5, 6].includes(g) ? g : 0;
  } catch {
    return 0;
  }
}

function isStaffRole(p = profile) {
  return Boolean(p && (p.role === "admin" || p.role === "teacher"));
}

function getEffectiveGrade(targetProfile = profile) {
  if (isStaffRole(targetProfile)) {
    const pg = getAdminPreviewGrade();
    if (pg) return pg;
  }
  return resolveStudentGrade(targetProfile?.className);
}

function isZhuyinLockedForProfile(targetProfile = profile) {
  if (!targetProfile) return false;
  if (targetProfile.role === "student") return resolveStudentGrade(targetProfile.className) >= 4;
  if (isStaffRole(targetProfile)) return getAdminPreviewGrade() >= 4;
  return false;
}

function ensureProfileDefaults(p) {
  if (p.energy === undefined) p.energy = 100;
  if (!p.maxEnergy) p.maxEnergy = 100;
  if (p.xpBuffRounds === undefined) p.xpBuffRounds = 0;
  if (!p.xpBuffMult) p.xpBuffMult = 1;
  if (p.coinBuffRounds === undefined) p.coinBuffRounds = 0;
  if (!p.coinBuffMult) p.coinBuffMult = 1;
  if (p.energySaveRounds === undefined) p.energySaveRounds = 0;
  if (p.bonusCoinRounds === undefined) p.bonusCoinRounds = 0;
  if (!p.bonusCoinAmt || Number(p.bonusCoinAmt) > 3) p.bonusCoinAmt = 1;
  if (!p.rentCollectedAt || typeof p.rentCollectedAt !== "object") p.rentCollectedAt = {};
  ensureRentDailyState(p);
  if (!p.inventory || typeof p.inventory !== "object") p.inventory = {};
  if (!p.questStats || typeof p.questStats !== "object") {
    p.questStats = {
      rounds: 0, en_rounds: 0, bought_bakery: 0, bought_bookshop: 0, chars: 0, combo: 0,
      district_builds: 0, bag_barter: 0, district_expand: 0,
    };
  }
  if (p.questStats.en_rounds === undefined) p.questStats.en_rounds = 0;
  if (p.questStats.district_builds === undefined) p.questStats.district_builds = 0;
  if (p.questStats.bag_barter === undefined) p.questStats.bag_barter = 0;
  if (p.questStats.district_expand === undefined) p.questStats.district_expand = 0;
  if (!p.dailyFirstWin || typeof p.dailyFirstWin !== "object") {
    p.dailyFirstWin = { zh: "", en: "" };
  }
  if (!Array.isArray(p.claimedQuests)) p.claimedQuests = [];
  ensureDailyQuestState(p);
  p.farmPlots = normalizeFarmPlots(p.farmPlots);
  if (p.unlockedFarmPlots === undefined) p.unlockedFarmPlots = 0;
  p.unlockedFarmPlots = Math.max(0, Math.min(5, Number(p.unlockedFarmPlots) || 0));
  p.unlockedPlots = normalizeUnlockedPlots(p.unlockedPlots, p.unlockedFarmPlots);
  if (isStaffRole(p)) {
    p.unlockedPlots = [true, true, true, true, true];
  }
  p.unlockedFarmPlots = p.unlockedPlots.filter(Boolean).length;
  if (p.visitTickets === undefined) p.visitTickets = 0;
  p.visitTickets = Math.max(0, Number(p.visitTickets) || 0);
  p.principalPenaltyCount = Math.max(0, Math.min(3, Math.floor(Number(p.principalPenaltyCount) || 0)));
  p.ufoTubePremium = Boolean(p.ufoTubePremium);
  ensureTownEngineDefaults(p);
  const stuGrade = getEffectiveGrade(p);
  const lockNoZhuyin = isZhuyinLockedForProfile(p);
  if (lockNoZhuyin) {
    // 4 年級以上學生一律強制關閉注音（使用 Noto Serif TC）
    p.zhuyin = false;
  } else if (p.zhuyin === undefined) {
    p.zhuyin = !isGuestProfile(p);
  }
  if (p.aiMode === undefined) p.aiMode = false;
  if (!p.eduStats || typeof p.eduStats !== "object") {
    p.eduStats = { independentHits: 0, hintedHits: 0, enExpressHits: 0 };
  }
  p.eduStats.independentHits = Number(p.eduStats.independentHits || 0);
  p.eduStats.hintedHits = Number(p.eduStats.hintedHits || 0);
  p.eduStats.enExpressHits = Number(p.eduStats.enExpressHits || 0);
  if (!Array.isArray(p.answerLog)) p.answerLog = [];
  if (!p.topicStats || typeof p.topicStats !== "object") p.topicStats = {};
  if (!p.domainStats || typeof p.domainStats !== "object") p.domainStats = {};
  if (![1, 2, 3, 4, 5].includes(Number(p.difficulty))) p.difficulty = 1;
  if (!p.weakChars) p.weakChars = {};
  if (!p.affinity) p.affinity = {};
  if (!p.typingStats || typeof p.typingStats !== "object") p.typingStats = {};
  if (!p.typingStats.zh || typeof p.typingStats.zh !== "object") {
    p.typingStats.zh = { correctChars: 0, wrongChars: 0, bestCpm: 0, totalChars: 0, totalSec: 0, rounds: 0 };
  }
  if (!p.typingStats.en || typeof p.typingStats.en !== "object") {
    p.typingStats.en = { correctChars: 0, wrongChars: 0, bestCpm: 0, bestWpm: 0, totalChars: 0, totalSec: 0, rounds: 0 };
  }
  for (const k of ["correctChars", "wrongChars", "bestCpm", "totalChars", "totalSec", "rounds"]) {
    p.typingStats.zh[k] = Number(p.typingStats.zh[k] || 0);
    p.typingStats.en[k] = Number(p.typingStats.en[k] || 0);
  }
  p.typingStats.en.bestWpm = Number(p.typingStats.en.bestWpm || 0);
  // Only backfill legacy bestCpm/bestWpm when typingStats already has actual recorded history
  const zhHasHist = p.typingStats.zh.rounds > 0 || p.typingStats.zh.correctChars > 0 || p.typingStats.zh.totalSec > 0;
  const enHasHist = p.typingStats.en.rounds > 0 || p.typingStats.en.correctChars > 0 || p.typingStats.en.totalSec > 0;
  if (zhHasHist && (p.bestCpm || 0) > p.typingStats.zh.bestCpm) p.typingStats.zh.bestCpm = Number(p.bestCpm || 0);
  if (enHasHist && (p.bestWpm || 0) > p.typingStats.en.bestWpm) p.typingStats.en.bestWpm = Number(p.bestWpm || 0);
  return p;
}

function normalizeFarmPlots(raw) {
  const out = [null, null, null, null, null];
  if (!raw || typeof raw !== "object") return out;
  for (let i = 0; i < 5; i++) {
    const slot = Array.isArray(raw) ? raw[i] : (raw[i] ?? raw[String(i)]);
    if (slot && typeof slot === "object" && (slot.seedId || slot.cropId)) {
      out[i] = { ...slot, bonusPct: Math.max(0, Number(slot.bonusPct || 0)) };
    }
  }
  return out;
}

function normalizeUnlockedPlots(raw, fallbackCount = 0) {
  if (raw && typeof raw === "object") {
    const arr = Array.isArray(raw)
      ? raw.slice(0, 5)
      : Array.from({ length: 5 }, (_, i) => raw[i] ?? raw[String(i)]);
    if (arr.some((x) => x !== undefined)) {
      return Array.from({ length: 5 }, (_, i) => Boolean(arr[i]));
    }
  }
  const n = Math.max(0, Math.min(5, Math.floor(Number(fallbackCount) || 0)));
  return Array.from({ length: 5 }, (_, i) => i < n);
}

function getUnlockedPlots(p = profile) {
  if (!p) return [false, false, false, false, false];
  if (isStaffRole(p)) return [true, true, true, true, true];
  return normalizeUnlockedPlots(p.unlockedPlots, p.unlockedFarmPlots);
}

function isPlotUnlocked(idx, p = profile) {
  return Boolean(getUnlockedPlots(p)[idx]);
}

function getAutoDifficulty() {
  const { level } = calcLevelFromXp(profile?.xp || 0);
  if (level >= 7) return 5;
  if (level >= 5) return 4;
  if (level >= 3) return 3;
  if (level >= 2) return 2;
  return 1;
}

function getTopWeakChars(n = 3) {
  if (!profile?.weakChars) return [];
  return Object.entries(profile.weakChars)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([c]) => c);
}

function isGuestProfile(p = profile) {
  return Boolean(p && (p.role === "guest" || p.isGuest));
}

function getTownDollLabel(p) {
  if (!p) return "路人甲";
  const nk = String(p.nickname || "").trim();
  if (nk) return nk;
  const cls = String(p.className || "").trim();
  const seat = String(p.seatNo || "").trim();
  const meta = [cls, seat ? `${seat}號` : ""].filter(Boolean).join(" ");
  if (meta) return meta;
  if (p.role && p.role !== "student") {
    const dn = String(p.displayName || "").trim();
    if (dn) return dn;
  }
  return "路人甲";
}

function getPlayerNickname(p = profile) {
  return getTownDollLabel(p);
}

function getPlayerStanding(targetUid = profile?.uid, board = lastLeaderboardCache) {
  const src = Array.isArray(board) ? board : [];
  const merged = src.map((p) => (
    profile && p && p.uid === profile.uid
      ? { ...p, xp: Number(profile.xp || 0), bestCpm: Number(profile.bestCpm || p.bestCpm || 0) }
      : p
  )).filter((p) => p && p.uid);
  if (profile && targetUid === profile.uid && !merged.some((p) => p.uid === profile.uid)) {
    merged.push({ uid: profile.uid, xp: Number(profile.xp || 0), bestCpm: Number(profile.bestCpm || 0) });
  }
  if (!merged.length) return { rank: 1, total: 1, ...getRankByStanding(1, 1) };
  const { map, total } = buildStandingRankMap(merged);
  return map.get(targetUid) || { rank: total, total, ...getRankByStanding(total, total) };
}

function syncPlayerNameplate() {
  const lbl = document.querySelector(".plaza-label.is-me");
  if (!lbl || !profile) return;
  const rkEl = lbl.querySelector(".pl-rank-tag, .pl-crown-pill > span:last-child");
  const nmEl = lbl.querySelector(".pl-name");
  if (rkEl) rkEl.textContent = getPlayerStanding(profile.uid).title;
  if (nmEl) nmEl.textContent = getPlayerNickname(profile);
}

function formatPublicName(p) {
  if (!p) return "小鎮旅人";
  if (p.role === "student") {
    const nick = String(p.nickname || "").trim();
    const cls = String(p.className || "").trim();
    const seat = String(p.seatNo || "").trim();
    const meta = [cls, seat ? `${seat}號` : ""].filter(Boolean).join(" ");
    if (nick && meta) return `${meta} · ${nick}`;
    if (nick) return nick;
    if (meta) return meta;
    return "小鎮同學";
  }
  return String(p.nickname || p.displayName || "小鎮旅人").trim();
}

function escapeHtml(s) {
  return String(s || "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[m]));
}

function renderPortrait(landmark, pose = "idle") {
  portraitPose = pose;
  const stage = $("rpgPortraitStage");
  const nameEl = $("rpgPortraitName");
  if (!stage || !landmark) return;
  nameEl.textContent = profile?.lang === "en" ? `${landmark.npcNameEn} (${landmark.npcNameZh})` : landmark.npcNameZh;
  if (landmark.portrait?.type === "live") {
    stage.innerHTML = `<div class="tt-anim-viewport pose-${pose}"><img class="tt-anim-strip" src="${landmark.portrait.sheet}" alt="${escapeHtml(landmark.npcNameZh)}" /></div>`;
  } else {
    stage.innerHTML = `<div class="tt-grid-sprite pose-${pose}" style="background-image:url('${landmark.portrait.sheet}');"></div>`;
  }
}

let _lastProfileSyncAt = 0;
function syncSelfFromServerBoard(board) {
  if (!profile || !Array.isArray(board) || isGuestProfile(profile)) return false;
  const me = board.find((x) => x && x.uid === profile.uid);
  if (!me) return false;
  const srvAt = Number(me.updatedAt || 0);
  const locAt = Number(profile.updatedAt || 0);
  const srvXp = Number(me.xp || 0);
  const locXp = Number(profile.xp || 0);
  const isNewer = (srvAt > 0 && srvAt > locAt) || (srvAt === 0 && srvXp > locXp);
  if (!isNewer) return false;
  let changed = false;
  if (srvXp !== locXp) { profile.xp = srvXp; changed = true; }
  const srvCoins = Number(me.coins ?? profile.coins);
  if (Number.isFinite(srvCoins) && srvCoins !== Number(profile.coins || 0)) { profile.coins = srvCoins; changed = true; }
  if (srvAt > locAt) profile.updatedAt = srvAt;
  return changed;
}

function renderHud() {
  if (!profile) return;
  const rank = getPlayerStanding(profile.uid);
  const { level } = calcLevelFromXp(profile.xp);
  const activeTitle = getActiveTitleObj(profile);
  $("hudRankIcon").textContent = activeTitle?.icon || rank.icon;
  const hudLabel = getPlayerNickname(profile);
  $("hudName").textContent = isGuestProfile(profile) ? `${hudLabel} (試玩)` : hudLabel;
  const titleName = activeTitle?.name || rank.title || "";
  const hudLvEl = $("hudLevel");
  if (hudLvEl) {
    hudLvEl.innerHTML = titleName
      ? `Lv.${level}<span class="tt-hud-level-title"> ${escapeHtml(titleName)}</span>`
      : `Lv.${level}`;
    hudLvEl.title = titleName ? `Lv.${level} ${titleName}` : `Lv.${level}`;
  }
  $("hudXp").textContent = `${profile.xp || 0} XP`;
  $("hudCoins").textContent = `🪙 ${profile.coins || 0}`;
  $("hudEnergy").textContent = `⚡ ${profile.energy}/${profile.maxEnergy}`;
  if ($("hudTickets")) $("hudTickets").textContent = `🎫 ${profile.visitTickets || 0}`;
  if ($("hudCombo")) $("hudCombo").textContent = `🔥 ${profile.combo || 0}`;

  // Active Buff summary icon button (self-healing if cached HTML omitted it)
  let buffBtn = $("hudBuffRow");
  const topBtns = document.querySelector(".tt-player-top-btns");
  if (!buffBtn && topBtns) {
    buffBtn = document.createElement("button");
    buffBtn.type = "button";
    buffBtn.id = "hudBuffRow";
    buffBtn.className = "tt-hud-buff-btn hidden";
    buffBtn.setAttribute("data-tt-tip", "hud_all_buffs");
    buffBtn.setAttribute("aria-label", "查看目前所有增益效果");
    buffBtn.setAttribute("title", "查看目前所有增益效果");
    topBtns.insertBefore(buffBtn, topBtns.firstChild);
  } else if (buffBtn && topBtns && buffBtn.parentElement !== topBtns) {
    topBtns.insertBefore(buffBtn, topBtns.firstChild);
  }
  const teNow = ensureTownEngineDefaults(profile);
  const activeDistSnap = getActiveDistrictAndState(profile);
  const taxPerCycle = Number(activeDistSnap?.evalRes?.totalCoinsPerCycle || 0);
  const boostLeft = Math.max(0, DAILY_BOOST_ROUNDS - Number(teNow?.dailyBoost?.used || 0));
  const tBuffs = getActiveBuffs(profile);
  const economyItems = [];
  const townItems = [];
  const itemItems = [];

  if (taxPerCycle > 0) economyItems.push(`💰 每回稅收：+${taxPerCycle.toLocaleString()} 🪙`);
  if (boostLeft > 0) economyItems.push(`🔥 每日雙倍原料：×2（剩 ${boostLeft}/${DAILY_BOOST_ROUNDS} 局）`);
  if (tBuffs.slowTimer > 0) {
    const pct = Math.round(tBuffs.slowTimer * 100);
    townItems.push(`🕰️ 慢時強化：限時倒數時間 +${pct}%（鐘樓）`);
  }
  if (tBuffs.comboMaterial > 0) {
    const pct = Math.round(tBuffs.comboMaterial * 100);
    townItems.push(`⚒️ 連擊產料：3 連擊以上多採原料（+${pct}%，工坊）`);
  }
  if (tBuffs.freeHintEvery > 0) {
    townItems.push(`📚 提示充能：每連對 ${tBuffs.freeHintEvery} 題免費建築師提示（圖書館）`);
  }
  if (tBuffs.perfectInterest > 0) {
    const pct = Math.round(tBuffs.perfectInterest * 100);
    townItems.push(`🏦 零誤利息：零失誤結算稅收額外 +${pct}%（金庫）`);
  }
  if (profile.xpBuffRounds > 0) itemItems.push(`📘 經驗加成：XP ×${Number(profile.xpBuffMult) || 1}（剩 ${Number(profile.xpBuffRounds) || 0} 回）`);
  if (profile.coinBuffRounds > 0) itemItems.push(`📒 稅收加成：稅收 ×${Number(profile.coinBuffMult) || 1.4}（剩 ${Number(profile.coinBuffRounds) || 0} 回）`);
  if (profile.energySaveRounds > 0) itemItems.push(`🍵 省能保護（剩 ${Number(profile.energySaveRounds) || 0} 回）`);
  if (profile.bonusCoinRounds > 0) {
    const extraMat = Math.min(2, Math.max(1, Number(profile.bonusCoinAmt) <= 3 ? Number(profile.bonusCoinAmt) : 1));
    itemItems.push(`🐷 豐收加成：額外 +${extraMat} 原料（剩 ${Number(profile.bonusCoinRounds) || 0} 回）`);
  }

  const totalBuffCnt = economyItems.length + townItems.length + itemItems.length;
  if (buffBtn && totalBuffCnt > 0) {
    const sections = [];
    if (economyItems.length) sections.push({ label: "💰 稅收與加成", items: economyItems });
    if (townItems.length) sections.push({ label: "🏗️ 知識城鎮強化", tone: "ok", items: townItems });
    if (itemItems.length) sections.push({ label: "🎒 道具增益效果", tone: "gold", items: itemItems });
    setDynamicRichTip("hud_all_buffs", {
      icon: "✨",
      title: "目前所有增益效果",
      badge: `${totalBuffCnt} 項生效中`,
      sections,
    });
    buffBtn.innerHTML = `<span class="tt-hud-buff-ico" aria-hidden="true">✨</span><em class="tt-hud-buff-cnt">${totalBuffCnt}</em>`;
    buffBtn.classList.remove("hidden");
  } else if (buffBtn) {
    buffBtn.classList.add("hidden");
  }

  // Quest claimable dot indicator & Farm ready dot indicator (crisp coral-red dot!)
  const activeQuests = getActiveQuests(profile);
  const qs = ensureDailyQuestState(profile);
  const hasClaimable = activeQuests.some((q) => !qs.claimed.includes(q.id) && getQuestProgress(profile, q) >= q.target);
  const readyCropCount = countReadyCrops();
  const redDot = `<span class="tt-notif-dot" aria-hidden="true"></span>`;
  if ($("btnQuests")) $("btnQuests").innerHTML = hasClaimable ? `📜 任務 ${redDot}` : "📜 任務";
  if ($("btnHudQuests")) $("btnHudQuests").dataset.hasNotif = hasClaimable ? "1" : "0";
  if ($("btnOpenTownPlanner")) $("btnOpenTownPlanner").dataset.hasNotif = readyCropCount > 0 ? "1" : "0";
  $("hudMenuBadge").innerHTML = "☰";

  const isAdmin = profile.role === "admin";
  const isStaff = isStaffRole(profile);
  $("btnLangToggle")?.classList.toggle("hidden", !isStaff);
  const effectiveLang = townSettings?.classLangMode === "en_only" ? "en" : (profile.lang || "zh");
  $("langToggleLabel").textContent = townSettings?.classLangMode === "en_only"
    ? "🔒 語言(強制英)"
    : (effectiveLang === "en" ? "🌐 語言(英)" : "🌐 語言(中)");
  $("btnLangToggle")?.classList.toggle("active", effectiveLang === "en");
  if ($("btnLangToggle")) $("btnLangToggle").title = effectiveLang === "en" ? "目前：英文＋中譯（×1.2 獎勵）" : "目前：中文（英文題享 ×1.2 獎勵）";
  syncDlgLangUi();
  const lockNoZhuyin = isZhuyinLockedForProfile(profile);
  const zOn = lockNoZhuyin ? false : (profile.zhuyin !== false);
  document.body.classList.toggle("zhuyin-on", zOn);
  document.body.classList.toggle("serif-tc", !zOn);
  $("btnZhuyinToggle")?.classList.toggle("hidden", lockNoZhuyin);
  $("btnZhuyinToggle")?.classList.toggle("active", zOn);
  $("btnGuide")?.classList.remove("tt-pop-span2");
  $("btnRefreshCache")?.classList.toggle("tt-pop-span2", !lockNoZhuyin);
  if ($("zhuyinToggleLabel")) $("zhuyinToggleLabel").textContent = zOn ? "ㄅ 注音：開" : "ㄅ 注音：關";
  const aiOn = isFullAiModeActive();
  $("btnAiModeToggle")?.classList.toggle("hidden", !isAdmin);
  $("btnAiModeToggle")?.classList.toggle("active", aiOn);
  if ($("aiModeToggleLabel")) $("aiModeToggleLabel").textContent = aiOn ? "🤖 AI：開" : "🤖 AI：關";
  syncDlgAiUi();
  const todNow = TIME_MODES[timeIdx];
  const todLabel = TIME_LABELS[todNow];
  if ($("btnTimeCycle")) $("btnTimeCycle").textContent = todLabel;
  const hudTimeBtn = $("btnHudTimeCycle");
  if (hudTimeBtn) {
    hudTimeBtn.textContent = TIME_ICONS[todNow] || "🕒";
    hudTimeBtn.setAttribute("data-tod", todNow);
    const tip = `時段：${todLabel.replace(/^\S+\s*/, "")}（點擊切換）`;
    hudTimeBtn.title = tip;
    hudTimeBtn.setAttribute("aria-label", tip);
  }
  const perfOverride = localStorage.getItem("tt_admin_perf_tier") || "auto";
  $("adminToolsSection")?.classList.toggle("hidden", !isStaff);
  if ($("btnAdminPerfPanel")) $("btnAdminPerfPanel").classList.toggle("hidden", !isAdmin);
  if ($("pfPresetTier") && $("pfPresetTier").value !== perfOverride) $("pfPresetTier").value = perfOverride;
  if ($("adminGradeRow")) $("adminGradeRow").classList.toggle("hidden", !isStaff);
  if ($("adminTheaterRow")) $("adminTheaterRow").classList.toggle("hidden", !isStaff || Boolean(visitingPlayer));
  if ($("adminWeatherRow")) $("adminWeatherRow").classList.toggle("hidden", !isStaff);
  if ($("selAdminGrade")) {
    const pgStr = String(getAdminPreviewGrade());
    if ($("selAdminGrade").value !== pgStr) $("selAdminGrade").value = pgStr;
  }
  $("btnAdminPanelLink")?.classList.toggle("hidden", !isStaff);
  $("versionBadge")?.classList.toggle("hidden", !isAdmin);
  const logoutSpan = document.querySelector("#btnLogout span");
  if (logoutSpan) logoutSpan.textContent = isGuestProfile(profile) ? "換人玩 / 離開" : "登出帳號";
  syncAdminFpsMeter();
  syncPlayerNameplate();
  renderHudTownPill();
}

let perfPanelTimer = 0;

function closePerfPanel() {
  $("adminPerfPanel")?.classList.add("hidden");
  if (perfPanelTimer) {
    clearInterval(perfPanelTimer);
    perfPanelTimer = 0;
  }
}

function closePlayerMenu() {
  $("playerMenuPopover")?.classList.add("hidden");
  $("btnPlayerMenu").setAttribute("aria-expanded", "false");
  $("hudMenuBadge")?.setAttribute("aria-expanded", "false");
}

let theaterMod = null;
let theaterOpenSeq = 0;
async function openTheaterApp(tab = "studio") {
  const seq = ++theaterOpenSeq;
  if (!theaterMod) {
    try {
      theaterMod = await import("./theater_ui.js");
    } catch (err) {
      console.error("[theater] lazy load failed:", err);
      showToast?.("⚠️ 劇場模組載入失敗，請檢查網路後再試！", 3000);
      return;
    }
  }
  if (seq !== theaterOpenSeq) return;
  if (!$("godzillaModal")?.classList.contains("hidden") || !($("riverRescueModal")?.classList.contains("hidden") ?? true)) {
    return;
  }
  closeAllFloatingPanels("theater");
  theaterMod.openTheaterModal({
    profile,
    onCoinsChanged: (nextCoins) => {
      if (profile && Number.isFinite(Number(nextCoins))) {
        profile.coins = Math.max(0, Math.floor(Number(nextCoins)));
        renderHud();
      }
    },
    onHudSync: () => {
      renderHud();
    },
    onOpen: () => {
      keysDown.clear();
      plaza?.setPlayerMoveLock?.(true);
      syncSceneAudio();
    },
    onClose: () => {
      if (!panelOpen && isAnyModalClosed()) {
        plaza?.setPlayerMoveLock?.(false);
      }
      syncSceneAudio();
    },
  }, tab);
}

function isTheaterAppOpen() {
  return Boolean(theaterMod?.isTheaterModalOpen?.());
}

function closeAllFloatingPanels(except = "") {
  if (except !== "theater" && theaterMod?.isTheaterModalOpen?.()) theaterMod.closeTheaterModal();
  if (except !== "menu") closePlayerMenu();
  if (except !== "perf") closePerfPanel();
  if (except !== "leaderboard") {
    $("leaderboardListDrawer")?.classList.add("hidden");
    $("btnLeaderboard")?.setAttribute("aria-expanded", "false");
    syncTouchControls();
  }
  if (except !== "editor") plaza?.setEditorDockVisible?.(false);
  if (except !== "typing" && panelOpen) closeTypingPanel();
  if (except !== "admin") $("adminOverlayModal")?.classList.add("hidden");
  if (except !== "modals") {
    ["questsModal", "bagModal", "decorModal", "statsModal", "profileEditModal", "leaderboardModal", "aiSettingsModal"].forEach((id) => {
      if (id !== except) $(id)?.classList.add("hidden");
    });
    if (except !== "townPlannerModal" && isTownPlannerOpen()) closeTownPlannerModal();
    if (except !== "fieldPlotModal" && !$("fieldPlotModal")?.classList.contains("hidden")) closeFieldPlotModal();
    if (except !== "rentModal" && !$("rentModal")?.classList.contains("hidden")) closeRentModal();
  }
}

function handleGodzillaTheaterState(state) {
  const skipBtn = $("btnSkipGodzilla");
  if (!skipBtn) return;
  skipBtn.classList.toggle("hidden", state !== "playing");
}

function handleActiveEventState(isActive) {
  const btn = $("btnAdminCloseTheater");
  if (!btn) return;
  const show = Boolean(isActive && profile?.role === "admin" && !visitingPlayer);
  btn.classList.toggle("hidden", !show);
}

function adminForceCloseRiver() {
  if (profile?.role !== "admin") return;
  if (riverRescueTimer) { clearInterval(riverRescueTimer); riverRescueTimer = 0; }
  riverRescueActive = false;
  riverRescueStage = "";
  riverPayBusy = false;
  riverExitPenaltySent = false;
  clearRiverFallPending();
  $("riverRescueModal")?.classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  plaza?.resolveRiverFall?.("cancel");
  showToast("🛠️ 管理員已直接關閉落水事件（無扣款）", 2200);
}

function adminForceClosePrincipal() {
  if (profile?.role !== "admin") return;
  principalExamActive = false;
  principalExamStage = "";
  principalPayBusy = false;
  principalExitPenaltySent = false;
  clearPrincipalPending();
  $("principalExamDock")?.classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  plaza?.resolvePrincipalPatrol?.("cancel");
  showToast("🛠️ 管理員已直接關閉校長抽考（無懲罰）", 2200);
}

function adminForceCloseActiveEvent() {
  if (profile?.role !== "admin") return;
  if (godzillaTimer) { clearInterval(godzillaTimer); godzillaTimer = 0; }
  $("godzillaModal")?.classList.add("hidden");
  if (riverRescueTimer) { clearInterval(riverRescueTimer); riverRescueTimer = 0; }
  riverRescueActive = false;
  riverRescueStage = "";
  clearRiverFallPending();
  $("riverRescueModal")?.classList.add("hidden");
  principalExamActive = false;
  principalExamStage = "";
  clearPrincipalPending();
  $("principalExamDock")?.classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  plaza?.cancelActiveEvent?.();
  $("btnSkipGodzilla")?.classList.add("hidden");
  $("btnAdminCloseTheater")?.classList.add("hidden");
  showToast("🛠️ 管理員已直接關閉目前事件／劇場", 2200);
}

function applyGodzillaFailurePenalty(isGiveUp = false) {
  if (!profile) return;
  const verb = isGiveUp ? "你放棄趕走吉古拉，牠" : "吉古拉沒趕走，";
  const isAdmin = profile.role === "admin";
  const targets = [];
  if (Array.isArray(profile.sceneEdits?.added) && profile.sceneEdits.added.some((a) => a && !a.adminOnly)) {
    targets.push("prop");
  }
  const plantedIndices = (profile.farmPlots || []).map((s, i) => (s && isPlotUnlocked(i) ? i : -1)).filter((i) => i >= 0);
  if (plantedIndices.length > 0) {
    targets.push("crop");
  }
  if (targets.length === 0) {
    const toll = (!isAdmin && Number(profile.coins || 0) >= 20)
      ? Math.min(80, Math.max(5, Math.floor(Number(profile.coins || 0) * 0.08)))
      : 0;
    if (toll > 0) {
      profile.coins = Math.max(0, Math.floor(Number(profile.coins || 0)) - toll);
      saveProfile(profile);
      renderHud();
      showToast(`🦖 ${verb}順手搶走了 ${toll} 🪙！下次記得快打字守護小鎮！`, 5000);
    } else {
      showToast(isGiveUp ? "🦖 你放棄趕走吉古拉，牠吼了一聲跑掉了！下次快打字趕跑牠採原料＋收稅！" : "🦖 吉古拉吼了一聲跑掉了！下次快打字趕跑牠採原料＋結算城鎮稅收！", 4500);
    }
    return;
  }
  const pick = targets[Math.floor(Math.random() * targets.length)];
  if (pick === "prop") {
    const removed = plaza?.removeRandomUserProp?.();
    const cat = plaza?.getPropCatalogList?.().find((x) => x.type === removed?.type);
    const nm = (cat?.label || removed?.type || "裝飾物品").replace(/^[^\s]+\s+/, "");
    showToast(`🦖 ${verb}撞壞了一個「${nm}」！下次記得快打字保護小鎮喔！`, 5000);
  } else {
    const targetIdx = plantedIndices[Math.floor(Math.random() * plantedIndices.length)];
    const slot = profile.farmPlots[targetIdx];
    const crop = ALL_SHOP_ITEMS.find((x) => x.id === slot?.cropId);
    profile.farmPlots[targetIdx] = null;
    saveProfile(profile);
    plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
    showToast(`🦖 ${verb}偷吃了一塊${crop?.nameZh || "作物"}！下次打快一點就能趕跑牠～`, 5000);
  }
}

function getTodayDateKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getEnRatioByGrade(grade = 3) {
  const g = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3;
  return { 3: 0.25, 4: 0.42, 5: 0.65, 6: 0.75 }[g];
}

function resolveTurnLang(turnIdx = 0) {
  const mode = townSettings?.classLangMode || "free";
  if (mode === "en_only") return "en";
  if (profile?.lang === "en") return "en";
  const grade = getEffectiveGrade();
  // 依年段調整中英文出題比重（5 年級 65%、6 年級 75%，高年級英文片語／單字比例明顯提高！）
  if (grade === 3) return (turnIdx % 4 === 3) ? "en" : "zh";
  if (grade === 4) return [1, 4].includes(turnIdx % 5) ? "en" : "zh";
  if (grade === 5) return [0, 2, 3, 5, 6, 8, 9].includes(turnIdx % 10) ? "en" : "zh";
  return (turnIdx % 4 !== 3) ? "en" : "zh";
}

function rollLangByGrade() {
  const mode = townSettings?.classLangMode || "free";
  if (mode === "en_only" || profile?.lang === "en") return "en";
  const grade = getEffectiveGrade();
  return Math.random() < getEnRatioByGrade(grade) ? "en" : "zh";
}

function isFullAiModeActive() {
  return profile?.role === "admin" && Boolean(profile?.aiMode) && !isGuestProfile(profile);
}

function syncDlgAiUi() {
  const btn = $("btnDlgAiToggle");
  if (!btn) return;
  const isAdmin = profile?.role === "admin";
  const aiOn = isFullAiModeActive();
  btn.classList.toggle("hidden", !isAdmin);
  btn.classList.toggle("is-on", aiOn);
  btn.classList.toggle("is-locked", false);
  btn.textContent = aiOn ? "🤖 AI：開" : "🤖 AI：關";
}

function syncDlgLangUi() {
  const btn = $("btnDlgLangToggle");
  const badge = $("dlgLangBonusBadge");
  if (!btn || !badge) return;
  const mode = townSettings?.classLangMode || "free";
  const lang = activeChatLang === "en" ? "en" : "zh";
  const isAdmin = profile?.role === "admin";
  const today = getTodayDateKey();
  const enFirstDone = profile?.dailyFirstWin?.en === today;
  // 學生端依年段自動按比例出中英文題，不再顯示手動切換鈕（管理員保留測試切換）
  btn.classList.toggle("hidden", !isAdmin);
  btn.classList.toggle("is-en", lang === "en");
  btn.classList.toggle("is-locked", mode === "en_only");
  if (mode === "en_only") {
    btn.textContent = "🔒 強制英文";
    btn.title = "老師已開啟本堂強制英文模式";
  } else if (lang === "en") {
    btn.textContent = "EN ⇄ 中";
    btn.title = "管理員切換回中文練習";
  } else {
    btn.textContent = "中 ⇄ EN";
    btn.title = "管理員切換英文練習（×1.2 獎勵）";
  }

  // 只在「目前真的是英文題」或「強制英文」模式時才顯示徽章，中文題不掛英文徽章！
  if (lang === "en") {
    badge.classList.remove("hidden");
    badge.textContent = "英文 原料+1 · XP×1.2";
  } else if (mode === "en_only") {
    badge.classList.remove("hidden");
    badge.textContent = "🔒 強制英文";
  } else {
    badge.classList.add("hidden");
  }
}

function startGodzillaMinigame() {
  if (!profile || visitingPlayer || previewFullTownOn) return;
  handleGodzillaTheaterState("typing");
  const modal = $("godzillaModal");
  if (!modal || !modal.classList.contains("hidden")) return;
  if (panelOpen) closeTypingPanel();
  if (isTownPlannerOpen()) closeTownPlannerModal();
  const mode = townSettings?.classLangMode || "free";
  const enRatio = getEnRatioByGrade(getEffectiveGrade());
  godzillaChantLang = (mode === "en_only" || Math.random() < enRatio) ? "en" : "zh";
  let pool = godzillaChantLang === "en" ? GODZILLA_CHANTS_EN : GODZILLA_CHANTS;
  if (active3DWorldView === "math_geometry_v1") {
    pool = godzillaChantLang === "en"
      ? ["Math helps us build", "Count the square units", "One half plus one half", "Balance the town budget", "Check the perimeter"]
      : ["三角形內角一百八", "長方形面積長乘寬", "二分之一加二分之一等於一", "周長愈小形狀愈緊湊", "預算收支平衡不赤字", "分數水塔流量等於一"];
  } else if (active3DWorldView === "english_harbor_v1") {
    pool = godzillaChantLang === "en"
      ? ["Subject verb object", "Keep the harbor clean", "Ships bring new ideas", "Read every sign aloud", "We welcome the trade ship"]
      : ["主詞動詞再接受詞", "句型排列整整齊齊", "港口商船平平安安", "燈塔照亮雙語航道"];
  } else if (active3DWorldView === "science_ecosystem_v1") {
    pool = godzillaChantLang === "en"
      ? ["Save clean energy", "Protect our planet", "Water is very precious", "Plants need sunlight"]
      : ["風力發電愛地球", "珍惜水資源不浪費", "生態循環要平衡", "陽光空氣和水不可少", "濕地是最棒的過濾站"];
  }
  const prevChant = godzillaChant;
  const freshPool = pool.length > 1 ? pool.filter((s) => s !== prevChant) : pool;
  godzillaChant = freshPool[Math.floor(Math.random() * freshPool.length)] || (godzillaChantLang === "en" ? "Go home monster" : "吉古拉快回家");
  godzillaMistakes = 0;
  const slowFactor = 1 + Math.max(0, Number(getActiveBuffs(profile).slowTimer || 0));
  godzillaSecLeft = Math.round(60 * slowFactor);
  const gzTarget = $("godzillaTarget");
  const gzGloss = $("godzillaGlossBox");
  if (godzillaChantLang === "en") {
    if (gzTarget) gzTarget.innerHTML = `<div class="tt-wa-box tt-wa-center tt-wa-inline">${buildGlossColsHtml(buildEnGlossPairs(godzillaChant))}</div>`;
    if (gzGloss) { gzGloss.classList.add("hidden"); gzGloss.innerHTML = ""; }
  } else {
    if (gzTarget) gzTarget.textContent = godzillaChant;
    if (gzGloss) { gzGloss.classList.add("hidden"); gzGloss.innerHTML = ""; }
  }
  $("godzillaTimerBadge").textContent = `${godzillaSecLeft} 秒`;
  $("godzillaInput").value = "";
  $("godzillaFeedback").textContent = godzillaChantLang === "en" ? "🇬🇧 英文挑戰！趕跑可多採原料並結算稅收（+24 XP）" : "";
  $("godzillaFeedback").classList.remove("is-err");
  modal.classList.remove("hidden");
  plaza?.setPlayerMoveLock?.(true);
  townAudio.playSfx("alert");
  townAudio.playVoice("godzilla_appear");
  syncSceneAudio();
  setTimeout(() => $("godzillaInput")?.focus(), 40);
  if (godzillaTimer) clearInterval(godzillaTimer);
  godzillaTimer = setInterval(() => {
    godzillaSecLeft -= 1;
    $("godzillaTimerBadge").textContent = `${Math.max(0, godzillaSecLeft)} 秒`;
    if (godzillaSecLeft <= 0) {
      clearInterval(godzillaTimer);
      godzillaTimer = 0;
      closeAppConfirm(false);
      modal.classList.add("hidden");
      plaza?.setPlayerMoveLock?.(false);
      plaza?.resolveGodzilla?.(false);
      applyGodzillaFailurePenalty(false);
    }
  }, 1000);
}

async function handleGodzillaSubmit(rawVal) {
  const val = String(rawVal || "").trim();
  if (!val || !godzillaChant) return;
  if (normalizeText(val, { loose: true, lang: godzillaChantLang }) !== normalizeText(godzillaChant, { loose: true, lang: godzillaChantLang })) {
    godzillaMistakes += 1;
    $("godzillaFeedback").textContent = `差一點點喔！請打出「${godzillaChant}」`;
    $("godzillaFeedback").classList.add("is-err");
    return;
  }
  clearInterval(godzillaTimer);
  godzillaTimer = 0;
  $("godzillaModal").classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  plaza?.resolveGodzilla?.(true);
  townAudio.playSfx("win");
  townAudio.playVoice("godzilla_win");
  syncSceneAudio();
  const harvest = settleTypingHarvestAndTaxCycle(profile, {
    isExact: true,
    isZeroMistake: godzillaMistakes === 0,
    lang: godzillaChantLang,
    combo: profile.combo || 0,
    difficulty: 3,
    consumeDailyBoost: false,
    extraMaterialBonus: 2,
  });
  const xGain = godzillaChantLang === "en" ? 24 : 20;
  profile.xp = (profile.xp || 0) + xGain;
  await saveProfile(profile);
  renderHud();
  plaza?.triggerPlayerEmote?.("cheer_jump", 1.2);
  showToast(`🎉 成功趕跑吉古拉！採集「${harvest.materialName}」+${harvest.materialGained}、🏘️ 稅收 +${harvest.taxCoins} 🪙（保底 +${harvest.safetyCoins}）、+${xGain} XP！`, 4400);
}

const RIVER_UFO_RESCUE_FEE = 30;
const RIVER_FALL_PENALTY_KEY = "tt_river_fall_pending_v1";
let riverRescueActive = false;
let riverRescueStage = ""; // "typing" | "ufo_pay"
let riverRescueTimer = 0;
let riverSecLeft = 0;
let riverChant = "";
let riverChantLang = "zh";
let riverPayBusy = false;
let riverExitPenaltySent = false;

function markRiverFallPending(p) {
  if (!p?.uid) return;
  try {
    localStorage.setItem(RIVER_FALL_PENALTY_KEY, JSON.stringify({
      uid: p.uid,
      fee: RIVER_UFO_RESCUE_FEE,
      at: Date.now(),
    }));
  } catch {}
}

function clearRiverFallPending() {
  try { localStorage.removeItem(RIVER_FALL_PENALTY_KEY); } catch {}
}

function applyRiverExitPenaltyIfNeeded(p) {
  if (!p?.uid) return null;
  let pending = null;
  try {
    const raw = localStorage.getItem(RIVER_FALL_PENALTY_KEY);
    if (raw) pending = JSON.parse(raw);
  } catch {}
  if (!pending || pending.uid !== p.uid) return null;
  clearRiverFallPending();
  if (p.role === "admin") return null;
  if (pending.serverNotified) {
    const expected = Math.max(0, Math.floor(Number(pending.expectedCoins || 0)));
    const cur = Math.max(0, Math.floor(Number(p.coins || 0)));
    if (cur > expected) {
      p.coins = expected;
      saveProfile(p).catch(() => {});
    }
    return { feePaid: Math.max(0, Math.floor(Number(pending.feePaid || 0))) };
  }
  const cur = Math.max(0, Math.floor(Number(p.coins || 0)));
  const actualFee = Math.min(cur, Math.max(0, Math.floor(Number(pending.fee || RIVER_UFO_RESCUE_FEE))));
  if (actualFee > 0) {
    p.coins = cur - actualFee;
    saveProfile(p).catch(() => {});
  }
  return { feePaid: actualFee };
}

function triggerRiverExitPenaltyOnUnload() {
  if (!riverRescueActive || riverExitPenaltySent || !profile?.uid) return;
  riverExitPenaltySent = true;
  const isAdmin = profile.role === "admin";
  const cur = Math.max(0, Math.floor(Number(profile.coins || 0)));
  const actualFee = isAdmin ? 0 : Math.min(cur, RIVER_UFO_RESCUE_FEE);
  const expectedCoins = Math.max(0, cur - actualFee);
  try {
    localStorage.setItem(RIVER_FALL_PENALTY_KEY, JSON.stringify({
      uid: profile.uid,
      fee: RIVER_UFO_RESCUE_FEE,
      feePaid: actualFee,
      expectedCoins,
      serverNotified: true,
      at: Date.now(),
    }));
  } catch {}
  if (actualFee > 0) {
    profile.coins = expectedCoins;
    if (isGuestProfile(profile)) {
      saveProfile(profile).catch(() => {});
    } else {
      try {
        fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          keepalive: true,
          body: JSON.stringify({ action: "save_self", profile: { coins: expectedCoins } }),
        }).catch(() => {});
      } catch {}
    }
  }
}

function startRiverRescue() {
  if (!profile || visitingPlayer || previewFullTownOn || riverRescueActive) return;
  const modal = $("riverRescueModal");
  if (!modal) return;
  if (panelOpen) closeTypingPanel();
  if (isTownPlannerOpen()) closeTownPlannerModal();
  closeFieldPlotModal();
  closeRentModal();
  closePlayerMenu();
  riverRescueActive = true;
  riverRescueStage = "typing";
  riverPayBusy = false;
  riverExitPenaltySent = false;
  markRiverFallPending(profile);
  townAudio.playSfx("splash");
  townAudio.playVoice("river_fall");
  syncSceneAudio();

  const mode = townSettings?.classLangMode || "free";
  const enRatio = getEnRatioByGrade(getEffectiveGrade()) * 0.55;
  riverChantLang = (mode === "en_only" || Math.random() < enRatio) ? "en" : "zh";
  const pool = riverChantLang === "en"
    ? (WATER_SAFETY_CHANTS_EN.length ? WATER_SAFETY_CHANTS_EN : ["Stay away from deep water"])
    : (WATER_SAFETY_CHANTS.length ? WATER_SAFETY_CHANTS : ["救溺五步叫叫伸拋划"]);
  riverChant = pool[Math.floor(Math.random() * pool.length)];
  const slowFactor = 1 + Math.max(0, Number(getActiveBuffs(profile).slowTimer || 0));
  riverSecLeft = Math.round(20 * slowFactor);

  if ($("riverRescueTitle")) $("riverRescueTitle").textContent = "🌊 撲通！你掉進河裡了！";
  if ($("riverRescueDesc")) {
    $("riverRescueDesc").classList.remove("hidden");
    $("riverRescueDesc").innerHTML = `快在時間內打出水域安全標語就能自行游上岸（獎勵 <span style="white-space:nowrap;">+${riverChantLang === "en" ? 18 : 15} XP</span>）！超時或直接重整／關閉網頁將扣 <span style="white-space:nowrap;">${RIVER_UFO_RESCUE_FEE} 🪙</span> 請外星人救援。`;
  }
  const tgtEl = $("riverTarget");
  const glossEl = $("riverGlossBox");
  if (riverChantLang === "en") {
    if (tgtEl) tgtEl.innerHTML = `<div class="tt-wa-box tt-wa-center tt-wa-inline">${buildGlossColsHtml(buildEnGlossPairs(riverChant))}</div>`;
    if (glossEl) { glossEl.classList.add("hidden"); glossEl.innerHTML = ""; }
  } else {
    if (tgtEl) tgtEl.textContent = riverChant;
    if (glossEl) { glossEl.classList.add("hidden"); glossEl.innerHTML = ""; }
  }
  if ($("riverTimerBadge")) $("riverTimerBadge").textContent = `${riverSecLeft} 秒`;
  if ($("riverInput")) $("riverInput").value = "";
  if ($("riverFeedback")) {
    $("riverFeedback").textContent = "";
    $("riverFeedback").classList.remove("is-err");
  }
  $("riverTypingStage")?.classList.remove("hidden");
  $("riverUfoStage")?.classList.add("hidden");
  $("btnAdminCloseRiver")?.classList.toggle("hidden", profile?.role !== "admin");
  modal.classList.remove("hidden");
  plaza?.setPlayerMoveLock?.(true);
  townAudio.playSfx("alert");
  syncSceneAudio();
  setTimeout(() => $("riverInput")?.focus(), 40);

  if (riverRescueTimer) clearInterval(riverRescueTimer);
  riverRescueTimer = setInterval(() => {
    riverSecLeft -= 1;
    if ($("riverTimerBadge")) $("riverTimerBadge").textContent = `${Math.max(0, riverSecLeft)} 秒`;
    if (riverSecLeft <= 0) {
      clearInterval(riverRescueTimer);
      riverRescueTimer = 0;
      riverRescueStage = "ufo_pay";
      riverUfoCurrentFee = RIVER_UFO_RESCUE_FEE;
      riverHaggleLeft = 2;
      riverHagglePhrase = pickAlienHaggleLine();
      if ($("riverHaggleInput")) $("riverHaggleInput").value = "";
      $("riverRescueDesc")?.classList.add("hidden");
      $("riverTypingStage")?.classList.add("hidden");
      $("riverUfoStage")?.classList.remove("hidden");
      if ($("riverRescueTitle")) $("riverRescueTitle").textContent = "🛸 時間到！外星救援隊來了！";
      if ($("riverTimerBadge")) $("riverTimerBadge").textContent = "已超時";
      townAudio.playSfx("ufo");
      syncRiverUfoDealUi();
      if ($("riverFeedback")) {
        $("riverFeedback").textContent = "💡 可先打字跟外星人殺價（不一定成功）；直接關閉／重整將照原價 30 🪙 扣款！";
        $("riverFeedback").classList.remove("is-err");
      }
      if (!isTouchDevice && !$("riverHaggleBox")?.classList.contains("hidden")) {
        setTimeout(() => $("riverHaggleInput")?.focus(), 40);
      }
    }
  }, 1000);
}

async function handleRiverSubmit(rawVal) {
  if (!riverRescueActive || riverRescueStage !== "typing") return;
  const val = String(rawVal || "").trim();
  if (!val || !riverChant) return;
  if (normalizeText(val, { loose: true, lang: riverChantLang }) !== normalizeText(riverChant, { loose: true, lang: riverChantLang })) {
    if ($("riverFeedback")) {
      $("riverFeedback").textContent = `差一點點喔！請打出「${riverChant}」`;
      $("riverFeedback").classList.add("is-err");
    }
    return;
  }
  if (riverRescueTimer) { clearInterval(riverRescueTimer); riverRescueTimer = 0; }
  riverRescueActive = false;
  riverRescueStage = "";
  clearRiverFallPending();
  $("riverRescueModal")?.classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  plaza?.resolveRiverFall?.("self_rescue");
  const xGain = riverChantLang === "en" ? 18 : 15;
  profile.xp = (profile.xp || 0) + xGain;
  await saveProfile(profile);
  renderHud();
  showToast(`🏊 自救成功！牢記水域安全標語，獲得 +${xGain} XP！`, 3800);
}

async function handleRiverPayUfo() {
  if (!riverRescueActive || riverRescueStage !== "ufo_pay" || riverPayBusy) return;
  riverPayBusy = true;
  try {
    if (riverRescueTimer) { clearInterval(riverRescueTimer); riverRescueTimer = 0; }
    const isAdmin = profile?.role === "admin";
    const curCoins = Math.max(0, Math.floor(Number(profile?.coins || 0)));
    const actualFee = isAdmin ? 0 : Math.min(curCoins, riverUfoCurrentFee);
    if (actualFee > 0) profile.coins = curCoins - actualFee;
    riverRescueActive = false;
    riverRescueStage = "";
    clearRiverFallPending();
    $("riverRescueModal")?.classList.add("hidden");
    plaza?.setPlayerMoveLock?.(false);
    await saveProfile(profile);
    renderHud();
    plaza?.resolveRiverFall?.("ufo_rescue", actualFee);
    showToast(
      actualFee > 0
        ? `🛸 已支付 ${actualFee} 🪙，外星救援隊正飛來吊你上岸！`
        : "🛸 外星救援隊出動！正在把你吊回岸上！",
      3600
    );
  } finally {
    riverPayBusy = false;
  }
}

const ALIEN_GUIDE_LIGHT_FEE = 25;
const ALIEN_GUIDE_LIGHT_SEC = 90;
const UFOTUBE_PREMIUM_BASE_FEE = 120;
const UFOTUBE_PREMIUM_MIN_FEE = 48;
const UFOTUBE_PREMIUM_HAGGLE_MAX = 3;
const ADBLOCK_ITEM_ID = "adblock_shield";
const ADBLOCK_PRICE = 35;

function isAdBlockTriggerText(rawVal) {
  const s = String(rawVal || "").trim().toLowerCase().replace(/\s+/g, "");
  return s === "adblock" || s === "擋廣告" || s === "廣告攔截器" || s === "去廣告外掛";
}
function hasAdBlockItem(p = profile) {
  return Number(p?.inventory?.[ADBLOCK_ITEM_ID] || 0) > 0;
}
function isAlienAdBlocked(p = profile) {
  return Boolean(p?.ufoTubePremium || hasAdBlockItem(p));
}
async function tryBuyHiddenAdBlock(source = "shop") {
  if (!profile || visitingPlayer) return { handled: false };
  const isAdmin = profile.role === "admin";
  if (hasAdBlockItem(profile)) {
    return {
      handled: true,
      ok: true,
      msg: "🛡️ 你已經擁有隱藏道具「AdBlock」啦！夜間外星廣告永久封鎖中，不用重複購買。",
    };
  }
  const price = isAdmin ? 0 : ADBLOCK_PRICE;
  if (!isAdmin && (profile.coins || 0) < price) {
    return {
      handled: true,
      ok: false,
      msg: `🛡️ 發現隱藏道具「AdBlock」！但金幣不夠（需要 ${price} 🪙，目前 ${profile.coins || 0} 🪙）！`,
    };
  }
  if (!profile.inventory || typeof profile.inventory !== "object") profile.inventory = {};
  if (!isAdmin) profile.coins -= price;
  profile.inventory[ADBLOCK_ITEM_ID] = 1;
  await saveProfile(profile);
  renderHud();
  plaza?.setAlienAdHidden?.(true);
  const msg = source === "haggle"
    ? (isAdmin
      ? "😱 竟然喊出禁語 AdBlock！外星廣告部直接當機，管理員免費獲得隱藏盾牌 🛡️ AdBlock，夜間廣告已永久封鎖！"
      : `😱 竟然喊出禁語 AdBlock！外星廣告部直接當機——已用神秘價 ${price} 🪙 入手隱藏道具 🛡️ AdBlock，夜間廣告永久封鎖！`)
    : (isAdmin
      ? "🕵️ 發現隱藏道具！管理員免費獲得 🛡️ AdBlock，夜間外星廣告已永久封鎖（已收入背包）！"
      : `🕵️ 發現隱藏道具！以 ${price} 🪙 購得 🛡️ AdBlock，夜間外星廣告已永久封鎖（已收入背包）！`);
  showToast(msg, 5200);
  if (source === "haggle") {
    townAudio.playSfx("adblock");
    townAudio.playVoice("adblock_panic");
  } else {
    townAudio.playSfx("adblock");
  }
  return { handled: true, ok: true, msg };
}
const UFOTUBE_HAGGLE_LINES = [
  "廣告太亮會閃瞎小學生",
  "拜託外星老闆算便宜點",
  "我要升級去廣告會員啦",
  "給我小學生校園優惠價",
  "下次不擋飛碟航道算便宜",
  "看板太大擋到我家散步路",
  "同學都說訂閱要打個折啦",
  "免廣告幫你按讚分享喔",
];
const UFOTUBE_HAGGLE_FAIL_REPLIES = [
  "📺 哼！UfoTube 總部說廣告費超賺，這次不降價！",
  "📺 哈哈，你還沒點跳過廣告呢！維持原價喔！",
  "📺 銀河伺服器很貴耶，這個價錢已經很佛心啦！",
  "📺 外星財務部長搖頭中…這次沒辦法打折！",
];
function pickUfoTubeHaggleLine(prev = "") {
  const pool = UFOTUBE_HAGGLE_LINES.filter((s) => s !== prev);
  return pool[Math.floor(Math.random() * pool.length)] || UFOTUBE_HAGGLE_LINES[0];
}
function rollUfoTubeHaggle(curPrice, minPrice) {
  if (curPrice <= minPrice) {
    return { ok: false, cut: 0, nextPrice: curPrice, msg: `📺 已經殺到底價 ${minPrice} 🪙 啦，再低外星工程師要喝西北風了！` };
  }
  const r = Math.random();
  if (r < 0.45) {
    return {
      ok: false,
      cut: 0,
      nextPrice: curPrice,
      msg: UFOTUBE_HAGGLE_FAIL_REPLIES[Math.floor(Math.random() * UFOTUBE_HAGGLE_FAIL_REPLIES.length)],
    };
  }
  const isCrit = r >= 0.85;
  const rawCut = isCrit ? (24 + Math.floor(Math.random() * 9)) : (12 + Math.floor(Math.random() * 9));
  const nextPrice = Math.max(minPrice, curPrice - rawCut);
  const actualCut = curPrice - nextPrice;
  const msg = isCrit
    ? `📺 哇！嘴太甜觸發星際早鳥優惠 -${actualCut} 🪙，現在只要 ${nextPrice} 🪙！`
    : `📺 好啦好啦怕了你！去廣告特價 -${actualCut} 🪙，現在只要 ${nextPrice} 🪙！`;
  return { ok: true, isCrit, cut: actualCut, nextPrice, msg };
}
const NIGHT_NO_LAMP_JOKES = [
  "🌙 伸手不見五指！你是南齊「江泌」轉世嗎？竟然想爬屋頂追著月亮「隨月讀書」？！快買 🏮吊燈架（中範圍）或 💡街燈（大範圍）吧！",
  "🌙 暗到快撞樹啦！北宋「陸佃」是因為家貧買不起燈油才被迫「映月讀書」，你明明能買燈就別跟他比克難了！",
  "🌙 這裡黑得連螢火蟲都迷路！古人有「囊螢映雪」、江泌「隨月讀書」、陸佃「映月讀書」——現在點右邊就能買燈或請外星人開導引光線喔！",
  "🌙 歷史冷知識：南齊江泌半夜爬屋頂追月光讀書差點摔下來！別冒險摸黑走路，裝幾盞 💡街燈 或 🏮吊燈架 照亮整個小鎮吧！",
  "🌙 陸佃託夢表示：「我當年是沒錢才映月讀書，你花 25 🪙 都能叫外星飛碟幫你照路了，還不快開燈！」",
];
let nightBannerDismissed = false;
let nightJokeIdx = 0;
let nightJokeTimer = 0;
let lastNightState = { isNight: false, totalLamps: 0, guideUfoSecLeft: 0 };

function syncNightLampBanner(state = lastNightState) {
  if (state) lastNightState = state;
  const banner = $("nightLampBanner");
  const pill = $("btnNightUfoPill");
  if (!banner || !pill) return;
  const inMainTown = Boolean(profile && !$("topHud")?.classList.contains("hidden") && !previewFullTownOn && active3DWorldView === "plaza");
  const isNight = Boolean(lastNightState?.isNight);
  const totalLamps = Number(lastNightState?.totalLamps || 0);
  const guideSec = Number(lastNightState?.guideUfoSecLeft || 0);
  const isAdmin = profile?.role === "admin";
  const ufoLabel = isAdmin ? "🛸 外星人照路 (免費)" : `🛸 外星人照路 (${ALIEN_GUIDE_LIGHT_FEE}🪙)`;
  if ($("btnNightHireUfo")) $("btnNightHireUfo").textContent = ufoLabel;

  if (!inMainTown || !isNight) {
    banner.classList.add("hidden");
    pill.classList.add("hidden");
    if (!isNight) nightBannerDismissed = false;
    if (nightJokeTimer) { clearInterval(nightJokeTimer); nightJokeTimer = 0; }
    return;
  }

  const showFullBanner = !visitingPlayer && totalLamps === 0 && guideSec <= 0 && !nightBannerDismissed;
  banner.classList.toggle("hidden", !showFullBanner);
  if (showFullBanner) {
    if ($("nightLampText")) {
      $("nightLampText").textContent = NIGHT_NO_LAMP_JOKES[nightJokeIdx % NIGHT_NO_LAMP_JOKES.length];
    }
    if (!nightJokeTimer) {
      nightJokeTimer = setInterval(() => {
        if (banner.classList.contains("hidden")) return;
        nightJokeIdx = (nightJokeIdx + 1) % NIGHT_NO_LAMP_JOKES.length;
        if ($("nightLampText")) $("nightLampText").textContent = NIGHT_NO_LAMP_JOKES[nightJokeIdx];
      }, 11000);
    }
  } else if (nightJokeTimer) {
    clearInterval(nightJokeTimer);
    nightJokeTimer = 0;
  }

  // Alien guide-light trigger now lives on the giant 3D roadside ad billboard on the central south avenue!
  pill.classList.add("hidden");
  if (inMainTown && profile) syncSceneAudio();
  refreshOpenSceneBackdrops();
}

let _lastAudioSceneSig = "";
function syncSceneAudio(force = false) {
  if (!profile) return;
  let keys = ["plaza_day", "plaza_day_b", "plaza_day_c"];
  let fallback = "plaza_day";
  let amb = "day_birds";

  const gzOpen = !$("godzillaModal")?.classList.contains("hidden");
  const isNight = Boolean(lastNightState?.isNight);
  const isSunset = Boolean(lastNightState?.isSunset);
  const season = getCurrentSeason();
  const activeSkin = getTownActiveSkinForCurrentView();
  const weather = getEffectiveWeather(season?.id, activeSkin);

  // Strict priority stack: Crisis/Events > Exam/Theater > Sub-scenes/Shops > Town/Weather/Season/Time
  if (gzOpen) {
    keys = ["crisis"];
    fallback = "crisis";
    amb = "";
  } else if (principalExamActive) {
    keys = principalExamStage === "punish" ? ["principal_punish", "crisis"] : ["principal_exam", "crisis"];
    fallback = "crisis";
    amb = "";
  } else if (riverRescueActive) {
    keys = ["river_rescue", "crisis"];
    fallback = "crisis";
    amb = "";
  } else if (guideDealOpen) {
    keys = ["alien_ufo", "theater"];
    fallback = "theater";
    amb = "";
  } else if (typeof isExamModeLocked === "function" && isExamModeLocked()) {
    keys = ["focus"];
    fallback = "focus";
    amb = "";
  } else if (isTheaterAppOpen()) {
    keys = ["theater"];
    fallback = "theater";
    amb = "";
  } else if (panelOpen && activeLandmark?.key) {
    const lk = activeLandmark.key;
    if (lk === "bakery") { keys = ["shop_bakery", "plaza_day"]; amb = ""; }
    else if (lk === "bookshop") { keys = ["shop_bookshop", "focus"]; amb = ""; }
    else if (lk === "farm") { keys = ["shop_farm", "plaza_day"]; amb = "day_birds"; }
    else if (lk === "gazebo" || lk === "fountain") { keys = ["shop_rest", "plaza_day"]; amb = "day_birds"; }
    else if (lk === "station" || lk === "market") { keys = ["shop_station", "plaza_day_c", "plaza_day"]; amb = ""; }
    else if (lk === "theater") { keys = ["theater"]; fallback = "theater"; amb = ""; }
    else { keys = ["plaza_day", "plaza_day_b", "plaza_day_c"]; amb = ""; }
  } else if (activeFieldPlotIdx >= 0) {
    keys = ["shop_farm", "plaza_day"];
    amb = weather === "rain" ? "rain" : "day_birds";
  } else if (isTownPlannerOpen()) {
    keys = ["planner_map", "plaza_day"];
    amb = "";
  } else if (visitingPlayer) {
    keys = ["visit_friend", "plaza_day_b", "plaza_day"];
    amb = weather === "rain" ? "rain" : (isNight ? "night_crickets" : "day_birds");
  } else {
    const v = active3DWorldView || "plaza";
    if (v === "science_ecosystem") {
      keys = ["science", "science_b"];
      fallback = "science";
      amb = weather === "rain" ? "rain" : "day_birds";
    } else if (v === "english_harbor") {
      keys = ["english", "english_b"];
      fallback = "english";
      amb = weather === "rain" ? "rain" : "ocean_harbor";
    } else if (v === "math_geometry") {
      keys = ["math", "math_b"];
      fallback = "math";
      amb = weather === "rain" ? "rain" : "";
    } else {
      // Main town: blend Weather > Season Skin > Time of Day > Daytime multi-track rotation!
      if (weather === "snow") {
        keys = ["weather_snow", "plaza_night_a", "plaza_day"];
        amb = "wind_snow";
      } else if (weather === "rain") {
        keys = ["weather_rain", "plaza_night_b", "plaza_day"];
        amb = "rain";
      } else if (activeSkin === "skin_spring_sakura") {
        keys = ["season_sakura", "plaza_day_b", "plaza_day"];
        amb = isNight ? "night_crickets" : "day_birds";
      } else if (activeSkin === "skin_summer_festival") {
        keys = ["season_festival", "plaza_day_c", "plaza_day"];
        amb = isNight ? "night_crickets" : "day_birds";
      } else if (activeSkin === "skin_autumn_pumpkin") {
        keys = ["season_autumn", "plaza_day_b", "plaza_day"];
        amb = isNight ? "night_crickets" : "day_birds";
      } else if (isNight) {
        keys = ["plaza_night_a", "plaza_night_b", "plaza_day"];
        amb = "night_crickets";
      } else if (isSunset) {
        keys = ["plaza_sunset", "plaza_day_b", "plaza_day"];
        amb = "day_birds";
      } else {
        keys = ["plaza_day", "plaza_day_b", "plaza_day_c"];
        amb = "day_birds";
      }
    }
  }
  const sig = `${keys.join(",")}|${amb}`;
  if (!force && sig === _lastAudioSceneSig) return;
  _lastAudioSceneSig = sig;
  townAudio.playPlaylist(keys, { fallback, fadeMs: 750, force });
  townAudio.playAmbience(amb);
}

const ALIEN_HAGGLE_LINES = [
  "外星大哥算便宜一點啦",
  "我們是好朋友打個折吧",
  "下次請你吃草莓泡芙",
  "拜託啦我的零用錢不多",
  "便宜一點給你五星好評",
  "外星人最帥了算便宜點",
  "順路幫個忙算友情價啦",
  "我幫你打字宣傳飛碟喔",
  "老闆這個價錢太貴了啦",
  "能不能打折交個朋友吧",
];
const ALIEN_HAGGLE_FAIL_REPLIES = [
  "🛸 哼！飛碟加油很貴耶，這次不給殺價（維持原價）！",
  "🛸 哈哈這招對外星人沒用啦～不降價喔！",
  "🛸 銀河油價剛漲，沒漲你價就不錯了，維持現價！",
  "🛸 我可是宇宙最精明的老闆，這次不給打折啦！",
];

function pickAlienHaggleLine(prev = "") {
  const pool = ALIEN_HAGGLE_LINES.filter((s) => s !== prev);
  return pool[Math.floor(Math.random() * pool.length)] || ALIEN_HAGGLE_LINES[0];
}

// 50% 成功機率（含 12% 嘴甜大爆擊！），50% 外星人傲嬌拒絕降價
function rollAlienHaggle(curPrice, minPrice) {
  if (curPrice <= minPrice) {
    return { ok: false, cut: 0, nextPrice: curPrice, msg: `🛸 已經殺到底價 ${minPrice} 🪙 啦，再低飛碟會沒油喔！` };
  }
  const r = Math.random();
  if (r < 0.50) {
    return {
      ok: false,
      cut: 0,
      nextPrice: curPrice,
      msg: ALIEN_HAGGLE_FAIL_REPLIES[Math.floor(Math.random() * ALIEN_HAGGLE_FAIL_REPLIES.length)],
    };
  }
  const isCrit = r >= 0.88;
  const rawCut = isCrit ? (10 + Math.floor(Math.random() * 4)) : (4 + Math.floor(Math.random() * 6));
  const nextPrice = Math.max(minPrice, curPrice - rawCut);
  const actualCut = curPrice - nextPrice;
  const msg = isCrit
    ? `🛸 哇！從沒聽過地球人嘴這麼甜！友情大跳樓 -${actualCut} 🪙，現在只要 ${nextPrice} 🪙！`
    : `🛸 嘖…算你會講話！給你便宜 -${actualCut} 🪙，現在只要 ${nextPrice} 🪙！`;
  return { ok: true, isCrit, cut: actualCut, nextPrice, msg };
}

let riverUfoCurrentFee = RIVER_UFO_RESCUE_FEE;
let riverHaggleLeft = 2;
let riverHagglePhrase = "";
let guideDealOpen = false;
let guideDealMode = "guide";
let guideDealPrice = ALIEN_GUIDE_LIGHT_FEE;
let guideHaggleLeft = 2;
let guideHagglePhrase = "";
let premiumDealPrice = UFOTUBE_PREMIUM_BASE_FEE;
let premiumHaggleLeft = UFOTUBE_PREMIUM_HAGGLE_MAX;
let premiumHagglePhrase = "";

function syncRiverUfoDealUi() {
  const isAdmin = profile?.role === "admin";
  const curCoins = Math.max(0, Math.floor(Number(profile?.coins || 0)));
  const fee = isAdmin ? 0 : Math.min(curCoins, riverUfoCurrentFee);
  if ($("riverUfoPrompt")) {
    $("riverUfoPrompt").textContent = isAdmin
      ? "🛸 外星救援隊已在河面上空待命（管理員免費吊救）！"
      : (fee > 0
        ? `🛸 外星救援隊報價 ${riverUfoCurrentFee} 🪙${riverUfoCurrentFee < RIVER_UFO_RESCUE_FEE ? `（原價 ${RIVER_UFO_RESCUE_FEE} 🪙，已省 ${RIVER_UFO_RESCUE_FEE - riverUfoCurrentFee} 🪙！）` : ""}！`
        : "🛸 看你口袋空空，外星人這次先免費救你一次！");
  }
  if ($("btnPayRiverUfo")) {
    $("btnPayRiverUfo").textContent = isAdmin
      ? "🛸 請外星人救我上岸！（免費）"
      : (fee > 0 ? `🛸 成交！支付 ${fee} 🪙 請外星人救我！` : "🛸 請外星人免費救我上岸！");
  }
  const canHaggle = (isAdmin || curCoins > 0) && riverHaggleLeft > 0 && riverUfoCurrentFee > 12;
  $("riverHaggleBox")?.classList.toggle("hidden", !canHaggle);
  if (canHaggle) {
    if (!riverHagglePhrase) riverHagglePhrase = pickAlienHaggleLine();
    if ($("riverHaggleLeft")) $("riverHaggleLeft").textContent = `剩 ${riverHaggleLeft} 次`;
    if ($("riverHaggleTarget")) $("riverHaggleTarget").textContent = riverHagglePhrase;
  }
}

function handleRiverHaggleSubmit(rawVal) {
  if (!riverRescueActive || riverRescueStage !== "ufo_pay" || riverHaggleLeft <= 0) return;
  const val = String(rawVal || "").trim();
  if (!val) return;
  if (normalizeText(val, { loose: true, lang: "zh" }) !== normalizeText(riverHagglePhrase, { loose: true, lang: "zh" })) {
    if ($("riverFeedback")) {
      $("riverFeedback").textContent = `殺價話術要打對喔！請打「${riverHagglePhrase}」`;
      $("riverFeedback").classList.add("is-err");
    }
    return;
  }
  riverHaggleLeft -= 1;
  const res = rollAlienHaggle(riverUfoCurrentFee, 12);
  riverUfoCurrentFee = res.nextPrice;
  riverHagglePhrase = pickAlienHaggleLine(riverHagglePhrase);
  if ($("riverHaggleInput")) $("riverHaggleInput").value = "";
  if ($("riverFeedback")) {
    $("riverFeedback").textContent = res.msg;
    $("riverFeedback").classList.toggle("is-err", !res.ok);
  }
  syncRiverUfoDealUi();
}

// === Principal Patrol (女校長巡堂): Surprise Math Quiz + Cumulative Idiom Punishment (max 3) + 2nd+ Paid Exemption & Bargaining ===
const PRINCIPAL_PASS_COINS = 45;
const PRINCIPAL_PASS_XP = 35;
const PRINCIPAL_EXIT_PENALTY = 30;
const PRINCIPAL_PENDING_KEY = "tt_principal_pending_v1";
const PRINCIPAL_HAGGLE_LINES = [
  "校長您好漂亮圖書基金算便宜一點",
  "校長我下次一定滿分請打折吧",
  "校長大人有大量少收一點金幣啦",
  "拜託校長給個優良學生折扣價",
  "我會乖乖複習功課圖書費算便宜點",
];
const PRINCIPAL_HAGGLE_FAIL_REPLIES = [
  "👩‍🏫 沒門！校長吃這套就不用當校長了，維持原價！",
  "👩‍🏫 少拍馬屁！題目沒答對還想殺價，價格不變！",
  "👩‍🏫 推推眼鏡…這招上屆學長用過了，不降價喔！",
  "👩‍🏫 圖書室新書很貴的，這次恕不打折！",
  "👩‍🏫 嘴甜不能當考試分數喔！維持原價～",
];

let principalExamActive = false;
let principalExamStage = ""; // "math" | "punish"
let principalSubject = "math"; // "zh" | "math" | "en"
let principalCurrentMath = null;
let principalPunishObj = null; // { display, target, shortName, lang, kindLabel }
let principalPenaltyLevel = 1; // 1..3 (controls unlock of paid exemption from 2nd offense)
let principalCopiesTotal = 1;
let principalCopiesDone = 0;
let principalPayBaseFee = 40;
let principalPayCurFee = 40;
let principalPayMinFee = 18;
let principalHaggleLeft = 2;
let principalHagglePhrase = "";
let principalPayBusy = false;
let principalExitPenaltySent = false;
let principalPunishView = "write"; // "write" | "pay"

function markPrincipalPending(p) {
  if (!p?.uid) return;
  try {
    localStorage.setItem(PRINCIPAL_PENDING_KEY, JSON.stringify({
      uid: p.uid,
      fee: PRINCIPAL_EXIT_PENALTY,
      at: Date.now(),
    }));
  } catch {}
}

function clearPrincipalPending() {
  try { localStorage.removeItem(PRINCIPAL_PENDING_KEY); } catch {}
}

function applyPrincipalExitPenaltyIfNeeded(p) {
  if (!p?.uid) return null;
  let pending = null;
  try {
    const raw = localStorage.getItem(PRINCIPAL_PENDING_KEY);
    if (raw) pending = JSON.parse(raw);
  } catch {}
  if (!pending || pending.uid !== p.uid) return null;
  clearPrincipalPending();
  if (p.role === "admin") return null;
  if (pending.serverNotified) {
    const expected = Math.max(0, Math.floor(Number(pending.expectedCoins || 0)));
    const cur = Math.max(0, Math.floor(Number(p.coins || 0)));
    if (cur > expected) {
      p.coins = expected;
      saveProfile(p).catch(() => {});
    }
    return { feePaid: Math.max(0, Math.floor(Number(pending.feePaid || 0))) };
  }
  const cur = Math.max(0, Math.floor(Number(p.coins || 0)));
  const actualFee = Math.min(cur, Math.max(0, Math.floor(Number(pending.fee || PRINCIPAL_EXIT_PENALTY))));
  if (actualFee > 0) {
    p.coins = cur - actualFee;
    saveProfile(p).catch(() => {});
  }
  return { feePaid: actualFee };
}

function triggerPrincipalExitPenaltyOnUnload() {
  if (!principalExamActive || principalExitPenaltySent || !profile?.uid) return;
  principalExitPenaltySent = true;
  const isAdmin = profile.role === "admin";
  const cur = Math.max(0, Math.floor(Number(profile.coins || 0)));
  const actualFee = isAdmin ? 0 : Math.min(cur, PRINCIPAL_EXIT_PENALTY);
  const expectedCoins = Math.max(0, cur - actualFee);
  try {
    localStorage.setItem(PRINCIPAL_PENDING_KEY, JSON.stringify({
      uid: profile.uid,
      fee: PRINCIPAL_EXIT_PENALTY,
      feePaid: actualFee,
      expectedCoins,
      serverNotified: true,
      at: Date.now(),
    }));
  } catch {}
  if (actualFee > 0) {
    profile.coins = expectedCoins;
    if (isGuestProfile(profile)) {
      saveProfile(profile).catch(() => {});
    } else {
      try {
        fetch("/api/players", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          keepalive: true,
          body: JSON.stringify({ action: "save_self", profile: { coins: expectedCoins } }),
        }).catch(() => {});
      } catch {}
    }
  }
}

function pickPrincipalHaggleLine(prev = "") {
  const pool = PRINCIPAL_HAGGLE_LINES.filter((s) => s !== prev);
  return pool[Math.floor(Math.random() * pool.length)] || PRINCIPAL_HAGGLE_LINES[0];
}

// 50% 成功（含 12% 獎學金大折扣），50% 女校長推推眼鏡拒絕降價
function rollPrincipalHaggle(curPrice, minPrice) {
  if (curPrice <= minPrice) {
    return { ok: false, cut: 0, nextPrice: curPrice, msg: `👩‍🏫 已經是圖書基金底價 ${minPrice} 🪙 囉，不能再低了！` };
  }
  const r = Math.random();
  if (r < 0.50) {
    return {
      ok: false,
      cut: 0,
      nextPrice: curPrice,
      msg: PRINCIPAL_HAGGLE_FAIL_REPLIES[Math.floor(Math.random() * PRINCIPAL_HAGGLE_FAIL_REPLIES.length)],
    };
  }
  const isCrit = r >= 0.88;
  const rawCut = isCrit ? (12 + Math.floor(Math.random() * 5)) : (5 + Math.floor(Math.random() * 6));
  const nextPrice = Math.max(minPrice, curPrice - rawCut);
  const actualCut = curPrice - nextPrice;
  const msg = isCrit
    ? `👩‍🏫 哎呀這孩子真會說話！破例給獎學金折扣 -${actualCut} 🪙，現在只要 ${nextPrice} 🪙！`
    : `👩‍🏫 哼，嘴巴還挺甜的！圖書基金少收 -${actualCut} 🪙，現在只要 ${nextPrice} 🪙！`;
  return { ok: true, isCrit, cut: actualCut, nextPrice, msg };
}

function syncPrincipalPunishPayUi() {
  const canUnlockPay = principalPenaltyLevel >= 2;
  const switchBtn = $("btnSwitchPrincipalMode");
  const isAdmin = profile?.role === "admin";
  const curCoins = Math.max(0, Math.floor(Number(profile?.coins || 0)));
  const fee = isAdmin ? 0 : principalPayCurFee;

  if (!canUnlockPay) principalPunishView = "write";
  $("principalWritePane")?.classList.toggle("hidden", principalPunishView !== "write");
  $("principalPaySection")?.classList.toggle("hidden", principalPunishView !== "pay");

  if (switchBtn) {
    switchBtn.classList.toggle("hidden", !canUnlockPay);
    if (canUnlockPay) {
      switchBtn.textContent = principalPunishView === "pay"
        ? "✍️ 回去罰寫"
        : (isAdmin ? "💰 付費／殺價" : `💰 付費／殺價 (${fee}🪙)`);
    }
  }
  if ($("principalExamTitle")) {
    $("principalExamTitle").textContent = principalPunishView === "pay"
      ? `👩‍🏫 圖書基金（${isAdmin ? "免費" : `${fee}🪙`}）`
      : `👩‍🏫 罰寫（第 ${Math.min(principalCopiesTotal, principalCopiesDone + 1)}/${principalCopiesTotal} 遍）`;
  }
  if (!canUnlockPay) return;

  const canHaggle = principalHaggleLeft > 0 && principalPayCurFee > principalPayMinFee;
  $("principalHaggleBox")?.classList.toggle("hidden", !canHaggle);
  $("btnPayPrincipalExcuseSolo")?.classList.toggle("hidden", canHaggle);

  const payShort = isAdmin
    ? "💰 免罰寫"
    : (curCoins >= fee ? `💰 付 ${fee}🪙` : `🪙 缺 ${fee - curCoins}`);
  if ($("btnPayPrincipalExcuse")) $("btnPayPrincipalExcuse").textContent = payShort;
  if ($("btnPayPrincipalExcuseSolo")) {
    $("btnPayPrincipalExcuseSolo").textContent = isAdmin
      ? "💰 捐圖書基金免罰寫（管理員免費）"
      : (curCoins >= fee ? `💰 成交！付 ${fee}🪙 免罰寫` : `🪙 金幣不足（需 ${fee}🪙，目前 ${curCoins}🪙）`);
  }
  if (canHaggle) {
    if (!principalHagglePhrase) principalHagglePhrase = pickPrincipalHaggleLine();
    if ($("principalHaggleLeft")) $("principalHaggleLeft").textContent = `剩 ${principalHaggleLeft} 次`;
    if ($("principalHaggleTarget")) $("principalHaggleTarget").textContent = principalHagglePhrase;
  }
}

const PRINCIPAL_SUBJECT_META = {
  zh: {
    title: "👩‍🏫 校長抽考・📜 國語",
    name: "國語",
    punishKind: "成語",
    inputPlaceholder: "輸入國語答案…",
    punishPlaceholder: "照打「成語：解釋」…",
  },
  math: {
    title: "👩‍🏫 校長抽考・📐 數學",
    name: "數學",
    punishKind: "公式",
    inputPlaceholder: "輸入數字答案…",
    punishPlaceholder: "照打「公式名稱：內容」…",
  },
  en: {
    title: "👩‍🏫 校長抽考・🔤 英文",
    name: "英文",
    punishKind: "單字",
    inputPlaceholder: "輸入英文答案…",
    punishPlaceholder: "只打英文單字…",
  },
};

function startPrincipalExam() {
  if (!profile || visitingPlayer || previewFullTownOn || principalExamActive) return;
  if (riverRescueActive || !($("godzillaModal")?.classList.contains("hidden") ?? true)) return;
  const dock = $("principalExamDock");
  if (!dock) return;
  if (panelOpen) closeTypingPanel();
  if (isTownPlannerOpen()) closeTownPlannerModal();
  closeFieldPlotModal();
  closeRentModal();
  closePlayerMenu();
  closeAlienGuideDealDock();

  const subjects = ["zh", "math", "en"];
  principalSubject = subjects[Math.floor(Math.random() * subjects.length)];
  const meta = PRINCIPAL_SUBJECT_META[principalSubject] || PRINCIPAL_SUBJECT_META.math;
  const gradeKey = String(Math.max(3, Math.min(6, getEffectiveGrade(profile) || 5)));

  const bankBySubj = principalSubject === "zh"
    ? PRINCIPAL_ZH_BY_GRADE
    : (principalSubject === "en" ? PRINCIPAL_EN_BY_GRADE : PRINCIPAL_MATH_BY_GRADE);
  const fallbackItem = principalSubject === "zh"
    ? { q: "「小鳥在枝頭快樂地唱歌」運用了哪一種修辭法？（請打兩字）", answer: "擬人", knowledge: "解析：把動物賦予人的動作或情感，就是「擬人」修辭！" }
    : (principalSubject === "en"
      ? { q: "填空：\"She ____ a cute cat.\"（請填 have 或 has）", answer: "has", knowledge: "解析：第三人稱單數 She 要用 has！" }
      : { q: "一盒巧克力有 24 顆，小明吃了全部的 3/8，還剩下幾顆？", answer: "15", knowledge: "解析：24 ÷ 8 × 3 = 9，24 − 9 = 15 顆。" });
  const qPool = (bankBySubj?.[gradeKey] && bankBySubj[gradeKey].length)
    ? bankBySubj[gradeKey]
    : (bankBySubj?.["5"]?.length ? bankBySubj["5"] : [fallbackItem]);

  principalCurrentMath = qPool[Math.floor(Math.random() * qPool.length)];
  principalExamActive = true;
  principalExamStage = "math";
  principalPunishView = "write";
  principalPayBusy = false;
  principalExitPenaltySent = false;
  markPrincipalPending(profile);
  townAudio.playSfx("alert");
  townAudio.playVoice("principal_appear");
  syncSceneAudio();

  if ($("principalExamTitle")) $("principalExamTitle").textContent = meta.title;
  if ($("principalExamBadge")) {
    $("principalExamBadge").innerHTML = `<span>+3原料</span><span>+收稅</span><span>+${PRINCIPAL_PASS_XP}XP</span>`;
    $("principalExamBadge").classList.remove("hidden");
  }
  $("btnTogglePrincipalExplain")?.classList.add("hidden");
  $("btnSwitchPrincipalMode")?.classList.add("hidden");
  $("btnAdminClosePrincipal")?.classList.toggle("hidden", profile?.role !== "admin");
  $("principalMathExplain")?.classList.add("hidden");
  if ($("principalMathQ")) $("principalMathQ").textContent = principalCurrentMath.q;
  if ($("principalMathInput")) {
    $("principalMathInput").value = "";
    $("principalMathInput").placeholder = meta.inputPlaceholder;
  }
  if ($("principalFeedback")) {
    $("principalFeedback").textContent = "💡 限作答 1 次｜重整或關閉網頁扣 30🪙";
    $("principalFeedback").classList.remove("is-err");
  }
  $("principalMathStage")?.classList.remove("hidden");
  $("principalPunishStage")?.classList.add("hidden");
  dock.classList.remove("hidden");
  plaza?.setPlayerMoveLock?.(true);
  if (!isTouchDevice) setTimeout(() => $("principalMathInput")?.focus(), 40);
}

async function handlePrincipalMathSubmit(rawVal) {
  if (!principalExamActive || principalExamStage !== "math" || !principalCurrentMath) return;
  const val = String(rawVal || "").trim();
  if (!val) return;
  const subjMeta = PRINCIPAL_SUBJECT_META[principalSubject] || PRINCIPAL_SUBJECT_META.math;
  const qLang = principalSubject === "en" ? "en" : "zh";
  const normAns = normalizeText(principalCurrentMath.answer, { loose: true, lang: qLang });
  const normVal = normalizeText(val, { loose: true, lang: qLang });
  const numericOk = principalSubject === "math"
    && Number.isFinite(Number(val))
    && Number.isFinite(Number(principalCurrentMath.answer))
    && Number(val) === Number(principalCurrentMath.answer);

  const pDomMap = { zh: "zh_lang", math: "math", en: "en_lang" };
  if (!isGuestProfile(profile)) {
    appendEduAttemptToProfile(profile, {
      landmarkKey: "principal",
      domainKey: pDomMap[principalSubject] || "math",
      kind: "principal",
      lang: qLang,
      question: principalCurrentMath.q || "",
      studentAns: containsProfanity(val) ? "[已過濾]" : val,
      refAns: principalCurrentMath.answer || "",
      knowledge: principalCurrentMath.knowledge || "",
      passed: normVal === normAns || numericOk,
      hintLevel: 0,
      feedback: (normVal === normAns || numericOk) ? "" : (principalCurrentMath.knowledge || ""),
    });
  }

  if (normVal === normAns || numericOk) {
    principalExamActive = false;
    principalExamStage = "";
    clearPrincipalPending();
    $("principalExamDock")?.classList.add("hidden");
    plaza?.setPlayerMoveLock?.(false);
    const harvest = settleTypingHarvestAndTaxCycle(profile, {
      isExact: true,
      isZeroMistake: true,
      lang: qLang,
      combo: profile.combo || 0,
      difficulty: 4,
      consumeDailyBoost: false,
      extraMaterialBonus: 2,
    });
    profile.xp = (profile.xp || 0) + PRINCIPAL_PASS_XP;
    await saveProfile(profile);
    renderHud();
    plaza?.resolvePrincipalPatrol?.("pass");
    townAudio.playSfx("win");
    townAudio.playVoice("principal_pass");
    syncSceneAudio();
    showToast(`🎉 答對校長的「${subjMeta.name}」抽考！採集「${harvest.materialName}」+${harvest.materialGained}、🏘️ 稅收 +${harvest.taxCoins} 🪙、+${PRINCIPAL_PASS_XP} XP！`, 4600);
    return;
  }

  // Wrong answer -> cumulative penalty level (1 -> 2 -> 3 max)
  const prevCount = Math.max(0, Math.min(3, Math.floor(Number(profile.principalPenaltyCount) || 0)));
  const nextCount = Math.min(3, prevCount + 1);
  profile.principalPenaltyCount = nextCount;
  saveProfile(profile).catch(() => {});

  principalPenaltyLevel = nextCount;
  principalCopiesDone = 0;
  townAudio.playSfx("miss");
  townAudio.playVoice("principal_punish");
  syncSceneAudio();

  const gradeKey = String(Math.max(3, Math.min(6, getEffectiveGrade(profile) || 5)));
  const pickGradedPool = (byGrade, flat, fallback) => {
    if (byGrade?.[gradeKey]?.length) return byGrade[gradeKey];
    if (byGrade?.["5"]?.length) return byGrade["5"];
    return flat?.length ? flat : fallback;
  };

  if (principalSubject === "zh") {
    const pool = pickGradedPool(
      PRINCIPAL_IDIOM_PUNISHMENTS_BY_GRADE,
      PRINCIPAL_IDIOM_PUNISHMENTS,
      [{ idiom: "專心致志", meaning: "全心全意集中精神" }]
    );
    const item = pool[Math.floor(Math.random() * pool.length)];
    const full = `${item.idiom}：${item.meaning}`;
    principalPunishObj = { display: full, target: full, shortName: item.idiom, lang: "zh", kindLabel: "國語成語與解釋" };
    principalCopiesTotal = nextCount; // 1 / 2 / 3 遍
  } else if (principalSubject === "math") {
    const pool = pickGradedPool(
      PRINCIPAL_MATH_FORMULAS_BY_GRADE,
      PRINCIPAL_MATH_FORMULAS,
      [{ name: "長方形周長", formula: "（長加寬）再乘以二" }]
    );
    const item = pool[Math.floor(Math.random() * pool.length)];
    const full = `${item.name}：${item.formula}`;
    principalPunishObj = { display: full, target: full, shortName: item.name, lang: "zh", kindLabel: "數學公式" };
    principalCopiesTotal = nextCount; // 1 / 2 / 3 遍
  } else {
    const pool = pickGradedPool(
      PRINCIPAL_EN_WORDS_BY_GRADE,
      PRINCIPAL_EN_WORDS,
      [{ word: "important", zh: "重要的" }]
    );
    const item = pool[Math.floor(Math.random() * pool.length)];
    principalPunishObj = {
      display: `${item.word}（${item.zh}）`,
      target: item.word,
      shortName: item.word,
      lang: "en",
      kindLabel: "英文單字",
    };
    // 英文單字較短，依累計違規階數多罰寫幾次：3 / 5 / 7 遍！
    principalCopiesTotal = nextCount === 1 ? 3 : (nextCount === 2 ? 5 : 7);
  }
  principalExamStage = "punish";
  principalPunishView = "write";

  // 2nd+ cumulative offense unlocks paid exemption + probabilistic bargaining!
  principalPayBaseFee = nextCount >= 3 ? 60 : 40;
  principalPayCurFee = principalPayBaseFee;
  principalPayMinFee = nextCount >= 3 ? 26 : 18;
  principalHaggleLeft = 2;
  principalHagglePhrase = pickPrincipalHaggleLine();

  $("principalExamBadge")?.classList.add("hidden");
  $("btnTogglePrincipalExplain")?.classList.remove("hidden");
  $("principalMathExplain")?.classList.add("hidden");
  if ($("principalMathExplain")) {
    $("principalMathExplain").textContent = `❌ 正解「${principalCurrentMath.answer}」｜${principalCurrentMath.knowledge || "再多練習就懂囉！"}`;
  }
  if ($("principalIdiomTarget")) $("principalIdiomTarget").textContent = principalPunishObj.display;
  if ($("principalPunishInput")) {
    $("principalPunishInput").value = "";
    $("principalPunishInput").placeholder = subjMeta.punishPlaceholder;
  }
  if ($("principalHaggleInput")) $("principalHaggleInput").value = "";
  $("principalMathStage")?.classList.add("hidden");
  $("principalPunishStage")?.classList.remove("hidden");
  syncPrincipalPunishPayUi();
  if ($("principalFeedback")) {
    $("principalFeedback").textContent = nextCount >= 2
      ? `❌ 正解「${principalCurrentMath.answer}」｜點右上「💰 付費／殺價」可免罰寫`
      : `❌ 正解「${principalCurrentMath.answer}」｜第 1 次答錯需乖乖罰寫 ${principalCopiesTotal} 遍`;
    $("principalFeedback").classList.add("is-err");
  }
  plaza?.resolvePrincipalPatrol?.("punish", `😤 ${subjMeta.name}答錯囉！請罰寫「${principalPunishObj.shortName}」${principalCopiesTotal} 遍！`);
  if (!isTouchDevice) setTimeout(() => $("principalPunishInput")?.focus(), 40);
}

async function handlePrincipalPunishSubmit(rawVal) {
  if (!principalExamActive || principalExamStage !== "punish" || !principalPunishObj) return;
  const val = String(rawVal || "").trim();
  if (!val) return;
  const targetStr = principalPunishObj.target;
  const pLang = principalPunishObj.lang || "zh";
  const normVal = normalizeText(val, { loose: true, lang: pLang });
  const normTgt = normalizeText(targetStr, { loose: true, lang: pLang });
  if (normVal !== normTgt) {
    if ($("principalFeedback")) {
      $("principalFeedback").textContent = `差一點！請打出「${targetStr}」`;
      $("principalFeedback").classList.add("is-err");
    }
    return;
  }
  principalCopiesDone += 1;
  if ($("principalPunishInput")) $("principalPunishInput").value = "";
  if (principalCopiesDone < principalCopiesTotal) {
    syncPrincipalPunishPayUi();
    if ($("principalFeedback")) {
      $("principalFeedback").textContent = `✅ 已寫 ${principalCopiesDone}/${principalCopiesTotal} 遍，剩 ${principalCopiesTotal - principalCopiesDone} 遍！`;
      $("principalFeedback").classList.remove("is-err");
    }
    if (!isTouchDevice) $("principalPunishInput")?.focus();
    return;
  }

  principalExamActive = false;
  principalExamStage = "";
  clearPrincipalPending();
  $("principalExamDock")?.classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  profile.xp = (profile.xp || 0) + 12;
  await saveProfile(profile);
  renderHud();
  plaza?.resolvePrincipalPatrol?.("punish_done");
  showToast(`✍️ 罰寫${principalPunishObj.kindLabel}「${principalPunishObj.shortName}」${principalCopiesTotal} 遍完成！獲得努力獎 +12 XP！`, 4000);
}

function handlePrincipalHaggleSubmit(rawVal) {
  if (!principalExamActive || principalExamStage !== "punish" || principalPenaltyLevel < 2 || principalHaggleLeft <= 0) return;
  const val = String(rawVal || "").trim();
  if (!val) return;
  if (normalizeText(val, { loose: true, lang: "zh" }) !== normalizeText(principalHagglePhrase, { loose: true, lang: "zh" })) {
    if ($("principalFeedback")) {
      $("principalFeedback").textContent = `殺價話術要打對喔！請打「${principalHagglePhrase}」`;
      $("principalFeedback").classList.add("is-err");
    }
    return;
  }
  principalHaggleLeft -= 1;
  const res = rollPrincipalHaggle(principalPayCurFee, principalPayMinFee);
  principalPayCurFee = res.nextPrice;
  principalHagglePhrase = pickPrincipalHaggleLine(principalHagglePhrase);
  if ($("principalHaggleInput")) $("principalHaggleInput").value = "";
  if ($("principalFeedback")) {
    $("principalFeedback").textContent = res.msg;
    $("principalFeedback").classList.toggle("is-err", !res.ok);
  }
  syncPrincipalPunishPayUi();
}

async function handlePrincipalPayExcuse() {
  if (!principalExamActive || principalExamStage !== "punish" || principalPenaltyLevel < 2 || principalPayBusy) return;
  const isAdmin = profile?.role === "admin";
  const curCoins = Math.max(0, Math.floor(Number(profile?.coins || 0)));
  const fee = isAdmin ? 0 : principalPayCurFee;
  if (!isAdmin && curCoins < fee) {
    if ($("principalFeedback")) {
      $("principalFeedback").textContent = `🪙 金幣不夠喔（需要 ${fee} 🪙，目前 ${curCoins} 🪙）！可以試著殺價或繼續罰寫～`;
      $("principalFeedback").classList.add("is-err");
    }
    return;
  }
  principalPayBusy = true;
  try {
    if (fee > 0) profile.coins = curCoins - fee;
    principalExamActive = false;
    principalExamStage = "";
    clearPrincipalPending();
    $("principalExamDock")?.classList.add("hidden");
    plaza?.setPlayerMoveLock?.(false);
    await saveProfile(profile);
    renderHud();
    plaza?.resolvePrincipalPatrol?.(
      "paid",
      fee > 0
        ? `💰 收到 ${fee} 🪙 圖書基金！這次免罰寫，下次巡堂還會再來考你喔！`
        : "💰 管理員特權免罰寫！下次巡堂還會再來喔！"
    );
    showToast(
      fee > 0
        ? `💰 已捐贈圖書基金 ${fee} 🪙 免除罰寫，女校長滿意地離開了！`
        : "💰 管理員免罰寫通關！",
      3800
    );
  } finally {
    principalPayBusy = false;
  }
}

function closeAlienGuideDealDock() {
  guideDealOpen = false;
  $("alienGuideDealDock")?.classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  syncSceneAudio();
}

function syncGuideDealUi() {
  const isAdmin = profile?.role === "admin";
  const isPremiumTab = guideDealMode === "premium";
  const hasPremium = Boolean(profile?.ufoTubePremium);

  $("tabDealGuide")?.classList.toggle("is-active", !isPremiumTab);
  $("tabDealGuide")?.setAttribute("aria-selected", String(!isPremiumTab));
  $("tabDealPremium")?.classList.toggle("is-active", isPremiumTab);
  $("tabDealPremium")?.setAttribute("aria-selected", String(isPremiumTab));

  const titleEl = $("guideDealTitle");
  const subEl = $("guideDealSubtitle");
  const activeBox = $("guidePremiumActiveBox");
  const cancelBtn = $("btnAdminCancelPremium");
  const haggleBox = $("guideHaggleBox");
  const confirmBtn = $("btnConfirmGuideDeal");
  const badgeEl = $("guideDealPriceBadge");
  const hintEl = $("guideHaggleHint");

  if (isPremiumTab) {
    const adBlocked = isAlienAdBlocked(profile);
    const hasShield = hasAdBlockItem(profile);
    if (titleEl) titleEl.textContent = "📺 訂閱 UfoTube Premium 去廣告";
    if (subEl) {
      subEl.classList.remove("hidden");
      subEl.textContent = "一次訂閱永久隱藏夜間外星跑馬燈廣告（聽說懂門道的鎮民都在找神秘小盾牌…）。";
    }
    if (adBlocked) {
      if (badgeEl) badgeEl.textContent = hasShield && !hasPremium ? "AdBlock 啟用中 🛡️" : "已訂閱 ✅";
      if (activeBox) {
        const msgSpan = activeBox.querySelector("span");
        if (msgSpan) {
          msgSpan.innerHTML = hasPremium && hasShield
            ? "✅ 已同時擁有 <b>UfoTube Premium</b> 與隱藏道具 <b>🛡️ AdBlock</b>！夜間零廣告保護中。"
            : hasShield
              ? "🛡️ 已啟用隱藏道具 <b>AdBlock</b>！夜間中央大道不會再出現外星跑馬燈廣告。"
              : "✅ 已訂閱 <b>UfoTube Premium</b>！夜間中央大道不會再出現外星跑馬燈廣告。";
        }
        activeBox.classList.remove("hidden");
      }
      if (cancelBtn) {
        cancelBtn.textContent = hasShield ? "取消訂閱／移除 AdBlock（管理員測試）" : "取消訂閱（管理員測試）";
        cancelBtn.classList.toggle("hidden", !isAdmin);
      }
      haggleBox?.classList.add("hidden");
      confirmBtn?.classList.add("hidden");
      return;
    }
    activeBox?.classList.add("hidden");
    confirmBtn?.classList.remove("hidden");
    const fee = isAdmin ? 0 : premiumDealPrice;
    if (badgeEl) {
      badgeEl.textContent = isAdmin
        ? "管理員免費"
        : (premiumDealPrice < UFOTUBE_PREMIUM_BASE_FEE
          ? `殺價後 ${premiumDealPrice} 🪙（省 ${UFOTUBE_PREMIUM_BASE_FEE - premiumDealPrice}）`
          : `原價 ${premiumDealPrice} 🪙`);
    }
    if (confirmBtn) {
      confirmBtn.textContent = isAdmin
        ? "📺 立即開通 UfoTube Premium（免費測試）"
        : `📺 成交！支付 ${fee} 🪙 永久取消夜間廣告`;
    }
    const canHaggle = premiumHaggleLeft > 0 && premiumDealPrice > UFOTUBE_PREMIUM_MIN_FEE;
    haggleBox?.classList.toggle("hidden", !canHaggle);
    if (canHaggle) {
      if (!premiumHagglePhrase) premiumHagglePhrase = pickUfoTubeHaggleLine();
      if (hintEl) hintEl.textContent = "💬 打字跟外星業務殺價（最多 3 次，最低殺到 48 🪙）";
      if ($("guideHaggleLeft")) $("guideHaggleLeft").textContent = `剩 ${premiumHaggleLeft} 次`;
      if ($("guideHaggleTarget")) $("guideHaggleTarget").textContent = premiumHagglePhrase;
    }
    return;
  }

  // Guide spotlight mode
  if (titleEl) titleEl.textContent = "🛸 請外星人開導引光線（90 秒）";
  subEl?.classList.add("hidden");
  activeBox?.classList.add("hidden");
  confirmBtn?.classList.remove("hidden");
  const fee = isAdmin ? 0 : guideDealPrice;
  if (badgeEl) {
    badgeEl.textContent = isAdmin
      ? "管理員免費"
      : (guideDealPrice < ALIEN_GUIDE_LIGHT_FEE
        ? `殺價後 ${guideDealPrice} 🪙（省 ${ALIEN_GUIDE_LIGHT_FEE - guideDealPrice}）`
        : `報價 ${guideDealPrice} 🪙`);
  }
  if (confirmBtn) {
    confirmBtn.textContent = isAdmin
      ? `🛸 立即開啟外星導引光線（${ALIEN_GUIDE_LIGHT_SEC} 秒・免費）`
      : `🛸 成交！支付 ${fee} 🪙 開啟導引光線（${ALIEN_GUIDE_LIGHT_SEC} 秒）`;
  }
  const canHaggle = guideHaggleLeft > 0 && guideDealPrice > 10;
  haggleBox?.classList.toggle("hidden", !canHaggle);
  if (canHaggle) {
    if (!guideHagglePhrase) guideHagglePhrase = pickAlienHaggleLine();
    if (hintEl) hintEl.textContent = "💬 打字試著跟外星人殺價（有機率失敗喔！）";
    if ($("guideHaggleLeft")) $("guideHaggleLeft").textContent = `剩 ${guideHaggleLeft} 次`;
    if ($("guideHaggleTarget")) $("guideHaggleTarget").textContent = guideHagglePhrase;
  }
}

function setGuideDealMode(mode = "guide") {
  guideDealMode = mode === "premium" ? "premium" : "guide";
  if ($("guideHaggleInput")) $("guideHaggleInput").value = "";
  if ($("guideDealFeedback")) {
    $("guideDealFeedback").classList.remove("is-err");
    $("guideDealFeedback").textContent = guideDealMode === "premium"
      ? (isAlienAdBlocked(profile)
        ? "你已享有零廣告的夜間大道體驗！"
        : "💡 覺得招牌太亮？試著打字殺價，最低只要 48 🪙 永久去廣告！")
      : "💡 不想殺價也可以直接點下方成交開燈，或先試著打字殺價省金幣！";
  }
  syncGuideDealUi();
  if (!isTouchDevice && !$("guideHaggleBox")?.classList.contains("hidden")) {
    setTimeout(() => $("guideHaggleInput")?.focus(), 40);
  }
}

function openAlienGuideDealDock(mode = "guide") {
  if (!profile || !plaza?.activateAlienGuideLight || visitingPlayer) return;
  if (panelOpen) closeTypingPanel();
  if (isTownPlannerOpen()) closeTownPlannerModal();
  closeFieldPlotModal();
  closeRentModal();
  closePlayerMenu();
  guideDealOpen = true;
  guideDealPrice = ALIEN_GUIDE_LIGHT_FEE;
  guideHaggleLeft = 2;
  guideHagglePhrase = pickAlienHaggleLine();
  premiumDealPrice = UFOTUBE_PREMIUM_BASE_FEE;
  premiumHaggleLeft = UFOTUBE_PREMIUM_HAGGLE_MAX;
  premiumHagglePhrase = pickUfoTubeHaggleLine();
  $("alienGuideDealDock")?.classList.remove("hidden");
  plaza?.setPlayerMoveLock?.(true);
  townAudio.playSfx("ufo");
  if (!isAlienAdBlocked(profile)) townAudio.playVoice("ufo_deal");
  syncSceneAudio();
  setGuideDealMode(mode === "premium" ? "premium" : "guide");
}

async function handleGuideHaggleSubmit(rawVal) {
  if (!guideDealOpen) return;
  const val = String(rawVal || "").trim();
  if (!val) return;
  if (isAdBlockTriggerText(val)) {
    const abRes = await tryBuyHiddenAdBlock("haggle");
    if (abRes.handled) {
      if ($("guideHaggleInput")) $("guideHaggleInput").value = "";
      if ($("guideDealFeedback")) {
        $("guideDealFeedback").textContent = abRes.msg;
        $("guideDealFeedback").classList.toggle("is-err", !abRes.ok);
      }
      syncGuideDealUi();
      return;
    }
  }
  if (guideDealMode === "premium") {
    if (isAlienAdBlocked(profile) || premiumHaggleLeft <= 0) return;
    if (normalizeText(val, { loose: true, lang: "zh" }) !== normalizeText(premiumHagglePhrase, { loose: true, lang: "zh" })) {
      if ($("guideDealFeedback")) {
        $("guideDealFeedback").textContent = `殺價話術要打對喔！請打「${premiumHagglePhrase}」`;
        $("guideDealFeedback").classList.add("is-err");
      }
      return;
    }
    premiumHaggleLeft -= 1;
    const res = rollUfoTubeHaggle(premiumDealPrice, UFOTUBE_PREMIUM_MIN_FEE);
    premiumDealPrice = res.nextPrice;
    premiumHagglePhrase = pickUfoTubeHaggleLine(premiumHagglePhrase);
    if ($("guideHaggleInput")) $("guideHaggleInput").value = "";
    if ($("guideDealFeedback")) {
      $("guideDealFeedback").textContent = res.msg;
      $("guideDealFeedback").classList.toggle("is-err", !res.ok);
    }
    townAudio.playSfx(res.ok ? "haggle_ok" : "haggle_fail");
    syncGuideDealUi();
    return;
  }
  if (guideHaggleLeft <= 0) return;
  if (normalizeText(val, { loose: true, lang: "zh" }) !== normalizeText(guideHagglePhrase, { loose: true, lang: "zh" })) {
    if ($("guideDealFeedback")) {
      $("guideDealFeedback").textContent = `殺價話術要打對喔！請打「${guideHagglePhrase}」`;
      $("guideDealFeedback").classList.add("is-err");
    }
    return;
  }
  guideHaggleLeft -= 1;
  const res = rollAlienHaggle(guideDealPrice, 10);
  guideDealPrice = res.nextPrice;
  guideHagglePhrase = pickAlienHaggleLine(guideHagglePhrase);
  if ($("guideHaggleInput")) $("guideHaggleInput").value = "";
  if ($("guideDealFeedback")) {
    $("guideDealFeedback").textContent = res.msg;
    $("guideDealFeedback").classList.toggle("is-err", !res.ok);
  }
  syncGuideDealUi();
}

async function handleHireAlienGuideLight() {
  if (!profile || !plaza?.activateAlienGuideLight || visitingPlayer) return;
  const isAdmin = profile.role === "admin";
  if (guideDealMode === "premium") {
    if (isAlienAdBlocked(profile)) return;
    const finalFee = isAdmin ? 0 : premiumDealPrice;
    if (!isAdmin && (profile.coins || 0) < finalFee) {
      if ($("guideDealFeedback")) {
        $("guideDealFeedback").textContent = `🪙 金幣不夠喔！需要 ${finalFee} 🪙（目前 ${profile.coins || 0}），試著再殺價或到城鎮收稅吧！`;
        $("guideDealFeedback").classList.add("is-err");
      } else {
        showToast(`🪙 金幣不夠喔！需要 ${finalFee} 🪙（目前 ${profile.coins || 0}）`, 3200);
      }
      return;
    }
    if (!isAdmin) profile.coins -= finalFee;
    profile.ufoTubePremium = true;
    await saveProfile(profile);
    renderHud();
    plaza?.setAlienAdHidden?.(true);
    townAudio.playSfx("win");
    closeAlienGuideDealDock();
    showToast(
      isAdmin
        ? "📺 已開通 UfoTube Premium（管理員免費測試）！夜間大道外星廣告已隱藏。"
        : `📺 恭喜！以 ${finalFee} 🪙 永久訂閱 UfoTube Premium！夜間不再看到外星跑馬燈廣告囉！`,
      4800
    );
    return;
  }
  const finalFee = isAdmin ? 0 : guideDealPrice;
  if (!isAdmin && (profile.coins || 0) < finalFee) {
    if ($("guideDealFeedback")) {
      $("guideDealFeedback").textContent = `🪙 金幣不夠喔！需要 ${finalFee} 🪙（目前 ${profile.coins || 0}），試著再殺價或到城鎮收稅吧！`;
      $("guideDealFeedback").classList.add("is-err");
    } else {
      showToast(`🪙 金幣不夠喔！需要 ${finalFee} 🪙（目前 ${profile.coins || 0}）`, 3200);
    }
    return;
  }
  if (!isAdmin) {
    profile.coins -= finalFee;
    await saveProfile(profile);
    renderHud();
  }
  closeAlienGuideDealDock();
  const nextState = plaza.activateAlienGuideLight(ALIEN_GUIDE_LIGHT_SEC, finalFee);
  syncNightLampBanner(nextState);
  showToast(
    isAdmin
      ? `🛸 外星導引光線已開啟 ${ALIEN_GUIDE_LIGHT_SEC} 秒（管理員免費）！不用像江泌爬屋頂追月亮啦～`
      : `🛸 以 ${finalFee} 🪙 成交呼叫外星飛碟照路 ${ALIEN_GUIDE_LIGHT_SEC} 秒！不用像陸佃映月讀書啦～`,
    4200
  );
}

async function handleAdminCancelPremium() {
  if (!profile || profile.role !== "admin") return;
  profile.ufoTubePremium = false;
  if (profile.inventory && profile.inventory[ADBLOCK_ITEM_ID]) {
    delete profile.inventory[ADBLOCK_ITEM_ID];
  }
  await saveProfile(profile);
  plaza?.setAlienAdHidden?.(false);
  syncGuideDealUi();
  if ($("guideDealFeedback")) {
    $("guideDealFeedback").textContent = "已取消 UfoTube Premium 並移除 AdBlock（管理員測試），夜間廣告看板已重新顯示！";
    $("guideDealFeedback").classList.remove("is-err");
  }
  showToast("📺 已恢復夜間外星廣告看板（管理員測試）！", 3500);
}

function handleDailyCheckIn() {
  if (!profile || visitingPlayer) return;
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (profile.lastCheckInDate === today) return;
  const y = new Date(Date.now() - 86400000);
  const yStr = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  profile.streakDays = profile.lastCheckInDate === yStr ? (Number(profile.streakDays) || 0) + 1 : 1;
  profile.lastCheckInDate = today;
  const bonus = Math.min(80, 20 + profile.streakDays * 10);
  profile.coins = (profile.coins || 0) + bonus;
  const newTitles = syncUnlockedTitles(profile);
  saveProfile(profile);
  renderHud();
  const titleNote = newTitles?.length ? ` 🏷️ 解鎖稱號：${newTitles.map((t) => `${t.icon}${t.name}`).join("、")}！` : "";
  setTimeout(() => showToast(`🎁 每日簽到（連續第 ${profile.streakDays} 天）！獲得 +${bonus} 🪙 金幣！${titleNote}`, 4800), 900);
}

function syncAdminFpsMeter() {
  const el = $("adminFpsBadge");
  if (!el) return;
  const isAdmin = profile?.role === "admin";
  el.classList.toggle("hidden", !isAdmin);
  if (!isAdmin) {
    if (adminFpsRaf) { clearInterval(adminFpsRaf); adminFpsRaf = 0; }
    return;
  }
  if (adminFpsRaf) return;
  adminFpsRaf = setInterval(() => {
    const fps = plaza?.getRenderFps?.() || 0;
    const pm = plaza?.getPerfMode?.();
    const st = plaza?.getRenderStats?.();
    const modeTag = pm === "high" ? " · 高畫質" : pm === "smooth" ? " · 流暢" : pm === "standard" ? " · 標準" : "";
    el.textContent = st ? `${fps} FPS${modeTag} · ${st.calls}c` : `${fps} FPS${modeTag}`;
    if (st) {
      const detail = `Calls: ${st.calls} | Tris: ${Math.round(st.tris / 1000)}k | Geo: ${st.geos} | Tex: ${st.texs}`;
      el.title = detail;
      el.setAttribute("data-stats", detail);
    }
    el.style.background = fps >= 28
      ? "rgba(36, 99, 70, 0.88)"
      : fps >= 20
        ? "rgba(180, 120, 22, 0.9)"
        : "rgba(185, 58, 58, 0.9)";
  }, 500);
}

function startBackgroundLoop() {
  if (bgTickTimer) clearInterval(bgTickTimer);
  bgTickTimer = setInterval(() => {
    if (!profile || visitingPlayer) return;
    // 1) Update 3D farm plots & ready badge even outside farm modal
    const readyNow = countReadyCrops();
    plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
    if (readyNow > lastReadyCropToastCnt && readyNow > 0) {
      showToast(`🌾 農田有 ${readyNow} 塊作物長好囉！快去打「收成」！`, 3800);
      renderHud();
    }
    lastReadyCropToastCnt = readyNow;
    // 2) Natural energy regen (+2 every 60s online) so players can never permanently deadlock
    const now = Date.now();
    if (now - lastRegenAt >= 60_000) {
      lastRegenAt = now;
      profile.lastEnergyAt = now;
      if ((profile.energy || 0) < (profile.maxEnergy || 100)) {
        profile.energy = Math.min(profile.maxEnergy || 100, (profile.energy || 0) + 2);
        saveProfile(profile);
        renderHud();
      }
    }
  }, 3000);
}

function isPlazaEditing() {
  return Boolean(document.querySelector(".plaza-stage.is-editing"));
}

function syncVisitBannerText() {
  if (!visitingPlayer) return;
  const el = $("visitBannerText");
  if (!el) return;
  const nm = visitingPlayer.displayName || "同學";
  if (active3DWorldView !== "plaza") {
    el.textContent = isTouchDevice
      ? `👀 觀摩中：${nm}的知識分鎮（點地塊查看）`
      : `👀 正在觀摩「${nm}」的知識分鎮（點選地塊看看同學的學科佈局！）`;
  } else {
    el.textContent = isTouchDevice
      ? `👀 參觀中：${nm}（可幫種田・上方切換分鎮）`
      : `👀 正在參觀「${nm}」的小鎮（可幫種田，或用上方按鈕參觀同學的知識分鎮！）`;
  }
}

function openPlannerGuarded(tab = "overview", opts = {}) {
  if (visitingPlayer) { showToast("👀 參訪同學小鎮時無法開啟自己的城鎮中心喔！"); return; }
  if (previewFullTownOn) { showToast("🌄 欣賞模式僅供瀏覽喔，按「↩ 結束欣賞」就能開啟城鎮中心！"); return; }
  const isPlazaNow = active3DWorldView === "plaza";
  if (profile && !isPlazaNow && getDistrictExact(active3DWorldView)) {
    const te = ensureTownEngineDefaults(profile);
    if (profile.role === "admin" || (te.unlockedDistricts || []).includes(active3DWorldView)) {
      te.activeDistrictId = active3DWorldView;
    }
  }
  closeAllFloatingPanels("townPlannerModal");
  openTownPlannerModal(tab, { ...opts, viewPlaza: opts.viewPlaza ?? isPlazaNow });
  syncSceneAudio();
}

const WORLD_TRANSITION_IDS = new Set([
  "plaza",
  "science_ecosystem_v1",
  "english_harbor_v1",
  "math_geometry_v1",
]);

function hideWorldSwitchCurtain() {
  const el = $("worldSwitchCurtain");
  if (!el) return;
  if (worldCurtainTimer) { clearTimeout(worldCurtainTimer); worldCurtainTimer = 0; }
  if (worldCurtainHideTimer) { clearTimeout(worldCurtainHideTimer); worldCurtainHideTimer = 0; }
  const vid = $("worldCurtainVideo");
  el.classList.remove("is-show");
  worldCurtainHideTimer = setTimeout(() => {
    el.classList.add("hidden");
    if (vid) {
      try { vid.pause(); } catch {}
    }
  }, 260);
}

function playWorldSwitchCurtain(stop) {
  const el = $("worldSwitchCurtain");
  if (!el || !stop) return;
  if (!el.dataset.skipBound) {
    el.dataset.skipBound = "1";
    el.addEventListener("click", () => hideWorldSwitchCurtain());
  }
  if (worldCurtainTimer) { clearTimeout(worldCurtainTimer); worldCurtainTimer = 0; }
  if (worldCurtainHideTimer) { clearTimeout(worldCurtainHideTimer); worldCurtainHideTimer = 0; }
  if ($("worldCurtainIcon")) $("worldCurtainIcon").textContent = stop.icon || "🏡";
  if ($("worldCurtainTitle")) $("worldCurtainTitle").textContent = stop.name || "紙雕小鎮";
  if ($("worldCurtainSub")) $("worldCurtainSub").textContent = stop.subtitle || "正在前往目的地…";

  const vid = $("worldCurtainVideo");
  const vidId = WORLD_TRANSITION_IDS.has(stop.viewId) ? stop.viewId : "";
  const reducedMotion = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

  if (vidId) {
    el.style.backgroundImage = `url('assets/town_transitions/${vidId}.webp')`;
  } else {
    el.style.backgroundImage = "radial-gradient(circle at 50% 45%, rgba(255, 252, 243, 0.96) 0%, rgba(235, 222, 198, 0.95) 100%)";
  }

  let showMs = 520;
  if (vid && vidId && !reducedMotion) {
    const src = `assets/town_transitions/${vidId}.mp4`;
    vid.classList.remove("hidden");
    if (vid.dataset.curSrc !== src) {
      vid.src = src;
      vid.dataset.curSrc = src;
      vid.poster = `assets/town_transitions/${vidId}.webp`;
    }
    try { vid.currentTime = 0; } catch {}
    const playPromise = vid.play?.();
    if (playPromise && typeof playPromise.catch === "function") playPromise.catch(() => {});
    showMs = 2250;
  } else if (vid) {
    vid.classList.add("hidden");
    try { vid.pause(); } catch {}
  }

  el.classList.remove("hidden");
  requestAnimationFrame(() => el.classList.add("is-show"));
  worldCurtainTimer = setTimeout(() => hideWorldSwitchCurtain(), showMs);
}

function getEnrichedDistrictSnapshot(targetProf, districtId, { readOnly = false } = {}) {
  const snap = buildDistrict3DSnapshot(targetProf, districtId, { readOnly });
  if (!snap) return null;
  const te = targetProf?.townEngine || null;
  const isAdmin = !readOnly && isStaffRole(targetProf);
  const bMap = snap.district ? getBuildingMap(snap.district) : {};
  const starMultTable = [1.0, 1.25, 1.5, 1.8, 2.1];
  const upgradeCosts = {};
  if (snap.district && snap.dState?.placed) {
    for (const [k, cell] of Object.entries(snap.dState.placed)) {
      if (!cell?.buildingId) continue;
      const def = bMap[cell.buildingId];
      if (!def) continue;
      const lv = Math.max(1, Number(cell.level || 1));
      const maxLv = Math.max(1, Number(def.maxLevel || 5));
      if (lv < maxLv) {
        const up = getStarUpgradeCost(snap.district, def, lv);
        upgradeCosts[k] = {
          nextLv: up.nextLv,
          coins: isAdmin ? 0 : up.coins,
          mats: isAdmin ? {} : (up.mats || {}),
          rawMats: up.mats || {},
          nextMult: starMultTable[up.nextLv - 1] || 2.1,
        };
      }
    }
  }
  return {
    ...snap,
    inventory: te?.materials || {},
    freeHints: Number(te?.freeHints || 0),
    fogCost: isAdmin ? { coins: 0, mats: {} } : getFogUnlockCost(snap.district, snap.dState),
    isAdmin,
    playerCoins: Number(targetProf?.coins || 0),
    empireProsperity: getTotalEmpireProsperity(targetProf),
    boostLeft: Math.max(0, DAILY_BOOST_ROUNDS - Number(te?.dailyBoost?.used || 0)),
    boostMax: DAILY_BOOST_ROUNDS,
    fees: {
      relocate: isAdmin ? 0 : RELOCATE_FEE_COINS,
      demolish: isAdmin ? 0 : DEMOLISH_FEE_COINS,
      hint: isAdmin ? 0 : ARCHITECT_HINT_COINS,
      road: isAdmin ? 0 : CUSTOM_ROAD_COST,
      roadRefund: isAdmin ? 0 : CUSTOM_ROAD_REFUND,
    },
    targetBuildingId: te?.targetBuildings?.[snap.district.districtId] || "",
    upgradeCosts,
  };
}

function renderTownSwitcherBar() {
  const prevBtn = $("btnTownPrev");
  const nextBtn = $("btnTownNext");
  if ((!prevBtn && !nextBtn) || !profile) return;
  const isVisiting = Boolean(visitingPlayer);
  const targetProf = isVisiting ? visitingPlayer : profile;
  const curTargets = getWorldSwitchTargets(targetProf, active3DWorldView, { readOnly: isVisiting });
  const stopById = {};
  (curTargets?.stops || []).forEach((s) => { if (s?.viewId) stopById[s.viewId] = s; });

  const order = ["plaza", "science_ecosystem_v1", "english_harbor_v1", "math_geometry_v1"];
  const meta = {
    plaza: { ico: "🏡", name: "主小鎮" },
    science_ecosystem_v1: { ico: "🌿", name: "生態鎮" },
    english_harbor_v1: { ico: "⚓", name: "英語港" },
    math_geometry_v1: { ico: "📐", name: "數學城" },
  };
  const available = isVisiting
    ? order.filter((vid) => vid === "plaza" || stopById[vid]?.unlocked)
    : order;
  const curIdx = Math.max(0, available.indexOf(active3DWorldView));
  const hideBoth = available.length <= 1;
  const prevId = available[(curIdx - 1 + available.length) % available.length];
  const nextId = available[(curIdx + 1) % available.length];

  const applyEdge = (btn, vid, dirLbl) => {
    if (!btn) return;
    btn.classList.toggle("hidden", hideBoth);
    if (hideBoth || !vid) return;
    const stop = stopById[vid];
    const isLocked = vid !== "plaza" && stop && !stop.unlocked;
    const m = meta[vid] || { ico: "🏡", name: vid };
    btn.dataset.townView = vid;
    btn.classList.toggle("is-locked", Boolean(isLocked));
    const icoEl = btn.querySelector(".tt-edge-ico");
    const lblEl = btn.querySelector(".tt-edge-lbl");
    if (icoEl) icoEl.textContent = isLocked ? "🔒" : m.ico;
    if (lblEl) lblEl.textContent = m.name;
    btn.title = isLocked ? `${m.name}（尚未開拓：${stop?.reqText || "至世界地圖解鎖"}）` : `前往${m.name}`;
    btn.setAttribute("aria-label", `${dirLbl}：${m.name}${isLocked ? "（尚未解鎖）" : ""}`);
  };
  applyEdge(prevBtn, prevId, "上一個城鎮");
  applyEdge(nextBtn, nextId, "下一個城鎮");
}

function sync3DSignpostsAndView({ switchTo = null, silent = false } = {}) {
  if (!profile) return false;
  const isVisiting = Boolean(visitingPlayer);
  const targetProf = isVisiting ? visitingPlayer : profile;
  if (!targetProf) return false;

  if (switchTo && switchTo !== active3DWorldView) {
    const curTargets = getWorldSwitchTargets(targetProf, active3DWorldView, { readOnly: isVisiting });
    const stop = curTargets.stops.find((s) => s.viewId === switchTo);
    if (!stop) return false;
    if (!stop.unlocked) {
      renderTownSwitcherBar();
      if (!isVisiting) {
        openPlannerGuarded("worldmap");
        showToast(`🔒 尚未開拓「${stop.name}」（${stop.reqText}），可在世界地圖購票開拓！`, 3600);
      } else {
        showToast(`🔒 同學尚未開拓「${stop.name}」喔！`, 2600);
      }
      return false;
    }
    active3DWorldView = stop.viewId;
    nearestZone = null;
    nearestFarmPlot = null;
    nearestRentProp = null;
    nearestDistrictTile = null;
    if (!silent) closeAllFloatingPanels();
    hideRichTooltip();
    if (stop.viewId !== "plaza" && !isVisiting) {
      const te = ensureTownEngineDefaults(profile);
      if (te && te.activeDistrictId !== stop.viewId) {
        te.activeDistrictId = stop.viewId;
        renderHudTownPill();
        saveProfile(profile).catch(() => {});
      }
    }
    const snapshot = active3DWorldView !== "plaza"
      ? getEnrichedDistrictSnapshot(targetProf, active3DWorldView, { readOnly: isVisiting })
      : null;
    if (active3DWorldView !== "plaza" && !snapshot) {
      active3DWorldView = "plaza";
      renderTownSwitcherBar();
      showToast("⏳ 知識分鎮資料仍在載入中，請稍候再試！", 2400);
      return false;
    }
    if (!silent) playWorldSwitchCurtain(stop);
    townAudio.playSfx("transition");
    plaza?.setWorldView?.(active3DWorldView, snapshot);
    applySeasonalAtmosphere(false);
    syncSceneAudio(true);
    renderTownSwitcherBar();
    if (isVisiting) syncVisitBannerText();
    $("buildingMarkersLayer")?.classList.toggle("hidden", isVisiting || active3DWorldView !== "plaza");
    if (active3DWorldView !== "plaza") {
      farmMarkerEl?.classList.add("hidden");
      rentMarkerEl?.classList.add("hidden");
    }
    plaza?.setAlienAdHidden?.(isAlienAdBlocked(profile));
  syncNightLampBanner(plaza?.getNightVisionState?.());
  syncSceneAudio(true);
    updateProximity();
    return true;
  }

  renderTownSwitcherBar();
  if (active3DWorldView !== "plaza") {
    const snapshot = getEnrichedDistrictSnapshot(targetProf, active3DWorldView, { readOnly: isVisiting });
    if (snapshot) plaza?.refreshDistrict3DSnapshot?.(snapshot);
  }
  return true;
}

function handleDistrict3DTileInteract(tile, districtId) {
  if (!tile || !profile || !plaza || panelOpen || previewFullTownOn || isPlazaEditing() || !isAnyModalClosed()) return;
  const did = districtId || active3DWorldView;
  if (!did || did === "plaza") return;
  if (visitingPlayer) {
    const snap = getEnrichedDistrictSnapshot(visitingPlayer, did, { readOnly: true });
    if (!snap) return;
    const k = tile.key;
    const ownerName = visitingPlayer.displayName || "同學";
    if (!snap.dState?.unlockedCells?.[k]) {
      showToast(`☁️ 這裡是${ownerName}還在探索中的神祕迷霧土地，開墾後有機會發現稀有地形喔！`, 3000);
      return;
    }
    const placed = snap.dState?.placed?.[k];
    const tr = snap.evalRes?.tileResults?.[k];
    const bMap = getBuildingMap(snap.district);
    if (placed && bMap[placed.buildingId]) {
      const bDef = bMap[placed.buildingId];
      const lv = Math.max(1, Number(tr?.level || placed.level || 1));
      if (tr?.active) {
        const wonderTag = Number(bDef.tier) === 3 ? "👑 終極奇觀！" : "好厲害的佈局！";
        showToast(`🌟 ${ownerName}的「${bDef.name} ★Lv.${lv}」運作中！每回稅收 +${tr.tileCoins || 0}🪙・繁榮 +${tr.tileProsperity || 0}，${wonderTag}`, 3800);
      } else {
        const hint = tr?.violations?.[0]?.message || "需要符合相鄰或地形規則才會啟動喔！";
        showToast(`💡 ${ownerName}的「${bDef.name} ★Lv.${lv}」休息中（小祕密：${hint}）`, 4200);
      }
    } else {
      const tKey = getTerrainAt(snap.district, tile.r, tile.c);
      const tMeta = snap.district?.terrainMeta?.[tKey] || { name: "平地", icon: "🌿", desc: "" };
      if (tMeta.rare) {
        showToast(`✨ 這裡是${ownerName}的稀有「${tMeta.icon || "💎"} ${tMeta.name}」（${tMeta.desc || "能為建築帶來特別加成"}）！`, 3400);
      } else {
        const cName = did === "math_geometry_v1"
          ? `${["A", "B", "C", "D", "E", "F", "G"][tile.c] || tile.c + 1}${tile.r + 1}`
          : `第 ${tile.r + 1} 列第 ${tile.c + 1} 欄`;
        showToast(`👀 這裡是${ownerName}的「${tMeta.icon || "🌿"} ${tMeta.name || "平地"}」空地（${cName}）`, 2600);
      }
    }
    return;
  }
  const te = ensureTownEngineDefaults(profile);
  if (te) te.activeDistrictId = did;
  const snap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
  const k = tile.key;
  const placed = snap?.dState?.placed?.[k];
  const tr = snap?.evalRes?.tileResults?.[k];
  const bMap = snap?.district ? getBuildingMap(snap.district) : {};
  if (placed?.buildingId && tr?.active && bMap[placed.buildingId]) {
    const bDef = bMap[placed.buildingId];
    const lv = Math.max(1, Number(tr.level || placed.level || 1));
    showToast(`🌟 ${bDef.name} ★Lv.${lv}（每回 +${tr.tileCoins || 0}🪙）・按「📊 城鎮中心 → 🏗️ 建設」即可在 3D 實景調整！`, 3000);
    return;
  }
  plaza?.setEditorDockVisible?.(true, { selectDistrictTileKey: tile.key });
}

async function mountTown(visitTown = null) {
  active3DWorldView = "plaza";
  nearestDistrictTile = null;
  hideRichTooltip();
  $("buildingMarkersLayer")?.classList.toggle("hidden", Boolean(visitTown));
  if (typeof window.mountPapercraftMiiPlaza !== "function") {
    await ensureGameScriptsLoaded().catch(() => false);
  }
  if (typeof window.mountPapercraftMiiPlaza !== "function") {
    showToast("找不到 papercraft_plaza.js");
    return;
  }
  const isVisiting = Boolean(visitTown);
  // 自己 + 排行榜前 16 名同學（依後端沙盒分組與顯示設定過濾），並依名次決定階級與中央高台王者
  let board = [];
  try {
    board = await fetchLeaderboard(profile);
    if (Array.isArray(board)) lastLeaderboardCache = board;
  } catch {
    board = Array.isArray(lastLeaderboardCache) ? lastLeaderboardCache : [];
  }
  const mergedForRank = board.map((p) => (
    p && p.uid === profile.uid
      ? { ...p, xp: Number(profile.xp || 0), bestCpm: Number(profile.bestCpm || p.bestCpm || 0) }
      : p
  )).filter((p) => p && p.uid);
  if (!mergedForRank.some((p) => p.uid === profile.uid)) {
    mergedForRank.push({
      uid: profile.uid,
      xp: Number(profile.xp || 0),
      coins: Number(profile.coins || 0),
      bestCpm: Number(profile.bestCpm || 0),
      role: profile.role || "student",
    });
  }
  const { sorted: rankedList, total: totalRanked, map: rankMap } = buildStandingRankMap(mergedForRank);
  const champUid = rankedList[0]?.uid || profile.uid;
  const myStanding = rankMap.get(profile.uid) || { rank: totalRanked, title: getRankByStanding(totalRanked, totalRanked).title };

  // 依玩家在榜單設定的篩選（全部 / 年段 / 班級 / 自訂）決定小鎮裡要顯示的同學！
  const lbPref = getLeaderboardFilterPref(profile?.uid);
  const plazaAllowedBoard = applyLeaderboardFilterMode(board, lbPref, profile);
  const plazaAllowedUids = new Set(plazaAllowedBoard.map((b) => b && b.uid).filter(Boolean));

  const myLabel = getTownDollLabel(profile);
  const items = [{
    uid: profile.uid,
    rank: myStanding.rank,
    label: myLabel,
    fullName: myLabel,
    nobilityTitle: myStanding.title,
    xp: Number(profile.xp || 0),
    coins: Number(profile.coins || 0),
    isMe: true,
    isChampion: profile.uid === champUid,
    role: profile.role || "student",
    paperDoll: profile.paperDoll || null,
    ownedWardrobe: profile.ownedWardrobe || [],
  }];

  const seen = new Set([profile.uid]);
  for (const p of rankedList) {
    if (!p || !p.uid || seen.has(p.uid)) continue;
    if (!plazaAllowedUids.has(p.uid)) continue;
    seen.add(p.uid);
    const lbl = getTownDollLabel(p);
    const st = rankMap.get(p.uid) || { rank: totalRanked, title: getRankByStanding(totalRanked, totalRanked).title };
    items.push({
      uid: p.uid,
      rank: st.rank,
      label: lbl,
      fullName: lbl,
      nobilityTitle: st.title,
      xp: Number(p.xp || 0),
      coins: Number(p.coins || 0),
      isMe: false,
      isChampion: p.uid === champUid,
      role: p.role || "student",
      paperDoll: p.paperDoll || null,
      ownedWardrobe: [],
    });
    if (items.length >= 17) break;
  }

  const cloudDefault = townSettings?.plazaDefaultScene || getCachedTownSettings()?.plazaDefaultScene || null;
  if (cloudDefault) {
    _defaultSceneCache = cloudDefault;
  } else if (!_defaultSceneCache) {
    try {
      const sResp = await fetch("./js/default_plaza_scene.json");
      if (sResp.ok) _defaultSceneCache = await sResp.json();
    } catch {}
  }
  const defaultSceneEdits = _defaultSceneCache;

  const targetRole = isVisiting ? (visitTown.role || "student") : profile.role;
  const isAdmin = !isVisiting && profile.role === "admin";
  const isStaff = !isVisiting && isStaffRole(profile);
  const keepOnlyCore = isVisiting
    ? (targetRole !== "admin" && targetRole !== "teacher")
    : !isStaffRole(profile);
  const propPriceMap = Object.fromEntries(DECOR_SHOP_ITEMS.map((d) => [d.type, d.price]));
  const propRentMap = Object.fromEntries(
    Object.entries(BUILDING_RENT_MAP).map(([t, info]) => [t, { rent: info.rent, xp: info.xp, steps: info.steps || 3 }])
  );

  plaza = await window.mountPapercraftMiiPlaza($("plazaMount"), items, {
    gameMode: true,
    controlsRoot: document.body,
    playerUid: isVisiting ? visitTown.uid : profile.uid,
    readOnly: isVisiting,
    hideAlienAdBillboard: isAlienAdBlocked(profile),
    keepOnlyCoreBuildings: keepOnlyCore,
    hideRentBuildingsInEditor: false,
    onOpenTownPlanner: isVisiting ? null : (tab = "overview") => openPlannerGuarded(tab || "overview"),
    districtSceneryEdits: townSettings?.districtSceneryEdits || getCachedTownSettings()?.districtSceneryEdits || {},
    districtPersonalScenery: (() => {
      const out = {};
      const src = (isVisiting ? visitTown : profile)?.townEngine?.districts || {};
      Object.entries(src).forEach(([did, st]) => {
        if (Array.isArray(st?.personalScenery) && st.personalScenery.length) out[did] = st.personalScenery;
      });
      return out;
    })(),
    onDistrictSceneryCharge: (did, { price = 0 } = {}) => {
      if (visitingPlayer || !profile) return { ok: false, error: "目前無法購買裝飾" };
      const cost = Math.max(0, Math.floor(Number(price || 0)));
      if ((profile.coins || 0) < cost) return { ok: false, error: `金幣不足！需要 ${cost} 🪙（目前 ${profile.coins || 0} 🪙）` };
      profile.coins -= cost;
      renderHud();
      return { ok: true, coins: profile.coins };
    },
    onDistrictScenerySave: (did, list, refundCoins = 0) => {
      if (visitingPlayer || !profile || !did) return;
      const te = ensureTownEngineDefaults(profile);
      if (!te.districts[did]) te.districts[did] = { placed: {}, unlockedCells: {}, unlockedBuildings: [], personalScenery: [] };
      te.districts[did].personalScenery = Array.isArray(list) ? list : [];
      if (refundCoins > 0) profile.coins = Math.max(0, Math.floor(Number(profile.coins || 0))) + Math.floor(refundCoins);
      saveProfile(profile);
      renderHud();
    },
    onSaveDistrictScenery: isAdmin ? async (did, edits) => {
      const saved = await saveDistrictSceneryDefault(did, edits);
      if (saved) townSettings = saved;
      return saved;
    } : null,
    richTip: {
      set: setDynamicRichTip,
      clear: clearDynamicRichTips,
      hide: hideRichTooltip,
    },
    onDistrictTileClick: (tile, did) => handleDistrict3DTileInteract(tile, did),
    onDistrictCheckUnlocked: (did, bldId) => {
      if (isVisiting) return { unlocked: false, reason: "參觀模式無法建造" };
      const dist = getDistrictExact(did);
      const def = dist?.buildings?.find((b) => b.id === bldId);
      if (!dist || !def) return { unlocked: false, reason: "找不到建築資料" };
      return checkBuildingUnlocked(profile, dist, def);
    },
    onDistrictCanUnlockFog: (did, r, c) => {
      if (isVisiting) return false;
      const snap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
      return snap ? canUnlockFogCell(snap.district, snap.dState, r, c, profile.role === "admin") : false;
    },
    onDistrictCheckPlacement: (did, r, c, bldId, excludeKey = "") => {
      const snap = getEnrichedDistrictSnapshot(profile, did, { readOnly: isVisiting });
      if (!snap) return { ok: false, level: "bad" };
      const res = previewPlacementRuleCheck(snap.district, snap.dState.placed, r, c, bldId, snap.dState.unlockedCells, excludeKey);
      return {
        ...res,
        level: res.ok ? "ok" : (res.fitOk === false ? "bad" : "warn"),
      };
    },
    onDistrictSetTargetBuilding: (did, bldId) => {
      if (isVisiting || !profile || !did) return { ok: false, targetBuildingId: "" };
      const nextId = setTargetDistrictBuilding(profile, did, bldId);
      saveProfile(profile).catch(() => {});
      const nextSnap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
      if (nextSnap) plaza?.refreshDistrict3DSnapshot?.(nextSnap);
      const bDef = nextSnap?.district?.buildings?.find((b) => b.id === nextId) || null;
      const bName = bDef?.name || "";
      const costs = bDef?.costMaterials || bDef?.buildCost || {};
      const inv = nextSnap?.inventory || {};
      const missingParts = bDef
        ? Object.entries(costs)
            .filter(([mid, qty]) => Number(qty || 0) > 0 && Number(inv[mid] || 0) < Number(qty || 0))
            .map(([mid, qty]) => {
              const md = nextSnap?.district?.materials?.find((m) => m.id === mid);
              return `${md?.name || mid} 缺 ${Number(qty) - Number(inv[mid] || 0)}`;
            })
        : [];
      const toastMsg = !nextId
        ? "已取消指定補料目標（改回自動補最少原料）"
        : (missingParts.length
            ? `🎯 已追蹤「${bName}」（${missingParts.join("、")}），巡店／答題會優先補這幾樣！`
            : `✅ 「${bName}」所需原料都夠了，可以直接建造！（不用再額外補料）`);
      showToast(toastMsg, 3200);
      return { ok: true, targetBuildingId: nextId };
    },
    onDistrictBuild: (did, r, c, bldId) => {
      if (isVisiting) return { ok: false, error: "參觀模式無法建造" };
      const te = ensureTownEngineDefaults(profile);
      if (te) te.activeDistrictId = did;
      const res = buildOnDistrictCell(profile, r, c, bldId);
      if (res?.ok) {
        bumpQuestStat("district_builds");
        saveProfile(profile).catch(() => {});
        renderHud();
        renderHudTownPill();
        const nextSnap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
        if (nextSnap) plaza?.refreshDistrict3DSnapshot?.(nextSnap);
        showToast(res.message || "✅ 建造完成！", 2600);
        setTimeout(() => { maybeTriggerGrandFinale({ force: false }); }, 900);
      }
      return res;
    },
    onDistrictUpgrade: (did, r, c) => {
      if (isVisiting) return { ok: false, error: "參觀模式無法升星" };
      const te = ensureTownEngineDefaults(profile);
      if (te) te.activeDistrictId = did;
      const res = upgradeBuildingStar(profile, r, c);
      if (res?.ok) {
        bumpQuestStat("district_expand");
        saveProfile(profile).catch(() => {});
        renderHud();
        renderHudTownPill();
        const nextSnap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
        if (nextSnap) plaza?.refreshDistrict3DSnapshot?.(nextSnap);
        showToast(res.message || "⭐ 升星成功！", 2600);
      }
      return res;
    },
    onDistrictRelocate: (did, fromR, fromC, toR, toC) => {
      if (isVisiting) return { ok: false, error: "參觀模式無法搬遷" };
      const te = ensureTownEngineDefaults(profile);
      if (te) te.activeDistrictId = did;
      const res = relocateDistrictBuilding(profile, fromR, fromC, toR, toC);
      if (res?.ok) {
        bumpQuestStat("district_builds");
        saveProfile(profile).catch(() => {});
        renderHud();
        renderHudTownPill();
        const nextSnap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
        if (nextSnap) plaza?.refreshDistrict3DSnapshot?.(nextSnap);
        showToast(res.message || `🚜 已搬遷（費用 🪙${profile.role === "admin" ? 0 : RELOCATE_FEE_COINS}）`, 2400);
      }
      return res;
    },
    onDistrictToggleRoad: (did, edgeKey) => {
      if (isVisiting) return { ok: false, error: "參觀模式無法鋪路" };
      const res = toggleCustomDistrictRoad(profile, did, edgeKey);
      if (res?.ok) {
        saveProfile(profile).catch(() => {});
        renderHud();
        const nextSnap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
        if (nextSnap) plaza?.refreshDistrict3DSnapshot?.(nextSnap);
        showToast(res.message || "🛤️ 已更新道路！", 1800);
      } else if (res?.error) {
        showToast(res.error, 2600);
      }
      return res;
    },
    onDistrictDemolish: async (did, r, c) => {
      if (isVisiting) return { ok: false, error: "參觀模式無法拆除" };
      try {
        const te = ensureTownEngineDefaults(profile);
        if (te) te.activeDistrictId = did;
        const snap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
        const occ = snap?.district && snap?.dState?.placed
          ? buildOccupancyMap(snap.district, snap.dState.placed)
          : null;
        const rawKey = `${r},${c}`;
        const anchorKey = occ?.get(rawKey)?.anchorKey || rawKey;
        const bId = snap?.dState?.placed?.[anchorKey]?.buildingId;
        const bName = snap?.district?.buildings?.find((b) => b.id === bId)?.name || "建築";
        const fee = profile.role === "admin" ? 0 : DEMOLISH_FEE_COINS;
        const ok = await showAppConfirm(
          `確定要拆除「${bName}」嗎？\n將退還 50% 原料${fee > 0 ? `，並酌收拆除費 🪙${fee}` : "（管理員免費）"}。`,
          { title: "拆除建築", okText: "確定拆除", cancelText: "取消", danger: true }
        );
        if (!ok) return { ok: false, cancelled: true };
        const res = demolishDistrictBuilding(profile, r, c);
        if (res?.ok) {
          saveProfile(profile).catch(() => {});
          renderHud();
          renderHudTownPill();
          const nextSnap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
          if (nextSnap) plaza?.refreshDistrict3DSnapshot?.(nextSnap);
          showToast(res.message || "🧱 已拆除並退還 50% 原料！", 2600);
        } else if (res?.error) {
          showToast(res.error, 3400);
        }
        return res;
      } catch (err) {
        const msg = err?.message || "拆除時發生未預期錯誤";
        showToast(`⚠️ ${msg}`, 3400);
        return { ok: false, error: msg };
      }
    },
    onDistrictUnlockFog: (did, r, c) => {
      if (isVisiting) return { ok: false, error: "參觀模式無法開墾" };
      const te = ensureTownEngineDefaults(profile);
      if (te) te.activeDistrictId = did;
      const res = unlockFogCell(profile, r, c);
      if (res?.ok) {
        bumpQuestStat("district_expand");
        saveProfile(profile).catch(() => {});
        renderHud();
        renderHudTownPill();
        const nextSnap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
        if (nextSnap) plaza?.refreshDistrict3DSnapshot?.(nextSnap);
        showToast(res.message || "🌫️ 成功開墾新土地！", 2400);
      }
      return res;
    },
    onDistrictArchitectHint: (did, bldId, excludeKey = "") => {
      if (isVisiting) return { ok: false, error: "參觀模式無法使用建築師" };
      const te = ensureTownEngineDefaults(profile);
      if (te) te.activeDistrictId = did;
      const res = requestArchitectHint(profile, bldId, excludeKey);
      if (res?.ok) {
        saveProfile(profile).catch(() => {});
        renderHud();
        const nextSnap = getEnrichedDistrictSnapshot(profile, did, { readOnly: false });
        if (nextSnap) plaza?.refreshDistrict3DSnapshot?.(nextSnap);
      }
      return res;
    },
    onDistrictRotate: (did, key, yaw) => {
      if (isVisiting) return;
      const te = ensureTownEngineDefaults(profile);
      const cell = te?.districts?.[did]?.placed?.[key];
      if (cell) {
        cell.yaw = yaw;
        saveProfile(profile).catch(() => {});
      }
    },
    isEditorFree: false,
    isAdmin,
    isPlazaAdmin: isAdmin,
    forcePerfTier: profile.role === "admin" ? (localStorage.getItem("tt_admin_perf_tier") || "") : "",
    defaultPerfProfiles: townSettings?.perfProfiles || getCachedTownSettings()?.perfProfiles || null,
    propPriceMap,
    propRentMap: {},
    singleBuildTypes: Object.keys(BUILDING_RENT_MAP),
    playerSpeed: 8.8,
    timeOfDay: TIME_MODES[timeIdx],
    defaultSceneEdits,
    sceneEdits: isVisiting ? (visitTown.sceneEdits || null) : (profile.sceneEdits || null),
    isPaused: () => panelOpen || previewFullTownOn || (!isAnyModalClosed() && !guideActive && $("godzillaModal").classList.contains("hidden") && ($("riverRescueModal")?.classList.contains("hidden") ?? true) && ($("alienGuideDealDock")?.classList.contains("hidden") ?? true) && ($("principalExamDock")?.classList.contains("hidden") ?? true)),
    onSaveSceneEdits: (edits) => {
      if (isVisiting) return;
      profile.sceneEdits = edits;
      saveProfile(profile);
    },
    onSetDefaultScene: isAdmin ? async (edits) => {
      const resp = await fetch("/api/players", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "admin_set_plaza_default_scene", sceneEdits: edits }),
      });
      const json = await resp.json().catch(() => ({ ok: false }));
      if (!resp.ok || !json?.ok) throw new Error(json?.error || "設為預設場景失敗");
      const saved = json.plazaDefaultScene || edits;
      _defaultSceneCache = saved;
      if (json.settings) townSettings = json.settings;
      showToast("📌 已儲存為全站小鎮預設場景！", 3200);
      return saved;
    } : null,
    onRequestBuyProp: (type, def) => {
      if (isVisiting) return false;
      if (BUILDING_RENT_MAP[type] && countUserBusinessBuilding(type, profile) >= 1) {
        const nm = BUILDING_RENT_MAP[type].nameZh || def?.label || type;
        showToast(`🏠 每種營業建築限蓋 1 間，你已經有「${nm}」囉！`, 3000);
        return { ok: false, error: `每種營業建築限蓋 1 間，你已經有「${nm}」囉！` };
      }
      if (isAdmin) {
        showToast(`🛠️ 管理員免金幣擺放 ${def?.label || type}！可拖曳擺放，按「完成離開」返回`);
        return true;
      }
      const price = Number(propPriceMap[type] || 80);
      if ((profile.coins || 0) < price) {
        showToast(`🪙 金幣不夠喔！需要 ${price} 金幣（目前 ${profile.coins || 0}）`);
        return { ok: false, error: `金幣不夠買「${def?.label || type}」喔！` };
      }
      profile.coins -= price;
      saveProfile(profile);
      renderHud();
      showToast(`🏠 已購買 ${def?.label || type}（-${price} 🪙）！可拖曳擺放，按「完成離開」返回`);
      return true;
    },
    onOpenWardrobe: isVisiting ? null : openWardrobeModal,
    onGodzillaStart: isVisiting ? null : startGodzillaMinigame,
    onGodzillaTheaterState: isVisiting ? null : handleGodzillaTheaterState,
    onActiveEventState: isVisiting ? null : handleActiveEventState,
    onRiverFallStart: isVisiting ? null : startRiverRescue,
    onPrincipalQuizStart: isVisiting ? null : startPrincipalExam,
    onNightStateChange: (st) => syncNightLampBanner(st),
    onOpenAlienGuideDeal: isVisiting ? null : () => openAlienGuideDealDock("guide"),
  });

  if (plaza) {
    plaza.applyTimeOfDay?.(TIME_MODES[timeIdx]);
    if (items[0]?.isChampion) {
      plaza.teleportPlayerToZone?.("dais");
    } else {
      plaza.teleportPlayerToZone?.("plaza");
    }
    if (!isVisiting) plaza.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
    else plaza.setFarmPlotsVisual?.(visitTown.farmPlots || [null, null, null, null, null], getUnlockedPlots(visitTown));
    buildBuildingMarkers();
    sync3DSignpostsAndView({ silent: true });
    startProximityLoop();
    startMarkerProjectionLoop();
    startRandomPoseLoop();
    startBackgroundLoop();
    applySeasonalAtmosphere(true);
    if (!isVisiting && profile?.role === "student") {
      checkAndRunExamMode({
        profile,
        plaza,
        onComplete: (res) => {
          if (res && Array.isArray(res.answerLog)) profile.answerLog = res.answerLog;
          if (res && res.topicStats) profile.topicStats = res.topicStats;
          if (res && res.domainStats) profile.domainStats = res.domainStats;
          if (res && Number(res.xpGain) > 0) profile.xp = (profile.xp || 0) + Number(res.xpGain);
          renderHud();
          showToast(`🎉 測驗完成（${res?.score ?? 0} 分）！獲得 +${res?.xpGain || 0} XP，歡迎進入小鎮！`, 3600);
        },
      }).catch(() => {});
    }
  }
}

function updateVisitUi() {
  const isVisiting = Boolean(visitingPlayer);
  $("visitBanner")?.classList.toggle("hidden", !isVisiting);
  if (isVisiting) {
    syncVisitBannerText();
    if ($("visitTicketsLeft")) $("visitTicketsLeft").textContent = `🎫 剩 ${profile?.visitTickets || 0} 次`;
  }
  ["btnQuests", "btnHudQuests", "btnBag", "btnHudBag", "btnDecor", "btnWardrobe", "btnHudWardrobe", "btnOpenTownPlanner", "btnOpenTownPlannerMenu", "btnOpenWorldMapMenu", "btnOpenArenaMenu"].forEach((id) => {
    $(id)?.classList.toggle("hidden", isVisiting);
  });
  $("btnAdminPanelLink")?.classList.toggle("hidden", isVisiting || !isStaffRole(profile));
  $("adminTheaterRow")?.classList.toggle("hidden", isVisiting || !isStaffRole(profile));
  const layer = $("buildingMarkersLayer");
  if (layer) layer.classList.toggle("hidden", isVisiting);
}

function countUserBusinessBuilding(type, targetProfile = profile) {
  const added = targetProfile?.sceneEdits?.added;
  if (!Array.isArray(added) || !type) return 0;
  let n = 0;
  for (const prop of added) {
    if (!prop || !prop.type) continue;
    if (prop.adminOnly && targetProfile?.role !== "admin") continue;
    if (prop.type === type) n += 1;
  }
  return n;
}

function enforceSingleBusinessBuildingLimit(p) {
  const rawAdded = p?.sceneEdits?.added;
  const added = Array.isArray(rawAdded)
    ? rawAdded
    : (rawAdded && typeof rawAdded === "object" ? Object.values(rawAdded) : []);
  if (!added.length) return null;
  const priceMap = Object.fromEntries(DECOR_SHOP_ITEMS.map((d) => [d.type, d.price]));
  const seen = new Set();
  const kept = [];
  const removed = [];
  let refundCoins = 0;
  for (const prop of added) {
    if (!prop || typeof prop !== "object") continue;
    if (prop.adminOnly && p?.role !== "admin") { kept.push(prop); continue; }
    if (BUILDING_RENT_MAP[prop.type]) {
      if (seen.has(prop.type)) {
        removed.push(prop);
        refundCoins += Math.max(0, Number(priceMap[prop.type] || 0));
        if (prop.id && p.rentDaily) {
          if (p.rentDaily.counts) delete p.rentDaily.counts[prop.id];
          if (p.rentDaily.progress) delete p.rentDaily.progress[prop.id];
        }
        continue;
      }
      seen.add(prop.type);
    }
    kept.push(prop);
  }
  if (!removed.length) return null;
  p.sceneEdits = { ...p.sceneEdits, added: kept };
  p.coins = Math.max(0, Math.floor(Number(p.coins || 0))) + refundCoins;
  return {
    removedCount: removed.length,
    refundCoins,
    names: [...new Set(removed.map((r) => BUILDING_RENT_MAP[r.type]?.nameZh || r.type))],
  };
}

let visitTransitioning = false;
let trainTripTrickleTimer = 0;
let trainTripPctCur = 0;

function setTrainTripProgress(pct, subText = "") {
  trainTripPctCur = Math.max(0, Math.min(100, Math.round(pct)));
  if ($("trainTripBarFill")) $("trainTripBarFill").style.width = `${trainTripPctCur}%`;
  if ($("trainTripPct")) $("trainTripPct").textContent = `${trainTripPctCur}%`;
  if (subText && $("trainTripSub")) $("trainTripSub").textContent = subText;
}

const TRAIN_TRIP_META = {
  local:   { key: "local",   label: "區間車",   emoji: "🚃", variantId: "enoden",     hasSteam: false, speedCls: "is-local" },
  express: { key: "express", label: "自強號",   emoji: "🚄", variantId: "freight",    hasSteam: true,  speedCls: "is-express" },
  tour:    { key: "tour",    label: "觀光列車", emoji: "🚂", variantId: "steam",      hasSteam: true,  speedCls: "is-tour" },
  hsr:     { key: "hsr",     label: "高鐵",     emoji: "🚅", variantId: "shinkansen", hasSteam: false, speedCls: "is-hsr" },
};
const TICKET_ID_TO_TRAIN_KEY = {
  local_ticket: "local",
  express_ticket: "express",
  tour_ticket: "tour",
  hsr_ticket: "hsr",
};
const TRAIN_TYPE_ORDER = ["local", "express", "tour", "hsr"];

function getActiveTrainMeta() {
  let key = profile?.lastTrainType || "";
  if (!TRAIN_TRIP_META[key] && profile?.uid) {
    try { key = localStorage.getItem(`tt_train_type_${profile.uid}`) || ""; } catch {}
  }
  if (!TRAIN_TRIP_META[key]) {
    const curVariant = plaza?.getActiveTrainId?.();
    const byVar = Object.values(TRAIN_TRIP_META).find((m) => m.variantId === curVariant);
    key = byVar ? byVar.key : "tour";
  }
  return TRAIN_TRIP_META[key] || TRAIN_TRIP_META.tour;
}

function setActiveTrainType(key) {
  if (!TRAIN_TRIP_META[key]) return;
  if (profile) {
    profile.lastTrainType = key;
    try { localStorage.setItem(`tt_train_type_${profile.uid}`, key); } catch {}
  }
}

function formatTrainTripTitleHtml(destName, isReturn = false) {
  if (isReturn) return "返回自己的小鎮";
  return `前往 <span class="tt-train-dest">「${escapeHtml(destName || "同學")}」</span> 的小鎮`;
}

function showTrainTripOverlay(destName, subText = "🎫 檢票進站中…", isReturn = false) {
  const ov = $("trainTripOverlay");
  if (!ov) return;
  if (trainTripTrickleTimer) { clearInterval(trainTripTrickleTimer); trainTripTrickleTimer = 0; }
  const meta = getActiveTrainMeta();
  const stage = $("trainTripStage");
  if (stage) {
    stage.classList.remove("is-local", "is-express", "is-tour", "is-hsr");
    stage.classList.add(meta.speedCls);
  }
  $("trainTripSteam")?.classList.toggle("hidden", !meta.hasSteam);
  const spriteUrl = plaza?.captureTrainSprite?.(meta.variantId);
  const imgEl = $("trainTripImg");
  if (imgEl && spriteUrl) imgEl.src = spriteUrl;
  if ($("trainTripBadge")) $("trainTripBadge").textContent = `${meta.emoji} 搭乘${meta.label}`;
  if ($("trainTripTitle")) $("trainTripTitle").innerHTML = formatTrainTripTitleHtml(destName, isReturn);
  setTrainTripProgress(12, subText);
  ov.classList.remove("hidden", "is-fadeout");
  trainTripTrickleTimer = setInterval(() => {
    if (trainTripPctCur >= 88) return;
    const step = trainTripPctCur < 45 ? 7 : (trainTripPctCur < 72 ? 4 : 2);
    const next = Math.min(88, trainTripPctCur + step);
    const stageSub = next < 42
      ? "🎫 檢票進站中…"
      : (next < 72 ? "🌲 穿過紙雕森林與小河…" : "🚉 即將抵達小鎮月台…");
    setTrainTripProgress(next, stageSub);
  }, 180);
}

async function hideTrainTripOverlay(doneText = "✨ 到站囉！歡迎下車！") {
  const ov = $("trainTripOverlay");
  if (!ov) return;
  if (trainTripTrickleTimer) { clearInterval(trainTripTrickleTimer); trainTripTrickleTimer = 0; }
  setTrainTripProgress(100, doneText);
  await new Promise((r) => setTimeout(r, 260));
  ov.classList.add("is-fadeout");
  await new Promise((r) => setTimeout(r, 420));
  ov.classList.add("hidden");
  ov.classList.remove("is-fadeout");
}

function forceHideTrainTripOverlay() {
  if (trainTripTrickleTimer) { clearInterval(trainTripTrickleTimer); trainTripTrickleTimer = 0; }
  const ov = $("trainTripOverlay");
  if (ov) {
    ov.classList.add("hidden");
    ov.classList.remove("is-fadeout");
  }
}

async function enterVisitMode(targetUid, fallbackName = "同學", spendTicket = false) {
  if (!targetUid || !profile || targetUid === profile.uid || visitTransitioning) return;
  if (spendTicket && profile.role !== "admin") {
    if ((profile.visitTickets || 0) <= 0) {
      showToast("🚉 沒有車票喔！請先去「小鎮車站」買車票再搭車參訪！", 3000);
      return;
    }
  }
  visitTransitioning = true;
  closePlayerMenu();
  closeFieldPlotModal();
  if (panelOpen) closeTypingPanel();
  if (isTownPlannerOpen()) closeTownPlannerModal();
  const drawer = $("leaderboardListDrawer");
  if (drawer) {
    drawer.classList.add("hidden");
    $("btnLeaderboard")?.setAttribute("aria-expanded", "false");
  }
  const startedAt = Date.now();
  showTrainTripOverlay(fallbackName, "🎫 檢票進站中…", false);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  try {
    const town = await fetchPlayerTown(targetUid);
    if (!town) {
      forceHideTrainTripOverlay();
      showToast("目前無法讀取對方的小鎮資料喔", 2600);
      return;
    }
    if ($("trainTripTitle")) {
      $("trainTripTitle").innerHTML = formatTrainTripTitleHtml(town.displayName || fallbackName, false);
    }
    town.farmPlots = normalizeFarmPlots(town.farmPlots);
    town.unlockedPlots = normalizeUnlockedPlots(town.unlockedPlots, town.unlockedFarmPlots);
    town.unlockedFarmPlots = town.unlockedPlots.filter(Boolean).length;
    if (spendTicket && profile.role !== "admin") {
      profile.visitTickets = Math.max(0, (profile.visitTickets || 0) - 1);
      await saveProfile(profile);
      renderHud();
    }
    setTrainTripProgress(Math.max(trainTripPctCur, 52), "🌲 穿過紙雕森林與小河…");
    visitingPlayer = town;
    nearestZone = null;
    updateVisitUi();
    await mountTown(town);
    const remainMs = Math.max(0, 1050 - (Date.now() - startedAt));
    if (remainMs > 0) await new Promise((r) => setTimeout(r, remainMs));
    await hideTrainTripOverlay(`✨ 抵達「${town.displayName}」的小鎮囉！`);
    showToast(`👀 已抵達「${town.displayName}」的小鎮！走到農地可以幫忙種田喔（剩 ${profile.visitTickets || 0} 次參訪）`, 3600);
  } catch (err) {
    forceHideTrainTripOverlay();
    visitingPlayer = null;
    updateVisitUi();
    showToast(err?.message || "無法參觀對方小鎮", 2600);
  } finally {
    visitTransitioning = false;
  }
}

async function exitVisitMode() {
  if (!visitingPlayer || visitTransitioning) return;
  visitTransitioning = true;
  const startedAt = Date.now();
  try {
    closeFieldPlotModal();
    showTrainTripOverlay("", "🎫 準備發車回家囉…", true);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    visitingPlayer = null;
    updateVisitUi();
    if (profile && !isGuestProfile(profile)) {
      const fresh = await getCurrentSessionProfile().catch(() => null);
      if (fresh && fresh.uid === profile.uid && Number(fresh.updatedAt || 0) > Number(profile.updatedAt || 0)) {
        profile = ensureProfileDefaults(fresh);
        renderHud();
      }
    }
    setTrainTripProgress(Math.max(trainTripPctCur, 55), "🌲 沿著河岸駛回熟悉的小鎮…");
    await mountTown(null);
    refreshUnreadMailCount();
    const remainMs = Math.max(0, 950 - (Date.now() - startedAt));
    if (remainMs > 0) await new Promise((r) => setTimeout(r, remainMs));
    await hideTrainTripOverlay("🏠 回到自己的小鎮囉！");
    showToast("🏠 已搭車回到自己的小鎮！", 2400);
  } catch (err) {
    forceHideTrainTripOverlay();
    showToast(err?.message || "返回小鎮時發生錯誤", 2600);
  } finally {
    visitTransitioning = false;
  }
}

function updateUnreadMailBadges() {
  const tabBtn = $("tabDlgMailInbox");
  if (tabBtn) {
    tabBtn.textContent = unreadMailCount > 0 ? `📬 收件匣 (${unreadMailCount})` : "📬 收件匣";
  }
  const poMarker = markerEls.postoffice;
  if (poMarker) {
    let badge = poMarker.querySelector(".tt-bldg-mail-badge");
    if (unreadMailCount > 0) {
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "tt-bldg-mail-badge";
        poMarker.querySelector(".tt-bldg-avatar-wrap")?.appendChild(badge);
      }
      badge.textContent = unreadMailCount > 9 ? "9+" : String(unreadMailCount);
    } else if (badge) {
      badge.remove();
    }
  }
}

async function refreshUnreadMailCount() {
  if (!profile || visitingPlayer || isGuestProfile(profile)) return;
  const res = await fetchInbox();
  unreadMailCount = Number(res.unreadCount || 0);
  updateUnreadMailBadges();
}

function buildBuildingMarkers() {
  const layer = $("buildingMarkersLayer");
  if (!layer) return;
  layer.innerHTML = "";
  markerEls = {};
  for (const lm of TOWN_LANDMARKS) {
    const el = document.createElement("div");
    el.className = "tt-bldg-marker";
    const avatarHtml = lm.portrait?.type === "live"
      ? `<div class="tt-anim-viewport pose-idle"><img class="tt-anim-strip" src="${lm.portrait.sheet}" alt="${escapeHtml(lm.npcNameZh)}" /></div>`
      : `<div class="tt-grid-sprite pose-idle" style="background-image:url('${lm.portrait.sheet}');"></div>`;
    el.innerHTML = `
      <div class="tt-bldg-prompt hidden">${escapeHtml(lm.nameZh)} · ${isTouchDevice ? "點我進去" : "Enter 互動"}</div>
      <div class="tt-bldg-avatar-wrap">
        <div class="tt-bldg-avatar">${avatarHtml}</div>
        <span class="tt-bldg-ico-tag" aria-hidden="true">${lm.icon}</span>
      </div>
    `;
    el.querySelector(".tt-bldg-prompt")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!visitingPlayer && !panelOpen) openLandmarkInteraction(lm);
    });
    layer.appendChild(el);
    markerEls[lm.key] = el;
  }
  updateUnreadMailBadges();
}

function startRandomPoseLoop() {
  if (poseTimer) clearInterval(poseTimer);
  poseTimer = setInterval(() => {
    // 建築上方店主頭像隨機切換動作
    for (const lm of TOWN_LANDMARKS) {
      const el = markerEls[lm.key];
      if (!el) continue;
      if (Math.random() < 0.45) {
        const vp = el.querySelector(".tt-anim-viewport, .tt-grid-sprite");
        if (vp) {
          const next = POSES[Math.floor(Math.random() * POSES.length)];
          vp.classList.remove("pose-idle", "pose-happy", "pose-think", "pose-sleep");
          vp.classList.add(`pose-${next}`);
        }
      }
    }
    // 店內對話框立繪隨機切換動作
    if (panelOpen && activeLandmark) {
      const next = POSES[Math.floor(Math.random() * POSES.length)];
      renderPortrait(activeLandmark, next);
    }
  }, 3600);
}

function startMarkerProjectionLoop() {
  if (markerRaf) cancelAnimationFrame(markerRaf);
  const tick = (nowTs = 0) => {
    markerRaf = requestAnimationFrame(tick);
    if (nowTs - lastMarkerProjAt < 30) return;
    lastMarkerProjAt = nowTs;
    if (!plaza || !plaza.projectWorldToScreen) return;
    const hideAll = !isAnyModalClosed();
    const hideMainMarkers = hideAll || active3DWorldView !== "plaza";
    for (const lm of TOWN_LANDMARKS) {
      const el = markerEls[lm.key];
      if (!el) continue;
      const isNearNow = Boolean(nearestZone && nearestZone.key === lm.key);
      const isActiveShop = Boolean(panelOpen && activeLandmark && activeLandmark.key === lm.key);
      if (el._active !== isActiveShop) {
        el.classList.toggle("is-active-shop", isActiveShop);
        el._active = isActiveShop;
      }
      if (hideMainMarkers || (!isNearNow && !isActiveShop)) {
        if (el._vis !== 0) { el.style.opacity = "0"; el._vis = 0; }
        continue;
      }
      // 依各棟建築個別偏移，讓每個店主都精準貼在自己的店旁邊不跑位
      const liveLm = plaza.getLandmarkWorldPos?.(lm.key);
      const baseX = liveLm && Number.isFinite(liveLm.x) ? liveLm.x : lm.coords.x;
      const baseZ = liveLm && Number.isFinite(liveLm.z) ? liveLm.z : lm.coords.z;
      const ox = lm.coords.dx ?? 3.8;
      const oy = lm.coords.dy ?? 0;
      const p = plaza.projectWorldToScreen(baseX + ox, Math.max(3.6, (lm.coords.roofY || 6.2) - 1.2 + oy), baseZ);
      if (!p.visible || p.x < -80 || p.x > window.innerWidth + 80 || p.y < -80 || p.y > window.innerHeight + 80) {
        if (el._vis !== 0) { el.style.opacity = "0"; el._vis = 0; }
        continue;
      }
      if (el._vis !== 1) { el.style.opacity = "1"; el._vis = 1; }
      const rx = Math.max(88, Math.min(window.innerWidth - 88, Math.round(p.x)));
      const ry = Math.max(122, Math.min(window.innerHeight - 16, Math.round(p.y)));
      const posKey = `${rx},${ry}`;
      if (el._posKey !== posKey) {
        el._posKey = posKey;
        el.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -100%)`;
      }
      const isNear = Boolean(!panelOpen && nearestZone && nearestZone.key === lm.key);
      if (el._near !== isNear) {
        el._near = isNear;
        el.classList.toggle("is-near", isNear);
        const pr = el.querySelector(".tt-bldg-prompt");
        if (pr) pr.classList.toggle("hidden", !isNear);
      }
    }
    // Floating prompt directly above whichever of the 5 real 3D farmland beds player walks near!
    if (!farmMarkerEl) {
      farmMarkerEl = document.createElement("div");
      farmMarkerEl.id = "farmProximityMarker";
      farmMarkerEl.className = "tt-farm-marker hidden";
      farmMarkerEl.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!panelOpen && nearestFarmPlot) openFieldPlotModal(nearestFarmPlot.idx);
      });
      document.body.appendChild(farmMarkerEl);
    }
    const showFarmPrompt = Boolean(!hideMainMarkers && !panelOpen && nearestFarmPlot && !nearestZone);
    if (!showFarmPrompt) {
      farmMarkerEl.classList.add("hidden");
    } else {
      const fp = nearestFarmPlot;
      const p3 = plaza.projectWorldToScreen(fp.x, 1.9, fp.z);
      if (!p3.visible) {
        farmMarkerEl.classList.add("hidden");
      } else {
        const actWord = isTouchDevice ? "點我" : "Enter ";
        const isVisitFarm = Boolean(visitingPlayer);
        const farmTarget = isVisitFarm ? visitingPlayer : profile;
        const unlocked = getUnlockedPlots(farmTarget)[fp.idx];
        const slot = farmTarget?.farmPlots?.[fp.idx];
        let txt = isVisitFarm ? `🔒 ${fp.label} · 同學尚未開墾` : `🔒 ${fp.label} · ${actWord}購買`;
        let isReady = false;
        if (unlocked) {
          if (!slot) {
            txt = isVisitFarm ? `🌱 幫同學種植 · ${actWord}放種子` : `🟫 ${fp.label} · ${actWord}種植`;
          } else {
            const info = getCropGrowthInfo(slot);
            if (info.ready) {
              txt = isVisitFarm
                ? `✨ ${info.crop?.nameZh || "作物"} 已成熟（留給主人收成）`
                : `✨ ${info.crop?.nameZh || "作物"} 成熟 · ${actWord}收成`;
              isReady = true;
            } else {
              txt = isVisitFarm
                ? `${info.crop?.emoji || "🌱"} 幫照顧 ${info.pct}% · ${actWord}打字催熟`
                : `${info.crop?.emoji || "🌱"} ${info.pct}% · ${actWord}打字催熟`;
            }
          }
        }
        const nextHtml = `<span class="tt-farm-marker-pill">${escapeHtml(txt)}</span>`;
        if (farmMarkerEl._lastHtml !== nextHtml) {
          farmMarkerEl.innerHTML = nextHtml;
          farmMarkerEl._lastHtml = nextHtml;
        }
        if (farmMarkerEl._lastReady !== isReady) {
          farmMarkerEl.classList.toggle("is-ready", isReady);
          farmMarkerEl._lastReady = isReady;
        }
        farmMarkerEl.classList.remove("hidden");
        const safeFx = Math.max(115, Math.min(window.innerWidth - 115, Math.round(p3.x)));
        const safeFy = Math.max(112, Math.min(window.innerHeight - 18, Math.round(p3.y)));
        const fKey = `${safeFx},${safeFy}`;
        if (farmMarkerEl._posKey !== fKey) {
          farmMarkerEl._posKey = fKey;
          farmMarkerEl.style.transform = `translate3d(${safeFx}px, ${safeFy}px, 0) translate(-50%, -100%)`;
        }
      }
    }

    // Floating rent prompt above any player-built building (cart/house/teahouse/cafe/observatory/church)
    if (!rentMarkerEl) {
      rentMarkerEl = document.createElement("div");
      rentMarkerEl.id = "rentProximityMarker";
      rentMarkerEl.className = "tt-farm-marker hidden";
      rentMarkerEl.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!visitingPlayer && !panelOpen && nearestRentProp) openRentModal(nearestRentProp);
      });
      document.body.appendChild(rentMarkerEl);
    }
    const showRentPrompt = Boolean(!hideMainMarkers && !panelOpen && !visitingPlayer && nearestRentProp && !nearestZone && !nearestFarmPlot);
    if (!showRentPrompt) {
      rentMarkerEl.classList.add("hidden");
    } else {
      const rp = nearestRentProp;
      const info = getBuildingRentInfo(rp);
      const pr = plaza.projectWorldToScreen(rp.x, 4.4, rp.z);
      if (!pr.visible || !info) {
        rentMarkerEl.classList.add("hidden");
      } else {
        const actWord = isTouchDevice ? "點我" : "Enter ";
        const tierShort = info.isAdmin ? "測試" : info.tier === "full" ? "滿額" : info.tier === "half" ? "半額" : "鼓勵";
        const txt = info.stepDone > 0
          ? `${info.emoji} ${info.nameZh} ${info.stepDone}/${info.steps} · ${actWord}繼續巡店`
          : `🌿 ${info.nameZh}（巡店採集 +2 原料）· ${actWord}巡店`;
        const nextHtml = `<span class="tt-farm-marker-pill">${escapeHtml(txt)}</span>`;
        if (rentMarkerEl._lastHtml !== nextHtml) {
          rentMarkerEl.innerHTML = nextHtml;
          rentMarkerEl._lastHtml = nextHtml;
        }
        const isReadyRent = Boolean(info.tier === "full" || info.stepDone > 0);
        if (rentMarkerEl._lastReady !== isReadyRent) {
          rentMarkerEl.classList.toggle("is-ready", isReadyRent);
          rentMarkerEl._lastReady = isReadyRent;
        }
        rentMarkerEl.classList.remove("hidden");
        const safeRx = Math.max(115, Math.min(window.innerWidth - 115, Math.round(pr.x)));
        const safeRy = Math.max(112, Math.min(window.innerHeight - 18, Math.round(pr.y)));
        const rKey = `${safeRx},${safeRy}`;
        if (rentMarkerEl._posKey !== rKey) {
          rentMarkerEl._posKey = rKey;
          rentMarkerEl.style.transform = `translate3d(${safeRx}px, ${safeRy}px, 0) translate(-50%, -100%)`;
        }
      }
    }
  };
  tick();
}

function syncTouchControls() {
  const wrap = $("touchControls");
  if (!wrap) return;
  const inGame = Boolean(profile && !$("topHud")?.classList.contains("hidden"));
  const editing = Boolean(document.querySelector(".plaza-stage.is-editing"));
  const lbOpen = Boolean($("leaderboardListDrawer") && !$("leaderboardListDrawer").classList.contains("hidden"));
  const showJoy = isTouchDevice && inGame && !panelOpen && !previewFullTownOn && !lbOpen && isAnyModalClosed() && !editing;
  wrap.classList.toggle("hidden", !showJoy);
  if (!showJoy) {
    if (joyPointerId !== null || joyMoveX !== 0 || joyMoveZ !== 0) {
      joyPointerId = null;
      joyMoveX = 0;
      joyMoveZ = 0;
      const thumb = $("touchJoystickThumb");
      if (thumb) thumb.style.transform = "translate3d(0, 0, 0)";
      $("touchJoystick")?.classList.remove("is-active");
      plaza?.setPlayerMoveInput?.(0, 0);
    }
    return;
  }
  const btn = $("touchActionBtn");
  const ico = $("touchActionIcon");
  const txt = $("touchActionText");
  if (!btn || !ico || !txt) return;
  if (active3DWorldView !== "plaza" && nearestDistrictTile) {
    ico.textContent = visitingPlayer ? "👀" : "🏗️";
    txt.textContent = visitingPlayer ? "查看" : "規劃";
    btn.classList.remove("hidden", "is-ready");
    return;
  }
  if (visitingPlayer) {
    if (nearestFarmPlot) {
      const unlocked = getUnlockedPlots(visitingPlayer)[nearestFarmPlot.idx];
      const slot = visitingPlayer.farmPlots?.[nearestFarmPlot.idx];
      let ready = false;
      if (!unlocked) {
        ico.textContent = "🔒";
        txt.textContent = "未開墾";
      } else if (!slot) {
        ico.textContent = "🌱";
        txt.textContent = "幫種植";
      } else {
        const info = getCropGrowthInfo(slot);
        if (info.ready) {
          ico.textContent = "✨";
          txt.textContent = "已成熟";
          ready = true;
        } else {
          ico.textContent = info.crop?.emoji || "🌿";
          txt.textContent = "幫照顧";
        }
      }
      btn.classList.remove("hidden");
      btn.classList.toggle("is-ready", ready);
      return;
    }
    btn.classList.add("hidden");
    return;
  }
  if (nearestZone) {
    ico.textContent = nearestZone.icon || "🚪";
    txt.textContent = "進去";
    btn.classList.remove("hidden", "is-ready");
  } else if (nearestFarmPlot) {
    const slot = profile?.farmPlots?.[nearestFarmPlot.idx];
    let ready = false;
    if (!isPlotUnlocked(nearestFarmPlot.idx)) {
      ico.textContent = "🔒";
      txt.textContent = "買農地";
    } else if (!slot) {
      ico.textContent = "🌱";
      txt.textContent = "種植";
    } else {
      const info = getCropGrowthInfo(slot);
      if (info.ready) {
        ico.textContent = "✨";
        txt.textContent = "收成";
        ready = true;
      } else {
        ico.textContent = info.crop?.emoji || "🌿";
        txt.textContent = "催熟";
      }
    }
    btn.classList.remove("hidden");
    btn.classList.toggle("is-ready", ready);
  } else if (nearestRentProp) {
    const info = getBuildingRentInfo(nearestRentProp);
    ico.textContent = info?.stepDone > 0 ? (info?.emoji || "🏪") : "💰";
    txt.textContent = info?.stepDone > 0 ? `巡店 ${info.stepDone}/${info.steps}` : "巡店";
    btn.classList.remove("hidden");
    btn.classList.toggle("is-ready", Boolean(info && (info.tier === "full" || info.stepDone > 0)));
  } else {
    btn.classList.add("hidden");
  }
}

const _rentTermBags = {};

function ensureRentDailyState(p) {
  const today = getTodayDateKey();
  if (!p) return { date: today, counts: {}, progress: {} };
  if (!p.rentDaily || typeof p.rentDaily !== "object" || p.rentDaily.date !== today) {
    p.rentDaily = { date: today, counts: {}, progress: {} };
  }
  if (!p.rentDaily.counts || typeof p.rentDaily.counts !== "object") p.rentDaily.counts = {};
  if (!p.rentDaily.progress || typeof p.rentDaily.progress !== "object") p.rentDaily.progress = {};
  return p.rentDaily;
}

function getRentTierMeta(doneToday, isAdmin) {
  const tiers = Array.isArray(RENT_DIMINISH_TIERS) && RENT_DIMINISH_TIERS.length
    ? RENT_DIMINISH_TIERS
    : [
        { tier: "full", rentMult: 1.0, xpMult: 1.0, minCoins: 0, minXp: 0, label: "滿額 100%" },
        { tier: "half", rentMult: 0.5, xpMult: 1.0, minCoins: 0, minXp: 0, label: "半額 50%" },
        { tier: "low", rentMult: 0.15, xpMult: 0.5, minCoins: 4, minXp: 5, label: "鼓勵獎" },
      ];
  if (isAdmin) return { ...tiers[0], label: "管理員不遞減" };
  const idx = Math.max(0, Math.min(tiers.length - 1, Math.floor(Number(doneToday) || 0)));
  return tiers[idx];
}

function computeRentReward(meta, tierMeta, enHits, steps) {
  const safeSteps = Math.max(1, Number(steps || meta?.steps || 3));
  const enRatio = Math.max(0, Math.min(1, Number(enHits || 0) / safeSteps));
  const enMult = 1 + 0.2 * enRatio;
  const rawCoins = Math.round((meta?.rent || 16) * (tierMeta?.rentMult ?? 1));
  const rawXp = Math.round((meta?.xp || 6) * (tierMeta?.xpMult ?? 1));
  const baseCoins = Math.max(Number(tierMeta?.minCoins || 0), rawCoins);
  const baseXp = Math.max(Number(tierMeta?.minXp || 0), rawXp);
  return {
    coins: Math.round(baseCoins * enMult),
    xp: Math.round(baseXp * enMult),
    baseCoins,
    baseXp,
    enHits: Number(enHits || 0),
    enMult,
  };
}

function pickRentTaskTerm(type, lang, prevTerm = "") {
  const map = lang === "en" ? RENT_TASK_TERMS_EN : RENT_TASK_TERMS;
  const fallback = lang === "en" ? RENT_TYPING_SENTENCES_EN : ["整理店面", "微笑結帳", "擦亮桌椅", "歡迎光臨"];
  const src = Array.isArray(map?.[type]) && map[type].length ? map[type] : fallback;
  const bagKey = `${type}:${lang}`;
  if (!Array.isArray(_rentTermBags[bagKey]) || _rentTermBags[bagKey].length === 0) {
    const arr = src.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.length > 1 && prevTerm && arr[arr.length - 1] === prevTerm) {
      [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
    }
    _rentTermBags[bagKey] = arr;
  }
  return _rentTermBags[bagKey].pop() || src[0] || "整理店面";
}

function getBuildingRentInfo(prop) {
  if (!prop) return null;
  const meta = BUILDING_RENT_MAP[prop.type];
  if (!meta) return null;
  const rd = ensureRentDailyState(profile);
  const isAdmin = profile?.role === "admin";
  const doneToday = Math.max(0, Math.floor(Number(rd.counts?.[prop.id] || 0)));
  const steps = Math.max(1, Number(meta.steps || 3));
  const prog = rd.progress?.[prop.id] || null;
  const stepDone = Math.max(0, Math.min(steps - 1, Math.floor(Number(prog?.done || 0))));
  const enHits = Math.max(0, Math.min(steps, Math.floor(Number(prog?.enHits || 0))));
  const tierMeta = getRentTierMeta(doneToday, isAdmin);
  const est = computeRentReward(meta, tierMeta, enHits, steps);
  const pct = Math.round((stepDone / steps) * 100);
  return {
    ...meta,
    isAdmin,
    doneToday,
    roundNum: doneToday + 1,
    steps,
    stepDone,
    enHits,
    pct,
    tier: tierMeta.tier,
    tierLabel: tierMeta.label,
    tierMeta,
    estCoins: est.coins,
    estXp: est.xp,
    baseCoins: est.baseCoins,
    baseXp: est.baseXp,
    ready: true,
    prog,
  };
}

const _studyVocabBags = {};
function pickStudyVocabItem(lang = "zh", prevTerm = "") {
  const grade = Math.max(3, Math.min(6, Number(getEffectiveGrade(profile) || 3)));
  const gKey = String(grade);
  const useEn = lang === "en";
  const bagKey = `${gKey}:${useEn ? "en" : "zh"}`;
  if (!Array.isArray(_studyVocabBags[bagKey]) || _studyVocabBags[bagKey].length === 0) {
    const map = new Map();
    const pushItem = (term, explain) => {
      const t = String(term || "").trim();
      const ex = String(explain || "").trim();
      if (!t || !ex) return;
      const k = t.toLowerCase();
      if (!map.has(k)) map.set(k, { term: t, explain: ex, lang: useEn ? "en" : "zh" });
    };
    const primary = useEn ? STUDY_EN_BY_GRADE?.[gKey] : STUDY_ZH_BY_GRADE?.[gKey];
    if (Array.isArray(primary)) primary.forEach((it) => pushItem(it?.term, it?.explain));
    if (useEn) {
      const extraEn = PRINCIPAL_EN_WORDS_BY_GRADE?.[gKey];
      if (Array.isArray(extraEn)) extraEn.forEach((it) => pushItem(it?.word, it?.zh ? `${it.zh}（課本單字）` : ""));
    } else {
      const extraZh = PRINCIPAL_IDIOM_PUNISHMENTS_BY_GRADE?.[gKey];
      if (Array.isArray(extraZh)) extraZh.forEach((it) => pushItem(it?.idiom, it?.meaning));
    }
    const arr = Array.from(map.values());
    if (!arr.length) {
      return useEn
        ? { term: "take care of", explain: "照顧、照料（高頻片語）", lang: "en" }
        : { term: "專心致志", explain: "全心全意集中精神做好一件事。", lang: "zh" };
    }
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.length > 1 && prevTerm && arr[arr.length - 1].term === prevTerm) {
      [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
    }
    _studyVocabBags[bagKey] = arr;
  }
  return _studyVocabBags[bagKey].pop();
}

function ensureActiveRentPrompt(prop) {
  if (!prop || !profile) return { lang: "zh", term: "專心致志", explain: "全心全意集中精神做好一件事。" };
  const rd = ensureRentDailyState(profile);
  let prog = rd.progress[prop.id];
  if (!prog || typeof prog !== "object") {
    prog = { done: 0, enHits: 0, term: "", explain: "", lang: "zh" };
    rd.progress[prop.id] = prog;
  }
  if (!prog.term || !prog.explain) {
    const lang = rollLangByGrade();
    const item = pickStudyVocabItem(lang, prog.term || "");
    prog.lang = item.lang;
    prog.term = item.term;
    prog.explain = item.explain;
  }
  rentGoalLang = prog.lang === "en" ? "en" : "zh";
  rentGoalSentence = prog.term;
  rentGoalExplain = prog.explain || "";
  return prog;
}

function resolveRentPropByPos(px, pz) {
  const added = profile?.sceneEdits?.added;
  if (!Array.isArray(added) || !added.length) return null;
  const typeCount = {};
  const eligible = [];
  for (const prop of added) {
    if (!prop || !prop.id || !BUILDING_RENT_MAP[prop.type]) continue;
    if (prop.adminOnly && profile?.role !== "admin") continue;
    typeCount[prop.type] = (typeCount[prop.type] || 0) + 1;
    if (typeCount[prop.type] <= (RENT_MAX_PER_TYPE || 2)) eligible.push(prop);
  }
  let best = null;
  for (const prop of eligible) {
    const dist = Math.hypot(px - Number(prop.x || 0), pz - Number(prop.z || 0));
    if (dist <= 6.2 && (!best || dist < best.dist)) {
      best = { prop, dist };
    }
  }
  return best ? best.prop : null;
}

const SHOP_BACKDROP_MAP = {
  townhall: "assets/shop_backdrops/townhall.webp",
  bakery: "assets/shop_backdrops/bakery.webp",
  bookshop: "assets/shop_backdrops/bookshop.webp",
  market: "assets/shop_backdrops/market.webp",
  postoffice: "assets/shop_backdrops/postoffice.webp",
  gazebo: "assets/shop_backdrops/gazebo.webp",
  fountain: "assets/shop_backdrops/fountain.webp",
  farm: "assets/shop_backdrops/farm.webp",
  station: "assets/shop_backdrops/station.webp",
  theater: "assets/shop_backdrops/theater.webp",
  field_farm: "assets/shop_backdrops/field_farm.webp",
  house: "assets/shop_backdrops/house.webp",
  cafe: "assets/shop_backdrops/cafe.webp",
  teahouse: "assets/shop_backdrops/teahouse.webp",
  observatory: "assets/shop_backdrops/observatory.webp",
  church: "assets/shop_backdrops/church.webp",
  cart: "assets/shop_backdrops/market.webp",
};
const OUTDOOR_BACKDROP_KEYS = new Set(["market", "gazebo", "fountain", "field_farm"]);
const INDOOR_NIGHT_KEYS = new Set([
  "townhall", "bakery", "bookshop", "postoffice", "farm", "station",
  "theater", "house", "cafe", "teahouse", "observatory", "church",
]);
const SHOP_BACKDROP_AVAILABLE_VARIANTS = new Set([
  "townhall_night", "bakery_night", "bookshop_night", "postoffice_night",
  "farm_night", "station_night", "theater_night", "house_night",
  "cafe_night", "teahouse_night", "observatory_night", "church_night",
  "market_night", "market_rain", "market_snow",
  "gazebo_night", "gazebo_rain", "gazebo_snow",
  "fountain_night", "fountain_rain", "fountain_snow",
  "field_farm_night", "field_farm_rain", "field_farm_snow",
]);
function resolveShopBackdropUrl(key = "") {
  const baseKey = key === "cart" ? "market" : key;
  const baseUrl = SHOP_BACKDROP_MAP[baseKey] || "";
  if (!baseUrl) return "";
  const isNight = Boolean(lastNightState?.isNight);
  const season = getCurrentSeason();
  const activeSkin = getTownActiveSkinForCurrentView();
  const weather = getEffectiveWeather(season?.id, activeSkin);
  let variantKey = "";
  if (OUTDOOR_BACKDROP_KEYS.has(baseKey)) {
    if (weather === "snow") variantKey = `${baseKey}_snow`;
    else if (weather === "rain") variantKey = `${baseKey}_rain`;
    else if (isNight) variantKey = `${baseKey}_night`;
  } else if (INDOOR_NIGHT_KEYS.has(baseKey) && isNight) {
    variantKey = `${baseKey}_night`;
  }
  if (variantKey && SHOP_BACKDROP_AVAILABLE_VARIANTS.has(variantKey)) {
    return `assets/shop_backdrops/${variantKey}.webp`;
  }
  return baseUrl;
}
const _preloadedBackdropUrls = new Set();
function preloadShopBackdropsForCurrentMood() {
  const keys = ["townhall", "bakery", "bookshop", "market", "postoffice", "gazebo", "fountain", "farm", "station", "theater", "field_farm"];
  keys.forEach((k) => {
    const url = resolveShopBackdropUrl(k);
    if (!url || _preloadedBackdropUrls.has(url)) return;
    _preloadedBackdropUrls.add(url);
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  });
}
function setShopBodyClass(active, key = "") {
  const isOutdoor = active && OUTDOOR_BACKDROP_KEYS.has(key === "cart" ? "market" : key);
  document.body.classList.toggle("is-in-shop", Boolean(active));
  document.body.classList.toggle("is-in-outdoor-shop", Boolean(isOutdoor));
}
function applySceneBackdrop(el, key = "") {
  if (!el) return;
  const url = resolveShopBackdropUrl(key);
  if (url) {
    el.style.backgroundImage = `url("${url}")`;
    el.classList.add("has-scene-bg");
  } else {
    el.style.backgroundImage = "";
    el.classList.remove("has-scene-bg");
  }
  if (el === $("rpgDimBackdrop") && !el.classList.contains("hidden")) {
    // Live-synced by refreshOpenSceneBackdrops
  }
}
function refreshOpenSceneBackdrops() {
  if (panelOpen && activeLandmark?.key && !$("rpgDimBackdrop")?.classList.contains("hidden")) {
    applySceneBackdrop($("rpgDimBackdrop"), activeLandmark.key);
  }
  if (activeFieldPlotIdx >= 0 && !$("fieldPlotModal")?.classList.contains("hidden")) {
    applySceneBackdrop($("fieldPlotModal"), "field_farm");
  }
  if (activeRentProp?.type && !$("rentModal")?.classList.contains("hidden")) {
    applySceneBackdrop($("rentModal"), activeRentProp.type);
  }
}

function closeRentModal() {
  activeRentProp = null;
  if (rentTickTimer) { clearInterval(rentTickTimer); rentTickTimer = 0; }
  const m = $("rentModal");
  applySceneBackdrop(m, "");
  setShopBodyClass(false);
  m?.classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
}

function renderRentModal() {
  if (!activeRentProp) return;
  const info = getBuildingRentInfo(activeRentProp);
  const prog = ensureActiveRentPrompt(activeRentProp);
  const titleEl = $("rentModalTitle");
  const bodyEl = $("rentModalBody");
  const wrapEl = $("rentTypingWrap");
  const inputEl = $("rentTypingInput");
  const btnEl = $("btnSubmitRent");
  if (!info || !bodyEl) return;
  if (titleEl) titleEl.textContent = `${info.emoji} ${info.nameZh}巡店採集`;
  wrapEl?.classList.remove("hidden");
  const isFinalStep = info.stepDone + 1 >= info.steps;
  const tierColor = "#246f53";
  const roundTag = `舊 3D 建築巡店（稅收請至知識城鎮）`;
  const enHint = rentGoalLang === "en" ? " · 🇬🇧 英文練習" : "";
  bodyEl.innerHTML = `
    <div class="tt-field-status">
      <span style="color:${tierColor}; font-weight:800;">${escapeHtml(roundTag)}</span>
      <span style="color:#3d7a6e; font-weight:700;">進度 ${info.stepDone}/${info.steps}（${info.pct}%）</span>
    </div>
    <div class="tt-field-bar"><div class="tt-field-fill" style="width:${info.pct}%;"></div></div>
    <div class="tt-field-status" style="margin-top:2px; font-size:0.9rem;">
      <span>完成獎勵${escapeHtml(enHint)}</span>
      <span style="color:${tierColor}; font-weight:800;">🌿 +2 學科原料 · +12 XP</span>
    </div>
    <div class="tt-field-goal${rentGoalLang === "en" ? " is-en-typing" : ""}">${escapeHtml(prog.term)}</div>
    ${prog.explain ? `<div class="tt-field-explain">📖 <strong>解釋：</strong>${escapeHtml(prog.explain)}</div>` : ""}
    <p class="muted" style="margin:2px 0 0; font-size:0.8rem;">完成巡店可採集 2 份學科原料，再到「🏗️ 知識城鎮」建造產線自動收金幣稅收！</p>
  `;
  if (inputEl) inputEl.placeholder = `打出「${prog.term}」推進巡店…`;
  if (btnEl) btnEl.textContent = isFinalStep ? "領取原料" : "推進";
}

function openRentModal(prop) {
  if (!prop || !profile || visitingPlayer) return;
  if (previewFullTownOn) { showToast("🌄 欣賞模式僅供瀏覽喔，按「↩ 結束欣賞」就能巡店採原料！"); return; }
  activeRentProp = prop;
  ensureActiveRentPrompt(prop);
  const fb = $("rentModalFeedback");
  if (fb) { fb.textContent = ""; fb.classList.remove("is-err"); }
  if ($("rentTypingInput")) $("rentTypingInput").value = "";
  renderRentModal();
  applySceneBackdrop($("rentModal"), prop?.type || "house");
  setShopBodyClass(true, prop?.type || "house");
  $("rentModal")?.classList.remove("hidden");
  plaza?.setPlayerMoveLock?.(true);
  if (rentTickTimer) { clearInterval(rentTickTimer); rentTickTimer = 0; }
  if (!isTouchDevice) setTimeout(() => $("rentTypingInput")?.focus(), 40);
}

async function handleRentTypingSubmit(rawValue) {
  if (!activeRentProp || !profile) return;
  const val = String(rawValue || "").trim();
  const fb = $("rentModalFeedback");
  const info = getBuildingRentInfo(activeRentProp);
  const prog = ensureActiveRentPrompt(activeRentProp);
  if (!info || !val) return;
  if (normalizeText(val, { loose: true, lang: rentGoalLang }) !== normalizeText(prog.term, { loose: true, lang: rentGoalLang })) {
    if (fb) {
      fb.textContent = "差一點點喔！對照上面的字詞再檢查一次吧～";
      fb.classList.add("is-err");
    }
    return;
  }

  const rd = ensureRentDailyState(profile);
  const prevTerm = prog.term;
  const wasEn = rentGoalLang === "en";
  const nextDone = info.stepDone + 1;
  const nextEnHits = info.enHits + (wasEn ? 1 : 0);

  if (nextDone < info.steps) {
    const nextLang = rollLangByGrade();
    const nextItem = pickStudyVocabItem(nextLang, prevTerm);
    rd.progress[activeRentProp.id] = {
      done: nextDone,
      enHits: nextEnHits,
      lang: nextItem.lang,
      term: nextItem.term,
      explain: nextItem.explain,
    };
    const nextPct = Math.round((nextDone / info.steps) * 100);
    await saveProfile(profile);
    townAudio.playSfx("hit");
    if ($("rentTypingInput")) $("rentTypingInput").value = "";
    if (fb) {
      fb.textContent = `✅ 巡店進度 ${nextDone}/${info.steps}（${nextPct}%）！再打 ${info.steps - nextDone} 詞就領取原料～`;
      fb.classList.remove("is-err");
    }
    renderRentModal();
    if (!isTouchDevice) setTimeout(() => $("rentTypingInput")?.focus(), 20);
    return;
  }

  // 完成本輪巡店：舊 3D 建築不再直接發放大量租金，改為採集一階學科原料＋引導至「知識城鎮」收稅！
  rd.counts[activeRentProp.id] = info.doneToday + 1;
  delete rd.progress[activeRentProp.id];
  if (!profile.rentCollectedAt || typeof profile.rentCollectedAt !== "object") profile.rentCollectedAt = {};
  profile.rentCollectedAt[activeRentProp.id] = Date.now();
  const matGrant = grantTier1RawMaterial(profile, 2);
  const xpGain = 12;
  profile.xp = (profile.xp || 0) + xpGain;
  await saveProfile(profile);
  renderHud();
  if ($("rentTypingInput")) $("rentTypingInput").value = "";
  if (fb) {
    fb.textContent = `🌿 巡店完成！獲得「${matGrant.name}」+${matGrant.amount}、+${xpGain} XP（金幣稅收請至「🏗️ 知識城鎮」建造產線自動結算！）`;
    fb.classList.remove("is-err");
  }
  townAudio.playSfx("coin");
  showToast(`🌿 ${info.nameZh}巡店採集「${matGrant.name}」+${matGrant.amount}、+${xpGain} XP！`, 3000);
  plaza?.triggerPlayerEmote?.("cheer_jump", 1.0);
  renderRentModal();
  if (!isTouchDevice) setTimeout(() => $("rentTypingInput")?.focus(), 20);
}

// 嚴格依玩家真實座標與預設佈局建築位置判斷（走到哪一棟門口才出現！）
function updateProximity() {
  if (!plaza || panelOpen || previewFullTownOn || isPlazaEditing()) {
    nearestZone = null;
    nearestFarmPlot = null;
    nearestRentProp = null;
    nearestDistrictTile = null;
    syncTouchControls();
    return;
  }
  const pos = plaza.getPlayerPos?.();

  if (active3DWorldView !== "plaza") {
    nearestZone = null;
    nearestFarmPlot = null;
    nearestRentProp = null;
    nearestDistrictTile = plaza.getDistrictTileAtPlayer?.() || null;
    syncTouchControls();
    return;
  }
  nearestDistrictTile = null;

  if (visitingPlayer) {
    nearestZone = null;
    nearestRentProp = null;
    nearestFarmPlot = pos ? resolveFarmPlotByPos(pos.x, pos.z) : null;
    syncTouchControls();
    return;
  }
  const hit = pos ? resolveLandmarkByPos(pos.x, pos.z, (k) => plaza?.getLandmarkWorldPos?.(k)) : null;
  nearestZone = hit;
  nearestFarmPlot = (!hit && pos) ? resolveFarmPlotByPos(pos.x, pos.z) : null;
  nearestRentProp = (!hit && !nearestFarmPlot && pos) ? resolveRentPropByPos(pos.x, pos.z) : null;

  document.querySelectorAll(".tt-nav-chip").forEach((c) => {
    c.classList.toggle("is-near", nearestZone && c.getAttribute("data-goto-zone") === nearestZone.key);
  });
  syncTouchControls();
}

function startProximityLoop() {
  if (proxTimer) clearInterval(proxTimer);
  proxTimer = setInterval(updateProximity, 180);
}

function isAnyModalClosed() {
  return (
    $("authOverlay").classList.contains("hidden") &&
    $("questsModal").classList.contains("hidden") &&
    $("bagModal").classList.contains("hidden") &&
    $("decorModal").classList.contains("hidden") &&
    !isTownPlannerOpen() &&
    !isTheaterAppOpen() &&
    $("godzillaModal").classList.contains("hidden") &&
    ($("riverRescueModal")?.classList.contains("hidden") ?? true) &&
    ($("alienGuideDealDock")?.classList.contains("hidden") ?? true) &&
    ($("principalExamDock")?.classList.contains("hidden") ?? true) &&
    ($("fieldPlotModal")?.classList.contains("hidden") ?? true) &&
    ($("rentModal")?.classList.contains("hidden") ?? true) &&
    ($("statsModal")?.classList.contains("hidden") ?? true) &&
    ($("profileEditModal")?.classList.contains("hidden") ?? true) &&
    ($("adminOverlayModal")?.classList.contains("hidden") ?? true) &&
    ($("leaderboardModal")?.classList.contains("hidden") ?? true) &&
    $("guideModal").classList.contains("hidden") &&
    $("aiSettingsModal").classList.contains("hidden") &&
    ($("appConfirmModal")?.classList.contains("hidden") ?? true) &&
    !document.getElementById("paperDollWardrobeOverlay")
  );
}

function syncMovementInput() {
  if (!plaza || panelOpen || !isAnyModalClosed()) {
    plaza?.setPlayerMoveInput?.(0, 0);
    return;
  }
  let mx = joyMoveX;
  let mz = joyMoveZ;
  if (keysDown.has("KeyA") || keysDown.has("ArrowLeft")) mx -= 1;
  if (keysDown.has("KeyD") || keysDown.has("ArrowRight")) mx += 1;
  if (keysDown.has("KeyW") || keysDown.has("ArrowUp")) mz += 1;
  if (keysDown.has("KeyS") || keysDown.has("ArrowDown")) mz -= 1;
  plaza.setPlayerMoveInput?.(mx, mz);
}

function setFeedback(text, isErr = false) {
  const el = $("typingFeedback");
  el.textContent = text || "";
  el.classList.toggle("is-err", isErr);
}

async function fetchNpcDialogue(landmark, userText = "", langOverride = "", opts = {}) {
  const lang = langOverride || activeChatLang || profile?.lang || "zh";
  const difficulty = getAutoDifficulty();
  const grade = getEffectiveGrade();
  const tod = TIME_MODES[timeIdx];
  const weakChars = getTopWeakChars(3);
  const allowAiCall = !isGuestProfile(profile) && (isFullAiModeActive() || Boolean(opts.autoFallbackJudge));

  // 試玩模式或未觸發 AI（關閉 AI 且非自動批改）時，一律使用內建豐富教學題庫！
  if (!allowAiCall) {
    return buildLocalFallbackReply({ landmark, lang, difficulty, grade, userText, weakChars });
  }

  const hist = npcHistory[landmark.key] || [];

  const qsSummary = ensureDailyQuestState(profile);
  const activeQuestsSummary = getActiveQuests(profile)
    .filter((q) => !qsSummary.claimed.includes(q.id))
    .map((q) => `${q.titleZh}(${Math.min(q.target, getQuestProgress(profile, q))}/${q.target},獎勵+${q.rewardMat || 1}原料)`)
    .join("、");
  const worldContext = `玩家目前金幣:${profile?.coins || 0}、能量:${profile?.energy || 0}/${profile?.maxEnergy || 100}。未完成任務:${activeQuestsSummary || "全部完成"}。核心機制:打字採集學科原料蓋「知識城鎮」，城鎮建築運作會自動發放金幣稅收。商店特色:麵包店(奶霜兔)賣麵包補能量、書局(咕咕博士)賣魔法書加成XP與城鎮稅收、市政廳(熊博士)看任務、市集(小龜吉)賣豐收撲滿與造型禮包逛衣櫥、郵局(赤尾郵差)寄信、車站(喵喵站長)買車票參訪同學。`;

  try {
    const resp = await fetch("/api/npc-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lang,
        difficulty,
        grade,
        npcName: lang === "en" ? landmark.npcNameEn : landmark.npcNameZh,
        persona: landmark.persona,
        landmarkName: lang === "en" ? landmark.nameEn : landmark.nameZh,
        timeOfDay: tod,
        lessonTheme: landmark.lessonTheme || "生活小常識",
        userText,
        questionText: String(opts.questionText || "").trim().slice(0, 200),
        weakChars,
        recentGoals: (recentGoalsByZone[landmark.key] || []).slice(-6),
        worldContext,
        history: hist.slice(-6),
      }),
    });
    if (resp.ok) {
      const json = await resp.json();
      if (json && json.ok && json.data && json.data.npcReply) {
        return { source: json.source || "ai", ...json.data };
      }
    }
  } catch {}

  return buildLocalFallbackReply({ landmark, lang, difficulty, grade, userText, weakChars });
}

function buildMaskedClozeLabel(answer, lang, hintLevel) {
  const s = String(answer || "").trim();
  if (!s) return "";
  if (lang === "en") {
    const chars = [...s];
    if (hintLevel <= 0) return chars.map((c) => (/[a-zA-Z0-9\u4E00-\u9FFF]/.test(c) ? "_" : c)).join(" ");
    return chars.map((c, idx) => (idx === 0 || !/[a-zA-Z0-9\u4E00-\u9FFF]/.test(c) ? c : "_")).join(" ");
  }
  const chars = [...s];
  if (hintLevel <= 0) return chars.map(() => "＿").join(" ");
  return chars.map((c, idx) => (idx === 0 ? c : "＿")).join(" ");
}

function renderGoalSentence(typed = "") {
  const box = $("goalBox");
  const charsEl = $("goalChars");
  const zhSubEl = $("goalZhSub");
  const hintBtn = $("btnGoalHint");
  if (!currentGoal || !currentGoal.sentence) {
    box.classList.add("hidden");
    hintBtn?.classList.add("hidden");
    return;
  }
  box.classList.remove("hidden");
  const lang = currentGoal?.goalLang || activeChatLang || profile?.lang || "zh";
  const tgt = currentGoal.sentence;
  const kind = currentGoal.kind || "copy";
  const isEduTask = kind === "cloze" || kind === "scenario";

  // 4～6 年級教學模式：未點兩次「提示」前，不直接印出完整答案！
  if (hintBtn) {
    hintBtn.classList.toggle("hidden", !isEduTask || goalHintLevel >= 2);
    hintBtn.textContent = goalHintLevel === 0 ? "💡 提示" : "💡 看參考答案";
  }
  const inputEl = $("typingInput");
  if (isEduTask && goalHintLevel < 2) {
    if (kind === "cloze") {
      const ans = String(currentGoal.answer || tgt).trim();
      const customHint = String(currentGoal.hint || "").trim();
      const isPureNum = /^[0-9.:/+-]+$/.test(ans);
      const canRevealFirst = !customHint && !isPureNum && [...ans].length > 1;
      const maskLevel = (goalHintLevel >= 1 && canRevealFirst) ? 1 : 0;
      const masked = buildMaskedClozeLabel(ans, lang, maskLevel);
      const lenNote = lang === "en" ? `${ans.replace(/\s+/g, "").length} 個字母` : `${[...ans].length} 個字`;
      let mainText;
      let subText;
      if (goalHintLevel === 0) {
        mainText = isPureNum ? "✍️ 算算看，輸入答案！" : masked;
        subText = isPureNum ? "直接輸入答案送出" : "填入空格答案・直接輸入答案送出";
      } else if (customHint) {
        mainText = `💡 提示：${customHint}`;
        subText = "直接輸入答案送出（再點一次可看參考答案）";
      } else if (canRevealFirst) {
        mainText = masked;
        subText = `首字提示（共 ${lenNote}）・直接輸入答案送出`;
      } else {
        mainText = masked;
        subText = `共 ${lenNote}・再點一次可看參考答案`;
      }
      charsEl.innerHTML = `<span class="tt-goal-mask">${escapeHtml(mainText)}</span><span class="tt-goal-mask-sub">${escapeHtml(subText)}</span>`;
      if (inputEl) {
        inputEl.placeholder = isPureNum
          ? "輸入計算後的答案…"
          : (lang === "en" ? "輸入空格裡的英文單字…" : "輸入空格裡的詞彙…");
      }
    } else {
      const hw = currentGoal.hintWords || "";
      const sub = goalHintLevel === 0
        ? (hw ? `關鍵提示：${hw}` : "請用自己的話想想看再送出")
        : (hw ? `提示句型／詞語：${hw}（再點一次可看參考說法）` : "試著寫出一句完整想法（再點一次可看參考說法）");
      charsEl.innerHTML = `<span class="tt-goal-mask">${lang === "en" ? "✍️ 試著用簡單英文回答喔！" : "✍️ 請用自己的話回答喔！"}</span><span class="tt-goal-mask-sub">${escapeHtml(sub)}</span>`;
      if (inputEl) inputEl.placeholder = lang === "en" ? "用簡單英文回答（例如：I like...）…" : "輸入你的回答或造句…";
    }
    $("metricAcc").textContent = "思考作答";
    const showZhSub = lang === "en" && currentGoal.zhSub && (kind !== "cloze" || goalHintLevel >= 1);
    if (showZhSub) {
      zhSubEl.textContent = currentGoal.zhSub;
      zhSubEl.classList.remove("hidden");
    } else {
      zhSubEl.classList.add("hidden");
    }
    return;
  }
  if (inputEl) inputEl.placeholder = "照著上面的句子打出來…";

  const trimmed = String(typed || "").trim();

  // 如果學生正在自由輸入「完全不同」的句子（第一個字不同且重疊度低），就不把上方建議句刷紅！
  const normTgt = normalizeText(tgt, { loose: true, lang });
  const normCur = normalizeText(trimmed, { loose: true, lang });
  const firstTgt = normTgt[0] || "";
  const firstTyped = normCur[0] || "";
  let shared = 0;
  if (normTgt && normCur) {
    const tgtSet = new Set([...normTgt]);
    for (const ch of normCur) if (tgtSet.has(ch)) shared++;
  }
  const overlapRatio = normCur.length > 0 ? shared / normCur.length : 0;
  const isFreeTyping = normCur.length > 0 && firstTgt && firstTgt !== firstTyped && !(normCur.length >= 2 && overlapRatio >= 0.45);

  const isMultiWordEn = lang === "en" && /[A-Za-z]/.test(tgt) && tgt.trim().split(/\s+/).length >= 2;
  const showInlineGoalGloss = isMultiWordEn && (kind === "copy" || kind === "material_harvest" || goalHintLevel >= 2);
  let charStates = null;
  if (isFreeTyping || !trimmed) {
    $("metricAcc").textContent = isFreeTyping ? "自由輸入" : "100%";
  } else {
    const cmp = compareTypingProgress(tgt, typed, { loose: true, lang });
    charStates = cmp.states || [];
    $("metricAcc").textContent = `${cmp.accuracy}%`;
  }

  if (showInlineGoalGloss) {
    const pairs = buildEnGlossPairs(tgt);
    let cursor = 0;
    const colsHtml = pairs.map(({ en, zh, isBlank }) => {
      const startAt = tgt.indexOf(en, cursor);
      const safeStart = startAt >= 0 ? startAt : cursor;
      const charsHtml = [...en].map((ch, k) => {
        const st = charStates ? (charStates[safeStart + k] || "pending") : "pending";
        const cls = st === "ok" ? "tt-ch-ok" : st === "err" ? "tt-ch-err" : "tt-ch-pending";
        return `<span class="${cls}">${escapeHtml(ch)}</span>`;
      }).join("");
      cursor = safeStart + en.length;
      const g = String(zh || "").trim().replace(/[？?！!。，]+$/, "");
      const zCls = g ? (isBlank ? " is-blank" : "") : " is-empty";
      return `<div class="tt-wa-col"><span class="tt-wa-en tt-wa-goal-en">${charsHtml}</span><span class="tt-wa-zh${zCls}">${escapeHtml(g || "　")}</span></div>`;
    }).join("");
    charsEl.innerHTML = `<div class="tt-wa-box tt-wa-goal">${colsHtml}</div>`;
    zhSubEl.classList.add("hidden");
    zhSubEl.innerHTML = "";
    return;
  }

  charsEl.innerHTML = [...tgt].map((ch, i) => {
    const st = charStates ? (charStates[i] || "pending") : "pending";
    const cls = st === "ok" ? "tt-ch-ok" : st === "err" ? "tt-ch-err" : "tt-ch-pending";
    return `<span class="${cls}">${escapeHtml(ch)}</span>`;
  }).join("");

  const cleanZhSub = String(currentGoal.zhSub || "").trim();
  const hasDistinctZhSub = cleanZhSub && cleanZhSub.toLowerCase() !== tgt.trim().toLowerCase();
  if (lang === "en" && (kind === "cloze" || !isMultiWordEn)) {
    const zhMeaning = hasDistinctZhSub
      ? cleanZhSub
      : (buildEnGlossPairs(tgt).find((p) => p.zh)?.zh || "");
    if (zhMeaning) {
      zhSubEl.innerHTML = `<span class="tt-wa-zh">中文：${escapeHtml(zhMeaning)}</span>`;
      zhSubEl.classList.remove("hidden");
    } else {
      zhSubEl.classList.add("hidden");
      zhSubEl.innerHTML = "";
    }
  } else if (lang === "en" && hasDistinctZhSub) {
    zhSubEl.textContent = cleanZhSub;
    zhSubEl.classList.remove("hidden");
  } else {
    zhSubEl.classList.add("hidden");
    zhSubEl.innerHTML = "";
  }
}

function buildGlossColsHtml(pairs) {
  return (pairs || []).map(({ en, zh, isBlank, isCjk }) => {
    const g = String(zh || "").trim().replace(/[？?！!。，]+$/, "");
    const cls = g ? (isBlank ? " is-blank" : "") : " is-empty";
    const colCls = isCjk ? "tt-wa-col is-cjk" : "tt-wa-col";
    return `<div class="${colCls}"><span class="tt-wa-en">${escapeHtml(en)}</span><span class="tt-wa-zh${cls}">${escapeHtml(g || "　")}</span></div>`;
  }).join("");
}

function renderWordAlign(wa, fullText = "", opts = {}) {
  const box = $("npcWordAlignBox");
  if (!box) return false;
  const cleanFull = String(fullText || "").trim();
  const hasCurated = wa && Array.isArray(wa.en) && Array.isArray(wa.zh) && Array.isArray(wa.pairs) && wa.pairs.length;
  if (hasCurated) {
    const waText = wa.en.join(" ").replace(/\s+/g, " ").trim().toLowerCase();
    const cmpFull = cleanFull.replace(/\s+/g, " ").trim().toLowerCase();
    if (!cmpFull || waText === cmpFull) {
      const enToZh = new Map();
      wa.pairs.forEach(([ei, zi]) => {
        const raw = String(wa.zh[zi] || "").trim().replace(/[？?！!。，]+$/, "");
        if (raw) enToZh.set(ei, raw);
      });
      box.innerHTML = buildGlossColsHtml(wa.en.map((w, i) => ({ en: w, zh: enToZh.get(i) || "" })));
      box.classList.remove("hidden");
      return true;
    }
  }
  if (cleanFull && /[A-Za-z]/.test(cleanFull)) {
    const autoPairs = buildEnGlossPairs(cleanFull, opts);
    if (autoPairs.length) {
      box.innerHTML = buildGlossColsHtml(autoPairs);
      box.classList.remove("hidden");
      return true;
    }
  }
  box.classList.add("hidden");
  box.innerHTML = "";
  return false;
}

function renderNpcReplyLine(text, wordAlign = null, lang = activeChatLang, opts = {}) {
  const mainReply = String(text || "");
  const replyEl = $("npcReplyText");
  if (replyEl) replyEl.textContent = mainReply;
  const hasWordAlign = lang === "en" ? renderWordAlign(wordAlign, mainReply, opts) : (renderWordAlign(null), false);
  if (replyEl) replyEl.classList.toggle("hidden", hasWordAlign);
  return hasWordAlign;
}

function resolveBlankGlossZh(mainReply, typingGoal) {
  if (!/_{2,}|＿{2,}/.test(String(mainReply || ""))) return "";
  const raw = String(typingGoal?.zhSub || "").trim();
  if (!raw) return "";
  const m = raw.match(/把「([^」]+)」/);
  if (m) return m[1].trim();
  if (typingGoal?.kind === "cloze" || raw.length <= 10) return raw;
  return "";
}

const SKIP_GOAL_COSTS = [3, 6, 10];
const PENDING_DLG_STORAGE_KEY = "tt_pending_dialogue_v1";
const SKIP_STREAK_STORAGE_KEY = "tt_skip_goal_streak_v1";
let skipGoalStreak = (() => {
  try { return Math.max(0, Math.floor(Number(sessionStorage.getItem(SKIP_STREAK_STORAGE_KEY) || 0))); }
  catch { return 0; }
})();
const pendingDialogueByZone = (() => {
  try {
    const raw = sessionStorage.getItem(PENDING_DLG_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
})();

function persistPendingDialogueMap() {
  try { sessionStorage.setItem(PENDING_DLG_STORAGE_KEY, JSON.stringify(pendingDialogueByZone)); } catch {}
}

function setSkipGoalStreak(next) {
  skipGoalStreak = Math.max(0, Math.floor(Number(next) || 0));
  try { sessionStorage.setItem(SKIP_STREAK_STORAGE_KEY, String(skipGoalStreak)); } catch {}
  syncSkipGoalBtnUi();
}

function getSkipGoalCost() {
  if (profile?.role === "admin") return 0;
  return SKIP_GOAL_COSTS[Math.min(skipGoalStreak, SKIP_GOAL_COSTS.length - 1)];
}

function syncSkipGoalBtnUi() {
  const btn = $("btnSkipGoal");
  if (!btn) return;
  const cost = getSkipGoalCost();
  const label = cost > 0 ? `換一題 (${cost}🪙)` : "換一題";
  btn.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg> ${label}`;
  btn.title = cost > 0
    ? `換一題需花費 ${cost} 🪙（點「💡 提示」免費喔！）`
    : "換一題（管理員免費）";
}

function savePendingDialogue(zoneKey, payload, lang, grade, hintLevel = 0) {
  if (!zoneKey || !payload?.npcReply) return;
  pendingDialogueByZone[zoneKey] = {
    uid: profile?.uid || "",
    payload,
    lang,
    grade,
    hintLevel: Math.max(0, Math.min(2, Number(hintLevel) || 0)),
  };
  persistPendingDialogueMap();
}

function clearPendingDialogue(zoneKey) {
  if (!zoneKey || !(zoneKey in pendingDialogueByZone)) return;
  delete pendingDialogueByZone[zoneKey];
  persistPendingDialogueMap();
}

function applyDialoguePayload(data, { preserveHintLevel = false } = {}) {
  const mainReply = String(data.npcReply || "");
  const zhEl = $("npcReplyZh");
  const blankGloss = resolveBlankGlossZh(mainReply, data.typingGoal);
  const replyLangForGloss = data.npcReplyIsZh ? "zh" : activeChatLang;
  const hasWordAlign = renderNpcReplyLine(mainReply, data.wordAlign, replyLangForGloss, { blankGloss });
  const showReplyZh = !hasWordAlign && activeChatLang === "en" && data.npcReplyZh && String(data.npcReplyZh).trim().toLowerCase() !== mainReply.trim().toLowerCase();
  if (showReplyZh) {
    zhEl.textContent = data.npcReplyZh;
    zhEl.classList.remove("hidden");
  } else {
    zhEl.classList.add("hidden");
  }

  const tipEl = $("npcBonusTip");
  if (data.bonusTip) {
    tipEl.textContent = `💡 ${data.bonusTip}`;
    tipEl.classList.remove("hidden");
  } else {
    tipEl.classList.add("hidden");
  }

  currentGoal = data.typingGoal || null;
  if (!preserveHintLevel) goalHintLevel = 0;
  if (activeLandmark) {
    savePendingDialogue(activeLandmark.key, data, activeChatLang, getEffectiveGrade(), goalHintLevel);
  }
  syncSkipGoalBtnUi();
  if (activeLandmark && currentGoal?.sentence) {
    const gk = activeLandmark.key;
    if (!recentGoalsByZone[gk]) recentGoalsByZone[gk] = [];
    const sent = String(currentGoal.sentence).trim();
    if (sent && !recentGoalsByZone[gk].includes(sent)) {
      recentGoalsByZone[gk].push(sent);
      if (recentGoalsByZone[gk].length > 6) recentGoalsByZone[gk].splice(0, recentGoalsByZone[gk].length - 6);
    }
  }
  $("typingInput").value = "";
  const goalEl = $("goalChars");
  if (goalEl) {
    const sLen = String(currentGoal?.sentence || "").length;
    const effGoalLang = currentGoal?.goalLang || activeChatLang;
    goalEl.classList.toggle("is-long", (effGoalLang === "en" ? sLen >= 34 : sLen >= 18));
  }
  renderGoalSentence("");
  renderPortrait(activeLandmark, data.mood === "happy" ? "happy" : "idle");
  imeBinding?.resetTimer?.();
}

function switchDlgTab(tab) {
  const isShop = tab === "shop";
  const isFarm = tab === "farm";
  const isMailSend = tab === "mail_send";
  const isMailInbox = tab === "mail_inbox";
  const isStation = tab === "station";
  const isChat = !isShop && !isFarm && !isMailSend && !isMailInbox && !isStation;
  $("tabDlgChat").classList.toggle("active", isChat);
  $("tabDlgShop").classList.toggle("active", isShop);
  $("tabDlgFarm").classList.toggle("active", isFarm);
  $("tabDlgStation")?.classList.toggle("active", isStation);
  $("tabDlgMailSend")?.classList.toggle("active", isMailSend);
  $("tabDlgMailInbox")?.classList.toggle("active", isMailInbox);
  $("dlgChatView").classList.toggle("hidden", !isChat);
  $("dlgShopView").classList.toggle("hidden", !isShop);
  $("dlgFarmView").classList.toggle("hidden", !isFarm);
  $("dlgStationView")?.classList.toggle("hidden", !isStation);
  $("dlgMailSendView")?.classList.toggle("hidden", !isMailSend);
  $("dlgMailInboxView")?.classList.toggle("hidden", !isMailInbox);
  if (farmTickTimer) { clearInterval(farmTickTimer); farmTickTimer = 0; }
  if (!isChat && autoCloseTimer) { clearTimeout(autoCloseTimer); autoCloseTimer = 0; }

  if (isShop) {
    $("shopTypingInput").value = "";
    $("shopFeedback").textContent = "";
    renderShopItems("");
    if (!isTouchDevice) setTimeout(() => $("shopTypingInput")?.focus(), 40);
  } else if (isFarm) {
    $("farmTypingInput").value = "";
    $("farmFeedback").textContent = "";
    renderFarmPlots("");
    farmTickTimer = setInterval(() => {
      if (panelOpen && !$("dlgFarmView").classList.contains("hidden")) {
        renderFarmPlots($("farmTypingInput")?.value || "");
      }
      plaza?.setFarmPlotsVisual?.(profile?.farmPlots || [], getUnlockedPlots());
    }, 1000);
    if (!isTouchDevice) setTimeout(() => $("farmTypingInput")?.focus(), 40);
  } else if (isStation) {
    prepareStationView("");
  } else if (isMailSend) {
    prepareMailSendView();
  } else if (isMailInbox) {
    loadMailInboxView();
  } else {
    if (!isTouchDevice) setTimeout(() => $("typingInput")?.focus(), 40);
  }
}

async function prepareStationView(filterText = "") {
  const banner = $("stationTicketBanner");
  const fb = $("stationFeedback");
  if (banner) {
    const tk = profile?.visitTickets || 0;
    const isAdmin = profile?.role === "admin";
    const tMeta = getActiveTrainMeta();
    if (isAdmin) {
      banner.innerHTML = `🎫 管理員免車票：點同學即可出發 <button type="button" id="btnCycleAdminTrain" class="tt-station-train-pill" title="點擊切換搭乘車種">${tMeta.emoji} ${tMeta.label} ↻</button>`;
      $("btnCycleAdminTrain")?.addEventListener("click", () => {
        const idx = TRAIN_TYPE_ORDER.indexOf(tMeta.key);
        const nextKey = TRAIN_TYPE_ORDER[(idx + 1) % TRAIN_TYPE_ORDER.length];
        setActiveTrainType(nextKey);
        prepareStationView(filterText);
      });
    } else if (tk > 0) {
      banner.textContent = `🎫 剩餘參訪：${tk} 次｜目前車種：${tMeta.emoji} ${tMeta.label}`;
    } else {
      banner.textContent = "🎫 剩餘參訪：0 次（請先到「🛍️ 商店」打字買車票！）";
    }
  }
  if (fb) { fb.textContent = ""; fb.classList.remove("is-err"); }
  const dir = await fetchDirectory(profile);
  mailRecipientsCache = dir.filter((p) => p.uid && p.uid !== profile.uid);
  stationPage = 0;
  stationSearchQuery = String($("stationSearchInput")?.value || "").trim();
  renderStationFriends(filterText);
  if (!isTouchDevice) setTimeout(() => $("stationTypingInput")?.focus(), 40);
}

function getStationFilteredPage() {
  const q = String(stationSearchQuery || "").trim().toLowerCase();
  const filtered = mailRecipientsCache.filter((p) => !q || String(p.displayName || "").toLowerCase().includes(q));
  const PAGE_SIZE = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (stationPage >= totalPages) stationPage = totalPages - 1;
  if (stationPage < 0) stationPage = 0;
  const start = stationPage * PAGE_SIZE;
  return { filtered, slice: filtered.slice(start, start + PAGE_SIZE), totalPages, start };
}

function renderStationFriends(typedVal = "") {
  const listEl = $("stationFriendsList");
  const pager = $("stationPager");
  const pageInfo = $("stationPageInfo");
  if (!listEl) return;
  const { filtered, slice, totalPages } = getStationFilteredPage();
  const norm = String(typedVal || "").trim().toLowerCase();
  if (!slice.length) {
    listEl.innerHTML = `<span class="muted">找不到符合的同學喔</span>`;
  } else {
    listEl.innerHTML = slice.map((p, idx) => {
      const num = idx + 1;
      const isMatch = norm && (String(p.displayName || "").toLowerCase().startsWith(norm) || norm === String(num) || norm === `搭車 ${num}`);
      const nm = String(p.displayName || "小鎮同學");
      return `<button type="button" class="tt-mail-chip is-hint tt-station-btn${isMatch ? " active" : ""}" data-visit-uid="${escapeHtml(p.uid)}" data-visit-name="${escapeHtml(nm)}"><b>${num}.</b> ${escapeHtml(nm)}</button>`;
    }).join("");
  }
  if (pager && pageInfo) {
    pager.classList.toggle("hidden", totalPages <= 1);
    pageInfo.textContent = `第 ${stationPage + 1} / ${totalPages} 頁（共 ${filtered.length} 人）`;
    if ($("btnStationPrev")) $("btnStationPrev").disabled = stationPage <= 0;
    if ($("btnStationNext")) $("btnStationNext").disabled = stationPage >= totalPages - 1;
  }
}

async function handleStationTypingSubmit(rawValue) {
  const val = String(rawValue || "").trim();
  const fb = $("stationFeedback");
  if (!val || !fb) return;
  if (profile.role !== "admin" && (profile.visitTickets || 0) <= 0) {
    fb.textContent = "🎫 還沒買車票喔！請切到「🛍️ 商店」打出車票名稱（如：區間車票）！";
    fb.classList.add("is-err");
    return;
  }
  const { slice } = getStationFilteredPage();
  let hit = null;
  const m = val.match(/^(?:搭車|前往|參觀)?\s*(\d+)$/);
  if (m) {
    const idx = Number(m[1]) - 1;
    if (idx >= 0 && idx < slice.length) hit = slice[idx];
  }
  if (!hit) {
    hit = mailRecipientsCache.find((p) => {
      const q = val.toLowerCase();
      return String(p.displayName || "").trim().toLowerCase() === q
        || (p.username && String(p.username).trim().toLowerCase() === q);
    });
  }
  if (!hit) {
    fb.textContent = `找不到同學「${val}」，請打「搭車 1」或帳號！`;
    fb.classList.add("is-err");
    return;
  }
  $("stationTypingInput").value = "";
  await enterVisitMode(hit.uid, hit.displayName, true);
}

function hasMailNickname(p = profile) {
  if (!p) return false;
  if (p.role && p.role !== "student") return true;
  return Boolean(String(p.nickname || "").trim());
}

async function prepareMailSendView() {
  const fb = $("mailSendFeedback");
  const gate = $("mailNicknameGate");
  const formWrap = $("mailSendFormWrap");
  const isGuest = isGuestProfile(profile);
  const canMail = !isGuest && hasMailNickname(profile);
  if (gate) gate.classList.toggle("hidden", isGuest || canMail);
  if (formWrap) formWrap.classList.toggle("hidden", !isGuest && !canMail);
  if (fb) {
    if (isGuest) {
      fb.textContent = "💡 試玩模式不能寄出線上信件喔，登入正式帳號就可以寄信給同學！";
      fb.classList.add("is-err");
    } else {
      fb.textContent = "";
      fb.classList.remove("is-err");
    }
  }
  if ($("mailBodyInput")) {
    $("mailCharCount").textContent = `${$("mailBodyInput").value.length} / 200`;
  }
  if (!canMail && !isGuest) return;
  const dir = await fetchDirectory(profile);
  // 只列出已設定暱稱的同學（寫信只叫座號太不禮貌了！）
  mailRecipientsCache = dir.filter((p) => p.uid && p.uid !== profile.uid && hasMailNickname(p));
  renderMailRecipientSuggestions($("mailToInput")?.value || "");
  if (!isTouchDevice) setTimeout(() => $("mailToInput")?.focus(), 40);
}

function renderMailRecipientSuggestions(filterText = "") {
  const listEl = $("mailRecipientList");
  if (!listEl) return;
  const q = String(filterText || "").trim().toLowerCase();
  const matches = mailRecipientsCache
    .filter((p) => !q || String(p.displayName || "").toLowerCase().includes(q))
    .slice(0, 12);
  if (!matches.length) {
    listEl.innerHTML = `<span class="muted" style="font-size:0.84rem;">目前沒有已設定暱稱的同學喔（請先請對方設定暱稱）</span>`;
    return;
  }
  listEl.innerHTML = matches.map((p) => `
    <span class="tt-mail-chip is-hint${(q && String(p.displayName || "").toLowerCase().startsWith(q)) ? " active" : ""}">
      ${escapeHtml(p.displayName || "小鎮同學")}
    </span>
  `).join("");
}

async function handleSendMail() {
  const toName = ($("mailToInput")?.value || "").trim();
  const message = ($("mailBodyInput")?.value || "").trim();
  const fb = $("mailSendFeedback");
  const btn = $("btnSendMail");
  if (!fb) return;

  if (isGuestProfile(profile)) {
    fb.textContent = "試玩模式無法寄送線上信件，請登入正式帳號喔！";
    fb.classList.add("is-err");
    return;
  }
  if (!hasMailNickname(profile)) {
    fb.textContent = "請先到「個人設定」設定暱稱，才能寄信與收信喔！";
    fb.classList.add("is-err");
    return;
  }
  if (!toName) {
    fb.textContent = "請先選擇或輸入收件人帳號喔！";
    fb.classList.add("is-err");
    return;
  }
  if (!message) {
    fb.textContent = "請先寫下信件內容喔！";
    fb.classList.add("is-err");
    return;
  }
  if (containsProfanity(message)) {
    fb.textContent = "⚠️ 信件內容含有不雅字眼，請修改成友善的話再寄出喔！";
    fb.classList.add("is-err");
    return;
  }
  if ((profile.coins || 0) < 5) {
    fb.textContent = `郵資不夠喔！寄一封信需要 5 金幣（目前 ${profile.coins || 0}）。`;
    fb.classList.add("is-err");
    return;
  }

  // Match typed name to cached uid if user typed exact name without clicking chip
  let targetUid = mailSelectedUid;
  const hit = mailRecipientsCache.find((p) => p.uid === targetUid && p.displayName === toName)
    || mailRecipientsCache.find((p) => {
      const q = toName.toLowerCase();
      return String(p.nickname || "").trim().toLowerCase() === q
        || String(p.displayName || "").trim().toLowerCase() === q
        || (p.username && String(p.username).trim().toLowerCase() === q);
    });
  targetUid = hit ? hit.uid : "";

  if (btn) btn.disabled = true;
  try {
    const res = await sendTownMail({ toUid: targetUid, toName, message });
    if (res.coins !== undefined) {
      profile.coins = res.coins;
      renderHud();
    }
    $("mailBodyInput").value = "";
    $("mailCharCount").textContent = "0 / 200";
    fb.textContent = `✅ 信件已寄給「${res.toName || toName}」！（郵資 -5 🪙）`;
    fb.classList.remove("is-err");
    showToast(`✉️ 已寄信給「${res.toName || toName}」！`);
    renderPortrait(activeLandmark, "happy");
  } catch (err) {
    fb.textContent = `⚠️ ${err?.message || "寄信失敗，請稍後再試"}`;
    fb.classList.add("is-err");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function loadMailInboxView() {
  const sumEl = $("mailInboxSummary");
  const listEl = $("mailInboxList");
  if (!listEl || !sumEl) return;
  if (!isGuestProfile(profile) && !hasMailNickname(profile)) {
    sumEl.textContent = "尚未設定暱稱";
    listEl.innerHTML = `<div class="tt-mail-nick-gate"><p class="tt-mail-nick-msg">📬 需先設定「暱稱」才能寄信與收信喔！設定好就能打開信箱囉～</p><button type="button" class="tt-btn-primary tt-btn-sm" id="btnInboxSetNickname">⚙️ 前往設定暱稱</button></div>`;
    $("btnInboxSetNickname")?.addEventListener("click", () => {
      $("btnProfileEdit")?.click();
    });
    return;
  }
  sumEl.textContent = "正在打開信箱…";
  const res = await fetchInbox();
  const inbox = res.inbox || [];
  inboxCache = inbox;
  sumEl.textContent = `共 ${inbox.length} 封信${res.unreadCount ? `（${res.unreadCount} 封未讀）` : ""}`;
  if (!inbox.length) {
    listEl.innerHTML = `<div class="muted" style="text-align:center;padding:18px 8px;">信箱還是空的喔！快去「✉️ 寄信」給同學吧！</div>`;
    return;
  }
  listEl.innerHTML = inbox.map((m, idx) => {
    const dt = m.createdAt ? new Date(m.createdAt).toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
    return `
      <div class="tt-mail-card${!m.read ? " is-unread" : ""}">
        <div class="tt-mail-card-head">
          <span><span class="tt-num-inline">${idx + 1}</span>${!m.read ? '<span class="tt-mail-unread-dot"></span>' : ""}<strong>寄件人：${escapeHtml(m.fromName || "小鎮同學")}</strong> · ${escapeHtml(dt)}</span>
          <button type="button" class="tt-icon-btn" data-del-mail="${escapeHtml(m.id)}" title="刪除">✕</button>
        </div>
        <div class="tt-mail-card-body">${escapeHtml(m.message || "")}</div>
      </div>
    `;
  }).join("");

  listEl.querySelectorAll("[data-del-mail]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await deleteTownMail(btn.getAttribute("data-del-mail"));
        loadMailInboxView();
      } catch (e) {
        showToast(e?.message || "刪除失敗");
      }
    });
  });

  if (res.unreadCount > 0) {
    await markTownMailRead("");
    unreadMailCount = 0;
    updateUnreadMailBadges();
  }
}

function getCropGrowthInfo(slot) {
  const seed = ALL_SHOP_ITEMS.find((x) => x.id === slot?.seedId);
  const crop = ALL_SHOP_ITEMS.find((x) => x.id === slot?.cropId);
  const bonusPct = Math.max(0, Number(slot?.bonusPct || 0));
  const pct = Math.min(100, Math.round(bonusPct));
  const boostPct = Number(seed?.typingBoostPct || 25);
  const remPct = Math.max(0, 100 - pct);
  const ready = pct >= 100;
  return { seed, crop, totalMs: 0, elapsed: 0, timePct: 0, bonusPct, boostPct, pct, remPct, ready };
}

function rollNextFarmGoal(prevTerm = "") {
  const item = pickStudyVocabItem(rollLangByGrade(), prevTerm);
  fieldGoalSentence = item.term;
  fieldGoalLang = item.lang;
  fieldGoalExplain = item.explain;
  return item;
}
function pickRandomFarmSentence() {
  return rollNextFarmGoal(fieldGoalSentence).term;
}

let fieldPlotSubmitting = false;

function closeFieldPlotModal() {
  if (fieldTickTimer) { clearInterval(fieldTickTimer); fieldTickTimer = 0; }
  activeFieldPlotIdx = -1;
  fieldPlotSubmitting = false;
  if ($("fieldTypingInput")) $("fieldTypingInput").disabled = false;
  const m = $("fieldPlotModal");
  applySceneBackdrop(m, "");
  setShopBodyClass(false);
  m?.classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  syncSceneAudio();
}

function renderFieldPlotModal() {
  if (activeFieldPlotIdx < 0 || !profile) return;
  const modal = $("fieldPlotModal");
  const titleEl = $("fieldPlotTitle");
  const bodyEl = $("fieldPlotBody");
  const inputEl = $("fieldTypingInput");
  const fp = FARM_PLOT_COORDS[activeFieldPlotIdx];
  if (!modal || !titleEl || !bodyEl || !fp) return;
  const isVisitFarm = Boolean(visitingPlayer);
  const farmOwner = isVisitFarm ? visitingPlayer : profile;
  const ownerName = visitingPlayer?.displayName || "同學";
  const unlockedArr = getUnlockedPlots(farmOwner);
  const ownedCount = unlockedArr.filter(Boolean).length;
  const slot = farmOwner?.farmPlots?.[fp.idx];
  titleEl.textContent = isVisitFarm ? `🤝 幫 ${ownerName} 顧田 · ${fp.label}` : `🌾 ${fp.label}`;

  if (!unlockedArr[fp.idx]) {
    if (isVisitFarm) {
      bodyEl.innerHTML = `<div class="tt-field-status"><span>尚未開墾</span><span>🔒 需由主人購買</span></div><p class="muted" style="margin:0;"><strong>${escapeHtml(ownerName)}</strong> 還沒開墾這塊農地喔！只能幫忙在已開墾的田裡放種子或照顧作物。</p>`;
      if (inputEl) {
        inputEl.disabled = true;
        inputEl.placeholder = "同學尚未開墾這塊農地…";
      }
      return;
    }
    const price = FARM_PLOT_PRICES[ownedCount] || 280;
    bodyEl.innerHTML = `<div class="tt-field-status"><span>尚未開墾</span><span>🪙 ${price}</span></div><p class="muted" style="margin:0;">打出「<strong>買農地</strong>」即可開墾這塊真 3D 農田！</p>`;
    if (inputEl) {
      inputEl.disabled = false;
      inputEl.placeholder = "打「買農地」開墾…";
    }
    return;
  }

  if (!slot) {
    const isAdmin = profile.role === "admin";
    const seedsOwned = ALL_SHOP_ITEMS.filter((it) => it.isSeed && ((profile.inventory?.[it.id] || 0) > 0 || (isVisitFarm && isAdmin)));
    if (isVisitFarm) {
      bodyEl.innerHTML = seedsOwned.length
        ? `<p class="muted" style="margin:0;">這塊田空著喔！打出你背包裡的種子名稱幫 <strong>${escapeHtml(ownerName)}</strong> 種下去（收成歸原主人）：</p>
           <div class="tt-field-seeds">${seedsOwned.map((s) => `<span class="tt-field-seed-chip">${s.emoji} ${escapeHtml(s.nameZh)} ×${profile.inventory?.[s.id] || (isAdmin ? "∞" : 0)}</span>`).join("")}</div>`
        : `<p class="muted" style="margin:0;">你背包裡目前沒有種子喔！回自己小鎮去大風車找<strong>柴柴農夫</strong>買種子，就可以來幫同學種田！</p>`;
      if (inputEl) {
        inputEl.disabled = !seedsOwned.length;
        inputEl.placeholder = seedsOwned.length ? "打出完整種子名稱幫同學種植…" : "背包裡沒有種子…";
      }
      return;
    }
    bodyEl.innerHTML = seedsOwned.length
      ? `<p class="muted" style="margin:0;">這塊田已經鬆好土囉！打出種子名稱直接種進土裡：</p>
         <div class="tt-field-seeds">${seedsOwned.map((s) => `<span class="tt-field-seed-chip">${s.emoji} ${escapeHtml(s.nameZh)} ×${profile.inventory[s.id]}</span>`).join("")}</div>`
      : `<p class="muted" style="margin:0;">背包裡還沒有種子喔！請先去右上角大風車找<strong>柴柴農夫</strong>買種子再來種植。</p>`;
    if (inputEl) {
      inputEl.disabled = false;
      inputEl.placeholder = "打出完整種子名稱種植…";
    }
    return;
  }

  const info = getCropGrowthInfo(slot);
  const helperNotes = [];
  if (slot.plantedBy) helperNotes.push(`🌱 ${slot.plantedBy} 幫忙播種`);
  if (slot.caredBy) helperNotes.push(`💧 ${slot.caredBy} 幫忙照顧`);
  const helperHtml = helperNotes.length
    ? `<p class="muted" style="margin:6px 0 0;font-size:0.84rem;color:#2f6d58;">🤝 ${escapeHtml(helperNotes.join(" · "))}</p>`
    : "";

  if (info.ready) {
    if (isVisitFarm) {
      bodyEl.innerHTML = `
        <div class="tt-field-status"><span>${info.crop?.emoji || "🌾"} ${escapeHtml(info.crop?.nameZh || "作物")} 已成熟！</span><span style="color:#246f53;">100%</span></div>
        <div class="tt-field-bar"><div class="tt-field-fill" style="width:100%;"></div></div>
        <p class="muted" style="margin:0;">這是 <strong>${escapeHtml(ownerName)}</strong> 的豐收作物，訪客不能收成喔！留給原主人回來開心收穫吧～</p>
        ${helperHtml}
      `;
      if (inputEl) {
        inputEl.disabled = true;
        inputEl.placeholder = "已成熟，收成歸原主人喔！";
      }
      return;
    }
    if (!fieldGoalSentence || !fieldGoalExplain) rollNextFarmGoal("");
    bodyEl.innerHTML = `
      <div class="tt-field-status"><span>${info.crop?.emoji || "🌾"} ${escapeHtml(info.crop?.nameZh || "作物")} 已成熟！</span><span style="color:#246f53;">100%${fieldGoalLang === "en" ? " · 🇬🇧 英文" : " · 國語詞彙"}</span></div>
      <div class="tt-field-bar"><div class="tt-field-fill" style="width:100%;"></div></div>
      <div class="tt-field-goal${fieldGoalLang === "en" ? " is-en-typing" : ""}">${escapeHtml(fieldGoalSentence)}</div>
      <div class="tt-field-explain">📖 <strong>解釋：</strong>${escapeHtml(fieldGoalExplain)}</div>
      <p class="muted" style="margin:0;">打出上面的${fieldGoalLang === "en" ? "英文單字／片語" : "詞語／成語"}就能把作物收進背包！</p>
      ${helperHtml}
    `;
    if (inputEl) {
      inputEl.disabled = false;
      inputEl.placeholder = `打出「${fieldGoalSentence}」收成作物…`;
    }
    return;
  }

  if (!fieldGoalSentence || !fieldGoalExplain) rollNextFarmGoal("");
  bodyEl.innerHTML = `
    <div class="tt-field-status"><span>${info.crop?.emoji || "🌱"} ${escapeHtml(info.crop?.nameZh || "作物")} ${isVisitFarm ? "幫同學照顧中" : "成長中"}</span><span style="color:#3d7a6e;">${info.pct}%（每詞 +${info.boostPct}%）${fieldGoalLang === "en" ? " · 🇬🇧" : ""}</span></div>
    <div class="tt-field-bar"><div class="tt-field-fill" style="width:${info.pct}%;"></div></div>
    <div class="tt-field-goal${fieldGoalLang === "en" ? " is-en-typing" : ""}">${escapeHtml(fieldGoalSentence)}</div>
    <div class="tt-field-explain">📖 <strong>解釋：</strong>${escapeHtml(fieldGoalExplain)}</div>
    ${helperHtml}
  `;
  if (inputEl) {
    inputEl.disabled = false;
    inputEl.placeholder = isVisitFarm
      ? `打出「${fieldGoalSentence}」幫同學照顧作物…`
      : `打出「${fieldGoalSentence}」照顧作物…`;
  }
}

function openFieldPlotModal(idx) {
  if (previewFullTownOn) { showToast("🌄 欣賞模式僅供瀏覽喔，按「↩ 結束欣賞」就能種田！"); return; }
  if (!profile) return;
  activeFieldPlotIdx = idx;
  fieldGoalSentence = pickRandomFarmSentence();
  const fb = $("fieldPlotFeedback");
  if (fb) { fb.textContent = ""; fb.classList.remove("is-err"); }
  if ($("fieldTypingInput")) $("fieldTypingInput").value = "";
  renderFieldPlotModal();
  applySceneBackdrop($("fieldPlotModal"), "field_farm");
  setShopBodyClass(true, "field_farm");
  $("fieldPlotModal")?.classList.remove("hidden");
  plaza?.setPlayerMoveLock?.(true);
  syncSceneAudio();
  if (fieldTickTimer) clearInterval(fieldTickTimer);
  fieldTickTimer = setInterval(() => {
    if (activeFieldPlotIdx < 0) return;
    renderFieldPlotModal();
    const target = visitingPlayer || profile;
    plaza?.setFarmPlotsVisual?.(target?.farmPlots || [], getUnlockedPlots(target));
  }, 1500);
  if (!isTouchDevice && !$("fieldTypingInput")?.disabled) setTimeout(() => $("fieldTypingInput")?.focus(), 40);
}

async function handleFieldTypingSubmit(rawValue) {
  const val = String(rawValue || "").trim();
  const fb = $("fieldPlotFeedback");
  if (!val || activeFieldPlotIdx < 0 || !profile || !fb || fieldPlotSubmitting) return;
  const isVisitFarm = Boolean(visitingPlayer);
  const farmOwner = isVisitFarm ? visitingPlayer : profile;
  const ownerName = visitingPlayer?.displayName || "同學";
  const unlockedArr = getUnlockedPlots(farmOwner);
  const ownedCount = unlockedArr.filter(Boolean).length;
  const slot = farmOwner?.farmPlots?.[activeFieldPlotIdx];

  if (!unlockedArr[activeFieldPlotIdx]) {
    if (isVisitFarm) {
      fb.textContent = `${ownerName} 還沒開墾這塊農地喔，訪客不能幫買地！`;
      fb.classList.add("is-err");
      return;
    }
    if (val === "買農地" || val === "開墾" || val === "買地") {
      const isAdmin = profile.role === "admin";
      const price = FARM_PLOT_PRICES[ownedCount] || 280;
      if (!isAdmin && (profile.coins || 0) < price) {
        fb.textContent = `金幣不夠喔！需要 ${price} 🪙（目前 ${profile.coins || 0}）。`;
        fb.classList.add("is-err");
        return;
      }
      if (!isAdmin) profile.coins -= price;
      unlockedArr[activeFieldPlotIdx] = true;
      profile.unlockedPlots = unlockedArr;
      profile.unlockedFarmPlots = unlockedArr.filter(Boolean).length;
      await saveProfile(profile);
      renderHud();
      plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
      $("fieldTypingInput").value = "";
      fb.textContent = `🎉 成功開墾「${FARM_PLOT_COORDS[activeFieldPlotIdx]?.label || "農地"}」！現在可以播種囉！`;
      fb.classList.remove("is-err");
      renderFieldPlotModal();
      return;
    }
    fb.textContent = "請打「買農地」來開墾這塊農田喔！";
    fb.classList.add("is-err");
    return;
  }

  if (!slot) {
    const seed = ALL_SHOP_ITEMS.find((x) => x.isSeed && (x.nameZh === val || x.nameEn.toLowerCase() === val.toLowerCase()));
    if (!seed) {
      fb.textContent = "找不到這種種子喔，請打出背包裡完整的種子名稱！";
      fb.classList.add("is-err");
      return;
    }
    const isAdmin = profile.role === "admin";
    if (!(profile.inventory?.[seed.id] > 0) && !(isVisitFarm && isAdmin)) {
      fb.textContent = `背包沒有「${seed.nameZh}」，先去大風車找柴柴農夫買吧！`;
      fb.classList.add("is-err");
      return;
    }
    if (isVisitFarm) {
      if (isGuestProfile(profile)) {
        fb.textContent = "試玩訪客無法幫同學種田喔，請先登入帳號！";
        fb.classList.add("is-err");
        return;
      }
      fieldPlotSubmitting = true;
      try {
        const res = await visitFarmPlant({
          targetUid: visitingPlayer.uid,
          plotIdx: activeFieldPlotIdx,
          seedId: seed.id,
        });
        if (res.fallback) {
          if ((profile.inventory?.[seed.id] || 0) > 0) profile.inventory[seed.id] -= 1;
          visitingPlayer.farmPlots[activeFieldPlotIdx] = {
            seedId: seed.id,
            cropId: seed.cropId,
            plantedAt: Date.now(),
            bonusPct: 0,
            plantedBy: profile.displayName || "同學",
          };
          await saveProfile(profile);
        } else {
          visitingPlayer.farmPlots = normalizeFarmPlots(res.farmPlots);
          if (res.inventory) profile.inventory = res.inventory;
        }
        fieldGoalSentence = pickRandomFarmSentence();
        renderHud();
        plaza?.setFarmPlotsVisual?.(visitingPlayer.farmPlots, getUnlockedPlots(visitingPlayer));
        plaza?.triggerPlayerEmote?.("cheer_jump", 0.9);
        $("fieldTypingInput").value = "";
        fb.textContent = `🌱 已幫「${ownerName}」種下「${seed.nameZh}」！快打字幫它長大吧（收成歸原主人）～`;
        fb.classList.remove("is-err");
        renderFieldPlotModal();
      } catch (err) {
        if (err?.farmPlots) {
          visitingPlayer.farmPlots = normalizeFarmPlots(err.farmPlots);
          plaza?.setFarmPlotsVisual?.(visitingPlayer.farmPlots, getUnlockedPlots(visitingPlayer));
          renderFieldPlotModal();
        }
        fb.textContent = err?.message || "幫同學種植失敗，請稍後再試";
        fb.classList.add("is-err");
      } finally {
        fieldPlotSubmitting = false;
      }
      return;
    }
    profile.inventory[seed.id] -= 1;
    profile.farmPlots[activeFieldPlotIdx] = { seedId: seed.id, cropId: seed.cropId, plantedAt: Date.now(), bonusPct: 0 };
    fieldGoalSentence = pickRandomFarmSentence();
    await saveProfile(profile);
    plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
    $("fieldTypingInput").value = "";
    fb.textContent = `🌱 已種下「${seed.nameZh}」！打出農務詞照顧它就會長大～`;
    fb.classList.remove("is-err");
    renderFieldPlotModal();
    return;
  }

  const info = getCropGrowthInfo(slot);
  if (info.ready) {
    if (isVisitFarm) {
      fb.textContent = `🌾 這是「${ownerName}」的成熟作物，訪客不能收成喔！收成留給原主人～`;
      fb.classList.add("is-err");
      return;
    }
    if (!fieldGoalSentence || !fieldGoalExplain) rollNextFarmGoal("");
    const harvestIntent = classifyTypingIntent(fieldGoalSentence, val, { lang: fieldGoalLang });
    if (harvestIntent.mode === "exact") {
      profile.inventory[info.crop.id] = (profile.inventory[info.crop.id] || 0) + 1;
      profile.farmPlots[activeFieldPlotIdx] = null;
      rollNextFarmGoal(fieldGoalSentence);
      await saveProfile(profile);
      renderHud();
      townAudio.playSfx("harvest");
      plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
      $("fieldTypingInput").value = "";
      fb.textContent = `🎉 已收成「${info.crop.nameZh}」放進背包！`;
      fb.classList.remove("is-err");
      showToast(`🌾 收成「${info.crop.nameZh}」放進背包囉！`);
      renderFieldPlotModal();
      return;
    }
    fb.textContent = `請打出上面的「${fieldGoalSentence}」（${fieldGoalExplain}）收進背包喔！`;
    fb.classList.add("is-err");
    return;
  }

  // Growing: check typing prompt (graded Mandarin idioms/words or English words/phrases)!
  const intent = classifyTypingIntent(fieldGoalSentence, val, { lang: fieldGoalLang });
  if (intent.mode === "exact") {
    if (isVisitFarm) {
      if (isGuestProfile(profile)) {
        fb.textContent = "試玩訪客無法幫同學照顧作物喔，請先登入帳號！";
        fb.classList.add("is-err");
        return;
      }
      fieldPlotSubmitting = true;
      try {
        const res = await visitFarmCare({
          targetUid: visitingPlayer.uid,
          plotIdx: activeFieldPlotIdx,
        });
        let visitMat = null;
        if (res.fallback) {
          slot.bonusPct = Math.min(100, Number(slot.bonusPct || 0) + info.boostPct);
          slot.caredBy = profile.displayName || "同學";
          visitMat = grantTier1RawMaterial(profile, 1);
          profile.coins = (profile.coins || 0) + 1;
          profile.xp = (profile.xp || 0) + 6;
          await saveProfile(profile);
        } else {
          visitingPlayer.farmPlots = normalizeFarmPlots(res.farmPlots);
          visitMat = grantTier1RawMaterial(profile, 1);
          if (Number.isFinite(res.xp)) profile.xp = res.xp;
          profile.coins = (profile.coins || 0) + 1;
          await saveProfile(profile);
        }
        const updatedSlot = visitingPlayer.farmPlots[activeFieldPlotIdx];
        const afterInfo = updatedSlot ? getCropGrowthInfo(updatedSlot) : { ready: true, pct: 100 };
        fieldGoalSentence = pickRandomFarmSentence();
        renderHud();
        plaza?.setFarmPlotsVisual?.(visitingPlayer.farmPlots, getUnlockedPlots(visitingPlayer));
        plaza?.triggerPlayerEmote?.("cheer_jump", 0.9);
        $("fieldTypingInput").value = "";
        const mTxt = visitMat ? `${visitMat.name}+${visitMat.amount}` : "原料+1";
        fb.textContent = afterInfo.ready
          ? `🎉 +${info.boostPct}%！已幫「${ownerName}」把作物照顧成熟囉～收成留給原主人吧！（🌿 ${mTxt}、+1🪙、+6XP）`
          : `💧 幫「${ownerName}」${val}成功！成長 +${info.boostPct}%（目前 ${afterInfo.pct}%），獎勵 🌿 ${mTxt}、+1🪙、+6XP！`;
        fb.classList.remove("is-err");
        renderFieldPlotModal();
      } catch (err) {
        if (err?.farmPlots) {
          visitingPlayer.farmPlots = normalizeFarmPlots(err.farmPlots);
          plaza?.setFarmPlotsVisual?.(visitingPlayer.farmPlots, getUnlockedPlots(visitingPlayer));
          renderFieldPlotModal();
        }
        fb.textContent = err?.message || "幫同學照顧作物失敗，請稍後再試";
        fb.classList.add("is-err");
      } finally {
        fieldPlotSubmitting = false;
      }
      return;
    }
    slot.bonusPct = Math.min(100, Number(slot.bonusPct || 0) + info.boostPct);
    const farmMat = grantTier1RawMaterial(profile, 1);
    profile.coins = (profile.coins || 0) + 1;
    profile.xp = (profile.xp || 0) + 6;
    const afterInfo = getCropGrowthInfo(slot);
    fieldGoalSentence = pickRandomFarmSentence();
    await saveProfile(profile);
    renderHud();
    townAudio.playSfx("plant");
    plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
    plaza?.triggerPlayerEmote?.("cheer_jump", 0.9);
    $("fieldTypingInput").value = "";
    fb.textContent = afterInfo.ready
      ? `🎉 +${info.boostPct}%！作物成熟囉，打出新題目就能收成！（🌿 ${farmMat.name}+${farmMat.amount}）`
      : `💧 ${val}成功！成長 +${info.boostPct}%（目前 ${afterInfo.pct}%），獎勵 🌿 ${farmMat.name}+${farmMat.amount}、+1🪙、+6XP！`;
    fb.classList.remove("is-err");
    renderFieldPlotModal();
    return;
  }
  if (intent.mode === "typo") {
    const pairs = intent.diffChars.slice(0, 3).map((p) => `「${p.got}→${p.exp}」`).join("、");
    fb.textContent = pairs ? `差一點點喔！檢查一下 ${pairs}，改好再送出～` : "字數或文字跟上面的句子有點不一樣，再檢查一下喔！";
    fb.classList.add("is-err");
    return;
  }
  fb.textContent = `請打出「${fieldGoalSentence}」照顧作物讓它長大喔！`;
  fb.classList.add("is-err");
}

function countReadyCrops() {
  if (!profile) return 0;
  const plots = normalizeFarmPlots(profile.farmPlots);
  const now = Date.now();
  let n = 0;
  for (let i = 0; i < 5; i++) {
    if (!isPlotUnlocked(i)) continue;
    const slot = plots[i];
    if (!slot) continue;
    if (getCropGrowthInfo(slot, now).ready) n++;
  }
  return n;
}

function renderFarmPlots(typed = "") {
  const grid = $("farmPlotsGrid");
  const seedsBar = $("farmSeedsBar");
  if (!grid || !profile) return;
  const now = Date.now();
  const unlocked = Math.max(0, Math.min(5, Number(profile.unlockedFarmPlots) || 0));
  if (seedsBar) {
    const seedsOwned = ALL_SHOP_ITEMS
      .filter((it) => it.isSeed && (profile.inventory?.[it.id] || 0) > 0)
      .map((it, i) => `${i + 1}. ${it.emoji} ${it.nameZh} ×${profile.inventory[it.id]}`);
    const nextPrice = unlocked < 5 ? `｜下一塊農地：${FARM_PLOT_PRICES[unlocked]} 🪙（打「買農地」）` : "｜5 塊農地已全開墾！";
    seedsBar.textContent = (seedsOwned.length
      ? `你的種子：${seedsOwned.join(" · ")}`
      : "還沒有種子，去「🛍️ 商店」買種子") + nextPrice;
  }
  const norm = String(typed || "").trim();
  const cards = [];
  for (let i = 0; i < 5; i++) {
    if (i >= unlocked) {
      const price = FARM_PLOT_PRICES[i] || 280;
      const isNext = i === unlocked;
      const hl = isNext && norm && "買農地".startsWith(norm);
      cards.push(`
        <div class="tt-farm-card is-locked${hl ? " is-match" : ""}">
          <div class="tt-farm-stage-art">🔒</div>
          <strong>第 ${i + 1} 塊農地</strong>
          ${isNext ? `<span class="nowrap">🪙 ${price}</span><span class="tt-cmd-chip">買農地</span>` : `<span>需先買第 ${i} 塊</span>`}
        </div>
      `);
      continue;
    }
    const slot = profile.farmPlots[i];
    if (!slot) {
      cards.push(`
        <div class="tt-farm-card is-soil">
          <div class="tt-farm-stage-art">🟫</div>
          <strong>第 ${i + 1} 塊農地</strong>
          <span class="tt-cmd-chip">種 1</span>
        </div>
      `);
      continue;
    }
    const info = getCropGrowthInfo(slot, now);
    const { crop, pct, ready } = info;
    const stageCls = ready ? "stage-4" : pct >= 65 ? "stage-3" : pct >= 30 ? "stage-2" : "stage-1";
    const stageIco = ready ? (crop?.emoji || "🌾") : pct >= 65 ? "🌿" : pct >= 30 ? "🌱" : "🌰";
    const stageLabel = ready
      ? `<span class="tt-cmd-chip">收成</span>`
      : `<span>成長 ${pct}%</span><small style="opacity:.75;">進田打字照顧</small>`;
    const hl = ready && norm && "收成".startsWith(norm);
    cards.push(`
      <div class="tt-farm-card ${ready ? "is-ready" : ""}${hl ? " is-match" : ""}">
        <div class="tt-farm-stage-art ${stageCls}">${stageIco}</div>
        <strong>${escapeHtml(crop?.nameZh || "作物")}</strong>
        <span>${stageLabel}</span>
        <div class="tt-farm-bar"><div class="tt-farm-fill" style="width:${pct}%"></div></div>
      </div>
    `);
  }
  grid.innerHTML = cards.join("");
}

async function handleFarmTypingSubmit(rawValue) {
  const val = String(rawValue || "").trim();
  if (!val) return;
  const fb = $("farmFeedback");
  const now = Date.now();
  const unlocked = Math.max(0, Math.min(5, Number(profile.unlockedFarmPlots) || 0));

  if (val === "買農地" || val === "開墾" || val === "買地") {
    if (unlocked >= 5) {
      fb.textContent = "5 塊農地都已經買齊囉！";
      fb.classList.add("is-err");
      return;
    }
    const isAdmin = profile.role === "admin";
    const price = FARM_PLOT_PRICES[unlocked];
    if (!isAdmin && (profile.coins || 0) < price) {
      fb.textContent = `金幣不夠買第 ${unlocked + 1} 塊農地喔！需要 ${price} 🪙（目前 ${profile.coins || 0}）。`;
      fb.classList.add("is-err");
      return;
    }
    if (!isAdmin) profile.coins -= price;
    profile.unlockedFarmPlots = unlocked + 1;
    if (!Array.isArray(profile.unlockedPlots) || profile.unlockedPlots.length !== 5) {
      profile.unlockedPlots = Array.from({ length: 5 }, (_, idx) => idx < profile.unlockedFarmPlots);
    } else {
      const nextFree = profile.unlockedPlots.findIndex((x) => !x);
      if (nextFree >= 0) profile.unlockedPlots[nextFree] = true;
      profile.unlockedFarmPlots = profile.unlockedPlots.filter(Boolean).length;
    }
    await saveProfile(profile);
    renderHud();
    plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
    $("farmTypingInput").value = "";
    fb.textContent = `🎉 已買下第 ${profile.unlockedFarmPlots} 塊農地！（${isAdmin ? "管理員免費" : `-${price} 🪙`}）快放種子種下去吧！`;
    fb.classList.remove("is-err");
    showToast(`🌾 已開墾第 ${profile.unlockedFarmPlots} 塊農地！`);
    renderFarmPlots("");
    return;
  }

  if (val === "收成") {
    let harvested = 0;
    let waitingTyping = 0;
    const gainedNames = [];
    profile.farmPlots = profile.farmPlots.map((slot, idx) => {
      if (!slot || idx >= unlocked) return slot;
      const info = getCropGrowthInfo(slot, now);
      if (info.ready && info.crop) {
        profile.inventory[info.crop.id] = (profile.inventory[info.crop.id] || 0) + 1;
        harvested++;
        gainedNames.push(info.crop.nameZh);
        return null;
      }
      return slot;
    });
    if (harvested === 0) {
      fb.textContent = "還沒成熟喔！走到田裡打字就能加速長大～";
      fb.classList.add("is-err");
    } else {
      await saveProfile(profile);
      renderHud();
      plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
      fb.textContent = `🎉 收成了 ${gainedNames.join("、")}，已放進背包！`;
      fb.classList.remove("is-err");
      showToast(`🌾 收成了 ${gainedNames.join("、")}！`);
      renderPortrait(activeLandmark, "happy");
    }
    $("farmTypingInput").value = "";
    renderFarmPlots("");
    return;
  }

  // Plant a seed from inventory into an unlocked empty plot (supports 種 1 / seed name)
  let seed = null;
  const seedNumMatch = val.match(/^(?:種|種植)?\s*(\d+)$/);
  if (seedNumMatch) {
    const ownedSeeds = ALL_SHOP_ITEMS.filter((x) => x.isSeed && (profile.inventory?.[x.id] || 0) > 0);
    const sIdx = Number(seedNumMatch[1]) - 1;
    if (sIdx >= 0 && sIdx < ownedSeeds.length) seed = ownedSeeds[sIdx];
  }
  if (!seed) {
    seed = ALL_SHOP_ITEMS.find((x) => x.isSeed && (x.nameZh === val || x.nameEn.toLowerCase() === val.toLowerCase()));
  }
  if (!seed) {
    fb.textContent = "請打「買農地」、「種 1」、種子名稱，或打「收成」！";
    fb.classList.add("is-err");
    return;
  }
  if (unlocked === 0) {
    fb.textContent = `還沒有農地喔！先打「買農地」（${FARM_PLOT_PRICES[0]} 🪙）開墾第 1 塊吧！`;
    fb.classList.add("is-err");
    return;
  }
  if (!(profile.inventory[seed.id] > 0)) {
    fb.textContent = `背包沒有${seed.nameZh}喔，先去商店分頁買種子吧！`;
    fb.classList.add("is-err");
    return;
  }
  let emptyIdx = -1;
  for (let i = 0; i < unlocked; i++) {
    if (!profile.farmPlots[i]) { emptyIdx = i; break; }
  }
  if (emptyIdx === -1) {
    fb.textContent = unlocked < 5
      ? `已買的 ${unlocked} 塊田都種滿囉，可以打「買農地」或等長好打「收成」！`
      : "5 塊田都種滿囉，先打「收成」吧！";
    fb.classList.add("is-err");
    return;
  }
  profile.inventory[seed.id] -= 1;
  profile.farmPlots[emptyIdx] = { seedId: seed.id, cropId: seed.cropId, plantedAt: now, bonusPct: 0 };
  await saveProfile(profile);
  plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
  $("farmTypingInput").value = "";
  fb.textContent = `🌱 已在第 ${emptyIdx + 1} 塊田種下「${seed.nameZh}」！走到這塊田裡打字就能加速長大～`;
  fb.classList.remove("is-err");
  renderFarmPlots("");
}

function openDecorModal(typed = "") {
  const modal = $("decorModal");
  const grid = $("decorGrid");
  modal.classList.remove("hidden");
  $("decorCoinsBanner").textContent = `🪙 目前金幣：${profile.coins || 0}（營業建築每種限蓋 1 間，可巡店採集原料）`;
  const norm = String(typed || "").trim();
  grid.innerHTML = DECOR_SHOP_ITEMS.map((d) => {
    const isMatch = norm && d.nameZh.startsWith(norm);
    const isBiz = Boolean(BUILDING_RENT_MAP[d.type]);
    const ownedBiz = isBiz && countUserBusinessBuilding(d.type, profile) >= 1;
    const lightTag = d.lightDesc ? `<span class="tt-decor-light-tag">${escapeHtml(d.lightDesc)}</span>` : "";
    const bizTag = isBiz ? `<span class="tt-decor-light-tag">${ownedBiz ? "已蓋 1/1" : "限 1 間・巡店"}</span>` : "";
    return `
      <div class="tt-decor-card ${isMatch ? "is-match" : ""}${ownedBiz ? " is-owned" : ""}">
        <span class="tt-decor-ico">${d.emoji}</span>
        <strong>${escapeHtml(d.nameZh)}</strong>
        ${lightTag}${bizTag}
        <span class="tt-decor-price">${ownedBiz ? "已擁有" : `🪙 ${d.price}`}</span>
      </div>
    `;
  }).join("");
  if (!isTouchDevice) setTimeout(() => $("decorTypingInput")?.focus(), 40);
}

async function handleDecorTypingSubmit(rawValue) {
  const val = String(rawValue || "").trim();
  if (!val) return;
  const fb = $("decorFeedback");
  if (isAdBlockTriggerText(val)) {
    const abRes = await tryBuyHiddenAdBlock("decor");
    if (abRes.handled) {
      $("decorTypingInput").value = "";
      fb.textContent = abRes.msg;
      fb.classList.toggle("is-err", !abRes.ok);
      openDecorModal("");
      return;
    }
  }
  const item = DECOR_SHOP_ITEMS.find((d) => d.nameZh === val);
  if (!item) {
    fb.textContent = "找不到這個物件，請打出完整名稱！";
    fb.classList.add("is-err");
    return;
  }
  if (BUILDING_RENT_MAP[item.type] && countUserBusinessBuilding(item.type, profile) >= 1) {
    fb.textContent = `🏠 每種營業建築限蓋 1 間，你已經有「${item.nameZh}」囉！`;
    fb.classList.add("is-err");
    return;
  }
  const isAdmin = profile.role === "admin";
  if (!isAdmin && (profile.coins || 0) < item.price) {
    fb.textContent = `金幣還差 ${item.price - (profile.coins || 0)} 🪙，到「🏗️ 知識城鎮」升級建築產線領稅收吧！`;
    fb.classList.add("is-err");
    return;
  }
  const hadNoLampsBefore = (item.type === "lamp" || item.type === "hangLantern") && Number(plaza?.getNightVisionState?.()?.totalLamps || 0) === 0;
  const ok = plaza?.buyAndPlacePropNearPlayer?.(item.type);
  if (!ok) {
    fb.textContent = "這裡擺不下去，換個位置試試！";
    fb.classList.add("is-err");
    return;
  }
  if (!isAdmin) profile.coins -= item.price;
  await saveProfile(profile);
  renderHud();
  $("decorTypingInput").value = "";
  townAudio.playSfx("buy");
  townAudio.playSfx("place");
  fb.textContent = `✅ 已購買「${item.nameZh}」，擺進你的小鎮囉！`;
  fb.classList.remove("is-err");
  if (hadNoLampsBefore) {
    showToast(`✨ 裝上第一盞「${item.nameZh}」！終於不用學南齊江泌爬屋頂「隨月讀書」、北宋陸佃「映月讀書」啦～`, 5000);
  } else {
    showToast(`🏠 新佈置：${item.emoji} ${item.nameZh}！`);
  }
  openDecorModal("");
}

function renderShopItems(typed = "") {
  const grid = $("shopItemsGrid");
  if (!grid || !activeLandmark) return;
  const items = activeLandmark.shopItems || [];
  const norm = String(typed || "").trim().toLowerCase();
  grid.innerHTML = items.map((it) => {
    const nm = profile?.lang === "en" ? it.nameEn : it.nameZh;
    const isMatch = norm && nm.toLowerCase().startsWith(norm);
    return `
      <div class="tt-shop-card ${isMatch ? "is-match" : ""}">
        <div class="tt-shop-head">
          <span class="tt-shop-emoji">${it.emoji}</span>
          <span class="tt-shop-name">${escapeHtml(nm)}</span>
          <span class="tt-shop-price">🪙 ${it.price}</span>
        </div>
        <div class="tt-shop-desc">${escapeHtml(it.descZh)}</div>
      </div>
    `;
  }).join("");
  if (items.length > 0 && $("shopTypingInput")) {
    $("shopTypingInput").placeholder = `打出商品名稱結帳…`;
  }
}

async function handleShopTypingSubmit(rawValue) {
  if (!activeLandmark) return;
  const val = String(rawValue || "").trim();
  if (!val) return;
  const items = activeLandmark.shopItems || [];
  const item = items.find((x) =>
    x.nameZh === val || x.nameEn.toLowerCase() === val.toLowerCase()
  );
  const fb = $("shopFeedback");
  if (!item) {
    fb.textContent = "找不到這個商品喔，請打出完整的商品名稱！";
    fb.classList.add("is-err");
    return;
  }
  const isAdmin = profile.role === "admin";
  if (!isAdmin && (profile.coins || 0) < item.price) {
    fb.textContent = `金幣不夠喔！還差 ${item.price - profile.coins} 🪙，打字讓「🏗️ 知識城鎮」結算稅收吧！`;
    fb.classList.add("is-err");
    return;
  }
  if (!isAdmin) profile.coins -= item.price;
  if (item.visits) {
    profile.visitTickets = (profile.visitTickets || 0) + Number(item.visits || 1);
    const boughtTrainKey = TICKET_ID_TO_TRAIN_KEY[item.id];
    if (boughtTrainKey) setActiveTrainType(boughtTrainKey);
    await saveProfile(profile);
    renderHud();
    renderPortrait(activeLandmark, "happy");
    $("shopTypingInput").value = "";
    renderShopItems("");
    fb.textContent = `🎫 已買到「${item.nameZh}」！增加 ${item.visits} 次參訪機會（目前共 ${profile.visitTickets} 次），切到「🚉 搭車」出發吧！`;
    fb.classList.remove("is-err");
    showToast(`🎫 已買「${item.nameZh}」！（共 ${profile.visitTickets} 次參訪）`);
    return;
  }
  profile.inventory[item.id] = (profile.inventory[item.id] || 0) + 1;
  if (activeLandmark.key === "bakery") profile.questStats.bought_bakery = (profile.questStats.bought_bakery || 0) + 1;
  if (activeLandmark.key === "bookshop") profile.questStats.bought_bookshop = (profile.questStats.bought_bookshop || 0) + 1;
  await saveProfile(profile);
  renderHud();
  renderPortrait(activeLandmark, "happy");
  $("shopTypingInput").value = "";
  renderShopItems("");
  fb.textContent = `✅ 已購買「${item.nameZh}」，放進 🎒 背包囉！`;
  fb.classList.remove("is-err");
  showToast(`🛍️ 已購買「${item.nameZh}」！`);
  if (item.effect?.openWardrobe) {
    closeTypingPanel();
    openWardrobeModal();
  }
}

async function openLandmarkInteraction(landmark, initialTab = "chat") {
  if (!landmark || !profile) return;
  if (visitingPlayer) {
    showToast("👀 參觀同學的小鎮只能走動喔！", 2000);
    return;
  }
  if (previewFullTownOn) {
    showToast("🌄 欣賞模式僅供瀏覽喔，按「↩ 結束欣賞」就能進店打字！", 2400);
    return;
  }
  if (landmark.isTheater) {
    openTheaterApp("studio");
    return;
  }
  closeAllFloatingPanels("typing");
  activeLandmark = landmark;
  syncSceneAudio();
  panelOpen = true;
  shopChatTurns = 0;
  currentTurnMistakes = 0;
  isChatSubmitting = false;
  refreshHarvestBannerForTurn(landmark.key);
  chatReqSeq += 1;
  if (autoCloseTimer) { clearTimeout(autoCloseTimer); autoCloseTimer = 0; }
  $("shopDoneBar")?.classList.add("hidden");
  if ($("goalBox")) $("goalBox").classList.remove("hidden");
  if ($("typingInput")) $("typingInput").disabled = false;
  if ($("btnSubmitTyping")) $("btnSubmitTyping").disabled = false;
  keysDown.clear();
  plaza?.setPlayerMoveLock?.(true);
  $("coinRewardBar").classList.add("hidden");
  applySceneBackdrop($("rpgDimBackdrop"), landmark?.key || "");
  setShopBodyClass(true, landmark?.key || "");
  $("rpgDimBackdrop").classList.remove("hidden");
  $("typingPanel").classList.remove("hidden");

  const hasShop = Array.isArray(landmark.shopItems) && landmark.shopItems.length > 0;
  const isPost = landmark.key === "postoffice";
  const isStation = Boolean(landmark.isStation);
  const isTownhall = landmark.key === "townhall";
  const showFarmTab = false; // Farming happens directly inside the 5 real 3D farmland beds!
  $("rpgModeTabs").classList.toggle("hidden", !hasShop && !showFarmTab && !isPost && !isStation && !isTownhall);
  $("tabDlgFarm").classList.toggle("hidden", !showFarmTab);
  $("tabDlgStation")?.classList.toggle("hidden", !isStation);
  $("tabDlgShop").classList.toggle("hidden", !hasShop);
  $("tabDlgQuests")?.classList.toggle("hidden", !isTownhall);
  $("tabDlgMailSend")?.classList.toggle("hidden", !isPost);
  $("tabDlgMailInbox")?.classList.toggle("hidden", !isPost);
  if (isPost) updateUnreadMailBadges();
  const autoTab = (initialTab === "farm") ? "shop" : initialTab;
  switchDlgTab(autoTab);

  $("npcPlace").textContent = `${landmark.icon} ${landmark.nameZh}`;
  $("npcReplyZh").classList.add("hidden");
  renderWordAlign(null);
  $("npcReplyText")?.classList.remove("hidden");
  $("npcBonusTip").classList.add("hidden");
  setFeedback("");

  // 開店優先恢復該店尚未答完的原題（防止關視窗重進免費洗題！）
  const openGrade = getEffectiveGrade();
  await ensureGradeQuestionBanks(openGrade).catch(() => false);
  if (!panelOpen || activeLandmark !== landmark) return;
  const savedPending = pendingDialogueByZone[landmark.key];
  if (
    savedPending &&
    savedPending.uid === (profile?.uid || "") &&
    savedPending.grade === openGrade &&
    savedPending.payload?.npcReply
  ) {
    activeChatLang = savedPending.lang || resolveTurnLang(0);
    syncDlgLangUi();
    goalHintLevel = Math.max(0, Math.min(2, Number(savedPending.hintLevel || 0)));
    applyDialoguePayload(savedPending.payload, { preserveHintLevel: true });
    renderPortrait(landmark, "happy");
    if (autoTab === "chat" && !isTouchDevice) setTimeout(() => $("typingInput")?.focus(), 40);
    return;
  }

  activeChatLang = resolveTurnLang(0);
  syncDlgLangUi();
  if (isFullAiModeActive()) {
    $("npcReplyText").textContent = "✨ 導師正在準備題目…";
    $("goalBox")?.classList.add("hidden");
    renderPortrait(landmark, "think");
    const aiPayload = await fetchNpcDialogue(landmark, "", activeChatLang);
    if (!panelOpen || activeLandmark !== landmark) return;
    applyDialoguePayload(aiPayload);
  } else {
    const isEnDistrict = activeHarvestPrompt?.district?.subject === "english";
    const wantHarvest = isEnDistrict || activeChatLang === "zh";
    const harvestPayload = wantHarvest ? buildMaterialHarvestDialogue(landmark) : null;
    if (harvestPayload && isEnDistrict) {
      activeChatLang = "en";
      syncDlgLangUi();
    }
    if (wantHarvest && !isEnDistrict) shopHarvestTurnCount += 1;
    const payload = harvestPayload || buildLocalFallbackReply({
      landmark,
      lang: activeChatLang,
      difficulty: getAutoDifficulty(),
      grade: openGrade,
      weakChars: getTopWeakChars(3),
    });
    applyDialoguePayload(payload);
  }
  renderPortrait(landmark, "happy");
  if (autoTab === "chat" && !isTouchDevice) setTimeout(() => $("typingInput")?.focus(), 40);
}

async function performSkipGoal(reqLandmark = activeLandmark, reqSeq = null) {
  if (!reqLandmark || shopChatTurns >= MAX_SHOP_CHAT_TURNS) return;
  const cost = getSkipGoalCost();
  if (cost > 0 && (profile?.coins || 0) < cost) {
    setFeedback(`金幣不夠換題喔（需要 ${cost} 🪙）！點「💡 提示」免費，看參考答案照打一樣可以採集原料並結算城鎮稅收喔！`, true);
    return;
  }
  if (cost > 0) {
    profile.coins = Math.max(0, (profile.coins || 0) - cost);
    setSkipGoalStreak(skipGoalStreak + 1);
    renderHud();
    saveProfile(profile).catch(() => {});
  }
  currentTurnMistakes = 0;
  refreshHarvestBannerForTurn(reqLandmark.key);
  let nextSkipLang = rollLangByGrade();
  const isEnDistrict = activeHarvestPrompt?.district?.subject === "english";
  let nextPayload;
  if (isFullAiModeActive()) {
    nextPayload = await fetchNpcDialogue(reqLandmark, "", nextSkipLang);
  } else {
    const useHarvest = (nextSkipLang === "zh" || isEnDistrict) && Math.random() < 0.65;
    const hp = useHarvest ? buildMaterialHarvestDialogue(reqLandmark) : null;
    if (hp && isEnDistrict) nextSkipLang = "en";
    nextPayload = hp || buildLocalFallbackReply({
      landmark: reqLandmark,
      lang: nextSkipLang,
      difficulty: getAutoDifficulty(),
      grade: getEffectiveGrade(),
      weakChars: getTopWeakChars(3),
    });
  }
  if (!panelOpen || activeLandmark !== reqLandmark) return;
  if (reqSeq !== null && reqSeq !== chatReqSeq) return;
  activeChatLang = nextSkipLang;
  syncDlgLangUi();
  applyDialoguePayload(nextPayload);
  if ($("typingInput")) $("typingInput").value = "";
  if (cost > 0) {
    setFeedback(`已花費 ${cost} 🪙 換一題新的！（下次換題需 ${getSkipGoalCost()} 🪙，點「💡 提示」免費喔～）`);
  } else {
    setFeedback("已幫你換一題新的囉！");
  }
}

function closeTypingPanel() {
  panelOpen = false;
  activeLandmark = null;
  if (farmTickTimer) { clearInterval(farmTickTimer); farmTickTimer = 0; }
  if (autoCloseTimer) { clearTimeout(autoCloseTimer); autoCloseTimer = 0; }
  shopChatTurns = 0;
  shopHarvestTurnCount = 0;
  if ($("typingInput")) $("typingInput").disabled = false;
  if ($("btnSubmitTyping")) $("btnSubmitTyping").disabled = false;
  applySceneBackdrop($("rpgDimBackdrop"), "");
  setShopBodyClass(false);
  $("rpgDimBackdrop").classList.add("hidden");
  $("typingPanel").classList.add("hidden");
  plaza?.setPlayerMoveLock?.(false);
  updateProximity();
  syncSceneAudio();
}

function pushHistory(key, role, text) {
  if (!npcHistory[key]) npcHistory[key] = [];
  npcHistory[key].push({ role, text: String(text || "").slice(0, 140) });
  if (npcHistory[key].length > 8) npcHistory[key].splice(0, npcHistory[key].length - 8);
}

const VALID_REPEATED_WORDS = new Set([
  "謝謝", "拜拜", "哈哈", "好好", "對對", "汪汪", "喵喵", "嘎嘎",
  "媽媽", "爸爸", "哥哥", "姊姊", "姐姐", "弟弟", "妹妹", "爺爺", "奶奶",
  "乖乖", "慢慢", "快快", "常常", "天天", "看看", "想想", "試試", "走走", "玩玩",
  "棒棒", "讚讚", "加油",
]);

function isSpamOrGibberish(raw) {
  const s = String(raw || "").trim().replace(/[\s\u3000，。！？、,.!?]/g, "");
  if (s.length < 2) return true;
  if (VALID_REPEATED_WORDS.has(s)) return false;
  if (/^(.)\1{2,}$/.test(s)) return true; // 啊啊啊 / aaaa (allow 2-char legit words!)
  if (/^(asdf|qwer|zxcv|1234|5678|abcd|hjkl)+$/i.test(s)) return true; // 鍵盤亂敲
  if (/[ㄅ-ㄩ]{2,}/.test(s)) return true; // 只有未選字的注音
  return false;
}

function grantTier1RawMaterial(p, amount = 1) {
  const te = ensureTownEngineDefaults(p);
  const { district } = getActiveDistrictAndState(p);
  if (!te || !district) return { id: "mat_grass", name: "草原牧草", amount: 0, targetName: "" };
  const { mat: picked, targetName } = pickSmartTier1Material(p, district);
  if (!picked) return { id: "mat_grass", name: "草原牧草", amount: 0, targetName: "" };
  const n = Math.max(1, Math.floor(Number(amount) || 1));
  te.materials[picked.id] = (te.materials[picked.id] || 0) + n;
  return { id: picked.id, name: picked.name, amount: n, targetName };
}

let shopHarvestTurnCount = 0;

function buildMaterialHarvestDialogue(landmark) {
  if (!activeHarvestPrompt?.material || !activeHarvestPrompt?.promptText) return null;
  const m = activeHarvestPrompt.material;
  const d = activeHarvestPrompt.district;
  const sentence = String(activeHarvestPrompt.promptText || "").trim();
  if (!sentence) return null;
  const concept = String(m.encyclopediaConcept || m.typingPrompt || "").trim();
  const isEnDistrict = d?.subject === "english";
  const leadIcon = isEnDistrict ? "⚓" : (d?.subject === "math" ? "📐" : "🌿");
  return {
    npcReply: `${leadIcon} 來採集「${m.name}」吧！${concept || "打出下方概念句子即可收穫原料並觸發城鎮稅收！"}`,
    npcReplyIsZh: true,
    bonusTip: isEnDistrict
      ? "英語採集：原料 +1 · XP ×1.2"
      : (landmark?.bonusTipZh || "打字採原料＋自動收稅"),
    mood: "happy",
    typingGoal: {
      sentence,
      knowledge: concept,
      kind: "material_harvest",
      goalLang: isEnDistrict ? "en" : "zh",
      materialId: m.id,
    },
    source: "material_harvest",
  };
}

function refreshHarvestBannerForTurn(landmarkKey = activeLandmark?.key || "") {
  const el = $("harvestMaterialBanner");
  if (!el || !profile) return;
  const te = ensureTownEngineDefaults(profile);
  activeHarvestPrompt = pickHarvestMaterialPrompt(profile, getEffectiveGrade(profile), landmarkKey);
  if (!activeHarvestPrompt?.material) {
    el.classList.add("hidden");
    return;
  }
  const m = activeHarvestPrompt.material;
  const boostLeft = Math.max(0, DAILY_BOOST_ROUNDS - (te?.dailyBoost?.used || 0));
  const boostBadge = boostLeft > 0
    ? `<span class="tt-tp-hud-boost">🔥 每日雙倍原料（剩 ${boostLeft}/${DAILY_BOOST_ROUNDS}）</span>`
    : `<span class="tt-tp-hud-tax">🌿 1× 穩定採集</span>`;
  el.innerHTML = `<span title="${escapeHtml(m.encyclopediaConcept || "")}"><img src="${escapeHtml(m.sprite)}" alt="" /> 本回合採集：<b>${escapeHtml(m.name)}</b>（${escapeHtml(activeHarvestPrompt.promptText || m.typingPrompt || m.name)}）</span>${boostBadge}`;
  el.classList.remove("hidden");
}

async function handleTypingSubmit(rawValue, elapsedSec) {
  const val = String(rawValue || "").trim();
  if (!val || !activeLandmark || shopChatTurns >= MAX_SHOP_CHAT_TURNS || isChatSubmitting) return;
  const reqLandmark = activeLandmark;
  const mySeq = ++chatReqSeq;
  isChatSubmitting = true;
  try {

  // 防刷經驗冷卻 (1.5s) 與重複洗版檢查（依建築分開記錄）
  const now = Date.now();
  const isDuplicate = val === lastSubmittedByZone[activeLandmark.key];
  const isTooFast = (now - lastRewardAt) < 1500;
  const isGibberish = isSpamOrGibberish(val);

  // Free water/rest at Fountain or Gazebo to prevent energy deadlock!
  if ((activeLandmark.key === "fountain" || activeLandmark.key === "gazebo") && (val === "喝水" || val === "休息")) {
    const waitMs = 60_000 - (now - lastFreeRestAt);
    if (waitMs > 0) {
      setFeedback(`稍微休息一下，再等 ${Math.ceil(waitMs / 1000)} 秒就能再免費補能量囉！`);
      return;
    }
    lastFreeRestAt = now;
    profile.energy = Math.min(profile.maxEnergy || 100, (profile.energy || 0) + 15);
    await saveProfile(profile);
    renderHud();
    setFeedback("💧 喝了一口清涼的水，免費恢復 +15 ⚡ 能量！");
    renderPortrait(activeLandmark, "happy");
    showToast("💧 免費恢復 +15 ⚡ 能量！");
    return;
  }

  const lv = getAutoDifficulty();
  const meta = DIFFICULTY_META[lv] || DIFFICULTY_META[1];
  const lowEnergyMode = (profile.energy || 0) < meta.energyCost;

  const lang = currentGoal?.goalLang || activeChatLang || profile.lang || "zh";
  const hasGoal = Boolean(currentGoal && currentGoal.sentence);

  // 若學生卡關想跳過目前題目，打「換一句／換一題／跳過」走與按鈕相同的收費換題機制
  if (val === "換一句" || val === "換一題" || val === "跳過") {
    await performSkipGoal(reqLandmark, mySeq);
    return;
  }

  let acc = 100;
  const charCount = val.length;
  let isGoalExact = false;
  let isFreeTyping = false;
  let eduIndependentBonus = false;
  let eduKnowledgeNote = "";
  let preloadedAiPayload = null;
  const stuGradeNow = getEffectiveGrade();
  const taskKind = currentGoal?.kind || "copy";
  const isEduTask = (taskKind === "cloze" || taskKind === "scenario");
  const canCallAiNow = !isGuestProfile(profile) && !isGibberish && !containsProfanity(val);
  const prevQuestionText = String($("npcReplyText")?.textContent || "").trim();

function recordEduAttempt({ landmarkKey, domainKey, kind, lang, question, studentAns, refAns, knowledge, passed, hintLevel, feedback }) {
  if (!profile || isGuestProfile(profile)) return;
  const cleanAns = containsProfanity(studentAns) ? "[已過濾]" : String(studentAns || "").trim().slice(0, 120);
  appendEduAttemptToProfile(profile, {
    landmarkKey,
    domainKey,
    kind,
    lang,
    question,
    studentAns: cleanAns,
    refAns,
    knowledge,
    passed,
    hintLevel,
    feedback,
  });
}

  if (isFullAiModeActive() && canCallAiNow) {
    // 手動開啟 AI 模式：題目與批改一律交由 AI 處理（且先判斷 pass，答錯不發獎也不扣回合！）
    isFreeTyping = true;
    eduIndependentBonus = isEduTask && goalHintLevel < 2;
    setFeedback("✨ 導師正在批改回答…");
    renderPortrait(reqLandmark, "think");
    const nextTurnLangTry = resolveTurnLang(shopChatTurns + 1);
    preloadedAiPayload = await fetchNpcDialogue(reqLandmark, val, nextTurnLangTry, { questionText: prevQuestionText });
    if (!panelOpen || activeLandmark !== reqLandmark || mySeq !== chatReqSeq) return;
    if (preloadedAiPayload?.pass === false) {
      currentTurnMistakes += 1;
      recordEduAttempt({
        landmarkKey: reqLandmark.key, kind: isEduTask ? taskKind : "ai", lang,
        question: prevQuestionText || currentGoal?.prompt || "",
        studentAns: val, refAns: currentGoal?.answer || currentGoal?.sentence || "",
        knowledge: currentGoal?.knowledge || "", passed: false, hintLevel: goalHintLevel,
        feedback: preloadedAiPayload.hint || preloadedAiPayload.npcReply || "",
      });
      saveProfile(profile).catch(() => {});
      renderNpcReplyLine(String(preloadedAiPayload.npcReply || "再多想一下喔！"), null, lang);
      setFeedback(preloadedAiPayload.hint ? `💡 提示：${preloadedAiPayload.hint}` : "再試著修正或補充想法送出看看喔！", true);
      renderPortrait(reqLandmark, "think");
      return;
    }
    if (isEduTask && stuGradeNow >= 4 && preloadedAiPayload?.source !== "local") {
      eduKnowledgeNote = preloadedAiPayload.knowledgeTip || "";
      if (!profile.eduStats) profile.eduStats = { independentHits: 0, hintedHits: 0, enExpressHits: 0 };
      if (eduIndependentBonus) profile.eduStats.independentHits += 1;
      else profile.eduStats.hintedHits += 1;
      if (lang === "en") profile.eduStats.enExpressHits += 1;
    }
    if (preloadedAiPayload?.source !== "local") {
      recordEduAttempt({
        landmarkKey: reqLandmark.key, kind: isEduTask ? taskKind : "ai", lang,
        question: prevQuestionText || currentGoal?.prompt || "",
        studentAns: val, refAns: currentGoal?.answer || currentGoal?.sentence || "",
        knowledge: preloadedAiPayload?.knowledgeTip || currentGoal?.knowledge || "",
        passed: true, hintLevel: goalHintLevel, feedback: preloadedAiPayload?.knowledgeTip || "",
      });
    }
  } else if (hasGoal && isEduTask) {
    // 混合模式（AI：關）：先比對標準答案／參考句／關鍵詞；比對不到且非亂打 → 自動呼叫 AI 批改！
    const normVal = normalizeText(val, { loose: true, lang });
    if (taskKind === "cloze") {
      const ans = String(currentGoal.answer || currentGoal.sentence || "").trim();
      const normAns = normalizeText(ans, { loose: true, lang });
      const matched = normAns && (normVal === normAns || normVal.includes(normAns));
      if (matched) {
        acc = 100;
        isGoalExact = true;
        eduIndependentBonus = goalHintLevel < 2;
        eduKnowledgeNote = currentGoal.knowledge || "";
        if (!profile.eduStats) profile.eduStats = { independentHits: 0, hintedHits: 0, enExpressHits: 0 };
        if (eduIndependentBonus) profile.eduStats.independentHits += 1;
        else profile.eduStats.hintedHits += 1;
        if (lang === "en") profile.eduStats.enExpressHits += 1;
        recordEduAttempt({
          landmarkKey: reqLandmark.key, kind: "cloze", lang,
          question: prevQuestionText || currentGoal.prompt || "",
          studentAns: val, refAns: ans, knowledge: eduKnowledgeNote,
          passed: true, hintLevel: goalHintLevel, feedback: "",
        });
      } else if (canCallAiNow) {
        setFeedback("✨ 比對不到標準答案，自動請 AI 老師幫你批改…");
        renderPortrait(reqLandmark, "think");
        const nextTurnLangTry = resolveTurnLang(shopChatTurns + 1);
        const aiRes = await fetchNpcDialogue(reqLandmark, val, nextTurnLangTry, { autoFallbackJudge: true, questionText: prevQuestionText });
        if (!panelOpen || activeLandmark !== reqLandmark || mySeq !== chatReqSeq) return;
        if (aiRes?.source !== "local") {
          if (aiRes?.pass === false) {
            currentTurnMistakes += 1;
            recordEduAttempt({
              landmarkKey: reqLandmark.key, kind: "cloze", lang,
              question: prevQuestionText || currentGoal.prompt || "",
              studentAns: val, refAns: ans, knowledge: currentGoal.knowledge || "",
              passed: false, hintLevel: goalHintLevel, feedback: aiRes.hint || aiRes.npcReply || "",
            });
            saveProfile(profile).catch(() => {});
            renderNpcReplyLine(String(aiRes.npcReply || "再想一想空格裡應該填什麼喔！"), null, lang);
            setFeedback(aiRes.hint ? `💡 提示：${aiRes.hint}` : "再試一次或點「💡 提示」喔！", true);
            renderPortrait(reqLandmark, "think");
            return;
          }
          preloadedAiPayload = aiRes;
          isFreeTyping = true;
          eduIndependentBonus = goalHintLevel < 2;
          eduKnowledgeNote = aiRes.knowledgeTip || currentGoal.knowledge || "";
          if (!profile.eduStats) profile.eduStats = { independentHits: 0, hintedHits: 0, enExpressHits: 0 };
          if (eduIndependentBonus) profile.eduStats.independentHits += 1;
          else profile.eduStats.hintedHits += 1;
          if (lang === "en") profile.eduStats.enExpressHits += 1;
          recordEduAttempt({
            landmarkKey: reqLandmark.key, kind: "cloze", lang,
            question: prevQuestionText || currentGoal.prompt || "",
            studentAns: val, refAns: ans, knowledge: eduKnowledgeNote,
            passed: true, hintLevel: goalHintLevel, feedback: aiRes.knowledgeTip || "",
          });
        } else {
          currentTurnMistakes += 1;
          recordEduAttempt({
            landmarkKey: reqLandmark.key, kind: "cloze", lang,
            question: prevQuestionText || currentGoal.prompt || "",
            studentAns: val, refAns: ans, knowledge: currentGoal.knowledge || "",
            passed: false, hintLevel: goalHintLevel, feedback: "與標準答案不符",
          });
          saveProfile(profile).catch(() => {});
          setFeedback(
            goalHintLevel === 0
              ? "再想一想空格裡應該填哪個詞喔！卡住可以點「💡 提示」～"
              : "差一點點！可以再點一次「💡 看參考答案」或換個詞試試看～",
            true
          );
          renderPortrait(reqLandmark, "think");
          return;
        }
      } else {
        currentTurnMistakes += 1;
        recordEduAttempt({
          landmarkKey: reqLandmark.key, kind: "cloze", lang,
          question: prevQuestionText || currentGoal.prompt || "",
          studentAns: val, refAns: ans, knowledge: currentGoal.knowledge || "",
          passed: false, hintLevel: goalHintLevel, feedback: "與標準答案不符",
        });
        saveProfile(profile).catch(() => {});
        setFeedback(
          goalHintLevel === 0
            ? "再想一想空格裡應該填哪個詞喔！卡住可以點「💡 提示」～"
            : "差一點點！可以再點一次「💡 看參考答案」或換個詞試試看～",
          true
        );
        renderPortrait(reqLandmark, "think");
        return;
      }
    } else if (taskKind === "scenario") {
      const normSample = normalizeText(currentGoal.sentence || "", { loose: true, lang });
      const exactSample = normSample && normVal === normSample;
      const kws = Array.isArray(currentGoal.keywords) ? currentGoal.keywords : [];
      const valLower = val.toLowerCase();
      const hitKw = kws.some((k) => k && valLower.includes(String(k).toLowerCase()));
      if (!isGibberish && (exactSample || (hitKw && (lang === "en" ? val.trim().split(/\s+/).length >= 2 : normVal.length >= 4)))) {
        // 命中參考句或關鍵詞且有一定完整度 → 零延遲直接過關！
        acc = 100;
        isGoalExact = true;
        eduIndependentBonus = goalHintLevel < 2;
        eduKnowledgeNote = currentGoal.knowledge || `參考說法：${currentGoal.sentence}`;
        if (!profile.eduStats) profile.eduStats = { independentHits: 0, hintedHits: 0, enExpressHits: 0 };
        if (eduIndependentBonus) profile.eduStats.independentHits += 1;
        else profile.eduStats.hintedHits += 1;
        if (lang === "en") profile.eduStats.enExpressHits += 1;
        recordEduAttempt({
          landmarkKey: reqLandmark.key, kind: "scenario", lang,
          question: prevQuestionText || currentGoal.prompt || "",
          studentAns: val, refAns: currentGoal.sentence || "", knowledge: eduKnowledgeNote,
          passed: true, hintLevel: goalHintLevel, feedback: "",
        });
      } else if (canCallAiNow) {
        // 比對不到標準答案／關鍵詞 → 自動請 AI 批改是不是真的答對／用到修辭！
        setFeedback("✨ 自動請 AI 老師幫你批改這題…");
        renderPortrait(reqLandmark, "think");
        const nextTurnLangTry = resolveTurnLang(shopChatTurns + 1);
        const aiRes = await fetchNpcDialogue(reqLandmark, val, nextTurnLangTry, { autoFallbackJudge: true, questionText: prevQuestionText });
        if (!panelOpen || activeLandmark !== reqLandmark || mySeq !== chatReqSeq) return;
        if (aiRes?.source !== "local") {
          if (aiRes?.pass === false) {
            currentTurnMistakes += 1;
            recordEduAttempt({
              landmarkKey: reqLandmark.key, kind: "scenario", lang,
              question: prevQuestionText || currentGoal.prompt || "",
              studentAns: val, refAns: currentGoal.sentence || "", knowledge: currentGoal.knowledge || "",
              passed: false, hintLevel: goalHintLevel, feedback: aiRes.hint || aiRes.npcReply || "",
            });
            saveProfile(profile).catch(() => {});
            renderNpcReplyLine(String(aiRes.npcReply || "再多想一下喔！"), null, lang);
            setFeedback(aiRes.hint ? `💡 提示：${aiRes.hint}` : "再試著修正或補充想法送出看看喔！", true);
            renderPortrait(reqLandmark, "think");
            return;
          }
          preloadedAiPayload = aiRes;
          isFreeTyping = true;
          eduIndependentBonus = goalHintLevel < 2;
          eduKnowledgeNote = aiRes.knowledgeTip || currentGoal.knowledge || "";
          if (!profile.eduStats) profile.eduStats = { independentHits: 0, hintedHits: 0, enExpressHits: 0 };
          if (eduIndependentBonus) profile.eduStats.independentHits += 1;
          else profile.eduStats.hintedHits += 1;
          if (lang === "en") profile.eduStats.enExpressHits += 1;
          recordEduAttempt({
            landmarkKey: reqLandmark.key, kind: "scenario", lang,
            question: prevQuestionText || currentGoal.prompt || "",
            studentAns: val, refAns: currentGoal.sentence || "", knowledge: eduKnowledgeNote,
            passed: true, hintLevel: goalHintLevel, feedback: aiRes.knowledgeTip || "",
          });
        } else {
          currentTurnMistakes += 1;
          recordEduAttempt({
            landmarkKey: reqLandmark.key, kind: "scenario", lang,
            question: prevQuestionText || currentGoal.prompt || "",
            studentAns: val, refAns: currentGoal.sentence || "", knowledge: currentGoal.knowledge || "",
            passed: false, hintLevel: goalHintLevel, feedback: "未扣住關鍵提示詞",
          });
          saveProfile(profile).catch(() => {});
          // 離線或 AI 不可用時，不讓隨便湊字混過關，溫柔提醒使用提示詞
          setFeedback(
            currentGoal.hintWords
              ? `再檢查一下是否扣住題目喔！可參考提示詞「${currentGoal.hintWords}」或點「💡 提示」`
              : "再多寫一點符合題目的想法，或點「💡 提示」看參考方向喔！",
            true
          );
          renderPortrait(reqLandmark, "think");
          return;
        }
      } else {
        currentTurnMistakes += 1;
        recordEduAttempt({
          landmarkKey: reqLandmark.key, kind: "scenario", lang,
          question: prevQuestionText || currentGoal.prompt || "",
          studentAns: val, refAns: currentGoal.sentence || "", knowledge: currentGoal.knowledge || "",
          passed: false, hintLevel: goalHintLevel, feedback: "回答內容尚不完整",
        });
        saveProfile(profile).catch(() => {});
        setFeedback(
          currentGoal.hintWords
            ? `試著用自己的話回答喔！可參考提示詞「${currentGoal.hintWords}」`
            : "試著多寫一點符合題目的想法，或點「💡 提示」看看喔！",
          true
        );
        renderPortrait(reqLandmark, "think");
        return;
      }
    }
  } else if (hasGoal) {
    const intent = classifyTypingIntent(currentGoal.sentence, val, { lang });
    if (intent.mode === "typo") {
      currentTurnMistakes += 1;
      // 判定為打預設練習句但有錯字/漏字/多字 → 不叫 AI，標出錯字讓學生修正，也不算一回合！
      const cmp = intent.cmp || compareTypingProgress(currentGoal.sentence, val, { loose: true, lang });
      cmp.wrongChars.forEach((ch) => {
        profile.weakChars[ch] = (profile.weakChars[ch] || 0) + 1;
      });
      const errCnt = Math.max(1, cmp.wrongChars.length || Math.abs(intent.lengthDiff || 0));
      const langBucket = profile.typingStats[lang === "en" ? "en" : "zh"];
      langBucket.wrongChars = (langBucket.wrongChars || 0) + errCnt;
      saveProfile(profile).catch(() => {});
      $("metricAcc").textContent = `${cmp.accuracy}%`;
      renderGoalSentence(val);
      renderPortrait(activeLandmark, "think");
      let hint = "";
      if (intent.diffChars.length > 0) {
        const pairs = intent.diffChars.slice(0, 3).map((p) => `「${p.got}→${p.exp}」`).join("、");
        hint = `差一點點喔！再檢查一下 ${pairs}，改好再送出看看（想跳過可打「換一句」）～`;
      } else if (intent.lengthDiff < 0) {
        hint = `好像少了 ${Math.abs(intent.lengthDiff)} 個字喔！對照上面的句子再檢查一次（想跳過可打「換一句」）～`;
      } else if (intent.lengthDiff > 0) {
        hint = `好像多了 ${intent.lengthDiff} 個字喔！對照上面的句子再檢查一次（想跳過可打「換一句」）～`;
      } else {
        hint = "有幾個字跟上面的句子不太一樣喔，再檢查修正一下（想跳過可打「換一句」）～";
      }
      setFeedback(hint, true);
      showToast("✏️ 有幾個錯字喔，檢查修正後再送出～", 2400);
      return;
    }
    if (intent.mode === "exact") {
      acc = 100;
      isGoalExact = true;
      isFreeTyping = false;
    } else {
      isFreeTyping = true;
    }
  }

  const speed = calcSpeedMetric(charCount, elapsedSec, lang);
  $("metricSpeed").textContent = `${speed.value} ${speed.unit}`;
  $("metricAcc").textContent = isFreeTyping ? "自由對話" : (isGoalExact ? "100%" : `${acc}%`);

  const canEarnReward = !isDuplicate && !isTooFast && !isGibberish;
  let xpGain = 0;
  let coinGain = 0;

  if (canEarnReward) {
    lastRewardAt = now;
    lastSubmittedByZone[activeLandmark.key] = val;
    if (lowEnergyMode) {
      // Zero-energy practice rescue: never deadlock! Small material + tiny floor coin, does NOT burn Daily Boost!
      const lowRes = settleTypingHarvestAndTaxCycle(profile, {
        materialId: currentGoal?.materialId || activeHarvestPrompt?.material?.id || "",
        isExact: false,
        isZeroMistake: currentTurnMistakes === 0,
        lang,
        combo: 0,
        difficulty: 1,
        lowEnergy: true,
        consumeDailyBoost: false,
      });
      xpGain = 5;
      profile.xp = (profile.xp || 0) + xpGain;
      await saveProfile(profile);
      renderHud();
      $("coinRewardText").textContent = `💧 省力採集「${lowRes.materialName}」+${lowRes.materialGained}｜🏘️ 稅收 +${lowRes.taxCoins}🪙 +保底 +${lowRes.safetyCoins}🪙（去噴水池打「喝水」回能！）`;
      $("coinRewardBar")?.classList.remove("hidden");
      showToast(`💧 省力採集「${lowRes.materialName}」+${lowRes.materialGained} · 稅收 +${lowRes.taxCoins}🪙 +保底 +${lowRes.safetyCoins}🪙`);
    } else {
      const xpMult = profile.xpBuffRounds > 0 ? (profile.xpBuffMult || 1.5) : 1;
      const taxBuffMult = profile.coinBuffRounds > 0 ? Math.max(1, Number(profile.coinBuffMult) || 1.4) : 1;
      const extraMaterialBonus = profile.bonusCoinRounds > 0
        ? Math.min(2, Math.max(1, Number(profile.bonusCoinAmt) <= 3 ? Number(profile.bonusCoinAmt) : 1))
        : 0;
      const saveEnergy = profile.energySaveRounds > 0;
      if (profile.xpBuffRounds > 0) profile.xpBuffRounds -= 1;
      if (profile.coinBuffRounds > 0) profile.coinBuffRounds -= 1;
      if (profile.bonusCoinRounds > 0) profile.bonusCoinRounds -= 1;
      if (saveEnergy) profile.energySaveRounds -= 1;

      const enBonusMult = lang === "en" ? 1.2 : 1;
      const thinkXp = eduIndependentBonus ? 6 : 0;
      const rawXp = meta.baseXp + (isGoalExact ? 3 : 0) + thinkXp + (activeLandmark.bonusType === "xp" ? 5 : 0);
      xpGain = Math.round(rawXp * xpMult * enBonusMult);

      const energySpend = saveEnergy ? Math.max(1, Math.ceil(meta.energyCost / 2)) : meta.energyCost;
      profile.energy = Math.max(0, (profile.energy || 0) - energySpend);
      profile.xp = (profile.xp || 0) + xpGain;
      profile.totalTypedChars = (profile.totalTypedChars || 0) + charCount;
      profile.totalRounds = (profile.totalRounds || 0) + 1;
      if (!isFreeTyping) {
        const comboMinAcc = lang === "en" ? 70 : 80;
        profile.combo = acc >= comboMinAcc ? (profile.combo || 0) + 1 : 0;
        profile.maxCombo = Math.max(profile.maxCombo || 0, profile.combo);
        const zhSt = profile.typingStats.zh || {};
        const enSt = profile.typingStats.en || {};
        const totOk = (zhSt.correctChars || 0) + (enSt.correctChars || 0);
        const totErr = (zhSt.wrongChars || 0) + (enSt.wrongChars || 0);
        if (totOk + totErr > 0) profile.avgAccuracy = Math.round((totOk / (totOk + totErr)) * 100);
      }

      // === 核心經濟流向反轉：打字產出「一階原料」，並觸發城鎮產線自動結算稅收！ ===
      const harvest = settleTypingHarvestAndTaxCycle(profile, {
        materialId: currentGoal?.materialId || activeHarvestPrompt?.material?.id || "",
        isExact: isGoalExact,
        isZeroMistake: currentTurnMistakes === 0,
        lang,
        combo: profile.combo || 0,
        difficulty: lv,
        taxBuffMult,
        extraMaterialBonus,
      });
      coinGain = harvest.totalCoinsGained;
      townAudio.playSfx((profile.combo || 0) >= 3 ? "combo" : "coin", { combo: profile.combo || 1 });
      if (lang === "en") profile.bestWpm = Math.max(profile.bestWpm || 0, speed.value);
      else profile.bestCpm = Math.max(profile.bestCpm || 0, speed.value);

      // 分中英文寫入個人紀錄統計
      const normTypedLen = normalizeText(val, { loose: true, lang }).length;
      const st = profile.typingStats[lang === "en" ? "en" : "zh"];
      if (isGoalExact) {
        st.correctChars = (st.correctChars || 0) + Math.max(1, normTypedLen);
      }
      st.rounds = (st.rounds || 0) + 1;
      if (elapsedSec > 0 && normTypedLen > 0) {
        const cpmNow = Math.min(lang === "en" ? 600 : 300, Math.round((normTypedLen / elapsedSec) * 60));
        st.bestCpm = Math.max(st.bestCpm || 0, cpmNow);
        st.totalChars = (st.totalChars || 0) + normTypedLen;
        st.totalSec = Number(((st.totalSec || 0) + Math.min(300, elapsedSec)).toFixed(1));
      }
      if (lang === "en") st.bestWpm = Math.max(st.bestWpm || 0, speed.value);

      profile.questStats.rounds = (profile.questStats.rounds || 0) + 1;
      if (lang === "en") profile.questStats.en_rounds = (profile.questStats.en_rounds || 0) + 1;
      profile.questStats.chars = (profile.questStats.chars || 0) + charCount;
      profile.questStats.combo = Math.max(profile.questStats.combo || 0, profile.combo);
      const qsNow = ensureDailyQuestState(profile);
      qsNow.comboMax = Math.max(qsNow.comboMax || 0, profile.combo);

      await saveProfile(profile);
      renderHud();

      const boostTxt = harvest.dailyBoostApplied ? `🔥每日雙倍(剩${harvest.dailyBoostLeft})` : "";
      const prodTxt = harvest.producedSummary.length
        ? ` · 產線產出 ${harvest.producedSummary.map((x) => `${x.name}+${x.amount}`).join("、")}`
        : "";
      const interestTxt = harvest.interestCoins > 0 ? ` +銀行利息${harvest.interestCoins}🪙` : "";
      const taxBuffTxt = taxBuffMult > 1 ? ` ×${taxBuffMult}` : "";
      const hintTxt = harvest.freeHintCharged ? " · 📚圖書館充能+1免費提示！" : "";
      const taxSummary = `🏘️ 稅收 +${harvest.taxCoins}🪙${taxBuffTxt}${interestTxt} +保底 +${harvest.safetyCoins}🪙（${harvest.activeBuildings}棟運作）`;
      const conceptTag = currentGoal?.kind === "material_harvest" ? `「${val.slice(0, 14)}」→ ` : "";
      $("coinRewardText").textContent = `🌿 ${conceptTag}${harvest.materialName}+${harvest.materialGained}${boostTxt ? `(${boostTxt})` : ""}｜${taxSummary}${prodTxt}｜+${xpGain} XP${hintTxt}`;
      $("coinRewardBar")?.classList.remove("hidden");
      showToast(
        eduKnowledgeNote
          ? `🌿 ${harvest.materialName}+${harvest.materialGained} · 稅收 +${harvest.taxCoins}🪙｜${eduKnowledgeNote}`
          : `🌿 ${conceptTag}採集「${harvest.materialName}」+${harvest.materialGained} ${boostTxt}｜${taxSummary}｜+${xpGain} XP`,
        eduKnowledgeNote ? 4800 : 3400
      );
      if (harvest.newTitles?.length) {
        setTimeout(() => showToast(`🏷️ 解鎖新稱號：${harvest.newTitles.map((t) => `${t.icon}${t.name}`).join("、")}！`, 4200), 1200);
      }
    }
  } else {
    const waitSec = Math.max(0.1, (1500 - (now - lastRewardAt)) / 1000).toFixed(1);
    const why = isGibberish
      ? "請好好打有意義的字喔（不能亂敲或重複同一個字），這次不計採集～"
      : isDuplicate
        ? "跟上一句一樣喔，換一句試試看才會有原料與稅收！"
        : `打字送出太快囉！防連點需間隔 1.5 秒，請再等 ${waitSec} 秒再送出即可領獎勵～`;
    showToast(`🛡️ ${why}`, 3200);
    $("coinRewardBar")?.classList.add("hidden");
  }

  plaza?.setPlayerSpeech?.(val.slice(0, 16), 2.8);
  plaza?.triggerPlayerEmote?.("cheer_jump", 1.1);
  renderPortrait(activeLandmark, "happy");

  pushHistory(reqLandmark.key, "user", val);
  const nextTurnIdx = shopChatTurns + 1;
  let nextTurnLang = resolveTurnLang(nextTurnIdx);
  // 先刷新下一回合的採集原料，再據此生成下一題！
  refreshHarvestBannerForTurn(reqLandmark.key);
  let payload;
  if (preloadedAiPayload) {
    payload = preloadedAiPayload;
  } else if (isFreeTyping && canCallAiNow) {
    // 3 年級等純打字模式若學生自由發問且通過檢查 → 自動呼叫 AI 接話！
    setFeedback("✨ 導師正在思考回饋…");
    renderPortrait(reqLandmark, "think");
    payload = await fetchNpcDialogue(reqLandmark, val, nextTurnLang, { autoFallbackJudge: true, questionText: prevQuestionText });
    if (!panelOpen || activeLandmark !== reqLandmark || mySeq !== chatReqSeq) return;
  } else {
    const isEnDistrict = activeHarvestPrompt?.district?.subject === "english";
    let nextHarvestPayload = null;
    if (isEnDistrict) {
      // 英語商業港：每 2 局穩定穿插英語採集句並同步切為英文打字模式！
      if (nextTurnIdx % 2 === 0) {
        nextHarvestPayload = buildMaterialHarvestDialogue(reqLandmark);
        if (nextHarvestPayload) nextTurnLang = "en";
      }
    } else if (nextTurnLang === "zh") {
      // 非英語分鎮：改以中文回合獨立計數（每第 1、3、5 個中文回合皆必出分鎮概念句），徹底消除 5 年級偶數回合皆英文導致的 0% 死區！
      if (shopHarvestTurnCount % 2 === 0) {
        nextHarvestPayload = buildMaterialHarvestDialogue(reqLandmark);
      }
      shopHarvestTurnCount += 1;
    }
    payload = nextHarvestPayload || buildLocalFallbackReply({
      landmark: reqLandmark,
      lang: nextTurnLang,
      difficulty: lv,
      grade: getEffectiveGrade(),
      weakChars: getTopWeakChars(3),
      isExactMatch: !isFreeTyping,
    });
  }
  if (!panelOpen || activeLandmark !== reqLandmark || mySeq !== chatReqSeq) return;
  setSkipGoalStreak(0);
  activeChatLang = nextTurnLang;
  syncDlgLangUi();
  pushHistory(reqLandmark.key, "assistant", payload.npcReply);
  applyDialoguePayload(payload);
  shopChatTurns += 1;
  currentTurnMistakes = 0;
  if (shopChatTurns >= MAX_SHOP_CHAT_TURNS) {
    clearPendingDialogue(reqLandmark.key);
    if ($("typingInput")) $("typingInput").disabled = true;
    if ($("btnSubmitTyping")) $("btnSubmitTyping").disabled = true;
    const hasShopNow = Array.isArray(reqLandmark.shopItems) && reqLandmark.shopItems.length > 0;
    $("btnDoneToShop")?.classList.toggle("hidden", !hasShopNow);
    $("shopDoneBar")?.classList.remove("hidden");
    setFeedback(`🎉 聊完 ${MAX_SHOP_CHAT_TURNS} 句啦！可以去逛商店或去別的地方喔～`);
    showToast(`🎉 聊完 ${MAX_SHOP_CHAT_TURNS} 句囉！`, 2400);
  } else {
    setFeedback("");
  }
  } finally {
    if (mySeq === chatReqSeq) isChatSubmitting = false;
  }
}

function snapshotQuestBaseStats(p) {
  const st = p?.questStats || {};
  return {
    rounds: Number(st.rounds || 0),
    en_rounds: Number(st.en_rounds || 0),
    bought_bakery: Number(st.bought_bakery || 0),
    bought_bookshop: Number(st.bought_bookshop || 0),
    chars: Number(st.chars || 0),
    district_builds: Number(st.district_builds || 0),
    bag_barter: Number(st.bag_barter || 0),
    district_expand: Number(st.district_expand || 0),
  };
}

function bumpQuestStat(key, delta = 1) {
  if (!profile) return;
  ensureDailyQuestState(profile);
  if (!profile.questStats || typeof profile.questStats !== "object") {
    profile.questStats = {};
  }
  profile.questStats[key] = Math.max(0, Number(profile.questStats[key] || 0)) + delta;
}

function ensureDailyQuestState(p) {
  if (!p) return { date: getTodayDateKey(), tier: 1, baseStats: {}, comboMax: 0, claimed: [] };
  if (!p.questStats || typeof p.questStats !== "object") {
    p.questStats = {
      rounds: 0, en_rounds: 0, bought_bakery: 0, bought_bookshop: 0, chars: 0, combo: 0,
      district_builds: 0, bag_barter: 0, district_expand: 0,
    };
  }
  const today = getTodayDateKey();
  const qs = p.questState;
  if (!qs || typeof qs !== "object" || qs.date !== today) {
    // First-time migration or daily midnight reset: snapshot current cumulative stats & start fresh at Tier 1
    p.questState = {
      date: today,
      tier: 1,
      baseStats: snapshotQuestBaseStats(p),
      comboMax: 0,
      claimed: [],
    };
  } else {
    if (!Number.isFinite(Number(qs.tier)) || qs.tier < 1) qs.tier = 1;
    if (!qs.baseStats || typeof qs.baseStats !== "object") qs.baseStats = {};
    if (!Number.isFinite(Number(qs.comboMax))) qs.comboMax = 0;
    if (!Array.isArray(qs.claimed)) qs.claimed = [];
  }
  return p.questState;
}

function hasUnlockedAnyDistrict(p) {
  const list = p?.townEngine?.unlockedDistricts;
  return Array.isArray(list) && list.length > 0;
}

function getActiveQuests(p) {
  const qs = ensureDailyQuestState(p);
  return buildDailyQuests(qs.tier, { hasDistrict: hasUnlockedAnyDistrict(p) });
}

function getQuestProgress(p, q) {
  const qs = ensureDailyQuestState(p);
  if (q.metric === "combo") return Math.max(0, Number(qs.comboMax || 0));
  if (q.metric === "plaza_placed") {
    const added = Array.isArray(p?.sceneEdits?.added) ? p.sceneEdits.added : [];
    return added.filter((a) => a && !a.adminOnly).length;
  }
  if (q.metric === "player_level") {
    return calcLevelFromXp(p?.xp || 0).level;
  }
  const cur = Number(p?.questStats?.[q.metric] || 0);
  const base = Number(qs.baseStats?.[q.metric] || 0);
  return Math.max(0, cur - base);
}

function openQuestsModal(typed = "") {
  const modal = $("questsModal");
  const list = $("questsList");
  const fb = $("questFeedback");
  const card = list?.closest(".tt-modal-card");
  if (!card || card.parentElement === modal) modal.classList.remove("hidden");
  const qs = ensureDailyQuestState(profile);
  const quests = getActiveQuests(profile);
  const badge = $("questsTierBadge");
  const trackLbl = hasUnlockedAnyDistrict(profile) ? "知識城鎮經營" : "主鎮新手引導";
  if (badge) badge.textContent = `今日第 ${qs.tier} 輪 · ${trackLbl} · 每日刷新`;
  const norm = String(typed || "").trim();
  list.innerHTML = quests.map((q, idx) => {
    const cur = Math.min(q.target, getQuestProgress(profile, q));
    const pct = Math.round((cur / q.target) * 100);
    const claimed = qs.claimed.includes(q.id);
    const ready = !claimed && cur >= q.target;
    const isMatch = norm && ready && (q.titleZh.startsWith(norm) || norm === `領取 ${idx + 1}` || norm === String(idx + 1));
    const matBadge = q.rewardMat ? `<span style="white-space:nowrap;">🌿 +${q.rewardMat} 原料</span>` : "";
    const rewardHtml = `<span class="tt-quest-reward">${matBadge}<span style="white-space:nowrap;">+${q.rewardCoins} 🪙</span><span style="white-space:nowrap;">+${q.rewardXp} XP</span></span>`;
    const statusHtml = claimed
      ? '<span class="tt-badge tt-quest-status" style="flex-shrink:0;white-space:nowrap;">已領取</span>'
      : ready
        ? `<span class="tt-shop-type-hint tt-quest-status" style="flex-shrink:0;white-space:nowrap;">打「領取 ${idx + 1}」</span>`
        : "";
    return `
      <div class="tt-item-row tt-quest-row ${claimed || ready || isMatch ? "is-done" : ""}">
        <div class="tt-quest-top-mobile">
          <span class="tt-num-inline">${idx + 1}</span>
          <div class="tt-quest-top-right">${rewardHtml}${statusHtml}</div>
        </div>
        <div class="tt-quest-body">
          <div class="tt-quest-title-row">
            <div class="tt-item-title">${escapeHtml(q.titleZh)}</div>
            ${statusHtml ? `<span class="tt-quest-desktop-only">${statusHtml}</span>` : ""}
          </div>
          <div class="tt-quest-meta-row">
            <div class="tt-item-sub tt-quest-desktop-only">獎勵：${rewardHtml}</div>
            <div class="tt-quest-prog-row">
              <div class="tt-quest-bar"><div class="tt-quest-fill" style="width:${pct}%"></div></div>
              <span class="tt-quest-cnt">${cur} / ${q.target}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");
  if (fb && !fb.dataset.keep) fb.textContent = "";
  if (fb) delete fb.dataset.keep;
  if (!isTouchDevice) setTimeout(() => $("questTypingInput")?.focus(), 40);
}

async function handleQuestTypingSubmit(rawValue) {
  const val = String(rawValue || "").trim();
  if (!val) return;
  const fb = $("questFeedback");
  const qs = ensureDailyQuestState(profile);
  const quests = getActiveQuests(profile);
  const readyList = quests.filter((q) => !qs.claimed.includes(q.id) && getQuestProgress(profile, q) >= q.target);
  let targets = [];
  const numM = val.match(/^(?:領取|領)?\s*(\d+)$/);
  if (val === "領取" || val === "全部領取") {
    targets = readyList;
  } else {
    const hit = numM
      ? quests[Number(numM[1]) - 1]
      : quests.find((q) => q.titleZh === val);
    if (!hit) {
      fb.textContent = "找不到這個任務喔，請打「領取」、「領取 1」或完整任務名稱！";
      fb.classList.add("is-err");
      fb.dataset.keep = "1";
      return;
    }
    if (qs.claimed.includes(hit.id)) {
      fb.textContent = `「${hit.titleZh}」已經領過獎勵囉！`;
      fb.classList.add("is-err");
      fb.dataset.keep = "1";
      return;
    }
    const curHit = getQuestProgress(profile, hit);
    if (curHit < hit.target) {
      fb.textContent = `「${hit.titleZh}」還沒完成喔（進度 ${curHit}/${hit.target}）！`;
      fb.classList.add("is-err");
      fb.dataset.keep = "1";
      return;
    }
    targets = [hit];
  }
  if (!targets.length) {
    fb.textContent = "目前沒有已完成可領取的任務喔！";
    fb.classList.add("is-err");
    fb.dataset.keep = "1";
    return;
  }
  let sumCoins = 0, sumXp = 0, sumMat = 0;
  const matNames = [];
  for (const q of targets) {
    qs.claimed.push(q.id);
    profile.coins += q.rewardCoins;
    profile.xp += q.rewardXp;
    sumCoins += q.rewardCoins;
    sumXp += q.rewardXp;
    const mAmt = Math.max(0, Math.floor(Number(q.rewardMat || 0)));
    if (mAmt > 0) {
      const granted = grantTier1RawMaterial(profile, mAmt);
      sumMat += granted.amount;
      if (granted.name && !matNames.includes(granted.name)) matNames.push(granted.name);
    }
  }
  // If every quest in this batch is claimed, immediately dispatch the next higher-difficulty tier!
  let advancedTier = 0;
  if (quests.every((q) => qs.claimed.includes(q.id))) {
    qs.tier += 1;
    qs.baseStats = snapshotQuestBaseStats(profile);
    qs.comboMax = 0;
    qs.claimed = [];
    advancedTier = qs.tier;
  }
  await saveProfile(profile);
  renderHud();
  $("questTypingInput").value = "";
  const matText = sumMat > 0 ? `🌿 原料 +${sumMat}（${matNames.join("、")}）、` : "";
  if (advancedTier > 0) {
    fb.textContent = `🎊 領取 ${matText}+${sumCoins} 🪙、+${sumXp} XP！全數完成，已派發「第 ${advancedTier} 輪」進階任務！`;
    showToast(`🎊 全數通關！${matText}已派發第 ${advancedTier} 輪進階任務！`, 4200);
  } else {
    fb.textContent = `🎁 已領取 ${targets.length} 個任務獎勵：${matText}+${sumCoins} 🪙、+${sumXp} XP！`;
    showToast(`🎁 任務完成！獲得 ${matText}+${sumCoins} 🪙、+${sumXp} XP！`);
  }
  fb.classList.remove("is-err");
  fb.dataset.keep = "1";
  openQuestsModal("");
}

function openBagModal(typed = "") {
  const modal = $("bagModal");
  const grid = $("bagGrid");
  const pager = $("bagPager");
  const pageInfo = $("bagPageInfo");
  const fb = $("bagFeedback");
  const card = grid?.closest(".tt-modal-card");
  if (!card || card.parentElement === modal) modal.classList.remove("hidden");

  const norm = String(typed || "").trim().toLowerCase();
  const isSellMode = bagActionMode === "sell";
  const isSwapMode = bagActionMode === "swap";
  const isBuyMode = bagActionMode === "buy";
  $("tabBagUse")?.classList.toggle("active", bagActionMode === "use");
  $("tabBagSell")?.classList.toggle("active", isSellMode);
  $("tabBagSwap")?.classList.toggle("active", isSwapMode);
  $("tabBagBuy")?.classList.toggle("active", isBuyMode);

  const PAGE_SIZE = window.innerWidth <= 640 ? 6 : 9;

  if (isSwapMode || isBuyMode) {
    const te = ensureTownEngineDefaults(profile);
    const { district } = getActiveDistrictAndState(profile);
    const mats = Array.isArray(district?.materials) ? district.materials : [];
    const isAdmin = Boolean(profile?.isAdmin);
    $("bagEnergyBanner").textContent = isSwapMode
      ? `🔄 ${district?.districtName || "知識城鎮"}・免金幣換料｜同階 2→1・一升二 5→1・二降一 1→2`
      : `🛒 ${district?.districtName || "知識城鎮"}・金幣補料（持有 ${profile.coins || 0} 🪙）｜打原料名稱購買`;
    if ($("bagTypingInput")) {
      $("bagTypingInput").placeholder = isSwapMode
        ? "輸入：交出原料 > 換取原料（例：草地種子 > 純淨水源）"
        : "打原料名稱補 1 份…";
    }
    const totalPages = Math.max(1, Math.ceil(mats.length / PAGE_SIZE));
    if (bagPage >= totalPages) bagPage = totalPages - 1;
    if (bagPage < 0) bagPage = 0;
    const slice = mats.slice(bagPage * PAGE_SIZE, bagPage * PAGE_SIZE + PAGE_SIZE);
    const slotsHtml = [];
    for (let i = 0; i < PAGE_SIZE; i++) {
      const m = slice[i];
      if (!m) {
        slotsHtml.push(`<div class="tt-bag-slot is-empty">空格</div>`);
      } else {
        const qty = te.materials?.[m.id] || 0;
        const unlocked = isMaterialUnlockedForBarter(profile, district, m);
        const price = getBarterBuyPrice(m);
        const isMatch = norm && (m.name.toLowerCase().includes(norm) || norm.split(/[>→➔,\s/]+/).some((tok) => tok && m.name.toLowerCase().startsWith(tok.trim())));
        const tagHtml = !unlocked
          ? `<span class="tt-bag-tag is-seed">🔒 需運作二階工坊</span>`
          : isBuyMode
            ? `<span class="tt-bag-tag is-sell">${isAdmin ? "免費補料" : `🪙 ${price} / 份`}</span>`
            : `<span class="tt-bag-tag is-buff">${m.tier === 1 ? "一階原料" : "二階產物"}</span>`;
        slotsHtml.push(`
          <div class="tt-bag-slot${isMatch ? " is-match" : ""}${unlocked ? "" : " is-empty"}" style="opacity:${unlocked ? 1 : 0.72};">
            <span class="tt-bag-qty">×${qty}</span>
            ${m.sprite ? `<img src="${escapeHtml(m.sprite)}" alt="${escapeHtml(m.name)}" style="width:42px;height:42px;object-fit:contain;margin:2px auto 4px;" />` : `<span class="tt-bag-emoji">🧱</span>`}
            <div class="tt-bag-name">${escapeHtml(m.name)}</div>
            ${tagHtml}
            <div class="tt-bag-desc">${isSwapMode ? "輸入：交出 > 換取" : "打名稱買 1 份"}</div>
          </div>
        `);
      }
    }
    grid.innerHTML = slotsHtml.join("");
    if (pager && pageInfo) {
      pager.classList.toggle("hidden", totalPages <= 1);
      pageInfo.textContent = `第 ${bagPage + 1} / ${totalPages} 頁`;
      if ($("btnBagPrev")) $("btnBagPrev").disabled = bagPage <= 0;
      if ($("btnBagNext")) $("btnBagNext").disabled = bagPage >= totalPages - 1;
    }
    if (fb && !fb.dataset.keep) fb.textContent = "";
    if (fb) delete fb.dataset.keep;
    if (!isTouchDevice) setTimeout(() => $("bagTypingInput")?.focus(), 40);
    return;
  }

  $("bagEnergyBanner").textContent = `⚡ 目前能量：${profile.energy} / ${profile.maxEnergy}`;
  const ownedEntries = Object.entries(profile.inventory || {})
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ item: ALL_SHOP_ITEMS.find((x) => x.id === id), qty }))
    .filter((x) => Boolean(x.item));

  const totalPages = Math.max(1, Math.ceil(ownedEntries.length / PAGE_SIZE));
  if (bagPage >= totalPages) bagPage = totalPages - 1;
  if (bagPage < 0) bagPage = 0;
  const start = bagPage * PAGE_SIZE;
  const slice = ownedEntries.slice(start, start + PAGE_SIZE);

  if ($("bagTypingInput")) {
    $("bagTypingInput").placeholder = isSellMode
      ? "打作物名稱賣出…"
      : "打道具名稱使用…";
  }
  const slotsHtml = [];
  for (let i = 0; i < PAGE_SIZE; i++) {
    const entry = slice[i];
    if (!entry) {
      slotsHtml.push(`<div class="tt-bag-slot is-empty">空格</div>`);
    } else {
      const it = entry.item;
      const isMatch = norm && (it.nameZh.toLowerCase().startsWith(norm) || it.nameEn.toLowerCase().startsWith(norm));
      const tagHtml = it.isHidden
        ? `<span class="tt-bag-tag is-secret">隱藏道具</span>`
        : it.isSeed
          ? `<span class="tt-bag-tag is-seed">農田種植</span>`
          : it.sellPrice
            ? `<span class="tt-bag-tag is-sell">可賣 ${it.sellPrice}🪙</span>`
            : (it.effect?.xpBuffRounds || it.effect?.coinBuffRounds)
              ? `<span class="tt-bag-tag is-buff">加成道具</span>`
              : `<span class="tt-bag-tag is-food">補充能量</span>`;
      slotsHtml.push(`
        <div class="tt-bag-slot${isMatch ? " is-match" : ""}">
          <span class="tt-bag-qty">×${entry.qty}</span>
          <span class="tt-bag-emoji">${it.emoji}</span>
          <div class="tt-bag-name">${escapeHtml(it.nameZh)}</div>
          ${tagHtml}
          <div class="tt-bag-desc">${escapeHtml(it.descZh)}</div>
        </div>
      `);
    }
  }
  grid.innerHTML = slotsHtml.join("");

  if (pager && pageInfo) {
    pager.classList.toggle("hidden", totalPages <= 1);
    pageInfo.textContent = `第 ${bagPage + 1} / ${totalPages} 頁`;
    if ($("btnBagPrev")) $("btnBagPrev").disabled = bagPage <= 0;
    if ($("btnBagNext")) $("btnBagNext").disabled = bagPage >= totalPages - 1;
  }

  if (fb && !fb.dataset.keep) fb.textContent = "";
  if (fb) delete fb.dataset.keep;
  if (!isTouchDevice) setTimeout(() => $("bagTypingInput")?.focus(), 40);
}

async function handleBagTypingSubmit(rawValue) {
  const val = String(rawValue || "").trim();
  if (!val) return;
  const fb = $("bagFeedback");

  if (isAdBlockTriggerText(val)) {
    const abRes = await tryBuyHiddenAdBlock("bag");
    if (abRes.handled) {
      $("bagTypingInput").value = "";
      fb.textContent = abRes.msg;
      fb.classList.toggle("is-err", !abRes.ok);
      fb.dataset.keep = "1";
      openBagModal("");
      return;
    }
  }

  // 打字換料模式（免金幣以物易物：交出原料 > 換取原料）
  if (bagActionMode === "swap") {
    const { district } = getActiveDistrictAndState(profile);
    const mats = Array.isArray(district?.materials) ? district.materials : [];
    const parts = val.split(/\s*(?:>|→|➔|->|換|,|，|\/)\s*/).map((s) => s.trim()).filter(Boolean);
    if (parts.length !== 2) {
      fb.textContent = "請輸入格式：交出原料 > 換取原料（例如：草地種子 > 純淨水源）";
      fb.classList.add("is-err"); fb.dataset.keep = "1";
      return;
    }
    const giveDef = mats.find((m) => m.name === parts[0]);
    const getDef = mats.find((m) => m.name === parts[1]);
    if (!giveDef || !getDef) {
      fb.textContent = `找不到「${!giveDef ? parts[0] : parts[1]}」，請打出完整原料名稱！`;
      fb.classList.add("is-err"); fb.dataset.keep = "1";
      return;
    }
    const res = barterSwapMaterials(profile, giveDef.id, getDef.id);
    if (!res.ok) {
      fb.textContent = res.error || "兌換失敗，請確認原料庫存與解鎖狀態";
      fb.classList.add("is-err"); fb.dataset.keep = "1";
      return;
    }
    bumpQuestStat("bag_barter");
    await saveProfile(profile);
    renderHud();
    $("bagTypingInput").value = "";
    const msg = `🔄 已用 ${res.giveQty}「${giveDef.name}」換得 ${res.getQty}「${getDef.name}」！`;
    fb.textContent = msg; fb.classList.remove("is-err"); fb.dataset.keep = "1";
    showToast(msg);
    openBagModal("");
    return;
  }

  // 打字補料模式（金幣救急購買 1 份原料）
  if (bagActionMode === "buy") {
    const { district } = getActiveDistrictAndState(profile);
    const mats = Array.isArray(district?.materials) ? district.materials : [];
    const mat = mats.find((m) => m.name === val);
    if (!mat) {
      fb.textContent = "找不到這個原料喔，請打出完整原料名稱！";
      fb.classList.add("is-err"); fb.dataset.keep = "1";
      return;
    }
    const res = barterBuyMaterial(profile, mat.id);
    if (!res.ok) {
      fb.textContent = res.error || "補料失敗，請確認金幣與解鎖狀態";
      fb.classList.add("is-err"); fb.dataset.keep = "1";
      return;
    }
    bumpQuestStat("bag_barter");
    await saveProfile(profile);
    renderHud();
    $("bagTypingInput").value = "";
    const msg = res.price > 0
      ? `🛒 已補 1 份「${mat.name}」（-${res.price} 🪙）！`
      : `🛒 管理員免費補 1 份「${mat.name}」！`;
    fb.textContent = msg; fb.classList.remove("is-err"); fb.dataset.keep = "1";
    showToast(msg);
    openBagModal("");
    return;
  }

  const ownedEntries = Object.entries(profile.inventory || {})
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ item: ALL_SHOP_ITEMS.find((x) => x.id === id), qty }))
    .filter((x) => Boolean(x.item));
  const slice = ownedEntries.slice(bagPage * (window.innerWidth <= 640 ? 6 : 9), bagPage * (window.innerWidth <= 640 ? 6 : 9) + (window.innerWidth <= 640 ? 6 : 9));

  // Direct 2-button mode: Use or Sell by typing ONLY the full item name!
  if (bagActionMode === "sell") {
    const item = ownedEntries
      .map((x) => x.item)
      .find((it) => it.nameZh === val || it.nameEn.toLowerCase() === val.toLowerCase());
    if (!item || !item.sellPrice) {
      fb.textContent = "這個東西不能賣喔！只有收成的作物可以賣：金黃小麥、甜玉米、紅草莓";
      fb.classList.add("is-err");
      fb.dataset.keep = "1";
      return;
    }
    profile.inventory[item.id] -= 1;
    profile.coins = (profile.coins || 0) + item.sellPrice;
    await saveProfile(profile);
    renderHud();
    $("bagTypingInput").value = "";
    fb.textContent = `🪙 已賣出「${item.nameZh}」，獲得 +${item.sellPrice} 🪙！`;
    fb.classList.remove("is-err");
    fb.dataset.keep = "1";
    showToast(`🪙 賣出「${item.nameZh}」+${item.sellPrice} 🪙！`);
    openBagModal("");
    return;
  }

  const item = ownedEntries
    .map((x) => x.item)
    .find((it) => it.nameZh === val || it.nameEn.toLowerCase() === val.toLowerCase());
  if (!item) {
    fb.textContent = "找不到這個道具喔，請打出完整道具名稱！";
    fb.classList.add("is-err");
    fb.dataset.keep = "1";
    return;
  }
  // Guard 1: Cannot consume seeds or passive AdBlock from bag!
  if (item.isAdBlock) {
    fb.textContent = "🛡️ 隱藏道具「AdBlock」已在背景自動運作中，夜間外星廣告永久封鎖！";
    fb.classList.remove("is-err");
    fb.dataset.keep = "1";
    return;
  }
  if (item.isSeed) {
    fb.textContent = `🌱 走到空農地旁按 Enter 就能直接把「${item.nameZh}」種進土裡喔！`;
    fb.classList.add("is-err");
    fb.dataset.keep = "1";
    return;
  }
  const fx = item.effect || {};
  // Guard 2: Prevent wasting food at full energy
  if (fx.energy && !fx.xp && !fx.xpBuffRounds && !fx.coinBuffRounds && (profile.energy || 0) >= (profile.maxEnergy || 100)) {
    fb.textContent = "⚡ 能量已經滿格囉，不用急著吃喔！";
    fb.classList.add("is-err");
    fb.dataset.keep = "1";
    return;
  }
  profile.inventory[item.id] -= 1;
  if (fx.energy) profile.energy = Math.min(profile.maxEnergy || 100, (profile.energy || 0) + fx.energy);
  if (fx.xp) profile.xp += fx.xp;
  if (fx.energySaveRounds) profile.energySaveRounds = (profile.energySaveRounds || 0) + Number(fx.energySaveRounds || 0);
  if (fx.bonusCoinRounds) {
    profile.bonusCoinRounds = (profile.bonusCoinRounds || 0) + Number(fx.bonusCoinRounds || 0);
    profile.bonusCoinAmt = Math.min(2, Math.max(1, Number(fx.bonusCoins) || 1));
  }
  // Guard 3: Safe buff overwrite (don't let cheap 1.5x books extend expensive 2.0x multiplier!)
  if (fx.xpBuffRounds) {
    const mult = fx.xpMult || fx.mult || 1.5;
    if ((profile.xpBuffRounds || 0) > 0 && mult === (profile.xpBuffMult || 1)) {
      profile.xpBuffRounds += fx.xpBuffRounds;
    } else if ((profile.xpBuffRounds || 0) === 0 || mult >= (profile.xpBuffMult || 1)) {
      profile.xpBuffRounds = fx.xpBuffRounds;
      profile.xpBuffMult = mult;
    } else {
      profile.xpBuffRounds += Math.max(1, Math.floor(fx.xpBuffRounds * 0.5));
    }
  }
  if (fx.coinBuffRounds) {
    const mult = fx.taxMult || fx.mult || 1.4;
    if ((profile.coinBuffRounds || 0) > 0 && mult === (profile.coinBuffMult || 1)) {
      profile.coinBuffRounds += fx.coinBuffRounds;
    } else if ((profile.coinBuffRounds || 0) === 0 || mult >= (profile.coinBuffMult || 1)) {
      profile.coinBuffRounds = fx.coinBuffRounds;
      profile.coinBuffMult = mult;
    } else {
      profile.coinBuffRounds += Math.max(1, Math.floor(fx.coinBuffRounds * 0.5));
    }
  }
  await saveProfile(profile);
  renderHud();
  $("bagTypingInput").value = "";
  fb.textContent = `✨ 已使用「${item.nameZh}」！${item.descZh}`;
  fb.classList.remove("is-err");
  fb.dataset.keep = "1";
  showToast(`✨ 已使用「${item.nameZh}」！`);
  openBagModal("");
}

// 城鎮中心嵌入式分頁狀態（提升至模組層級，供 openWardrobeModal 與 bindEvents 共用，避免 ReferenceError）
let activeTownEmbedKey = "";
let townEmbedOriginalParent = null;
let townEmbedOriginalCard = null;

function syncSidebarActive(key) {
  const active = key || "info";
  document.querySelectorAll("#townCenterQuickBar [data-tc-embed]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.tcEmbed === active);
  });
}

function clearTownEmbed() {
  if (townEmbedOriginalCard && townEmbedOriginalParent) {
    townEmbedOriginalCard.classList.remove("tt-tp-embed-card");
    townEmbedOriginalParent.appendChild(townEmbedOriginalCard);
    townEmbedOriginalParent.classList.add("hidden");
  }
  townEmbedOriginalCard = null;
  townEmbedOriginalParent = null;
  if (activeTownEmbedKey === "wardrobe") {
    const ov = document.getElementById("paperDollWardrobeOverlay");
    if (ov) {
      activeTownEmbedKey = "";
      ov._closeWardrobe?.();
    }
  }
  const wasEmbed = Boolean(activeTownEmbedKey);
  activeTownEmbedKey = "";
  const host = $("townCenterEmbedHost");
  const tabPane = $("townCenterTabPane");
  if (host) {
    host.innerHTML = "";
    host.classList.remove("is-wardrobe");
    host.classList.add("hidden");
  }
  const sumEl = $("townPlannerSummary");
  sumEl?.classList.remove("hidden");
  tabPane?.classList.remove("hidden");
  syncSidebarActive("");
  if (wasEmbed && isTownPlannerOpen()) showTownInfoView();
}

function syncEmbedHeader(key) {
  const titleEl = $("townPlannerTitle");
  const sumEl = $("townPlannerSummary");
  const titles = {
    quests: "📜 小鎮任務",
    bag: "🎒 我的背包",
    wardrobe: "🎨 我的衣櫥",
  };
  if (titleEl && titles[key]) {
    titleEl.innerHTML = `<span class="tt-tp-title-inner">${titles[key]}</span>`;
  }
  if (!sumEl) return;
  if (key === "wardrobe" && profile) {
    const owned = Array.isArray(profile.ownedWardrobe) ? profile.ownedWardrobe.length : 0;
    sumEl.classList.remove("hidden");
    sumEl.innerHTML = `
      <span class="tt-tp-hpill">🪙 <b>${Math.floor(Number(profile.coins || 0)).toLocaleString()}</b></span>
      <span class="tt-tp-hpill">⭐ <b>${Math.floor(Number(profile.xp || 0)).toLocaleString()} XP</b></span>
      <span class="tt-tp-hpill">👗 <b>${owned} 件</b></span>
    `;
  } else {
    sumEl.innerHTML = "";
    sumEl.classList.add("hidden");
  }
}

function getGrandFinaleSummary(p) {
  const te = ensureTownEngineDefaults(p);
  const bizTypes = Object.keys(BUILDING_RENT_MAP || {});
  const ownedBiz = new Set(
    (Array.isArray(p?.sceneEdits?.added) ? p.sceneEdits.added : [])
      .map((a) => a?.type)
      .filter((t) => t && BUILDING_RENT_MAP[t])
  );
  const mainDone = bizTypes.length > 0 && bizTypes.every((t) => ownedBiz.has(t));
  const distProg = computeDistrictFinaleProgress(p);
  const wbCats = window.PAPERCRAFT_WARDROBE ? Object.values(window.PAPERCRAFT_WARDROBE) : [];
  const wbAllIds = new Set();
  let wbOwned = 0;
  const ownedSet = new Set(Array.isArray(p?.ownedWardrobe) ? p.ownedWardrobe : []);
  wbCats.forEach((list) => {
    (Array.isArray(list) ? list : []).forEach((it) => {
      if (!it?.id || wbAllIds.has(it.id)) return;
      wbAllIds.add(it.id);
      if ((Number(it.price) || 0) <= 0 || ownedSet.has(it.id)) wbOwned += 1;
    });
  });
  const wbTotal = wbAllIds.size;
  const wbDone = wbTotal > 0 && wbOwned >= wbTotal;
  const isComplete = mainDone && distProg.allDone && wbDone;
  return {
    isComplete,
    played: Boolean(te?.grandFinalePlayedAt),
    unlocked: Boolean(te?.grandFinaleUnlockedAt || isComplete),
    mainHave: ownedBiz.size,
    mainTotal: bizTypes.length,
    mainDone,
    wardrobeHave: wbOwned,
    wardrobeTotal: wbTotal,
    wardrobeDone: wbDone,
    districtsDone: distProg.allDone,
    districts: distProg.list,
  };
}

function maybeTriggerGrandFinale({ force = false } = {}) {
  if (!profile || !plaza || visitingPlayer || previewFullTownOn) return false;
  const te = ensureTownEngineDefaults(profile);
  if (!te) return false;
  const sum = getGrandFinaleSummary(profile);
  if (!force && !sum.isComplete) return false;
  if (!force && te.grandFinalePlayedAt) return false;
  if (sum.isComplete && !te.grandFinaleUnlockedAt) {
    te.grandFinaleUnlockedAt = Date.now();
    syncUnlockedTitles(profile);
  }
  if (!force) te.grandFinalePlayedAt = Date.now();
  saveProfile(profile).catch(() => {});
  if (panelOpen) closeTypingPanel();
  if (isTownPlannerOpen()) closeTownPlannerModal();
  if (active3DWorldView !== "plaza") {
    sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
  }
  const npcs = TOWN_LANDMARKS.map((lm) => ({
    key: lm.key,
    name: lm.npcNameZh || lm.nameZh,
    sheet: lm.portrait?.sheet || "",
  }));
  const started = plaza.triggerGrandFinale?.({
    npcs,
    playerTitle: `${profile.displayName || "小鎮勇者"}・全制霸傳奇總領主`,
    subtitle: sum.isComplete
      ? `🎉 恭喜全制霸！主鎮 ${sum.mainHave}/${sum.mainTotal}・三鎮滿貫・衣櫥 ${sum.wardrobeHave}/${sum.wardrobeTotal}！`
      : "🎉 破關慶典特別演出！全鎮居民、NPC 與怪獸齊聚廣場慶祝！",
  });
  if (started) {
    showToast("🎊 觸發「全鎮大滿貫・群星破關慶典」！所有角色與怪獸集合啦！", 4800);
  }
  return Boolean(started);
}

function openWardrobeModal({ hostEl = null, onClose = null } = {}) {
  if (typeof window.openPaperDollWardrobe !== "function") {
    showToast("衣櫥系統尚未載入");
    return;
  }
  const isAdmin = profile.role === "admin";
  window.openPaperDollWardrobe({
    typingOnly: false,
    isAdmin,
    xp: profile.xp || 0,
    coins: profile.coins || 0,
    ownedIds: profile.ownedWardrobe || [],
    currentConfig: profile.paperDoll || null,
    displayName: profile.displayName || "小鎮旅人",
    nobilityTitle: getPlayerStanding(profile.uid).title,
    hostEl,
    onClose,
    onPurchase: (toBuy, totalCost) => {
      const ownedSet = new Set(profile.ownedWardrobe || []);
      const seen = new Set();
      const freshItems = (Array.isArray(toBuy) ? toBuy : []).filter((it) => {
        if (!it?.id || ownedSet.has(it.id) || seen.has(it.id)) return false;
        seen.add(it.id);
        return true;
      });
      const actualCost = freshItems.reduce((s, it) => s + Math.max(0, Number(it.price) || 0), 0);
      if (!isAdmin && actualCost > 0 && (profile.coins || 0) < actualCost) return { ok: false };
      if (!isAdmin && actualCost > 0) profile.coins -= actualCost;
      freshItems.forEach((it) => ownedSet.add(it.id));
      profile.ownedWardrobe = [...ownedSet];
      saveProfile(profile);
      renderHud();
      if (activeTownEmbedKey === "wardrobe") syncEmbedHeader("wardrobe");
      return { ok: true, coins: profile.coins, ownedIds: profile.ownedWardrobe };
    },
    onSave: (cfg) => {
      profile.paperDoll = cfg;
      saveProfile(profile);
      if (plaza && plaza.myIndex >= 0) plaza.updateDollAppearance?.(plaza.myIndex, cfg, profile.ownedWardrobe);
      showToast("👔 紙娃娃穿搭已儲存！");
      setTimeout(() => { maybeTriggerGrandFinale({ force: false }); }, 650);
    },
  });
}

function getTierBadgeStyle(title) {
  const map = {
    "王者": { bg: "#fff0c2", border: "#d9a23b", color: "#8c5600" },
    "領主": { bg: "#ffe8cc", border: "#d9822b", color: "#8a4200" },
    "宗師": { bg: "#efe5ff", border: "#9a74d6", color: "#4f2d87" },
    "導師": { bg: "#e8e7fb", border: "#7b78c9", color: "#34307d" },
    "賢者": { bg: "#e2f0fb", border: "#5b96c7", color: "#1f5380" },
    "騎士": { bg: "#dff3f2", border: "#4c9ea3", color: "#18595e" },
    "菁英": { bg: "#e5f6ed", border: "#4a9e74", color: "#1e6340" },
    "先鋒": { bg: "#fff1e0", border: "#cf8b49", color: "#82480d" },
    "新星": { bg: "#f9ecee", border: "#c97782", color: "#7d2c37" },
    "旅者": { bg: "#f0f2e1", border: "#8f9b54", color: "#4a541d" },
    "學徒": { bg: "#edf2f7", border: "#9aa8b8", color: "#3d4d5e" },
    "平民": { bg: "#f3f0e8", border: "#bfb5a4", color: "#5c5346" },
  };
  return map[title] || map["平民"];
}

function syncMobileLeaderboardDrawerTop() {
  const drawer = $("leaderboardListDrawer");
  if (!drawer) return;
  if (window.innerWidth <= 680) {
    const bar = $("btnLeaderboard")?.closest(".tt-hud-left-group") || $("topHud");
    const rect = bar?.getBoundingClientRect?.();
    const topPx = Math.max(96, Math.min(window.innerHeight - 180, Math.round((rect?.bottom || 146) + 10)));
    drawer.style.setProperty("--lb-mobile-top", `${topPx}px`);
  } else {
    drawer.style.removeProperty("--lb-mobile-top");
  }
}

function toggleLeaderboardDrawer() {
  const drawer = $("leaderboardListDrawer");
  const btn = $("btnLeaderboard");
  if (!drawer) return;
  const willOpen = drawer.classList.contains("hidden");
  if (!willOpen) {
    drawer.classList.add("hidden");
    btn?.setAttribute("aria-expanded", "false");
    syncTouchControls();
    return;
  }
  closeAllFloatingPanels("leaderboard");
  drawer.classList.add("tt-has-corner-close");
  syncMobileLeaderboardDrawerTop();
  drawer.classList.remove("hidden");
  btn?.setAttribute("aria-expanded", "true");
  syncTouchControls();
  renderLeaderboardDrawer(0);
}

function filterBoardForAdminPreview(rawList) {
  const list = Array.isArray(rawList) ? rawList : [];
  const pg = getAdminPreviewGrade();
  if (!pg || profile?.role !== "admin") return { list, previewGrade: 0 };
  const normCls = (c) => {
    const s = String(c || "").trim();
    const m = s.match(/^(\d+)\s*年\s*(\d+)\s*班?$/);
    if (m) return `${m[1]}${String(m[2]).padStart(2, "0")}`;
    return s;
  };
  const sb = townSettings?.sandboxes;
  if (sb?.enabled && Array.isArray(sb.groups) && sb.groups.length) {
    const matchedGroups = sb.groups.filter((g) => Array.isArray(g.classes) && g.classes.some((c) => String(c).startsWith(String(pg))));
    if (matchedGroups.length) {
      const allowed = new Set();
      matchedGroups.forEach((g) => g.classes.forEach((c) => allowed.add(normCls(c))));
      return {
        list: list.filter((p) => p && allowed.has(normCls(p.className))),
        previewGrade: pg,
      };
    }
  }
  return {
    list: list.filter((p) => p && normCls(p.className).startsWith(String(pg))),
    previewGrade: pg,
  };
}

// 榜單篩選偏好（全部 / 年段 / 班級 / 自訂勾選），同步套用至小鎮 3D 人物
let _lbSearchQuery = "";
let _lbPendingCustomUids = null;

function normLbClassCode(c) {
  const s = String(c || "").trim();
  const m = s.match(/^(\d+)\s*年\s*(\d+)\s*班?$/);
  if (m) return `${m[1]}${String(m[2]).padStart(2, "0")}`;
  return s;
}

function getLbGradeCode(c) {
  const code = normLbClassCode(c);
  const m = code.match(/^(\d)\d{2}$/);
  return m ? m[1] : (code.match(/^(\d)/)?.[1] || "");
}

function getLbFilterStorageKey(uid = "") {
  return `tt_lb_filter_v1_${String(uid || "guest")}`;
}

function getLeaderboardFilterPref(uid = "") {
  try {
    const raw = localStorage.getItem(getLbFilterStorageKey(uid));
    if (!raw) return { mode: "all", customUids: [] };
    const parsed = JSON.parse(raw);
    const mode = ["all", "grade", "class", "custom"].includes(parsed?.mode) ? parsed.mode : "all";
    const customUids = Array.isArray(parsed?.customUids)
      ? [...new Set(parsed.customUids.map((x) => String(x || "").trim()).filter(Boolean))].slice(0, 60)
      : [];
    return { mode, customUids };
  } catch {
    return { mode: "all", customUids: [] };
  }
}

function saveLeaderboardFilterPref(uid, pref) {
  try {
    const mode = ["all", "grade", "class", "custom"].includes(pref?.mode) ? pref.mode : "all";
    const customUids = Array.isArray(pref?.customUids)
      ? [...new Set(pref.customUids.map((x) => String(x || "").trim()).filter(Boolean))].slice(0, 60)
      : [];
    localStorage.setItem(getLbFilterStorageKey(uid), JSON.stringify({ mode, customUids }));
  } catch {}
}

function applyLeaderboardFilterMode(list, pref, selfProf) {
  const src = Array.isArray(list) ? list : [];
  const mode = pref?.mode || "all";
  if (mode === "all") return src;
  if (mode === "custom") {
    const allow = new Set(Array.isArray(pref?.customUids) ? pref.customUids : []);
    if (selfProf?.uid) allow.add(selfProf.uid);
    return src.filter((p) => p && allow.has(p.uid));
  }
  const pg = selfProf?.role === "admin" ? getAdminPreviewGrade() : 0;
  const myClass = normLbClassCode(selfProf?.className || "");
  const myGrade = pg ? String(pg) : getLbGradeCode(myClass);
  if (mode === "class") {
    if (!myClass) return src;
    return src.filter((p) => p && (p.uid === selfProf?.uid || normLbClassCode(p.className) === myClass));
  }
  if (mode === "grade") {
    if (!myGrade) return src;
    return src.filter((p) => p && (p.uid === selfProf?.uid || getLbGradeCode(p.className) === myGrade));
  }
  return src;
}

async function reloadPlazaForLeaderboardFilter(showMsg = "") {
  if (active3DWorldView === "plaza" && !visitingPlayer) {
    await mountTown(null);
  }
  if (showMsg) showToast(showMsg, 2600);
}

// 榜單：恢復 Y 軸捲軸、移除上下頁，底部改為篩選下拉（全部／年段／班級／自訂）＋搜尋框＋自訂勾選與設定按鈕
async function renderLeaderboardDrawer() {
  const drawer = $("leaderboardListDrawer");
  if (!drawer) return;
  drawer.classList.add("tt-has-corner-close");
  syncMobileLeaderboardDrawerTop();
  if (!drawer._lbCache) {
    drawer.innerHTML = `
      <button type="button" class="tt-corner-close is-sm" id="btnCloseLbDrawerLoading" aria-label="關閉">✕</button>
      <div class="lb-drawer-head"><span>🏆 努力值排行榜</span></div>
      <div class="lb-drawer-empty">載入中…</div>
    `;
    $("btnCloseLbDrawerLoading")?.addEventListener("click", () => {
      drawer.classList.add("hidden");
      $("btnLeaderboard")?.setAttribute("aria-expanded", "false");
      syncTouchControls();
    });
  }
  let fetchedList = [];
  try {
    fetchedList = await fetchLeaderboard(profile);
  } catch {
    fetchedList = Array.isArray(lastLeaderboardCache) ? lastLeaderboardCache : [];
  }
  if (!Array.isArray(fetchedList)) {
    fetchedList = Array.isArray(lastLeaderboardCache) ? lastLeaderboardCache : [];
  }
  if (Array.isArray(fetchedList) && fetchedList.length > 0) {
    lastLeaderboardCache = fetchedList;
    if (syncSelfFromServerBoard(fetchedList)) renderHud();
  }
  const { list: allList, previewGrade } = filterBoardForAdminPreview(fetchedList);
  const { map: lbRankMap, total: lbTotal } = buildStandingRankMap(allList);
  drawer._lbCache = allList;

  const pref = getLeaderboardFilterPref(profile?.uid);
  let activeMode = pref.mode;
  if (activeMode === "custom" && !_lbPendingCustomUids) {
    _lbPendingCustomUids = new Set(pref.customUids);
  }

  const modeLabelMap = {
    all: "全部",
    grade: "年段",
    class: "班級",
    custom: "自訂",
  };

  function getRowsForView() {
    // 自訂模式下顯示完整名單供勾選（搭配搜尋），套用後小鎮人物依勾選結果顯示
    const baseList = activeMode === "custom"
      ? allList
      : applyLeaderboardFilterMode(allList, { mode: activeMode, customUids: pref.customUids }, profile);
    const q = _lbSearchQuery.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter((it) => {
      const hay = `${it.displayName || ""} ${it.className || ""} ${it.seatNo || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderBodyAndHeader() {
    const viewRows = getRowsForView();
    const headCount = drawer.querySelector("#lbHeadTitle");
    if (headCount) {
      const customNote = activeMode === "custom" ? ` · 已勾 ${_lbPendingCustomUids?.size || 0}` : "";
      headCount.textContent = `🏆 努力值排行榜（${previewGrade ? `預覽 ${previewGrade} 年級 · ` : ""}${modeLabelMap[activeMode]} ${viewRows.length} 人${customNote}）`;
    }
    const bodyEl = drawer.querySelector("#lbDrawerBody");
    if (!bodyEl) return;
    if (!viewRows.length) {
      bodyEl.innerHTML = `<div class="lb-drawer-empty">找不到符合篩選條件的居民喔～</div>`;
      return;
    }
    const isCustom = activeMode === "custom";
    bodyEl.innerHTML = viewRows.map((it) => {
      const globalIdx = allList.findIndex((x) => x.uid === it.uid);
      const rankIdx = globalIdx >= 0 ? globalIdx : 0;
      const isMe = it.uid === profile.uid;
      const rk = lbRankMap.get(it.uid) || getRankByStanding(rankIdx + 1, lbTotal);
      const st = getTierBadgeStyle(rk.title);
      const medal = rankIdx === 0 ? "🥇" : rankIdx === 1 ? "🥈" : rankIdx === 2 ? "🥉" : `#${rankIdx + 1}`;
      const isAlienPick = rankIdx >= 16;
      const checked = isCustom && (isMe || _lbPendingCustomUids?.has(it.uid));
      const rowContent = `
        ${isCustom ? `<input type="checkbox" class="lb-custom-chk" data-lb-chk="${escapeHtml(it.uid || "")}" ${checked ? "checked" : ""} ${isMe ? "disabled title=\"自己固定顯示\"" : ""} aria-label="勾選 ${escapeHtml(it.displayName || "小鎮居民")}" />` : ""}
        <span class="lb-dr-rank">${medal}</span>
        <span class="lb-dr-badge" style="background:${st.bg};border-color:${st.border};color:${st.color};">${escapeHtml(rk.title)}</span>
        <span class="lb-dr-name"><span class="lb-dr-name-txt">${escapeHtml(it.displayName || "小鎮居民")}</span>${isMe ? '<em class="lb-dr-me-tag">我</em>' : ""}${isAlienPick ? '<em class="lb-dr-alien-tag" title="點我呼叫外星飛碟抓來放風！">🛸</em>' : ""}</span>
        <span class="lb-dr-xp">${Number(it.xp || 0).toLocaleString()} XP</span>
      `;
      if (isCustom) {
        return `<label class="lb-drawer-row is-custom-row${isMe ? " is-me" : ""}${rankIdx === 0 ? " is-champ" : ""}" data-lb-uid-row="${escapeHtml(it.uid || "")}">${rowContent}</label>`;
      }
      return `<button type="button" class="lb-drawer-row${isMe ? " is-me" : " is-visitable"}${rankIdx === 0 ? " is-champ" : ""}${isAlienPick ? " is-alien" : ""}" data-lb-idx="${rankIdx}" data-visit-uid="${escapeHtml(it.uid || "")}" data-visit-name="${escapeHtml(it.displayName || "小鎮居民")}">${rowContent}</button>`;
    }).join("");

    if (isCustom) {
      bodyEl.querySelectorAll("[data-lb-chk]").forEach((chk) => {
        chk.addEventListener("change", () => {
          const cid = chk.getAttribute("data-lb-chk");
          if (!cid || cid === profile.uid) return;
          if (!_lbPendingCustomUids) _lbPendingCustomUids = new Set();
          if (chk.checked) _lbPendingCustomUids.add(cid);
          else _lbPendingCustomUids.delete(cid);
          const ht = drawer.querySelector("#lbHeadTitle");
          if (ht) {
            ht.textContent = `🏆 努力值排行榜（${previewGrade ? `預覽 ${previewGrade} 年級 · ` : ""}自訂 ${getRowsForView().length} 人 · 已勾 ${_lbPendingCustomUids.size}）`;
          }
        });
      });
    } else {
      bodyEl.querySelectorAll("[data-visit-uid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const lbIdx = Number(btn.getAttribute("data-lb-idx") ?? -1);
          const targetUid = btn.getAttribute("data-visit-uid");
          const targetName = btn.getAttribute("data-visit-name") || "同學";
          // Easter egg: ranks 17+ summon the Alien UFO to abduct the player for a 30s visit!
          if (lbIdx >= 16 && plaza?.summonAlienVisitor) {
            const item = allList[lbIdx];
            if (item) {
              drawer.classList.add("hidden");
              $("btnLeaderboard")?.setAttribute("aria-expanded", "false");
              if (active3DWorldView !== "plaza") sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
              const alienLabel = getTownDollLabel(item);
              plaza.summonAlienVisitor({
                uid: item.uid,
                label: alienLabel,
                displayName: alienLabel,
                fullName: alienLabel,
                xp: item.xp || 0,
                paperDoll: item.paperDoll || null,
              }, lbIdx + 1);
              showToast(`🛸 第 ${lbIdx + 1} 名「${alienLabel}」被外星飛碟抓來廣場放風 30 秒啦！`, 3600);
              return;
            }
          }
          // Ranks 1-16 (and self): locate & focus that character right on the plaza!
          if (!targetUid) return;
          drawer.classList.add("hidden");
          $("btnLeaderboard")?.setAttribute("aria-expanded", "false");
          if (targetUid === profile.uid) {
            if (visitingPlayer) exitVisitMode();
            else {
              if (active3DWorldView !== "plaza") sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
              plaza?.focusDollByUid?.(profile.uid);
            }
            return;
          }
          if (active3DWorldView !== "plaza") sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
          const found = plaza?.focusDollByUid?.(targetUid);
          if (found) {
            showToast(`🎯 已找到「${targetName}」！移動角色會拉回視角喔～`, 2600);
          } else {
            showToast(`目前廣場上還沒看到「${targetName}」，可以去小鎮車站搭車拜訪喔！`, 3000);
          }
        });
      });
    }
  }

  drawer.classList.add("tt-has-corner-close");
  drawer.innerHTML = `
    <button type="button" class="tt-corner-close is-sm" id="btnCloseLbDrawer" aria-label="關閉">✕</button>
    <div class="lb-drawer-head">
      <span id="lbHeadTitle">🏆 努力值排行榜</span>
    </div>
    <div class="lb-drawer-body" id="lbDrawerBody"></div>
    <div class="lb-drawer-tools" id="lbDrawerTools">
      <select id="lbFilterMode" class="lb-tool-select" aria-label="榜單篩選">
        <option value="all" ${activeMode === "all" ? "selected" : ""}>全部</option>
        <option value="grade" ${activeMode === "grade" ? "selected" : ""}>年段</option>
        <option value="class" ${activeMode === "class" ? "selected" : ""}>班級</option>
        <option value="custom" ${activeMode === "custom" ? "selected" : ""}>自訂</option>
      </select>
      <input type="search" id="lbSearchInput" class="lb-tool-search" value="${escapeHtml(_lbSearchQuery)}" placeholder="搜尋姓名／班級…" aria-label="搜尋榜單" />
      <button type="button" id="btnLbApply" class="lb-tool-apply">設定</button>
    </div>
  `;

  renderBodyAndHeader();

  $("btnCloseLbDrawer")?.addEventListener("click", () => {
    drawer.classList.add("hidden");
    $("btnLeaderboard")?.setAttribute("aria-expanded", "false");
    syncTouchControls();
  });

  const selMode = drawer.querySelector("#lbFilterMode");
  const applyBtn = drawer.querySelector("#btnLbApply");
  const searchInp = drawer.querySelector("#lbSearchInput");

  selMode?.addEventListener("change", () => {
    activeMode = selMode.value || "all";
    if (activeMode === "custom" && !_lbPendingCustomUids) {
      const latestPref = getLeaderboardFilterPref(profile?.uid);
      _lbPendingCustomUids = new Set(latestPref.customUids);
    }
    // 下拉選單只先預覽更新榜單，不直接更新小鎮；需按下「設定」才儲存並套用到小鎮！
    renderBodyAndHeader();
  });

  searchInp?.addEventListener("input", () => {
    _lbSearchQuery = String(searchInp.value || "");
    renderBodyAndHeader();
  });

  applyBtn?.addEventListener("click", async () => {
    const latestPref = getLeaderboardFilterPref(profile?.uid);
    const picked = activeMode === "custom"
      ? [...(_lbPendingCustomUids || [])].filter((id) => id && id !== profile.uid)
      : latestPref.customUids;
    saveLeaderboardFilterPref(profile?.uid, { mode: activeMode, customUids: picked });
    if (activeMode === "custom") {
      await reloadPlazaForLeaderboardFilter(`✅ 已套用自訂榜單（${picked.length} 位同學＋自己），小鎮已同步更新！`);
    } else if ((activeMode === "class" && !normLbClassCode(profile?.className)) || (activeMode === "grade" && !getLbGradeCode(profile?.className) && !getAdminPreviewGrade())) {
      await reloadPlazaForLeaderboardFilter(`⚠️ 帳號未設定班級，已套用全部名單至小鎮`);
    } else {
      await reloadPlazaForLeaderboardFilter(`✅ 已套用「${modeLabelMap[activeMode]}」，小鎮人物已同步更新！`);
    }
    renderLeaderboardDrawer();
  });
}

function openAiSettingsModal() {
  const cfg = getAiConfig() || {};
  $("aiProvider").value = cfg.provider || "gemini";
  $("aiModel").value = cfg.model || "";
  $("aiBaseUrl").value = cfg.baseUrl || "";
  $("aiApiKey").value = cfg.apiKey || "";
  syncAiBaseUrlField();
  $("aiSettingsModal").classList.remove("hidden");
}

function syncAiBaseUrlField() {
  const isCustom = $("aiProvider").value === "custom";
  $("aiBaseUrl").classList.toggle("hidden", !isCustom);
  $("aiBaseUrlLabel").classList.toggle("hidden", !isCustom);
}

let _loadingPctCur = 0;
let _loadingTrickleTimer = 0;

function stopLoadingTrickle() {
  if (_loadingTrickleTimer) {
    clearInterval(_loadingTrickleTimer);
    _loadingTrickleTimer = 0;
  }
}

function startLoadingTrickle(ceilingPct, stepMs = 260) {
  stopLoadingTrickle();
  _loadingTrickleTimer = setInterval(() => {
    if (_loadingPctCur < ceilingPct) {
      const gap = ceilingPct - _loadingPctCur;
      const step = Math.max(1, Math.min(3, Math.ceil(gap * 0.14)));
      setLoadingProgress(_loadingPctCur + step);
    }
  }, stepMs);
}

function setLoadingProgress(pct) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  _loadingPctCur = clamped;
  const ring = $("loadingRingProg");
  const pctEl = $("loadingPctText");
  const circumference = 2 * Math.PI * 50; // 314.16
  if (ring) {
    ring.style.strokeDasharray = String(circumference);
    ring.style.strokeDashoffset = String(circumference * (1 - clamped / 100));
  }
  if (pctEl) pctEl.textContent = `${clamped}%`;
}

function preloadNpcImages() {
  const urls = [...new Set(TOWN_LANDMARKS.map((lm) => lm.portrait?.sheet).filter(Boolean))];
  return Promise.all(urls.map((src) => new Promise((resolve) => {
    const img = new Image();
    const done = () => resolve();
    img.onload = done;
    img.onerror = done;
    img.src = src;
    if (img.complete) resolve();
    setTimeout(done, 4000);
  })));
}

function enterAppFullscreen() {
  try {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      return Promise.resolve(true);
    }
    if (el.requestFullscreen) {
      return el.requestFullscreen({ navigationUI: "hide" }).then(() => true).catch(() => false);
    }
    if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
      return Promise.resolve(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    }
  } catch {}
  return Promise.resolve(false);
}

async function exitAppFullscreen() {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen().catch(() => {});
    } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {}
}

let _reenterFsCleanup = null;
function armReenterFullscreen() {
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  if (_reenterFsCleanup) return;
  let active = true;
  const cleanup = () => {
    if (!active) return;
    active = false;
    window.removeEventListener("click", onGesture, true);
    window.removeEventListener("touchend", onGesture, true);
    window.removeEventListener("keydown", onGesture, true);
    document.removeEventListener("fullscreenchange", onFsChange);
    document.removeEventListener("webkitfullscreenchange", onFsChange);
    _reenterFsCleanup = null;
  };
  const onFsChange = () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) cleanup();
  };
  const onGesture = (e) => {
    if (!active) return;
    if (e.type === "keydown" && e.key === "Escape") return;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      cleanup();
      return;
    }
    enterAppFullscreen().then((ok) => {
      if (ok) cleanup();
    });
  };
  _reenterFsCleanup = cleanup;
  window.addEventListener("click", onGesture, true);
  window.addEventListener("touchend", onGesture, true);
  window.addEventListener("keydown", onGesture, true);
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);
}

let _loadingBenchHandle = null;
async function startLoading3DBench(currentProfile) {
  const canvas = $("loadingBenchCanvas");
  const tagEl = $("loadingBenchTag");
  if (!canvas) return null;
  if (_loadingBenchHandle) {
    _loadingBenchHandle.dispose();
    _loadingBenchHandle = null;
  }
  const tierLabel = { high: "高畫質", standard: "標準", smooth: "流暢" };
  const adminForced = currentProfile?.role === "admin" ? (localStorage.getItem("tt_admin_perf_tier") || "") : "";
  const hasAdminCfg = Boolean(currentProfile?.role === "admin" && localStorage.getItem("tt_admin_perf_cfg"));
  if (tagEl) {
    tagEl.textContent = hasAdminCfg
      ? "🎛️ 管理員自訂效能設定中"
      : (adminForced ? `🎨 管理員畫質：${tierLabel[adminForced] || adminForced}` : "✨ 偵測畫質中…");
  }

  let disposed = false;
  let rafId = 0;
  let renderer = null;
  let resolveBench = () => {};
  const donePromise = new Promise((r) => { resolveBench = r; });
  const disposableGeos = [];
  const disposableMats = [];
  const trackGeo = (g) => { disposableGeos.push(g); return g; };
  const trackMat = (m) => { disposableMats.push(m); return m; };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    disposableGeos.forEach((g) => { try { g.dispose(); } catch {} });
    disposableMats.forEach((m) => { try { m.dispose(); } catch {} });
    disposableGeos.length = 0;
    disposableMats.length = 0;
    if (renderer) {
      try { renderer.dispose(); renderer.forceContextLoss?.(); } catch {}
      renderer = null;
    }
    resolveBench(null);
  };

  const handle = { done: donePromise, dispose };
  _loadingBenchHandle = handle;

  try {
    const THREE = await import("three");
    if (disposed) return handle;
    // Silent offscreen GPU benchmark (no visible spinning windmill animation!)
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(1);
    renderer.setSize(16, 16, false);

    // Realistic GPU benchmark (bypasses 60Hz VSync & Chromium GPU-IPC caching):
    // 1) Textured overdraw pass (depthWrite:false defeats Early-Z)
    // 2) HalfFloat multi-tap post pass (mimics PaperPost memory bandwidth)
    // 3) 4x4 UnsignedByte readPixels() forces a TRUE CPU<-GPU pipeline sync!
    const runBenchPass = () => {
      const gl = renderer?.getContext?.();
      if (!gl || disposed) return null;
      const ext = gl.getExtension?.("WEBGL_debug_renderer_info");
      const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "").toLowerCase() : "";
      const isSw = /swiftshader|llvmpipe|software/.test(gpu);
      const isDesktop = window.innerWidth > 768;
      if (isSw || !isDesktop) {
        return { tier: "smooth", rawFps: 30, effFps: 30, avgMs: 33.3 };
      }
      const isWgl2 = Boolean(renderer.capabilities?.isWebGL2);
      const bw = 960;
      const bh = 540;
      const rtScene = new THREE.WebGLRenderTarget(bw, bh, {
        type: isWgl2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: true,
        stencilBuffer: false,
      });
      const rtPost = new THREE.WebGLRenderTarget(bw, bh, {
        type: isWgl2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
      });
      const rtSync = new THREE.WebGLRenderTarget(4, 4, {
        type: THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
      });
      // Procedural 512x512 noise texture forces real texture-cache bandwidth (unlike pure sin/cos)
      const texCanvas = document.createElement("canvas");
      texCanvas.width = 512;
      texCanvas.height = 512;
      const tctx = texCanvas.getContext("2d");
      const img = tctx.createImageData(512, 512);
      const d = img.data;
      let seed = 1337;
      for (let i = 0; i < d.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) & 255;
        d[i] = v;
        d[i + 1] = (v * 3 + 41) & 255;
        d[i + 2] = (v * 7 + 89) & 255;
        d[i + 3] = 220;
      }
      tctx.putImageData(img, 0, 0);
      const noiseTex = new THREE.CanvasTexture(texCanvas);
      noiseTex.wrapS = THREE.RepeatWrapping;
      noiseTex.wrapT = THREE.RepeatWrapping;

      // Stage 1: heavy textured overdraw (100% pixels execute because transparent + depthWrite:false defeats Early-Z)
      const bScene = new THREE.Scene();
      const bCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
      bCam.position.z = 5;
      const pGeo = new THREE.PlaneGeometry(2, 2);
      const pMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        uniforms: { uTex: { value: noiseTex }, uOff: { value: 0.0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `
          varying vec2 vUv;
          uniform sampler2D uTex;
          uniform float uOff;
          void main(){
            vec4 c1 = texture2D(uTex, vUv + vec2(uOff, uOff * 0.5));
            vec4 c2 = texture2D(uTex, vUv * 1.7 - vec2(uOff * 0.3, uOff));
            vec3 rgb = mix(c1.rgb, c2.rgb, 0.5) * vec3(0.95, 0.88, 0.78);
            gl_FragColor = vec4(rgb, 0.38);
          }
        `,
      });
      for (let i = 0; i < 18; i++) {
        const m = new THREE.Mesh(pGeo, pMat);
        m.position.z = -i * 0.1;
        bScene.add(m);
      }

      // Stage 2: HalfFloat 12-tap post-processing pass sampled down into 4x4 UnsignedByte sync target
      const postScene = new THREE.Scene();
      const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const postMat = new THREE.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms: { uMap: { value: rtScene.texture }, uPx: { value: new THREE.Vector2(1 / bw, 1 / bh) }, uPhase: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,
        fragmentShader: `
          varying vec2 vUv;
          uniform sampler2D uMap;
          uniform vec2 uPx;
          uniform float uPhase;
          void main(){
            vec3 sum = vec3(0.0);
            for (int i = 0; i < 12; i++) {
              float a = float(i) * 0.5236 + uPhase;
              vec2 o = vec2(cos(a), sin(a)) * uPx * (2.0 + mod(float(i), 4.0) * 1.5);
              sum += texture2D(uMap, vUv + o).rgb;
            }
            gl_FragColor = vec4(sum / 12.0, 1.0);
          }
        `,
      });
      postScene.add(new THREE.Mesh(pGeo, postMat));

      // Stage 3: tiny downsample copy to UnsignedByte target so readPixels() is legal in WebGL2 and forces true sync
      const copyScene = new THREE.Scene();
      const copyMat = new THREE.MeshBasicMaterial({ map: rtPost.texture, depthWrite: false, depthTest: false });
      copyScene.add(new THREE.Mesh(pGeo, copyMat));

      const syncBuf = new Uint8Array(4);
      const prevTarget = renderer.getRenderTarget();
      const prevAutoClear = renderer.autoClear;
      try {
        renderer.autoClear = true;
        // Warm-up 2 frames (shader compile + GPU clock boost)
        for (let w = 0; w < 2; w++) {
          renderer.setRenderTarget(rtScene);
          renderer.render(bScene, bCam);
          renderer.setRenderTarget(rtPost);
          renderer.render(postScene, postCam);
          renderer.setRenderTarget(rtSync);
          renderer.render(copyScene, postCam);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, syncBuf);
        }
        const frames = 8;
        const times = [];
        for (let f = 0; f < frames; f++) {
          const t0 = performance.now();
          pMat.uniforms.uOff.value = (f + 1) * 0.031;
          postMat.uniforms.uPhase.value = (f + 1) * 0.4;
          renderer.setRenderTarget(rtScene);
          renderer.render(bScene, bCam);
          renderer.setRenderTarget(rtPost);
          renderer.render(postScene, postCam);
          renderer.setRenderTarget(rtSync);
          renderer.render(copyScene, postCam);
          // True hardware sync: CPU blocks until GPU actually finishes writing full 960x540 post pass
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, syncBuf);
          times.push(performance.now() - t0);
        }
        times.sort((a, b) => a - b);
        const trimmed = times.slice(1, -1); // drop min/max outlier
        const avgMs = Math.max(0.5, trimmed.reduce((a, b) => a + b, 0) / trimmed.length);
        const rawFps = 1000 / avgMs;
        // Scale gently by actual screen area vs 1920x1080
        const viewPx = Math.max(1, window.innerWidth * window.innerHeight * Math.min(window.devicePixelRatio || 1, 1.5) ** 2);
        const pxFactor = Math.pow(Math.max(0.5, Math.min(3.5, viewPx / (1920 * 1080))), 0.6);
        const effFps = rawFps / pxFactor;
        const tier = effFps >= 90 ? "high" : (effFps >= 24 ? "standard" : "smooth");
        console.info(`[LoadingBench] ${avgMs.toFixed(2)}ms/f (~${Math.round(rawFps)} fps, eff ~${Math.round(effFps)} fps, px×${pxFactor.toFixed(2)}) -> ${tier}`);
        return { tier, rawFps, effFps, avgMs };
      } catch {
        return null;
      } finally {
        renderer.autoClear = prevAutoClear;
        renderer.setRenderTarget(prevTarget);
        noiseTex.dispose();
        pGeo.dispose();
        pMat.dispose();
        postMat.dispose();
        copyMat.dispose();
        rtScene.dispose();
        rtPost.dispose();
        rtSync.dispose();
      }
    };

    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (disposed || !renderer) return;
      const res = runBenchPass();
      if (res && !disposed) {
        if (!adminForced && !hasAdminCfg) {
          try {
            localStorage.setItem("tt_auto_perf_tier_v4", JSON.stringify({
              tier: res.tier,
              fps: Math.round(res.effFps),
              fromProbe: res.tier === "high",
              benchFps: Math.round(res.rawFps),
              benchEffFps: Math.round(res.effFps),
              benchMs: Number(res.avgMs.toFixed(2)),
              source: "loading_bench",
              ts: Date.now(),
            }));
          } catch {}
          if (tagEl) tagEl.textContent = `✨ 自動畫質：${tierLabel[res.tier]}（~${Math.round(res.effFps)} FPS）`;
        } else if (tagEl) {
          const fpsTxt = `~${Math.round(res.effFps)} FPS`;
          tagEl.textContent = hasAdminCfg
            ? `🎛️ 自訂效能（${fpsTxt}）`
            : `🎨 ${tierLabel[adminForced] || adminForced}（${fpsTxt}）`;
        }
        resolveBench(res);
      } else {
        resolveBench(null);
      }
    });
  } catch {
    resolveBench(null);
  }
  return handle;
}

let _seasonalFxAppliedKey = "";
let _weatherPollTimer = 0;
function computeAutoWeather(seasonId) {
  // 15-minute slots with very rare rain so sunny weather dominates (~81–91%)
  const slot = Math.floor(Date.now() / (15 * 60 * 1000));
  const roll = ((slot * 2654435761) >>> 0) % 100;
  if (seasonId === "winter") {
    if (roll < 14) return "snow";
    if (roll < 19) return "rain"; // 5% rain in winter
    return "clear";
  }
  if (roll < 5) return "snow";
  if (roll < 9) return "rain"; // 4% rain in spring/summer/autumn
  return "clear";
}
function getEffectiveWeather(seasonId, activeSkin = "") {
  if (isStaffRole(profile)) {
    let ov = "auto";
    try { ov = localStorage.getItem("tt_admin_weather_override") || "auto"; } catch {}
    if (ov === "clear" || ov === "rain" || ov === "snow") return ov;
  }
  // Equipping the Winter Snow seasonal skin immediately triggers thick silver-white snow!
  if (activeSkin === "skin_winter_snow") return "snow";
  return computeAutoWeather(seasonId);
}
const SKIN_PARTICLE_MAP = {
  skin_spring_sakura: "🌸",
  skin_summer_festival: "✨",
  skin_autumn_pumpkin: "🍁",
  skin_winter_snow: "❄️",
};
function getTownActiveSkinForCurrentView() {
  if (!profile) return "";
  const v = active3DWorldView || "plaza";
  const te = profile?.townEngine;
  if (v !== "plaza" && te?.districts?.[v]) {
    return te.districts[v].activeSkin || "";
  }
  return getActiveDistrictAndState(profile)?.dState?.activeSkin || "";
}
function applySeasonalAtmosphere(force = false) {
  const season = getCurrentSeason();
  if (!season) return;
  const activeSkin = getTownActiveSkinForCurrentView();
  const weather = getEffectiveWeather(season.id, activeSkin);
  const viewKey = active3DWorldView || "plaza";
  const key = `${viewKey}:${season.id}:${weather}:${activeSkin}`;
  if (!force && _seasonalFxAppliedKey === key) return;
  _seasonalFxAppliedKey = key;

  const plazaEl = $("plazaMount");
  if (plazaEl) {
    plazaEl.classList.toggle("is-weather-rain", weather === "rain");
    plazaEl.classList.toggle("is-weather-snow", weather === "snow");
    plazaEl.classList.toggle("is-skin-sakura", weather !== "snow" && activeSkin === "skin_spring_sakura");
    plazaEl.classList.toggle("is-skin-festival", weather !== "snow" && activeSkin === "skin_summer_festival");
    plazaEl.classList.toggle("is-skin-autumn", weather !== "snow" && activeSkin === "skin_autumn_pumpkin");
    // Let CSS weather/skin classes override seasonal tint cleanly when active
    const hasSkinClass = weather !== "snow" && (
      activeSkin === "skin_spring_sakura" ||
      activeSkin === "skin_summer_festival" ||
      activeSkin === "skin_autumn_pumpkin"
    );
    plazaEl.style.filter = "";
  }
  plaza?.setWeather?.(weather, activeSkin);

  const fxLayer = $("seasonalFxLayer");
  if (fxLayer) {
    fxLayer.dataset.season = season.id;
    fxLayer.dataset.weather = weather;
    fxLayer.dataset.skin = activeSkin;
    const mode = weather === "snow"
      ? "snow"
      : weather === "rain"
        ? "rain"
        : activeSkin === "skin_spring_sakura"
          ? "sakura"
          : activeSkin === "skin_summer_festival"
            ? "lantern"
            : activeSkin === "skin_autumn_pumpkin"
              ? "maple"
              : "spark";
    startWeatherCanvas(fxLayer, mode);
  }
  const selW = $("selAdminWeather");
  if (selW && isStaffRole(profile)) {
    let ov = "auto";
    try { ov = localStorage.getItem("tt_admin_weather_override") || "auto"; } catch {}
    selW.value = (ov === "clear" || ov === "rain" || ov === "snow") ? ov : "auto";
  }
  if (profile) syncSceneAudio();
  refreshOpenSceneBackdrops();
  if (typeof requestIdleCallback === "function") {
    requestIdleCallback(() => preloadShopBackdropsForCurrentMood(), { timeout: 2500 });
  } else {
    setTimeout(() => preloadShopBackdropsForCurrentMood(), 1200);
  }
  if (!_weatherPollTimer) {
    _weatherPollTimer = setInterval(() => {
      if (profile && !document.hidden) applySeasonalAtmosphere(false);
    }, 60 * 1000);
  }
}

let _loadingStoryTimers = [];
const STORY_INTRO_SEEN_KEY = "tt_story_intro_seen_v1";
let _introPlayedThisVisit = false;
let _weatherCvRaf = 0;
let _weatherCvMode = "";
let _weatherCvKey = "";
let _weatherCvParticles = [];
let _weatherCvEl = null;

function buildHeroSnowflakeSvg(variant = 0) {
  const arm = (inner) => [0, 60, 120, 180, 240, 300]
    .map((deg) => `<g transform="rotate(${deg} 32 32)">${inner}</g>`)
    .join("");
  if (variant === 1) {
    // Royal hex star crystal
    return `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">`
      + `<circle cx="32" cy="32" r="24" fill="rgba(232,244,255,0.16)"/>`
      + `<polygon points="32,20 42.4,26 42.4,38 32,44 21.6,38 21.6,26" fill="rgba(255,255,255,0.48)" stroke="#d9ecff" stroke-width="1.4" stroke-linejoin="round"/>`
      + arm(
        `<path d="M32 32 L32 6" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>`
        + `<path d="M32 14 L26 19 M32 14 L38 19" stroke="#eef7ff" stroke-width="1.7" stroke-linecap="round"/>`
        + `<path d="M32 22 L27.5 25 M32 22 L36.5 25" stroke="#ffffff" stroke-width="1.35" stroke-linecap="round"/>`
        + `<polygon points="32,4 35,9 32,12 29,9" fill="#ffffff" stroke="#c8e1f8" stroke-width="0.9"/>`
      )
      + `<circle cx="32" cy="32" r="3.6" fill="#ffffff" stroke="#c7e1f7" stroke-width="1.1"/></svg>`;
  }
  if (variant === 2) {
    // Origami layered double-hex snowflake
    return `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">`
      + `<circle cx="32" cy="32" r="22" fill="rgba(225,240,255,0.14)"/>`
      + arm(
        `<polygon points="32,6 36.2,17 32,24 27.8,17" fill="#ffffff" stroke="#b9d8f4" stroke-width="1.1" stroke-linejoin="round"/>`
        + `<polygon points="32,14 34.5,21 32,26 29.5,21" fill="#eaf5ff"/>`
        + `<path d="M32 24 L32 32" stroke="#ffffff" stroke-width="2.0" stroke-linecap="round"/>`
        + `<path d="M32 19 L24.5 14.5 M32 19 L39.5 14.5" stroke="#f7fbff" stroke-width="1.5" stroke-linecap="round"/>`
        + `<circle cx="24" cy="14" r="1.6" fill="#ffffff"/><circle cx="40" cy="14" r="1.6" fill="#ffffff"/>`
      )
      + `<polygon points="32,24 38.9,28 38.9,36 32,40 25.1,36 25.1,28" fill="rgba(255,255,255,0.88)" stroke="#c3def6" stroke-width="1.1"/></svg>`;
  }
  // Fern crystal snowflake (classic intricate 6-arm papercraft)
  return `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">`
    + `<circle cx="32" cy="32" r="25" fill="rgba(232,244,255,0.16)"/>`
    + arm(
      `<path d="M32 32 L32 5" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>`
      + `<path d="M32 12 L26.5 17.5 M32 12 L37.5 17.5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>`
      + `<path d="M32 19.5 L24 26 M32 19.5 L40 26" stroke="#eff7ff" stroke-width="1.6" stroke-linecap="round"/>`
      + `<path d="M32 26 L28.5 29 M32 26 L35.5 29" stroke="#d8ecff" stroke-width="1.25" stroke-linecap="round"/>`
      + `<circle cx="32" cy="5.5" r="1.9" fill="#ffffff" stroke="#c3def6" stroke-width="0.9"/>`
    )
    + `<circle cx="32" cy="32" r="4.2" fill="#ffffff" stroke="#c5dff6" stroke-width="1.2"/>`
    + `<circle cx="32" cy="32" r="1.8" fill="#d9eeff"/></svg>`;
}

function startWeatherCanvas(host, mode) {
  if (!host) return;
  const pm = plaza?.getPerfMode?.() || "high";
  // Snow mode: pure GPU SVG hero snowflakes (4-5 handcrafted crystals, ZERO full-screen 2D canvas clearRect overhead!)
  if (mode === "snow") {
    if (_weatherCvRaf) {
      cancelAnimationFrame(_weatherCvRaf);
      _weatherCvRaf = 0;
    }
    const modeKey = `snow|${pm}`;
    if (_weatherCvKey === modeKey && host.querySelector(".tt-hero-snow-flake")) return;
    _weatherCvKey = modeKey;
    _weatherCvMode = "snow";
    _weatherCvEl = null;
    host.innerHTML = "";
    const count = pm === "smooth" ? 4 : 5;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "tt-hero-snow-flake";
      const size = Math.round(24 + Math.random() * 16);
      const leftPct = (i * (88 / count)) + 4 + Math.random() * Math.max(4, (80 / count) - 6);
      const dur = (11.5 + Math.random() * 6.5).toFixed(2);
      const delay = (-Math.random() * Number(dur)).toFixed(2);
      const sway = Math.round((i % 2 === 0 ? 1 : -1) * (24 + Math.random() * 26));
      const op = (0.78 + Math.random() * 0.2).toFixed(2);
      el.style.left = `${Math.max(2, Math.min(94, leftPct)).toFixed(1)}%`;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.setProperty("--sf-dur", `${dur}s`);
      el.style.setProperty("--sf-delay", `${delay}s`);
      el.style.setProperty("--sf-sway", `${sway}px`);
      el.style.setProperty("--sf-op", op);
      el.innerHTML = buildHeroSnowflakeSvg((i + Math.floor(Math.random() * 3)) % 3);
      host.appendChild(el);
    }
    return;
  }

  if (!_weatherCvEl || !_weatherCvEl.isConnected) {
    host.innerHTML = "";
    _weatherCvEl = document.createElement("canvas");
    _weatherCvEl.className = "tt-weather-canvas";
    host.appendChild(_weatherCvEl);
  }
  const cv = _weatherCvEl;
  const ctx = cv.getContext("2d");
  if (!ctx) return;

  const resize = () => {
    const w = Math.max(320, window.innerWidth || 1280);
    const h = Math.max(240, window.innerHeight || 720);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  };
  resize();

  const fxScale = pm === "smooth" ? 0.40 : (pm === "standard" ? 0.65 : 1);
  const modeKey = `${mode}|${pm}`;
  if (_weatherCvKey !== modeKey) {
    _weatherCvKey = modeKey;
    _weatherCvMode = mode;
    const w = cv.width;
    const h = cv.height;
    // Drizzle rain is gentle & airy; maple leaves & sky lanterns are intentionally 4-5 handcrafted hero pieces!
    const baseCount = mode === "rain" ? 24 : mode === "snow" ? 28 : mode === "sakura" ? 12 : mode === "maple" ? 5 : mode === "lantern" ? 5 : 8;
    const count = (mode === "maple" || mode === "lantern")
      ? (pm === "smooth" ? 4 : 5)
      : Math.max(4, Math.round(baseCount * fxScale));
    _weatherCvParticles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: mode === "maple"
        ? (13 + Math.random() * 5)
        : mode === "lantern"
          ? (13 + Math.random() * 6)
          : mode === "sakura"
            ? (6 + Math.random() * 3.5)
            : mode === "snow"
              ? (2.2 + (i % 5) * 1.1)
              : (3.5 + (i % 4) * 1.3),
      vy: mode === "rain"
        ? (265 + Math.random() * 115)
        : mode === "lantern"
          ? -(18 + Math.random() * 14)
          : (mode === "maple" || mode === "sakura")
            ? (24 + Math.random() * 20)
            : (28 + Math.random() * 28),
      vx: mode === "rain" ? -42 : ((Math.random() - 0.5) * 18),
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vr: (mode === "maple" || mode === "sakura") ? ((Math.random() - 0.5) * 0.95) : (Math.random() - 0.5) * 0.4,
      a: mode === "rain" ? (0.24 + Math.random() * 0.16) : mode === "spark" ? (0.35 + Math.random() * 0.4) : (0.78 + Math.random() * 0.2),
      hue: i % 3,
    }));
  }

  if (_weatherCvRaf) return;
  let lastT = performance.now();
  const drawMapleLeaf = (c, r, variant, alpha) => {
    const palettes = [
      ["#c93e24", "#9e2918"], // deep crimson
      ["#e06a24", "#b54916"], // warm maple orange
      ["#ebb032", "#c47d1a"], // golden autumn
    ];
    const [fillCol, veinCol] = palettes[variant % palettes.length];
    c.globalAlpha = alpha;
    // Delicate stem
    c.strokeStyle = veinCol;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, r * 0.25);
    c.lineTo(0, r * 1.08);
    c.stroke();
    // Crisp 5-lobed maple leaf silhouette
    c.fillStyle = fillCol;
    c.beginPath();
    c.moveTo(0, -r * 1.02);
    c.lineTo(r * 0.22, -r * 0.44);
    c.lineTo(r * 0.62, -r * 0.62);
    c.lineTo(r * 0.48, -r * 0.16);
    c.lineTo(r * 0.98, r * 0.02);
    c.lineTo(r * 0.44, r * 0.22);
    c.lineTo(r * 0.56, r * 0.54);
    c.lineTo(r * 0.16, r * 0.36);
    c.lineTo(0, r * 0.50);
    c.lineTo(-r * 0.16, r * 0.36);
    c.lineTo(-r * 0.56, r * 0.54);
    c.lineTo(-r * 0.44, r * 0.22);
    c.lineTo(-r * 0.98, r * 0.02);
    c.lineTo(-r * 0.48, -r * 0.16);
    c.lineTo(-r * 0.62, -r * 0.62);
    c.lineTo(-r * 0.22, -r * 0.44);
    c.closePath();
    c.fill();
    // Subtle central vein
    c.strokeStyle = "rgba(255,244,210,0.45)";
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(0, r * 0.36);
    c.lineTo(0, -r * 0.68);
    c.moveTo(0, 0.04 * r);
    c.lineTo(r * 0.55, -r * 0.05);
    c.moveTo(0, 0.04 * r);
    c.lineTo(-r * 0.55, -r * 0.05);
    c.stroke();
    c.globalAlpha = 1;
  };
  const drawSkyLantern = (c, r, variant, alpha, pulse) => {
    const tint = variant === 0 ? "#ff9e4a" : (variant === 1 ? "#ffbe56" : "#ff7e46");
    // Soft outer warm glow halo (no CSS box-shadow!)
    const grd = c.createRadialGradient(0, r * 0.1, r * 0.1, 0, r * 0.05, r * 2.15);
    grd.addColorStop(0, `rgba(255, 224, 130, ${(0.34 * alpha * pulse).toFixed(2)})`);
    grd.addColorStop(1, "rgba(255, 160, 60, 0)");
    c.fillStyle = grd;
    c.beginPath();
    c.arc(0, r * 0.05, r * 2.15, 0, Math.PI * 2);
    c.fill();
    // Traditional tapered paper sky lantern body
    c.globalAlpha = alpha;
    const bodyGrad = c.createLinearGradient(0, -r * 0.92, 0, r * 0.85);
    bodyGrad.addColorStop(0, tint);
    bodyGrad.addColorStop(0.55, "#ffdf88");
    bodyGrad.addColorStop(1, "#fff6c8");
    c.fillStyle = bodyGrad;
    c.beginPath();
    c.moveTo(-r * 0.48, -r * 0.82);
    c.quadraticCurveTo(0, -r * 1.06, r * 0.48, -r * 0.82);
    c.lineTo(r * 0.68, r * 0.22);
    c.quadraticCurveTo(r * 0.62, r * 0.68, r * 0.36, r * 0.78);
    c.lineTo(-r * 0.36, r * 0.78);
    c.quadraticCurveTo(-r * 0.62, r * 0.68, -r * 0.68, r * 0.22);
    c.closePath();
    c.fill();
    // Subtle vertical paper ribs
    c.strokeStyle = "rgba(186, 92, 34, 0.32)";
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-r * 0.18, -r * 0.9); c.quadraticCurveTo(-r * 0.28, r * 0.15, -r * 0.16, r * 0.78);
    c.moveTo(r * 0.18, -r * 0.9); c.quadraticCurveTo(r * 0.28, r * 0.15, r * 0.16, r * 0.78);
    c.stroke();
    // Bamboo rim & glowing wick
    c.strokeStyle = "#7c4722";
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-r * 0.34, r * 0.78); c.lineTo(r * 0.34, r * 0.78);
    c.stroke();
    c.fillStyle = "#fffef2";
    c.beginPath();
    c.arc(0, r * 0.66, r * 0.16 * pulse, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  };
  // Pace 2D weather canvas overlay to ~30fps & batch snow/rain draw calls (cuts 2D compositor CPU by ~4x!)
  let lastDrawT = 0;
  const loop = (now) => {
    _weatherCvRaf = requestAnimationFrame(loop);
    if (document.hidden) { lastT = now; return; }
    if (lastDrawT > 0 && (now - lastDrawT) < 31) return;
    lastDrawT = now;
    const dt = Math.min(0.06, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    if (cv.width !== (window.innerWidth || 1280) || cv.height !== (window.innerHeight || 720)) resize();
    const w = cv.width;
    const h = cv.height;
    ctx.clearRect(0, 0, w, h);
    const m = _weatherCvMode;
    const ps = _weatherCvParticles;
    if (m === "snow") {
      ctx.fillStyle = "rgba(244,250,255,0.82)";
      ctx.beginPath();
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        p.phase += dt * 1.4;
        p.x += (p.vx + Math.sin(p.phase) * 16) * dt;
        p.y += p.vy * dt;
        if (p.y > h + 36) { p.y = -32; p.x = Math.random() * w; }
        if (p.x < -50) p.x = w + 36;
        if (p.x > w + 50) p.x = -36;
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
      ctx.fill();
      return;
    }
    if (m === "rain") {
      ctx.strokeStyle = "rgba(215,234,252,0.58)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        p.phase += dt * 1.4;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > h + 36) { p.y = -32; p.x = Math.random() * w; }
        if (p.x < -50) p.x = w + 36;
        if (p.x > w + 50) p.x = -36;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 2.6, p.y + 12 + (p.r * 0.9));
      }
      ctx.stroke();
      return;
    }
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.phase += dt * 1.4;
      const sway = Math.sin(p.phase) * (m === "maple" ? 28 : m === "lantern" ? 14 : 16);
      p.x += (p.vx + sway) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (m === "lantern") {
        if (p.y < -60) { p.y = h + 40; p.x = Math.random() * w; }
      } else if (p.y > h + 36) {
        p.y = -32; p.x = Math.random() * w;
      }
      if (p.x < -50) p.x = w + 36;
      if (p.x > w + 50) p.x = -36;

      if (m === "sakura") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.72 + Math.sin(p.phase * 1.3) * 0.2);
        ctx.fillStyle = `rgba(250,186,210,${p.a.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(0, -p.r * 0.9);
        ctx.quadraticCurveTo(p.r * 0.95, -p.r * 0.35, p.r * 0.28, p.r * 0.95);
        ctx.lineTo(0, p.r * 0.62);
        ctx.lineTo(-p.r * 0.28, p.r * 0.95);
        ctx.quadraticCurveTo(-p.r * 0.95, -p.r * 0.35, 0, -p.r * 0.9);
        ctx.fill();
        ctx.restore();
      } else if (m === "maple") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        // Gentle 3D leaf flutter illusion via sinusoidal horizontal scale
        ctx.scale(0.8 + Math.sin(p.phase * 1.2) * 0.22, 1);
        drawMapleLeaf(ctx, p.r, p.hue, p.a);
        ctx.restore();
      } else if (m === "lantern") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(p.phase * 0.85) * 0.08);
        const pulse = 0.88 + Math.sin(p.phase * 2.4) * 0.12;
        drawSkyLantern(ctx, p.r, p.hue, p.a, pulse);
        ctx.restore();
      } else {
        ctx.fillStyle = `rgba(255,244,196,${(p.a * (0.65 + Math.sin(p.phase) * 0.35)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  _weatherCvRaf = requestAnimationFrame(loop);
}

let _loadingStoryStartMs = 0;
const LOADING_STORY_STEP_MS = 450;
const LOADING_STORY_MIN_TOTAL_MS = 3200;
function startLoadingStorySequence() {
  stopLoadingStorySequence();
  townAudio.playBgm("story");
  let seenIntro = false;
  try { seenIntro = localStorage.getItem(STORY_INTRO_SEEN_KEY) === "1"; } catch {}
  _introPlayedThisVisit = !seenIntro;
  if (!seenIntro) {
    try { localStorage.setItem(STORY_INTRO_SEEN_KEY, "1"); } catch {}
    townAudio.playVoice("story_intro", { queueOnUnlock: true });
    $("btnSkipStoryVoice")?.classList.remove("hidden");
  }
  const lines = Array.from(document.querySelectorAll("#loadingStoryBox .tt-loading-story-line"));
  if (!lines.length) return;
  _loadingStoryStartMs = performance.now();
  lines.forEach((el) => el.classList.remove("is-shown"));
  lines.forEach((el, idx) => {
    const tid = setTimeout(() => {
      el.classList.add("is-shown");
    }, idx === 0 ? 40 : idx * LOADING_STORY_STEP_MS);
    _loadingStoryTimers.push(tid);
  });
}
function stopLoadingStorySequence() {
  if (_loadingStoryTimers.length) {
    _loadingStoryTimers.forEach((tid) => clearTimeout(tid));
    _loadingStoryTimers = [];
  }
}

let _gameScriptsPromise = null;
async function ensureGameScriptsLoaded() {
  if (
    typeof window.mountPapercraftMiiPlaza === "function" &&
    typeof window.createDistrictWorld3D === "function" &&
    typeof window.createDistrictModelFactory === "function"
  ) {
    return true;
  }
  if (_gameScriptsPromise) return _gameScriptsPromise;
  const loadScript = (src) =>
    new Promise((resolve, reject) => {
      if (document.querySelector(`script[data-lazy-src="${src}"]`)) {
        resolve(true);
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.dataset.lazySrc = src;
      s.onload = () => resolve(true);
      s.onerror = () => {
        s.remove();
        reject(new Error(`載入失敗：${src}`));
      };
      document.body.appendChild(s);
    });
  _gameScriptsPromise = Promise.all([
    loadScript("js/district_models_3d.js"),
    loadScript("js/district_world_3d.js"),
    loadScript("papercraft_plaza.js"),
  ]).then(() => true).catch((err) => {
    _gameScriptsPromise = null;
    throw err;
  });
  return _gameScriptsPromise;
}

async function enterTownWithProfile(p) {
  const loaderEarly = $("loadingOverlay");
  const earlyShown = Boolean(loaderEarly);
  if (loaderEarly) {
    loaderEarly.classList.remove("hidden", "is-fadeout");
    startLoadingStorySequence();
    setLoadingProgress(4);
    startLoadingTrickle(32, 240);
  }
  await Promise.all([
    ensureGameScriptsLoaded().catch(() => false),
    initQuestionBanks().catch(() => false),
    loadAllDistricts().catch(() => []),
  ]);
  const prevAdminShowcase = Number(p?.townEngine?.adminFullShowcaseV1 || 0);
  profile = ensureProfileDefaults(p);
  // 離線體力自動回復（每離線 5 分鐘回 1 點，睡一覺回來直接滿血！）
  {
    const nowMs = Date.now();
    const maxE = Math.max(50, Number(profile.maxEnergy || 100));
    const lastMs = Math.max(0, Number(profile.lastEnergyAt || 0));
    let recovered = 0;
    if (lastMs > 0 && nowMs > lastMs && (profile.energy || 0) < maxE) {
      const gained = Math.floor((nowMs - lastMs) / (5 * 60 * 1000));
      if (gained > 0) {
        const nextE = Math.min(maxE, (profile.energy || 0) + gained);
        recovered = nextE - (profile.energy || 0);
        profile.energy = nextE;
      }
    }
    profile.lastEnergyAt = nowMs;
    if (recovered > 0) {
      saveProfile(profile).catch(() => {});
      if (recovered >= 3) {
        setTimeout(() => showToast(`⚡ 歡迎回來！離線期間自動恢復了 +${recovered} 體力！`, 3600), 1800);
      }
    }
  }
  applySeasonalAtmosphere(true);
  if ((profile?.role === "admin" || profile?.role === "teacher") && Number(profile?.townEngine?.adminFullShowcaseV1 || 0) !== prevAdminShowcase) {
    saveProfile(profile).catch(() => {});
  }
  const riverExitPenalty = applyRiverExitPenaltyIfNeeded(profile);
  const principalExitPenalty = applyPrincipalExitPenaltyIfNeeded(profile);
  const localRefund = enforceSingleBusinessBuildingLimit(profile);
  const serverRefund = profile.pendingBuildingRefund && typeof profile.pendingBuildingRefund === "object"
    ? profile.pendingBuildingRefund
    : null;
  let refundInfo = null;
  if (localRefund || serverRefund) {
    refundInfo = {
      removedCount: Number(localRefund?.removedCount || 0) + Number(serverRefund?.removedCount || 0),
      refundCoins: Number(localRefund?.refundCoins || 0) + Number(serverRefund?.refundCoins || 0),
      names: [...new Set([...(localRefund?.names || []), ...(Array.isArray(serverRefund?.names) ? serverRefund.names : [])])],
    };
    profile.pendingBuildingRefund = null;
    saveProfile(profile).catch(() => {});
  }
  visitingPlayer = null;
  // 依使用者身分／年段，按需載入對應年段的各科題庫（節省流量並加速啟動）
  const gradeBanksPromise = ensureGradeQuestionBanks(getEffectiveGrade(profile)).catch(() => false);
  const loader = $("loadingOverlay");
  let benchPromise = Promise.resolve(null);
  if (loader) {
    if (!earlyShown) {
      loader.classList.remove("hidden", "is-fadeout");
      startLoadingStorySequence();
    }
    setLoadingProgress(8);
    startLoadingTrickle(56, 220);
    benchPromise = startLoading3DBench(profile).then((h) => h?.done || null).catch(() => null);
  }
  $("authOverlay").classList.add("hidden");
  $("topHud").classList.add("hidden");
  renderHud();
  updateVisitUi();

  // Warm NPC sprites, leaderboard, and unread mail in the background so they don't block entering the 3D town
  preloadNpcImages();
  fetchLeaderboard(profile).then((board) => {
    townSettings = getCachedTownSettings();
    if (Array.isArray(board)) {
      lastLeaderboardCache = board;
      mailRecipientsCache = board.filter((x) => x.uid && x.uid !== profile.uid);
      syncSelfFromServerBoard(board);
      renderHud();
    }
  }).catch(() => {});
  refreshUnreadMailCount().catch(() => {});

  if (!_defaultSceneCache) {
    await fetch("./js/default_plaza_scene.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j) _defaultSceneCache = j; })
      .catch(() => {});
  }

  setLoadingProgress(Math.max(_loadingPctCur, 60));
  startLoadingTrickle(92, 260);
  // Skip blocking on the 3D loading benchmark when this device already has a cached tier
  let hasCachedPerfTier = false;
  try { hasCachedPerfTier = Boolean(localStorage.getItem("tt_auto_perf_tier_v4")); } catch {}
  if (!hasCachedPerfTier) {
    await Promise.race([benchPromise, new Promise((r) => setTimeout(r, 900))]);
  }
  await Promise.all([mountTown(null), gradeBanksPromise]);
  setTimeout(() => { maybeTriggerGrandFinale({ force: false }); }, 2200);

  stopLoadingTrickle();
  setLoadingProgress(96);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  $("topHud").classList.remove("hidden");
  $("moveHintPill").classList.remove("hidden");
  syncTouchControls();
  plaza?.setAlienAdHidden?.(isAlienAdBlocked(profile));
  syncNightLampBanner(plaza?.getNightVisionState?.());
  syncSceneAudio(true);
  setTimeout(() => {
    if (!principalExamActive && !riverRescueActive && !_introPlayedThisVisit && !townAudio.isVoicePlaying("story_intro")) {
      townAudio.playVoice("welcome_town", { interrupt: false });
    }
  }, 600);
  if (refundInfo) {
    showToast(`🏠 營業建築每種限蓋 1 間，已拆除多餘的 ${refundInfo.removedCount} 棟（${refundInfo.names.join("、")}）並退還 ${refundInfo.refundCoins} 🪙！`, 5200);
  }
  if (riverExitPenalty) {
    const msg = riverExitPenalty.feePaid > 0
      ? `🛸 上次落水直接關閉／重整網頁，外星救援隊已扣款 ${riverExitPenalty.feePaid} 🪙 把你吊上岸囉！`
      : "🛸 上次落水時直接關閉網頁，外星救援隊已經把你救上岸囉（下次別逃跑啦）！";
    setTimeout(() => showToast(msg, 5200), refundInfo ? 5400 : 200);
  }
  if (principalExitPenalty) {
    const msg = principalExitPenalty.feePaid > 0
      ? `👩‍🏫 上次校長巡堂直接關閉／重整網頁，已扣除曠考罰款 ${principalExitPenalty.feePaid} 🪙 囉！`
      : "👩‍🏫 上次校長巡堂直接逃跑了，下次要乖乖作答喔！";
    setTimeout(() => showToast(msg, 5200), (refundInfo || riverExitPenalty) ? 5600 : 300);
  }
  if (loader) {
    stopLoadingTrickle();
    setLoadingProgress(100);
    // Guarantee every story line finishes appearing before fading out (click/tap skips immediately)
    const elapsed = performance.now() - (_loadingStoryStartMs || 0);
    const remainMs = Math.max(0, LOADING_STORY_MIN_TOTAL_MS - elapsed);
    if (remainMs > 0) {
      await new Promise((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearTimeout(waitTid);
          loader.removeEventListener("click", finish);
          resolve();
        };
        const waitTid = setTimeout(finish, remainMs);
        loader.addEventListener("click", finish, { once: true });
      });
    }
    stopLoadingStorySequence();
    loader.classList.add("is-fadeout");
    setTimeout(() => {
      loader.classList.add("hidden");
      if (_loadingBenchHandle) {
        _loadingBenchHandle.dispose();
        _loadingBenchHandle = null;
      }
    }, 600);
  }
  setTimeout(() => {
    if (!profile.seenGuide) openGuideModal(0);
    else {
      handleDailyCheckIn();
      try {
        if (localStorage.getItem("tt_whats_new_v3_dismissed") !== "1" && (Number(profile.xp || 0) > 0 || profile.seenGuide)) {
          $("whatsNewModal")?.classList.remove("hidden");
        }
      } catch {}
    }
  }, 650);
  if (sessionStorage.getItem("tt_reenter_fs") === "1") {
    try { sessionStorage.removeItem("tt_reenter_fs"); } catch {}
    if (!(document.fullscreenElement || document.webkitFullscreenElement)) {
      showToast("✅ 已更新至最新版！點一下畫面即可恢復全螢幕", 4000);
      armReenterFullscreen();
    }
  }
}

let guideIdx = 0;
let guideActive = false;
let guideRafId = 0;
let guideAutoTimer = 0;
let guideAutoPlay = false;

function stopGuideLandmark(key, tag, title, desc, camDist = 38) {
  const lm = TOWN_LANDMARKS.find((l) => l.key === key);
  if (!lm) return { title, tag, desc, cam: [0, 3.6, -4, 90] };
  const c = lm.coords || { x: 0, z: 0, roofY: 6, r: 9 };
  return {
    title,
    tag,
    desc,
    avatar: lm.portrait?.sheet || "",
    cam: [c.x, Math.max(2.0, (c.roofY || 6) * 0.42), c.z, camDist],
    worldTarget: { x: c.x, y: (c.roofY || 6) * 0.46, z: c.z, r: Math.min(8.5, Math.max(5.2, (c.r || 9) * 0.72)) },
  };
}

const GUIDE_STOPS = [
  {
    title: "🏘️ 歡迎來到紙雕小鎮！",
    tag: "預設場景導覽",
    desc: [
      "電腦按 WASD／方向鍵散步、Enter 進店；手機可用左下虛擬搖桿和互動鈕！",
      "",
      "• 答題採原料：打字與答題會獲得「學科原料」（每日黃金前 3 局雙倍）",
      "• 建鎮領金幣：開拓知識城鎮蓋建築、升星，答題時自動結算金幣稅收",
      "• 花金幣採購：用領到的金幣購買衣服、道具、街燈、裝飾與營業建築",
    ].join("\n"),
    cam: [0, 4.0, -4.0, 92],
  },
  {
    title: "📊 城鎮中心・全新雙欄總樞紐",
    tag: "核心功能",
    desc: "左側「主要／世界／個人」一鍵切換：城鎮資訊、互動科技樹、3D 建設、世界地圖、商船活動、知識競技場、圖鑑名片、任務、背包（含打字使用／售出／換料／補料）與衣櫥！",
    cam: [0, 4.0, -4.0, 92],
    spotlight: "#btnOpenTownPlanner",
  },
  {
    title: "🌍 三大 9×6 知識城鎮",
    tag: "全新玩法",
    desc: "依序開拓「翡翠生態鎮 → 英語商業港 → 數學幾何城」！點螢幕左右「‹ / ›」隨時穿梭，每座分鎮有獨特的生態鏈、S-V-O 句型商店街與幾何分數配平規則。",
    cam: [0, 4.0, -4.0, 92],
  },
  {
    title: "🌳 科技樹與 3D 建設裝飾",
    tag: "建城升級",
    desc: "在「科技樹」追蹤一～三階路線（點 ? 看規則），點節點直達 3D 建造！除了蓋樓、升星與開墾迷霧，還能自費在 9×6 外圍空地擺樹、街燈與裝飾（每人最多 60 件，刪除退 50%）。",
    cam: [0, 4.0, -4.0, 92],
  },
  {
    title: "⛵ 商船・探險・競技場與夜燈",
    tag: "挑戰與事件",
    desc: "每日可跑商船、接限時委託、闖 5 層秘境探險或進競技場練五科拿原料；夜晚記得擺街燈／吊燈照明，還要小心吉古拉來襲、掉河自救與校長突擊巡堂喔！",
    cam: [0, 4.0, -4.0, 92],
  },
  stopGuideLandmark("townhall", "🏛️ 市政廳", "小鎮市政廳｜熊博士", "在這裡跟熊博士聊天學生活禮儀，也能看每日任務領取學科原料與 XP 喔！", 38),
  stopGuideLandmark("bakery", "🥐 麵包店", "香香麵包店｜奶霜兔", "想回能量就來找奶霜兔買麵包（打出商品名字），還會學營養小知識！", 36),
  stopGuideLandmark("fountain", "⛲ 廣場", "噴水池廣場｜墨寶狸", "沒能量也不用擔心！來噴水池打「喝水」，就能免費恢復能量喔。", 34),
  stopGuideLandmark("postoffice", "📮 郵局", "小鎮郵局｜赤尾郵差", "赤尾郵差會教你寫信，而且真的可以把信寄給班上的同學喔！", 36),
  stopGuideLandmark("gazebo", "🌸 涼亭", "櫻花涼亭｜花茶團子", "打「休息」免費補能量！買溫茶或眼罩，接下來打字耗能減半。", 36),
  stopGuideLandmark("market", "🛒 市集", "市集攤位｜小龜吉", "小龜吉會教你聰明理財，還能買豐收小豬撲滿多採原料，或買造型禮包逛衣櫥！", 34),
  stopGuideLandmark("bookshop", "📚 書局", "紙雕書局｜咕咕博士", "來書局買注音字典、稅收筆記本和魔法故事書，讓打字 XP 與城鎮稅收倍增！", 38),
  stopGuideLandmark("farm", "🌾 農田", "種子商店｜柴柴農夫", "來這裡買種子，再到小鎮四周的 5 塊真 3D 農田裡直接種植與打字催熟！", 42),
  stopGuideLandmark("station", "🚉 車站", "小鎮車站｜喵喵站長", "買區間車～高鐵車票，就能搭火車去參觀其他同學佈置的小鎮！", 44),
  stopGuideLandmark("theater", "🎭 紙雕大劇場", "紙雕大劇場｜編劇與售票廳", "由波波館長駐鎮！用 48 位紙雕角色編寫 1–6 幕短劇，支援運鏡、拋物線丟道具、花草樹木造景與修辭特效，滿 3 幕達 🥈 生動演出就能掛牌售票與寫暖心短評喔！", 42),
  {
    title: "📋 下方榜單與廣場同學",
    tag: "介面亮點",
    desc: "榜單就在畫面下方！點前 16 名會直接在廣場上找到該角色，點第 17 名後會呼叫外星飛碟抓來放風；想參觀同學小鎮可到「小鎮車站」買車票喔。",
    cam: [0, 4.0, -4.0, 92],
    spotlight: "#btnLeaderboard",
  },
  {
    title: "⚙️ 右上角個人選單",
    tag: "個人與系統",
    desc: "這裡專放成績、個人設定、注音開關、遊戲介紹與更新遊戲；所有小鎮功能都整合在同張卡片下方的「📊 城鎮中心」囉！",
    cam: [0, 4.0, -4.0, 92],
    spotlight: "#playerMenuAnchor",
    openMenu: true,
  },
];

function setGuideAutoPlay(on) {
  guideAutoPlay = Boolean(on);
  if (guideAutoTimer) {
    clearTimeout(guideAutoTimer);
    guideAutoTimer = 0;
  }
  const btn = $("btnGuideAuto");
  if (btn) {
    btn.classList.toggle("is-playing", guideAutoPlay);
    btn.textContent = guideAutoPlay ? "⏸ 暫停導覽" : "▶ 自動導覽";
  }
  if (guideAutoPlay && guideActive) {
    guideAutoTimer = setTimeout(() => {
      if (!guideActive || !guideAutoPlay) return;
      if (guideIdx >= GUIDE_STOPS.length - 1) closeGuideModal();
      else {
        guideIdx += 1;
        renderGuideSlide();
        setGuideAutoPlay(true);
      }
    }, 4500);
  }
}

function openGuideModal(idx = 0) {
  guideIdx = Math.max(0, Math.min(GUIDE_STOPS.length - 1, idx));
  guideActive = true;
  $("moveHintPill")?.classList.add("hidden");
  $("guideModal")?.classList.remove("hidden");
  plaza?.setPlayerMoveLock?.(true);
  plaza?.setPreviewFullDefault?.(true);
  plaza?.setTourMode?.(true);
  renderGuideSlide();
  setGuideAutoPlay(false);
  if (guideRafId) cancelAnimationFrame(guideRafId);
  const tickSpot = () => {
    if (!guideActive) { guideRafId = 0; return; }
    positionGuideSpotlight();
    guideRafId = requestAnimationFrame(tickSpot);
  };
  guideRafId = requestAnimationFrame(tickSpot);
}

function positionGuideSpotlight() {
  const slide = GUIDE_STOPS[guideIdx];
  const layer = $("guideModal");
  const spot = $("guideSpotlight");
  if (!layer || !spot || !guideActive || layer.classList.contains("hidden")) return;

  if (slide?.worldTarget && plaza?.projectWorldToScreen) {
    const wt = slide.worldTarget;
    const center = plaza.projectWorldToScreen(wt.x, wt.y, wt.z);
    if (center?.visible) {
      const edge = plaza.projectWorldToScreen(wt.x + wt.r, wt.y, wt.z);
      const rawR = edge?.visible ? Math.abs(edge.x - center.x) : 110;
      const rad = Math.max(76, Math.min(165, Math.round(rawR)));
      spot.style.top = `${Math.round(center.y - rad)}px`;
      spot.style.left = `${Math.round(center.x - rad)}px`;
      spot.style.width = `${rad * 2}px`;
      spot.style.height = `${rad * 2}px`;
      spot.classList.add("is-world-spot");
      spot.classList.remove("hidden");
      return;
    }
  }

  spot.classList.remove("is-world-spot");
  if (!slide?.spotlight) {
    spot.classList.add("hidden");
    return;
  }
  const target = document.querySelector(slide.spotlight);
  const r1 = target?.getBoundingClientRect?.();
  if (!r1 || r1.width <= 0 || r1.height <= 0) {
    spot.classList.add("hidden");
    return;
  }
  let left = r1.left;
  let top = r1.top;
  let right = r1.right;
  let bottom = r1.bottom;
  if (slide.openMenu) {
    const pop = $("playerMenuPopover");
    const r2 = pop && !pop.classList.contains("hidden") ? pop.getBoundingClientRect() : null;
    if (r2 && r2.width > 0 && r2.height > 0) {
      left = Math.min(left, r2.left);
      top = Math.min(top, r2.top);
      right = Math.max(right, r2.right);
      bottom = Math.max(bottom, r2.bottom);
    }
  }
  const pad = 8;
  spot.style.top = `${Math.max(4, Math.round(top - pad))}px`;
  spot.style.left = `${Math.max(4, Math.round(left - pad))}px`;
  spot.style.width = `${Math.min(window.innerWidth - 8, Math.round(right - left + pad * 2))}px`;
  spot.style.height = `${Math.min(window.innerHeight - 8, Math.round(bottom - top + pad * 2))}px`;
  spot.classList.remove("hidden");
}

function renderGuideSlide() {
  const slide = GUIDE_STOPS[guideIdx];
  if (!slide) return;
  $("guideStep").textContent = `${guideIdx + 1} / ${GUIDE_STOPS.length}`;
  $("guideTag").textContent = slide.tag || "小鎮導覽";
  $("guideTitle").textContent = slide.title;
  $("guideDesc").textContent = slide.desc;

  const avEl = $("guideAvatar");
  if (avEl) {
    if (slide.avatar) {
      avEl.innerHTML = `<div class="tt-grid-sprite pose-happy" style="background-image:url('${slide.avatar}')"></div>`;
      avEl.classList.remove("hidden");
    } else {
      avEl.innerHTML = "";
      avEl.classList.add("hidden");
    }
  }

  $("btnGuidePrev").disabled = guideIdx <= 0;
  $("btnGuideNext").textContent = guideIdx >= GUIDE_STOPS.length - 1 ? "開始冒險！" : "下一站 ›";
  $("guideDots").innerHTML = GUIDE_STOPS.map((_, i) => `<span class="tt-guide-dot${i === guideIdx ? " is-active" : ""}"></span>`).join("");

  // Toggle player popover only when highlighting the top-right menu
  const pop = $("playerMenuPopover");
  if (pop) pop.classList.toggle("hidden", !slide.openMenu);
  $("btnPlayerMenu")?.setAttribute("aria-expanded", String(Boolean(slide.openMenu)));

  if (slide.cam && plaza?.setTourCamera) {
    plaza.setTourCamera(slide.cam[0], slide.cam[1], slide.cam[2], slide.cam[3]);
  }
  requestAnimationFrame(positionGuideSpotlight);
}

window.addEventListener("resize", () => {
  if (guideActive) positionGuideSpotlight();
});

function closeGuideModal() {
  guideActive = false;
  setGuideAutoPlay(false);
  if (guideRafId) { cancelAnimationFrame(guideRafId); guideRafId = 0; }
  $("guideModal")?.classList.add("hidden");
  $("guideSpotlight")?.classList.add("hidden");
  $("moveHintPill")?.classList.remove("hidden");
  closePlayerMenu();
  plaza?.setTourMode?.(false);
  plaza?.setPreviewFullDefault?.(false);
  plaza?.setPlayerMoveLock?.(false);
  if (profile && !profile.seenGuide) {
    profile.seenGuide = true;
    saveProfile(profile);
    handleDailyCheckIn();
  }
}

async function openStatsModal() {
  if (!profile) return;
  const modal = $("statsModal");
  const body = $("statsModalBody");
  if (!modal || !body) return;
  const zh = profile.typingStats?.zh || { correctChars: 0, wrongChars: 0, bestCpm: 0, totalChars: 0, totalSec: 0, rounds: 0 };
  const en = profile.typingStats?.en || { correctChars: 0, wrongChars: 0, bestCpm: 0, bestWpm: 0, totalChars: 0, totalSec: 0, rounds: 0 };
  const fmtAcc = (ok, err) => {
    const sum = ok + err;
    return sum > 0 ? `${Math.round((ok / sum) * 100)}%` : "還沒打過喔";
  };
  const fmtAvg = (chars, sec, unit) => (sec > 0 && chars > 0 ? `${Math.round((chars / sec) * 60)} ${unit}` : "還沒打過喔");
  const fmtScore = (res) => {
    if (!res || res.score === null) return "還沒打過喔";
    return `${res.score} 分`;
  };
  const weakList = Object.entries(profile.weakChars || {})
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, 8);

  const renderPanel = (zhRes, enRes, loading = false) => {
    const scoreTxt = (res) => (loading ? "計算中…" : fmtScore(res));
    body.innerHTML = `
      <div class="tt-stats-grid">
        <div class="tt-stat-panel">
          <div class="tt-stat-head">🇹🇼 中文打字成績</div>
          <div class="tt-stat-rows">
            <div class="tt-stat-row"><span>✅ 打對字數</span><span class="tt-stat-val is-ok">${Number(zh.correctChars) || 0} 字</span></div>
            <div class="tt-stat-row"><span>❌ 打錯字數</span><span class="tt-stat-val is-err">${Number(zh.wrongChars) || 0} 字</span></div>
            <div class="tt-stat-row"><span>🎯 正確率</span><span class="tt-stat-val">${fmtAcc(Number(zh.correctChars) || 0, Number(zh.wrongChars) || 0)}</span></div>
            <div class="tt-stat-row"><span>⚡ 最快速度</span><span class="tt-stat-val is-speed">${Number(zh.bestCpm) || 0} 字/分</span></div>
            <div class="tt-stat-row"><span>📈 平均速度</span><span class="tt-stat-val">${fmtAvg(Number(zh.totalChars) || 0, Number(zh.totalSec) || 0, "字/分")}</span></div>
            <div class="tt-stat-row"><span>🏅 評分</span><span class="tt-stat-val is-score">${scoreTxt(zhRes)}</span></div>
          </div>
        </div>
        <div class="tt-stat-panel is-en">
          <div class="tt-stat-head">🇺🇸 英文打字成績</div>
          <div class="tt-stat-rows">
            <div class="tt-stat-row"><span>✅ 打對字母</span><span class="tt-stat-val is-ok">${Number(en.correctChars) || 0} 個</span></div>
            <div class="tt-stat-row"><span>❌ 打錯字母</span><span class="tt-stat-val is-err">${Number(en.wrongChars) || 0} 個</span></div>
            <div class="tt-stat-row"><span>🎯 正確率</span><span class="tt-stat-val">${fmtAcc(Number(en.correctChars) || 0, Number(en.wrongChars) || 0)}</span></div>
            <div class="tt-stat-row"><span>⚡ 最快速度</span><span class="tt-stat-val is-speed">${Number(en.bestCpm) || 0} 字母/分</span></div>
            <div class="tt-stat-row"><span>📈 平均速度</span><span class="tt-stat-val">${fmtAvg(Number(en.totalChars) || 0, Number(en.totalSec) || 0, "字母/分")}</span></div>
            <div class="tt-stat-row"><span>🏅 評分</span><span class="tt-stat-val is-score">${scoreTxt(enRes)}</span></div>
          </div>
        </div>
      </div>
      ${(() => {
        const zScore = zhRes && zhRes.score !== null ? zhRes.score : null;
        const eScore = enRes && enRes.score !== null ? enRes.score : null;
        const overall = loading
          ? "計算中…"
          : (zScore !== null && eScore !== null)
            ? `${Math.round(zScore * 0.5 + eScore * 0.5)} 分`
            : "待補另一語言";
        const note = loading
          ? ""
          : eScore === null
            ? "英文評分尚未建立，多練習幾題英文就能拿到完整分數與 ×1.2 獎勵喔！"
            : zScore === null
              ? "中文評分尚未建立，切換中文練習幾句就能拿到完整分數喔！"
              : "已同時達成中英文雙語練習，非常棒！";
        return `
          <div class="tt-stat-overall-box">
            <span class="tt-stat-overall-title">🌟 雙語綜合評分（中 50% + 英 50%）</span>
            <span class="tt-stat-overall-val">${overall}</span>
            <div class="tt-stat-overall-note">${note}</div>
          </div>
        `;
      })()}
      ${weakList.length ? `
        <div class="tt-stat-weak-box">
          <div class="tt-stat-weak-title">✏️ 常打錯的字（多練習就變強喔！）</div>
          <div class="tt-stat-weak-chips">
            ${weakList.map(([ch, cnt]) => `<span class="tt-stat-weak-chip">${escapeHtml(ch)} × ${Math.max(0, Number(cnt) || 0)}</span>`).join("")}
          </div>
        </div>
      ` : ""}
    `;
  };

  renderPanel(null, null, true);
  modal.classList.remove("hidden");

  let peers = [];
  if (!isGuestProfile(profile)) {
    try { peers = await fetchLeaderboard(profile); } catch { peers = []; }
  }
  const zhRes = computeClassTypingScore(profile, peers, "zh");
  const enRes = computeClassTypingScore(profile, peers, "en");
  renderPanel(zhRes, enRes, false);
}

let _appConfirmResolver = null;
function closeAppConfirm(result = false) {
  const modal = $("appConfirmModal");
  if (modal) modal.classList.add("hidden");
  if (_appConfirmResolver) {
    const fn = _appConfirmResolver;
    _appConfirmResolver = null;
    fn(Boolean(result));
  }
}
function showAppConfirm(message, { title = "確認操作", okText = "確定", cancelText = "取消", danger = false, isAlert = false } = {}) {
  const modal = $("appConfirmModal");
  const titleEl = $("appConfirmTitle");
  const msgEl = $("appConfirmMessage");
  const okBtn = $("btnAppConfirmOk");
  const cancelBtn = $("btnAppConfirmCancel");
  if (!modal || !msgEl || !okBtn || !cancelBtn) {
    return Promise.resolve(isAlert ? (window.alert(message), true) : window.confirm(message));
  }
  if (_appConfirmResolver) closeAppConfirm(false);
  if (titleEl) titleEl.textContent = title;
  msgEl.textContent = String(message || "");
  okBtn.textContent = okText;
  okBtn.classList.toggle("tt-btn-danger", Boolean(danger));
  cancelBtn.textContent = cancelText;
  cancelBtn.classList.toggle("hidden", Boolean(isAlert));
  modal.classList.remove("hidden");
  setTimeout(() => (isAlert ? okBtn : cancelBtn)?.focus?.(), 20);
  return new Promise((resolve) => {
    _appConfirmResolver = resolve;
  });
}
window.ttConfirm = showAppConfirm;
window.ttAlert = (message, opts = {}) => showAppConfirm(message, { title: "提示", ...opts, isAlert: true });

function wireAppConfirmModal() {
  const modal = $("appConfirmModal");
  if (!modal || modal._wired) return;
  modal._wired = true;
  $("btnAppConfirmOk")?.addEventListener("click", () => closeAppConfirm(true));
  $("btnAppConfirmCancel")?.addEventListener("click", () => closeAppConfirm(false));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeAppConfirm(false);
  });
  window.addEventListener("keydown", (e) => {
    if (modal.classList.contains("hidden")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeAppConfirm(false);
    } else if (e.key === "Enter" && document.activeElement !== $("btnAppConfirmCancel")) {
      e.preventDefault();
      e.stopPropagation();
      closeAppConfirm(true);
    }
  }, true);
}

function bindEvents() {
  if (isTouchDevice) document.body.classList.add("has-touch");
  // Hybrid laptops/tablets: show touch controls only when actually touched, hide again on keyboard movement
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch" && !isTouchDevice) {
      isTouchDevice = true;
      document.body.classList.add("has-touch");
      syncTouchControls();
    }
  }, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (!hasCoarsePrimary && isTouchDevice && ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      isTouchDevice = false;
      document.body.classList.remove("has-touch");
      syncTouchControls();
    }
  });

  // Mouse wheel horizontal scrolling for single-row decor palette (prevents 3D canvas zoom too!)
  document.addEventListener("wheel", (e) => {
    const pal = e.target?.closest?.(".plaza-editor-palette");
    if (!pal || pal.scrollWidth <= pal.clientWidth) return;
    const dy = e.deltaY;
    if (Math.abs(dy) > Math.abs(e.deltaX) && dy !== 0) {
      e.preventDefault();
      e.stopPropagation();
      pal.scrollLeft += dy;
    }
  }, { passive: false, capture: true });

  // Mobile / Tablet Virtual Joystick (Pointer Events with capture + stopPropagation so it won't pan camera)
  const joyEl = $("touchJoystick");
  const joyThumb = $("touchJoystickThumb");
  if (joyEl && joyThumb) {
    const updateJoy = (clientX, clientY) => {
      const rect = joyEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = Math.max(24, rect.width * 0.34);
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      joyThumb.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      const mag = Math.min(1, dist / maxR);
      if (mag < 0.14) {
        joyMoveX = 0;
        joyMoveZ = 0;
      } else {
        joyMoveX = dx / maxR;
        joyMoveZ = -dy / maxR;
      }
      syncMovementInput();
    };
    const resetJoy = () => {
      joyPointerId = null;
      joyMoveX = 0;
      joyMoveZ = 0;
      joyEl.classList.remove("is-active");
      joyThumb.style.transform = "translate3d(0, 0, 0)";
      syncMovementInput();
    };
    joyEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      joyPointerId = e.pointerId;
      joyEl.classList.add("is-active");
      try { joyEl.setPointerCapture(e.pointerId); } catch {}
      updateJoy(e.clientX, e.clientY);
    });
    joyEl.addEventListener("pointermove", (e) => {
      if (joyPointerId !== e.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      updateJoy(e.clientX, e.clientY);
    });
    joyEl.addEventListener("pointerup", (e) => {
      if (joyPointerId !== e.pointerId) return;
      e.stopPropagation();
      resetJoy();
    });
    joyEl.addEventListener("pointercancel", (e) => {
      if (joyPointerId !== e.pointerId) return;
      resetJoy();
    });
    joyEl.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true });
    joyEl.addEventListener("touchmove", (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  }
  $("touchActionBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (panelOpen) return;
    if (active3DWorldView !== "plaza" && nearestDistrictTile) {
      handleDistrict3DTileInteract(nearestDistrictTile, active3DWorldView);
      return;
    }
    if (visitingPlayer) {
      if (nearestFarmPlot) openFieldPlotModal(nearestFarmPlot.idx);
      return;
    }
    if (nearestZone) openLandmarkInteraction(nearestZone);
    else if (nearestFarmPlot) openFieldPlotModal(nearestFarmPlot.idx);
    else if (nearestRentProp) openRentModal(nearestRentProp);
  });
  let lastAntiCheatToastAt = 0;
  const antiCheatOpts = (strict = false) => ({
    isExempt: () => profile?.role === "admin",
    strictAntiVoice: strict,
    onBlocked: (reason) => {
      const now = Date.now();
      if (now - lastAntiCheatToastAt < 1800) return;
      lastAntiCheatToastAt = now;
      if (reason === "paste") {
        showToast("🚫 請親手打字練習喔，不能複製貼上！", 2400);
      } else {
        showToast("🚫 偵測到疑似語音或非手打輸入，請親手打字喔！", 2600);
      }
    },
  });
  imeBinding = attachImeSafeInput($("typingInput"), {
    ...antiCheatOpts(true),
    onProgress: (val, isComposing) => {
      if (!panelOpen || isComposing || !currentGoal) return;
      renderGoalSentence(val);
    },
    onSubmit: (val, elapsedSec) => handleTypingSubmit(val, elapsedSec),
    onCancel: () => closeTypingPanel(),
  });

  attachImeSafeInput($("shopTypingInput"), {
    ...antiCheatOpts(false),
    onProgress: (val) => renderShopItems(val),
    onSubmit: (val) => handleShopTypingSubmit(val),
    onCancel: () => switchDlgTab("chat"),
  });

  attachImeSafeInput($("bagTypingInput"), {
    ...antiCheatOpts(false),
    onProgress: (val) => openBagModal(val),
    onSubmit: (val) => handleBagTypingSubmit(val),
    onCancel: () => $("bagModal").classList.add("hidden"),
  });
  $("tabBagUse")?.addEventListener("click", () => { bagActionMode = "use"; bagPage = 0; $("bagTypingInput").value = ""; openBagModal(""); });
  $("tabBagSell")?.addEventListener("click", () => { bagActionMode = "sell"; bagPage = 0; $("bagTypingInput").value = ""; openBagModal(""); });
  $("tabBagSwap")?.addEventListener("click", () => { bagActionMode = "swap"; bagPage = 0; $("bagTypingInput").value = ""; openBagModal(""); });
  $("tabBagBuy")?.addEventListener("click", () => { bagActionMode = "buy"; bagPage = 0; $("bagTypingInput").value = ""; openBagModal(""); });

  $("btnCloseFieldPlot")?.addEventListener("click", closeFieldPlotModal);
  const fieldImeBinding = attachImeSafeInput($("fieldTypingInput"), {
    ...antiCheatOpts(true),
    onSubmit: (val) => handleFieldTypingSubmit(val),
    onCancel: closeFieldPlotModal,
  });

  $("btnCloseRent")?.addEventListener("click", closeRentModal);
  const rentImeBinding = attachImeSafeInput($("rentTypingInput"), {
    ...antiCheatOpts(true),
    onSubmit: (val) => handleRentTypingSubmit(val),
    onCancel: closeRentModal,
  });
  $("btnSubmitRent")?.addEventListener("click", () => {
    const chk = rentImeBinding?.checkAntiCheat?.($("rentTypingInput")?.value || "");
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handleRentTypingSubmit($("rentTypingInput")?.value || "");
  });

  attachImeSafeInput($("questTypingInput"), {
    ...antiCheatOpts(false),
    onProgress: (val) => openQuestsModal(val),
    onSubmit: (val) => handleQuestTypingSubmit(val),
    onCancel: () => $("questsModal").classList.add("hidden"),
  });

  $("btnBagPrev")?.addEventListener("click", () => { bagPage = Math.max(0, bagPage - 1); openBagModal($("bagTypingInput")?.value || ""); });
  $("btnBagNext")?.addEventListener("click", () => { bagPage += 1; openBagModal($("bagTypingInput")?.value || ""); });

  attachImeSafeInput($("farmTypingInput"), {
    ...antiCheatOpts(false),
    onProgress: (val) => renderFarmPlots(val),
    onSubmit: (val) => handleFarmTypingSubmit(val),
    onCancel: () => switchDlgTab("chat"),
  });

  attachImeSafeInput($("stationTypingInput"), {
    ...antiCheatOpts(false),
    onProgress: (val) => renderStationFriends(val),
    onSubmit: (val) => handleStationTypingSubmit(val),
    onCancel: () => switchDlgTab("chat"),
  });

  $("stationSearchInput")?.addEventListener("input", (e) => {
    stationSearchQuery = e.target.value || "";
    stationPage = 0;
    renderStationFriends($("stationTypingInput")?.value || "");
  });
  $("stationFriendsList")?.addEventListener("click", async (e) => {
    const btn = e.target?.closest?.("[data-visit-uid]");
    if (!btn) return;
    e.stopPropagation();
    const uid = btn.getAttribute("data-visit-uid");
    const name = btn.getAttribute("data-visit-name") || "同學";
    if (!uid) return;
    const fb = $("stationFeedback");
    if (profile.role !== "admin" && (profile.visitTickets || 0) <= 0) {
      if (fb) {
        fb.textContent = "🎫 還沒買車票喔！請切到「🛍️ 商店」打字買車票（如：區間車票）！";
        fb.classList.add("is-err");
      }
      showToast("🎫 請先到商店打字買車票再搭車喔！", 2600);
      return;
    }
    await enterVisitMode(uid, name, true);
  });
  $("btnStationPrev")?.addEventListener("click", () => { stationPage = Math.max(0, stationPage - 1); renderStationFriends($("stationTypingInput")?.value || ""); });
  $("btnStationNext")?.addEventListener("click", () => { stationPage += 1; renderStationFriends($("stationTypingInput")?.value || ""); });

  const godzillaImeBinding = attachImeSafeInput($("godzillaInput"), {
    ...antiCheatOpts(true),
    onSubmit: (val) => handleGodzillaSubmit(val),
    onCancel: () => {},
  });
  const riverImeBinding = attachImeSafeInput($("riverInput"), {
    ...antiCheatOpts(true),
    onSubmit: (val) => handleRiverSubmit(val),
    onCancel: () => {},
  });
  const riverHaggleIme = attachImeSafeInput($("riverHaggleInput"), {
    ...antiCheatOpts(true),
    onSubmit: (val) => handleRiverHaggleSubmit(val),
    onCancel: () => {},
  });
  const guideHaggleIme = attachImeSafeInput($("guideHaggleInput"), {
    ...antiCheatOpts(true),
    onSubmit: (val) => handleGuideHaggleSubmit(val),
    onCancel: () => closeAlienGuideDealDock(),
  });
  const principalMathIme = attachImeSafeInput($("principalMathInput"), {
    ...antiCheatOpts(true),
    onSubmit: (val) => handlePrincipalMathSubmit(val),
    onCancel: () => {},
  });
  const principalPunishIme = attachImeSafeInput($("principalPunishInput"), {
    ...antiCheatOpts(true),
    isExempt: () => false,
    onSubmit: (val) => handlePrincipalPunishSubmit(val),
    onCancel: () => {},
  });
  const principalHaggleIme = attachImeSafeInput($("principalHaggleInput"), {
    ...antiCheatOpts(true),
    isExempt: () => false,
    onSubmit: (val) => handlePrincipalHaggleSubmit(val),
    onCancel: () => {},
  });

  const runMailInboxCmd = async (val) => {
    const cmd = String(val || "").trim();
    const fb = $("mailInboxFeedback");
    if (cmd === "整理" || cmd === "重新整理") {
      $("mailInboxCmdInput").value = "";
      await loadMailInboxView();
      if (fb) { fb.textContent = "🔄 已更新信箱！"; fb.classList.remove("is-err"); }
      return;
    }
    const dm = cmd.match(/^刪除\s*(\d+)$/);
    if (dm) {
      const idx = Number(dm[1]) - 1;
      if (idx >= 0 && idx < inboxCache.length) {
        await deleteTownMail(inboxCache[idx].id);
        $("mailInboxCmdInput").value = "";
        await loadMailInboxView();
        if (fb) { fb.textContent = `🗑️ 已刪除第 ${idx + 1} 封信`; fb.classList.remove("is-err"); }
        return;
      }
    }
    if (fb) {
      fb.textContent = "請打「刪除 1」刪信，或打「整理」重整信箱！";
      fb.classList.add("is-err");
    }
  };
  attachImeSafeInput($("mailInboxCmdInput"), { ...antiCheatOpts(false), onSubmit: runMailInboxCmd });
  $("btnSubmitMailInbox")?.addEventListener("click", () => runMailInboxCmd($("mailInboxCmdInput")?.value || ""));

  attachImeSafeInput($("decorTypingInput"), {
    ...antiCheatOpts(false),
    onProgress: (val) => openDecorModal(val),
    onSubmit: (val) => handleDecorTypingSubmit(val),
    onCancel: () => $("decorModal").classList.add("hidden"),
  });

  $("btnSubmitTyping").addEventListener("click", () => {
    const val = $("typingInput").value;
    const chk = imeBinding?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handleTypingSubmit(val, imeBinding?.getElapsedSec?.() || 1);
  });
  $("btnSubmitShop")?.addEventListener("click", () => handleShopTypingSubmit($("shopTypingInput")?.value || ""));
  $("btnSubmitFarm")?.addEventListener("click", () => handleFarmTypingSubmit($("farmTypingInput")?.value || ""));
  $("btnSubmitStation")?.addEventListener("click", () => handleStationTypingSubmit($("stationTypingInput")?.value || ""));
  $("btnSubmitDecor")?.addEventListener("click", () => handleDecorTypingSubmit($("decorTypingInput")?.value || ""));
  $("btnSubmitQuest")?.addEventListener("click", () => handleQuestTypingSubmit($("questTypingInput")?.value || ""));
  $("btnSubmitBag")?.addEventListener("click", () => handleBagTypingSubmit($("bagTypingInput")?.value || ""));
  $("btnSubmitField")?.addEventListener("click", () => {
    const val = $("fieldTypingInput")?.value || "";
    const chk = fieldImeBinding?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handleFieldTypingSubmit(val);
  });
  $("btnSubmitGodzilla")?.addEventListener("click", () => {
    const val = $("godzillaInput")?.value || "";
    const chk = godzillaImeBinding?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handleGodzillaSubmit(val);
  });
  $("btnSubmitRiver")?.addEventListener("click", () => {
    const val = $("riverInput")?.value || "";
    const chk = riverImeBinding?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handleRiverSubmit(val);
  });
  $("btnPayRiverUfo")?.addEventListener("click", handleRiverPayUfo);
  $("btnRiverHaggle")?.addEventListener("click", () => {
    const val = $("riverHaggleInput")?.value || "";
    const chk = riverHaggleIme?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handleRiverHaggleSubmit(val);
  });
  $("btnNightBuyLamp")?.addEventListener("click", () => openDecorModal(""));
  $("btnNightHireUfo")?.addEventListener("click", () => openAlienGuideDealDock("guide"));
  $("btnNightUfoPill")?.addEventListener("click", () => openAlienGuideDealDock("guide"));
  $("tabDealGuide")?.addEventListener("click", () => setGuideDealMode("guide"));
  $("tabDealPremium")?.addEventListener("click", () => setGuideDealMode("premium"));
  $("btnAdminCancelPremium")?.addEventListener("click", handleAdminCancelPremium);
  $("btnCloseGuideDeal")?.addEventListener("click", closeAlienGuideDealDock);
  $("btnConfirmGuideDeal")?.addEventListener("click", handleHireAlienGuideLight);
  $("btnGuideHaggle")?.addEventListener("click", () => {
    const val = $("guideHaggleInput")?.value || "";
    const chk = guideHaggleIme?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handleGuideHaggleSubmit(val);
  });
  $("btnSubmitPrincipalMath")?.addEventListener("click", () => {
    const val = $("principalMathInput")?.value || "";
    const chk = principalMathIme?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handlePrincipalMathSubmit(val);
  });
  $("btnSubmitPrincipalPunish")?.addEventListener("click", () => {
    const val = $("principalPunishInput")?.value || "";
    const chk = principalPunishIme?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handlePrincipalPunishSubmit(val);
  });
  $("btnPrincipalHaggle")?.addEventListener("click", () => {
    const val = $("principalHaggleInput")?.value || "";
    const chk = principalHaggleIme?.checkAntiCheat?.(val);
    if (chk && !chk.ok) { antiCheatOpts(true).onBlocked(chk.reason); return; }
    handlePrincipalHaggleSubmit(val);
  });
  $("btnPayPrincipalExcuse")?.addEventListener("click", handlePrincipalPayExcuse);
  $("btnPayPrincipalExcuseSolo")?.addEventListener("click", handlePrincipalPayExcuse);
  $("btnTogglePrincipalExplain")?.addEventListener("click", () => {
    $("principalMathExplain")?.classList.toggle("hidden");
  });
  $("btnSwitchPrincipalMode")?.addEventListener("click", () => {
    if (!principalExamActive || principalExamStage !== "punish" || principalPenaltyLevel < 2) return;
    principalPunishView = principalPunishView === "pay" ? "write" : "pay";
    syncPrincipalPunishPayUi();
    if (!isTouchDevice) {
      setTimeout(() => {
        if (principalPunishView === "pay") $("principalHaggleInput")?.focus();
        else $("principalPunishInput")?.focus();
      }, 30);
    }
  });
  $("btnNightBannerClose")?.addEventListener("click", () => {
    nightBannerDismissed = true;
    syncNightLampBanner();
  });
  window.addEventListener("pagehide", triggerRiverExitPenaltyOnUnload);
  window.addEventListener("beforeunload", triggerRiverExitPenaltyOnUnload);
  window.addEventListener("pagehide", triggerPrincipalExitPenaltyOnUnload);
  window.addEventListener("beforeunload", triggerPrincipalExitPenaltyOnUnload);
  $("btnGoalHint")?.addEventListener("click", () => {
    if (!currentGoal || !activeLandmark) return;
    goalHintLevel = Math.min(2, goalHintLevel + 1);
    if (pendingDialogueByZone[activeLandmark.key]) {
      pendingDialogueByZone[activeLandmark.key].hintLevel = goalHintLevel;
      persistPendingDialogueMap();
    }
    renderGoalSentence($("typingInput")?.value || "");
    if (goalHintLevel === 1) {
      setFeedback(currentGoal.hint ? "💡 已顯示解題提示！再想一想試試看～" : "💡 已給你第一個提示囉！再想一想試試看～");
    } else {
      setFeedback("💡 已顯示參考答案，打完一樣可以過關喔！");
    }
    if (!isTouchDevice) $("typingInput")?.focus();
  });
  $("btnSkipGoal")?.addEventListener("click", async () => {
    if (!activeLandmark || shopChatTurns >= MAX_SHOP_CHAT_TURNS || isChatSubmitting) return;
    await performSkipGoal(activeLandmark, null);
  });
  $("btnDoneToShop")?.addEventListener("click", () => switchDlgTab("shop"));
  $("btnDoneClose")?.addEventListener("click", closeTypingPanel);
  $("btnCloseTyping").addEventListener("click", closeTypingPanel);
  $("rpgDimBackdrop").addEventListener("click", closeTypingPanel);
  $("tabDlgChat").addEventListener("click", () => switchDlgTab("chat"));
  $("tabDlgShop").addEventListener("click", () => switchDlgTab("shop"));
  $("tabDlgQuests")?.addEventListener("click", () => { openQuestsModal(""); });
  $("tabDlgFarm").addEventListener("click", () => switchDlgTab("farm"));
  $("tabDlgStation")?.addEventListener("click", () => switchDlgTab("station"));
  $("tabDlgMailSend")?.addEventListener("click", () => switchDlgTab("mail_send"));
  $("tabDlgMailInbox")?.addEventListener("click", () => switchDlgTab("mail_inbox"));
  $("btnExitVisit")?.addEventListener("click", () => exitVisitMode());
  $("btnSendMail")?.addEventListener("click", handleSendMail);
  $("btnRefreshInbox")?.addEventListener("click", loadMailInboxView);
  $("btnMailSetNickname")?.addEventListener("click", () => { $("btnProfileEdit")?.click(); });
  $("mailToInput")?.addEventListener("input", (e) => {
    mailSelectedUid = "";
    renderMailRecipientSuggestions(e.target.value);
  });
  $("mailToInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); $("mailBodyInput")?.focus(); }
  });
  $("mailBodyInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      handleSendMail();
    }
  });
  $("mailBodyInput")?.addEventListener("input", (e) => {
    const val = e.target.value || "";
    $("mailCharCount").textContent = `${val.length} / 200`;
    const fb = $("mailSendFeedback");
    if (fb && containsProfanity(val)) {
      fb.textContent = "⚠️ 偵測到不雅字眼，請改成友善的話喔！";
      fb.classList.add("is-err");
    } else if (fb && fb.textContent.includes("不雅字眼")) {
      fb.textContent = "";
      fb.classList.remove("is-err");
    }
  });

  // 禁止複製貼上與拖曳貼入（防止學生直接貼上刷經驗、金幣或跳過罰寫／自救／殺價）
  [
    "typingInput", "shopTypingInput", "bagTypingInput", "questTypingInput",
    "farmTypingInput", "stationTypingInput", "decorTypingInput", "mailBodyInput",
    "godzillaInput", "mailInboxCmdInput",
    "riverInput", "riverHaggleInput", "guideHaggleInput",
    "principalMathInput", "principalPunishInput", "principalHaggleInput",
  ].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener("paste", (e) => {
      e.preventDefault();
      showToast("🛡️ 禁止複製貼上！請親手打字喔！", 2200);
    });
    el.addEventListener("drop", (e) => {
      e.preventDefault();
      showToast("🛡️ 禁止拖曳貼上！請親手打字喔！", 2200);
    });
    el.addEventListener("beforeinput", (e) => {
      if (e.inputType === "insertFromPaste" || e.inputType === "insertFromDrop") {
        e.preventDefault();
        showToast("🛡️ 禁止複製貼上！請親手打字喔！", 2200);
      }
    });
  });
  // 禁止選取與複製罰寫題目、殺價話術與自救標語
  ["principalIdiomTarget", "principalHaggleTarget", "riverTarget", "riverHaggleTarget", "guideHaggleTarget"].forEach((id) => {
    $(id)?.addEventListener("copy", (e) => {
      e.preventDefault();
      showToast("🚫 題目不能複製喔！請親手打字！", 2000);
    });
  });

  let suppressNextMenuClick = false;
  let suppressResetTimer = null;
  let hudTipTimer = null;
  let hudTipAutoHideTimer = null;
  let hudTipActiveEl = null;
  let hudTipOpenedByTouch = false;

  const getHudTipContent = (key) => {
    const isEn = profile?.lang === "en";
    if (key === "tickets") {
      const cnt = profile?.visitTickets || 0;
      return isEn
        ? {
            title: "🎫 Train Tickets (Visits)",
            val: `${cnt} left`,
            desc: "Buy tickets at the Town Station (Local / Express / Sightseeing / HSR). Each visit to a classmate's town uses 1 ticket.",
            hint: "Tap anywhere to close",
          }
        : {
            title: "🎫 車票（剩餘參訪次數）",
            val: `剩 ${cnt} 次`,
            desc: "在小鎮車站買票（區間車／自強號／觀光列車／高鐵）後會增加，每搭火車去參觀一次同學的小鎮扣 1 次。",
            hint: "點一下空白處可關閉",
          };
    }
    const combo = profile?.combo || 0;
    const smithVal = Number(getActiveBuffs(profile).comboMaterial || 0);
    const hasSmith = smithVal > 0;
    const matBonus = (hasSmith && combo >= 3) ? Math.max(1, Math.round(2 * smithVal)) : 0;
    return isEn
      ? {
          title: "🔥 Typing Combo",
          val: `Combo ${combo}${matBonus > 0 ? ` (+${matBonus} mat)` : ""}`,
          desc: "Finish practice sentences accurately in a row to build your combo! Build the Blacksmith in Knowledge Town to earn bonus materials at 3+ combo. Also counts toward the \"3-Combo\" quest!",
          hint: "Tap anywhere to close",
        }
      : {
          title: "🔥 打字連擊數 Combo",
          val: `${combo} 連擊${matBonus > 0 ? `（鐵匠鋪原料 +${matBonus}）` : ""}`,
          desc: "連續打對練習句（正確率 ≥ 80%）會累計！在「🏗️ 知識城鎮」建成鐵匠工坊後，達 3 連擊就能多採學科原料，也對應任務「達成 3 次連擊」。",
          hint: "點一下空白處可關閉",
        };
  };

  const hideHudTip = () => {
    clearTimeout(hudTipAutoHideTimer);
    hudTipAutoHideTimer = null;
    if (hudTipActiveEl) {
      hudTipActiveEl.classList.remove("is-tip-active");
      hudTipActiveEl = null;
    }
    hudTipOpenedByTouch = false;
    $("hudTooltip")?.classList.add("hidden");
  };

  const showHudTip = (el, key, byTouch) => {
    const tip = $("hudTooltip");
    if (!tip || !el) return;
    const data = getHudTipContent(key);
    tip.textContent = "";
    const titleRow = document.createElement("div");
    titleRow.className = "tt-hud-tooltip-title";
    const titleSpan = document.createElement("span");
    titleSpan.textContent = data.title;
    const valSpan = document.createElement("span");
    valSpan.className = "tt-hud-tooltip-val";
    valSpan.textContent = data.val;
    titleRow.append(titleSpan, valSpan);

    const descEl = document.createElement("div");
    descEl.className = "tt-hud-tooltip-desc";
    descEl.textContent = data.desc;
    tip.append(titleRow, descEl);

    if (byTouch) {
      const hintEl = document.createElement("div");
      hintEl.className = "tt-hud-tooltip-hint";
      hintEl.textContent = data.hint;
      tip.appendChild(hintEl);
    }

    if (hudTipActiveEl && hudTipActiveEl !== el) hudTipActiveEl.classList.remove("is-tip-active");
    hudTipActiveEl = el;
    hudTipOpenedByTouch = Boolean(byTouch);
    el.classList.add("is-tip-active");
    tip.classList.remove("hidden");

    const rect = el.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const margin = 12;
    const anchorX = rect.left + rect.width / 2;
    const left = Math.max(margin, Math.min(window.innerWidth - tipRect.width - margin, anchorX - tipRect.width / 2));
    const top = Math.max(margin, Math.min(window.innerHeight - tipRect.height - margin, rect.bottom + 10));
    const arrowX = Math.max(18, Math.min(tipRect.width - 18, anchorX - left));
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
    tip.style.setProperty("--arrow-x", `${Math.round(arrowX)}px`);

    clearTimeout(hudTipAutoHideTimer);
    if (byTouch) {
      hudTipAutoHideTimer = setTimeout(hideHudTip, 5000);
    }
  };

  document.querySelectorAll(".tt-hud-tip-target[data-hud-tip]").forEach((el) => {
    const key = el.getAttribute("data-hud-tip");
    let startX = 0;
    let startY = 0;

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      showHudTip(el, key, false);
    });
    el.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      if (!hudTipOpenedByTouch) hideHudTip();
    });
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      startX = e.clientX;
      startY = e.clientY;
      clearTimeout(hudTipTimer);
      hudTipTimer = setTimeout(() => {
        hudTipTimer = null;
        suppressNextMenuClick = true;
        clearTimeout(suppressResetTimer);
        closePlayerMenu();
        showHudTip(el, key, true);
        try { navigator.vibrate?.(12); } catch {}
      }, 380);
    });
    el.addEventListener("pointermove", (e) => {
      if (!hudTipTimer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
        clearTimeout(hudTipTimer);
        hudTipTimer = null;
      }
    });
    const cancelHold = () => {
      if (hudTipTimer) {
        clearTimeout(hudTipTimer);
        hudTipTimer = null;
      }
      if (suppressNextMenuClick) {
        clearTimeout(suppressResetTimer);
        suppressResetTimer = setTimeout(() => { suppressNextMenuClick = false; }, 350);
      }
    };
    el.addEventListener("pointerup", cancelHold);
    el.addEventListener("pointercancel", cancelHold);
    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });
  });

  $("hudTooltip")?.addEventListener("click", (e) => {
    e.stopPropagation();
    hideHudTip();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!hudTipActiveEl) return;
    if (e.target.closest?.(".tt-hud-tip-target") || e.target.closest?.("#hudTooltip")) return;
    hideHudTip();
  });
  window.addEventListener("resize", hideHudTip);
  window.addEventListener("scroll", hideHudTip, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && hudTipActiveEl) hideHudTip();
  });

  $("btnPlayerMenu").addEventListener("click", (e) => {
    if (suppressNextMenuClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextMenuClick = false;
      clearTimeout(suppressResetTimer);
      return;
    }
    hideHudTip();
    e.stopPropagation();
    const pop = $("playerMenuPopover");
    const open = pop.classList.contains("hidden");
    if (open) closeAllFloatingPanels("menu");
    pop.classList.toggle("hidden", !open);
    $("btnPlayerMenu").setAttribute("aria-expanded", String(open));
    $("hudMenuBadge")?.setAttribute("aria-expanded", String(open));
  });
  $("hudMenuBadge")?.addEventListener("click", (e) => {
    e.stopPropagation();
    $("btnPlayerMenu")?.click();
  });

  const openTownEmbed = (key) => {
    const host = $("townCenterEmbedHost");
    const tabPane = $("townCenterTabPane");
    if (!host || !tabPane || !isTownPlannerOpen()) return false;
    if (activeTownEmbedKey === key) {
      clearTownEmbed();
      return true;
    }
    clearTownEmbed();
    activeTownEmbedKey = key;
    tabPane.classList.add("hidden");
    host.classList.remove("hidden");
    host.classList.toggle("is-wardrobe", key === "wardrobe");
    syncSidebarActive(key);
    syncEmbedHeader(key);

    if (key === "quests" || key === "bag") {
      const modalId = key === "quests" ? "questsModal" : "bagModal";
      const modalEl = $(modalId);
      const cardEl = modalEl?.querySelector(".tt-modal-card");
      if (modalEl && cardEl) {
        townEmbedOriginalParent = modalEl;
        townEmbedOriginalCard = cardEl;
        modalEl.classList.add("hidden");
        cardEl.classList.add("tt-tp-embed-card");
        host.appendChild(cardEl);
        if (key === "quests") openQuestsModal("");
        else { bagPage = 0; openBagModal(""); }
      }
      return true;
    }
    if (key === "wardrobe") {
      openWardrobeModal({
        hostEl: host,
        onClose: () => {
          if (activeTownEmbedKey === "wardrobe") {
            activeTownEmbedKey = "";
            clearTownEmbed();
          }
        },
      });
      return true;
    }
    return false;
  };

  $("btnTownInfo")?.addEventListener("click", () => {
    clearTownEmbed();
    showTownInfoView();
  });
  $("btnQuests")?.addEventListener("click", () => {
    if (isTownPlannerOpen() && openTownEmbed("quests")) return;
    closeAllFloatingPanels("questsModal");
    openQuestsModal("");
  });
  $("btnHudQuests")?.addEventListener("click", () => {
    closeAllFloatingPanels("questsModal");
    openQuestsModal("");
  });
  $("btnTownPrev")?.addEventListener("click", (e) => {
    const vid = e.currentTarget?.dataset?.townView;
    if (vid) sync3DSignpostsAndView({ switchTo: vid });
  });
  $("btnTownNext")?.addEventListener("click", (e) => {
    const vid = e.currentTarget?.dataset?.townView;
    if (vid) sync3DSignpostsAndView({ switchTo: vid });
  });
  $("btnSummonSubordinates")?.addEventListener("click", () => {
    if (active3DWorldView !== "plaza") sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
  }, true);
  $("btnOpenTownPlanner")?.addEventListener("click", () => openPlannerGuarded("overview"));
  $("btnOpenTownPlannerMenu")?.addEventListener("click", () => openPlannerGuarded("overview"));
  $("btnOpenWorldMapMenu")?.addEventListener("click", () => openPlannerGuarded("worldmap"));
  $("btnOpenArenaMenu")?.addEventListener("click", () => openPlannerGuarded("arena"));
  $("btnDecorGoPlanner")?.addEventListener("click", () => openPlannerGuarded("overview"));
  $("btnRewardPlanner")?.addEventListener("click", () => openPlannerGuarded("overview"));
  initTownPlannerUI({
    getProfile: () => profile,
    getPlayerNickname: () => getPlayerNickname(profile),
    getEffectiveGrade: () => getEffectiveGrade(profile),
    getPlazaSummary: () => {
      const added = Array.isArray(profile?.sceneEdits?.added) ? profile.sceneEdits.added : [];
      const itemMap = new Map(DECOR_SHOP_ITEMS.map((d) => [d.type, d]));
      const buildings = added
        .filter((a) => a && BUILDING_RENT_MAP[a.type] && !(a.adminOnly && profile?.role !== "admin"))
        .map((a) => {
          const def = itemMap.get(a.type);
          const ri = BUILDING_RENT_MAP[a.type];
          return { type: a.type, name: def?.nameZh || a.type, emoji: def?.emoji || "🏠", rent: ri?.rent || 0, steps: ri?.steps || 3 };
        });
      const lamps = added.filter((a) => a && (a.type === "lamp" || a.type === "hangLantern")).length;
      const plotsRaw = Array.isArray(profile?.farmPlots) ? profile.farmPlots : [];
      const totalPlots = Math.max(FARM_PLOT_COORDS.length, plotsRaw.length || 6);
      let readyCrops = 0;
      const plots = Array.from({ length: totalPlots }, (_, idx) => {
        const locked = !isPlotUnlocked(idx);
        const sl = plotsRaw[idx];
        if (locked) return { idx, locked: true, empty: false, ready: false, pct: 0 };
        if (!sl) return { idx, locked: false, empty: true, ready: false, pct: 0 };
        const info = getCropGrowthInfo(sl);
        if (info.ready) readyCrops += 1;
        return { idx, locked: false, empty: false, ready: info.ready, pct: info.pct, emoji: info.crop?.emoji || "🌿", name: info.crop?.name || "作物" };
      });
      const te = profile ? ensureTownEngineDefaults(profile) : null;
      return {
        coins: Math.floor(Number(profile?.coins || 0)),
        xp: Math.floor(Number(profile?.xp || 0)),
        energy: Math.floor(Number(profile?.energy || 0)),
        maxEnergy: Math.floor(Number(profile?.maxEnergy || 100)),
        buildings,
        lamps,
        plots,
        readyCrops,
        unlockedCount: (te?.unlockedDistricts || []).length,
        totalDistricts: 3,
      };
    },
    goToPlazaFarm: () => {
      if (previewFullTownOn) { showToast("🌄 欣賞模式僅供瀏覽喔，按「↩ 結束欣賞」就能種田！"); return; }
      if (active3DWorldView !== "plaza") sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
      const readyIdx = (profile?.farmPlots || []).findIndex((sl, i) => isPlotUnlocked(i) && sl && getCropGrowthInfo(sl).ready);
      if (readyIdx >= 0 && FARM_PLOT_COORDS[readyIdx]) {
        const fp = FARM_PLOT_COORDS[readyIdx];
        plaza?.teleportPlayerToPos?.(fp.x, fp.z + 4.5);
        showToast(`🌾 已來到第 ${readyIdx + 1} 塊成熟農地！按 Enter 收成～`);
        return;
      }
      const farmLm = getLandmarkByKey("farm");
      if (farmLm) openLandmarkInteraction(farmLm, "shop");
    },
    openWardrobe: () => {
      closeTownPlannerModal();
      openWardrobeModal();
    },
    enterDistrict3DView: (did, editorOpts = null) => {
      closeTownPlannerModal();
      const targetDid = did || "science_ecosystem_v1";
      sync3DSignpostsAndView({ switchTo: targetDid });
      if (editorOpts?.openEditor && !visitingPlayer) {
        setTimeout(() => {
          plaza?.setEditorDockVisible?.(true, {
            selectDistrictTileKey: editorOpts.selectTileKey || "",
            armedBldId: editorOpts.armedBldId || "",
            distEdTab: editorOpts.distEdTab || "",
            hintKey: editorOpts.hintKey || "",
            feedback: editorOpts.feedback || "",
          });
        }, 120);
      }
    },
    grantArenaXp: (xp) => {
      if (!profile) return;
      profile.xp = Math.max(0, Math.floor(Number(profile.xp || 0))) + Math.max(0, Math.floor(Number(xp || 0)));
      renderHud();
    },
    onTownMutated: () => {
      renderHud();
      renderHudTownPill();
      sync3DSignpostsAndView({ silent: true });
      applySeasonalAtmosphere(false);
      if (panelOpen && activeLandmark) refreshHarvestBannerForTurn(activeLandmark.key);
    },
    getGrandFinaleSummary: () => getGrandFinaleSummary(profile),
    replayGrandFinale: () => maybeTriggerGrandFinale({ force: true }),
    onTaxCyclePity: () => {
      if (!profile || visitingPlayer || previewFullTownOn || panelOpen) return;
      if (!$("godzillaModal")?.classList.contains("hidden") || !($("riverRescueModal")?.classList.contains("hidden") ?? true)) return;
      if (active3DWorldView === "plaza") {
        if (isTownPlannerOpen()) closeTownPlannerModal();
        if (plaza?.triggerGodzilla?.()) {
          showToast("🦖 吉古拉聞到稅收金幣的香味闖進小鎮啦！準備打字守護！", 3600);
        }
      } else {
        showToast("🦖 吉古拉突襲本分鎮！快用本鎮學科咒語趕跑牠！", 3600);
        startGodzillaMinigame();
      }
    },
    saveProfile,
    renderHud,
    showToast,
    onOpen: () => {
      keysDown.clear();
      syncMovementInput();
      syncTouchControls();
      plaza?.setPlayerMoveLock?.(true);
    },
    onBeforeClose: clearTownEmbed,
    onBeforeTabSwitch: clearTownEmbed,
    onClose: () => {
      syncMovementInput();
      syncTouchControls();
      if (!panelOpen && !previewFullTownOn && !guideActive && isAnyModalClosed()) {
        plaza?.setPlayerMoveLock?.(false);
      }
    },
  });
  $("btnBag")?.addEventListener("click", () => {
    if (isTownPlannerOpen() && openTownEmbed("bag")) return;
    closeAllFloatingPanels("bagModal");
    bagPage = 0;
    openBagModal("");
  });
  $("btnHudBag")?.addEventListener("click", () => {
    closeAllFloatingPanels("bagModal");
    bagPage = 0;
    openBagModal("");
  });
  $("btnPreviewFullTown")?.addEventListener("click", () => {
    if (!previewFullTownOn && active3DWorldView !== "plaza") {
      sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
    }
    previewFullTownOn = !previewFullTownOn;
    const btn = $("btnPreviewFullTown");
    plaza?.setPreviewFullDefault?.(previewFullTownOn);
    if (previewFullTownOn) {
      closeAllFloatingPanels();
      keysDown.clear();
      plaza?.setPlayerMoveLock?.(true);
      plaza?.setTourCamera?.(0, 4, -4, 92);
      $("moveHintPill")?.classList.add("hidden");
      updateProximity();
      if (btn) {
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
        btn.textContent = "↩ 結束欣賞";
      }
      showToast("🌄 欣賞模式（僅供瀏覽）：可用滑鼠中鍵平移或滾輪縮放，按「↩ 結束欣賞」繼續遊玩！", 3400);
    } else {
      plaza?.setPlayerMoveLock?.(false);
      $("moveHintPill")?.classList.remove("hidden");
      updateProximity();
      if (btn) {
        btn.classList.remove("is-active");
        btn.setAttribute("aria-pressed", "false");
        btn.textContent = "🌄 欣賞完整小鎮風光";
      }
    }
  });
  $("btnDecor").addEventListener("click", () => {
    const plannerTarget = isTownPlannerOpen() ? getTownPlannerViewTarget() : "";
    closeAllFloatingPanels("editor");
    if (visitingPlayer) { showToast("👀 參訪同學小鎮時無法佈置喔！"); return; }
    if (previewFullTownOn) { showToast("🌄 欣賞模式僅供瀏覽喔，按「↩ 結束欣賞」就能佈置！"); return; }
    if (plannerTarget && plannerTarget !== active3DWorldView) {
      sync3DSignpostsAndView({ switchTo: plannerTarget, silent: true });
    }
    if (plaza?.setEditorDockVisible) {
      plaza.setEditorDockVisible(true);
      if (active3DWorldView !== "plaza") {
        showToast("🏗️ 知識城鎮 3D 建設：點選藍圖再點綠點空地建造・點建築可升星／搬遷／旋轉／拆除！");
      } else {
        showToast("🏗️ 建設模式：直接點選物件擺放，雙擊可拖曳移動，按右上角 ✕ 結束！");
      }
    } else {
      openDecorModal("");
    }
  });
  $("btnGuide")?.addEventListener("click", () => {
    closeAllFloatingPanels();
    if (active3DWorldView !== "plaza") sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
    openGuideModal(0);
  });
  $("btnStats")?.addEventListener("click", () => { closeAllFloatingPanels("statsModal"); openStatsModal(); });
  const openAdminOverlay = () => {
    closeAllFloatingPanels("admin");
    const modal = $("adminOverlayModal");
    const frame = $("adminOverlayFrame");
    if (!modal || !frame) return;
    const src = frame.getAttribute("data-src") || "admin.html";
    if (!frame.getAttribute("src") || frame.getAttribute("src") === "about:blank") {
      frame.setAttribute("src", src);
    }
    modal.classList.remove("hidden");
    plaza?.setPlayerMoveLock?.(true);
    syncTouchControls();
  };
  const closeAdminOverlay = () => {
    const modal = $("adminOverlayModal");
    if (!modal || modal.classList.contains("hidden")) return;
    modal.classList.add("hidden");
    plaza?.setPlayerMoveLock?.(false);
    syncTouchControls();
    // Refresh classroom settings & leaderboard silently in case admin edited them
    fetchLeaderboard(profile, true).then((board) => {
      townSettings = getCachedTownSettings();
      if (Array.isArray(board)) {
        lastLeaderboardCache = board;
        mailRecipientsCache = board.filter((x) => x.uid && x.uid !== profile.uid);
        syncSelfFromServerBoard(board);
      }
      renderHud();
    }).catch(() => {});
  };
  const readPerfForm = () => ({
    dpr: Number($("pfDpr")?.value || 1),
    defaultDist: Number($("pfDist")?.value || 50),
    shadows: Boolean($("pfShadows")?.checked),
    shadowStep: Number($("pfShadowStep")?.value || 90),
    postEnabled: Boolean($("pfPost")?.checked),
    exposure: Number($("pfExposure")?.value || 0.7),
    ao: Number($("pfAo")?.value || 0),
    maxBlur: Number($("pfBlur")?.value || 0),
    edgeLine: Number($("pfEdge")?.value || 0.42),
    sharpen: Number($("pfSharp")?.value || 0.18),
    taps: Number($("pfTaps")?.value || 3),
    anisotropy: Number($("pfAniso")?.value || 8),
    cardPerfMode: Boolean($("pfCardPerf")?.checked),
    mapSize: Number($("pfMapSize")?.value || 1024),
    samples: Number($("pfSamples")?.value || 0),
  });
  const syncPerfLabels = (cfg) => {
    if ($("pvDpr")) $("pvDpr").textContent = Number(cfg.dpr).toFixed(2);
    if ($("pvDist")) $("pvDist").textContent = String(Math.round(cfg.defaultDist));
    if ($("pvShadowStep")) $("pvShadowStep").textContent = String(Math.round(cfg.shadowStep));
    if ($("pvExposure")) $("pvExposure").textContent = Number(cfg.exposure).toFixed(2);
    if ($("pvAo")) $("pvAo").textContent = Number(cfg.ao).toFixed(2);
    if ($("pvBlur")) $("pvBlur").textContent = Number(cfg.maxBlur).toFixed(1);
    if ($("pvEdge")) $("pvEdge").textContent = Number(cfg.edgeLine).toFixed(2);
    if ($("pvSharp")) $("pvSharp").textContent = Number(cfg.sharpen).toFixed(2);
    const postOn = Boolean(cfg.postEnabled);
    $("pfPostHint")?.classList.toggle("hidden", postOn);
    document.querySelectorAll('#adminPerfPanel [data-post-only="1"]').forEach((row) => {
      row.classList.toggle("is-disabled", !postOn);
      row.querySelectorAll("input, select").forEach((ctrl) => { ctrl.disabled = !postOn; });
    });
  };
  const updatePerfLiveStats = () => {
    const el = $("perfLiveStats");
    if (!el || !plaza) return;
    const fps = plaza.getRenderFps?.() || 0;
    const st = plaza.getRenderStats?.() || {};
    el.textContent = `FPS ${fps || "--"} · ${Number(st.calls || 0).toLocaleString()} calls · ${Math.round((st.tris || 0) / 1000)}K tris · DPR ${st.dpr ?? "--"}`;
  };
  const openPerfPanel = () => {
    if (!profile || profile.role !== "admin") return;
    closeAllFloatingPanels("perf");
    let saved = null;
    try {
      const raw = localStorage.getItem("tt_admin_perf_cfg");
      if (raw) saved = JSON.parse(raw);
    } catch {}
    const cfg = { ...(plaza?.getCurrentPerfConfig?.() || {}), ...(saved && typeof saved === "object" ? saved : {}) };
    if ($("pfDpr")) $("pfDpr").value = String(cfg.dpr ?? 1);
    if ($("pfDist")) $("pfDist").value = String(cfg.defaultDist ?? 50);
    if ($("pfShadows")) $("pfShadows").checked = cfg.shadows !== false;
    if ($("pfShadowStep")) $("pfShadowStep").value = String(cfg.shadowStep ?? 90);
    if ($("pfPost")) $("pfPost").checked = cfg.postEnabled !== false;
    if ($("pfExposure")) $("pfExposure").value = String(cfg.exposure ?? 0.7);
    if ($("pfAo")) $("pfAo").value = String(cfg.ao ?? 0);
    if ($("pfBlur")) $("pfBlur").value = String(cfg.maxBlur ?? 0);
    if ($("pfEdge")) $("pfEdge").value = String(cfg.edgeLine ?? 0.42);
    if ($("pfSharp")) $("pfSharp").value = String(cfg.sharpen ?? 0.18);
    if ($("pfTaps")) $("pfTaps").value = String(cfg.taps ?? 3);
    if ($("pfAniso")) $("pfAniso").value = String(cfg.anisotropy ?? 8);
    if ($("pfCardPerf")) $("pfCardPerf").checked = cfg.cardPerfMode !== false;
    if ($("pfMapSize")) $("pfMapSize").value = String(cfg.mapSize ?? 1024);
    if ($("pfSamples")) $("pfSamples").value = String(cfg.samples ?? 0);
    if ($("pfPresetTier")) $("pfPresetTier").value = localStorage.getItem("tt_admin_perf_tier") || "auto";
    syncPerfLabels(readPerfForm());
    $("adminPerfPanel")?.classList.remove("hidden");
    updatePerfLiveStats();
    clearInterval(perfPanelTimer);
    perfPanelTimer = setInterval(updatePerfLiveStats, 500);
  };
  let persistPerfTimer = 0;
  const persistPerfCfg = (cfg, immediate = false) => {
    if (persistPerfTimer) { clearTimeout(persistPerfTimer); persistPerfTimer = 0; }
    const write = () => {
      try { localStorage.setItem("tt_admin_perf_cfg", JSON.stringify(cfg)); } catch {}
    };
    if (immediate) write();
    else persistPerfTimer = setTimeout(write, 220);
  };
  let perfApplyRaf = 0;
  let pendingPerfPatch = null;
  const flushPerfPatch = () => {
    perfApplyRaf = 0;
    if (!pendingPerfPatch) return;
    const patch = pendingPerfPatch;
    pendingPerfPatch = null;
    plaza?.applyCustomPerfConfig?.(patch);
  };
  $("btnAdminPerfPanel")?.addEventListener("click", openPerfPanel);
  $("selAdminWeather")?.addEventListener("change", (ev) => {
    if (!isStaffRole(profile)) return;
    const val = ev.target?.value || "auto";
    try { localStorage.setItem("tt_admin_weather_override", val); } catch {}
    applySeasonalAtmosphere(true);
    const labelMap = { auto: "自動（低比例輪換）", clear: "晴天", rain: "下雨", snow: "下雪（銀白雪景）" };
    showToast(`🌤️ 已切換天氣：${labelMap[val] || val}`, 2200);
  });
  $("btnAdminPlayTheater")?.addEventListener("click", () => {
    if (!isStaffRole(profile)) return;
    if (visitingPlayer) {
      showToast("👀 參訪別人小鎮時無法觸發劇場喔，請先回自己小鎮！");
      return;
    }
    const sel = $("selAdminTheater");
    const theaterId = sel?.value || "principal";
    const label = sel?.options?.[sel.selectedIndex]?.textContent || "小鎮劇場";
    closeAllFloatingPanels();
    if (panelOpen) closeTypingPanel();
    closeFieldPlotModal();
    closeRentModal();
    closeAlienGuideDealDock();
    if (active3DWorldView !== "plaza") sync3DSignpostsAndView({ switchTo: "plaza", silent: true });
    const started = plaza?.triggerTheater?.(theaterId, true);
    if (started) {
      showToast(`🎬 立即演出：${label}！`, 2600);
    } else {
      showToast("🎭 目前已有演出或事件進行中，請等這場結束再試喔！", 3000);
    }
  });
  $("btnClosePerfPanel")?.addEventListener("click", closePerfPanel);
  const PERF_ID_KEY = {
    pfDpr: "dpr",
    pfDist: "defaultDist",
    pfShadows: "shadows",
    pfShadowStep: "shadowStep",
    pfPost: "postEnabled",
    pfExposure: "exposure",
    pfAo: "ao",
    pfBlur: "maxBlur",
    pfEdge: "edgeLine",
    pfSharp: "sharpen",
    pfTaps: "taps",
    pfAniso: "anisotropy",
  };
  Object.entries(PERF_ID_KEY).forEach(([id, key]) => {
    const onLiveChange = (e) => {
      const cfg = readPerfForm();
      syncPerfLabels(cfg);
      persistPerfCfg(cfg, e?.type === "change");
      // Send only the changed knob coalesced per animation frame!
      pendingPerfPatch = { ...(pendingPerfPatch || {}), [key]: cfg[key] };
      if (!perfApplyRaf) perfApplyRaf = requestAnimationFrame(flushPerfPatch);
    };
    $(id)?.addEventListener("input", onLiveChange);
    $(id)?.addEventListener("change", onLiveChange);
  });
  ["pfCardPerf", "pfMapSize", "pfSamples"].forEach((id) => {
    $(id)?.addEventListener("change", () => {
      const cfg = readPerfForm();
      persistPerfCfg(cfg, true);
      showToast("💾 已自動記錄，點「試看重載」套用此選項", 1800);
    });
  });
  $("btnSavePerfCfg")?.addEventListener("click", () => {
    if (!profile || profile.role !== "admin") return;
    const cfg = readPerfForm();
    try {
      localStorage.setItem("tt_admin_perf_cfg", JSON.stringify(cfg));
      sessionStorage.setItem("tt_reenter_fs", "1");
    } catch {}
    showToast("💾 已儲存效能參數，正在重新載入套用全部效果…", 1800);
    setTimeout(() => location.reload(), 250);
  });
  $("btnResetPerfCfg")?.addEventListener("click", () => {
    if (!profile || profile.role !== "admin") return;
    try {
      localStorage.removeItem("tt_admin_perf_cfg");
      sessionStorage.setItem("tt_reenter_fs", "1");
    } catch {}
    showToast("↩ 已恢復該檔預設設定（雲端預設優先），正在重新載入…", 1800);
    setTimeout(() => location.reload(), 250);
  });
  const TIER_LABELS_ZH = { auto: "自動", smooth: "流暢", standard: "標準", high: "高畫質" };
  $("pfPresetTier")?.addEventListener("change", (e) => {
    if (!profile || profile.role !== "admin") return;
    const next = String(e.target?.value || "auto");
    const cur = localStorage.getItem("tt_admin_perf_tier") || "auto";
    if (next === cur) return;
    try {
      if (next === "auto") localStorage.removeItem("tt_admin_perf_tier");
      else localStorage.setItem("tt_admin_perf_tier", next);
      localStorage.removeItem("tt_admin_perf_cfg");
      sessionStorage.setItem("tt_reenter_fs", "1");
    } catch {}
    showToast(`🎨 已切換為「${TIER_LABELS_ZH[next] || next}」Profile，正在重新載入…`, 1800);
    setTimeout(() => location.reload(), 250);
  });
  $("btnSavePerfPreset")?.addEventListener("click", async () => {
    if (!profile || profile.role !== "admin") return;
    const tier = String($("pfPresetTier")?.value || "auto");
    if (tier === "auto") {
      showToast("⚠️ 請先在上方 Profile 下拉選擇「流暢」「標準」或「高畫質」再儲存！", 2800);
      return;
    }
    const label = TIER_LABELS_ZH[tier] || tier;
    const ok = await showAppConfirm(
      `確定要以目前的效能參數覆寫並取代原有的「${label}」Profile 預設值嗎？\n所有判定為「${label}」的裝置下次進入都會套用這組設定。`,
      { title: `取代「${label}」Profile？`, okText: "確定取代", cancelText: "取消", danger: true }
    );
    if (!ok) return;
    const cfg = readPerfForm();
    const btn = $("btnSavePerfPreset");
    if (btn) btn.disabled = true;
    try {
      const nextSettings = await savePerfProfilePreset(tier, cfg);
      if (nextSettings) townSettings = nextSettings;
      try { localStorage.removeItem("tt_admin_perf_cfg"); } catch {}
      showToast(`✅ 已取代「${label}」Profile 預設值！`, 2800);
    } catch (err) {
      showToast(`⚠️ 儲存失敗：${err?.message || "請確認已登入管理員"}`, 2800);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
  $("btnClearPerfPreset")?.addEventListener("click", async () => {
    if (!profile || profile.role !== "admin") return;
    const tier = String($("pfPresetTier")?.value || "auto");
    if (tier === "auto") {
      showToast("⚠️ 請先選擇要清除預設值的 Profile（「流暢」「標準」或「高畫質」）！", 2600);
      return;
    }
    const label = TIER_LABELS_ZH[tier] || tier;
    const ok = await showAppConfirm(
      `確定要清除「${label}」的雲端預設值，恢復為系統內建參數嗎？`,
      { title: `清除「${label}」預設？`, okText: "確定清除", cancelText: "取消", danger: true }
    );
    if (!ok) return;
    const btn = $("btnClearPerfPreset");
    if (btn) btn.disabled = true;
    try {
      const nextSettings = await savePerfProfilePreset(tier, null);
      if (nextSettings) townSettings = nextSettings;
      showToast(`🗑️ 已清除「${label}」雲端預設，改回內建值`, 2400);
    } catch (err) {
      showToast(`⚠️ 清除失敗：${err?.message || "請確認已登入管理員"}`, 2800);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
  $("selAdminGrade")?.addEventListener("change", (e) => {
    if (!isStaffRole(profile)) return;
    const next = Number(e.target?.value || 0);
    try {
      if (next === 0) localStorage.removeItem("tt_admin_preview_grade");
      else localStorage.setItem("tt_admin_preview_grade", String(next));
    } catch {}
    if (next >= 4) profile.zhuyin = false;
    else if (next === 0 || next === 3) profile.zhuyin = true;
    ensureGradeQuestionBanks(getEffectiveGrade()).catch(() => false);
    renderHud();
    if ($("leaderboardListDrawer") && !$("leaderboardListDrawer").classList.contains("hidden")) {
      renderLeaderboardDrawer(0);
    }
    if (next === 0) {
      showToast("🎒 已恢復「管理員預設」身分", 2600);
    } else {
      const pct = Math.round(getEnRatioByGrade(next) * 100);
      const modeDesc = next >= 4 ? "襯線體・禁開注音・教學模式" : "可開注音・照打模式";
      showToast(`🎒 已切換「${next} 年級」預覽：${modeDesc}・英文約 ${pct}%`, 3200);
    }
  });
  $("btnAdminPanelLink")?.addEventListener("click", openAdminOverlay);
  $("btnCloseAdminOverlay")?.addEventListener("click", closeAdminOverlay);
  window.addEventListener("message", (e) => {
    if (e.origin === window.location.origin && e.data?.type === "tt_close_admin_modal") {
      closeAdminOverlay();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !($("adminOverlayModal")?.classList.contains("hidden") ?? true)) {
      closeAdminOverlay();
    }
  });
  $("btnProfileEdit")?.addEventListener("click", () => {
    closePlayerMenu();
    if (!profile) return;
    $("editNicknameInput").value = profile.nickname || (isGuestProfile(profile) ? profile.displayName || "" : "");
    $("editNicknameFb").textContent = "";
    $("editNicknameFb").classList.remove("is-err");
    $("editOldPassword").value = "";
    $("editNewPassword").value = "";
    $("editConfirmPassword").value = "";
    $("editPasswordFb").textContent = "";
    $("editPasswordFb").classList.remove("is-err");
    $("editPasswordSection")?.classList.toggle("hidden", isGuestProfile(profile) || profile.role === "admin");
    syncAudioSettingsUi();
    $("profileEditModal")?.classList.remove("hidden");
  });
  function syncAudioSettingsUi() {
    const st = townAudio.getSettings();
    const bgmChk = $("chkBgmEnabled");
    const sfxChk = $("chkSfxEnabled");
    const voChk = $("chkVoiceEnabled");
    const bgmRng = $("rngBgmVol");
    const sfxRng = $("rngSfxVol");
    const voRng = $("rngVoiceVol");
    if (bgmChk) bgmChk.checked = st.bgmEnabled;
    if (sfxChk) sfxChk.checked = st.sfxEnabled;
    if (voChk) voChk.checked = st.voiceEnabled;
    if (bgmRng) { bgmRng.value = String(Math.round(st.bgmVol * 100)); bgmRng.disabled = !st.bgmEnabled; }
    if (sfxRng) { sfxRng.value = String(Math.round(st.sfxVol * 100)); sfxRng.disabled = !st.sfxEnabled; }
    if (voRng) { voRng.value = String(Math.round(st.voiceVol * 100)); voRng.disabled = !st.voiceEnabled; }
    if ($("lblBgmVol")) $("lblBgmVol").textContent = `${Math.round(st.bgmVol * 100)}%`;
    if ($("lblSfxVol")) $("lblSfxVol").textContent = `${Math.round(st.sfxVol * 100)}%`;
    if ($("lblVoiceVol")) $("lblVoiceVol").textContent = `${Math.round(st.voiceVol * 100)}%`;
  }
  $("chkBgmEnabled")?.addEventListener("change", (e) => {
    townAudio.setSettings({ bgmEnabled: e.target.checked });
    syncAudioSettingsUi();
    if (e.target.checked) syncSceneAudio(true);
  });
  $("chkSfxEnabled")?.addEventListener("change", (e) => {
    townAudio.setSettings({ sfxEnabled: e.target.checked });
    syncAudioSettingsUi();
    if (e.target.checked) townAudio.playSfx("click");
  });
  $("chkVoiceEnabled")?.addEventListener("change", (e) => {
    townAudio.setSettings({ voiceEnabled: e.target.checked });
    syncAudioSettingsUi();
    if (e.target.checked) townAudio.playVoice("welcome_town");
  });
  $("rngBgmVol")?.addEventListener("input", (e) => {
    const v = Number(e.target.value) / 100;
    townAudio.setSettings({ bgmVol: v });
    if ($("lblBgmVol")) $("lblBgmVol").textContent = `${Math.round(v * 100)}%`;
  });
  $("rngSfxVol")?.addEventListener("input", (e) => {
    const v = Number(e.target.value) / 100;
    townAudio.setSettings({ sfxVol: v });
    if ($("lblSfxVol")) $("lblSfxVol").textContent = `${Math.round(v * 100)}%`;
  });
  $("rngVoiceVol")?.addEventListener("input", (e) => {
    const v = Number(e.target.value) / 100;
    townAudio.setSettings({ voiceVol: v });
    if ($("lblVoiceVol")) $("lblVoiceVol").textContent = `${Math.round(v * 100)}%`;
  });
  $("btnTestAudioSfx")?.addEventListener("click", () => {
    townAudio.unlock();
    townAudio.playSfx("win");
  });
  $("btnReplayIntroStory")?.addEventListener("click", () => {
    townAudio.unlock();
    townAudio.playVoice("story_intro");
    $("btnSkipStoryVoice")?.classList.remove("hidden");
    showToast("📜 開始播放〈紙雕小鎮記〉說書旁白！", 2600);
  });
  $("btnSkipStoryVoice")?.addEventListener("click", () => {
    townAudio.stopVoice();
    $("btnSkipStoryVoice")?.classList.add("hidden");
  });
  townAudio.onVoiceStateChange((voiceKey) => {
    $("btnSkipStoryVoice")?.classList.toggle("hidden", voiceKey !== "story_intro");
  });
  $("btnSaveNickname")?.addEventListener("click", async () => {
    if (!profile) return;
    const nk = ($("editNicknameInput")?.value || "").trim().slice(0, 12);
    const fb = $("editNicknameFb");
    if (!nk) {
      fb.textContent = "請先輸入暱稱喔！";
      fb.classList.add("is-err");
      return;
    }
    if (containsProfanity(nk)) {
      fb.textContent = "暱稱含有不雅字眼，請換一個可愛的暱稱喔！";
      fb.classList.add("is-err");
      return;
    }
    profile.nickname = nk;
    if (isGuestProfile(profile)) profile.displayName = nk;
    const res = await saveProfile(profile);
    if (res && res.ok === false && res.error) {
      fb.textContent = res.error;
      fb.classList.add("is-err");
      return;
    }
    renderHud();
    syncPlayerNameplate();
    fb.textContent = `✅ 已更新暱稱為「${nk}」！`;
    fb.classList.remove("is-err");
    showToast(`✨ 暱稱已改成「${nk}」囉！`);
  });
  $("btnSavePassword")?.addEventListener("click", async () => {
    if (!profile || isGuestProfile(profile)) return;
    const oldPassword = ($("editOldPassword")?.value || "").trim();
    const newPassword = ($("editNewPassword")?.value || "").trim();
    const confirmPass = ($("editConfirmPassword")?.value || "").trim();
    const fb = $("editPasswordFb");
    if (!oldPassword || !newPassword) {
      fb.textContent = "請輸入原本的密碼和新密碼！";
      fb.classList.add("is-err");
      return;
    }
    if (newPassword.length < 4) {
      fb.textContent = "新密碼至少要 4 個字或數字喔！";
      fb.classList.add("is-err");
      return;
    }
    if (newPassword !== confirmPass) {
      fb.textContent = "兩次輸入的新密碼不一樣喔！";
      fb.classList.add("is-err");
      return;
    }
    try {
      const r = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "change_self_password", oldPassword, newPassword }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) {
        fb.textContent = j.error || "更新密碼失敗，請再試一次";
        fb.classList.add("is-err");
        return;
      }
      $("editOldPassword").value = "";
      $("editNewPassword").value = "";
      $("editConfirmPassword").value = "";
      fb.textContent = "✅ 密碼更新成功！下次請用新密碼登入喔～";
      fb.classList.remove("is-err");
      showToast("🔑 密碼已更新成功！");
    } catch {
      fb.textContent = "網路忙碌中，請稍後再試";
      fb.classList.add("is-err");
    }
  });
  $("btnCloseGuide")?.addEventListener("click", closeGuideModal);
  $("btnGuideAuto")?.addEventListener("click", () => setGuideAutoPlay(!guideAutoPlay));
  $("btnGuidePrev")?.addEventListener("click", () => {
    setGuideAutoPlay(false);
    guideIdx = Math.max(0, guideIdx - 1);
    renderGuideSlide();
  });
  $("btnGuideNext")?.addEventListener("click", () => {
    setGuideAutoPlay(false);
    if (guideIdx >= GUIDE_STOPS.length - 1) closeGuideModal();
    else { guideIdx += 1; renderGuideSlide(); }
  });
  $("btnWardrobe")?.addEventListener("click", () => {
    if (isTownPlannerOpen() && openTownEmbed("wardrobe")) return;
    closeAllFloatingPanels();
    openWardrobeModal();
  });
  $("btnHudWardrobe")?.addEventListener("click", () => {
    closeAllFloatingPanels();
    openWardrobeModal();
  });
  $("btnTheater")?.addEventListener("click", () => {
    openTheaterApp("studio");
  });
  $("btnRewardWardrobe").addEventListener("click", () => { closeAllFloatingPanels(); openWardrobeModal(); });
  $("btnLeaderboard").addEventListener("click", (e) => { e.stopPropagation(); toggleLeaderboardDrawer(); });
  window.addEventListener("resize", () => {
    const lb = $("leaderboardListDrawer");
    if (lb && !lb.classList.contains("hidden")) syncMobileLeaderboardDrawerTop();
  });

  const handleToggleLanguage = async () => {
    if (!profile) return;
    if (townSettings?.classLangMode === "en_only") {
      showToast("🔒 老師已開啟本堂「強制英文」模式喔！", 2400);
      return;
    }
    profile.lang = profile.lang === "en" ? "zh" : "en";
    activeChatLang = profile.lang;
    await saveProfile(profile);
    renderHud();
    updateProximity();
    if (panelOpen && activeLandmark) {
      applyDialoguePayload(buildLocalFallbackReply({
        landmark: activeLandmark,
        lang: activeChatLang,
        difficulty: getAutoDifficulty(),
        grade: getEffectiveGrade(),
        weakChars: getTopWeakChars(3),
      }));
      if (activeChatLang === "en") showToast("🇬🇧 已切換英文模式：原料 +1 · XP ×1.2 加成！", 2400);
    }
  };
  $("btnLangToggle").addEventListener("click", handleToggleLanguage);
  $("btnDlgLangToggle")?.addEventListener("click", handleToggleLanguage);

  $("btnZhuyinToggle").addEventListener("click", async () => {
    if (!profile) return;
    if (isZhuyinLockedForProfile(profile)) {
      profile.zhuyin = false;
      renderHud();
      showToast("四年級以上已停用注音字體（使用 Noto Serif TC）");
      return;
    }
    profile.zhuyin = profile.zhuyin === false;
    await saveProfile(profile);
    renderHud();
    if (panelOpen) renderGoalSentence($("typingInput").value);
    showToast(profile.zhuyin ? "已開啟注音字體（Bpmf Huninn）" : "已切換為 Noto Serif TC 字體");
  });
  const handleToggleAiMode = async () => {
    if (!profile) return;
    if (isGuestProfile(profile)) {
      showToast("🤖 試玩模式使用內建題庫，登入正式帳號即可切換 AI 模式！");
      return;
    }
    profile.aiMode = !profile.aiMode;
    await saveProfile(profile);
    renderHud();
    showToast(profile.aiMode ? "🤖 已開啟 AI 對話模式（自由發問會呼叫 AI）" : "📚 已關閉 AI 模式（使用內建 1,145 題教學題庫）");
  };
  $("btnAiModeToggle")?.addEventListener("click", handleToggleAiMode);
  $("btnDlgAiToggle")?.addEventListener("click", handleToggleAiMode);

  const cycleTimeOfDay = () => {
    timeIdx = (timeIdx + 1) % TIME_MODES.length;
    const tod = TIME_MODES[timeIdx];
    plaza?.applyTimeOfDay?.(tod);
    renderHud();
    showToast(`時段已切換為：${TIME_LABELS[tod]}`, 1400);
  };
  $("btnTimeCycle")?.addEventListener("click", cycleTimeOfDay);
  $("btnHudTimeCycle")?.addEventListener("click", (e) => {
    e.stopPropagation();
    cycleTimeOfDay();
  });

  let _farewellActive = false;
  async function playFarewellStoryAndLogout() {
    if (_farewellActive) return;
    _farewellActive = true;
    closePlayerMenu();
    await exitAppFullscreen();
    // Sign out immediately in parallel so even closing the tab leaves the account safely logged out
    const signOutPromise = signOutPlayer().catch(() => {});

    const ov = document.createElement("div");
    ov.id = "farewellOverlay";
    ov.className = "tt-loading-overlay tt-farewell-overlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.innerHTML = `
      <div class="tt-loading-stack">
        <div class="tt-loading-story">
          <div class="tt-loading-story-title">📜 離鎮記</div>
          <p class="tt-loading-story-line">打完字、領完稅收，天邊的鐘聲慢慢輕了下來。</p>
          <p class="tt-loading-story-line">你把考卷收好，沿著來時的小溪，一路走回<strong>現實世界</strong>。</p>
          <p class="tt-loading-story-line">臨走前還在路口摺了隻<strong>紙飛機</strong>做記號，想說下次再帶朋友來。</p>
          <p class="tt-loading-story-line">誰知回頭一瞧——紙雕小鎮已藏進雲霧裡，連<strong>吉古拉</strong>都揮著小手道別。</p>
          <p class="tt-loading-story-line">別擔心，下次敲起鍵盤，小溪盡頭的<strong>燈火</strong>會再為你亮起！</p>
        </div>
        <button type="button" class="tt-farewell-skip" id="btnFarewellSkip">點擊畫面立即返回登入頁 ›</button>
      </div>
    `;
    document.body.appendChild(ov);
    townAudio.playBgm("story");
    townAudio.playVoice("story_farewell");

    const lines = [...ov.querySelectorAll(".tt-loading-story-line")];
    const timers = [];
    lines.forEach((ln, idx) => {
      timers.push(setTimeout(() => ln.classList.add("is-shown"), 180 + idx * 480));
    });

    let finished = false;
    const finish = async () => {
      if (finished) return;
      finished = true;
      townAudio.stopVoice();
      timers.forEach((t) => clearTimeout(t));
      await signOutPromise;
      location.reload();
    };
    timers.push(setTimeout(finish, 4200));
    ov.addEventListener("click", finish);
    ov.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") finish();
    });
    ov.querySelector("#btnFarewellSkip")?.focus?.();
  }

  $("btnLogout").addEventListener("click", () => {
    playFarewellStoryAndLogout();
  });

  $("btnSkipGodzilla")?.addEventListener("click", () => {
    plaza?.skipGodzillaToTyping?.();
  });
  $("btnAdminCloseRiver")?.addEventListener("click", adminForceCloseRiver);
  $("btnAdminClosePrincipal")?.addEventListener("click", adminForceClosePrincipal);
  $("btnAdminCloseTheater")?.addEventListener("click", adminForceCloseActiveEvent);
  wireAppConfirmModal();
  $("btnCloseGodzilla")?.addEventListener("click", async () => {
    if (profile?.role === "admin") {
      if (godzillaTimer) { clearInterval(godzillaTimer); godzillaTimer = 0; }
      $("godzillaModal")?.classList.add("hidden");
      plaza?.setPlayerMoveLock?.(false);
      plaza?.resolveGodzilla?.("cancel");
      showToast("🛠️ 管理員已直接關閉吉古拉事件（無破壞）", 2200);
      return;
    }
    const ok = await showAppConfirm("確定要放棄嗎？放棄的話吉古拉可能會破壞東西或偷吃作物喔！", {
      title: "🦖 放棄趕走吉古拉？",
      okText: "確定放棄",
      cancelText: "繼續打字",
      danger: true,
    });
    if ($("godzillaModal")?.classList.contains("hidden")) return;
    if (!ok) {
      setTimeout(() => $("godzillaInput")?.focus(), 20);
      return;
    }
    if (godzillaTimer) { clearInterval(godzillaTimer); godzillaTimer = 0; }
    $("godzillaModal")?.classList.add("hidden");
    plaza?.setPlayerMoveLock?.(false);
    plaza?.resolveGodzilla?.(false);
    applyGodzillaFailurePenalty(true);
  });

  $("btnRefreshCache")?.addEventListener("click", async () => {
    const btn = $("btnRefreshCache");
    if (btn) btn.disabled = true;
    showToast("🔄 正在清除快取並更新到最新版…", 3000);
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {}
    const url = new URL(location.href);
    url.searchParams.set("refresh", String(Date.now()));
    try { sessionStorage.setItem("tt_reenter_fs", "1"); } catch {}
    location.replace(url.toString());
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mid = btn.getAttribute("data-close-modal");
      if ((mid === "questsModal" && activeTownEmbedKey === "quests") || (mid === "bagModal" && activeTownEmbedKey === "bag")) {
        clearTownEmbed();
        return;
      }
      $(mid)?.classList.add("hidden");
    });
  });

  document.addEventListener("click", (e) => {
    const menuAnchor = $("playerMenuAnchor");
    if (menuAnchor && e.target?.isConnected && !menuAnchor.contains(e.target)) closePlayerMenu();
    const anchor = $("lbDrawerAnchor");
    const drawer = $("leaderboardListDrawer");
    if (anchor && drawer && !drawer.classList.contains("hidden") && e.target?.isConnected && !anchor.contains(e.target) && !e.target.closest("#btnLeaderboard")) {
      drawer.classList.add("hidden");
      $("btnLeaderboard")?.setAttribute("aria-expanded", "false");
      syncTouchControls();
    }
  });

  document.addEventListener("contextmenu", (e) => {
    if (profile?.role !== "admin") e.preventDefault();
  });

  // Caps Lock & Full-width ASCII/space live typing warning banner
  let imeWarnEl = document.getElementById("imeWarnBanner");
  if (!imeWarnEl) {
    imeWarnEl = document.createElement("div");
    imeWarnEl.id = "imeWarnBanner";
    imeWarnEl.className = "tt-ime-warn hidden";
    imeWarnEl.setAttribute("role", "status");
    imeWarnEl.setAttribute("aria-live", "polite");
    document.body.appendChild(imeWarnEl);
  }
  const FULLWIDTH_RE = /[\u3000\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/;
  let lastCapsOn = false;
  const isTextInputEl = (el) => Boolean(el && el.tagName === "INPUT" && (el.type === "text" || el.type === "password" || el.type === "search" || !el.type));
  const refreshImeWarn = (el = document.activeElement) => {
    if (!imeWarnEl) return;
    if (!isTextInputEl(el)) {
      imeWarnEl.classList.add("hidden");
      return;
    }
    const msgs = [];
    if (lastCapsOn) msgs.push("⚠️ 大寫鎖定（Caps Lock）已開啟，按一下切回小寫");
    if (el.type !== "password" && FULLWIDTH_RE.test(String(el.value || ""))) {
      msgs.push("⚠️ 偵測到「全形」英數或空白，按 Shift + Space 切回半形");
    }
    if (msgs.length > 0) {
      imeWarnEl.textContent = msgs.join(" ｜ ");
      imeWarnEl.classList.remove("hidden");
    } else {
      imeWarnEl.classList.add("hidden");
    }
  };
  const onModKey = (e) => {
    if (typeof e.getModifierState === "function") lastCapsOn = Boolean(e.getModifierState("CapsLock"));
    refreshImeWarn(document.activeElement);
  };
  window.addEventListener("keydown", onModKey, true);
  window.addEventListener("keyup", onModKey, true);
  document.addEventListener("input", (e) => refreshImeWarn(e.target), true);
  document.addEventListener("focusin", (e) => refreshImeWarn(e.target), true);
  document.addEventListener("focusout", () => { imeWarnEl?.classList.add("hidden"); }, true);

  // Mobile/Tablet soft keyboard detection: hide shopkeeper portrait & hint bubble ONLY while keyboard is actually open
  let kbBaseW = window.innerWidth;
  let kbBaseH = Math.max(window.innerHeight, window.visualViewport ? window.visualViewport.height : 0);
  const syncSoftKeyboardUi = () => {
    const active = document.activeElement;
    const inTypingPanel = Boolean(active && active.closest?.("#typingPanel") && (active.tagName === "INPUT" || active.tagName === "TEXTAREA"));
    const curW = window.innerWidth;
    const vv = window.visualViewport;
    const vvH = vv ? vv.height : window.innerHeight;
    const vvTop = vv ? vv.offsetTop : 0;
    // Reset baseline when device rotates or width changes significantly
    if (Math.abs(curW - kbBaseW) > 60) {
      kbBaseW = curW;
      kbBaseH = Math.max(window.innerHeight, vvH);
    } else if (!inTypingPanel) {
      // Refresh baseline whenever no typing input is active
      kbBaseH = Math.max(kbBaseH, window.innerHeight, vvH);
    } else if (vvH > kbBaseH) {
      kbBaseH = vvH;
    }
    const kbBottom = Math.max(0, kbBaseH - vvH - vvTop);
    const kbShrink = kbBaseH - vvH;
    const kbLooksOpen = kbShrink > 110 || vvH < kbBaseH * 0.82;
    const showCompact = Boolean(isTouchDevice && inTypingPanel && kbLooksOpen);
    document.body.classList.toggle("is-kbd-open", showCompact);
    if (showCompact) {
      const bottomOffset = Math.max(0, window.innerHeight - vvH - vvTop);
      document.documentElement.style.setProperty("--vv-bottom", `${Math.round(bottomOffset)}px`);
      document.documentElement.style.setProperty("--vv-height", `${Math.round(vvH)}px`);
    } else {
      document.documentElement.style.removeProperty("--vv-bottom");
      document.documentElement.style.removeProperty("--vv-height");
    }
  };
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncSoftKeyboardUi);
    window.visualViewport.addEventListener("scroll", syncSoftKeyboardUi);
  }
  window.addEventListener("resize", syncSoftKeyboardUi);
  document.addEventListener("focusin", () => { setTimeout(syncSoftKeyboardUi, 80); setTimeout(syncSoftKeyboardUi, 300); }, true);
  document.addEventListener("focusout", () => { setTimeout(syncSoftKeyboardUi, 140); setTimeout(syncSoftKeyboardUi, 350); }, true);

  $("aiProvider").addEventListener("change", syncAiBaseUrlField);
  $("btnSaveAiKey").addEventListener("click", () => {
    saveAiConfig({
      provider: $("aiProvider").value,
      baseUrl: $("aiBaseUrl").value.trim(),
      model: $("aiModel").value.trim(),
      apiKey: $("aiApiKey").value.trim(),
    });
    $("aiSettingsModal").classList.add("hidden");
    showToast("🤖 AI 設定已儲存");
  });
  $("btnClearAiKey").addEventListener("click", () => {
    saveAiConfig(null);
    $("aiApiKey").value = "";
    $("aiSettingsModal").classList.add("hidden");
    showToast("已清除個人 API Key");
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      // Close topmost open overlay/panel cleanly
      if (!$("godzillaModal").classList.contains("hidden")) return;
      if (!$("riverRescueModal")?.classList.contains("hidden")) return;
      if (!$("principalExamDock")?.classList.contains("hidden")) return;
      if (!$("alienGuideDealDock")?.classList.contains("hidden")) { closeAlienGuideDealDock(); return; }
      if (!$("guideModal").classList.contains("hidden")) { closeGuideModal(); return; }
      if (!$("bagModal").classList.contains("hidden")) { $("bagModal").classList.add("hidden"); return; }
      if (!$("questsModal").classList.contains("hidden")) { $("questsModal").classList.add("hidden"); return; }
      if (!$("adminPerfPanel")?.classList.contains("hidden")) { closePerfPanel(); return; }
      if (!$("fieldPlotModal")?.classList.contains("hidden")) { closeFieldPlotModal(); return; }
      if (!$("rentModal")?.classList.contains("hidden")) { closeRentModal(); return; }
      if (isTheaterAppOpen()) { theaterMod.closeTheaterModal(); return; }
      if (activeTownEmbedKey && isTownPlannerOpen()) { clearTownEmbed(); return; }
      if (isTownPlannerOpen()) { closeTownPlannerModal(); return; }
      if (!$("decorModal").classList.contains("hidden")) { $("decorModal").classList.add("hidden"); return; }
      if (!$("statsModal")?.classList.contains("hidden")) { $("statsModal").classList.add("hidden"); return; }
      if (!$("profileEditModal")?.classList.contains("hidden")) { $("profileEditModal").classList.add("hidden"); return; }
      if (!$("leaderboardModal")?.classList.contains("hidden")) { $("leaderboardModal").classList.add("hidden"); return; }
      if (!$("aiSettingsModal")?.classList.contains("hidden")) { $("aiSettingsModal").classList.add("hidden"); return; }
      const lb = $("leaderboardListDrawer");
      if (lb && !lb.classList.contains("hidden")) { lb.classList.add("hidden"); $("btnLeaderboard")?.setAttribute("aria-expanded", "false"); return; }
      if (!$("playerMenuPopover").classList.contains("hidden")) { closePlayerMenu(); return; }
      if (panelOpen) { closeTypingPanel(); return; }
    }
    if (panelOpen || !isAnyModalClosed()) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
    if (e.key === "Enter" && active3DWorldView !== "plaza" && nearestDistrictTile) {
      e.preventDefault();
      handleDistrict3DTileInteract(nearestDistrictTile, active3DWorldView);
      return;
    }
    if (e.key === "Enter" && nearestZone) {
      e.preventDefault();
      openLandmarkInteraction(nearestZone);
      return;
    }
    if (e.key === "Enter" && nearestFarmPlot) {
      e.preventDefault();
      openFieldPlotModal(nearestFarmPlot.idx);
      return;
    }
    if (e.key === "Enter" && nearestRentProp) {
      e.preventDefault();
      openRentModal(nearestRentProp);
      return;
    }
    keysDown.add(e.code);
    syncMovementInput();
  });
  window.addEventListener("keyup", (e) => { keysDown.delete(e.code); syncMovementInput(); });
  window.addEventListener("blur", () => { keysDown.clear(); syncMovementInput(); });

  const setAuthTabUi = (tab) => {
    authTab = tab;
    $("tabLogin").classList.toggle("active", tab === "login");
    $("tabRegister").classList.toggle("active", tab === "register");
    $("tabGuest")?.classList.toggle("active", tab === "guest");
    const isGuest = tab === "guest";
    $("authDisplayName").classList.toggle("hidden", tab !== "register");
    $("authEmail").classList.toggle("hidden", isGuest);
    ($("authPasswordWrap") || $("authPassword")).classList.toggle("hidden", isGuest);
    $("authEmail").required = !isGuest;
    $("authPassword").required = !isGuest;
    // 切換分頁時重置為隱藏密碼狀態（眼睛按鈕永遠保留，不會因送出失敗消失）
    const pwElReset = $("authPassword");
    const pwBtnReset = $("btnToggleAuthPw");
    if (pwElReset && pwBtnReset) {
      pwElReset.type = "password";
      pwBtnReset.setAttribute("aria-pressed", "false");
      pwBtnReset.setAttribute("aria-label", "顯示密碼");
      pwBtnReset.querySelector(".tt-eye-open")?.classList.remove("hidden");
      pwBtnReset.querySelector(".tt-eye-off")?.classList.add("hidden");
    }
    $("guestBox")?.classList.toggle("hidden", !isGuest);
    $("authError").classList.add("hidden");
    if (isGuest) {
      $("btnAuthSubmit").textContent = "開始試玩（本機存檔）";
    } else if (tab === "register") {
      $("btnAuthSubmit").textContent = "送出註冊申請";
    } else {
      $("btnAuthSubmit").textContent = "登入小鎮";
    }
  };
  $("tabLogin").addEventListener("click", () => setAuthTabUi("login"));
  $("tabRegister").addEventListener("click", () => setAuthTabUi("register"));
  $("tabGuest")?.addEventListener("click", () => setAuthTabUi("guest"));
  $("btnClearGuestSaves")?.addEventListener("click", async () => {
    const ok = await showAppConfirm("確定要清除這台電腦上的所有試玩存檔嗎？（不影響正式學生帳號）", {
      title: "清除試玩存檔",
      okText: "確定清除",
      cancelText: "取消",
      danger: true,
    });
    if (!ok) return;
    clearGuestSaves();
    if ($("guestNickname")) $("guestNickname").value = "";
    showToast("已清除本機試玩存檔！");
  });
  $("btnToggleAuthPw")?.addEventListener("click", () => {
    const pwEl = $("authPassword");
    const btn = $("btnToggleAuthPw");
    if (!pwEl || !btn) return;
    const show = pwEl.type === "password";
    pwEl.type = show ? "text" : "password";
    btn.setAttribute("aria-pressed", show ? "true" : "false");
    btn.setAttribute("aria-label", show ? "隱藏密碼" : "顯示密碼");
    btn.querySelector(".tt-eye-open")?.classList.toggle("hidden", show);
    btn.querySelector(".tt-eye-off")?.classList.toggle("hidden", !show);
    pwEl.focus();
  });

  $("authForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("authError");
    errEl.classList.add("hidden");
    errEl.style.background = "";
    errEl.style.color = "";
    try {
      if (authTab === "guest") {
        const nick = ($("guestNickname")?.value || "").trim() || "小鎮旅人";
        if (containsProfanity(nick)) {
          errEl.textContent = "暱稱含有不雅字眼，請換一個可愛的暱稱喔！";
          errEl.classList.remove("hidden");
          return;
        }
        enterAppFullscreen();
        const gp = await loginAsGuest(nick);
        await enterTownWithProfile(gp);
        return;
      }
      const em = $("authEmail").value.trim();
      const pw = $("authPassword").value;
      const nm = $("authDisplayName").value.trim();
      if (authTab === "register" && pw.length < 6) {
        errEl.textContent = "註冊密碼至少需要 6 碼喔！";
        errEl.classList.remove("hidden");
        return;
      }
      if (authTab === "register" && (containsProfanity(nm) || containsProfanity(em))) {
        errEl.textContent = "帳號或姓名含有不雅字眼，請重新輸入！";
        errEl.classList.remove("hidden");
        return;
      }
      if (authTab === "login") enterAppFullscreen();
      const res = authTab === "register"
        ? await registerWithEmail(em, pw, nm)
        : await loginWithEmail(em, pw);
      if (res && res.pending) {
        exitAppFullscreen();
        errEl.textContent = `✅ ${res.message || "註冊成功！請等待管理員核准後登入。"}`;
        errEl.style.background = "#e8f4ee";
        errEl.style.color = "#286149";
        errEl.classList.remove("hidden");
        $("authPassword").value = "";
        return;
      }
      enterAppFullscreen();
      await enterTownWithProfile(res);
    } catch (err) {
      exitAppFullscreen();
      errEl.textContent = err?.message || "登入失敗";
      errEl.classList.remove("hidden");
    }
  });
}

async function init() {
  initRichTooltip();
  registerRichTip("tt_dist_3d_guide", () => {
    const isV = Boolean(visitingPlayer);
    const viewedId = (isTownPlannerOpen() ? getTownPlannerViewTarget() : "") || active3DWorldView || "plaza";
    const dist = viewedId === "plaza" ? null : getDistrictExact(viewedId);
    const did = dist?.districtId || "plaza";
    const DESIGN_NOTES = {
      science_ecosystem_v1: {
        design: "以「自然生態鏈＋潔淨能源」為核心設計：生產者（草地／花圃）養活初級消費者（牧場），濕地分解者淨化環境，高地最適合風力發電；遠離鐵匠工坊排煙才能拿到最高生態倍率！",
        steps: [
          "1. 到主小鎮打字採集「草地種子、純淨水源、微風氣流、暖陽能量」（每日黃金前 3 局 2× 雙倍）",
          "2. 進入「🏗️ 建設」把生產者與水源蓋在一起，啟動二階牧場／濕地／綠電工坊",
          "3. 串連雙支線解鎖三階奇觀（未來生態巨蛋／生命方舟溫室），開墾迷霧尋找高地與水晶礦脈",
        ],
        box3Label: "🌿 生態鎮地形加成",
        box3Items: [
          "💎 水晶礦脈：蓋在上面稅收 +25%",
          "⛰️ 高地台地：風力發電最佳選址加成",
          "🌊 清澈溪流：不可蓋樓，提供鄰格水源與水力磨坊動力",
          "🌿 肥沃平地：一般可建空地，適合農牧與草地",
        ],
        box4Label: "🧭 生態鎮操作",
        box4Items: [
          "滑鼠移到建築卡片或 3D 格子直接看相鄰生態規則；科技樹節點點「?」看解鎖條件",
          "點「🏗️ 建設」可選空地購買、拖曳搬遷、升星、旋轉或拆除，外圍可自費擺景物（上限 60 件）",
          "缺乏原料時可開「🎒 背包」用打字「換料／補料」",
        ],
        footer: "🌿 本鎮重點：清溪鄰格＋遠離排煙，打造高永續倍率生態鏈！",
      },
      english_harbor_v1: {
        design: "以「S-V-O 英文句型商店街」為核心設計：將主詞（S）、動詞（V）、受詞（O）依序並排，啟動 S-V-O 黃金商店街加成並印製雙語菜單與貿易證書，用句型結構創造商業繁榮！",
        steps: [
          "1. 到主小鎮或「📚 競技場」練習英文短句，收集主詞／動詞／受詞字卡與海風香料",
          "2. 進入「🏗️ 建設」依 S → V → O 順序排列攤位與店舖，相鄰海港水道可啟動碼頭貿易",
          "3. 升級星等並解鎖三階「國際語文大港」奇觀，讓港口稅收倍率層層疊加",
        ],
        box3Label: "⚓ 商業港地形加成",
        box3Items: [
          "🏖️ 海岸灣：觀光繁榮度 +20%",
          "💎 水晶礦脈：蓋在上面稅收 +25%",
          "🌊 港灣水道：鄰近可啟動貿易木碼頭與海港加成",
          "🧱 港島石坪：適合排列 S-V-O 商店街與咖啡館",
        ],
        box4Label: "🧭 商業港操作",
        box4Items: [
          "滑鼠移到建築卡片或 3D 格子確認 S／V／O 語序連線規則；科技樹節點點「?」看條件",
          "點「🏗️ 建設」可選空地購買、拖曳搬遷、升星、旋轉或拆除，外圍可自費擺景物（上限 60 件）",
          "缺乏字卡原料時可開「🎒 背包」用打字「換料／補料」",
        ],
        footer: "⚓ 本鎮重點：主詞 → 動詞 → 受詞並排連線，啟動雙倍商業繁榮！",
      },
      math_geometry_v1: {
        design: "以「幾何面積周長＋分數供水配平」為核心設計：方磚建築組成緊湊矩形才能省下周長並提升效率；分數水管（1/2、1/4）需精準配平總流量，透過空間邏輯打造高效率幾何新城！",
        steps: [
          "1. 到主小鎮或「📚 競技場」練習數學收集單位方磚、分數管線等學科原料",
          "2. 進入「🏗️ 建設」對照外框 A–I × 1–6 座標緊湊排列，善用 3D 光帶檢查鄰接條件",
          "3. 善用黃金螺旋灣與水晶礦脈加成，解鎖三階「黃金幾何聖殿」奇觀",
        ],
        box3Label: "📐 幾何城地形加成",
        box3Items: [
          "💎 水晶礦脈：蓋在上面稅收 +25%",
          "🌊 黃金螺旋灣：觀光繁榮度 +20%",
          "🏛️ 基準座標台：外框附 A–I × 1–6 座標輔助定位",
          "🔗 分數配平：1/2、1/4 導水管與配平水塔連動",
        ],
        box4Label: "🧭 幾何城操作",
        box4Items: [
          "滑鼠停在 3D 格子直接看座標與加成；科技樹節點點「?」看解鎖規則",
          "點「🏗️ 建設」可選空地購買、拖曳搬遷、升星、旋轉或拆除，外圍可自費擺景物（上限 60 件）",
          "缺乏幾何原料時可開「🎒 背包」用打字「換料／補料」",
        ],
        footer: "📐 本鎮重點：座標緊湊排佈＋分數流量配平，衝刺幾何極致稅率！",
      },
      plaza: {
        design: "紙雕主小鎮是您日常打字冒險與社交的大本營！這裡沒有地形格子加成限制，而是以自由散步探索為主，靠互動賺取金幣、經驗與學科原料，再前往三大知識城鎮建設發展。",
        steps: [
          "1. 使用 WASD／方向鍵（或手機搖桿）在廣場散步，走近建築或攤位按 Enter 打字互動",
          "2. 農田播種、澆水與收成，也能搭火車拜訪同學小鎮、幫同學照顧農田",
          "3. 點螢幕左右兩側的「‹ / ›」前往生態鎮、英語港、數學城，用賺來的原料建設領稅金",
        ],
        box3Label: "🏛️ 主小鎮設施速覽",
        box3Items: [
          "🏛️ 市政廳：領取每日委託任務、兌換獎勵",
          "📚 書局／🍞 麵包店：打字買學科書與補能量餐點",
          "📮 郵局／🚂 火車站：寫信給同學、搭車拜訪參觀",
          "🌾 農田／☕ 咖啡廳：種作物賺金幣與互動聊天",
        ],
        box4Label: "🧭 主小鎮快捷操作",
        box4Items: [
          "點「🏗️ 建設」擺放廣場建築與裝飾景物（支援拖曳與旋轉）",
          "點「🎒 背包」用打字使用道具、賣作物、換料或補料",
          "右上角時段圖示可一鍵切換晨／午／夕／夜與即時天色",
        ],
        footer: "✨ 每天前 3 局打字享 2× 雙倍學科原料採集！（主鎮無地形格子限制）",
      },
    };
    const info = DESIGN_NOTES[did] || DESIGN_NOTES.plaza;
    return {
      icon: "🗺️",
      wide: true,
      title: dist ? `${dist.districtName}・完整玩法與設計` : "紙雕主小鎮・完整玩法導覽",
      badge: isV ? "參觀模式" : (did === "plaza" ? "主基地" : "9×6 知識城鎮"),
      sections: isV
        ? [
            { label: "👀 參觀操作", items: ["點選 3D 地塊或走近建築查看同學的配置與稅收", "點螢幕左右兩側「‹ / ›」切換同學其他已開拓城鎮", "回到主小鎮可幫同學澆水、放種子（不能收成）"] },
          ]
        : [
            { label: "🎨 城鎮設計理念", text: info.design },
            { label: "🎮 核心玩法步驟", items: info.steps },
            { label: info.box3Label, items: info.box3Items },
            { label: info.box4Label, items: info.box4Items },
          ],
      footer: info.footer,
    };
  });
  const closeWhatsNew = () => {
    if ($("chkWhatsNewDismiss")?.checked) {
      try { localStorage.setItem("tt_whats_new_v3_dismissed", "1"); } catch {}
    }
    $("whatsNewModal")?.classList.add("hidden");
  };
  $("btnCloseWhatsNew")?.addEventListener("click", closeWhatsNew);
  $("btnWhatsNewLater")?.addEventListener("click", closeWhatsNew);
  $("btnWhatsNewGuide")?.addEventListener("click", () => {
    closeWhatsNew();
    openGuideModal(0);
  });

  bindEvents();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  const APP_VERSION = "v435";
  const settingsVerEl = $("settingsAppVersion");
  if (settingsVerEl) settingsVerEl.textContent = `版本：${APP_VERSION}`;
  fetch("/api/version")
    .then((r) => r.json())
    .then((j) => {
      const el = $("versionBadge");
      const sha = j?.sha ? String(j.sha).trim() : "";
      if (el && sha) el.textContent = `${APP_VERSION} · ${sha}`;
      else if (el) el.textContent = APP_VERSION;
      if (settingsVerEl && sha) settingsVerEl.textContent = `版本：${APP_VERSION}（${sha}）`;
    })
    .catch(() => {});
  const existing = await getCurrentSessionProfile();
  if (existing) await enterTownWithProfile(existing);
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || !profile || isGuestProfile(profile)) return;
    if (Date.now() - _lastProfileSyncAt < 15_000) return;
    _lastProfileSyncAt = Date.now();
    const fresh = await getCurrentSessionProfile();
    if (fresh && fresh.uid === profile.uid && Number(fresh.updatedAt || 0) > Number(profile.updatedAt || 0)) {
      profile = ensureProfileDefaults(fresh);
      renderHud();
      plaza?.setFarmPlotsVisual?.(profile.farmPlots, getUnlockedPlots());
    }
  });
}

init();
