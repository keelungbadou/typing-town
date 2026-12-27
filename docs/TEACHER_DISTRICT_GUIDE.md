# 《紙雕小鎮：打字物語》分鎮設計規範與教師自訂指南

> 本文件整併原 `typing_town.md`（核心重構設計規格書）與 `TEACHER_DISTRICT_GUIDE.md`（教師自訂主題分鎮 JSON 指南）。

本遊戲採用**「知識即規則 ＋ 單一小鎮格線引擎 ＋ 三大通用資料驅動規則（RuleEvaluator）＋ 三階分歧合成鏈」**架構。教師不需要修改任何 JavaScript 規則引擎程式碼，只要複製下方的標準 JSON 模板、抽換學科概念與建造法則，就能把任何學科知識（國語部首、英語句型、自然生態、數學幾何分數、社會地理聚落）直接化為學生課後自主探索的小鎮規則！

---

## 1. 核心遊戲設計理念與長線原則

### 1.1 為什麼這樣設計（知識即規則）
- **痛點修正**：避免退化成「打字答題 → 農金幣 → 買裝飾」的單向打工循環，改讓學科知識直接成為小鎮的「建造與運作法則」。
- **維持「打字」為唯一核心動詞**：打字產出「一階學科原料」→ 依學科規則建造並啟動「三階合成收益鏈」→ 運作中的產線自動產出「倍增金幣（稅收）」→ 投入「紙娃娃換裝、土地擴張、建築升星與開拓新分鎮」。
- **經濟系統紅線**：
  - 核心機能建築不可直接用金幣購買，須透過原料、中階產物與規則條件建成。
  - 金幣定位為「系統運作的成績單」與防卡關潤滑劑（市集以物易物、搬遷費、建築師提示），並保留長線消耗出口（迷霧擴張、分鎮車票、季節外觀）。

### 1.2 課後自主與長線留存五原則
1. **零教師介入（Self-Explanatory）**：所有規則錯誤必須有視覺化圖示與白話氣泡提示。
2. **打破終點感（Anti-Endgame）**：蓋出 Tier 3 地標不是破關，而是解鎖地標升星（Lv.1 → Lv.5）、迷霧 Rare 地形擴張與新主題分鎮（共享金幣、稱號、等級與紙娃娃衣櫥）。
3. **短時高回饋與防爆肝節奏**：單局 1–2 分鐘明快結算，搭配每日黃金時段（前 3 局雙倍原料）、每日商船與委託佈告欄，鼓勵每天回來玩一點。
4. **長線收集與社交炫耀**：透過科技樹灰色剪影、全圖鑑收集進度、稱號系統、月份自動季節濾鏡／限定飾品與小鎮名片截圖建立跨週跨月目標。
5. **防卡關零挫折**：一階建築零規則穩定產稅；紙娃娃換裝系統保持純粹自我表達，**絕不在換裝購買流程強塞答題測驗**。

### 1.3 功能建築 Buff 與舊題庫隔離
- **輕量 Roguelite 建築加成**：鐘樓（倒數減緩）、鐵匠鋪（Combo 原料倍率）、圖書館（連對充能免費提示）、銀行（零失誤發放利息）。
- **既有跨年段題庫隔離**：3–6 年級國／英／數／社／自共 1,145+ 題庫（位於 `questions/{zh,en,math,social,science}/g{3..6}.json`）已獨立收納至 **「📚 知識競技場」**，不打斷主線城鎮的純粹打字採集節奏；老師仍可直接編輯 `questions/` 下的 JSON 補充課堂複習題。

---

## 2. 現有三大示範分鎮檔案

| 分鎮檔案 | 分鎮名稱 | 示範規則引擎 | 核心學科概念 |
| --- | --- | --- | --- |
| [science_ecosystem_v1.json](../js/districts/science_ecosystem_v1.json) | 🌿 翡翠生態鎮 | **模組 A（相鄰／地形）** ＋ **模組 B（配方）** | 光合作用生產者、水源、濕地分解者、風電／水力選址、遠離排煙污染 |
| [english_harbor_v1.json](../js/districts/english_harbor_v1.json) | ⚓ 英語商業港 | **模組 B（序列 `SEQUENCE` ＋ 配方 `RECIPE`）** | 英文 `S → V → O` 主詞・動詞・受詞句型順序商店街、海港貿易 |
| [math_geometry_v1.json](../js/districts/math_geometry_v1.json) | 📐 數學幾何城 | **模組 C（幾何／分數／預算配平 `BALANCE`）** | 同面積方磚排正方形周長最短（2×2 vs 1×4）、分數水管總和 `1.0`、全鎮收支平衡 `≥ 0` |

---

## 3. 完整合法可複製之最小 District JSON 模板（零註解，可直接另存使用）

下方為一份**完全合法、可直接複製存檔**的精簡分鎮範例（示範「漢字部首村」），包含頂層設定、地形矩陣、一階／二階原料（含 3–6 年級 `promptsByGrade`）與一／二／三階建築：

```json
{
  "districtId": "zh_radicals_v1",
  "districtName": "漢字部首村",
  "districtSubtitle": "部首造字・成語工坊",
  "subject": "zh",
  "themeColor": "#8b3e2f",
  "emblemSprite": "assets/district_sprites/world_eco.webp",
  "unlockRequirement": { "coins": 280, "prevDistrictProsperity": 320 },
  "gridSize": 7,
  "initialUnlocked": { "minRow": 2, "maxRow": 5, "minCol": 2, "maxCol": 5 },
  "fogUnlockCost": {
    "baseCoins": 45,
    "stepCoins": 18,
    "tier2MaterialId": "prod_idiom_scroll",
    "tier2ThresholdUnlocked": 20
  },
  "tagLabels": {
    "radical_water": "水部攤（氵）",
    "radical_wood": "木部攤（木）",
    "polluter": "喧鬧干擾設施"
  },
  "terrainMeta": {
    "plain":    { "name": "宣紙平地", "icon": "📜", "tag": "plain", "desc": "適合排列漢字部首工坊" },
    "river":    { "name": "墨香溪流", "icon": "🌊", "tag": "river", "desc": "相鄰水部工坊可汲水研磨" },
    "highland": { "name": "文昌高地", "icon": "⛰️", "tag": "highland", "desc": "稀有高地地形", "rare": true },
    "coast":    { "name": "硯石海岸", "icon": "🏖️", "tag": "coast", "desc": "稀有海岸地形，繁榮度 +20%", "rare": true },
    "mineral":  { "name": "端硯礦脈", "icon": "💎", "tag": "mineral", "desc": "稀有礦脈地形，稅收 +25%", "rare": true }
  },
  "terrainMap": [
    ["highland", "highland", "plain",   "river",   "plain", "coast", "coast"],
    ["highland", "plain",    "plain",   "river",   "plain", "plain", "coast"],
    ["plain",    "plain",    "plain",   "river",   "plain", "plain", "mineral"],
    ["plain",    "plain",    "plain",   "plain",   "plain", "plain", "mineral"],
    ["plain",    "plain",    "plain",   "plain",   "plain", "plain", "plain"],
    ["plain",    "river",    "plain",   "plain",   "plain", "plain", "highland"],
    ["coast",    "river",    "plain",   "mineral", "plain", "highland", "highland"]
  ],
  "materials": [
    {
      "id": "mat_rad_water",
      "name": "水部字墨",
      "tier": 1,
      "typingPrompt": "清澈溪水",
      "promptsByGrade": {
        "3": ["清澈溪水", "河海湖泊", "洗臉洗手"],
        "4": ["水部多與水流有關", "江河湖海都是水部"],
        "5": ["飲水思源懂得感恩回報", "細水長流累積學習實力"],
        "6": ["水落石出代表事情真相大白", "源遠流長象徵文化歷久彌新"]
      },
      "tag": "radical_water",
      "sprite": "assets/district_sprites/mat_water.webp",
      "barterBuyCoins": 26,
      "encyclopediaConcept": "水部（氵）常代表水、河流或液體動作，例如河、海、洗、清。"
    },
    {
      "id": "mat_rad_wood",
      "name": "木部字簡",
      "tier": 1,
      "typingPrompt": "樹木森林",
      "promptsByGrade": {
        "3": ["樹木森林", "桌椅書櫃", "梅蘭竹菊"],
        "4": ["木部多與植物木器有關", "松柏楊柳都是木部"],
        "5": ["百年樹人比喻教育影響深遠", "獨木難支提醒大家團結合作"],
        "6": ["移花接木與改頭換面意思相近", "十年樹木百年樹人勉勵勤學"]
      },
      "tag": "radical_wood",
      "sprite": "assets/district_sprites/mat_grass.webp",
      "barterBuyCoins": 26,
      "encyclopediaConcept": "木部常代表樹木、植物或木製器物，例如林、森、松、桌。"
    },
    {
      "id": "prod_idiom_scroll",
      "name": "成語卷軸",
      "tier": 2,
      "typingPrompt": "",
      "tag": "tier2_zh_product",
      "sprite": "assets/district_sprites/prod_wool.webp",
      "barterBuyCoins": 155,
      "encyclopediaConcept": "集齊不同部首並完成成語工坊運作後產出的二階進階卷軸！"
    }
  ],
  "buildings": [
    {
      "id": "bld_rad_water",
      "name": "水部字攤",
      "tier": 1,
      "branch": "core",
      "maxLevel": 5,
      "costMaterials": { "mat_rad_water": 2 },
      "tags": ["radical_water"],
      "sprite": "assets/district_sprites/bld_spring_well.webp",
      "desc": "基礎水部（氵）攤位，獨立穩定產稅，提供造字工坊「水部」原料。",
      "rules": [],
      "activeOutput": { "coinsPerCycle": 7, "prosperityScore": 14, "producesMaterial": null }
    },
    {
      "id": "bld_rad_wood",
      "name": "木部字攤",
      "tier": 1,
      "branch": "core",
      "maxLevel": 5,
      "costMaterials": { "mat_rad_wood": 2 },
      "tags": ["radical_wood"],
      "sprite": "assets/district_sprites/bld_meadow.webp",
      "desc": "基礎木部攤位，獨立穩定產稅，提供造字工坊「木部」原料。",
      "rules": [],
      "activeOutput": { "coinsPerCycle": 7, "prosperityScore": 14, "producesMaterial": null }
    },
    {
      "id": "bld_idiom_studio",
      "name": "水木造字工坊",
      "tier": 2,
      "branch": "radical_branch",
      "branchName": "✍️ 部首造字支線",
      "maxLevel": 5,
      "requiresUnlocked": ["bld_rad_water", "bld_rad_wood"],
      "costMaterials": { "mat_rad_water": 2, "mat_rad_wood": 2 },
      "tags": ["idiom_hub"],
      "sprite": "assets/district_sprites/bld_library.webp",
      "desc": "九宮格內集齊「水部攤」與「木部攤」即可運作，每回合產出「成語卷軸」！",
      "rules": [
        {
          "type": "RECIPE",
          "recipe": { "radical_water": 1, "radical_wood": 1 },
          "neighborhood": "8",
          "icon": "✍️",
          "failMessage": "周圍需要同時緊鄰「水部攤（氵）」與「木部攤（木）」才能合字成語！"
        }
      ],
      "activeOutput": {
        "coinsPerCycle": 18,
        "prosperityScore": 40,
        "producesMaterial": { "id": "prod_idiom_scroll", "amount": 1 }
      }
    }
  ]
}
```

### 設計防卡關與零教師介入黃金守則
1. **`tagLabels` 必填**：任何會出現在 `RECIPE` 或 `SEQUENCE` 的英文標籤（如 `"subj"`, `"producer"`），都務必填上國小生看得懂的中文名稱，系統會自動套用於白話錯誤氣泡。
2. **一階（`tier: 1`）必須零規則（`rules: []`）**：讓新手第一回合就能穩定運作並產出 `1×` 基礎稅收，絕不卡關。
3. **年段打字句庫（`promptsByGrade`）**：每個 `tier: 1` 原料請提供 `"3"`、`"4"`、`"5"`、`"6"` 四個年段的短句陣列，系統會自動依學生年級抽題並套用適齡限時倍率（`getGradeTimeScale`）。
4. **三階終極地標（`tier: 3`）**：務必加上 `"maxPerDistrict": 1`，以 `requiresUnlocked` 指定至少兩條不同支線的二階工坊，並綁定 `unlockCosmeticId` 與 `unlockTitleId` 作為榮譽里程碑。

---

## 4. 三大通用規則引擎（`rules` 陣列寫法與鄰接範圍差異）

每棟建築的 `"rules"` 都是陣列，所有條件**同時滿足**才會亮起運作（系統採用「同步波次擴張＋單調剪枝收斂」，停擺中的工坊與未開墾迷霧地塊不會提供正向標籤；而負向 `FORBIDS` 禁令與負向預算恆計入所有已放置建築以杜絕作弊）。

> **重要幾何範圍提醒（設計題目時請留意）**：
> - `ADJACENCY` / `TERRAIN_OR_ADJACENT` / `RECIPE`：支援 `"neighborhood": "8"`（九宮格八向，含斜角，預設）或 `"4"`（上下左右四向）。
> - `SEQUENCE`：該序列本身必須「橫向連續（左→右）」或「縱向連續（上→下）」，而規則建築只需**八向緊鄰（九宮格，含斜角）**該條序列中的任一格即可啟動！
> - `BALANCE`（`NETWORK_SUM` 與 `CLUSTER_GEOMETRY`）：僅判定**上下左右四向相連（斜角不算連通！）**，讓管線連通與方磚共享邊的周長計算完全符合國小幾何直覺。

### 4.1 規則模組 A：相鄰與地形條件

#### (1) `ADJACENCY`（需要或禁止相鄰特定標籤）
```json
{
  "type": "ADJACENCY",
  "operator": "REQUIRES_MIN",
  "targetTag": "producer",
  "count": 2,
  "neighborhood": "8",
  "icon": "🌿",
  "failMessage": "周圍需要至少 2 格「青青草地（生產者）」喔！"
}
```
- `operator`：`"REQUIRES_MIN"`（至少 `count` 格）或 `"FORBIDS"`（周圍絕不可有，如 `"targetTag": "polluter"`）。

#### (2) `TERRAIN`（限定自身地形）
```json
{
  "type": "TERRAIN",
  "operator": "REQUIRES",
  "terrains": ["highland", "coast"],
  "icon": "⛰️",
  "failMessage": "必須建在高地或海岸地形上！"
}
```

#### (3) `TERRAIN_OR_ADJACENT`（符合指定地形「或」緊鄰指定標籤）
```json
{
  "type": "TERRAIN_OR_ADJACENT",
  "terrains": ["coast"],
  "targetTag": "river",
  "neighborhood": "8",
  "icon": "⚓",
  "failMessage": "需建在海岸上，或緊鄰水道旁才能靠船！"
}
```

---

### 4.2 規則模組 B：配方合成與序列條件

#### (1) `RECIPE`（九宮格或四向內集齊多種標籤，不限順序）
```json
{
  "type": "RECIPE",
  "recipe": { "subj": 1, "verb": 1, "obj": 1 },
  "neighborhood": "8",
  "icon": "📖",
  "failMessage": "周圍需要同時集齊主詞、動詞與受詞三種句型元件攤位！"
}
```

#### (2) `SEQUENCE`（橫向左→右，或縱向上→下依序連續排列）
```json
{
  "type": "SEQUENCE",
  "order": ["subj", "verb", "obj"],
  "icon": "🔤",
  "failMessage": "周圍必須有連續排好的「主詞 → 動詞 → 受詞」商店街！"
}
```

---

### 4.3 規則模組 C：數值流向與配平條件（`BALANCE`）

配合建築身上的 `"metrics": { "flowValue": 0.5, "budget": -1 }` 使用，支援三種數學與社會科配平模式：

#### (1) `NETWORK_SUM`（四向連通管線數值總和恰好等於目標）
```json
{
  "type": "BALANCE",
  "mode": "NETWORK_SUM",
  "includeTags": ["frac_pipe"],
  "metricKey": "flowValue",
  "targetSum": 1.0,
  "tolerance": 0.015,
  "icon": "💧",
  "failMessage": "上下左右連通的水管分數總流量必須恰好等於 1.0（例如 1/2 + 1/4 + 1/4）！"
}
```

#### (2) `CLUSTER_GEOMETRY`（四向相鄰方塊連通區塊之面積與周長最優化）
```json
{
  "type": "BALANCE",
  "mode": "CLUSTER_GEOMETRY",
  "targetTag": "geo_tile",
  "unitSide": 2,
  "targetArea": 16,
  "exactArea": true,
  "maxPerimeter": 16,
  "icon": "📐",
  "failMessage": "上下左右相連的單位方磚必須排成面積 16、周長 ≤ 16 的緊湊 2×2 正方形！"
}
```

#### (3) `DISTRICT_SUM_MIN`（全分鎮市政預算或總能量收支平衡）
```json
{
  "type": "BALANCE",
  "mode": "DISTRICT_SUM_MIN",
  "metricKey": "budget",
  "minSum": 0,
  "icon": "⚖️",
  "failMessage": "全分鎮市政預算必須維持收支平衡（總值 ≥ 0）！"
}
```

---

## 5. 新增一個自訂分鎮的 4 個部署步驟

### 步驟 1：放入設定檔
將撰寫好的 JSON 存為 `js/districts/zh_radicals_v1.json`（建議先確認沒有多餘逗號或註解）。

### 步驟 2：於 `js/town_economy.js` 註冊分鎮順序與開局 2 棟建築
在 `DISTRICT_ORDER` 加入新 ID：
```js
export const DISTRICT_ORDER = [
  "science_ecosystem_v1",
  "english_harbor_v1",
  "math_geometry_v1",
  "zh_radicals_v1",
];
```
在 `buildStarterPlacedMap` 補上開局 2 棟一階建築（座標須在 `initialUnlocked` 內且不可為 `"river"`）：
```js
  if (id === "zh_radicals_v1") {
    return {
      "3,2": { buildingId: "bld_rad_water", level: 1 },
      "3,3": { buildingId: "bld_rad_wood", level: 1 },
    };
  }
```

### 步驟 3：於 `sw.js` 加入離線預快取並升級版本號
將 `CACHE_NAME` 數字 `+1`，並把新 JSON 路徑加進 `PRECACHE_URLS`：
```js
const PRECACHE_URLS = [
  // ...既有項目...
  "./js/districts/zh_radicals_v1.json",
];
```

### 步驟 4：（選用）設定專屬榮譽飾品與稱號
在 `js/town_economy.js` 的 `HONOR_COSMETICS`（可填 `wardrobeUnlockId` 讓學生零測驗免費獲得對應衣櫥頭飾）與 `TITLES_CATALOG` 註冊對應 ID，即可自動納入全圖鑑與小鎮名片！

---

## 6. 重構演進路線摘要（Phase 1–4 參考）

- **Phase 1**：經濟解耦、打字結算觸發稅收、每日黃金時段與防卡關機制（搬遷／以物易物／建築師提示）。
- **Phase 2**：`RuleEvaluator`（`ADJACENCY` / `RECIPE` / `SEQUENCE`）、科技樹藍圖、迷霧土地擴張與示範分鎮 JSON。
- **Phase 3**：建築升星（Lv.1–5）、繁榮度、功能建築 Buff、委託／商船／季節特效、全圖鑑、稱號與小鎮名片。
- **Phase 4**：多主題分鎮世界地圖切換、`BALANCE` 配平規則引擎、舊題庫隔離至知識競技場，以及本教師自訂文件。
