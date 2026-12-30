// 《紙雕小鎮：打字物語》資料驅動通用規則引擎（RuleEvaluator · 文明帝國六角格 odd-r 版）
// 支援三大通用規則模組：
//   A) ADJACENCY / TERRAIN / TERRAIN_OR_ADJACENT（六向相鄰與地形條件）
//   B) RECIPE / SEQUENCE（配方合成與三軸連續排列條件）
//   C) BALANCE（數值配平、網路總和、六角幾何面積與周長條件）
// 並內建零教師介入的「白話錯誤提示」與「建築師推薦落點演算法（computeArchitectHint）」

// odd-r pointy-top 六角格鄰居方向表（偶數列不偏移、奇數列向右偏移半格）
export const HEX_DIRS_EVEN = [
  [-1, -1], [-1, 0],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],
];
export const HEX_DIRS_ODD = [
  [-1, 0],  [-1, 1],
  [0, -1],           [0, 1],
  [1, 0],   [1, 1],
];
// 三軸直線（軸座標 dq, dr）供 SEQUENCE 規則檢查英語 S-V-O 等連續街道
const HEX_AXES_AXIAL = [
  [0, 1],   // 橫向 E–W
  [1, 0],   // 右下 SE–NW
  [1, -1],  // 左下 SW–NE
];

export function offsetToAxial(r, c) {
  return { q: c - Math.floor(r / 2), r };
}

export function axialToOffset(q, r) {
  return { r, c: q + Math.floor(r / 2) };
}

export function getGridDims(district) {
  const fallback = Number(district?.gridSize || 7);
  const mapRows = Array.isArray(district?.terrainMap) ? district.terrainMap.length : 0;
  const mapCols = mapRows > 0 && Array.isArray(district.terrainMap[0]) ? district.terrainMap[0].length : 0;
  const rows = Math.max(1, Math.floor(Number(district?.gridRows || mapRows || fallback)));
  const cols = Math.max(1, Math.floor(Number(district?.gridCols || mapCols || fallback)));
  return { rows, cols, total: rows * cols };
}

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
 * 建築佔地規格（六角格）：一階 1 格、二階 1 格（視覺放大填滿）、三階奇觀 3 格緊密三角形（互斥相鄰！）
 */
export function getBuildingFootprintSize(defOrTier) {
  const tier = typeof defOrTier === "number" ? defOrTier : Number(defOrTier?.tier || 1);
  if (tier >= 3) return 2;
  return 1;
}

export function getFootprintCells(r, c, size = 1) {
  const s = Math.max(1, Math.floor(Number(size || 1)));
  if (s <= 1) return [{ r, c, key: cellKey(r, c) }];
  // 六角格奇觀：三格朝下互鄰正三角形 (q,r), (q+1,r), (q,r+1)
  const southC = c + (r & 1);
  return [
    { r, c, key: cellKey(r, c) },
    { r, c: c + 1, key: cellKey(r, c + 1) },
    { r: r + 1, c: southC, key: cellKey(r + 1, southC) },
  ];
}

export function resolveAnchorForTile(dims, r, c, size = 1) {
  const rows = typeof dims === "object" ? dims.rows : Number(dims || 6);
  const cols = typeof dims === "object" ? dims.cols : Number(dims || 9);
  const s = Math.max(1, Math.floor(Number(size || 1)));
  if (s <= 1) return { r, c };
  return {
    r: Math.max(0, Math.min(Math.max(0, rows - 2), r)),
    c: Math.max(0, Math.min(Math.max(0, cols - 2), c)),
  };
}

export function buildOccupancyMap(district, placedMap = {}, excludeAnchorKey = "") {
  const bldById = getBuildingMap(district);
  const occ = new Map();
  for (const [k, cell] of Object.entries(placedMap || {})) {
    if (!cell?.buildingId || (excludeAnchorKey && k === excludeAnchorKey)) continue;
    const def = bldById[cell.buildingId];
    const size = getBuildingFootprintSize(def);
    const { r, c } = parseCellKey(k);
    for (const fc of getFootprintCells(r, c, size)) {
      occ.set(fc.key, { anchorKey: k, r, c, size, buildingId: cell.buildingId, entry: cell });
    }
  }
  return occ;
}

export function checkFootprintFit(district, placedMap = {}, unlockedCells = null, r, c, size = 1, excludeAnchorKey = "") {
  const dims = getGridDims(district);
  const s = Math.max(1, Math.floor(Number(size || 1)));
  if (!Number.isInteger(r) || !Number.isInteger(c)) {
    return { ok: false, reason: "座標無效", code: "bounds", size: s };
  }
  const cells = getFootprintCells(r, c, s);
  const label = s >= 2 ? "三格奇觀" : "建築";
  for (const fc of cells) {
    if (fc.r < 0 || fc.c < 0 || fc.r >= dims.rows || fc.c >= dims.cols) {
      return { ok: false, reason: `${label}超出 ${dims.cols}×${dims.rows} 六角地塊範圍`, code: "bounds", cell: fc, size: s };
    }
  }
  const occ = buildOccupancyMap(district, placedMap, excludeAnchorKey);
  for (const fc of cells) {
    if (unlockedCells && !unlockedCells[fc.key]) {
      return { ok: false, reason: `${label}範圍內還有迷霧地塊（需先全部開墾）`, code: "fog", cell: fc, size: s };
    }
    if (getTerrainAt(district, fc.r, fc.c) === "river") {
      return { ok: false, reason: `${label}範圍壓到清澈溪流，無法直接建造`, code: "river", cell: fc, size: s };
    }
    if (occ.has(fc.key)) {
      return { ok: false, reason: `${label}範圍與現有建築重疊`, code: "occupied", cell: fc, size: s };
    }
  }
  return { ok: true, cells, size: s };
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
    occMap = null,
  } = opts || {};
  const k = cellKey(r, c);
  if (unlockedCells && !unlockedCells[k]) return tags; // 未開墾迷霧地塊不提供地形或建築標籤
  const terrain = getTerrainAt(district, r, c);
  const tMeta = district?.terrainMeta?.[terrain];
  if (terrain) tags.add(terrain);
  if (tMeta?.tag) tags.add(tMeta.tag);
  if (terrain === "river") tags.add("water"); // 溪流天然具水源屬性
  const occ = occMap?.get(k) || null;
  const bKey = occ ? occ.anchorKey : k;
  const cell = occ ? occ.entry : placedMap?.[k];
  if (cell && cell.buildingId) {
    const isAllowed = includeInactiveBuildings || !activeKeys || activeKeys.has(bKey) || (selfKey && selfKey === bKey);
    if (isAllowed) {
      const def = bldById[cell.buildingId];
      if (def && Array.isArray(def.tags)) {
        def.tags.forEach((t) => tags.add(t));
      }
    }
  }
  return tags;
}

export function getHexNeighbors(dims, r, c) {
  const rows = typeof dims === "object" ? dims.rows : Number(dims || 6);
  const cols = typeof dims === "object" ? dims.cols : Number(dims || 9);
  const dirs = (r & 1) ? HEX_DIRS_ODD : HEX_DIRS_EVEN;
  const out = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push({ r: nr, c: nc });
  }
  return out;
}

function getNeighborCoords(dims, r, c, _neighborhood = "6") {
  return getHexNeighbors(dims, r, c);
}

function getFootprintNeighbors(dims, r, c, size = 1, _neighborhood = "6") {
  const cells = getFootprintCells(r, c, size);
  if (cells.length <= 1) return getHexNeighbors(dims, r, c);
  const own = new Set(cells.map((fc) => fc.key));
  const seen = new Set();
  const out = [];
  for (const fc of cells) {
    for (const nb of getHexNeighbors(dims, fc.r, fc.c)) {
      const nk = cellKey(nb.r, nb.c);
      if (own.has(nk) || seen.has(nk)) continue;
      seen.add(nk);
      out.push(nb);
    }
  }
  return out;
}

/**
 * 評估單一格子的單條規則
 */
function evaluateSingleRule(rule, { district, placedMap, bldById, r, c, def, activeKeys = null, unlockedCells = null, occMap = null, footprintSize = 1 }) {
  const dims = getGridDims(district);
  const type = String(rule?.type || "").toUpperCase();
  const icon = rule?.icon || "⚠️";
  const failMessage = rule?.failMessage || "尚未符合此建築的學科建造規則喔！";
  const selfK = cellKey(r, c);
  const ownCells = getFootprintCells(r, c, footprintSize);
  const ownTerrains = ownCells.map((fc) => getTerrainAt(district, fc.r, fc.c));
  const countTaggedNeighbors = (neighbors, targetTag, includeInactive = false) => {
    let cnt = 0;
    const seenAnchors = new Set();
    for (const nb of neighbors) {
      const nbKey = cellKey(nb.r, nb.c);
      const occ = occMap?.get(nbKey);
      const tags = getCellTags(district, placedMap, nb.r, nb.c, bldById, {
        activeKeys, unlockedCells, includeInactiveBuildings: includeInactive, occMap,
      });
      if (!tags.has(targetTag)) continue;
      if (occ) {
        const dk = `${occ.anchorKey}:${targetTag}`;
        if (seenAnchors.has(dk)) continue;
        seenAnchors.add(dk);
      }
      cnt += 1;
    }
    return cnt;
  };

  // === 規則模組 A：相鄰與地形條件 ===
  if (type === "ADJACENCY") {
    const neighbors = getFootprintNeighbors(dims, r, c, footprintSize, rule.neighborhood || "8");
    const targetTag = rule.targetTag;
    const op = String(rule.operator || "REQUIRES_MIN").toUpperCase();
    if (op === "REQUIRES_MIN") {
      const matches = countTaggedNeighbors(neighbors, targetTag, false);
      const inactiveMatches = activeKeys
        ? Math.max(0, countTaggedNeighbors(neighbors, targetTag, true) - matches)
        : 0;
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
      const matches = countTaggedNeighbors(neighbors, targetTag, true);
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
    const allowed = Array.isArray(rule.terrains) ? rule.terrains : (rule.terrain ? [rule.terrain] : []);
    const op = String(rule.operator || "REQUIRES").toUpperCase();
    if (op === "REQUIRES" && allowed.length && !ownTerrains.some((t) => allowed.includes(t))) {
      return { ok: false, ruleType: type, icon, missingTag: allowed[0], partialScore: 0, message: failMessage };
    }
    if (op === "FORBIDS" && ownTerrains.some((t) => allowed.includes(t))) {
      return { ok: false, ruleType: type, icon, missingTag: ownTerrains.find((t) => allowed.includes(t)), partialScore: 0, message: failMessage };
    }
    return { ok: true, bonusMatches: 1 };
  }

  if (type === "TERRAIN_OR_ADJACENT") {
    const allowed = Array.isArray(rule.terrains) ? rule.terrains : [];
    if (ownTerrains.some((t) => allowed.includes(t))) return { ok: true, bonusMatches: 2 };
    const neighbors = getFootprintNeighbors(dims, r, c, footprintSize, rule.neighborhood || "8");
    const targetTag = rule.targetTag;
    const matches = countTaggedNeighbors(neighbors, targetTag, false);
    const inactiveMatches = activeKeys
      ? Math.max(0, countTaggedNeighbors(neighbors, targetTag, true) - matches)
      : 0;
    const rawNeed = Number(rule.count);
    const need = Math.max(1, Number.isFinite(rawNeed) ? Math.floor(rawNeed) : 1);
    if (matches >= need) return { ok: true, bonusMatches: matches };
    const inactiveNote = inactiveMatches > 0 ? "（提醒：相鄰的工坊也要先運作中才算數喔！）" : "";
    return {
      ok: false,
      ruleType: type,
      icon,
      missingTag: targetTag || allowed[0],
      progress: `${matches}/${need}`,
      partialScore: matches / need,
      message: `${failMessage}（周圍 6 格目前 ${matches}/${need}）${inactiveNote}`,
    };
  }

  // === 規則模組 B：配方合成與序列條件（RECIPE & SEQUENCE） ===
  if (type === "RECIPE") {
    const reqMap = rule.recipe && typeof rule.recipe === "object" ? rule.recipe : {};
    const neighbors = getFootprintNeighbors(dims, r, c, footprintSize, rule.neighborhood || "8");
    const pool = [...neighbors, ...ownCells];
    const counts = {};
    const allCounts = {};
    const seenActAnch = new Set();
    const seenAllAnch = new Set();
    const ownSet = new Set(ownCells.map((fc) => fc.key));
    for (const pos of pool) {
      const pk = cellKey(pos.r, pos.c);
      const isSelf = ownSet.has(pk);
      const occ = occMap?.get(pk);
      const tags = getCellTags(district, placedMap, pos.r, pos.c, bldById, {
        activeKeys, unlockedCells, includeInactiveBuildings: false, selfKey: "", occMap,
      });
      tags.forEach((t) => {
        if (occ && seenActAnch.has(`${occ.anchorKey}:${t}`)) return;
        if (occ) seenActAnch.add(`${occ.anchorKey}:${t}`);
        counts[t] = (counts[t] || 0) + 1;
      });
      if (activeKeys && !isSelf) {
        const allT = getCellTags(district, placedMap, pos.r, pos.c, bldById, {
          activeKeys, unlockedCells, includeInactiveBuildings: true, occMap,
        });
        allT.forEach((t) => {
          if (occ && seenAllAnch.has(`${occ.anchorKey}:${t}`)) return;
          if (occ) seenAllAnch.add(`${occ.anchorKey}:${t}`);
          allCounts[t] = (allCounts[t] || 0) + 1;
        });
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
    // 檢查六角格三條直線軸（橫向 E-W、東南 SE-NW、西南 SW-NE）是否存在連續序列（例如英語 S-V-O 商店街！）
    const order = Array.isArray(rule.order) ? rule.order : [];
    const len = order.length;
    if (len === 0) return { ok: true, bonusMatches: 0 };

    const scoreRunAxial = (sq, sr, dq, dr) => {
      let matched = 0;
      for (let i = 0; i < len; i++) {
        const off = axialToOffset(sq + dq * i, sr + dr * i);
        if (off.r < 0 || off.r >= dims.rows || off.c < 0 || off.c >= dims.cols) return -1;
        if (unlockedCells && !unlockedCells[cellKey(off.r, off.c)]) return -1;
        const tags = getCellTags(district, placedMap, off.r, off.c, bldById, {
          activeKeys,
          unlockedCells,
          includeInactiveBuildings: false,
          selfKey: selfK,
        });
        if (tags.has(order[i])) matched += 1;
      }
      return matched;
    };

    let bestMatched = 0;
    const anchors = [...ownCells, ...getFootprintNeighbors(dims, r, c, footprintSize, "6")];
    for (const anc of anchors) {
      const ax = offsetToAxial(anc.r, anc.c);
      for (const [dr, dq] of HEX_AXES_AXIAL) {
        for (let offset = 0; offset < len; offset++) {
          const sc = scoreRunAxial(ax.q - dq * offset, ax.r - dr * offset, dq, dr);
          if (sc > bestMatched) bestMatched = sc;
          if (bestMatched >= len) break;
        }
        if (bestMatched >= len) break;
      }
      if (bestMatched >= len) break;
    }
    if (bestMatched < len) {
      const tagLabels = { ...(district?.tagLabels || {}), ...(rule.tagLabels || {}) };
      const seqLabel = order.map((t) => tagLabels[t] || t).join(" → ");
      return {
        ok: false,
        ruleType: type,
        icon,
        missingTag: seqLabel,
        progress: `${bestMatched}/${len}`,
        partialScore: bestMatched / len,
        message: `${failMessage}（須緊鄰此建築，方向：橫向 左→右／東南 ↘／西南 ↙；目標：${seqLabel}，鄰近最高符合 ${bestMatched}/${len}）`,
      };
    }
    return { ok: true, progress: `${len}/${len}`, bonusMatches: len };
  }

  // === 規則模組 C：數值流向與配平條件（BALANCE & FLOW） ===
  if (type === "BALANCE") {
    const mode = String(rule.mode || "NETWORK_SUM").toUpperCase();

    if (mode === "NETWORK_SUM") {
      // BFS 計算與本建築相連（六向）且帶指定標籤的「已開墾、運作中」建築數值總和（如分數供水網路 1/2 + 1/4 + 1/4 = 1.0）
      const metricKey = rule.metricKey || "flowValue";
      const rawTarget = Number(rule.targetSum ?? 1.0);
      const targetSum = Number.isFinite(rawTarget) ? rawTarget : 1.0;
      const rawTol = Number(rule.tolerance ?? 0.015);
      const tol = Number.isFinite(rawTol) && rawTol >= 0 ? rawTol : 0.015;
      const includeTags = Array.isArray(rule.includeTags) ? rule.includeTags : [];

      const visited = new Set([selfK]);
      const queue = [...ownCells.map((fc) => ({ r: fc.r, c: fc.c }))];
      const selfMetric = Number(def?.metrics?.[metricKey] || 0);
      let sum = Number.isFinite(selfMetric) ? selfMetric : 0;
      let connectedNodes = 0;

      while (queue.length) {
        const cur = queue.shift();
        for (const nb of getNeighborCoords(dims, cur.r, cur.c, "4")) {
          const rawNk = cellKey(nb.r, nb.c);
          if (unlockedCells && !unlockedCells[rawNk]) continue;
          const occ = occMap?.get(rawNk);
          const nk = occ ? occ.anchorKey : rawNk;
          if (visited.has(nk)) continue;
          const nbPlaced = occ ? occ.entry : placedMap?.[nk];
          if (!nbPlaced?.buildingId) continue;
          if (activeKeys && !activeKeys.has(nk) && nk !== selfK) continue;
          const nbDef = bldById[nbPlaced.buildingId];
          if (!nbDef) continue;
          const nbTags = nbDef.tags || [];
          if (includeTags.length && !includeTags.some((t) => nbTags.includes(t))) continue;
          visited.add(nk);
          connectedNodes += 1;
          const nv = Number(nbDef.metrics?.[metricKey] || 0);
          if (Number.isFinite(nv)) sum += nv;
          if (occ && occ.size > 1) {
            for (const fc of getFootprintCells(occ.r, occ.c, occ.size)) queue.push({ r: fc.r, c: fc.c });
          } else {
            queue.push(nb);
          }
        }
      }
      const rounded = Math.round(sum * 100) / 100;
      const fracHint = ({
        0.25: "（1/4）",
        0.5: "（1/2）",
        0.75: "（3/4）",
        1: "（4/4）",
        1.25: "（5/4，超過囉！）",
        1.5: "（3/2，超過囉！）",
      })[rounded] || "";
      if (!Number.isFinite(sum) || !Number.isFinite(targetSum) || Math.abs(sum - targetSum) > tol) {
        const diff = Math.abs(sum - targetSum);
        const partialScore = connectedNodes > 0
          ? Math.max(0.05, Math.min(0.95, 1 - diff / Math.max(0.5, targetSum)))
          : 0;
        const dirTip = sum < targetSum ? "還不夠，試著再接一條分數水管！" : "水壓太高超標了，拆一條或改換較小分數水管！";
        return {
          ok: false,
          ruleType: type,
          icon,
          progress: `${rounded}${fracHint} / ${targetSum}`,
          partialScore,
          message: `${failMessage}（目前連線總和：${rounded}${fracHint}，目標：${targetSum}；${dirTip}）`,
        };
      }
      return { ok: true, progress: `${rounded}${fracHint} / ${targetSum}`, bonusMatches: Math.min(3, Math.max(1, connectedNodes)) };
    }

    if (mode === "CLUSTER_GEOMETRY") {
      // BFS 計算與本建築相連（六向）且帶目標標籤的「已開墾、運作中」連通區塊「總面積」與「周長」
      // 例：4 格邊長 2 的方磚排成緊湊六角菱形 → 面積 16、周長 28（合格）；排成 1×4 長條 → 面積 16、周長 36（超標！）
      const targetTag = rule.targetTag || "geo_tile";
      const rawSide = Number(rule.unitSide || 2);
      const unitSide = Math.max(1, Number.isFinite(rawSide) ? rawSide : 2);
      const rawArea = Number(rule.targetArea || 16);
      const targetArea = Math.max(1, Number.isFinite(rawArea) ? rawArea : 16);
      const rawPerim = Number(rule.maxPerimeter || 16);
      const maxPerimeter = Math.max(4, Number.isFinite(rawPerim) ? rawPerim : 16);

      const visited = new Set();
      const cluster = [];
      const queue = [];
      const seeds = [...ownCells.map((fc) => ({ r: fc.r, c: fc.c })), ...getFootprintNeighbors(dims, r, c, footprintSize, "4")];
      for (const s of seeds) {
        const sk = cellKey(s.r, s.c);
        if (visited.has(sk)) continue;
        if (unlockedCells && !unlockedCells[sk]) continue;
        const occ = occMap?.get(sk);
        const anchKey = occ ? occ.anchorKey : sk;
        const sp = occ ? occ.entry : placedMap?.[sk];
        if (!sp?.buildingId) continue;
        if (activeKeys && !activeKeys.has(anchKey) && anchKey !== selfK) continue;
        const sDef = bldById[sp.buildingId];
        if (sDef && Array.isArray(sDef.tags) && sDef.tags.includes(targetTag)) {
          visited.add(sk);
          queue.push(s);
        }
      }
      while (queue.length) {
        const cur = queue.shift();
        cluster.push(cur);
        for (const nb of getNeighborCoords(dims, cur.r, cur.c, "4")) {
          const nk = cellKey(nb.r, nb.c);
          if (visited.has(nk)) continue;
          if (unlockedCells && !unlockedCells[nk]) continue;
          const occ = occMap?.get(nk);
          const anchKey = occ ? occ.anchorKey : nk;
          const np = occ ? occ.entry : placedMap?.[nk];
          if (!np?.buildingId) continue;
          if (activeKeys && !activeKeys.has(anchKey) && anchKey !== selfK) continue;
          const nDef = bldById[np.buildingId];
          if (nDef && Array.isArray(nDef.tags) && nDef.tags.includes(targetTag)) {
            visited.add(nk);
            queue.push(nb);
          }
        }
      }
      const clusterSet = new Set(cluster.map((p) => cellKey(p.r, p.c)));
      let sharedEdges = 0;
      for (const p of cluster) {
        for (const nb of getNeighborCoords(dims, p.r, p.c, "4")) {
          if (clusterSet.has(cellKey(nb.r, nb.c))) sharedEdges += 1;
        }
      }
      // 六角格每格 6 條邊（每條共享邊被計算 2 次）；4 格緊湊菱形 = 14 邊（單位邊長 2 → 周長 28），長條 = 18 邊（36）
      const perimeterEdges = cluster.length * 6 - sharedEdges;
      const area = cluster.length * unitSide * unitSide;
      const perimeter = perimeterEdges * unitSide;
      const areaOk = rule.exactArea ? (area === targetArea) : (area >= targetArea);
      const perimOk = cluster.length > 0 && perimeter <= maxPerimeter;
      if (!areaOk || !perimOk) {
        const areaRatio = targetArea > 0
          ? (area <= targetArea ? area / targetArea : Math.max(0.2, 1 - (area - targetArea) / targetArea))
          : 0;
        const partialScore = Math.max(0, Math.min(0.92, areaRatio * (perimOk ? 0.9 : 0.65)));
        let geoTip = "";
        const targetCells = Math.max(1, Math.round(targetArea / (unitSide * unitSide)));
        if (area < targetArea) geoTip = `還差 ${targetArea - area} 平方單位面積（約少 ${targetCells - cluster.length} 塊）`;
        else if (rule.exactArea && area > targetArea) geoTip = `連成一片的方磚共 ${cluster.length} 塊（多了 ${cluster.length - targetCells} 塊），請把多餘的移開 1 格（不直接相連）或拆除！`;
        else if (!perimOk) geoTip = `排得太長太分散，周長 ${perimeter} 超過 ${maxPerimeter}！試試排成緊湊的六角菱形！`;
        return {
          ok: false,
          ruleType: type,
          icon,
          progress: `面積 ${area}/${targetArea} · 周長 ${perimeter}≤${maxPerimeter}`,
          partialScore,
          message: `${failMessage}（目前連通 ${cluster.length} 塊・面積 ${area}・周長 ${perimeter}；${geoTip}）`,
        };
      }
      return { ok: true, progress: `面積 ${area}/${targetArea} · 周長 ${perimeter}≤${maxPerimeter}`, bonusMatches: 2 };
    }

    if (mode === "DISTRICT_SUM_MIN") {
      // 全分鎮市政預算或能量配平檢查（滿足不動點單調性：正向收入僅採計運作中建築，負向支出永遠計入所有已放置建築！）
      const metricKey = rule.metricKey || "budget";
      const minSum = Number(rule.minSum ?? 0);
      let total = 0;
      for (const [ck, cell] of Object.entries(placedMap || {})) {
        if (!cell?.buildingId) continue;
        if (unlockedCells && !unlockedCells[ck]) continue;
        const d = bldById[cell.buildingId];
        const v = Number(d?.metrics?.[metricKey]);
        if (!Number.isFinite(v) || v === 0) continue;
        if (v < 0) {
          total += v; // 負向消耗恆計入，防靠停擺偷渡預算
        } else if (!activeKeys || activeKeys.has(ck)) {
          total += v; // 正向收入僅採計已運作中建築（杜絕未啟動建築靠自身正預算自舉！）
        }
      }
      if (total < minSum) {
        const deficit = minSum - total;
        const partialScore = Math.max(0, Math.min(0.9, 1 - deficit / Math.max(4, Math.abs(minSum) + 4)));
        return {
          ok: false,
          ruleType: type,
          icon,
          progress: `${total} / ≥${minSum}`,
          partialScore,
          message: `${failMessage}（目前全分鎮預算總值 ${total}，尚缺 ${deficit} 才能達標 ≥ ${minSum}！）`,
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
  const dims = getGridDims(district);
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

  const occMap = buildOccupancyMap(district, placedMap);
  const validEntries = [];
  for (const [k, cell] of Object.entries(placedMap || {})) {
    if (!cell?.buildingId) continue;
    const def = bldById[cell.buildingId];
    if (!def) continue;
    const { r, c } = parseCellKey(k);
    const size = getBuildingFootprintSize(def);
    const cells = getFootprintCells(r, c, size);
    validEntries.push({ k, cell, def, r, c, size, cells });
  }

  // Pass 1: 同步波次擴張（Synchronous Wave Expansion，消除擺放順序依賴！）
  // 先讓所有無規則 T1 建築於第 0 波同時進入 activeKeys，再逐波擴張相依建築
  const activeKeys = new Set();
  for (let pass = 0; pass <= validEntries.length; pass++) {
    const toAdd = [];
    for (const item of validEntries) {
      if (activeKeys.has(item.k)) continue;
      if (unlockedCells && !item.cells.every((fc) => unlockedCells[fc.key])) continue;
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
          occMap,
          footprintSize: item.size,
        });
        if (!res.ok) {
          allOk = false;
          break;
        }
      }
      if (allOk) toAdd.push(item.k);
    }
    if (!toAdd.length) break;
    toAdd.forEach((k) => activeKeys.add(k));
  }

  // Pass 1.5: 單調剪枝收斂（Monotone Pruning）
  // 針對非單調規則（如 NETWORK_SUM=1.0、CLUSTER_GEOMETRY 面積=16）移除因後續鄰居加入而超標失效的建築，
  // 並連帶撤銷依賴它的下游 T3 奇觀與空間協同，保證 <= N 輪嚴格遞減終止、絕不震盪，且維持 k∈activeKeys ⇔ active===true！
  const entryByKey = new Map(validEntries.map((it) => [it.k, it]));
  for (let prune = 0; prune <= validEntries.length; prune++) {
    const toRemove = [];
    for (const ak of activeKeys) {
      const item = entryByKey.get(ak);
      if (!item || (unlockedCells && !item.cells.every((fc) => unlockedCells[fc.key]))) {
        toRemove.push(ak);
        continue;
      }
      const rules = Array.isArray(item.def.rules) ? item.def.rules : [];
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
          occMap,
          footprintSize: item.size,
        });
        if (!res.ok) {
          toRemove.push(ak);
          break;
        }
      }
    }
    if (!toRemove.length) break;
    toRemove.forEach((k) => activeKeys.delete(k));
  }

  // Pass 2: 依最終收斂之 activeKeys 計算各格白話違規訊息、星級、協同、重複遞減與多樣性繁榮度
  const activeTypeSeen = {};
  const uniqueActiveTypes = new Set();
  for (const { k, cell, def, r, c, size, cells } of validEntries) {
    const rawLv = Number(cell.level);
    const maxLv = Math.max(1, Number(def.maxLevel || 5));
    const level = Math.max(1, Math.min(maxLv, Number.isFinite(rawLv) ? Math.floor(rawLv) : 1));
    const rules = Array.isArray(def.rules) ? def.rules : [];
    const violations = [];
    const ruleProgress = [];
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
        occMap,
        footprintSize: size,
      });
      if (res?.progress) {
        ruleProgress.push({ ok: Boolean(res.ok), icon: rule.icon || "📐", progress: res.progress });
      }
      if (!res.ok) {
        violations.push(res);
        partialScore += Number(res.partialScore || 0);
      } else {
        ruleSynergy += Number(res.bonusMatches || 0);
        partialScore += 1;
      }
    }

    const active = activeKeys.has(k) && violations.length === 0;
    const ownTerrains = cells.map((fc) => getTerrainAt(district, fc.r, fc.c));
    const terrain = ownTerrains.includes("mineral")
      ? "mineral"
      : (ownTerrains.includes("coast") ? "coast" : getTerrainAt(district, r, c));
    // 星級倍率：Lv.1=1.0, Lv.2=1.25, Lv.3=1.5, Lv.4=1.8, Lv.5=2.1
    const starMult = [1.0, 1.25, 1.5, 1.8, 2.1][level - 1] || 1.0;
    // 空間優化相鄰加成（僅採計運作中相鄰建築，依 anchorKey 去重！）
    const neighbors4 = getFootprintNeighbors(dims, r, c, size, "4");
    const adjAnchors = new Set();
    for (const nb of neighbors4) {
      const occ = occMap.get(cellKey(nb.r, nb.c));
      if (occ && activeKeys.has(occ.anchorKey)) adjAnchors.add(occ.anchorKey);
    }
    const adjOccupied = adjAnchors.size;
    const spatialMult = 1 + Math.min(0.4, adjOccupied * 0.08 + ruleSynergy * 0.04);
    const terrainCoinMult = terrain === "mineral" ? 1.25 : 1.0;
    const terrainProspMult = terrain === "coast" ? 1.20 : 1.0;

    // 防無腦重複堆疊：同款建築第 1–2 棟 100% 繁榮、第 3 棟 80%、第 4 棟 65%、第 5+ 棟 50%
    let dupMult = 1.0;
    if (active) {
      uniqueActiveTypes.add(def.id);
      activeTypeSeen[def.id] = (activeTypeSeen[def.id] || 0) + 1;
      const copyIdx = activeTypeSeen[def.id];
      dupMult = copyIdx <= 2 ? 1.0 : (copyIdx === 3 ? 0.8 : (copyIdx === 4 ? 0.65 : 0.5));
    }

    const baseCoins = Number(def.activeOutput?.coinsPerCycle || 0);
    const baseProsp = Number(def.activeOutput?.prosperityScore || 0);
    const tileCoins = active ? Math.round(baseCoins * starMult * spatialMult * terrainCoinMult) : 0;
    const tileProsperity = active
      ? Math.round(baseProsp * (1 + (level - 1) * 0.45) * spatialMult * terrainProspMult * dupMult)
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
      size,
      buildingId: def.id,
      level,
      active,
      violations,
      ruleProgress,
      partialScore,
      tileCoins,
      tileProsperity,
      starMult,
      spatialMult: Number(spatialMult.toFixed(2)),
      terrain,
    };
  }

  const uniqueBuildingCount = uniqueActiveTypes.size;
  // 建築多樣性加成：每多 1 種不同運作中建築 +4% 繁榮（最高 +40%）
  const diversityMult = Number((1 + Math.min(0.4, uniqueBuildingCount * 0.04)).toFixed(2));
  totalProsperity = Math.round(totalProsperity * diversityMult);

  const rawTotalCoins = Math.round(rawCoinsPerCycle * globalYieldMult);
  // 軟上限防通膨：單回超過 180 🪙 的部分半額計算，維持主小鎮與商店長期價值
  const totalCoinsPerCycle = rawTotalCoins <= 180 ? rawTotalCoins : Math.round(180 + (rawTotalCoins - 180) * 0.5);

  return {
    tileResults,
    activeCount,
    inactiveCount,
    totalProsperity,
    uniqueBuildingCount,
    diversityMult,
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
  const dims = getGridDims(district);
  const size = getBuildingFootprintSize(def);
  const basePlaced = { ...(placedMap || {}) };
  if (excludeKey) delete basePlaced[excludeKey];

  let bestValid = null;
  let bestFallback = null;

  for (let r = 0; r <= dims.rows - size; r++) {
    for (let c = 0; c <= dims.cols - size; c++) {
      const k = cellKey(r, c);
      if (excludeKey && k === excludeKey) continue;
      const fit = checkFootprintFit(district, basePlaced, unlockedCells, r, c, size, "");
      if (!fit.ok) continue;

      const simPlaced = { ...basePlaced, [k]: { buildingId: def.id, level: 1 } };
      const simEval = evaluateDistrictGrid(district, simPlaced, unlockedCells);
      const res = simEval.tileResults[k];
      if (!res) continue;
      const terrain = res.terrain || getTerrainAt(district, r, c);

      if (res.active) {
        const score = res.tileCoins * 10 + res.tileProsperity + (terrain === "mineral" || terrain === "coast" ? 30 : 0);
        if (!bestValid || score > bestValid.score) {
          bestValid = {
            key: k,
            r,
            c,
            size,
            activeImmediately: true,
            score,
            reason: `✨ 推薦第 ${r + 1} 列第 ${c + 1} 欄${size >= 2 ? "（三格奇觀）" : ""}！蓋在這裡立刻符合規則並啟動（每回合 +${res.tileCoins} 🪙）！`,
          };
        }
      } else {
        const n4 = getFootprintNeighbors(dims, r, c, size, "4");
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
            size,
            activeImmediately: false,
            score,
            reason: `💡 可先蓋在第 ${r + 1} 列第 ${c + 1} 欄${size >= 2 ? "（三格奇觀）" : ""}，接著補齊：${res.violations[0]?.message || "對應相鄰建築"}`,
          };
        }
      }
    }
  }

  return bestValid || bestFallback;
}

/**
 * 預覽將某建築放置於指定錨點 (r, c) 時，是否立刻滿足範圍與所有規則（與 evaluateDistrictGrid 同步！）
 */
export function previewPlacementRuleCheck(district, placedMap = {}, r, c, buildingId, unlockedCells = null, excludeKey = "") {
  if (!district || !buildingId) return { ok: false, violations: [] };
  const bldById = getBuildingMap(district);
  const def = bldById[buildingId];
  if (!def) return { ok: false, violations: [] };
  const size = getBuildingFootprintSize(def);
  const fit = checkFootprintFit(district, placedMap, unlockedCells, r, c, size, excludeKey);
  if (!fit.ok) {
    return {
      ok: false,
      fitOk: false,
      size,
      violations: [{ icon: fit.code === "river" ? "🌊" : (fit.code === "fog" ? "🌫️" : "⚠️"), message: fit.reason }],
    };
  }
  const k = cellKey(r, c);
  const simPlaced = { ...(placedMap || {}) };
  if (excludeKey) delete simPlaced[excludeKey];
  simPlaced[k] = { buildingId: def.id, level: 1 };
  const simEval = evaluateDistrictGrid(district, simPlaced, unlockedCells);
  const tileRes = simEval.tileResults[k];
  const simOcc = buildOccupancyMap(district, simPlaced);
  const ruleProgress = (Array.isArray(def.rules) ? def.rules : []).map((rl) => {
    const rRes = evaluateSingleRule(rl, {
      district,
      placedMap: simPlaced,
      bldById,
      r,
      c,
      def,
      activeKeys: simEval.activeKeys,
      unlockedCells,
      occMap: simOcc,
      footprintSize: size,
    });
    return rRes?.progress ? { ok: Boolean(rRes.ok), icon: rl.icon || "📐", progress: rRes.progress } : null;
  }).filter(Boolean);
  return {
    ok: Boolean(tileRes?.active),
    fitOk: true,
    size,
    violations: tileRes?.violations || [],
    ruleProgress,
    tileRes,
  };
}
