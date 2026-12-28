# 紙雕小鎮音訊素材來源與授權清冊

## 1. 背景音樂（`assets/audio/bgm/`）
來源：Google Flow Music（經 `gflow-cli` 生成，並以 `ffmpeg` 統一壓縮為輕量 64 kbps MP3＋淡入淡出／響度正規化）。
- `bgm_plaza_day.mp3` — 主小鎮白天
- `bgm_science.mp3` — 生態圓頂
- `bgm_english.mp3` — 英語港
- `bgm_math.mp3` — 幾何城
- `bgm_theater.mp3` — 紙雕大劇場
- `bgm_crisis.mp3` — 突發危機（吉古拉亂入／校長巡堂／落水）
- `bgm_focus.mp3` — 測驗模式／專注挑戰
- `bgm_story.mp3` — 〈紙雕小鎮記〉／〈離鎮記〉
- *(待人工確認)* `bgm_plaza_night.mp3` — Flow Music job `d48041b5-8686-48b7-a8ec-95f3c812fc04` 串流中斷尚未自動重試，避免重複扣點；目前程式會平滑回退使用主小鎮白天柔和版。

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
