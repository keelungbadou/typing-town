# 已從「國中會考複習網」複製的系統資產與參考程式碼

來源專案：`c:\My_Project\國中會考複習網`（未更動來源專案任何檔案）  
目的專案：`c:\My_Project\紙雕小鎮-打字遊戲`

## 1. 可直接使用的核心引擎與素材（保持原路徑結構）

| 路徑 | 檔案數 | 用途 |
| --- | ---: | --- |
| `papercraft_plaza.js` | 1 | 3D 日式色鉛筆手作紙雕小鎮主引擎 + 紙娃娃圖層/關節點組裝器 + 換裝衣櫥彈窗 |
| `vendor/papercraft/` | 4 | `paper-life.js`, `paper-motion.js`, `paperkit-2d.js`, `paperkit-3d.js` |
| `vendor/three/` | 3 | `three.module.js`, `three.core.js`, `LICENSE` |
| `assets/paper_doll/` | 18 | 紙娃娃執行期透明水彩圖集（`faces_*`, `hairs*`, `outfits*`, `legs*`, `hats*`, `props*`, `hands`, `neck`，約 4.96 MB） |
| `assets/pets/` | 44 | 伴讀書靈蛋、5 科 2×2 進化精靈圖（25 張 PNG）與 6 位真人伴讀 12×4 動態圖（18 張 WebP，約 29.49 MB） |

> 未複製 `assets/paper_models/`（約 33.5 MB）：程式執行期未引用，為原始 2K 分鏡素描母稿；如後續需要手動改圖再另行複製即可。

## 2. 抽離的整合參考片段（`reference/extracted/`）

由原 `index.html`、`app.js`、`styles.css` 原封抽離，方便後續改接到打字遊戲架構：

- **排行榜紙雕小鎮系統**
  - `leaderboard_plaza_markup.html`（含 `importmap`、`#tab-leaderboard` 區塊、script 引用）
  - `leaderboard_plaza_from_app.js`（`app.js` 第 7545–8329 行：排行榜載入、小鎮掛載與換裝回呼）
  - `leaderboard_plaza_styles.css`（`.lb-*`、`.plaza-*`、`.pdw-*`、`.paper-doll*` 等樣式與 `@keyframes lbDrawerIn`）
- **伴讀系統（書靈 + 真人伴讀 + 懸浮互動 + 對話抽屜）**
  - `companion_system_markup.html`（`#petHatchModal`、`#petEvoModal`、`#floatingPetDock`、`#companionChatDrawer`）
  - `companion_system_from_app.js`（`app.js` 第 2762–5232 行：`PET_CATALOG`、孵化進化工作室、懸浮夥伴、伴讀對話）
  - `companion_system_styles.css`（`.pet-*`、`.floating-pet-*`、`.companion-*`、`.comp-avatar*` 等樣式與動畫）
- **共用主題色票**
  - `theme_tokens.css`（`:root` 溫潤水彩紙張 CSS 變數）

## 3. 後端 API 參考檔（`reference/api/`）

置於 `reference/api/` 以避免在打字遊戲尚未接上後端前被誤部署：

- `reference/api/leaderboard.js`（排行榜、好友綁定與紙娃娃資料格式參考）
- `reference/api/ai/hint.js`（`companion_chat` 等 AI 互動模式參考）
- `reference/api/companion_personas.js`（抽離自 `api/_lib.js` 的 `COMPANION_AI_PERSONAS` 與 `getCompanionPromptSnippet`）

## 4. 串接注意事項

1. **`importmap`**：`papercraft_plaza.js` 內部使用 `import("three")` 與 `import("./vendor/papercraft/...")`，HTML `<head>` 需保留 `importmap`（可直接指向本地 `./vendor/three/three.module.js` 或 CDN `three@0.187.0`）。
2. **圖集路徑為根目錄相對路徑**：`papercraft_plaza.js` 內的 `WC_ATLAS_URLS` 使用 `/assets/paper_doll/...`（開頭有斜線），若以本機 HTTP 伺服器從專案根目錄提供服務即可直接讀取；若部署在子路徑需調整成相對路徑。
3. **全域 API 入口**：`papercraft_plaza.js` 掛載 `window.mountPapercraftMiiPlaza`、`window.preloadPapercraftPlaza`、`window.openPaperDollWardrobe`、`window.getActivePapercraftPlaza`、`window.PAPERCRAFT_WARDROBE`、`window.PAPERCRAFT_RANK_META`。
4. **移除會考專用耦合**：`reference/extracted/*.js` 仍參照原專案的 `state`、`currentUser`、`apiJson`、`SUBJECT_META`、`syncHistory` 等變數/函式，移植進打字遊戲時需改接打字遊戲的分數、金幣、本地存檔或後端 API。
