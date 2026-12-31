// 《紙雕小鎮：打字物語》核心經濟引擎、城鎮格線狀態、留存循環與世界地圖管理模組
// 嚴格遵守《Typing-Town 遊戲核心重構設計規格書》：
// 1) 打字產出改為「一階學科原料」＋極微量保底金幣，由運作中城鎮產線於每次打字結算自動發放倍增稅收
// 2) 每日黃金時段（前 3 局 2 倍原料）、每日商船收購、委託佈告欄、見好就收探險
// 3) 防卡關機制（市集以物易物、推土機搬遷／拆屋退料、建築師提示）
// 4) 三階合成鏈、迷霧土地解鎖、Lv.1→Lv.5 升星、季節活動、全圖鑑、稱號、多主題分鎮世界地圖

import {
  cellKey,
  parseCellKey,
  getGridDims,
  getTerrainAt,
  getBuildingMap,
  getBuildingFootprintSize,
  resolveAnchorForTile,
  buildOccupancyMap,
  checkFootprintFit,
  evaluateDistrictGrid,
  computeArchitectHint,
} from "./rule_evaluator.js";
import { calcLevelFromXp } from "./typing_engine.js";
import { ADMIN_FULL_SHOWCASE_VERSION, ADMIN_FULL_DISTRICT_PLACED } from "./admin_district_showcase.js";

// 自由順序開拓門檻：
// 1) 開拓第 1 座知識城鎮（任選生態鎮／英語港／數學城）：主小鎮需經營到一定程度
// 2) 開拓第 2、第 3 座知識城鎮（同樣任選）：已開拓的每一座分鎮都必須經營到一定程度（一次專心經營一個！）
export const FIRST_DISTRICT_PLAZA_REQ = {
  minLevel: 2,        // 主小鎮等級達 Lv.2（150 XP）
  minRounds: 5,       // 完成至少 5 回合互動打字
  minPlaced: 1,       // 主小鎮至少自建 1 間建築或擺設
};
export const NEXT_DISTRICT_MASTERY_REQ = {
  minActiveBuildings: 4, // 每座已開分鎮至少正常運作 4 棟建築
  minProsperity: 200,    // 每座已開分鎮繁榮度至少 200
};
export const EXPANSION_TICKET_COINS = [0, 220, 360]; // 第 1 座免費，第 2 座 220🪙，第 3 座 360🪙

export const DAILY_BOOST_ROUNDS = 3;
export const DAILY_BOOST_MULT = 2;
export const RELOCATE_FEE_COINS = 15;
export const DEMOLISH_FEE_COINS = 8;
export const ARCHITECT_HINT_COINS = 10;

export const DISTRICT_ORDER = [
  "science_ecosystem_v1",
  "english_harbor_v1",
  "math_geometry_v1",
];

export const WORLD_VIEW_ORDER = [
  "plaza",
  ...DISTRICT_ORDER,
];

// 預設常駐紙雕榮譽飾品（由三階地標里程碑解鎖，同時免費贈送對應紙娃娃頭飾，絕不塞測驗！）
export const HONOR_COSMETICS = [
  { id: "cosmetic_eco_goggles", districtId: "science_ecosystem_v1", wardrobeUnlockId: "htm_3", wardrobeLabel: "龐克黃銅目鏡", name: "生態探險家護目鏡", sprite: "assets/district_sprites/cosmetic_eco_goggles.webp", setId: "set_eco_pioneer", desc: "建成「未來生態巨蛋」頒發的榮譽勳章，並免費解鎖衣櫥頭飾「龐克黃銅目鏡」！" },
  { id: "cosmetic_hydro_helmet", districtId: "science_ecosystem_v1", wardrobeUnlockId: "htm_12", wardrobeLabel: "極限滑板頭盔", name: "首席水利安全帽", sprite: "assets/district_sprites/cosmetic_hydro_helmet.webp", setId: "set_eco_pioneer", desc: "建成「生命方舟溫室」頒發的榮譽勳章，並免費解鎖衣櫥頭飾「極限滑板頭盔」！" },
  { id: "cosmetic_svo_crown", districtId: "english_harbor_v1", wardrobeUnlockId: "ht_14", wardrobeLabel: "榮譽學士帽", name: "語文大港桂冠", sprite: "assets/district_sprites/cosmetic_svo_crown.webp", setId: "set_harbor_scholar", desc: "建成英語商業港「國際語文大港」頒發，並免費解鎖衣櫥「榮譽學士帽」！" },
  { id: "cosmetic_geo_monocle", districtId: "math_geometry_v1", wardrobeUnlockId: "htm_4", wardrobeLabel: "全息科幻目鏡", name: "黃金幾何星盤徽章", sprite: "assets/district_sprites/cosmetic_geo_monocle.webp", setId: "set_math_master", desc: "建成數學幾何城「黃金幾何聖殿」頒發，並免費解鎖衣櫥「全息科幻目鏡」！" },
];

// 季節限定外觀與建築皮膚（依真實月份自動切換，純稅收兌換零測驗！）
export const SEASONS_CATALOG = {
  spring: {
    id: "spring",
    name: "春櫻季",
    months: [3, 4, 5],
    icon: "🌸",
    sprite: "assets/district_sprites/season_spring.webp",
    filterCss: "saturate(1.06) brightness(1.02)",
    particleChar: "🌸",
    desc: "粉嫩櫻瓣飄落小鎮！季節限定櫻花建築皮膚與櫻花頭飾限時兌換中。",
    shopItems: [
      { id: "skin_spring_sakura", kind: "skin", name: "春櫻粉瓦建築皮膚", price: 120, icon: "🌸", desc: "為你的格線城鎮套上粉櫻紙雕屋瓦外框！" },
      { id: "cosmetic_season_sakura", kind: "cosmetic", wardrobeUnlockId: "ht_3", wardrobeLabel: "櫻花蝴蝶結", name: "春櫻紙折髮飾", price: 95, icon: "🎀", setId: "set_seasonal", desc: "春季名片徽章＋免費解鎖衣櫥「櫻花蝴蝶結」！" },
    ],
  },
  summer: {
    id: "summer",
    name: "夏日祭典",
    months: [6, 7, 8],
    icon: "🎆",
    sprite: "assets/district_sprites/season_summer.webp",
    filterCss: "contrast(1.03) saturate(1.08)",
    particleChar: "✨",
    desc: "仲夏螢火與花火點亮夜空！快用小鎮稅收兌換祭典燈籠皮膚與祭典飾品。",
    shopItems: [
      { id: "skin_summer_festival", kind: "skin", name: "祭典暖燈建築皮膚", price: 120, icon: "🏮", desc: "為城鎮套上暖金夏祭燈火外框！" },
      { id: "cosmetic_season_fan", kind: "cosmetic", wardrobeUnlockId: "ht_7", wardrobeLabel: "祭典狐狸面", name: "夏祭和紙團扇", price: 95, icon: "🪭", setId: "set_seasonal", desc: "夏季名片徽章＋免費解鎖衣櫥「祭典狐狸面」！" },
    ],
  },
  autumn: {
    id: "autumn",
    name: "萬聖楓秋",
    months: [9, 10, 11],
    icon: "🎃",
    sprite: "assets/district_sprites/season_autumn.webp",
    filterCss: "sepia(0.10) saturate(1.08)",
    particleChar: "🍁",
    desc: "楓葉與南瓜燈妝點紙雕小鎮！收成稅收兌換萬聖楓秋限定外觀吧。",
    shopItems: [
      { id: "skin_autumn_pumpkin", kind: "skin", name: "南瓜楓葉建築皮膚", price: 120, icon: "🎃", desc: "為城鎮套上琥珀暖秋南瓜外框！" },
      { id: "cosmetic_season_hat", kind: "cosmetic", wardrobeUnlockId: "ht_11", wardrobeLabel: "秋楓葉髮夾", name: "紙雕小巫師帽", price: 95, icon: "🧙", setId: "set_seasonal", desc: "秋季名片徽章＋免費解鎖衣櫥「秋楓葉髮夾」！" },
    ],
  },
  winter: {
    id: "winter",
    name: "聖誕雪季",
    months: [12, 1, 2],
    icon: "❄️",
    sprite: "assets/district_sprites/season_winter.webp",
    filterCss: "brightness(1.03) hue-rotate(-4deg)",
    particleChar: "❄️",
    desc: "細雪輕輕落在紙雕屋頂上！快兌換雪季暖冬建築皮膚與聖誕紙花圈徽章。",
    shopItems: [
      { id: "skin_winter_snow", kind: "skin", name: "銀雪松果建築皮膚", price: 120, icon: "❄️", desc: "為城鎮套上銀白冬雪松枝外框！" },
      { id: "cosmetic_season_wreath", kind: "cosmetic", wardrobeUnlockId: "ht_8", wardrobeLabel: "小雛菊花簇", name: "聖誕紙花圈徽章", price: 95, icon: "🎄", setId: "set_seasonal", desc: "冬季名片徽章＋免費解鎖衣櫥「小雛菊花簇」！" },
    ],
  },
};

export const TITLES_CATALOG = [
  { id: "title_newcomer", name: "紙雕見習建築師", icon: "🌱", desc: "踏入知識紙雕小鎮的起點稱號", check: () => true },
  { id: "title_streak_7", name: "七日晨曦旅人", icon: "🌅", desc: "連續登入 7 天", check: (p) => Number(p?.streakDays || 0) >= 7 },
  { id: "title_eco_architect", name: "翡翠生態建築師", icon: "🌿", desc: "建成三階地標「未來生態巨蛋」", check: (p) => Boolean(p?.townEngine?.unlockedTitles?.includes("title_eco_architect")) },
  { id: "title_hydro_chief", name: "首席水利工程師", icon: "💧", desc: "建成三階地標「生命方舟溫室」", check: (p) => Boolean(p?.townEngine?.unlockedTitles?.includes("title_hydro_chief")) },
  { id: "title_harbor_scholar", requiresDistrictId: "english_harbor_v1", name: "語文大港領航員", icon: "⚓", desc: "建成英語商業港三階「國際語文大港」", check: (p) => Boolean(p?.townEngine?.unlockedTitles?.includes("title_harbor_scholar")) },
  { id: "title_math_sage", requiresDistrictId: "math_geometry_v1", name: "黃金幾何大師", icon: "📐", desc: "建成數學幾何城三階「黃金幾何聖殿」", check: (p) => Boolean(p?.townEngine?.unlockedTitles?.includes("title_math_sage")) },
  { id: "title_prosperity_500", name: "繁榮星級城主", icon: "⭐", desc: "總城鎮繁榮度達 500 以上", check: (p, ctx) => Number(ctx?.totalProsperity || 0) >= 500 },
  { id: "title_prosperity_2000", name: "紙雕傳奇大城主", icon: "🏰", desc: "透過升星與完美佈局讓總繁榮度達 2000 以上", check: (p, ctx) => Number(ctx?.totalProsperity || 0) >= 2000 },
  { id: "title_perfect_20", name: "王牌委託挑戰王", icon: "🎯", desc: "高風險委託或探險第 4–5 層零失誤通關累計達 10 次", check: (p) => Number(p?.townEngine?.stats?.highRiskWins || 0) >= 10 },
  { id: "title_perfect_50", name: "零失誤神射手", icon: "🏹", desc: "累計完成 50 回合零失誤打字結算", check: (p) => Number(p?.townEngine?.stats?.perfectRounds || 0) >= 50 },
  { id: "title_empire", requiresDistrictId: "math_geometry_v1", name: "跨界城鎮總督", icon: "👑", desc: "同時解鎖全部 3 座主題分鎮", check: (p) => (p?.townEngine?.unlockedDistricts?.length || 1) >= 3 },
  { id: "title_grand_master", name: "全制霸傳奇總領主", icon: "🎉", desc: "達成主小鎮全齊、三鎮建築類型全運作、衣櫥全收集破關慶典", check: (p) => Boolean(p?.townEngine?.grandFinaleUnlockedAt || p?.townEngine?.unlockedTitles?.includes("title_grand_master")) },
];

export const COSMETIC_SETS = [
  { id: "set_eco_pioneer", name: "翡翠先鋒榮譽套裝", items: ["cosmetic_eco_goggles", "cosmetic_hydro_helmet"], rewardFrame: "🌿 翡翠流光名片框" },
  { id: "set_empire_triad", name: "三大分鎮總督榮譽套裝", items: ["cosmetic_eco_goggles", "cosmetic_svo_crown", "cosmetic_geo_monocle"], rewardFrame: "👑 跨界總督星光名片框" },
  { id: "set_seasonal", name: "四季風物詩典藏套裝", items: ["cosmetic_season_sakura", "cosmetic_season_fan", "cosmetic_season_hat", "cosmetic_season_wreath"], rewardFrame: "✨ 四季流轉動態框" },
];

// 載入中的分鎮 JSON 註冊表與 in-flight Promise 去重快取
const _districtsById = {};
const _districtLoading = {};

export function registerDistrict(data) {
  if (data && data.districtId) _districtsById[data.districtId] = data;
}

export function getDistrictExact(id) {
  return _districtsById[id] || null;
}

export function getDistrict(id) {
  return _districtsById[id] || _districtsById.science_ecosystem_v1 || null;
}

export function getAllDistricts() {
  return DISTRICT_ORDER.map((id) => _districtsById[id]).filter(Boolean);
}

export async function loadAllDistricts(ids = DISTRICT_ORDER) {
  await Promise.all(
    ids.map(async (id) => {
      if (_districtsById[id]) return;
      if (!_districtLoading[id]) {
        _districtLoading[id] = fetch(`./js/districts/${id}.json`)
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            if (json) registerDistrict(json);
            return json;
          })
          .catch((err) => {
            console.warn(`District ${id} load failed:`, err);
            return null;
          })
          .finally(() => {
            delete _districtLoading[id];
          });
      }
      await _districtLoading[id];
    })
  );
  return getAllDistricts();
}

export function getLocalDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getCurrentSeason(d = new Date()) {
  const m = d.getMonth() + 1;
  if (m >= 3 && m <= 5) return SEASONS_CATALOG.spring;
  if (m >= 6 && m <= 8) return SEASONS_CATALOG.summer;
  if (m >= 9 && m <= 11) return SEASONS_CATALOG.autumn;
  return SEASONS_CATALOG.winter;
}

function buildInitialUnlockedCells(district) {
  const bounds = district?.initialUnlocked || { minRow: 1, maxRow: 4, minCol: 3, maxCol: 6 };
  const dims = getGridDims(district);
  const unlocked = {};
  for (let r = Math.max(0, bounds.minRow); r <= Math.min(dims.rows - 1, bounds.maxRow); r++) {
    for (let c = Math.max(0, bounds.minCol); c <= Math.min(dims.cols - 1, bounds.maxCol); c++) {
      unlocked[cellKey(r, c)] = true;
    }
  }
  return unlocked;
}

function buildStarterPlacedMap(district) {
  // 新手開局自帶 2 棟 Tier 1 基礎建築，確保第 1 回合就有穩定 1x 基礎稅收，零挫折不卡關！
  const id = district?.districtId;
  if (id === "science_ecosystem_v1") {
    return {
      "2,3": { buildingId: "bld_meadow", level: 1 },
      "3,5": { buildingId: "bld_spring_well", level: 1 },
    };
  }
  if (id === "english_harbor_v1") {
    return {
      "2,3": { buildingId: "bld_word_subject", level: 1 },
      "3,3": { buildingId: "bld_word_verb", level: 1 },
    };
  }
  if (id === "math_geometry_v1") {
    return {
      "2,3": { buildingId: "bld_unit_block", level: 1 },
      "2,4": { buildingId: "bld_pipe_half", level: 1 },
    };
  }
  return {};
}

export function createDistrictState(district) {
  const placed = buildStarterPlacedMap(district);
  const unlockedBlds = [...new Set(Object.values(placed).map((x) => x.buildingId))];
  return {
    unlockedCells: buildInitialUnlockedCells(district),
    placed,
    unlockedBuildings: unlockedBlds,
    activeSkin: "",
  };
}

/**
 * 確保任何舊玩家或新訪客的 profile 皆具備完整、向後相容的 townEngine 狀態
 */
export function ensureTownEngineDefaults(p) {
  if (!p) return null;
  const today = getLocalDateKey();
  if (!p.townEngine || typeof p.townEngine !== "object") {
    p.townEngine = {};
  }
  const te = p.townEngine;
  if (!te.activeDistrictId || !DISTRICT_ORDER.includes(te.activeDistrictId)) {
    te.activeDistrictId = "science_ecosystem_v1";
  }
  if (!Array.isArray(te.unlockedDistricts)) {
    // 向後相容：只有已實際在生態鎮蓋過建築的舊帳號才保留生態鎮；新玩家可自由挑選第一座分鎮！
    const ecoPlaced = te.districts?.science_ecosystem_v1?.placed;
    const hasEcoBld = Boolean(ecoPlaced && Object.keys(ecoPlaced).length > 0);
    te.unlockedDistricts = hasEcoBld ? ["science_ecosystem_v1"] : [];
  }
  const isAdmin = p.role === "admin";
  const isStaff = isAdmin || p.role === "teacher";
  if (isStaff) {
    for (const did of DISTRICT_ORDER) {
      if (!te.unlockedDistricts.includes(did)) te.unlockedDistricts.push(did);
    }
  }
  if (!te.materials || typeof te.materials !== "object") {
    te.materials = { mat_grass: 2, mat_water: 2 };
  }
  if (!te.districts || typeof te.districts !== "object") {
    te.districts = {};
  }
  // 確保當前已解鎖的分鎮都已初始化（僅使用精準比對避免未載入 JSON 誤用生態鎮初始化！）
  for (const did of te.unlockedDistricts) {
    const dist = getDistrictExact(did);
    if (!te.districts[did] || typeof te.districts[did] !== "object") {
      if (dist) te.districts[did] = createDistrictState(dist);
    } else {
      const ds = te.districts[did];
      if (!ds.unlockedCells || typeof ds.unlockedCells !== "object" || Object.keys(ds.unlockedCells).length === 0) {
        if (dist) ds.unlockedCells = buildInitialUnlockedCells(dist);
      }
      if (!ds.placed || typeof ds.placed !== "object") ds.placed = {};
      if (!Array.isArray(ds.customRoads)) ds.customRoads = [];
      if (!Array.isArray(ds.unlockedBuildings)) {
        ds.unlockedBuildings = [...new Set(Object.values(ds.placed).map((x) => x.buildingId))];
      }
    }
  // 清理舊版 7×7 遺留的超界座標，避免出現 61/54 之類的錯誤格數統計
  if (dist && te.districts[did]) {
    const ds = te.districts[did];
    const dims = getGridDims(dist);
    for (const k of Object.keys(ds.unlockedCells || {})) {
      const [rr, cc] = String(k).split(",").map(Number);
      if (!Number.isInteger(rr) || !Number.isInteger(cc) || rr < 0 || rr >= dims.rows || cc < 0 || cc >= dims.cols) {
        delete ds.unlockedCells[k];
      }
    }
    for (const k of Object.keys(ds.placed || {})) {
      const [rr, cc] = String(k).split(",").map(Number);
      if (!Number.isInteger(rr) || !Number.isInteger(cc) || rr < 0 || rr >= dims.rows || cc < 0 || cc >= dims.cols) {
        delete ds.placed[k];
      }
    }
  }
  // 管理員與教師預設全開放：全分鎮 54 格迷霧全開、全建築藍圖解鎖、全原料補足 99 份，並一次性套用三座滿建示範城鎮！
    if (isStaff && dist && te.districts[did]) {
      const ds = te.districts[did];
      const dims = getGridDims(dist);
      for (let r = 0; r < dims.rows; r++) {
        for (let c = 0; c < dims.cols; c++) {
          ds.unlockedCells[cellKey(r, c)] = true;
        }
      }
      for (const b of (dist.buildings || [])) {
        if (b?.id && !ds.unlockedBuildings.includes(b.id)) ds.unlockedBuildings.push(b.id);
      }
      for (const m of (dist.materials || [])) {
        if (m?.id && Number(te.materials[m.id] || 0) < 99) te.materials[m.id] = 99;
      }
      if (te.adminFullShowcaseV1 !== ADMIN_FULL_SHOWCASE_VERSION && ADMIN_FULL_DISTRICT_PLACED[did]) {
        ds.placed = Object.fromEntries(
          Object.entries(ADMIN_FULL_DISTRICT_PLACED[did]).map(([k, v]) => [k, { ...v }])
        );
      }
    }
  }
  if (isStaff && te.adminFullShowcaseV1 !== ADMIN_FULL_SHOWCASE_VERSION) {
    const allLoaded = DISTRICT_ORDER.every((did) => Boolean(getDistrictExact(did) && te.districts[did]));
    if (allLoaded) te.adminFullShowcaseV1 = ADMIN_FULL_SHOWCASE_VERSION;
  }
  // 每日黃金時段（每天前 3 局 2 倍原料）
  if (!te.dailyBoost || te.dailyBoost.date !== today) {
    te.dailyBoost = { date: today, used: 0 };
  }
  te.dailyBoost.used = Math.max(0, Math.floor(Number(te.dailyBoost.used || 0)));

  // 每日商船與委託佈告欄狀態（補齊每個數值欄位防半殘存檔 NaN）
  if (!te.dailyEvents || te.dailyEvents.date !== today) {
    te.dailyEvents = {
      date: today,
      merchantTraded: 0,
      merchantMaxTrades: 3,
      completedCommissions: [],
      expeditionRuns: 0,
      arenaMatClaimed: 0,
      arenaXpClaimed: 0,
    };
  }
  te.dailyEvents.merchantTraded = Math.max(0, Math.floor(Number(te.dailyEvents.merchantTraded || 0)));
  te.dailyEvents.merchantMaxTrades = Math.max(1, Math.floor(Number(te.dailyEvents.merchantMaxTrades || 3)));
  te.dailyEvents.expeditionRuns = Math.max(0, Math.floor(Number(te.dailyEvents.expeditionRuns || 0)));
  te.dailyEvents.arenaMatClaimed = Math.max(0, Math.floor(Number(te.dailyEvents.arenaMatClaimed || 0)));
  te.dailyEvents.arenaXpClaimed = Math.max(0, Math.floor(Number(te.dailyEvents.arenaXpClaimed || 0)));
  te.lastManualTaxAt = Math.max(0, Math.floor(Number(te.lastManualTaxAt || 0)));
  if (!Array.isArray(te.dailyEvents.completedCommissions)) te.dailyEvents.completedCommissions = [];

  // 圖書館免費提示充能
  if (te.freeHints === undefined) te.freeHints = 1; // 新手送 1 次免費建築師提示！
  te.freeHints = Math.max(0, Math.floor(Number(te.freeHints || 0)));
  te.hintChargeProgress = Math.max(0, Math.floor(Number(te.hintChargeProgress || 0)));

  // 圖鑑、稱號、榮譽配件、皮膚
  if (!te.encyclopedia || typeof te.encyclopedia !== "object") {
    te.encyclopedia = { concepts: [], buildings: [], terrains: ["plain", "river"], cosmetics: [] };
  }
  for (const k of ["concepts", "buildings", "terrains", "cosmetics"]) {
    if (!Array.isArray(te.encyclopedia[k])) te.encyclopedia[k] = [];
  }
  if (!Array.isArray(te.unlockedTitles)) te.unlockedTitles = ["title_newcomer"];
  if (!te.activeTitleId) te.activeTitleId = "title_newcomer";
  if (!Array.isArray(te.ownedSkins)) te.ownedSkins = [];
  if (!Array.isArray(te.ownedHonorCosmetics)) te.ownedHonorCosmetics = [];
  if (!te.stats || typeof te.stats !== "object") {
    te.stats = {};
  }
  for (const sk of ["taxCycles", "totalTaxCoins", "perfectRounds", "highRiskWins", "materialsHarvested", "arenaCorrect"]) {
    te.stats[sk] = Math.max(0, Math.floor(Number(te.stats[sk] || 0)));
  }

  // 確保初始可見地形（平地與溪流）納入圖鑑進度
  for (const baseTerr of ["plain", "river"]) {
    if (!te.encyclopedia.terrains.includes(baseTerr)) te.encyclopedia.terrains.push(baseTerr);
  }
  // 把初始建築補入圖鑑
  for (const ds of Object.values(te.districts)) {
    for (const bid of (ds.unlockedBuildings || [])) {
      if (!te.encyclopedia.buildings.includes(bid)) te.encyclopedia.buildings.push(bid);
    }
  }

  // 管理員與教師預設全開放：解鎖全稱號、全四季皮膚、全榮譽與季節飾品（含衣櫥頭飾）及全圖鑑！
  if (isStaff) {
    for (const t of TITLES_CATALOG) {
      if (!te.unlockedTitles.includes(t.id)) te.unlockedTitles.push(t.id);
    }
    for (const s of Object.values(SEASONS_CATALOG)) {
      for (const it of (s.shopItems || [])) {
        if (it.kind === "skin") {
          if (!te.ownedSkins.includes(it.id)) te.ownedSkins.push(it.id);
        } else {
          if (!te.ownedHonorCosmetics.includes(it.id)) te.ownedHonorCosmetics.push(it.id);
          if (!te.encyclopedia.cosmetics.includes(it.id)) te.encyclopedia.cosmetics.push(it.id);
          if (it.wardrobeUnlockId) grantWardrobeUnlock(p, it.wardrobeUnlockId);
        }
      }
    }
    for (const hc of HONOR_COSMETICS) {
      if (!te.ownedHonorCosmetics.includes(hc.id)) te.ownedHonorCosmetics.push(hc.id);
      if (!te.encyclopedia.cosmetics.includes(hc.id)) te.encyclopedia.cosmetics.push(hc.id);
      if (hc.wardrobeUnlockId) grantWardrobeUnlock(p, hc.wardrobeUnlockId);
    }
    for (const dist of getAllDistricts()) {
      for (const m of (dist.materials || [])) {
        if (m?.id && !te.encyclopedia.concepts.includes(m.id)) te.encyclopedia.concepts.push(m.id);
      }
      for (const b of (dist.buildings || [])) {
        if (b?.id && !te.encyclopedia.buildings.includes(b.id)) te.encyclopedia.buildings.push(b.id);
      }
      for (const tk of Object.keys(dist.terrainMeta || {})) {
        if (!te.encyclopedia.terrains.includes(tk)) te.encyclopedia.terrains.push(tk);
      }
    }
  }
  return te;
}

export function getActiveDistrictAndState(p) {
  const te = ensureTownEngineDefaults(p);
  const district = getDistrict(te?.activeDistrictId) || getDistrict("science_ecosystem_v1");
  if (!district || !te) return { district: null, dState: null, evalRes: null };
  if (!te.districts[district.districtId]) {
    te.districts[district.districtId] = createDistrictState(district);
  }
  const dState = te.districts[district.districtId];
  const evalRes = evaluateDistrictGrid(district, dState.placed, dState.unlockedCells);
  return { district, dState, evalRes };
}

export function getTotalEmpireProsperity(p) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return 0;
  let sum = 0;
  for (const did of (te.unlockedDistricts || [])) {
    const dist = getDistrictExact(did);
    const ds = te.districts?.[did];
    if (dist && ds) {
      sum += evaluateDistrictGrid(dist, ds.placed, ds.unlockedCells).totalProsperity;
    }
  }
  return sum;
}

export function getMaterialDef(matId) {
  for (const dist of getAllDistricts()) {
    const found = (dist.materials || []).find((m) => m.id === matId);
    if (found) return found;
  }
  return null;
}

export function getActiveBuffs(p) {
  const { evalRes } = getActiveDistrictAndState(p);
  return evalRes?.activeBuffs || { slowTimer: 0, comboMaterial: 0, freeHintEvery: 0, perfectInterest: 0 };
}

/**
 * 依據當前分鎮與年段，抽取本次打字採集的一階原料與對應的學科提示詞！
 */
export function pickHarvestMaterialPrompt(p, grade = 5, landmarkKey = "") {
  const { district } = getActiveDistrictAndState(p);
  const t1Mats = (district?.materials || []).filter((m) => Number(m.tier) === 1);
  if (!t1Mats.length) return null;
  // 根據商店主題給予親切加權，同時仍可採集本分鎮全部一階原料
  let chosen = null;
  if (district.districtId === "science_ecosystem_v1") {
    if (landmarkKey === "farm" || landmarkKey === "bakery") chosen = t1Mats.find((m) => m.id === "mat_grass");
    else if (landmarkKey === "fountain" || landmarkKey === "gazebo") chosen = t1Mats.find((m) => m.id === "mat_water");
    else if (landmarkKey === "station" || landmarkKey === "postoffice") chosen = t1Mats.find((m) => m.id === "mat_wind");
    else if (landmarkKey === "market" || landmarkKey === "bookshop") chosen = t1Mats.find((m) => m.id === "mat_sun");
  } else if (district.districtId === "english_harbor_v1") {
    if (landmarkKey === "townhall" || landmarkKey === "bookshop") chosen = t1Mats.find((m) => m.id === "mat_subj_card");
    else if (landmarkKey === "bakery" || landmarkKey === "farm") chosen = t1Mats.find((m) => m.id === "mat_verb_card");
    else if (landmarkKey === "market" || landmarkKey === "postoffice") chosen = t1Mats.find((m) => m.id === "mat_obj_card");
    else if (landmarkKey === "station" || landmarkKey === "fountain" || landmarkKey === "gazebo") chosen = t1Mats.find((m) => m.id === "mat_harbor_spice");
  } else if (district.districtId === "math_geometry_v1") {
    if (landmarkKey === "townhall" || landmarkKey === "market") chosen = t1Mats.find((m) => m.id === "mat_unit_sq");
    else if (landmarkKey === "fountain" || landmarkKey === "farm") chosen = t1Mats.find((m) => m.id === "mat_frac_pipe");
    else if (landmarkKey === "station" || landmarkKey === "postoffice") chosen = t1Mats.find((m) => m.id === "mat_ratio_gear");
    else if (landmarkKey === "bakery" || landmarkKey === "gazebo" || landmarkKey === "bookshop") chosen = t1Mats.find((m) => m.id === "mat_angle_stone");
  }
  if (!chosen || Math.random() < 0.35) {
    chosen = t1Mats[Math.floor(Math.random() * t1Mats.length)];
  }
  const gKey = String(Math.max(3, Math.min(6, Number(grade) || 5)));
  const gPool = chosen.promptsByGrade?.[gKey];
  const promptText = (Array.isArray(gPool) && gPool.length)
    ? gPool[Math.floor(Math.random() * gPool.length)]
    : (chosen.typingPrompt || chosen.name);
  return { material: chosen, promptText, district };
}

/**
 * Phase 1 核心：打字結算觸發「一階原料採集 ＋ 城鎮產線稅收結算（Cycle）」！
 * 遵守經濟紅線：
 * - 打字不再直接掉落大量金幣（僅給予極微量保底 1~2 🪙）
 * - 每日黃金時段前 3 局享 2 倍原料採集加成
 * - 鐵匠鋪 Combo 倍率、圖書館免費提示充能、銀行零失誤稅收利息皆由此結算
 */
export function settleTypingHarvestAndTaxCycle(p, {
  materialId = "",
  isExact = true,
  isZeroMistake = false,
  lang = "zh",
  combo = 0,
  difficulty = 1,
  lowEnergy = false,
  consumeDailyBoost = true,
  taxBuffMult = 1,
  extraMaterialBonus = 0,
} = {}) {
  const te = ensureTownEngineDefaults(p);
  const { district, evalRes } = getActiveDistrictAndState(p);
  if (!te || !district || !evalRes) {
    const safetyCoins = isExact ? 2 : 1;
    if (p) p.coins = Math.max(0, Math.floor(Number(p.coins || 0)) + safetyCoins);
    return {
      materialId: "",
      materialName: "基礎原料",
      materialSprite: "",
      materialGained: 0,
      blacksmithBonus: 0,
      extraItemBonus: 0,
      dailyBoostApplied: false,
      dailyBoostLeft: 0,
      safetyCoins,
      taxCoins: 0,
      interestCoins: 0,
      totalCoinsGained: safetyCoins,
      activeBuildings: 0,
      inactiveBuildings: 0,
      yieldMultiplier: 1,
      producedSummary: [],
      freeHintCharged: false,
      newTitles: [],
    };
  }

  // 1) 決定本次採集的一階學科原料
  const t1Mats = (district.materials || []).filter((m) => Number(m.tier) === 1);
  const matDef = t1Mats.find((m) => m.id === materialId) || t1Mats[Math.floor(Math.random() * Math.max(1, t1Mats.length))];

  let baseQty = lowEnergy ? 1 : (1 + (isExact ? 1 : 0) + (Number(difficulty) >= 4 ? 1 : 0));
  if (!lowEnergy && lang === "en") baseQty += 1;

  // 鐵匠工坊 Roguelite Buff：Combo >= 3 時額外提升原料採集
  const buffs = evalRes.activeBuffs;
  let blacksmithBonus = 0;
  if (!lowEnergy && buffs.comboMaterial > 0 && combo >= 3) {
    blacksmithBonus = Math.max(1, Math.round(baseQty * buffs.comboMaterial));
  }
  const extraItemBonus = lowEnergy ? 0 : Math.max(0, Math.floor(Number(extraMaterialBonus || 0)));

  // 每日黃金時段（前 3 局 2 倍原料；低能量保底不白燒每日雙倍！）
  const today = getLocalDateKey();
  if (!te.dailyBoost || te.dailyBoost.date !== today) {
    te.dailyBoost = { date: today, used: 0 };
  }
  const dailyBoostApplied = !lowEnergy && consumeDailyBoost && te.dailyBoost.used < DAILY_BOOST_ROUNDS;
  if (dailyBoostApplied) te.dailyBoost.used += 1;
  const boostMult = dailyBoostApplied ? DAILY_BOOST_MULT : 1;
  const materialGained = (baseQty + blacksmithBonus) * boostMult + extraItemBonus;

  if (matDef) {
    te.materials[matDef.id] = (te.materials[matDef.id] || 0) + materialGained;
    te.stats.materialsHarvested = (te.stats.materialsHarvested || 0) + materialGained;
    if (!te.encyclopedia.concepts.includes(matDef.id)) {
      te.encyclopedia.concepts.push(matDef.id);
    }
  }

  // 2) 城鎮產線稅收結算（Cycle）：唯有運作中建築才產出金幣與中階產物！
  // 低能量保底只發 50% 基礎稅收且不觸發二階工坊滿額產出，維持能量設計意義
  const rawTax = Math.max(0, Number(evalRes.totalCoinsPerCycle || 0));
  const effTaxMult = lowEnergy ? 0.5 : Math.max(1, Number(taxBuffMult || 1));
  const taxCoins = Math.round(rawTax * effTaxMult);
  const interestCoins = (!lowEnergy && isZeroMistake && buffs.perfectInterest > 0 && taxCoins > 0)
    ? Math.max(1, Math.round(taxCoins * buffs.perfectInterest))
    : 0;
  // 極微量打字保底金幣（1~2 🪙），真正金幣靠城鎮稅收！
  const safetyCoins = lowEnergy ? 1 : (isExact ? 2 : 1);
  const totalCoinsGained = safetyCoins + taxCoins + interestCoins;

  p.coins = Math.max(0, Math.floor(Number(p.coins || 0)) + totalCoinsGained);
  te.stats.taxCycles = (te.stats.taxCycles || 0) + 1;
  te.stats.totalTaxCoins = (te.stats.totalTaxCoins || 0) + taxCoins + interestCoins;
  if (!lowEnergy && isZeroMistake) te.stats.perfectRounds = (te.stats.perfectRounds || 0) + 1;

  // 3) 產出中階合成產物（Tier 2 工坊運作自動生成！）
  const producedSummary = [];
  if (!lowEnergy) {
    for (const [pmId, amt] of Object.entries(evalRes.producedMaterials || {})) {
      if (amt <= 0) continue;
      te.materials[pmId] = (te.materials[pmId] || 0) + amt;
      if (!te.encyclopedia.concepts.includes(pmId)) te.encyclopedia.concepts.push(pmId);
      const pmDef = getMaterialDef(pmId);
      producedSummary.push({ id: pmId, name: pmDef?.name || pmId, amount: amt });
    }
  }

  // 4) 圖書館 Roguelite Buff：每連對 N 次充能 1 次免費建築師提示
  let freeHintCharged = false;
  if (!lowEnergy && isExact && buffs.freeHintEvery > 0) {
    te.hintChargeProgress = (te.hintChargeProgress || 0) + 1;
    if (te.hintChargeProgress >= buffs.freeHintEvery) {
      te.hintChargeProgress = 0;
      te.freeHints = Math.min(9, (te.freeHints || 0) + 1);
      freeHintCharged = true;
    }
  }

  // 5) 檢查稱號解鎖
  const newTitles = syncUnlockedTitles(p);

  return {
    materialId: matDef?.id || "",
    materialName: matDef?.name || "原料",
    materialSprite: matDef?.sprite || "",
    materialGained,
    blacksmithBonus,
    extraItemBonus,
    dailyBoostApplied,
    dailyBoostLeft: Math.max(0, DAILY_BOOST_ROUNDS - te.dailyBoost.used),
    safetyCoins,
    taxCoins,
    interestCoins,
    totalCoinsGained,
    activeBuildings: evalRes.activeCount,
    inactiveBuildings: evalRes.inactiveCount,
    yieldMultiplier: evalRes.globalYieldMult,
    producedSummary,
    freeHintCharged,
    newTitles,
  };
}

/**
 * 檢查建築是否已達解鎖前置條件（Tier 2 / Tier 3 科技樹）
 */
export function checkBuildingUnlocked(p, district, bldDef) {
  if (p?.role === "admin") return { unlocked: true, missing: [] };
  const te = ensureTownEngineDefaults(p);
  const ds = te?.districts?.[district?.districtId];
  const reqs = Array.isArray(bldDef?.requiresUnlocked) ? bldDef.requiresUnlocked : [];
  if (!reqs.length) return { unlocked: true, missing: [] };
  const owned = new Set(ds?.unlockedBuildings || []);
  const bldById = getBuildingMap(district);
  const missing = reqs.filter((id) => !owned.has(id)).map((id) => bldById[id]?.name || id);
  return { unlocked: missing.length === 0, missing };
}

function grantWardrobeUnlock(p, wardrobeId) {
  if (!p || !wardrobeId) return;
  if (!Array.isArray(p.ownedWardrobe)) p.ownedWardrobe = [];
  if (!p.ownedWardrobe.includes(wardrobeId)) p.ownedWardrobe.push(wardrobeId);
}

function syncActiveBuildingMilestones(p, te, district, dState, evalRes) {
  const bldById = getBuildingMap(district);
  const rewards = [];
  for (const res of Object.values(evalRes?.tileResults || {})) {
    if (!res?.active || !res.buildingId) continue;
    const def = bldById[res.buildingId];
    if (!def) continue;
    if (!dState.unlockedBuildings.includes(def.id)) dState.unlockedBuildings.push(def.id);
    if (!te.encyclopedia.buildings.includes(def.id)) te.encyclopedia.buildings.push(def.id);
    if (def.unlockCosmeticId && !te.ownedHonorCosmetics.includes(def.unlockCosmeticId)) {
      te.ownedHonorCosmetics.push(def.unlockCosmeticId);
      if (!te.encyclopedia.cosmetics.includes(def.unlockCosmeticId)) te.encyclopedia.cosmetics.push(def.unlockCosmeticId);
      const cos = HONOR_COSMETICS.find((x) => x.id === def.unlockCosmeticId);
      if (cos) {
        if (cos.wardrobeUnlockId) grantWardrobeUnlock(p, cos.wardrobeUnlockId);
        rewards.push(`🎖️ 榮譽配件「${cos.name}」${cos.wardrobeLabel ? `（附贈衣櫥頭飾「${cos.wardrobeLabel}」）` : ""}`);
      }
    }
    if (def.unlockTitleId && !te.unlockedTitles.includes(def.unlockTitleId)) {
      te.unlockedTitles.push(def.unlockTitleId);
      const tDef = TITLES_CATALOG.find((x) => x.id === def.unlockTitleId);
      if (tDef) rewards.push(`🏷️ 稱號「${tDef.name}」`);
    }
  }
  return rewards;
}

/**
 * 在格線上建造核心建築（強制使用原料建造，金幣不可直接購買核心建築！）
 */
export function buildOnDistrictCell(p, r, c, buildingId) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { district, dState } = getActiveDistrictAndState(p);
  if (!district || !dState) return { ok: false, error: "分鎮尚未載入" };
  const dims = getGridDims(district);
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= dims.rows || c < 0 || c >= dims.cols) {
    return { ok: false, error: "座標超出城鎮格線範圍" };
  }
  const bldById = getBuildingMap(district);
  const def = bldById[buildingId];
  if (!def) return { ok: false, error: "找不到這個建築藍圖" };
  const size = getBuildingFootprintSize(def);
  const anchor = resolveAnchorForTile(dims, r, c, size);
  const k = cellKey(anchor.r, anchor.c);
  const fit = checkFootprintFit(district, dState.placed, dState.unlockedCells, anchor.r, anchor.c, size, "");
  if (!fit.ok) {
    return { ok: false, error: fit.reason };
  }

  const isAdmin = p.role === "admin";
  const unlockChk = checkBuildingUnlocked(p, district, def);
  if (!isAdmin && !unlockChk.unlocked) {
    return { ok: false, error: `尚未解鎖！需先建成：${unlockChk.missing.join("、")}` };
  }
  if (def.maxPerDistrict) {
    const existing = Object.values(dState.placed).filter((x) => x.buildingId === def.id).length;
    if (existing >= def.maxPerDistrict) {
      return { ok: false, error: `「${def.name}」在每個分鎮限蓋 ${def.maxPerDistrict} 座喔！` };
    }
  }

  const cost = def.costMaterials || {};
  if (!isAdmin) {
    const lack = [];
    for (const [mid, need] of Object.entries(cost)) {
      const have = te.materials[mid] || 0;
      if (have < need) {
        const mDef = getMaterialDef(mid);
        lack.push(`${mDef?.name || mid}(${have}/${need})`);
      }
    }
    if (lack.length) {
      return { ok: false, error: `原料不足：${lack.join("、")}（打字採集或到市集以物易物！）` };
    }
    for (const [mid, need] of Object.entries(cost)) {
      te.materials[mid] = Math.max(0, (te.materials[mid] || 0) - need);
    }
  }

  dState.placed[k] = { buildingId: def.id, level: 1 };
  const evalRes = evaluateDistrictGrid(district, dState.placed, dState.unlockedCells);
  const tileRes = evalRes.tileResults[k];
  // 僅於建築真正符合學科規則並啟動運作時，才解鎖後續科技樹前置與榮譽里程碑（防偷吃步！）
  const rewards = syncActiveBuildingMilestones(p, te, district, dState, evalRes);
  const newTitles = syncUnlockedTitles(p);

  return {
    ok: true,
    anchorKey: k,
    size,
    tileRes,
    evalRes,
    def,
    rewards,
    newTitles,
  };
}

/**
 * 建築升星（Lv.1 → Lv.5）：消耗更多對應原料與少量金幣，大幅提升稅收倍率與繁榮度！
 */
export function getStarUpgradeCost(district, def, curLevel) {
  const nextLv = curLevel + 1;
  const coins = Math.round((def.tier === 3 ? 65 : (def.tier === 2 ? 32 : 16)) * nextLv);
  const mats = {};
  for (const [mid, amt] of Object.entries(def.costMaterials || {})) {
    mats[mid] = Math.max(1, Math.ceil(amt * (0.6 + curLevel * 0.35)));
  }
  // 規格 §4.2：二階建築升至 Lv.4–5 時消耗高階（二階）產物作為長線深化出口！
  if (def.tier === 2 && nextLv >= 4) {
    const t2Ids = new Set((district?.materials || []).filter((m) => m.tier === 2).map((m) => m.id));
    const alreadyHasT2 = Object.keys(mats).some((mid) => t2Ids.has(mid));
    if (!alreadyHasT2 && t2Ids.size > 0) {
      const ownT2 = def.activeOutput?.producesMaterial?.id;
      const sinkId = (ownT2 && t2Ids.has(ownT2)) ? ownT2 : [...t2Ids][0];
      mats[sinkId] = (mats[sinkId] || 0) + (nextLv >= 5 ? 2 : 1);
    }
  }
  return { nextLv, coins, mats };
}

export function upgradeBuildingStar(p, r, c) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { district, dState, evalRes: beforeEval } = getActiveDistrictAndState(p);
  if (!district || !dState) return { ok: false, error: "分鎮尚未載入" };
  const dims = getGridDims(district);
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= dims.rows || c < 0 || c >= dims.cols) {
    return { ok: false, error: "座標超出城鎮格線範圍" };
  }
  const occMap = buildOccupancyMap(district, dState.placed);
  const rawKey = cellKey(r, c);
  const k = occMap.get(rawKey)?.anchorKey || rawKey;
  const cell = dState?.placed?.[k];
  if (!cell?.buildingId) return { ok: false, error: "這格沒有建築" };
  const def = getBuildingMap(district)[cell.buildingId];
  if (!def) return { ok: false, error: "建築資料異常" };
  // 防挫折守衛：停擺建築不允許白燒資源升星，引導先補齊學科規則讓它運作！
  if (!beforeEval?.tileResults?.[k]?.active) {
    return { ok: false, error: `「${def.name}」目前停擺中，請先補齊學科規則讓它開始運作再升星喔！` };
  }
  const rawLv = Number(cell.level);
  const curLv = Math.max(1, Number.isFinite(rawLv) ? Math.floor(rawLv) : 1);
  const maxLv = Number(def.maxLevel || 5);
  if (curLv >= maxLv) return { ok: false, error: `「${def.name}」已達滿星 Lv.${maxLv}！` };

  const cost = getStarUpgradeCost(district, def, curLv);
  const isAdmin = p.role === "admin";
  if (!isAdmin) {
    if ((p.coins || 0) < cost.coins) {
      return { ok: false, error: `升星金幣不足（需要 ${cost.coins} 🪙）` };
    }
    const lack = [];
    for (const [mid, need] of Object.entries(cost.mats)) {
      const have = te.materials[mid] || 0;
      if (have < need) lack.push(`${getMaterialDef(mid)?.name || mid}(${have}/${need})`);
    }
    if (lack.length) return { ok: false, error: `升星原料不足：${lack.join("、")}` };
    p.coins -= cost.coins;
    for (const [mid, need] of Object.entries(cost.mats)) {
      te.materials[mid] = Math.max(0, (te.materials[mid] || 0) - need);
    }
  }
  cell.level = cost.nextLv;
  const evalRes = evaluateDistrictGrid(district, dState.placed, dState.unlockedCells);
  const newTitles = syncUnlockedTitles(p);
  return { ok: true, def, level: cell.level, evalRes, newTitles };
}

/**
 * 迷霧土地漸進解鎖（水平擴張，必須緊鄰已解鎖土地，解鎖稀有地形！）
 */
export function getFogUnlockCost(district, dState, targetR = null, targetC = null) {
  const dims = getGridDims(district);
  const unlockedCnt = Object.keys(dState?.unlockedCells || {}).filter((k) => {
    const [rr, cc] = String(k).split(",").map(Number);
    return Number.isInteger(rr) && Number.isInteger(cc) && rr >= 0 && rr < dims.rows && cc >= 0 && cc < dims.cols;
  }).length;
  const extraCount = Math.max(0, unlockedCnt - 16);
  const cfg = district?.fogUnlockCost || { baseCoins: 35, stepCoins: 6, maxCoins: 150, tier2MaterialId: "", tier2ThresholdUnlocked: 20 };
  const rawCoins = Number(cfg.baseCoins ?? 35) + extraCount * Number(cfg.stepCoins ?? 6);
  let coins = Number.isFinite(cfg.maxCoins) ? Math.min(cfg.maxCoins, rawCoins) : rawCoins;
  const mats = {};
  const isRiverTarget = Number.isInteger(targetR) && Number.isInteger(targetC) && getTerrainAt(district, targetR, targetC) === "river";
  if (isRiverTarget) {
    // 水域格無法蓋樓（僅供水力／濕地／碼頭相鄰啟動），開墾享半價且免二階原料！
    coins = Math.max(10, Math.round(coins * 0.5));
  } else if (cfg.tier2MaterialId && unlockedCnt >= (cfg.tier2ThresholdUnlocked || 20)) {
    mats[cfg.tier2MaterialId] = unlockedCnt >= 28 ? 2 : 1;
  }
  return { coins, mats, isRiver: isRiverTarget };
}

export function canUnlockFogCell(district, dState, r, c, isAdmin = false) {
  const dims = getGridDims(district);
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= dims.rows || c < 0 || c >= dims.cols) return false;
  const k = cellKey(r, c);
  if (dState?.unlockedCells?.[k]) return false;
  if (isAdmin) return true;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  return dirs.some(([dr, dc]) => Boolean(dState?.unlockedCells?.[cellKey(r + dr, c + dc)]));
}

export function unlockFogCell(p, r, c) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { district, dState } = getActiveDistrictAndState(p);
  if (!district || !dState) return { ok: false, error: "分鎮尚未載入" };
  const isAdmin = p.role === "admin";
  if (!canUnlockFogCell(district, dState, r, c, isAdmin)) {
    return { ok: false, error: "請選擇緊鄰已開發土地的迷霧地塊開墾喔！" };
  }
  const cost = getFogUnlockCost(district, dState, r, c);
  if (!isAdmin) {
    if ((p.coins || 0) < cost.coins) return { ok: false, error: `開墾金幣不足（需要 ${cost.coins} 🪙）` };
    for (const [mid, need] of Object.entries(cost.mats)) {
      if ((te.materials[mid] || 0) < need) {
        return { ok: false, error: `開墾需要「${getMaterialDef(mid)?.name || mid}」×${need}！` };
      }
    }
    p.coins -= cost.coins;
    for (const [mid, need] of Object.entries(cost.mats)) {
      te.materials[mid] = Math.max(0, (te.materials[mid] || 0) - need);
    }
  }
  dState.unlockedCells[cellKey(r, c)] = true;
  const terrain = getTerrainAt(district, r, c);
  if (terrain && !te.encyclopedia.terrains.includes(terrain)) {
    te.encyclopedia.terrains.push(terrain);
  }
  const evalRes = evaluateDistrictGrid(district, dState.placed, dState.unlockedCells);
  const rewards = syncActiveBuildingMilestones(p, te, district, dState, evalRes);
  const newTitles = syncUnlockedTitles(p);
  const tMeta = district.terrainMeta?.[terrain];
  return { ok: true, terrain, tMeta, evalRes, rewards, newTitles };
}

/**
 * 防卡關 1：推土機搬遷（保留建築星級！）或拆屋退還 50% 原料
 */
export function relocateDistrictBuilding(p, fromR, fromC, toR, toC) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { district, dState } = getActiveDistrictAndState(p);
  if (!district || !dState) return { ok: false, error: "分鎮尚未載入" };
  const dims = getGridDims(district);
  if (
    !Number.isInteger(fromR) || !Number.isInteger(fromC) ||
    !Number.isInteger(toR) || !Number.isInteger(toC) ||
    fromR < 0 || fromR >= dims.rows || fromC < 0 || fromC >= dims.cols ||
    toR < 0 || toR >= dims.rows || toC < 0 || toC >= dims.cols
  ) {
    return { ok: false, error: "搬遷座標超出範圍！" };
  }
  const occMap = buildOccupancyMap(district, dState.placed);
  const rawFk = cellKey(fromR, fromC);
  const fk = occMap.get(rawFk)?.anchorKey || rawFk;
  const src = dState.placed[fk];
  if (!src?.buildingId) return { ok: false, error: "這格沒有建築可以搬遷" };
  const def = getBuildingMap(district)[src.buildingId];
  const size = getBuildingFootprintSize(def);
  const toAnchor = resolveAnchorForTile(dims, toR, toC, size);
  const tk = cellKey(toAnchor.r, toAnchor.c);
  if (fk === tk) return { ok: false, error: "起點和終點相同喔！" };
  const fit = checkFootprintFit(district, dState.placed, dState.unlockedCells, toAnchor.r, toAnchor.c, size, fk);
  if (!fit.ok) return { ok: false, error: fit.reason };
  const isAdmin = p.role === "admin";
  const curCoins = Math.max(0, Math.floor(Number(p.coins || 0)));
  if (!isAdmin && curCoins < RELOCATE_FEE_COINS) {
    return { ok: false, error: `推土機搬遷費需要 ${RELOCATE_FEE_COINS} 🪙！` };
  }
  if (!isAdmin) p.coins = curCoins - RELOCATE_FEE_COINS;
  dState.placed[tk] = { ...src };
  delete dState.placed[fk];
  const evalRes = evaluateDistrictGrid(district, dState.placed, dState.unlockedCells);
  const rewards = syncActiveBuildingMilestones(p, te, district, dState, evalRes);
  const newTitles = syncUnlockedTitles(p);
  return { ok: true, anchorKey: tk, size, evalRes, tileRes: evalRes.tileResults[tk], rewards, newTitles };
}

export function demolishDistrictBuilding(p, r, c) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { district, dState, evalRes: beforeEval } = getActiveDistrictAndState(p);
  if (!district || !dState || !beforeEval) return { ok: false, error: "分鎮尚未載入" };
  const dims = getGridDims(district);
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= dims.rows || c < 0 || c >= dims.cols) {
    return { ok: false, error: "拆除座標超出城鎮格線範圍" };
  }
  const occMap = buildOccupancyMap(district, dState.placed);
  const rawK = cellKey(r, c);
  const k = occMap.get(rawK)?.anchorKey || rawK;
  const cell = dState.placed[k];
  if (!cell?.buildingId) return { ok: false, error: "這格沒有建築" };
  // 防卡關保底：不可拆除分鎮中最後 1 棟運作中建築，避免稅收歸零！
  const wasActive = Boolean(beforeEval.tileResults?.[k]?.active);
  if (wasActive && beforeEval.activeCount <= 1) {
    return { ok: false, error: "這是分鎮最後 1 棟運作中建築，拆除會讓稅收歸零喔！想調整位置請改用「🚜 搬遷」。" };
  }
  const isAdmin = p.role === "admin";
  const curCoins = Math.max(0, Math.floor(Number(p.coins || 0)));
  if (!isAdmin && curCoins < DEMOLISH_FEE_COINS) {
    return { ok: false, error: `推土機拆除費需要 ${DEMOLISH_FEE_COINS} 🪙！` };
  }
  if (!isAdmin) p.coins = curCoins - DEMOLISH_FEE_COINS;
  const def = getBuildingMap(district)[cell.buildingId];
  const refunded = [];
  if (def?.costMaterials) {
    for (const [mid, amt] of Object.entries(def.costMaterials)) {
      if (!(Number(amt) > 0)) continue;
      const back = Math.max(1, Math.floor(Number(amt) * 0.5));
      te.materials[mid] = (te.materials[mid] || 0) + back;
      refunded.push(`${getMaterialDef(mid)?.name || mid}+${back}`);
    }
  }
  delete dState.placed[k];
  const evalRes = evaluateDistrictGrid(district, dState.placed, dState.unlockedCells);
  const rewards = syncActiveBuildingMilestones(p, te, district, dState, evalRes);
  const newTitles = syncUnlockedTitles(p);
  const refundMsg = refunded.length ? `，退還 ${refunded.join("、")}` : "";
  const feeNote = !isAdmin && DEMOLISH_FEE_COINS > 0 ? `（拆除費 🪙${DEMOLISH_FEE_COINS}）` : "";
  return {
    ok: true,
    def,
    refunded,
    evalRes,
    rewards,
    newTitles,
    message: `🧱 已拆除「${def?.name || "建築"}」${refundMsg}${feeNote}！`,
  };
}

export function setTargetDistrictBuilding(p, districtId, buildingId = "") {
  const te = ensureTownEngineDefaults(p);
  if (!te || !districtId) return "";
  if (!te.targetBuildings || typeof te.targetBuildings !== "object") te.targetBuildings = {};
  const next = String(buildingId || "").trim();
  if (!next || te.targetBuildings[districtId] === next) {
    delete te.targetBuildings[districtId];
    return "";
  }
  te.targetBuildings[districtId] = next;
  return next;
}

export function pickSmartTier1Material(p, district) {
  const te = ensureTownEngineDefaults(p);
  const t1 = (district?.materials || []).filter((m) => Number(m.tier) === 1);
  if (!te || !t1.length) return { mat: null, targetName: "" };
  const targetId = te.targetBuildings?.[district?.districtId] || "";
  if (targetId) {
    const bDef = (district?.buildings || []).find((b) => b.id === targetId);
    const costs = bDef?.costMaterials || bDef?.buildCost || {};
    const missing = t1.filter((m) => {
      const need = Number(costs[m.id] || 0);
      return need > 0 && Math.max(0, Number(te.materials?.[m.id] || 0)) < need;
    });
    if (missing.length) {
      missing.sort((a, b) => (Number(costs[b.id] || 0) - Number(te.materials?.[b.id] || 0)) - (Number(costs[a.id] || 0) - Number(te.materials?.[a.id] || 0)));
      return { mat: missing[0], targetName: bDef?.name || "" };
    }
  }
  let minAmt = Infinity;
  t1.forEach((m) => { minAmt = Math.min(minAmt, Math.max(0, Number(te.materials?.[m.id] || 0))); });
  const lowPool = t1.filter((m) => Math.max(0, Number(te.materials?.[m.id] || 0)) === minAmt);
  return { mat: lowPool[Math.floor(Math.random() * lowPool.length)], targetName: "" };
}

export const CUSTOM_ROAD_COST = 10;
export const CUSTOM_ROAD_REFUND = 5;

function canonicalizeHexEdgeKey(raw) {
  const parts = String(raw || "").split("|").map((s) => s.trim());
  if (parts.length !== 2 || !parts[0] || !parts[1] || parts[0] === parts[1]) return "";
  return parts[0] < parts[1] ? `${parts[0]}|${parts[1]}` : `${parts[1]}|${parts[0]}`;
}

/**
 * 學生自由鋪設／拆除純裝飾六角邊緣石磚路（完全不影響任何相鄰、配方、序列或奇觀規則！）
 * - 鋪設：10 🪙 / 段（管理員免費）
 * - 拆除：退還 5 🪙 / 段（管理員免費無退款）
 */
export function toggleCustomDistrictRoad(p, districtId, rawEdgeKey) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const did = districtId || te.activeDistrictId;
  const dist = getDistrictExact(did);
  const ds = te.districts?.[did];
  if (!dist || !ds) return { ok: false, error: "分鎮尚未載入" };
  const key = canonicalizeHexEdgeKey(rawEdgeKey);
  if (!key) return { ok: false, error: "道路邊緣座標無效" };
  if (!Array.isArray(ds.customRoads)) ds.customRoads = [];
  const isAdmin = p.role === "admin";
  const curCoins = Math.max(0, Math.floor(Number(p.coins || 0)));
  const idx = ds.customRoads.indexOf(key);
  if (idx >= 0) {
    ds.customRoads.splice(idx, 1);
    const refund = isAdmin ? 0 : CUSTOM_ROAD_REFUND;
    if (refund > 0) p.coins = curCoins + refund;
    return {
      ok: true,
      action: "remove",
      edgeKey: key,
      refund,
      message: refund > 0 ? `🧹 已拆除 1 段石磚路（退還 +${refund} 🪙）` : "🧹 已拆除 1 段石磚路",
    };
  }
  const cost = isAdmin ? 0 : CUSTOM_ROAD_COST;
  if (cost > 0 && curCoins < cost) {
    return { ok: false, error: `鋪路需要 ${cost} 🪙（目前僅 ${curCoins} 🪙）` };
  }
  if (cost > 0) p.coins = curCoins - cost;
  ds.customRoads.push(key);
  return {
    ok: true,
    action: "add",
    edgeKey: key,
    cost,
    message: cost > 0 ? `🛤️ 已鋪設 1 段石磚路（-${cost} 🪙）` : "🛤️ 已鋪設 1 段石磚路（管理員免費）",
  };
}

/**
 * 檢查二階產物是否已在當前分鎮解鎖對應工坊（防止直接買料繞過二階工坊或商船套利！）
 */
export function isMaterialUnlockedForBarter(p, district, mDef) {
  if (!mDef || Number(mDef.tier) <= 1) return true;
  if (p?.role === "admin") return true;
  const te = ensureTownEngineDefaults(p);
  const ds = te?.districts?.[district?.districtId];
  const owned = new Set(ds?.unlockedBuildings || []);
  return (district?.buildings || []).some(
    (b) => b.activeOutput?.producesMaterial?.id === mDef.id && owned.has(b.id)
  );
}

export function getBarterBuyPrice(mDef) {
  if (!mDef) return 24;
  return Math.max(22, Number(mDef.barterBuyCoins || (mDef.tier === 2 ? 145 : 24)));
}

export function getBarterSwapRatio(giveDef, getDef) {
  if (!giveDef || !getDef) return { giveQty: 2, getQty: 1, isDowngrade: false };
  if (giveDef.tier === getDef.tier) return { giveQty: 2, getQty: 1, isDowngrade: false };
  if (giveDef.tier < getDef.tier) return { giveQty: 5, getQty: 1, isDowngrade: false };
  // 二階換一階：1 份二階可換 2 份一階，並標註降階警示
  return { giveQty: 1, getQty: 2, isDowngrade: true };
}

/**
 * 防卡關 2：市集以物易物（僅限當前分鎮原料；價格高於商船收購單價以防套利；二階須先解鎖工坊）
 */
export function barterBuyMaterial(p, matId) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { district } = getActiveDistrictAndState(p);
  const mDef = (district?.materials || []).find((m) => m.id === matId);
  if (!mDef) return { ok: false, error: "目前分鎮市集沒有販售這個原料喔！" };
  if (!isMaterialUnlockedForBarter(p, district, mDef)) {
    return { ok: false, error: `需先建成可產出「${mDef.name}」的二階工坊，市集才會補貨喔！` };
  }
  const price = getBarterBuyPrice(mDef);
  const isAdmin = p.role === "admin";
  const curCoins = Math.max(0, Math.floor(Number(p.coins || 0)));
  if (!isAdmin && curCoins < price) {
    return { ok: false, error: `金幣不足（需要 ${price} 🪙）` };
  }
  if (!isAdmin) p.coins = curCoins - price;
  te.materials[matId] = Math.max(0, Math.floor(Number(te.materials[matId] || 0))) + 1;
  return { ok: true, mat: mDef, price: isAdmin ? 0 : price };
}

export function barterSwapMaterials(p, giveMatId, getMatId) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  if (!giveMatId || !getMatId || giveMatId === getMatId) return { ok: false, error: "請選擇兩種不同原料" };
  const { district } = getActiveDistrictAndState(p);
  const mats = district?.materials || [];
  const giveDef = mats.find((m) => m.id === giveMatId);
  const getDef = mats.find((m) => m.id === getMatId);
  if (!giveDef || !getDef) return { ok: false, error: "目前分鎮無法交換這個原料" };
  if (!isMaterialUnlockedForBarter(p, district, getDef)) {
    return { ok: false, error: `需先建成可產出「${getDef.name}」的二階工坊，才能換取該二階產物喔！` };
  }
  const { giveQty, getQty } = getBarterSwapRatio(giveDef, getDef);
  const have = Math.max(0, Math.floor(Number(te.materials[giveMatId] || 0)));
  if (have < giveQty) {
    return { ok: false, error: `「${giveDef.name}」不足 ${giveQty} 份，無法交換！` };
  }
  te.materials[giveMatId] = have - giveQty;
  te.materials[getMatId] = Math.max(0, Math.floor(Number(te.materials[getMatId] || 0))) + getQty;
  return { ok: true, ratio: giveQty, giveQty, getQty, giveDef, getDef };
}

/**
 * 防卡關 3：建築師提示（優先消耗圖書館免費充能，否則扣 10 🪙）
 */
export function requestArchitectHint(p, buildingId, excludeKey = "") {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { district, dState } = getActiveDistrictAndState(p);
  if (!district || !dState) return { ok: false, error: "分鎮尚未載入" };
  const hint = computeArchitectHint(district, dState.placed, dState.unlockedCells, buildingId, excludeKey);
  if (!hint) return { ok: false, error: "目前沒有空著的已開發地塊喔，試試先開墾迷霧土地或用推土機騰出空間！" };
  const isAdmin = p.role === "admin";
  let usedFree = false;
  if (te.freeHints > 0) {
    te.freeHints -= 1;
    usedFree = true;
  } else if (!isAdmin) {
    const curCoins = Math.max(0, Math.floor(Number(p.coins || 0)));
    if (curCoins < ARCHITECT_HINT_COINS) {
      return { ok: false, error: `建築師提示需要 ${ARCHITECT_HINT_COINS} 🪙（或建造「智慧圖書館」免費充能）！` };
    }
    p.coins = curCoins - ARCHITECT_HINT_COINS;
  }
  return { ok: true, hint, usedFree };
}

/**
 * 每日商船收購訂單（依日期決定性刷新，高倍率收購中階或一階產物！）
 */
export function getDailyMerchantDeal(p) {
  const te = ensureTownEngineDefaults(p);
  const { district } = getActiveDistrictAndState(p);
  const today = getLocalDateKey();
  let hash = 0;
  for (let i = 0; i < today.length; i++) hash = (hash * 31 + today.charCodeAt(i)) >>> 0;
  const mats = district?.materials || [];
  const t2 = mats.filter((m) => m.tier === 2);
  const t1 = mats.filter((m) => m.tier === 1);
  const wantMat = (t2.length && (hash % 3 !== 0)) ? t2[hash % t2.length] : (t1[hash % Math.max(1, t1.length)] || mats[0]);
  const needQty = wantMat?.tier === 2 ? 1 : 3;
  const baseCoins = wantMat?.tier === 2 ? 58 : 30;
  const bonusMult = [1.5, 1.8, 2.0][hash % 3];
  const rewardCoins = Math.round(baseCoins * bonusMult);
  return {
    date: today,
    wantMat,
    needQty,
    bonusMult,
    rewardCoins,
    traded: te?.dailyEvents?.merchantTraded || 0,
    maxTrades: te?.dailyEvents?.merchantMaxTrades || 3,
  };
}

export function tradeWithMerchantShip(p) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const deal = getDailyMerchantDeal(p);
  if (!deal.wantMat) return { ok: false, error: "今日商船尚未靠岸" };
  const isAdmin = p.role === "admin";
  if (!isAdmin && deal.traded >= deal.maxTrades) return { ok: false, error: "今日商船收購額度已滿，明天再來喔！" };
  const have = te.materials[deal.wantMat.id] || 0;
  if (!isAdmin && have < deal.needQty) {
    return { ok: false, error: `庫存「${deal.wantMat.name}」不足（需要 ${deal.needQty} 份，目前 ${have} 份）！` };
  }
  if (!isAdmin) te.materials[deal.wantMat.id] = Math.max(0, have - deal.needQty);
  p.coins = Math.max(0, Math.floor(Number(p.coins || 0))) + deal.rewardCoins;
  if (!isAdmin) te.dailyEvents.merchantTraded += 1;
  return { ok: true, deal };
}

/**
 * 依年段句長計算合理的限時挑戰時間倍率（3年級4-5字=1.0x，4年級=1.3x，5年級=1.65x，6年級=1.95x）
 * 確保國小 3–6 年級都落在約 30–40 字/分的「有張力又可達成」適齡區間！
 */
export function getGradeTimeScale(grade = 5) {
  const g = Math.max(3, Math.min(6, Math.floor(Number(grade) || 5)));
  return ({ 3: 1.0, 4: 1.3, 5: 1.65, 6: 1.95 })[g] || 1.5;
}

/**
 * 委託佈告欄（低／中／高風險自選限時打字挑戰，每日各限領 1 次，嚴格遵守二階工坊解鎖門禁！）
 */
export function getDailyCommissions(p, grade = 5) {
  const te = ensureTownEngineDefaults(p);
  const { district } = getActiveDistrictAndState(p);
  const today = getLocalDateKey();
  let hash = 0;
  for (let i = 0; i < today.length; i++) hash = (hash * 31 + today.charCodeAt(i)) >>> 0;
  const t1 = (district?.materials || []).filter((m) => m.tier === 1);
  const t2Unlocked = (district?.materials || []).filter((m) => m.tier === 2 && isMaterialUnlockedForBarter(p, district, m));
  const mA = t1.length ? t1[hash % t1.length] : { id: "mat_grass", name: "草地種子" };
  const mA2 = t1.length ? t1[(hash + 1) % t1.length] : mA;
  const hasT2 = t2Unlocked.length > 0;
  const mB = hasT2 ? t2Unlocked[hash % t2Unlocked.length] : mA2;
  const scale = getGradeTimeScale(grade);
  const isAdmin = p?.role === "admin";
  const doneSet = new Set(te?.dailyEvents?.completedCommissions || []);
  return [
    {
      id: "comm_low",
      risk: "low",
      riskLabel: "🟢 低風險",
      title: "晨間物資補給",
      desc: "限時打完 2 句（不限失誤），輕鬆領取一階原料與少許補貼。",
      targetCount: 2,
      maxMistakes: 99,
      timeLimitSec: Math.round(45 * scale),
      rewardCoins: 20,
      rewardMat: { id: mA.id, name: mA.name, amount: 3 },
      completed: !isAdmin && doneSet.has("comm_low"),
    },
    {
      id: "comm_mid",
      risk: "mid",
      riskLabel: "🟡 中風險",
      title: "工坊急件快遞",
      desc: hasT2
        ? "限時內打完 3 句（最多錯 1 次），獎勵已解鎖之二階產物與委託金！"
        : "限時內打完 3 句（最多錯 1 次），獎勵豐厚一階原料與委託金（運作二階工坊後升級為二階產物）！",
      targetCount: 3,
      maxMistakes: 1,
      timeLimitSec: Math.round(42 * scale),
      rewardCoins: 45,
      rewardMat: { id: mB.id, name: mB.name, amount: hasT2 ? 1 : 4 },
      completed: !isAdmin && doneSet.has("comm_mid"),
    },
    {
      id: "comm_high",
      risk: "high",
      riskLabel: "🔴 高風險",
      title: "零失誤王牌委託",
      desc: hasT2
        ? "限時內「零失誤」連打 4 句！成功獨得 2 份二階產物與高額獎金！"
        : "限時內「零失誤」連打 4 句！成功獨得 6 份一階原料與高額獎金（運作二階工坊後升級為二階產物）！",
      targetCount: 4,
      maxMistakes: 0,
      timeLimitSec: Math.round(40 * scale),
      rewardCoins: 90,
      rewardMat: { id: mB.id, name: mB.name, amount: hasT2 ? 2 : 6 },
      completed: !isAdmin && doneSet.has("comm_high"),
    },
  ];
}

export function completeCommissionReward(p, commOrId, grade = 5) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const isAdmin = p.role === "admin";
  const id = typeof commOrId === "string" ? commOrId : commOrId?.id;
  const comm = getDailyCommissions(p, grade).find((c) => c.id === id);
  if (!comm) return { ok: false, error: "找不到此委託任務" };
  if (!isAdmin && te.dailyEvents.completedCommissions.includes(comm.id)) {
    return { ok: false, error: "今天已經領取過這份委託獎勵囉！" };
  }
  if (!te.dailyEvents.completedCommissions.includes(comm.id)) {
    te.dailyEvents.completedCommissions.push(comm.id);
  }
  p.coins = Math.max(0, Math.floor(Number(p.coins || 0))) + Number(comm.rewardCoins || 0);
  if (comm.rewardMat?.id) {
    te.materials[comm.rewardMat.id] = (te.materials[comm.rewardMat.id] || 0) + Number(comm.rewardMat.amount || 1);
    if (!te.encyclopedia.concepts.includes(comm.rewardMat.id)) {
      te.encyclopedia.concepts.push(comm.rewardMat.id);
    }
  }
  if (comm.risk === "high") {
    te.stats.highRiskWins = (te.stats.highRiskWins || 0) + 1;
    te.stats.perfectRounds = (te.stats.perfectRounds || 0) + 1;
  }
  const newTitles = syncUnlockedTitles(p);
  return { ok: true, comm, newTitles };
}

/**
 * 見好就收探險模式（Push Your Luck，每日 3 趟）：聚焦高倍原料尋寶＋層數遞增句數張力，嚴守經濟紅線與二階門禁！
 */
export const EXPEDITION_MAX_DAILY = 3;
export const EXPEDITION_STAGES = [
  { stage: 1, title: "第 1 層・微風小徑", sentences: 1, timeSec: 24, maxMistakes: 2, potT1: 2, potCoins: 4, potT2: 0 },
  { stage: 2, title: "第 2 層・溪谷吊橋", sentences: 1, timeSec: 22, maxMistakes: 1, potT1: 4, potCoins: 10, potT2: 0 },
  { stage: 3, title: "第 3 層・迷霧松林", sentences: 2, timeSec: 30, maxMistakes: 1, potT1: 6, potCoins: 18, potT2: 0 },
  { stage: 4, title: "第 4 層・星辰高地", sentences: 2, timeSec: 28, maxMistakes: 0, potT1: 8, potCoins: 30, potT2: 1 },
  { stage: 5, title: "第 5 層・秘境寶庫", sentences: 3, timeSec: 36, maxMistakes: 0, potT1: 10, potCoins: 45, potT2: 2 },
];

export function getExpeditionStageTime(stageObj, grade = 5, slowTimer = 0) {
  const base = Number(stageObj?.timeSec || 24);
  const scale = getGradeTimeScale(grade);
  const slow = 1 + Math.max(0, Number(slowTimer || 0));
  return Math.round(base * scale * slow);
}

export function consumeExpeditionAttempt(p) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const isAdmin = p.role === "admin";
  if (!isAdmin && te.dailyEvents.expeditionRuns >= EXPEDITION_MAX_DAILY) {
    return { ok: false, error: `今日探險次數已用完（每日限 ${EXPEDITION_MAX_DAILY} 趟），明天再來尋寶喔！` };
  }
  if (!isAdmin) te.dailyEvents.expeditionRuns += 1;
  return { ok: true, left: Math.max(0, EXPEDITION_MAX_DAILY - te.dailyEvents.expeditionRuns) };
}

export function claimExpeditionLoot(p, clearedStage) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const stageObj = EXPEDITION_STAGES.find((s) => s.stage === clearedStage);
  if (!stageObj) return { ok: false, error: "尚未通過任何層數" };
  const { district } = getActiveDistrictAndState(p);
  const t1 = (district?.materials || []).filter((m) => m.tier === 1);
  const t2Unlocked = (district?.materials || []).filter((m) => m.tier === 2 && isMaterialUnlockedForBarter(p, district, m));
  const m1 = t1[Math.floor(Math.random() * Math.max(1, t1.length))] || { id: "mat_grass", name: "草地種子" };
  let extraT1 = 0;
  let t2Granted = null;
  if (stageObj.potT2 > 0) {
    if (t2Unlocked.length > 0) {
      const m2 = t2Unlocked[Math.floor(Math.random() * t2Unlocked.length)];
      te.materials[m2.id] = (te.materials[m2.id] || 0) + stageObj.potT2;
      if (!te.encyclopedia.concepts.includes(m2.id)) te.encyclopedia.concepts.push(m2.id);
      t2Granted = { name: m2.name, amount: stageObj.potT2 };
    } else {
      // 尚未運作二階工坊時自動折算為等值一階原料，嚴守二階門禁！
      extraT1 = stageObj.potT2 === 1 ? 3 : 5;
    }
  }
  const totalT1 = stageObj.potT1 + extraT1;
  te.materials[m1.id] = (te.materials[m1.id] || 0) + totalT1;
  if (!te.encyclopedia.concepts.includes(m1.id)) te.encyclopedia.concepts.push(m1.id);
  p.coins = Math.max(0, Math.floor(Number(p.coins || 0))) + stageObj.potCoins;
  if (clearedStage >= 4) {
    te.stats.highRiskWins = (te.stats.highRiskWins || 0) + 1;
    te.stats.perfectRounds = (te.stats.perfectRounds || 0) + 1;
  }
  const newTitles = syncUnlockedTitles(p);
  return {
    ok: true,
    stage: clearedStage,
    coins: stageObj.potCoins,
    t1Granted: { name: m1.name, amount: totalT1 },
    t2Granted,
    newTitles,
  };
}

/**
 * 依學生年段抽取當前分鎮的學科打字挑戰句庫（附 matId 以便通關同步登錄學科概念圖鑑）
 */
export function getChallengePromptPool(p, grade = 5) {
  const { district } = getActiveDistrictAndState(p);
  const gKey = String(Math.max(3, Math.min(6, Number(grade) || 5)));
  const out = [];
  for (const m of (district?.materials || [])) {
    if (m.tier !== 1) continue;
    const arr = m.promptsByGrade?.[gKey] || m.promptsByGrade?.["5"] || (m.typingPrompt ? [m.typingPrompt] : []);
    arr.forEach((txt) => {
      if (txt) out.push({ text: String(txt).trim(), matId: m.id, matName: m.name, concept: m.encyclopediaConcept || "" });
    });
  }
  if (!out.length) {
    out.push(
      { text: "植物行光合作用釋放氧氣", matId: "mat_grass", matName: "草地種子", concept: "綠色植物是生態系生產者" },
      { text: "水蒸氣遇冷凝結成雲再降下雨水", matId: "mat_water", matName: "純淨水源", concept: "水循環滋養萬物" },
      { text: "再生能源守護美麗的紙雕小鎮", matId: "mat_wind", matName: "微風氣流", concept: "潔淨能源減少碳排放" },
    );
  }
  return out;
}

/**
 * 套用／卸下已擁有的季節建築皮膚
 */
export function toggleDistrictSkin(p, skinId) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { dState } = getActiveDistrictAndState(p);
  if (!dState) return { ok: false, error: "分鎮尚未載入" };
  if (skinId && p.role !== "admin" && !te.ownedSkins.includes(skinId)) {
    return { ok: false, error: "尚未擁有這款建築皮膚喔！" };
  }
  dState.activeSkin = dState.activeSkin === skinId ? "" : skinId;
  return { ok: true, activeSkin: dState.activeSkin };
}

/**
 * 切換配戴已解鎖稱號
 */
export function setActiveTitle(p, titleId) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const tDef = TITLES_CATALOG.find((t) => t.id === titleId);
  if (!tDef) return { ok: false, error: "找不到這個稱號" };
  if (p.role !== "admin" && !te.unlockedTitles.includes(titleId)) {
    return { ok: false, error: `尚未解鎖「${tDef.name}」（條件：${tDef.desc}）` };
  }
  te.activeTitleId = titleId;
  return { ok: true, title: tDef };
}

/**
 * 檢查已集齊的飾品套裝（解鎖名片專屬流光邊框！）
 */
export function getUnlockedCosmeticSets(p) {
  const te = ensureTownEngineDefaults(p);
  const owned = new Set([...(te?.ownedHonorCosmetics || []), ...(te?.encyclopedia?.cosmetics || [])]);
  return COSMETIC_SETS.map((set) => {
    const haveCount = set.items.filter((id) => owned.has(id)).length;
    return {
      ...set,
      haveCount,
      totalCount: set.items.length,
      completed: haveCount >= set.items.length,
    };
  });
}

/**
 * 季節限定商店購買（用小鎮稅收兌換限定建築皮膚或紙娃娃飾品，絕不塞測驗！）
 */
export function buySeasonalItem(p, itemId) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const season = getCurrentSeason();
  const item = (season.shopItems || []).find((x) => x.id === itemId);
  if (!item) return { ok: false, error: "此商品非當季限定項目" };
  const owned = item.kind === "skin"
    ? te.ownedSkins.includes(item.id)
    : te.ownedHonorCosmetics.includes(item.id);
  if (owned) return { ok: false, error: "你已經擁有這個限定收藏囉！" };
  const isAdmin = p.role === "admin";
  if (!isAdmin && (p.coins || 0) < item.price) {
    return { ok: false, error: `金幣不夠喔（需要 ${item.price} 🪙）` };
  }
  if (!isAdmin) p.coins -= item.price;
  if (item.kind === "skin") {
    te.ownedSkins.push(item.id);
    const { dState } = getActiveDistrictAndState(p);
    if (dState) dState.activeSkin = item.id;
  } else {
    te.ownedHonorCosmetics.push(item.id);
    if (!te.encyclopedia.cosmetics.includes(item.id)) te.encyclopedia.cosmetics.push(item.id);
    if (item.wardrobeUnlockId) grantWardrobeUnlock(p, item.wardrobeUnlockId);
  }
  return { ok: true, item };
}

/**
 * 稱號系統同步與切換
 */
export function syncUnlockedTitles(p) {
  const te = ensureTownEngineDefaults(p);
  const totalProsperity = getTotalEmpireProsperity(p);
  const newly = [];
  for (const t of TITLES_CATALOG) {
    if (te.unlockedTitles.includes(t.id)) continue;
    if (t.check(p, { totalProsperity })) {
      te.unlockedTitles.push(t.id);
      newly.push(t);
    }
  }
  return newly;
}

/**
 * 計算三大知識分鎮的「全類型運作」與「奇觀全亮」進度（供破關慶典觸發判定）
 */
export function computeDistrictFinaleProgress(p) {
  const te = ensureTownEngineDefaults(p);
  const dists = getAllDistricts();
  const list = dists.map((d) => {
    const dState = te?.districts?.[d.districtId] || { placed: {}, unlockedCells: {} };
    const evalRes = evaluateDistrictGrid(d, dState.placed || {}, dState.unlockedCells || null);
    const totalTypes = Array.isArray(d.buildings) ? d.buildings.length : 0;
    const gotTypes = Number(evalRes?.uniqueBuildingCount || 0);
    const wonders = (d.buildings || []).filter((b) => Number(b.tier) === 3);
    const activeWonders = wonders.filter((w) =>
      Object.values(evalRes?.tileResults || {}).some((tr) => tr?.active && tr.buildingId === w.id)
    ).length;
    return {
      districtId: d.districtId,
      districtName: d.districtName,
      gotTypes,
      totalTypes,
      activeWonders,
      totalWonders: wonders.length,
      done: totalTypes > 0 && gotTypes >= totalTypes && activeWonders >= wonders.length,
    };
  });
  return {
    allDone: list.length >= DISTRICT_ORDER.length && list.every((x) => x.done),
    list,
  };
}

export function getActiveTitleObj(p) {
  const te = ensureTownEngineDefaults(p);
  return TITLES_CATALOG.find((t) => t.id === te?.activeTitleId) || TITLES_CATALOG[0];
}

/**
 * 全圖鑑進度計算（學科概念＋建築藍圖＋地形奇觀＋榮譽／季節飾品）
 */
export function computeEncyclopediaStats(p) {
  const te = ensureTownEngineDefaults(p);
  const dists = getAllDistricts();
  const allConcepts = [];
  const allBuildings = [];
  const terrainMap = {};
  for (const d of dists) {
    (d.materials || []).forEach((m) => allConcepts.push({ ...m, districtName: d.districtName }));
    (d.buildings || []).forEach((b) => allBuildings.push({ ...b, districtName: d.districtName }));
    Object.entries(d.terrainMeta || {}).forEach(([k, v]) => { if (!terrainMap[k]) terrainMap[k] = { id: k, ...v }; });
  }
  const loadedDistrictIds = new Set(dists.map((d) => d.districtId));
  const allTerrains = Object.values(terrainMap);
  const allCosmetics = [
    ...HONOR_COSMETICS.filter((c) => !c.districtId || loadedDistrictIds.has(c.districtId)),
    ...Object.values(SEASONS_CATALOG).flatMap((s) => (s.shopItems || []).filter((x) => x.kind === "cosmetic").map((x) => ({
      ...x,
      sprite: s.sprite,
    }))),
  ];

  const gotConcepts = allConcepts.filter((x) => te.encyclopedia.concepts.includes(x.id)).length;
  const gotBuildings = allBuildings.filter((x) => te.encyclopedia.buildings.includes(x.id)).length;
  const gotTerrains = allTerrains.filter((x) => te.encyclopedia.terrains.includes(x.id)).length;
  const gotCosmetics = allCosmetics.filter((x) => te.encyclopedia.cosmetics.includes(x.id) || te.ownedHonorCosmetics.includes(x.id)).length;

  const total = allConcepts.length + allBuildings.length + allTerrains.length + allCosmetics.length;
  const unlocked = gotConcepts + gotBuildings + gotTerrains + gotCosmetics;
  const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;

  return {
    unlocked,
    total,
    pct,
    concepts: { list: allConcepts, unlockedIds: new Set(te.encyclopedia.concepts), got: gotConcepts },
    buildings: { list: allBuildings, unlockedIds: new Set(te.encyclopedia.buildings), got: gotBuildings },
    terrains: { list: allTerrains, unlockedIds: new Set(te.encyclopedia.terrains), got: gotTerrains },
    cosmetics: { list: allCosmetics, unlockedIds: new Set([...te.encyclopedia.cosmetics, ...te.ownedHonorCosmetics]), got: gotCosmetics },
  };
}

/**
 * 計算玩家能否自由開拓「下一座」知識城鎮（不限順序，但須先經營好主鎮／已開拓分鎮！）
 */
export function getNextExpansionGate(p) {
  const te = ensureTownEngineDefaults(p);
  const isAdmin = p?.role === "admin";
  const unlockedList = Array.isArray(te?.unlockedDistricts) ? te.unlockedDistricts.filter((id) => DISTRICT_ORDER.includes(id)) : [];
  const stageIdx = unlockedList.length; // 0=準備開第 1 座, 1=第 2 座, 2=第 3 座
  const coinsHave = Math.max(0, Math.floor(Number(p?.coins || 0)));
  const reqCoins = EXPANSION_TICKET_COINS[Math.min(stageIdx, EXPANSION_TICKET_COINS.length - 1)] ?? 360;

  if (stageIdx === 0) {
    const level = calcLevelFromXp(p?.xp || 0).level;
    const rounds = Math.max(0, Math.floor(Number(p?.totalRounds || 0)));
    const added = Array.isArray(p?.sceneEdits?.added) ? p.sceneEdits.added : [];
    const plazaPlaced = added.filter((a) => a && !a.adminOnly).length;
    const reqs = [
      { key: "level", label: "主鎮等級", cur: level, need: FIRST_DISTRICT_PLAZA_REQ.minLevel, unit: "Lv.", done: level >= FIRST_DISTRICT_PLAZA_REQ.minLevel },
      { key: "rounds", label: "互動回合", cur: rounds, need: FIRST_DISTRICT_PLAZA_REQ.minRounds, unit: "回", done: rounds >= FIRST_DISTRICT_PLAZA_REQ.minRounds },
      { key: "placed", label: "主鎮建設", cur: plazaPlaced, need: FIRST_DISTRICT_PLAZA_REQ.minPlaced, unit: "件", done: plazaPlaced >= FIRST_DISTRICT_PLAZA_REQ.minPlaced },
    ];
    const ok = isAdmin || (reqs.every((r) => r.done) && coinsHave >= reqCoins);
    return { mode: "plaza", stageIdx, reqCoins, coinsHave, reqs, townChecks: [], ok, isAdmin };
  }

  const townChecks = unlockedList.map((did) => {
    const d = getDistrictExact(did);
    const ds = te.districts?.[did] || (d ? createDistrictState(d) : null);
    const ev = (d && ds) ? evaluateDistrictGrid(d, ds.placed, ds.unlockedCells) : null;
    const activeCount = ev?.activeCount || 0;
    const prosperity = ev?.totalProsperity || 0;
    const doneBld = activeCount >= NEXT_DISTRICT_MASTERY_REQ.minActiveBuildings;
    const doneProsp = prosperity >= NEXT_DISTRICT_MASTERY_REQ.minProsperity;
    return {
      districtId: did,
      districtName: d?.districtName || did,
      activeCount,
      needActive: NEXT_DISTRICT_MASTERY_REQ.minActiveBuildings,
      prosperity,
      needProsperity: NEXT_DISTRICT_MASTERY_REQ.minProsperity,
      done: doneBld && doneProsp,
      doneBld,
      doneProsp,
    };
  });
  const ok = isAdmin || (townChecks.every((c) => c.done) && coinsHave >= reqCoins);
  return { mode: "mastery", stageIdx, reqCoins, coinsHave, reqs: [], townChecks, ok, isAdmin };
}

/**
 * 世界地圖：自由順序解鎖並切換主題分鎮（共享金幣、紙娃娃、稱號、圖鑑與等級，絕不洗掉重來！）
 * - 第 1 座分鎮：主小鎮達標即可從三座中任選其一（免費！）
 * - 第 2、3 座分鎮：目前所有已開拓分鎮皆須經營達標，且支付開拓船票金幣
 */
export function unlockOrSwitchDistrict(p, targetDistrictId) {
  const te = ensureTownEngineDefaults(p);
  const target = getDistrictExact(targetDistrictId);
  if (!target) return { ok: false, error: "該主題分鎮尚未載入完成，請稍後再試！" };
  if (te.unlockedDistricts.includes(targetDistrictId)) {
    te.activeDistrictId = targetDistrictId;
    if (!te.districts[targetDistrictId]) te.districts[targetDistrictId] = createDistrictState(target);
    return { ok: true, switched: true, district: target };
  }
  const gate = getNextExpansionGate(p);
  const isAdmin = p.role === "admin";
  if (!isAdmin) {
    if (gate.mode === "plaza") {
      const missing = gate.reqs.filter((r) => !r.done).map((r) => `${r.label} ${r.cur}/${r.need}`);
      if (missing.length) {
        return { ok: false, error: `請先經營主小鎮再來開拓第一座知識城鎮（尚差：${missing.join("、")}）！` };
      }
    } else {
      const unready = gate.townChecks.filter((c) => !c.done).map((c) => {
        const parts = [];
        if (!c.doneBld) parts.push(`運作建築 ${c.activeCount}/${c.needActive}`);
        if (!c.doneProsp) parts.push(`繁榮度 ${c.prosperity}/${c.needProsperity}`);
        return `「${c.districtName}」(${parts.join("、")})`;
      });
      if (unready.length) {
        return { ok: false, error: `一次專心經營一個！請先讓 ${unready.join("、")} 達標後再開拓下一座！` };
      }
    }
    if ((p.coins || 0) < gate.reqCoins) {
      return { ok: false, error: `開拓船票／鐵路費需要 ${gate.reqCoins} 🪙（目前 ${p.coins || 0} 🪙）！` };
    }
    p.coins -= gate.reqCoins;
  }
  te.unlockedDistricts.push(targetDistrictId);
  te.districts[targetDistrictId] = createDistrictState(target);
  te.activeDistrictId = targetDistrictId;
  // 贈送新分鎮啟動原料包避免新手空手卡關，並同步登錄初始建築進圖鑑
  (target.materials || []).filter((m) => m.tier === 1).slice(0, 2).forEach((m) => {
    te.materials[m.id] = (te.materials[m.id] || 0) + 2;
  });
  for (const bid of (te.districts[targetDistrictId].unlockedBuildings || [])) {
    if (!te.encyclopedia.buildings.includes(bid)) te.encyclopedia.buildings.push(bid);
  }
  const newTitles = syncUnlockedTitles(p);
  return { ok: true, unlocked: true, district: target, newTitles };
}

/**
 * 主動收稅機制（讓金幣收入可預期，不用苦等隨機事件！）：
 * 每 20 分鐘可主動收取 1 回合當前分鎮稅收＋二階產物（管理員無冷卻）。
 */
export const MANUAL_TAX_COOLDOWN_MS = 20 * 60 * 1000;

export function getManualTaxStatus(p, now = Date.now()) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ready: false, coins: 0, leftMs: MANUAL_TAX_COOLDOWN_MS, leftMin: 20 };
  const { evalRes } = getActiveDistrictAndState(p);
  const coins = Math.max(0, Number(evalRes?.totalCoinsPerCycle || 0));
  const isAdmin = p?.role === "admin";
  const last = Math.max(0, Number(te.lastManualTaxAt || 0));
  const leftMs = isAdmin ? 0 : Math.max(0, MANUAL_TAX_COOLDOWN_MS - (now - last));
  return {
    ready: coins > 0 && leftMs <= 0,
    coins,
    leftMs,
    leftMin: Math.max(0, Math.ceil(leftMs / 60000)),
    isAdmin,
  };
}

export function collectManualTax(p, now = Date.now()) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const st = getManualTaxStatus(p, now);
  if (st.coins <= 0) return { ok: false, error: "目前分鎮尚未有運作中的稅收建築喔！" };
  if (!st.ready) return { ok: false, error: `距離下次主動收稅還需約 ${st.leftMin} 分鐘！` };
  const { evalRes } = getActiveDistrictAndState(p);
  p.coins = Math.max(0, Math.floor(Number(p.coins || 0)) + st.coins);
  const empirePros = getTotalEmpireProsperity(p);
  const xpBonus = Math.min(120, 12 + Math.floor(empirePros / 80));
  p.xp = Math.max(0, Number(p.xp || 0)) + xpBonus;
  te.lastManualTaxAt = now;
  te.stats.taxCycles = (te.stats.taxCycles || 0) + 1;
  te.stats.totalTaxCoins = (te.stats.totalTaxCoins || 0) + st.coins;
  const produced = [];
  for (const [pmId, amt] of Object.entries(evalRes?.producedMaterials || {})) {
    if (amt <= 0) continue;
    te.materials[pmId] = (te.materials[pmId] || 0) + amt;
    if (!te.encyclopedia.concepts.includes(pmId)) te.encyclopedia.concepts.push(pmId);
    const pmDef = getMaterialDef(pmId);
    produced.push(`${pmDef?.name || pmId}+${amt}`);
  }
  const newTitles = syncUnlockedTitles(p);
  const triggerMonsterPity = te.stats.taxCycles % 2 === 0;
  return { ok: true, coins: st.coins, xp: xpBonus, produced, newTitles, triggerMonsterPity };
}

/**
 * 知識競技場（舊跨年段題庫獨立懸賞入口）結算：
 * 維持防刷梯度並確保收稅冷卻期間仍有實質成長感：
 *   - 每日第 1–15 題：+16 XP ＋ 1 份最少庫存一階原料（防卡料）
 *   - 每日第 16–30 題：+8 XP（無原料）
 *   - 每日第 31+ 題：+4 XP（保底練習獎勵）
 */
export const ARENA_DAILY_MAT_CAP = 15;
export const ARENA_DAILY_HALF_XP_CAP = 30;

export function claimArenaQuizReward(p) {
  const te = ensureTownEngineDefaults(p);
  if (!te) return { ok: false, error: "玩家資料尚未載入" };
  const { district } = getActiveDistrictAndState(p);
  te.stats.arenaCorrect = (te.stats.arenaCorrect || 0) + 1;
  const isAdmin = p.role === "admin";
  const prevXpCnt = Math.max(0, Math.floor(Number(te.dailyEvents.arenaXpClaimed || 0)));
  let xp = 16;
  let tierLabel = "滿額獎勵";
  if (!isAdmin) {
    te.dailyEvents.arenaXpClaimed = prevXpCnt + 1;
    if (prevXpCnt >= ARENA_DAILY_HALF_XP_CAP) {
      xp = 4;
      tierLabel = "保底獎勵期";
    } else if (prevXpCnt >= ARENA_DAILY_MAT_CAP) {
      xp = 8;
      tierLabel = "XP 遞減期";
    }
  }
  let matGranted = null;
  if (isAdmin || te.dailyEvents.arenaMatClaimed < ARENA_DAILY_MAT_CAP) {
    const { mat: m, targetName } = pickSmartTier1Material(p, district);
    if (m) {
      te.materials[m.id] = (te.materials[m.id] || 0) + 1;
      if (!isAdmin) te.dailyEvents.arenaMatClaimed += 1;
      matGranted = { id: m.id, name: m.name, sprite: m.sprite, amount: 1, targetName };
    }
  }
  const newTitles = syncUnlockedTitles(p);
  return {
    ok: true,
    xp,
    tierLabel,
    matGranted,
    dailyLeft: Math.max(0, ARENA_DAILY_MAT_CAP - (te.dailyEvents.arenaMatClaimed || 0)),
    totalArenaCorrect: te.stats.arenaCorrect,
    newTitles,
  };
}

/**
 * 彙整世界地圖三座主題分鎮卡片資訊（總繁榮度、稅收、開拓進度與共通典藏狀態）
 */
export function getWorldDistrictCards(p) {
  const te = ensureTownEngineDefaults(p);
  const gate = getNextExpansionGate(p);
  return getAllDistricts().map((d) => {
    const unlocked = te.unlockedDistricts.includes(d.districtId);
    const active = te.activeDistrictId === d.districtId;
    const ds = te.districts?.[d.districtId];
    const ev = (unlocked && ds) ? evaluateDistrictGrid(d, ds.placed, ds.unlockedCells) : null;
    const canUnlock = !unlocked && gate.ok;
    return {
      district: d,
      unlocked,
      active,
      prevLockedName: "",
      prosperity: ev?.totalProsperity || 0,
      coinsPerCycle: ev?.totalCoinsPerCycle || 0,
      activeBuildings: ev?.activeCount || 0,
      inactiveBuildings: ev?.inactiveCount || 0,
      unlockedLand: ds ? Object.keys(ds.unlockedCells || {}).length : 0,
      totalLand: getGridDims(d).total,
      reqProsperity: gate.mode === "mastery" ? NEXT_DISTRICT_MASTERY_REQ.minProsperity : 0,
      reqCoins: gate.reqCoins,
      gate,
      canUnlock,
    };
  });
}

const VIEW_ICON_MAP = {
  plaza: "🏡",
  science_ecosystem_v1: "🌿",
  english_harbor_v1: "⚓",
  math_geometry_v1: "📐",
};

/**
 * 計算左右 3D 指標路牌的目標資訊（四站循環：主小鎮廣場 ⇄ 翡翠生態鎮 ⇄ 英語商業港 ⇄ 數學幾何城）
 * 支援自己的城鎮與參訪同學的小鎮（readOnly）；未載入的分鎮會自動略過以確保安全！
 */
export function getWorldSwitchTargets(p, currentView = "plaza", { readOnly = false } = {}) {
  const te = readOnly ? (p?.townEngine || null) : ensureTownEngineDefaults(p);
  const isAdmin = !readOnly && p?.role === "admin";
  const unlockedSet = new Set(
    isAdmin
      ? DISTRICT_ORDER
      : (Array.isArray(te?.unlockedDistricts) ? te.unlockedDistricts : [])
  );
  const gate = readOnly ? null : getNextExpansionGate(p);

  const stops = [
    {
      viewId: "plaza",
      name: "主小鎮廣場",
      subtitle: "商店街・農田・車站",
      icon: "🏡",
      themeColor: "#3d7a6e",
      unlocked: true,
      reqText: "",
    },
  ];
  for (const did of DISTRICT_ORDER) {
    const dist = getDistrictExact(did);
    if (!dist) continue;
    const isUnl = isAdmin || unlockedSet.has(did);
    // 參訪同學時只列出同學已開拓的分鎮（避免看到鎖定牌卻無法替同學購票）
    if (readOnly && !isUnl) continue;
    const reqText = isUnl
      ? ""
      : (gate?.ok
          ? (gate.reqCoins > 0 ? `可開拓（${gate.reqCoins} 🪙）` : "可免費開拓！")
          : (gate?.mode === "plaza" ? "先經營主鎮至達標" : "先讓已開分鎮達標"));
    stops.push({
      viewId: did,
      name: dist.districtName,
      subtitle: dist.districtSubtitle || "",
      icon: VIEW_ICON_MAP[did] || "🗺️",
      themeColor: dist.themeColor || "#2d765a",
      sprite: dist.emblemSprite || "",
      unlocked: isUnl,
      reqText,
    });
  }

  let idx = stops.findIndex((s) => s.viewId === currentView);
  if (idx < 0) idx = 0;
  const len = stops.length;
  const prev = stops[(idx - 1 + len) % len];
  const next = stops[(idx + 1) % len];
  return { current: stops[idx], prev, next, stops };
}

/**
 * 產生指定分鎮的 3D 實景渲染快照（無副作用，支援自己或參訪同學的唯讀資料！）
 */
export function buildDistrict3DSnapshot(p, districtId, { readOnly = false } = {}) {
  const dist = getDistrictExact(districtId);
  if (!dist) return null;
  let ds = null;
  if (readOnly) {
    ds = p?.townEngine?.districts?.[districtId] || createDistrictState(dist);
  } else {
    const te = ensureTownEngineDefaults(p);
    if (!te.districts[districtId]) te.districts[districtId] = createDistrictState(dist);
    ds = te.districts[districtId];
  }
  const evalRes = evaluateDistrictGrid(dist, ds.placed, ds.unlockedCells);
  return {
    district: dist,
    dState: ds,
    evalRes,
    skinId: ds.activeSkin || "",
    readOnly: Boolean(readOnly),
  };
}
