# 題庫資料夾（JSON）

所有打字與問答題庫皆已分離至此資料夾，未來擴充年級、科目、單字或商店對話時，**只需直接編輯對應的 `.json` 檔案**，不需改動程式碼。

> 注意：編輯 JSON 後請確認格式合法（無多餘尾端逗號、字串使用雙引號 `"`），並使用**繁體中文**；部署時建議同步遞增 `sw.js` 的 `CACHE_NAME` 讓學生端立即取得新題庫。

---

## 檔案總覽

| 檔案 | 內容 | 目前規模 |
|---|---|---:|
| `textbook_cloze_zh.json` | 國語課綱句中填空（依年級 `"3"`～`"6"`） | 360 題 |
| `textbook_cloze_en.json` | 英語課綱句中填空（依年級 `"3"`～`"6"`） | 300 題 |
| `zh_practice.json` | 國語四大專項（照樣造句、短語、改錯字、注音） | 96 題 |
| `edu_scenarios_g46.json` | 4～6 年級開放式情境思辨與修辭（中／英） | 63 題 |
| `paired_edu.json` | 9 間商店主題知識問答池（中／英分級＋稱讚回應） | 9 間店 |
| `town_prompts.json` | 小鎮互動詞庫（吉古拉咒語、農田照顧詞、營業收租詞庫與句子） | 120+ 條 |
| `social_g36.json` | 108 課綱社會領域（G3～G6，每級 25 題） | 100 題 |
| `science_g36.json` | 108 課綱自然科學領域（G3～G6，每級 25 題） | 100 題 |
| `saa_concepts_zh.json` | 依學力檢測考點改寫之原創國語概念題（附解析，G3～G6） | 20 題 |
| `saa_concepts_math.json` | 依學力檢測考點改寫之原創數學概念題（附解析，G3～G6） | 20 題 |
| `saa_concepts_en.json` | 依學力檢測考點改寫之原創英語概念題（附解析，G3～G6） | 20 題 |
| `saa_concepts_science.json` | 依學力檢測考點改寫之原創自然概念題（附解析，G3～G6） | 20 題 |
| `saa/` | *(僅本機保留，`.gitignore` 排除)* 原始學力檢測考點參考資料 | 943 題 |

---

## 各檔格式說明

### 1. `textbook_cloze_zh.json`（國語填空）
```json
{
  "3": [
    ["春天到了，花園裡開滿了＿＿的花朵，真漂亮。", "五顏六色", "形容顏色非常多"]
  ]
}
```
格式：`[含「＿＿」語境句, 目標詞彙, 詞義提示]`（系統會自動依關鍵字對應到相關商店主題）。

### 2. `textbook_cloze_en.json`（英語填空）
```json
{
  "3": [
    ["I eat an ___ every morning.", "apple", "我每天早上吃一顆＿＿。", "蘋果"]
  ]
}
```
格式：`[含「___」英文句, 目標單字, 含「＿＿」中文翻譯, 中文詞義提示]`。

### 3. `zh_practice.json`（國語四大專項）
四個陣列：`patternSentences`、`patternPhrases`、`fixTypos`、`zhuyinToHanzi`。每題格式：
```json
{
  "kind": "scenario",
  "grades": [3, 4],
  "q": "題目文字",
  "hintWords": "提示關鍵字",
  "keywords": ["必含詞1", "必含詞2"],
  "sample": "參考範例",
  "knowledge": "補充小知識"
}
```

### 4. `edu_scenarios_g46.json`（情境思辨與修辭）
- `zh`：依商店 key（如 `townhall`、`bakery`、`bookshop`…）分組。
- `en`：依商店 key 分組。
- `rhetoricG56`：高年級修辭練習陣列。

### 5. `paired_edu.json`（各店主題知識問答）
- `zh` / `en`：L3 基礎雙語問答池（依商店 key）。
- `zhTiers` / `enTiers`：依商店 key 與難度 `"1"`、`"2"`、`"4"`、`"5"` 分級。
- `praise`：答對時的稱讚回應池。

### 6. `town_prompts.json`（小鎮互動詞庫）
- `godzillaChantsZh` / `godzillaChantsEn`：趕跑吉古拉咒語陣列。
- `farmCareTerms`：種田打字照顧詞彙陣列（洗牌不重複）。
- `rentTaskTermsZh` / `rentTaskTermsEn`：依建築類型（`cart`、`house`、`teahouse`、`cafe`、`observatory`、`church`）分組的營業詞庫。
- `rentSentencesZh` / `rentSentencesEn`：備用收租句子陣列。

### 7. `social_g36.json` / `science_g36.json`（社會／自然 108 課綱）
依年級 `"3"`～`"6"` 分組，每題格式：
```json
{
  "q": "班會討論事情時，大家一起投票、少數服從多數，這是＿＿的表現。",
  "answer": "民主",
  "hint": "大家一起作決定的方式",
  "knowledge": "民主討論要尊重不同聲音，也要遵守多數決喔！"
}
```
- 系統會在中文對話回合依商店主題自動加權穿插（公所／市集／郵局／車站偏社會；噴水池／農田／涼亭／麵包坊偏自然；書局平均出題）。

### 8. `saa_concepts_{zh,math,en,science}.json`（原創概念類似題・附解析）
依學力檢測歷屆高頻考點改寫成**適合打字輸入的原創短答題**（不直接引用原題），每題皆包含 `knowledge` 解析欄位，格式與 `social_g36.json` 相同：
```json
{
  "4": [
    {
      "q": "【錯別字訂正】「寫完考卷要記得多『撿』查一次。」請打出括號內正確的國字。",
      "answer": "檢",
      "hint": "木部，不是手部",
      "knowledge": "解析：「檢查」是查看核對，用木部的「檢」；手部的「撿」是用手拾取（如撿東西）。"
    }
  ]
}
```

---

## 快速檢查 JSON 格式是否合法
在專案根目錄執行：
```powershell
Get-ChildItem questions/*.json | ForEach-Object { Get-Content $_.FullName -Raw | ConvertFrom-Json | Out-Null; "OK: $($_.Name)" }
```
