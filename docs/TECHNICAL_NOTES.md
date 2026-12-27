# 《紙雕小鎮：打字物語》技術手冊（效能調校與來源資產對照）

> 本文件整併原 `PERFORMANCE_GRAPHICS_PLAYBOOK.md`（Three.js / WebGL 效能與畫質最佳化實戰手冊）與 `README_COPIED_SYSTEMS.md`（自「國中會考複習網」複製之系統資產與參考程式碼對照）。

---

# 第一部：Three.js / WebGL 效能與畫質最佳化實戰手冊

> 整理自《紙雕小鎮：打字物語》在學校內顯電腦、AMD 顯卡、Chromebook、iPad（Safari/Metal）與 Android 手機上實際調校、踩坑並驗證過的做法，方便直接套用到 **國中會考複習網** 或其他類似 Three.js / PWA 專案。

## 一、畫質分級架構（3 檔 Profile + 雲端預設）

建議統一分成 `smooth`（流暢）、`standard`（標準）、`high`（高畫質）三檔，並支援管理員從雲端儲存各檔預設（例如本專案的 `settings.perfProfiles[tier]`）與本機覆寫（`localStorage`）：

| 參數 | 流暢 `smooth` | 標準 `standard` | 高畫質 `high` | 備註 |
|---|---|---|---|---|
| **PaperPost 後製** | 關（直出） | 關（直出） | **開** | 影響 FPS 最大 |
| **DPR 上限** | `0.85`（行動裝置更低） | `1.0` | 最高 `2.0` | 避免高分螢幕像素爆量 |
| **即時陰影 / 角色陰影** | 關 / 關 | 開 / **關** | 開 / 開 | 角色 `castShadow` 很吃 draw |
| **陰影貼圖 `mapSize`** | — | `512` | `2048` | 可調 `512–2048` |
| **陰影更新間隔 `shadowStep`** | — | `240` 幀 | `15–30` 幀 | 靜態場景不需每幀重算 |
| **單面紙卡優化 `cardPerfMode`** | 開 | 開 | 關 | 可省約一半 draw call |
| **各向異性過濾 `anisotropy`** | `4x` | `8x`（行動 `2x`） | `16x` | 防地面／貼圖斜視閃爍 |
| **預設曝光 `exposure`** | `0.70` | `0.70` | `0.70` | 直出與後製須一致 |
| **MSAA `samples`** | — | — | 桌面 `4x` / 行動 `0` | 僅 `PaperPost` 有效 |
| **景深 `maxBlur`** | — | — | 桌面 `2.2` / 行動 `1.4` | 僅 `PaperPost` 有效 |
| **AO 環境遮蔽 `ao`** | — | — | 桌面 `0.28` / 行動 `0` | 僅 `PaperPost` 有效 |
| **紙邊白邊 `edgeLine`** | — | — | `0.55` | 僅 `PaperPost` 有效 |
| **銳化 `sharpen` (RCAS)** | — | — | `0.32` | 僅 `PaperPost` 有效 |
| **後製採樣 `taps`** | — | — | `5` | 僅 `PaperPost` 有效 |
| **顆粒 / 色散 / 暗角 / 霧氣** | 0 | 0 | `0.008 / 0.25 / 0.04 / 0.12` | 僅 `PaperPost` 有效 |

### 覆寫優先順序
1. 管理員本機微調（`tt_admin_perf_cfg` / `tt_admin_perf_tier`）
2. 雲端各檔預設（`settings.perfProfiles[tier]`）
3. 自動偵測快取（`tt_auto_perf_tier_v4`，14 天 TTL）
4. 程式內建預設值

## 二、用真實離屏 GPU 壓測取代顯卡名稱正則

### 為什麼不能用 GPU 名稱正則或簡單轉風車測速？
- **GPU 名稱 regex**（如比對 `Radeon RX`、`Intel`）永遠補不完，很容易把效能普通的 AMD/內顯誤判成 `high`。
- **純 3D 簡單物件測速**會被 60Hz VSync、Early-Z 遮擋剔除、以及 Chromium GPU IPC 批處理騙過去（在學校電腦曾測出失真的 `1000+ FPS` 或 `244 FPS`）。

### 實戰 3 階段離屏 Benchmark（可繞過 VSync 與 Early-Z）
1. **Stage 1 — 貼圖 Overdraw**：建立 `960×540` `HalfFloat`（WebGL1 回退 `UnsignedByte`）RenderTarget，用 **18 層** `transparent: true, depthWrite: false, depthTest: false` 全螢幕面片採樣程序產生的 `512×512` 雜訊貼圖（強迫打滿像素與貼圖快取頻寬，廢掉 Early-Z）。
2. **Stage 2 — 模擬後製頻寬**：輸出到另一個**完整 `960×540`** `HalfFloat` RT，跑 **12-tap** 採樣 pass。
   - **坑點**：GLSL 迴圈裡不要寫 `i % 4`（WebGL1 會編譯失敗），改寫 `mod(float(i), 4.0)`。
   - **坑點**：千萬別把 12-tap 直接畫進 `4×4` 小目標（只測到 16 px 會得到假高分），一定要先完整畫完 `960×540`。
3. **Stage 3 — 硬體同步 `readPixels()`**：把 `rtPost` 縮拷到 `4×4` `UnsignedByte` RT，執行 `gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, syncBuf)`，強制 CPU 等待 GPU 真正算完。
4. **計時與分級**：
   - 先暖機 **2 幀**，再測 **8 幀**並去掉最大／最小值取平均（`trimmed`）。
   - `effFps >= 90` → `high`；`24–89` → `standard`；`< 24` → `smooth`（軟體渲染 `swiftshader/llvmpipe` 或窄螢幕直接 `smooth`）。
   - 結果快取 **14 天**；**已快取的裝置開機直接跳過阻塞等待**。
   - 保留**局內安全網**：`high` 進場後若連續掉到 `< 38 FPS`，自動降回 `standard`（並同步重建角色材質）。

## 三、直出模式與後製管線（`PaperPost`）關鍵避坑

### 1. 關掉 `PaperPost` 後整個畫面變白／曝光無效
- **原因**：建構 `PaperPost` 時會關閉或覆寫 renderer tone mapping，如果 `applySmoothLook()` 沒有在 `postRef` 為空或關閉時恢復，畫面會直接線性爆白，且曝光滑桿無效。
- **解法**：在 `applySmoothLook()` 中判斷 `useDirect = !postRef || customPostEnabled === false || (customPostEnabled !== true && autoSmoothMode)`，直出時強制恢復：
  - `renderer.toneMapping = THREE.ACESFilmicToneMapping`
  - `renderer.toneMappingExposure = customExposure`（預設 `0.70`）

### 2. iPad（Safari / Metal）與 Chromebook「只有角色變白」
- **根因**：
  1. 在 `onBeforeCompile` 裡寫了 3 參數 `texture2D(map, vMapUv, 0.0)` 與 `pow()`，在 Metal / 部分 ChromeOS 驅動會出錯變白。
  2. 從 `high` 自動降級到 `standard` 時，角色材質仍殘留 `PaperPost` 專用的 `gl_FragColor.a = 0.25` 標記，導致 alpha / 混合異常。
- **解法（已實機確認修復）**：
  1. 直出模式**完整保留 Three.js 原生 `#include <map_fragment>`**（僅在 `PaperPost` 啟用時才套 `-0.5` mip bias）。
  2. 移除 `pow()`，改用**純乘法**色彩／對比增強。
  3. 材質明確加上 `toneMapped: true`，建立貼圖前檢查 `img && img.naturalWidth > 0`。
  4. **每次切換 `PaperPost` 開關或觸發自動降級時**，都要呼叫 `rebuildDollMaterialsForMode(usePost)` 更新 shader 並切換 `customProgramCacheKey`（例如 `...sharp-v6` / `...vivid-v3`）觸發重編譯。

### 3. 直出模式貼圖有閃爍感（Shimmery）
- 開啟 WebGL 硬體反鋸齒 `antialias: true`。
- 提高地面／斜視貼圖 `anisotropy`（`standard=8x`、`high=16x`、`smooth=4x`，行動裝置可降 `2x`）。
- **移除直出模式的負 mip bias（`-0.5`）**，避免沒有後製平滑時產生高頻閃爍。

### 4. 銳化升級為 AMD FSR 1 RCAS（零額外開銷、不長白暈）
```glsl
if ( c < 0.6 && uSharpen > 0.0 ) {
  vec3 b = max( texture2D( tSharp, vUv + vec2( 0.0, -texel.y ) ).rgb, vec3( 0.0 ) );
  vec3 d = max( texture2D( tSharp, vUv + vec2( -texel.x, 0.0 ) ).rgb, vec3( 0.0 ) );
  vec3 e = max( col, vec3( 0.0 ) );
  vec3 f = max( texture2D( tSharp, vUv + vec2( texel.x, 0.0 ) ).rgb, vec3( 0.0 ) );
  vec3 h = max( texture2D( tSharp, vUv + vec2( 0.0, texel.y ) ).rgb, vec3( 0.0 ) );
  vec3 mnRGB = min( min( min( d, e ), min( f, b ) ), h );
  vec3 mxRGB = max( max( max( d, e ), max( f, b ) ), h );
  vec3 hitMin = min( mnRGB, e ) / ( 4.0 * mxRGB + 1e-4 );
  // 注意：必須用 min(..., -1e-4) 確保分母恆負（純白時若寫 +1e-4 會反號！）
  vec3 hitMax = ( 1.0 - max( mxRGB, e ) ) / min( 4.0 * mnRGB - 4.0, -1e-4 );
  vec3 lobeRGB = max( -hitMin, hitMax );
  float lobeBase = max( -0.1875, min( max( lobeRGB.r, max( lobeRGB.g, lobeRGB.b ) ), 0.0 ) );
  // 注意：最終 lobe 必須鉗在 >= -0.215，否則 uSharpen=2.0 時分母 4*lobe+1 會轉負爆炸！
  float lobe = clamp( lobeBase * ( 0.65 * clamp( uSharpen, 0.0, 2.0 ) ), -0.215, 0.0 ) * ( 1.0 - c / 0.6 );
  col = clamp( ( lobe * ( b + d + f + h ) + e ) / max( 4.0 * lobe + 1.0, 0.14 ), 0.0, 1.0 );
}
```
- 已驗證邊界：純白 `1.000`、純黑 `0.000`、尖峰 `1.000`（無過衝光暈）、中間調 `0.6` 隨滑桿 `0.32 → 1.0 → 2.0` 平滑增強 `0.603 → 0.610 → 0.624`。
- 角色區域（`isChar`）微銳化亦跟隨 `uSharpen` 縮放（`clamp(uSharpen * 1.5, 0.0, 0.72)`），拉到 `0` 可完全關閉。

### 5. DLSS / FSR 適用性評估
| 技術 | 瀏覽器支援 | 建議 |
|---|---|---|
| **DLSS** | ❌ 不行 | 綁定 RTX Tensor Core 與原生 SDK，WebGL 無法呼叫 |
| **FSR 2 / 3** | ⚠️ 極難 | 需 motion vectors / jitter / 歷史緩衝，弱顯卡反而更卡 |
| **FSR 1 (EASU)** | ✅ 可行 | 直出模式為了跑 FSR 1 多加 `RenderTarget` 頻寬常抵消降 DPR 的省效能；**直接降 DPR + 各向異性過濾**更划算 |
| **FSR 1 (RCAS)** | ✅ 推薦 | **僅在已開 `PaperPost` 時套用**，幾乎零額外成本 |

## 四、即時效能微調面板避坑

1. **Diff-gate 更新**：只在真正改到該屬性時才更新對應 GPU 狀態（勿在拖滑桿時跑 `scene.traverse()`、`tex.needsUpdate = true` 或 `renderer.setSize()`）。
2. **Coalesced `rAF` + Debounced 儲存**：拖動時每個 `requestAnimationFrame` 只送出變動欄位，寫入 `localStorage` debounce `220ms`。
3. **不要在 WebGL canvas 上疊 `backdrop-filter: blur()`**：即時模糊動態 3D 畫面會讓面板開著時掉幀嚴重。
4. **`PaperPost` 關閉時自動反灰後製選項**：停用 AO、景深模糊、紙邊白邊、RCAS 銳化、採樣 Taps、MSAA，維持曝光與各向異性過濾可調。
5. **單一浮動面板互斥**：開啟面板時呼叫 `closeAllFloatingPanels(except)`（並支援 `Escape` 關閉）。

## 五、載入速度優化清單（零畫質損失）

- **Service Worker 分層快取（`sw.js`）**：`/api/*` 一律走網路；`/assets/`、`/vendor/three/` 與圖片／字型採獨立 `STATIC_CACHE` cache-first；HTML 採 network-first；JS/CSS/JSON 採 stale-while-revalidate，每次改版升 `CACHE_NAME`。
- **解開開機瀑布流**：不要在 `mountTown()` 之前 `await` 非必要請求；已有快取的裝置跳過 900ms GPU 測速；`<head>` 加上 `preload` / `modulepreload`。
- **Google Fonts 瘦身**：刪掉未用字重，必加 `&display=swap`。

## 六、貼圖瘦身與「放大邊緣白點」修復（實測數據）

- **貼圖壓縮實測**：已是有損 WebP（q88–q90）無損重存反而膨脹 2.7×～3.6×；真正有效的是：
  1. 只將 `2048×2048` 縮成 `1024×1024`（`q88 method=6`）：8 張紙娃娃 `faces_*` / `hairs*` 由 **3.53 MB → 1.06 MB（-70.0%）**，顯存省 **96 MB**。
  2. 使用中 PNG 轉 WebP（原尺寸）：9 張 NPC 精靈圖由 **4.00 MB → 0.56 MB（-86.1%）**。
  3. 18 張紙娃娃貼圖總體積由 **4.73 MB → 2.02 MB（-57%）**。
- **去白邊（color bleed / defringe）雙軌策略**：
  - 髮型貼圖（跳過中位數亮度 `>= 180` 的白／銀髮格）：清除被線稿包圍的純白殘塊 + 2 輪除反鋸齒淡白邊 + **5 輪鄰域擴色**。
  - 其他部件：不刪不透明純白區塊（保留白衣／白襪／眼白／翅膀），僅清半透明淡白雜暈（`alpha < 150`）+ **5 輪鄰域擴色**。
  - 清理後同步更新貼圖 `?v=...` 與 `sw.js` `CACHE_NAME`。

## 七、其他效能地雷與套用檢核表

- **檢查主迴圈 `isPaused` 條件**：曾因誤含 `|| isVisiting`，導致參觀他人小鎮變成 6 FPS。
- **背景動物／NPC**：利用既有網格區域漫遊（零額外 draw call），並設到達半徑與卡住超時避免邊緣抖動。
- [ ] 建立 `smooth` / `standard` / `high` 三檔預設（曝光一致 `0.70`）
- [ ] 3 階段離屏 GPU 壓測（`960×540` Overdraw + `HalfFloat` Post + `4×4` `readPixels`），快取 14 天
- [ ] `applySmoothLook()` 關後製切回 `ACESFilmicToneMapping`，切換模式重建角色材質
- [ ] `onBeforeCompile` 移除 `pow()` 與 3-arg `texture2D`，`PaperPost` 銳化改用鉗制安全 RCAS
- [ ] 調校面板 diff-gate + `rAF` 合併 + 移除 `backdrop-filter: blur()`
- [ ] `sw.js` 分層快取與開機瀑布流解綁
- [ ] 盤點大於 `1024×1024` 貼圖與大型 PNG，跑 `color bleed / defringe` 並更新 `?v=`

---

# 第二部：來源專案資產與參考程式碼對照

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

> 未複製 `assets/paper_models/`（約 33.5 MB）：程式執行期未引用，為原始 2K 分鏡素描母稿。

## 2. 抽離的整合參考片段（`reference/extracted/`）

- **排行榜紙雕小鎮系統**：`leaderboard_plaza_markup.html`、`leaderboard_plaza_from_app.js`、`leaderboard_plaza_styles.css`
- **伴讀系統（書靈 + 真人伴讀 + 懸浮互動 + 對話抽屜）**：`companion_system_markup.html`、`companion_system_from_app.js`、`companion_system_styles.css`
- **共用主題色票**：`theme_tokens.css`（`:root` 溫潤水彩紙張 CSS 變數）

## 3. 後端 API 參考檔（`reference/api/`）

置於 `reference/api/` 以避免在打字遊戲尚未接上後端前被誤部署：`leaderboard.js`、`ai/hint.js`、`companion_personas.js`。

## 4. 串接注意事項

1. **`importmap`**：HTML `<head>` 需保留 `importmap` 指向 `./vendor/three/three.module.js` 或 CDN。
2. **圖集路徑**：`papercraft_plaza.js` 內的 `WC_ATLAS_URLS` 使用 `/assets/paper_doll/...`，若部署於子路徑需改為相對路徑。
3. **全域 API 入口**：`window.mountPapercraftMiiPlaza`、`window.preloadPapercraftPlaza`、`window.openPaperDollWardrobe`、`window.getActivePapercraftPlaza`、`window.PAPERCRAFT_WARDROBE`、`window.PAPERCRAFT_RANK_META`。
4. **移除會考專用耦合**：`reference/extracted/*.js` 仍參照原專案的 `state`、`currentUser`、`apiJson`、`SUBJECT_META`、`syncHistory` 等，移植時需改接打字遊戲架構。
