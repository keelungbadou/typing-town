# 紙雕小鎮音訊素材來源與授權清冊

## 1. 背景音樂（`assets/audio/bgm/` — 共 32 首）
來源：Google Flow Music（經 `gflow-cli` 生成，並以 `ffmpeg` 統一壓縮為輕量 64 kbps stereo 32kHz MP3＋淡入淡出／`loudnorm` 響度正規化）。

### 主小鎮（日／黃昏／夜／天氣／四季）
- `bgm_plaza_day.mp3`、`bgm_plaza_day_c.mp3` — 主小鎮白天多曲輪播
- `bgm_plaza_sunset.mp3` — 黃昏夕陽
- `bgm_plaza_night_a.mp3`、`bgm_plaza_night_b.mp3` — 夜晚星空雙曲輪播
- `bgm_weather_rain.mp3` — 毛毛細雨 Lo-fi 咖啡館
- `bgm_weather_snow.mp3` — 冬日雪景童話
- `bgm_season_sakura.mp3` — 春・櫻花皮膚
- `bgm_season_festival.mp3` — 夏・祭典皮膚
- `bgm_season_autumn.mp3` — 秋・楓葉南瓜皮膚

### 三大知識分鎮（各雙曲輪播）
- `bgm_science.mp3`、`bgm_science_b.mp3` — 生態圓頂
- `bgm_english.mp3`、`bgm_english_b.mp3` — 英語港
- `bgm_math.mp3`、`bgm_math_b.mp3` — 幾何城

### 商店、地標與規劃地圖
- `bgm_shop_bakery.mp3` — 香香麵包店
- `bgm_shop_bookshop.mp3` — 紙雕書局
- `bgm_shop_farm.mp3` — 大風車農田／種植照顧收成
- `bgm_shop_rest.mp3` — 櫻花涼亭／噴水池休息
- `bgm_shop_station.mp3` — 小鎮車站／市集攤位
- `bgm_planner_map.mp3` — 知識城鎮規劃／世界地圖

### 劇場、突發事件、模式與彩蛋
- `bgm_story.mp3` — 〈紙雕小鎮記〉／〈離鎮記〉
- `bgm_theater.mp3` — 紙雕大劇場
- `bgm_crisis.mp3` — 吉古拉亂入（打字防禦）
- `bgm_principal_exam.mp3` — 女校長巡堂抽考進行曲
- `bgm_principal_punish.mp3` — 女校長罰寫搞笑大提琴
- `bgm_river_rescue.mp3` — 落水救援氣泡急迫曲
- `bgm_alien_ufo.mp3` — 外星看板／照路燈／殺價談判
- `bgm_focus.mp3` — 測驗模式／知識競技場
- `bgm_exam_urgent.mp3` — 測驗最後 15 秒倒數加速曲
- `bgm_visit_friend.mp3` — 拜訪同學小鎮

### 待人工確認（避免重複扣點未自動重試）
- `bgm_plaza_night` 舊 job：`d48041b5-8686-48b7-a8ec-95f3c812fc04`（已由全新 `bgm_plaza_night_a` & `bgm_plaza_night_b` 取代）
- `bgm_plaza_day_b` job：`ab22f476-b715-4f1e-a535-5978160ae06b`（目前白天由 `bgm_plaza_day` 與 `bgm_plaza_day_c` 輪播）

## 2. 環境音（`assets/audio/ambience/`）
- `amb_day_birds.mp3` — **CC0 1.0**: "Birds Chirping at Night" by ChristianArns (Freesound #387092 via Openverse)
- `amb_rain.mp3` — **CC0 1.0**: "Some Rain Falls in Brooklyn" by Veridiansunrise (Freesound #426004 via Openverse)
- `amb_ocean_harbor.mp3` — **CC0 1.0**: "The Ocean Waves" by surrogatemedia (Freesound #530996 via Openverse)
- `amb_night_crickets.mp3` — **CC BY 4.0**: "Night farmfields 938PM 210811_0307.wav" by klankbeeld (Freesound #584257 via Openverse)
- `amb_wind_snow.mp3` — 本機 `ffmpeg` 粉紅噪音濾波合成之柔和冬風循環（無授權限制）

## 3. 旁白與角色配音（`assets/audio/voice/`）
來源：`edge-tts` 台灣繁體中文神經語音（`zh-TW-HsiaoChenNeural`、`zh-TW-HsiaoYuNeural`、`zh-TW-YunJheNeural`），並以 `ffmpeg` 調整角色音高與正規化音量（40 kbps mono MP3）。

## 4. 高頻互動與 UI 音效
來源：純 Web Audio API 即時合成（`js/audio_manager.js`、`js/theater_audio.js`），零體積、零延遲、無外部授權依賴。
