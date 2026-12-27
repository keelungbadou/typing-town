# 紙雕小鎮：打字物語 — AI Agent 自動部署指南（給老師）

- **GitHub 專案網址**：https://github.com/keelungbadou/typing-town
- **目前參考版本**：`v324`（快取名稱 `typing-town-app-v324`）

> **使用方式**：把本檔案（或專案網址 `https://github.com/keelungbadou/typing-town`）丟給你的 AI Coding Agent（例如 **Antigravity / Claude Code / Codex / Cursor**），並貼上這句話：
>
> 「請依照 `https://github.com/keelungbadou/typing-town` 裡的 `docs/DEPLOY_FOR_TEACHERS.md`，幫我把這套紙雕小鎮打字遊戲部署到我自己的 GitHub + Vercel + Firebase。」

---

## 給 AI Agent 的執行流程

### 階段 0：確認老師想要的模式
先問老師要哪一種：
1. **完整雲端版（推薦）**：學生帳號審核／CSV 匯入、排行榜、郵局寄信、跨裝置存檔、選配 AI 自由對話。
2. **極簡免資料庫版（零設定）**：不接 Firebase 與 AI，全班用「試玩模式（`localStorage`）」離線練習。只要把這個 Repo 部署到 Vercel 或 GitHub Pages 即可結束。

---

### 階段 1：檢查環境工具
依序確認是否可用（不可用則引導老師安裝或改用網頁操作）：
- `git --version`
- `gh --version`（確認已登入老師自己的 GitHub 帳號）
- `vercel --version`（或使用 Vercel 網頁連結 GitHub Repo 自動部署）

> ⚠️ **安全原則**：
> - **絕對不要**把 `.env`、Firebase Service Account JSON、私密金鑰、密碼、**學生 CSV 名單或 JSON 備份檔** commit 進 Git。
> - 確認 `.gitignore` 已排除 `*firebase-adminsdk*.json`、`.env*`、`/*.csv` 與 `/*.json`（保留 `!database.rules.json`、`!vercel.json`、`!package.json`、`!package-lock.json`）。

---

### 階段 2：建立老師自己的 GitHub Repo
- 若老師是從 Template / Fork 取得，確認 remote 指向老師自己的 GitHub Repo。
- 若從 zip 解壓，幫老師初始化 Git 並推送到老師新建的 Repo（分支 `main`）。

---

### 階段 3：建立老師自己的 Firebase Realtime Database（免綁卡 Spark 方案）
請引導老師在瀏覽器完成以下 3 個點選（約 3 分鐘）：
1. 前往 [Firebase Console](https://console.firebase.google.com/) → **新增專案**（可關掉 Google Analytics）。
2. 左側選 **Build → Realtime Database → 建立資料庫**，地區選 **`asia-southeast1`（新加坡）**，安全性規則選 **鎖定模式**（本專案所有讀寫皆經由 Vercel 後端 Admin SDK，不對前端直接開放）。
   - 複製資料庫網址 → 記為 **`FIREBASE_RTDB_URL`**（格式如 `https://xxx-default-rtdb.asia-southeast1.firebasedatabase.app`）。
3. 右上齒輪 → **專案設定 → 服務帳戶 → 產生新的私密金鑰**（下載 `.json` 檔）。
   - 完整 JSON 內容 → 記為 **`FIREBASE_SERVICE_ACCOUNT_JSON`**。

---

### 階段 4：設定 Vercel 環境變數並部署
將專案匯入老師的 Vercel 帳號（連結 GitHub `main` 分支自動部署），並設定以下環境變數（Production + Preview）：

| 環境變數名稱 | 必填 | 說明 |
| :--- | :---: | :--- |
| `FIREBASE_RTDB_URL` | ✅ | Firebase Realtime Database 網址（不含結尾 `/`） |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | ✅ | 整份服務帳戶私密金鑰 JSON（單行字串） |
| `ADMIN_USERNAME` | ✅ | 管理員登入帳號（預設 `admin`） |
| `ADMIN_PASSWORD` | ✅ | 管理員登入密碼（請設定強密碼） |
| `AUTH_SECRET` | ✅ | 隨機長字串（可用 `openssl rand -hex 32` 產生）；正式環境未設定會拒絕登入 |
| `AGNES_API_KEYS` | 選填 | **優先使用**的 AI 金鑰（多組用逗號或空白分隔，格式 `sk-...`）；**不填也能玩**（自動改走內建題庫與本地劇場解析） |
| `GEMINI_API_KEYS` | 選填 | Gemini 備援金鑰（多組逗號分隔；亦相容單數 `GEMINI_API_KEY`），當 Agnes 未設定或額度用盡時自動接手 |
| `GEMINI_MODEL` | 選填 | 覆寫 Gemini 模型名稱（預設 `gemini-flash-lite-latest`） |

> 💡 **AI Agent 注意**：若透過 `vercel env add` 設定 `FIREBASE_SERVICE_ACCOUNT_JSON`，請從本機檔案讀取並以 stdin 傳入，**切勿把金鑰印在對話記錄或終端輸出中**。

---

### 階段 5：驗證部署成功與開班設定
部署完成後，依序檢查：
1. `GET https://<你的網址>/api/version` → 回傳 `{ sha: "..." }`（版本號與 FPS **僅管理員**登入後在畫面右下角顯示）。
2. `GET https://<你的網址>/api/auth` → 回傳 `{ configured: true, ... }`。
3. 開啟 `https://<你的網址>/admin.html`（用 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 登入管理後台）：
   - **匯入帳號（`⬆ 匯入 CSV 建帳號`）**：
     - 可先按「下載 CSV 範本」，格式為 **`帳號,密碼,班級,座號`**（班級填數字如 `301`、座號補兩碼如 `01`）；亦相容各縣市 OpenID CSV（自動由「班級」欄或檔名 `OpenID_學校_3年_1班.csv` 解析班級）。
     - 支援「**允許覆蓋更新既有帳號**」與逐列密碼；前端自動**每批 40 人分批送出**（後端上限 **1000 人**），全校匯入不會逾時。
     - 學生端自動隱藏真實姓名與帳號，僅顯示「`班級 座號 · 暱稱`」（未設暱稱顯示班級座號）；學生可在右上角選單 **`⚙️ 個人設定（暱稱／密碼）`** 自行修改。
   - **帳號顯示控制與管理選單**：
     - 每個帳號可勾選／取消「**顯示**」（取消勾選即不列入排行榜、不出現在車站／郵局名單、一般學生不可參觀，但該帳號仍可正常登入遊玩）。
     - `+100🪙 金幣`、`🚫 拒絕／停用`、`🔑 重設密碼`、`🗑️ 刪除帳號` 已收納在右側 **`⋮`** 選單中。
   - **展開「🌐 課堂語言模式與班級沙盒設定」**（建議開班前先設定並按 **`💾 儲存課堂與沙盒設定`**）：
     - **課堂語言模式**：
       - **自由選擇**（預設）：學生可在對話框右上直接點 **`中 ⇄ EN`** 切換，英文享 **`×1.5` 金幣／XP** 與 **每日雙語首勝 `+20🪙`**。
       - **雙語輪替**：每間店第 3 句自動切英文（附中譯提示），建築收租與吉古拉隨機出英文。
       - **強制英文**：全鎮對話、收租、吉古拉鎖定英文模式（保留中譯提示）。
     - **班級沙盒隔離**（勾選「啟用班級沙盒隔離」）：
       - 提供 **`⚡ 一鍵按年級分組`**（如三～六年級各自獨立）、**`🏫 一鍵每班獨立`**，或點 **`＋ 新增群組`** 自由勾選任意班級組合。
       - 啟用後，排行榜、車站名單、郵局寄信、參觀小鎮皆由後端強制隔離（管理員永遠可見全部），且未分組班級可選「僅同班可見／未分組互通／全校可見」。
   - **備份與匯出**：
     - **`⬇ 匯出 CSV`**：含 `中文評分`、`英文評分`（班級正規化 70–95 分）。
     - **`💾 備份 JSON` / `📂 還原 JSON`**：完整備份與還原學生資料、密碼雜湊、背包、農田、佈置、信件與課堂／沙盒設定。
4. 開啟主頁 `https://<你的網址>/`：
   - 測試「**試玩**」模式是否能直接進入小鎮（不連 AI、本機依暱稱分別存檔，仍可看公開小鎮榜單）。
   - 測試學生帳號登入、對話框 **`中 ⇄ EN`** 切換與英文加成徽章、以及右上角選單 **`📊 我的打字成績`**（含雙語綜合評分）。
   - 確認左上角色卡下排為「**`📊 城鎮中心`**」與右側「**`✨ 增益 N`**」並排同一列；電腦滑鼠懸停或手機／平板點擊「`✨ 增益`」會展開結構化增益彈窗，滑鼠移過或長按 HUD 的 `🎫`（車票）與 `🔥`（連擊數）也會顯示說明彈窗。
   - 確認右側**排行榜抽屜**可上下捲動，下拉篩選（全部／年段／班級／自訂）切換時只先**預覽榜單**，按下 **`設定`** 後才同步更新主小鎮人物。
   - 確認切換主小鎮與三大知識城鎮時會正常播放**紙雕轉場動畫**（`assets/town_transitions/*.mp4`，已於 `sw.js` 排除攔截以避免 Safari/行動端 Byte-Range 問題）。
   - 進入「**紙雕大劇場**」載入任一示範劇本（如主打《女校長把飛碟當違規電鍋》），確認「後台準備區」與「旁白 HUD／對話泡泡」正常交替不重疊。
   - （選填）進右上角選單 **`🏠 佈置`** 確認預設小鎮畫面正常，且自己蓋的建築每 5 分鐘可打字收租；管理員帳號登入後可檢視三座預先滿建且 100% 符合規則的知識城鎮示範。

---

### 階段 6：幫老師自動整理 OpenID 學生名單（AI Agent 提示操作）
部署完成後，**主動詢問老師是否要協助批次建立學生帳號**；若老師需要，請依以下步驟引導老師：

1. **請老師準備兩份檔案並放進專案根目錄**（已由 `.gitignore` 排除 `/*.csv`，不會上傳至 GitHub）：
   - 從縣市 **OpenID 網站**匯出的各班學生 CSV（例如 `OpenID_學校_3年_1班.csv`、`OpenID_學校_3年_2班.csv`…，保留原檔名即可）。
   - 到後台 `⬆ 匯入 CSV 建帳號` 按 **「下載 CSV 範本」** 取得範本檔 `學生帳號匯入範本.csv`（或直接請 AI 依範本格式產生：`帳號,密碼,班級,座號`）。
   - 請老師指定要統一設定的**預設密碼**（例如全班統一密碼，或與帳號相同）。
2. **AI Agent 自動完成轉換與檢查**：
   - 自動掃描所有班級 OpenID CSV，對照範本欄位合併填入 **`帳號,密碼,班級,座號`**（帳號去空白轉小寫、班級由欄位或檔名轉成數字格式如 `301`、座號補零成兩碼如 `01`，**省略真實姓名與性別**以保護學生隱私）。
   - 輸出 **UTF-8 BOM + CRLF** 格式（可用 Excel 直接開啟）；若原範本檔被 Excel 開啟鎖定，則自動另存為 `學生帳號匯入_<起始班>-<結束班>.csv`。
   - 檢查空白列、缺座號、重複帳號與身分欄位，**切勿將學生個資、帳號或密碼印在對話或終端輸出中**，僅回報各班人數統計。
   - 若匯入總人數接近或超過 300 人，確認後台上限與分批機制正常（目前已支援每批 40 人、上限 **1000 人**）。
3. **引導老師完成最後匯入**：
   - 告訴老師整理好的檔案位置，請老師開啟 `admin.html` → **`⬆ 匯入 CSV 建帳號`** → 選擇該 CSV → 確認預覽筆數 → 按 **「確認批次建立（直接核准）」**。
   - 匯入完成後，提醒老師可順手展開 **「🌐 課堂語言模式與班級沙盒設定」** → 點 **「⚡ 一鍵按年級分組」**（或每班獨立／自訂群組）→ **「💾 儲存課堂與沙盒設定」**。

---

### 常見調整位置（給老師客製化）
- **修改各店店長名稱／台詞／練習句庫／商品價格**：編輯 `js/town_data.js`
- **修改英文專屬任務與任務獎勵**：編輯 `js/town_data.js`（`TOWN_QUESTS`，含 `en_rounds` 指標）
- **修改 5 塊農田座標／成長秒數與打字加成 %**：編輯 `js/town_data.js`（`FARM_PLOT_COORDS` 與 `typingBoostPct`）
- **修改建築收租金額／冷卻與中英文收租句**：編輯 `js/town_data.js`（`BUILDING_RENT_MAP`、`RENT_TYPING_SENTENCES`、`RENT_TYPING_SENTENCES_EN`）
- **修改吉古拉驅趕咒語（中／英）**：編輯 `js/town_data.js`（`GODZILLA_CHANTS`、`GODZILLA_CHANTS_EN`）
- **修改班級沙盒隔離規則與課堂模式預設值**：編輯 `api/_settings.js`
- **修改三大知識城鎮建築／規則／圖示**：編輯 `js/districts/*.json`、3D 模型 `js/district_models_3d.js` 與圖示 `assets/district_sprites/`
- **調整管理員三座滿建示範城鎮**：編輯 `js/admin_district_showcase.js`
- **修改紙雕大劇場示範劇本（7 篇）／角色與修辭**：編輯 `js/theater_data.js`
- **替換四城鎮切換過場動畫**：替換 `assets/town_transitions/` 下的 `.mp4` 與 `.webp` 封面並同步 `manifest.json`（`sw.js` 已排除 `.mp4` 快取攔截）
- **修改不雅字詞過濾清單**：編輯 `js/profanity_filter.js`
- **免費方案容量參考**：Firebase Spark 方案同時連線上限約 100（本專案透過 Vercel 後端 REST 存取而非前端長連線，單一時間 1～3 個班同時上課游刃有餘；啟用沙盒後，有登入／隔離時回應自動設為 `private, no-store`，避免快取跨班外洩）。
- **每次修改前端靜態檔建議同步遞增 `sw.js` 的 `CACHE_NAME`**；push 到 `main` 後 Vercel 會自動重新部署，瀏覽器若看到舊畫面請按 **`Ctrl + F5`** 或點選單的「更新遊戲」。
