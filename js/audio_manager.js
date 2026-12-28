// 《紙雕小鎮：打字物語》全站統一音訊管理器（BGM 淡入淡出 + 環境音 + 角色配音／旁白 + 零延遲 Web Audio 音效）
// 設計原則：
// 1. 高頻打字／UI／經濟音效採純 Web Audio 合成（零流量、零延遲、零版權風險）。
// 2. BGM、環境音、旁白與角色配音使用輕量壓縮 MP3，並做 ducking 與雙軌淡入淡出。
// 3. 所有音訊遵守瀏覽器 autoplay 解鎖規範，首次互動後自動恢復待播曲目。
// 4. 設定保存在 localStorage（tt_audio_settings_v1），並在「個人設定」頁提供獨立開關與音量滑桿。

const STORAGE_KEY = "tt_audio_settings_v1";

const DEFAULT_SETTINGS = {
  bgmEnabled: true,
  sfxEnabled: true,
  voiceEnabled: true,
  bgmVol: 0.42,
  sfxVol: 0.72,
  voiceVol: 0.88,
};

const BGM_TRACKS = {
  // 主小鎮（白天輪播 / 黃昏 / 夜晚輪播）
  plaza_day: "assets/audio/bgm/bgm_plaza_day.mp3",
  plaza_day_b: "assets/audio/bgm/bgm_plaza_day_b.mp3",
  plaza_day_c: "assets/audio/bgm/bgm_plaza_day_c.mp3",
  plaza_sunset: "assets/audio/bgm/bgm_plaza_sunset.mp3",
  plaza_night_a: "assets/audio/bgm/bgm_plaza_night_a.mp3",
  plaza_night_b: "assets/audio/bgm/bgm_plaza_night_b.mp3",
  plaza_night: "assets/audio/bgm/bgm_plaza_night_a.mp3",
  // 天氣與四季皮膚
  weather_rain: "assets/audio/bgm/bgm_weather_rain.mp3",
  weather_snow: "assets/audio/bgm/bgm_weather_snow.mp3",
  season_sakura: "assets/audio/bgm/bgm_season_sakura.mp3",
  season_festival: "assets/audio/bgm/bgm_season_festival.mp3",
  season_autumn: "assets/audio/bgm/bgm_season_autumn.mp3",
  // 三大知識分鎮（各雙曲輪播）
  science: "assets/audio/bgm/bgm_science.mp3",
  science_b: "assets/audio/bgm/bgm_science_b.mp3",
  english: "assets/audio/bgm/bgm_english.mp3",
  english_b: "assets/audio/bgm/bgm_english_b.mp3",
  math: "assets/audio/bgm/bgm_math.mp3",
  math_b: "assets/audio/bgm/bgm_math_b.mp3",
  // 商店、地標與規劃地圖
  shop_bakery: "assets/audio/bgm/bgm_shop_bakery.mp3",
  shop_bookshop: "assets/audio/bgm/bgm_shop_bookshop.mp3",
  shop_farm: "assets/audio/bgm/bgm_shop_farm.mp3",
  shop_rest: "assets/audio/bgm/bgm_shop_rest.mp3",
  shop_station: "assets/audio/bgm/bgm_shop_station.mp3",
  planner_map: "assets/audio/bgm/bgm_planner_map.mp3",
  // 劇場、事件、模式與彩蛋
  theater: "assets/audio/bgm/bgm_theater.mp3",
  crisis: "assets/audio/bgm/bgm_crisis.mp3",
  principal_exam: "assets/audio/bgm/bgm_principal_exam.mp3",
  principal_punish: "assets/audio/bgm/bgm_principal_punish.mp3",
  river_rescue: "assets/audio/bgm/bgm_river_rescue.mp3",
  alien_ufo: "assets/audio/bgm/bgm_alien_ufo.mp3",
  focus: "assets/audio/bgm/bgm_focus.mp3",
  exam_urgent: "assets/audio/bgm/bgm_exam_urgent.mp3",
  visit_friend: "assets/audio/bgm/bgm_visit_friend.mp3",
  story: "assets/audio/bgm/bgm_story.mp3",
};

// Runtime whitelist of tracks actually present on disk (updated after batch build to eliminate 404 requests!)
const AVAILABLE_BGM_KEYS = new Set([
  "plaza_day", "plaza_day_c", "plaza_sunset", "plaza_night_a", "plaza_night_b", "plaza_night",
  "weather_rain", "weather_snow", "season_sakura", "season_festival", "season_autumn",
  "science", "science_b", "english", "english_b", "math", "math_b",
  "shop_bakery", "shop_bookshop", "shop_farm", "shop_rest", "shop_station", "planner_map",
  "theater", "crisis", "principal_exam", "principal_punish", "river_rescue", "alien_ufo",
  "focus", "exam_urgent", "visit_friend", "story",
]);

const AMBIENCE_TRACKS = {
  day_birds: "assets/audio/ambience/amb_day_birds.mp3",
  rain: "assets/audio/ambience/amb_rain.mp3",
  wind_snow: "assets/audio/ambience/amb_wind_snow.mp3",
  ocean_harbor: "assets/audio/ambience/amb_ocean_harbor.mp3",
  night_crickets: "assets/audio/ambience/amb_night_crickets.mp3",
};

const VOICE_CLIPS = {
  story_intro: "assets/audio/voice/vo_story_intro.mp3",
  story_farewell: "assets/audio/voice/vo_story_farewell.mp3",
  principal_appear: "assets/audio/voice/vo_principal_appear.mp3",
  principal_pass: "assets/audio/voice/vo_principal_pass.mp3",
  principal_punish: "assets/audio/voice/vo_principal_punish.mp3",
  godzilla_appear: "assets/audio/voice/vo_godzilla_appear.mp3",
  godzilla_win: "assets/audio/voice/vo_godzilla_win.mp3",
  river_fall: "assets/audio/voice/vo_river_fall.mp3",
  ufo_deal: "assets/audio/voice/vo_ufo_deal.mp3",
  adblock_panic: "assets/audio/voice/vo_adblock_panic.mp3",
  welcome_town: "assets/audio/voice/vo_welcome_town.mp3",
};

function clamp01(v, fallback = 0.5) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const p = JSON.parse(raw);
    return {
      bgmEnabled: p.bgmEnabled !== undefined ? Boolean(p.bgmEnabled) : DEFAULT_SETTINGS.bgmEnabled,
      sfxEnabled: p.sfxEnabled !== undefined ? Boolean(p.sfxEnabled) : DEFAULT_SETTINGS.sfxEnabled,
      voiceEnabled: p.voiceEnabled !== undefined ? Boolean(p.voiceEnabled) : DEFAULT_SETTINGS.voiceEnabled,
      bgmVol: clamp01(p.bgmVol, DEFAULT_SETTINGS.bgmVol),
      sfxVol: clamp01(p.sfxVol, DEFAULT_SETTINGS.sfxVol),
      voiceVol: clamp01(p.voiceVol, DEFAULT_SETTINGS.voiceVol),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

let _settings = loadSettings();
const _listeners = new Set();

function saveSettings() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(_settings)); } catch {}
}

// Track missing audio URLs so we never spam retries on 404
const _missingUrls = new Set();

// Shared Web Audio Context for crisp zero-latency SFX
let _ctx = null;
let _noiseBuf = null;
let _unlocked = false;

function getCtx() {
  if (typeof window === "undefined") return null;
  if (_ctx && _ctx.state === "closed") { _ctx = null; _noiseBuf = null; }
  if (!_ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { _ctx = new AC(); } catch { return null; }
  }
  if (_ctx.state === "suspended") {
    _ctx.resume().catch(() => {});
  }
  return _ctx;
}

function getNoiseBuf(ctx) {
  if (_noiseBuf && _noiseBuf.sampleRate === ctx.sampleRate) return _noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.28));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  _noiseBuf = buf;
  return buf;
}

function tone(freq, { type = "sine", dur = 0.14, gain = 0.12, delay = 0, slideTo = null, cutoff = 2600 } = {}) {
  if (!_settings.sfxEnabled || _settings.sfxVol <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), now);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
  const peak = Math.max(0.0005, gain * _settings.sfxVol);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  if (type === "sawtooth" || type === "square") {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff;
    osc.connect(lp);
    lp.connect(g);
  } else {
    osc.connect(g);
  }
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.025);
}

function noiseBurst({ dur = 0.14, gain = 0.06, delay = 0, freq = 1400, q = 1.2 } = {}) {
  if (!_settings.sfxEnabled || _settings.sfxVol <= 0.001) return;
  const ctx = getCtx();
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuf(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = ctx.createGain();
  const now = ctx.currentTime + delay;
  const peak = Math.max(0.0005, gain * _settings.sfxVol);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  src.start(now, 0, Math.min(dur, 0.27));
  src.stop(now + dur + 0.025);
}

// BGM double-buffer HTMLAudio for smooth crossfading, playlist rotation & low memory
let _bgmKey = "";
let _bgmAudio = null;
let _bgmFadeTimer = 0;
let _bgmDucked = false;
let _pendingBgmKey = "";
let _playlistKeys = [];
let _playlistSig = "";
let _playlistFallback = "plaza_day";

// Ambience single loop HTMLAudio
let _ambKey = "";
let _ambAudio = null;
let _pendingAmbKey = "";

// Voice / Narration single channel HTMLAudio
let _voiceAudio = null;
let _voiceKey = "";
let _pendingVoiceKey = "";
const _voiceStateListeners = new Set();

function emitVoiceState() {
  for (const fn of _voiceStateListeners) {
    try { fn(_voiceKey); } catch {}
  }
}

function effectiveBgmVol() {
  if (!_settings.bgmEnabled) return 0;
  return _settings.bgmVol * (_bgmDucked ? 0.3 : 1);
}

function effectiveAmbVol() {
  if (!_settings.bgmEnabled) return 0;
  return _settings.bgmVol * 0.34 * (_bgmDucked ? 0.45 : 1);
}

function applyVolumes() {
  if (_bgmAudio && !_bgmFadeTimer) {
    _bgmAudio.volume = clamp01(effectiveBgmVol(), 0);
  }
  if (_ambAudio) {
    _ambAudio.volume = clamp01(effectiveAmbVol(), 0);
  }
  if (_voiceAudio) {
    _voiceAudio.volume = _settings.voiceEnabled ? clamp01(_settings.voiceVol, 0.85) : 0;
  }
}

function stopFadeTimer() {
  if (_bgmFadeTimer) {
    clearInterval(_bgmFadeTimer);
    _bgmFadeTimer = 0;
  }
}

function createAudioEl(url, loop = true) {
  const el = new Audio(url);
  el.preload = "auto";
  el.loop = loop;
  el.addEventListener("error", () => {
    _missingUrls.add(url);
    if (el === _bgmAudio && _bgmKey !== _playlistFallback) {
      const next = pickNextPlaylistKey(_bgmKey);
      _bgmKey = "";
      if (next && BGM_TRACKS[next] && !_missingUrls.has(BGM_TRACKS[next])) {
        startBgmPlayback(next, { loop: _playlistKeys.length <= 1, fadeMs: 350 });
      }
    }
  }, { once: true });
  return el;
}

function getValidPlaylistKeys(keys = []) {
  return (Array.isArray(keys) ? keys : []).filter((k) => {
    const url = BGM_TRACKS[k];
    return Boolean(url && AVAILABLE_BGM_KEYS.has(k) && !_missingUrls.has(url));
  });
}

function pickNextPlaylistKey(excludeKey = "") {
  const valid = getValidPlaylistKeys(_playlistKeys);
  if (!valid.length) {
    return (AVAILABLE_BGM_KEYS.has(_playlistFallback) && !_missingUrls.has(BGM_TRACKS[_playlistFallback]))
      ? _playlistFallback
      : "plaza_day";
  }
  if (valid.length === 1) return valid[0];
  const pool = valid.filter((k) => k !== excludeKey);
  return pool[Math.floor(Math.random() * pool.length)] || valid[0];
}

function startBgmPlayback(key, { loop = true, fadeMs = 650 } = {}) {
  const resolvedKey = (AVAILABLE_BGM_KEYS.has(key) && BGM_TRACKS[key] && !_missingUrls.has(BGM_TRACKS[key]))
    ? key
    : pickNextPlaylistKey("");
  const url = BGM_TRACKS[resolvedKey];
  if (!url || _missingUrls.has(url)) return;
  if (_bgmKey === resolvedKey && _bgmAudio && !_bgmAudio.paused) {
    applyVolumes();
    return;
  }
  const prevAudio = _bgmAudio;
  const nextAudio = createAudioEl(url, loop);
  if (!loop) {
    nextAudio.addEventListener("ended", () => {
      if (_bgmAudio !== nextAudio) return;
      const nextKey = pickNextPlaylistKey(resolvedKey);
      if (nextKey) startBgmPlayback(nextKey, { loop: getValidPlaylistKeys(_playlistKeys).length <= 1, fadeMs: 900 });
    }, { once: true });
  }
  const targetVol = effectiveBgmVol();
  nextAudio.volume = fadeMs > 0 ? 0 : targetVol;
  _bgmKey = resolvedKey;
  _bgmAudio = nextAudio;

  if (!_settings.bgmEnabled) {
    _pendingBgmKey = key;
    if (prevAudio) { try { prevAudio.pause(); prevAudio.src = ""; } catch {} }
    return;
  }

  const p = nextAudio.play();
  if (p && typeof p.then === "function") {
    p.then(() => {
      _pendingBgmKey = "";
      stopFadeTimer();
      if (fadeMs <= 0) {
        nextAudio.volume = clamp01(effectiveBgmVol(), 0);
        if (prevAudio) { try { prevAudio.pause(); prevAudio.src = ""; } catch {} }
        return;
      }
      const steps = Math.max(4, Math.round(fadeMs / 40));
      let tick = 0;
      const prevStart = prevAudio ? prevAudio.volume : 0;
      _bgmFadeTimer = setInterval(() => {
        tick += 1;
        const r = Math.min(1, tick / steps);
        if (prevAudio) prevAudio.volume = Math.max(0, prevStart * (1 - r));
        if (nextAudio === _bgmAudio) nextAudio.volume = clamp01(effectiveBgmVol() * r, 0);
        if (r >= 1) {
          stopFadeTimer();
          if (prevAudio) { try { prevAudio.pause(); prevAudio.src = ""; } catch {} }
        }
      }, 40);
    }).catch(() => {
      // Autoplay blocked until first user interaction
      _pendingBgmKey = key;
      if (prevAudio) { try { prevAudio.pause(); prevAudio.src = ""; } catch {} }
    });
  }
}

function playAmbience(key) {
  if (!key || !AMBIENCE_TRACKS[key]) {
    if (_ambAudio) { try { _ambAudio.pause(); _ambAudio.src = ""; } catch {} _ambAudio = null; }
    _ambKey = "";
    _pendingAmbKey = "";
    return;
  }
  const url = AMBIENCE_TRACKS[key];
  if (_missingUrls.has(url)) return;
  if (_ambKey === key && _ambAudio && !_ambAudio.paused) {
    applyVolumes();
    return;
  }
  if (_ambAudio) { try { _ambAudio.pause(); _ambAudio.src = ""; } catch {} _ambAudio = null; }
  _ambKey = key;
  const el = createAudioEl(url, true);
  el.volume = clamp01(effectiveAmbVol(), 0);
  _ambAudio = el;
  if (!_settings.bgmEnabled) {
    _pendingAmbKey = key;
    return;
  }
  el.play().then(() => { _pendingAmbKey = ""; }).catch(() => { _pendingAmbKey = key; });
}

function stopVoice() {
  _pendingVoiceKey = "";
  const hadKey = Boolean(_voiceKey);
  if (_voiceAudio) {
    try { _voiceAudio.pause(); _voiceAudio.src = ""; } catch {}
    _voiceAudio = null;
  }
  _voiceKey = "";
  if (_bgmDucked) {
    _bgmDucked = false;
    applyVolumes();
  }
  if (hadKey) emitVoiceState();
}

function playVoice(key, { interrupt = true, queueOnUnlock = false, onEnded = null } = {}) {
  const url = VOICE_CLIPS[key];
  if (!url || _missingUrls.has(url)) return;
  if (!_settings.voiceEnabled || _settings.voiceVol <= 0.001) return;
  if (!interrupt && _voiceAudio && !_voiceAudio.paused) return;
  stopVoice();
  const el = createAudioEl(url, false);
  el.volume = clamp01(_settings.voiceVol, 0.85);
  _voiceAudio = el;
  _voiceKey = key;
  _bgmDucked = true;
  applyVolumes();
  emitVoiceState();
  const clearDuck = () => {
    if (_voiceAudio === el) {
      _voiceAudio = null;
      _voiceKey = "";
      _bgmDucked = false;
      applyVolumes();
      emitVoiceState();
      if (typeof onEnded === "function") { try { onEnded(); } catch {} }
    }
  };
  el.addEventListener("ended", clearDuck, { once: true });
  el.addEventListener("error", () => {
    _missingUrls.add(url);
    clearDuck();
  }, { once: true });
  el.play().then(() => {
    _pendingVoiceKey = "";
  }).catch(() => {
    clearDuck();
    if (queueOnUnlock) _pendingVoiceKey = key;
  });
}

function unlockAudio() {
  if (!_unlocked) {
    _unlocked = true;
    getCtx();
  }
  if (_settings.bgmEnabled && _pendingBgmKey) {
    const k = _pendingBgmKey;
    _pendingBgmKey = "";
    _bgmKey = "";
    startBgmPlayback(k, { fadeMs: 350 });
  }
  if (_settings.bgmEnabled && _pendingAmbKey) {
    const a = _pendingAmbKey;
    _pendingAmbKey = "";
    _ambKey = "";
    playAmbience(a);
  }
  if (_settings.voiceEnabled && _pendingVoiceKey) {
    const v = _pendingVoiceKey;
    _pendingVoiceKey = "";
    playVoice(v, { queueOnUnlock: false });
  }
}

if (typeof window !== "undefined") {
  const onFirstGesture = () => {
    unlockAudio();
    if (_unlocked && !_pendingBgmKey && !_pendingAmbKey && !_pendingVoiceKey) {
      window.removeEventListener("pointerdown", onFirstGesture, true);
      window.removeEventListener("keydown", onFirstGesture, true);
    }
  };
  window.addEventListener("pointerdown", onFirstGesture, true);
  window.addEventListener("keydown", onFirstGesture, true);
}

function playSfx(kind = "click", opts = {}) {
  if (!_settings.sfxEnabled || _settings.sfxVol <= 0.001) return;
  switch (kind) {
    case "click":
      tone(520, { type: "sine", dur: 0.055, gain: 0.06, slideTo: 680 });
      break;
    case "tab":
      noiseBurst({ dur: 0.05, gain: 0.04, freq: 2100, q: 1.6 });
      tone(460, { type: "triangle", dur: 0.06, gain: 0.045, slideTo: 580 });
      break;
    case "open":
      noiseBurst({ dur: 0.09, gain: 0.04, freq: 1100, q: 0.9 });
      tone(340, { type: "triangle", dur: 0.11, gain: 0.055, slideTo: 540 });
      break;
    case "close":
      tone(480, { type: "triangle", dur: 0.09, gain: 0.045, slideTo: 300 });
      break;
    case "key":
      noiseBurst({ dur: 0.025, gain: 0.022, freq: 2800 + Math.random() * 600, q: 2.0 });
      break;
    case "hit":
      tone(659.25, { type: "triangle", dur: 0.1, gain: 0.085, delay: 0 });
      tone(987.77, { type: "sine", dur: 0.13, gain: 0.065, delay: 0.045 });
      break;
    case "miss":
      tone(220, { type: "triangle", dur: 0.14, gain: 0.085, slideTo: 150 });
      tone(175, { type: "sine", dur: 0.12, gain: 0.05, delay: 0.05, slideTo: 130 });
      break;
    case "combo": {
      const step = Math.min(10, Math.max(0, Number(opts.combo || 1) - 1));
      const base = 523.25 * Math.pow(1.06, step);
      tone(base, { type: "triangle", dur: 0.1, gain: 0.075 });
      tone(base * 1.25, { type: "sine", dur: 0.13, gain: 0.06, delay: 0.04 });
      break;
    }
    case "coin":
      tone(987.77, { type: "sine", dur: 0.1, gain: 0.095, delay: 0 });
      tone(1318.51, { type: "sine", dur: 0.24, gain: 0.09, delay: 0.075 });
      break;
    case "buy":
      tone(320, { type: "triangle", dur: 0.07, gain: 0.075, slideTo: 480 });
      tone(987.77, { type: "sine", dur: 0.09, gain: 0.07, delay: 0.05 });
      tone(1318.51, { type: "sine", dur: 0.2, gain: 0.07, delay: 0.11 });
      break;
    case "place":
      tone(190, { type: "triangle", dur: 0.08, gain: 0.1, slideTo: 95 });
      noiseBurst({ dur: 0.05, gain: 0.05, freq: 900, q: 1.5 });
      break;
    case "plant":
      noiseBurst({ dur: 0.09, gain: 0.05, freq: 720, q: 1.0 });
      tone(360, { type: "sine", dur: 0.1, gain: 0.06, delay: 0.03, slideTo: 520 });
      break;
    case "harvest":
      tone(523.25, { type: "triangle", dur: 0.11, gain: 0.085, delay: 0 });
      tone(659.25, { type: "triangle", dur: 0.12, gain: 0.085, delay: 0.07 });
      tone(1046.5, { type: "sine", dur: 0.24, gain: 0.08, delay: 0.14 });
      break;
    case "win":
    case "levelup":
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, { type: "triangle", dur: 0.22 + (i === 3 ? 0.22 : 0), gain: 0.09, delay: i * 0.08 });
      });
      break;
    case "transition":
      noiseBurst({ dur: 0.34, gain: 0.055, freq: 880, q: 0.8 });
      tone(392, { type: "sine", dur: 0.28, gain: 0.06, slideTo: 784 });
      break;
    case "alert":
      tone(440, { type: "square", dur: 0.11, gain: 0.055, delay: 0, cutoff: 1400 });
      tone(587.33, { type: "square", dur: 0.14, gain: 0.06, delay: 0.11, cutoff: 1600 });
      break;
    case "splash":
      tone(320, { type: "sine", dur: 0.16, gain: 0.09, slideTo: 95 });
      noiseBurst({ dur: 0.2, gain: 0.08, freq: 1150, q: 0.9, delay: 0.02 });
      break;
    case "ufo":
      tone(420, { type: "sine", dur: 0.18, gain: 0.075, slideTo: 860 });
      tone(860, { type: "sine", dur: 0.18, gain: 0.065, delay: 0.16, slideTo: 480 });
      break;
    case "haggle_ok":
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        tone(f, { type: "sine", dur: 0.14, gain: 0.075, delay: i * 0.045 });
      });
      break;
    case "haggle_fail":
      tone(392, { type: "sawtooth", dur: 0.15, gain: 0.055, slideTo: 294, cutoff: 900 });
      tone(294, { type: "sawtooth", dur: 0.22, gain: 0.055, delay: 0.14, slideTo: 220, cutoff: 750 });
      break;
    case "adblock":
      tone(880, { type: "square", dur: 0.08, gain: 0.07, delay: 0, cutoff: 1800 });
      tone(660, { type: "square", dur: 0.08, gain: 0.07, delay: 0.07, cutoff: 1500 });
      tone(440, { type: "sawtooth", dur: 0.16, gain: 0.08, delay: 0.14, slideTo: 120, cutoff: 1100 });
      tone(1046.5, { type: "triangle", dur: 0.28, gain: 0.085, delay: 0.28 });
      break;
    case "tick":
      tone(1040, { type: "triangle", dur: 0.035, gain: 0.065 });
      break;
    case "stamp":
      tone(150, { type: "triangle", dur: 0.09, gain: 0.12, slideTo: 60 });
      noiseBurst({ dur: 0.06, gain: 0.075, freq: 1600, q: 1.2 });
      break;
    default:
      tone(440, { type: "sine", dur: 0.08, gain: 0.055, slideTo: 580 });
      break;
  }
}

export const townAudio = {
  getSettings: () => ({ ..._settings }),
  setSettings: (patch = {}) => {
    const next = {
      ..._settings,
      ...(patch.bgmEnabled !== undefined ? { bgmEnabled: Boolean(patch.bgmEnabled) } : {}),
      ...(patch.sfxEnabled !== undefined ? { sfxEnabled: Boolean(patch.sfxEnabled) } : {}),
      ...(patch.voiceEnabled !== undefined ? { voiceEnabled: Boolean(patch.voiceEnabled) } : {}),
      ...(patch.bgmVol !== undefined ? { bgmVol: clamp01(patch.bgmVol, _settings.bgmVol) } : {}),
      ...(patch.sfxVol !== undefined ? { sfxVol: clamp01(patch.sfxVol, _settings.sfxVol) } : {}),
      ...(patch.voiceVol !== undefined ? { voiceVol: clamp01(patch.voiceVol, _settings.voiceVol) } : {}),
    };
    _settings = next;
    saveSettings();
    if (!_settings.bgmEnabled) {
      if (_bgmAudio) { _pendingBgmKey = _bgmKey; try { _bgmAudio.pause(); } catch {} }
      if (_ambAudio) { _pendingAmbKey = _ambKey; try { _ambAudio.pause(); } catch {} }
    } else {
      if (_bgmAudio && _bgmAudio.paused && _bgmKey) _bgmAudio.play().catch(() => { _pendingBgmKey = _bgmKey; });
      if (_ambAudio && _ambAudio.paused && _ambKey) _ambAudio.play().catch(() => { _pendingAmbKey = _ambKey; });
      else if (!_bgmAudio && _pendingBgmKey) startBgmPlayback(_pendingBgmKey);
    }
    if (!_settings.voiceEnabled) stopVoice();
    applyVolumes();
    for (const fn of _listeners) {
      try { fn({ ..._settings }); } catch {}
    }
    return { ..._settings };
  },
  onSettingsChange: (fn) => {
    if (typeof fn === "function") _listeners.add(fn);
    return () => _listeners.delete(fn);
  },
  unlock: unlockAudio,
  playBgm: (key, opts) => {
    _playlistKeys = [key];
    _playlistSig = key;
    startBgmPlayback(key, opts);
  },
  playPlaylist: (keys = [], { fallback = "plaza_day", fadeMs = 700, force = false } = {}) => {
    _playlistFallback = fallback || "plaza_day";
    const valid = getValidPlaylistKeys(keys);
    const sig = valid.length ? valid.join("|") : _playlistFallback;
    if (!force && sig === _playlistSig && _bgmAudio && !_bgmAudio.paused) {
      applyVolumes();
      return;
    }
    _playlistKeys = valid.length ? valid : [_playlistFallback];
    _playlistSig = sig;
    const picked = _playlistKeys.includes(_bgmKey) && !force
      ? _bgmKey
      : pickNextPlaylistKey(_bgmKey);
    startBgmPlayback(picked, { loop: _playlistKeys.length <= 1, fadeMs });
  },
  registerAvailableBgmKeys: (keys = []) => {
    (Array.isArray(keys) ? keys : []).forEach((k) => {
      if (BGM_TRACKS[k]) AVAILABLE_BGM_KEYS.add(k);
    });
  },
  stopBgm: (fadeMs = 400) => {
    _pendingBgmKey = "";
    const cur = _bgmAudio;
    _bgmKey = "";
    if (!cur) return;
    stopFadeTimer();
    if (fadeMs <= 0) {
      try { cur.pause(); cur.src = ""; } catch {}
      _bgmAudio = null;
      return;
    }
    const startVol = cur.volume;
    const steps = Math.max(4, Math.round(fadeMs / 40));
    let tick = 0;
    _bgmFadeTimer = setInterval(() => {
      tick += 1;
      const r = Math.min(1, tick / steps);
      cur.volume = Math.max(0, startVol * (1 - r));
      if (r >= 1) {
        stopFadeTimer();
        try { cur.pause(); cur.src = ""; } catch {}
        if (_bgmAudio === cur) _bgmAudio = null;
      }
    }, 40);
  },
  playAmbience,
  playVoice,
  stopVoice,
  isVoicePlaying: (key = "") => Boolean(_voiceAudio && !_voiceAudio.paused && (!key || _voiceKey === key)),
  getCurrentVoice: () => _voiceKey,
  onVoiceStateChange: (fn) => {
    if (typeof fn === "function") _voiceStateListeners.add(fn);
    return () => _voiceStateListeners.delete(fn);
  },
  playSfx,
  getCurrentBgm: () => _bgmKey,
};

if (typeof window !== "undefined") {
  window.townAudio = townAudio;
}
