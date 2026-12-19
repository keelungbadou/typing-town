# 紙雕小鎮：打字物語 — AI Agent 自動部署指南（給老師）

- **GitHub 專案網址**：https://github.com/keelungbadou/typing-town

> **使用方式**：把本檔案（或專案網址 `https://github.com/keelungbadou/typing-town`）丟給你的 AI Coding Agent（例如 **Antigravity / Claude Code / Codex / Cursor**），並貼上這句話：
>
> 「請依照 `https://github.com/keelungbadou/typing-town` 裡的 `DEPLOY_FOR_TEACHERS.md`，幫我把這套紙雕小鎮打字遊戲部署到我自己的 GitHub + Vercel + Firebase。」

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
> - **絕對不要**把 `.env`、Firebase Service Account JSON、私密金鑰或密碼 commit 進 Git。
> - 確認 `.gitignore` 已排除 `*firebase-adminsdk*.json`、`.env*`。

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
| `AUTH_SECRET` | ✅ | 隨機長字串（可用 `openssl rand -hex 32` 產生） |
| `AGNES_API_KEYS` | 選填 | 多組金鑰用逗號分隔；**不填也能玩**（全走 300+ 句內建題庫） |
| `GEMINI_API_KEYS` | 選填 | Gemini 金鑰（選填備援） |

> 💡 **AI Agent 注意**：若透過 `vercel env add` 設定 `FIREBASE_SERVICE_ACCOUNT_JSON`，請從本機檔案讀取並以 stdin 傳入，**切勿把金鑰印在對話記錄或終端輸出中**。

---

### 階段 5：驗證部署成功
部署完成後，依序檢查：
1. `GET https://<你的網址>/api/version` → 回傳 `{ sha: "..." }`（畫面右下角顯示版本號）。
2. `GET https://<你的網址>/api/auth` → 回傳 `{ configured: true, ... }`。
3. 開啟 `https://<你的網址>/admin.html`：
   - 用 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 登入管理後台。
   - 按 **`⬆ 匯入 CSV 建帳號`** 上傳班級 OpenID CSV（支援自動從「班級」欄位或檔名如 `OpenID_八斗國小_3年_1班.csv` 解析班級；學生端自動隱藏真實姓名，只顯示班級座號與帳號）。
4. 開啟主頁 `https://<你的網址>/`：
   - 測試「試玩」模式是否能直接進入小鎮（不連 AI、本機分暱稱存檔）。
   - 測試用剛匯入的學生帳號登入並進入商店練習打字。
   - （選填）進右上角選單 **`🏠 佈置`** 確認預設小鎮畫面正常。

---

### 常見調整位置（給老師客製化）
- **修改各店店長名稱／台詞／練習句庫／商品價格**：編輯 `js/town_data.js`
- **修改 5 塊農田座標／成長秒數與打字加成 %**：編輯 `js/town_data.js`（`FARM_PLOT_COORDS` 與 `typingBoostPct`）
- **修改吉古拉驅趕咒語**：編輯 `js/town_data.js`（`GODZILLA_CHANTS`）
- **修改不雅字詞過濾清單**：編輯 `js/profanity_filter.js`
- **修改後每次 push 到 `main`，Vercel 會自動重新部署；瀏覽器若看到舊畫面請點選單的 `🔄 刷新快取`。**
