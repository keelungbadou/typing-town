# 紙雕小鎮：打字物語（Typing Town）

![紙雕小鎮預覽](assets/town_bg.jpg)

專為**台灣國小三年級學生**設計的 **3D 紙雕小鎮中英雙語打字遊戲**。透過探索小鎮、與動物店長對話、種植作物、搭火車拜訪同學小鎮、郵局寄信與打敗小怪獸，把枯燥的注音／英文打字練習變成每天想回來的冒險世界。

## ✨ 功能特色

- **注音友善介面**：全站採用支援注音顯示的字型（可自由切換開關），降低三年級學生的閱讀門檻。
- **純淨 100% 鍵盤覆蓋題庫**：內建 **300+ 句台灣繁體中文**與 **130+ 句英文**練習句，完整涵蓋 **37 個注音符號 + 5 種聲調鍵（含 `ㄦ [-]`、`˙ [7]`）**。
- **先本地、後 AI 對話架構**：預設對話與練習句直接從本地題庫秒回（零延遲、零 API 費用）；學生輸入自訂自由句子時才會選配呼叫後端 AI。
- **真 3D 互動農田（5 塊自由順序開墾）**：走到哪塊買到哪塊，播種後在田裡直接打字加速作物成長並收成。
- **完整小鎮互動**：
  - 9 間特色商店與可愛動物店長（靠近時才現身，對話 3 句自動收尾）
  - **小鎮郵局**：同學互相寄信（內建不雅字過濾）
  - **小鎮車站**：買不同等級車票拜訪同學小鎮（純參觀模式）
  - **排行榜 & 外星飛碟彩蛋**：第 17 名以後的同學也可透過飛碟互動登場
  - **吉古拉劇場**：定時登場的打字保衛戰（含快轉與放棄機制）
  - **個人紀錄統計**：分中／英文記錄正確率、CPM、常錯字元
  - **佈置與衣櫥**：點擊即可換裝與布置小鎮廣場
- **雙模式支援**：
  - **試玩模式（免資料庫）**：使用瀏覽器 `localStorage` 依暱稱獨立存檔，不連 AI、不上傳雲端，可自由清除本機紀錄。
  - **完整雲端版**：支援學生帳號註冊審核、**OpenID CSV 大量匯入**（含範本下載）、班級欄位顯示、**管理員重設密碼**與跨裝置存檔；公開畫面自動隱藏學生真實姓名。
- **效能最佳化 & PWA**：自動偵測裝置效能切換流暢模式、30 FPS 節能上限、支援離線資源快取與「↻ 刷新快取」按鈕。

## 🚀 快速部署（給老師）

本專案附有一份專為 **AI Coding Agent（Antigravity / Claude Code / Codex / Cursor）** 撰寫的自動部署指南：

👉 **[DEPLOY_FOR_TEACHERS.md](DEPLOY_FOR_TEACHERS.md)**

只要將 Repo 連結或 `DEPLOY_FOR_TEACHERS.md` 交給你的 AI Agent，就能一步步完成 **GitHub + Vercel + Firebase（免費 Spark 方案）** 部署。

> [!NOTE]
> 專案內的 `.firebaserc` 僅含範例專案 ID（`typing-town-bdps`，非機密）。若你自行部署完整雲端版，只需在 Vercel 設定自己的 `FIREBASE_RTDB_URL` 與 `FIREBASE_SERVICE_ACCOUNT_JSON` 環境變數（或一併修改 `.firebaserc`）；若只玩「試玩模式」，則完全不需設定 Firebase。

## 🛠 本機開發與檢查

專案採純靜態前端（Three.js + ES Modules）搭配 Vercel Serverless Functions（`api/`）：

```text
index.html          主遊戲頁面（含登入、試玩、選單與各互動彈窗）
admin.html          管理後台（帳號審核、CSV 匯入、範本下載、重設密碼）
papercraft_plaza.js 3D 紙雕小鎮引擎、農田、鏡頭與效能管理
js/town_data.js     商店、道具、練習句庫與對話池（老師客製化主檔）
js/typing_engine.js 打字比對、編輯距離容錯與注音友善判斷
js/firebase_client.js 前後端資料層與本機試玩存檔
api/                Vercel Serverless API（驗證、玩家資料、郵局、AI 對話）
sw.js               PWA Service Worker 快取控制
```

## 🔒 隱私與安全

- 所有雲端讀寫皆透過 Vercel 後端 Admin SDK 驗證，`database.rules.json` 預設鎖定（`.read: false, .write: false`）。
- 公開排行榜、車站目錄與郵局收件人清單僅顯示「班級座號 · 帳號」，不揭露學生真實姓名。
- `.gitignore` 已排除 `*firebase-adminsdk*.json`、`.env*` 與本機機密檔。

## 📄 授權

本專案採用 **[MIT License](LICENSE)** 授權，歡迎各校老師自由使用、改編與部署教學。
