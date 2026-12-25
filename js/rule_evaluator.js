// 《紙雕小鎮：打字物語》資料驅動通用規則引擎（RuleEvaluator）
// 支援三大通用規則模組：
//   A) ADJACENCY / TERRAIN / TERRAIN_OR_ADJACENT（相鄰與地形條件）
//   B) RECIPE / SEQUENCE（配方合成與序列排列條件）
//   C) BALANCE（數值配平、網路總和、幾何面積與周長條件）
// 並內建零教師介入的「白話錯誤提示」與「建築師推薦落點演算法（computeArchitectHint）」

const DIRS_4 = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
];
const DIRS_8 = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export function cellKey(r, c) {
  return `${r},${c}`;
}

export function parseCellKey(k) {
  const [r, c] = String(k || "0,0").split(",").map(Number);
  return { r: Number.isFinite(r) ? r : 0, c: Number.isFinite(c) ? c : 0 };
}

export function getTerrainAt(district, r, c) {
  const map = district?.terrainMap;
  if (!Array.isArray(map) || !map[r] || !map[r][c]) return "plain";
  return map[r][c];
}

export function getBuildingMap(district) {
  const byId = {};
  (district?.buildings || []).forEach((b) => { if (b?.id) byId[b.id] = b; });
  return byId;
}

/**
 * 收集某一格的所有有效標籤（包含已開墾格地形標籤 + 運作中建築標籤；迷霧未開墾格不透漏任何地形！）
 */
export function getCellTags(district, placedMap, r, c, bldById, opts = {}) {
  const tags = new Set();
  const {
    activeKeys = null,
    unlockedCells = null,
    includeInactiveBuildings = false,
    selfKey = "",
  } = opts || {};
  const k = cellKey(r, c);
  if (unlockedCells && !unlockedCells[k]) return tags; // 未開墾迷霧地塊不提供地形或建築標籤
  const terrain = getTerrainAt(district, r, c);
  const tMeta = district?.terrainMeta?.[terrain];
  if (terrain) tags.add(terrain);
  if (tMeta?.tag) tags.add(tMeta.tag);
  if (terrain === "river") tags.add("water"); // 溪流天然具水源屬性
  const cell = placedMap?.[k];
  if (cell && cell.buildingId) {
    const isAllowed = includeInactiveBuildings || !activeKeys || activeKeys.has(k) || (selfKey && selfKey === k);
    if (isAllowed) {
      const def = bldById[cell.buildingId];
      if (def && Array.isArray(def.tags)) {
        def.tags.forEach((t) => tags.add(t));
      }
    }
  }
  return tags;
}

function getNeighborCoords(size, r, c, neighborhood = "8") {
  const dirs = String(neighborhood) === "4" ? DIRS_4 : DIRS_8;
  const out = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push({ r: nr, c: nc });
  }
  return out;
}

/**
 * 評估單一格子的單條規則
 */
function evaluateSingleRule(rule, { district, placedMap, bldById, r, c, def, activeKeys = null, unlockedCells = null }) {
  const size = Number(district?.gridSize || 7);
  const type = String(rule?.type || "").toUpperCase();
  const icon = rule?.icon || "⚠️";
  const failMessage = rule?.failMessage || "尚未符合此建築的學科建造規則喔！";
  const selfK = cellKey(r, c);

  // === 規則模組 A：相鄰與地形條件 ===
  if (type === "ADJACENCY") {
    const neighbors = getNeighborCoords(size, r, c, rule.neighborhood || "8");
    const targetTag = rule.targetTag;
    const op = String(rule.operator || "REQUIRES_MIN").toUpperCase();
    if (op === "REQUIRES_MIN") {
      let matches = 0;
      let inactiveMatches = 0;
      for (const nb of neighbors) {
        const activeTags = getCellTags(district, placedMap, nb.r, nb.c, bldById, { activeKeys, unlockedCells, includeInactiveBuildings: false });
        if (activeTags.has(targetTag)) {
          matches += 1;
        } else if (activeKeys) {
          const allTags = getCellTags(district, placedMap, nb.r, nb.c, bldById, { activeKeys, unlockedCells, includeInactiveBuildings: true });
          if (allTags.has(targetTag)) inactiveMatches += 1;
        }
      }
      const rawNeed = Number(rule.count);
      const need = Math.max(1, Number.isFinite(rawNeed) ? Math.floor(rawNeed) : 1);
      if (matches < need) {
        const inactiveNote = inactiveMatches > 0 ? "（提醒：相鄰的工坊也要先運作中才算數喔！）" : "";
        return {
          ok: false,
          ruleType: type,
          icon,
          missingTag: targetTag,
          progress: `${matches}/${need}`,
          partialScore: matches / need,
          message: `${failMessage}（目前 ${matches}/${need}）${inactiveNote}`,
        };
      }
      return { ok: true, bonusMatches: matches };
    }
    if (op === "FORBIDS") {
      // 負面禁令（如污染設施）須偵測所有已放置建築，即使對方停擺仍不可緊鄰！
      let matches = 0;
      for (const nb of neighbors) {
        const allTags = getCellTags(district, placedMap, nb.r, nb.c, bldById, { activeKeys, unlockedCells, includeInactiveBuildings: true });
        if (allTags.has(targetTag)) matches += 1;
      }
      if (matches > 0) {
        return {
          ok: false,
          ruleType: type,
          icon,
          missingTag: targetTag,
          progress: `偵測到 ${matches} 格`,
          partialScore: 0,
          message: failMessage,
        };
      }
      return { ok: true, bonusMatches: 0 };
    }
  }

  if (type === "TERRAIN") {
    const terrain = getTerrainAt(district, r, c);
    const allowed = Array.isArray(rule.terrains) ? rule.terrains : (rule.terrain ? [rule.terrain] : []);
    const op = String(rule.operator || "REQUIRES").toUpperCase();
    if (op === "REQUIRES" && allowed.length && !allowed.includes(terrain)) {
      return { ok: false, ruleType: type, icon, missingTag: allowed[0], partialScore: 0, message: failMessage };
    }
    if (op === "FORBIDS" && allowed.includes(terrain)) {
      return { ok: false, ruleType: type, icon, missingTag: terrain, partialScore: 0, message: failMessage };
    }
    return { ok: true, bonusMatches: 1 };
  }

  if (type === "TERRAIN_OR_ADJACENT") {
    const terrain = getTerrainAt(district, r, c);
    const allowed = Array.isArray(rule.terrains) ? rule.terrains : [];
    if (allowed.includes(terrain)) return { ok: true, bonusMatches: 2 };
    const neighbors = getNeighborCoords(size, r, c, rule.neighborhood || "8");
    const targetTag = rule.targetTag;
    let matches = 0;
    let inactiveMatches = 0;
    for (const nb of neighbors) {
      const activeTags = getCellTags(district, placedMap, nb.r, nb.c, bldById, { activeKeys, unlockedCells, includeInactiveBuildings: false });
      if (activeTags.has(targetTag)) {
        matches += 1;
      } else if (activeKeys) {
        const allTags = getCellTags(district, placedMap, nb.r, nb.c, bldById, { activeKeys, unlockedCells, includeInactiveBuildings: true });
        if (allTags.has(targetTag)) inactiveMatches += 1;
      }
    }
    const rawNeed = Number(rule.count);
    const need = Math.max(1, Number.isFinite(rawNeed) ? Math.floor(rawNeed) : 1);
    if (matches >= need) return { ok: true, bonusMatches: matches };
    const inactiveNote = inactiveMatches > 0 ? "（提醒：相鄰的工坊也要先運作中才算數喔！）" : "";
    return {
      ok: false,
      ruleType: type,
      icon,
      missingTag: targetTag || allowed[0],
      partialScore: matches / need,
      message: `${failMessage}${inactiveNote}`,
    };
  }

  // === 規則模組 B：配方合成與序列條件（RECIPE & SEQUENCE） ===
  if (type === "RECIPE") {
    // 檢查鄰格內是否具備配方所需的全部標籤數量（僅採計已開墾地形與運作中建築！）
    const reqMap = rule.recipe && typeof rule.recipe === "object" ? rule.recipe : {};
    const neighbors = getNeighborCoords(size, r, c, rule.neighborhood || "8");
    const pool = [...neighbors, { r, c }];
    const counts = {};
    const allCounts = {};
    for (const pos of pool) {
      const isSelf = pos.r === r && pos.c === c;
      const tags = getCellTags(district, placedMap, pos.r, pos.c, bldById, {
        activeKeys,
        unlockedCells,
        includeInactiveBuildings: false,
        selfKey: "",
      });
      tags.forEach((t) => { counts[t] = (counts[t] || 0) + 1; });
      if (activeKeys && !isSelf) {
        const allT = getCellTags(district, placedMap, pos.r, pos.c, bldById, { activeKeys, unlockedCells, includeInactiveBuildings: true });
        allT.forEach((t) => { allCounts[t] = (allCounts[t] || 0) + 1; });
      }
    }
    const missing = [];
    let firstMissingTag = "";
    let hasInactiveSupply = false;
    const tagLabels = { ...(district?.tagLabels || {}), ...(rule.tagLabels || {}) };
    let satisfiedTags = 0;
    const totalTags = Object.keys(reqMap).length;
    for (const [tag, need] of Object.entries(reqMap)) {
      const got = counts[tag] || 0;
      const rawReq = Number(need);
      const reqN = Math.max(1, Number.isFinite(rawReq) ? Math.floor(rawReq) : 1);
      if (got < reqN) {
        if (!firstMissingTag) firstMissingTag = tag;
        if ((allCounts[tag] || 0) > got) hasInactiveSupply = true;
        const lbl = tagLabels[tag] || tag;
        missing.push(`${lbl}(${got}/${reqN})`);
      } else {
        satisfiedTags += 1;
      }
    }
    if (missing.length > 0) {
      const inactiveNote = hasInactiveSupply ? "（提醒：相鄰工坊也要先正常運作才算數喔！）" : "";
      return {
        ok: false,
        ruleType: type,
        icon,
        missingTag: firstMissingTag || Object.keys(reqMap)[0] || "",
        progress: `${satisfiedTags}/${totalTags}`,
        partialScore: totalTags > 0 ? satisfiedTags / totalTags : 0,
        message: `${failMessage}（尚缺：${missing.join("、")}）${inactiveNote}`,
      };
    }
    return { ok: true, bonusMatches: totalTags };
  }

  if (type === "SEQUENCE") {
    // 檢查橫向（左→右）或縱向（上→下）是否存在連續序列（例如英語 S-V-O 商店街！）
    const order = Array.isArray(rule.order) ? rule.order : [];
    const len = order.length;
    if (len === 0) return { ok: true, bonusMatches: 0 };

    const checkRun = (sr, sc, dr, dc) => {
      for (let i = 0; i < len; i++) {
        const rr = sr + dr * i;
        const cc = sc + dc * i;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) return false;
        const tags = getCellTags(district, placedMap, rr, cc, bldById, {
          activeKeys,
          unlockedCells,
          includeInactiveBuildings: false,
          selfKey: selfK,
        });
        if (!tags.has(order[i])) return false;
      }
      return true;
    };

    let found = false;
    const anchors = [{ r, c }, ...getNeighborCoords(size, r, c, "8")];
    for (const anc of anchors) {
      for (let offset = 0; offset < len; offset++) {
        if (checkRun(anc.r, anc.c - offset, 0, 1)) { found = true; break; }
        if (checkRun(anc.r - offset, anc.c, 1, 0)) { found = true; break; }
      }
      if (found) break;
    }
    if (!found) {
      return {
        ok: false,
        ruleType: type,
        icon,
        missingTag: order.join("→"),
        partialScore: 0,
        message: failMessage,
      };
    }
    return { ok: true, bonusMatches: len };
  }

  // === 規則模組 C：數值流向與配平條件（BALANCE & FLOW） ===
  if (type === "BALANCE") {
    const mode = String(rule.mode || "NETWORK_SUM").toUpperCase();

    if (mode === "NETWORK_SUM") {
      // BFS 計算與本建築相連（四向）且帶指定標籤的建築數值總和（如分數供水網路 1/2 + 1/4 + 1/4 = 1.0）
      const metricKey = rule.metricKey || "flowValue";
      const targetSum = Number(rule.targetSum ?? 1.0);
      const tol = Number(rule.tolerance ?? 0.015);
      const includeTags = Array.isArray(rule.includeTags) ? rule.includeTags : [];

      const visited = new Set([cellKey(r, c)]);
      const queue = [{ r, c }];
      let sum = Number(def?.metrics?.[metricKey] || 0);

      while (queue.length) {
        const cur = queue.shift();
        for (const nb of getNeighborCoords(size, cur.r, cur.c, "4")) {
          const nk = cellKey(nb.r, nb.c);
          if (visited.has(nk)) continue;
          const nbPlaced = placedMap?.[nk];
          if (!nbPlaced?.buildingId) continue;
          const nbDef = bldById[nbPlaced.buildingId];
          if (!nbDef) continue;
          const nbTags = nbDef.tags || [];
          if (includeTags.length && !includeTags.some((t) => nbTags.includes(t))) continue;
          visited.add(nk);
          sum += Number(nbDef.metrics?.[metricKey] || 0);
          queue.push(nb);
        }
      }
      const rounded = Math.round(sum * 100) / 100;
      if (Math.abs(sum - targetSum) > tol) {
        return {
          ok: false,
          ruleType: type,
          icon,
          progress: `${rounded} / ${targetSum}`,
          message: `${failMessage}（目前連線總和：${rounded}，目標：${targetSum}）`,
        };
      }
      return { ok: true, bonusMatches: 2 };
    }

    if (mode === "CLUSTER_GEOMETRY") {
      // BFS 計算與本建築相連（四向）且帶目標標籤的連通區塊「總面積」與「周長」
      // 例：每塊方磚面積 4 平方單位（邊長 2）或面積 1 平方單位（邊長 1）
      const targetTag = rule.targetTag || "geo_tile";
      const unitSide = Math.max(1, Number(rule.unitSide || 2));
      const targetArea = Number(rule.targetArea || 16);
      const maxPerimeter = Number(rule.maxPerimeter || 16);

      const visited = new Set();
      const cluster = [];
      const queue = [];
      // 從自身四鄰或自身啟動 BFS
      const seeds = [{ r, c }, ...getNeighborCoords(size, r, c, "4")];
      for (const s of seeds) {
        const sk = cellKey(s.r, s.c);
        if (visited.has(sk)) continue;
        const sp = placedMap?.[sk];
        const sDef = sp?.buildingId ? bldById[sp.buildingId] : null;
        if (sDef && Array.isArray(sDef.tags) && sDef.tags.includes(targetTag)) {
          visited.add(sk);
          queue.push(s);
        }
      }
      while (queue.length) {
        const cur = queue.shift();
        cluster.push(cur);
        for (const nb of getNeighborCoords(size, cur.r, cur.c, "4")) {
          const nk = cellKey(nb.r, nb.c);
          if (visited.has(nk)) continue;
          const np = placedMap?.[nk];
          const nDef = np?.buildingId ? bldById[np.buildingId] : null;
          if (nDef && Array.isArray(nDef.tags) && nDef.tags.includes(targetTag)) {
            visited.add(nk);
            queue.push(nb);
          }
        }
      }
      const clusterSet = new Set(cluster.map((p) => cellKey(p.r, p.c)));
      let sharedEdges = 0;
      for (const p of cluster) {
        for (const nb of getNeighborCoords(size, p.r, p.c, "4")) {
          if (clusterSet.has(cellKey(nb.r, nb.c))) sharedEdges += 1;
        }
      }
      // 每條共享邊會被計算 2 次
      const perimeterEdges = cluster.length * 4 - sharedEdges;
      const area = cluster.length * unitSide * unitSide;
      const perimeter = perimeterEdges * unitSide;
      const areaOk = rule.exactArea ? (area === targetArea) : (area >= targetArea);
      const perimOk = perimeter <= maxPerimeter;
      if (!areaOk || !perimOk) {
        return {
          ok: false,
          ruleType: type,
          icon,
          progress: `面積 ${area}/${targetArea} · 周長 ${perimeter}≤${maxPerimeter}`,
          message: `${failMessage}（目前面積 ${area}、周長 ${perimeter}；需面積${rule.exactArea ? "=" : "≥"}${targetArea} 且周長≤${maxPerimeter}）`,
        };
      }
      return { ok: true, bonusMatches: 2 };
    }

    if (mode === "DISTRICT_SUM_MIN") {
      // 全分鎮市政預算或能量配平檢查
      const metricKey = rule.metricKey || "budget";
      const minSum = Number(rule.minSum ?? 0);
      let total = 0;
      for (const cell of Object.values(placedMap || {})) {
        if (!cell?.buildingId) continue;
        const d = bldById[cell.buildingId];
        if (d?.metrics && Number.isFinite(Number(d.metrics[metricKey]))) {
          total += Number(d.metrics[metricKey]);
        }
      }
      if (total < minSum) {
        return {
          ok: false,
          ruleType: type,
          icon,
          progress: `${total} / ${minSum}`,
          message: `${failMessage}（目前總值 ${total}，需 ≥ ${minSum}）`,
        };
      }
      return { ok: true, bonusMatches: 1 };
    }
  }

  return { ok: true, bonusMatches: 0 };
}

/**
 * 評估整個分鎮格線中每一棟建築的啟動狀態、星級倍率、地形加成、相鄰協同與繁榮度！
 * 採用最小不動點迭代（Least Fixed-Point Iteration）：
 *   - 唯有正常運作中的建築才會對外提供正向標籤（杜絕旱地雙濕地互生、杜絕停擺 T2 建築偷渡啟動 T3 地標！）
 *   - 負向禁令（FORBIDS，如排煙污染）仍偵測所有已放置建築
 *   - 未開墾迷霧地塊（!unlockedCells[k]）不提供地形標籤
 */
export function evaluateDistrictGrid(district, placedMap = {}, unlockedCells = null) {
  const bldById = getBuildingMap(district);
  const size = Number(district?.gridSize || 7);
  const tileResults = {};
  let activeCount = 0;
  let inactiveCount = 0;
  let totalProsperity = 0;
  let rawCoinsPerCycle = 0;
  let globalYieldMult = 1.0;
  const producedMaterials = {};
  const activeBuffs = {
    slowTimer: 0,
    comboMaterial: 0,
    freeHintEvery: 0,
    perfectInterest: 0,
  };

  const validEntries = [];
  for (const [k, cell] of Object.entries(placedMap || {})) {
    if (!cell?.buildingId) continue;
    const def = bldById[cell.buildingId];
    if (!def) continue;
    const { r, c } = parseCellKey(k);
    validEntries.push({ k, cell, def, r, c });
  }

  // Pass 1: 最小不動點收斂（最多 N+1 輪，單調遞增保證唯一解與高速收斂）
  const activeKeys = new Set();
  for (let pass = 0; pass <= validEntries.length; pass++) {
    let changed = false;
    for (const item of validEntries) {
      if (activeKeys.has(item.k)) continue;
      if (unlockedCells && !unlockedCells[item.k]) continue;
      const rules = Array.isArray(item.def.rules) ? item.def.rules : [];
      let allOk = true;
      for (const rule of rules) {
        const res = evaluateSingleRule(rule, {
          district,
          placedMap,
          bldById,
          r: item.r,
          c: item.c,
          def: item.def,
          activeKeys,
          unlockedCells,
        });
        if (!res.ok) {
          allOk = false;
          break;
        }
      }
      if (allOk) {
        activeKeys.add(item.k);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // Pass 2: 依最終收斂之 activeKeys 計算各格白話違規訊息、星級、協同、稅收與繁榮度
  for (const { k, cell, def, r, c } of validEntries) {
    const rawLv = Number(cell.level);
    const maxLv = Math.max(1, Number(def.maxLevel || 5));
    const level = Math.max(1, Math.min(maxLv, Number.isFinite(rawLv) ? Math.floor(rawLv) : 1));
    const rules = Array.isArray(def.rules) ? def.rules : [];
    const violations = [];
    let ruleSynergy = 0;
    let partialScore = 0;

    for (const rule of rules) {
      const res = evaluateSingleRule(rule, {
        district,
        placedMap,
        bldById,
        r,
        c,
        def,
        activeKeys,
        unlockedCells,
      });
      if (!res.ok) {
        violations.push(res);
        partialScore += Number(res.partialScore || 0);
      } else {
        ruleSynergy += Number(res.bonusMatches || 0);
        partialScore += 1;
      }
    }

    const active = activeKeys.has(k) && violations.length === 0;
    const terrain = getTerrainAt(district, r, c);
    // 星級倍率：Lv.1=1.0, Lv.2=1.35, Lv.3=1.75, Lv.4=2.2, Lv.5=2.8
    const starMult = [1.0, 1.35, 1.75, 2.2, 2.8][level - 1] || 1.0;
    // 空間優化相鄰加成（僅採計運作中相鄰建築，鼓勵不斷優化實質佈局！）
    const neighbors4 = getNeighborCoords(size, r, c, "4");
    let adjOccupied = 0;
    for (const nb of neighbors4) {
      const nbKey = cellKey(nb.r, nb.c);
      if (activeKeys.has(nbKey)) adjOccupied += 1;
    }
    const spatialMult = 1 + Math.min(0.4, adjOccupied * 0.08 + ruleSynergy * 0.04);
    const terrainCoinMult = terrain === "mineral" ? 1.25 : 1.0;
    const terrainProspMult = terrain === "coast" ? 1.20 : 1.0;

    const baseCoins = Number(def.activeOutput?.coinsPerCycle || 0);
    const baseProsp = Number(def.activeOutput?.prosperityScore || 0);
    const tileCoins = active ? Math.round(baseCoins * starMult * spatialMult * terrainCoinMult) : 0;
    const tileProsperity = active
      ? Math.round(baseProsp * (1 + (level - 1) * 0.45) * spatialMult * terrainProspMult)
      : Math.round(baseProsp * 0.15);

    if (active) {
      activeCount += 1;
      rawCoinsPerCycle += tileCoins;
      if (Number(def.activeOutput?.yieldMultiplier) > 1) {
        globalYieldMult = Math.max(globalYieldMult, Number(def.activeOutput.yieldMultiplier));
      }
      const pm = def.activeOutput?.producesMaterial;
      if (pm && pm.id) {
        const amt = Math.max(1, Math.round(Number(pm.amount || 1) * (level >= 4 ? 2 : 1)));
        producedMaterials[pm.id] = (producedMaterials[pm.id] || 0) + amt;
      }
      // 收集啟用中的功能建築強化效果
      if (def.buff) {
        const bVal = Number(def.buff.value || 0) * (1 + (level - 1) * 0.15);
        if (def.buff.type === "slow_timer") activeBuffs.slowTimer = Math.min(0.4, activeBuffs.slowTimer + bVal);
        else if (def.buff.type === "combo_material") activeBuffs.comboMaterial += bVal;
        else if (def.buff.type === "free_hint_charge") activeBuffs.freeHintEvery = Math.max(3, Number(def.buff.every || 5) - (level >= 3 ? 1 : 0));
        else if (def.buff.type === "perfect_interest") activeBuffs.perfectInterest += bVal;
      }
    } else {
      inactiveCount += 1;
    }
    totalProsperity += tileProsperity;

    tileResults[k] = {
      key: k,
      r,
      c,
      buildingId: def.id,
      level,
      active,
      violations,
      partialScore,
      tileCoins,
      tileProsperity,
      starMult,
      spatialMult: Number(spatialMult.toFixed(2)),
      terrain,
    };
  }

  const totalCoinsPerCycle = Math.round(rawCoinsPerCycle * globalYieldMult);

  return {
    tileResults,
    activeCount,
    inactiveCount,
    totalProsperity,
    rawCoinsPerCycle,
    globalYieldMult,
    totalCoinsPerCycle,
    producedMaterials,
    activeBuffs,
  };
}

/**
 * 建築師提示演算法（防卡關＋零教師介入）：
 * 給定想要建造（或搬遷）的建築 ID，掃描所有已解鎖且空著的地塊，找出最能直接啟用（或最接近啟用）的最佳落點！
 */
export function computeArchitectHint(district, placedMap = {}, unlockedCells = {}, buildingId = "", excludeKey = "") {
  const bldById = getBuildingMap(district);
  const def = bldById[buildingId];
  if (!def) return null;
  const size = Number(district?.gridSize || 7);
  const basePlaced = { ...(placedMap || {}) };
  if (excludeKey) delete basePlaced[excludeKey];

  let bestValid = null;
  let bestFallback = null;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const k = cellKey(r, c);
      if (excludeKey && k === excludeKey) continue;
      if (!unlockedCells[k]) continue;
      if (basePlaced[k]?.buildingId) continue;
      const terrain = getTerrainAt(district, r, c);
      if (terrain === "river") continue; // 河面不可直接蓋建築

      const simPlaced = { ...basePlaced, [k]: { buildingId: def.id, level: 1 } };
      const simEval = evaluateDistrictGrid(district, simPlaced, unlockedCells);
      const res = simEval.tileResults[k];
      if (!res) continue;

      if (res.active) {
        const score = res.tileCoins * 10 + res.tileProsperity + (terrain === "mineral" || terrain === "coast" ? 30 : 0);
        if (!bestValid || score > bestValid.score) {
          bestValid = {
            key: k,
            r,
            c,
            activeImmediately: true,
            score,
            reason: `✨ 推薦第 ${r + 1} 列第 ${c + 1} 欄！蓋在這裡立刻符合規則並啟動（每回合 +${res.tileCoins} 🪙）！`,
          };
        }
      } else {
        // 備案評分優先推薦「距離條件最近（partialScore 最高）」且緊鄰運作建築的格子！
        const n4 = getNeighborCoords(size, r, c, "4");
        let adjBonus = 0;
        for (const nb of n4) {
          if (simEval.tileResults[cellKey(nb.r, nb.c)]?.active) adjBonus += 12;
        }
        const score = (res.partialScore || 0) * 200 - res.violations.length * 100 + adjBonus + (terrain === "mineral" || terrain === "coast" ? 15 : 0);
        if (!bestFallback || score > bestFallback.score) {
          bestFallback = {
            key: k,
            r,
            c,
            activeImmediately: false,
            score,
            reason: `💡 可先蓋在第 ${r + 1} 列第 ${c + 1} 欄，接著補齊：${res.violations[0]?.message || "對應相鄰建築"}`,
          };
        }
      }
    }
  }

  return bestValid || bestFallback;
}

/**
 * 預覽將某建築放置於指定格子 (r, c) 時，是否立刻滿足所有規則（與 evaluateDistrictGrid 不動點判定 100% 同步！）
 */
export function previewPlacementRuleCheck(district, placedMap = {}, r, c, buildingId, unlockedCells = null, excludeKey = "") {
  if (!district || !buildingId) return { ok: false, violations: [] };
  const size = Number(district.gridSize || 7);
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= size || c < 0 || c >= size) {
    return { ok: false, violations: [{ icon: "⚠️", message: "座標超出城鎮格線範圍" }] };
  }
  const k = cellKey(r, c);
  if (unlockedCells && !unlockedCells[k]) {
    return { ok: false, violations: [{ icon: "🌫️", message: "這塊地還在迷霧中" }] };
  }
  const bldById = getBuildingMap(district);
  const def = bldById[buildingId];
  if (!def) return { ok: false, violations: [] };
  const terrain = getTerrainAt(district, r, c);
  if (terrain === "river") return { ok: false, violations: [{ icon: "🌊", message: "溪流河面不可直接蓋建築" }] };

  const simPlaced = { ...(placedMap || {}) };
  if (excludeKey) delete simPlaced[excludeKey];
  simPlaced[k] = { buildingId: def.id, level: 1 };
  const simEval = evaluateDistrictGrid(district, simPlaced, unlockedCells);
  const tileRes = simEval.tileResults[k];
  return {
    ok: Boolean(tileRes?.active),
    violations: tileRes?.violations || [],
    tileRes,
  };
}
