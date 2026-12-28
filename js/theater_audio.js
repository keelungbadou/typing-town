// 《紙雕小鎮：小鎮劇場》純 Web Audio 輕量合成音效引擎（單例 Master Gain + stopAll + 共用噪音 Buffer）

const MUTE_KEY = "tt_theater_muted_v1";

let _ctx = null;
let _masterGain = null;
let _noiseBuf = null;
const _activeNodes = new Set();
let _muted = false;
try {
  _muted = localStorage.getItem(MUTE_KEY) === "1";
} catch {}

function ensureAudio() {
  if (_muted) return null;
  if (typeof window !== "undefined" && window.townAudio) {
    const st = window.townAudio.getSettings?.();
    if (st && (!st.sfxEnabled || st.sfxVol <= 0.001)) return null;
  }
  if (_ctx && _ctx.state === "closed") {
    _ctx = null;
    _masterGain = null;
    _noiseBuf = null;
    _activeNodes.clear();
  }
  if (!_ctx && typeof window !== "undefined") {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      try {
        _ctx = new AudioCtx();
        _masterGain = _ctx.createGain();
        _masterGain.gain.value = 1.0;
        _masterGain.connect(_ctx.destination);
      } catch {
        return null;
      }
    }
  }
  if (_ctx && _ctx.state === "suspended") {
    _ctx.resume().catch(() => {});
  }
  return _ctx;
}

function trackNode(node) {
  _activeNodes.add(node);
  node.onended = () => { _activeNodes.delete(node); };
}

function getNoiseBuffer(ctx) {
  if (_noiseBuf && _noiseBuf.sampleRate === ctx.sampleRate) return _noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.25));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  _noiseBuf = buf;
  return buf;
}

function playTone(freq, { type = "sine", dur = 0.16, gain = 0.08, delay = 0, slideTo = null, cutoff = 2800 } = {}) {
  const ctx = ensureAudio();
  if (!ctx || !_masterGain) return;
  const volScale = (typeof window !== "undefined" && window.townAudio)
    ? Math.max(0, Math.min(1, Number(window.townAudio.getSettings?.()?.sfxVol ?? 1)))
    : 1;
  _masterGain.gain.value = volScale;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  if (type === "sawtooth") {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff;
    osc.connect(lp);
    lp.connect(g);
  } else {
    osc.connect(g);
  }
  g.connect(_masterGain);
  trackNode(osc);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function playNoiseBurst({ dur = 0.18, gain = 0.04, delay = 0, freq = 1200, q = 1.2 } = {}) {
  const ctx = ensureAudio();
  if (!ctx || !_masterGain) return;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  const now = ctx.currentTime + delay;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(_masterGain);
  trackNode(src);
  src.start(now, 0, Math.min(dur, 0.24));
  src.stop(now + dur + 0.02);
}

export const theaterAudio = {
  isMuted: () => _muted,
  setMuted: (val) => {
    _muted = Boolean(val);
    if (_muted) theaterAudio.stopAll();
    try { localStorage.setItem(MUTE_KEY, _muted ? "1" : "0"); } catch {}
    return _muted;
  },
  toggleMute: () => theaterAudio.setMuted(!_muted),

  stopAll() {
    for (const node of [..._activeNodes]) {
      try { node.stop(); } catch {}
      try { node.disconnect(); } catch {}
      _activeNodes.delete(node);
    }
  },

  bell() {
    playTone(880, { type: "triangle", dur: 0.34, gain: 0.075, delay: 0 });
    playTone(1174.66, { type: "triangle", dur: 0.36, gain: 0.068, delay: 0.12 });
    playTone(1396.91, { type: "sine", dur: 0.45, gain: 0.06, delay: 0.24 });
  },
  curtain() {
    playNoiseBurst({ dur: 0.24, gain: 0.032, freq: 720, q: 0.9, delay: 0 });
    playNoiseBurst({ dur: 0.22, gain: 0.026, freq: 640, q: 0.85, delay: 0.18 });
  },
  jump() {
    playTone(290, { type: "sine", dur: 0.18, gain: 0.065, slideTo: 620 });
  },
  pop() {
    playTone(520, { type: "sine", dur: 0.08, gain: 0.048, slideTo: 860 });
  },
  wave() {
    playTone(620, { type: "sine", dur: 0.09, gain: 0.035, delay: 0, slideTo: 740 });
    playTone(740, { type: "sine", dur: 0.09, gain: 0.035, delay: 0.1, slideTo: 620 });
  },
  happy() {
    playTone(659.25, { type: "triangle", dur: 0.14, gain: 0.05, delay: 0 });
    playTone(880, { type: "triangle", dur: 0.18, gain: 0.05, delay: 0.08 });
  },
  surprise() {
    playTone(440, { type: "triangle", dur: 0.1, gain: 0.055, slideTo: 880 });
  },
  shiver() {
    for (let i = 0; i < 4; i++) {
      playTone(i % 2 ? 220 : 255, { type: "triangle", dur: 0.06, gain: 0.04, delay: i * 0.065 });
    }
  },
  turnFlip() {
    playTone(330, { type: "triangle", dur: 0.18, gain: 0.055, delay: 0 });
    playTone(246.94, { type: "triangle", dur: 0.3, gain: 0.06, delay: 0.13 });
  },
  question() {
    playTone(392, { type: "triangle", dur: 0.22, gain: 0.055, slideTo: 640 });
  },
  sparkle() {
    [784, 988, 1175, 1568].forEach((f, i) => {
      playTone(f, { type: "sine", dur: 0.2, gain: 0.042, delay: i * 0.05 });
    });
  },
  drumBeat() {
    [0, 0.2, 0.4].forEach((d) => {
      playTone(130, { type: "sine", dur: 0.12, gain: 0.09, delay: d, slideTo: 70 });
      playNoiseBurst({ dur: 0.07, gain: 0.03, delay: d, freq: 900, q: 1.5 });
    });
  },
  boom() {
    playTone(160, { type: "sawtooth", dur: 0.24, gain: 0.05, slideTo: 68, cutoff: 620 });
  },
  whoosh() {
    playNoiseBurst({ dur: 0.22, gain: 0.05, freq: 950, q: 0.75, delay: 0 });
    playTone(540, { type: "sine", dur: 0.2, gain: 0.036, slideTo: 220 });
  },
  bonk() {
    playTone(260, { type: "triangle", dur: 0.09, gain: 0.085, slideTo: 92 });
    playNoiseBurst({ dur: 0.05, gain: 0.045, freq: 1400, q: 1.4, delay: 0.01 });
  },
  dash() {
    playNoiseBurst({ dur: 0.14, gain: 0.045, freq: 1350, q: 0.9, delay: 0 });
    playNoiseBurst({ dur: 0.12, gain: 0.038, freq: 1650, q: 1.1, delay: 0.1 });
  },
  drop() {
    playTone(680, { type: "sine", dur: 0.22, gain: 0.042, slideTo: 180 });
    playTone(190, { type: "triangle", dur: 0.12, gain: 0.068, delay: 0.2, slideTo: 95 });
  },
  camMove() {
    playTone(210, { type: "sine", dur: 0.24, gain: 0.025, slideTo: 300 });
  },
  spotlight() {
    playTone(523.25, { type: "triangle", dur: 0.18, gain: 0.048, delay: 0 });
    playTone(783.99, { type: "sine", dur: 0.28, gain: 0.042, delay: 0.06 });
  },
  // 鮮明三段音效落差：1=乾拍兩下+逗趣嘆氣 / 2=暖和弦+輕快掌聲 / 3=熱烈滿場掌聲+號角+星光尾韻
  applause(tier = 1) {
    if (tier <= 1) {
      [0.05, 0.46].forEach((d) => playNoiseBurst({ dur: 0.1, gain: 0.038, delay: d, freq: 1050, q: 1.1 }));
      playTone(230, { type: "triangle", dur: 0.32, gain: 0.036, delay: 0.8, slideTo: 145 });
      return;
    }
    if (tier === 2) {
      playTone(392, { type: "triangle", dur: 0.22, gain: 0.052, delay: 0 });
      playTone(523.25, { type: "triangle", dur: 0.3, gain: 0.055, delay: 0.1 });
      for (let i = 0; i < 7; i++) {
        playNoiseBurst({ dur: 0.11, gain: 0.044, delay: 0.08 + i * 0.12 + Math.random() * 0.02, freq: 980 + Math.random() * 750, q: 1.0 });
      }
      return;
    }
    for (let i = 0; i < 15; i++) {
      playNoiseBurst({ dur: 0.12, gain: 0.052, delay: i * 0.085 + Math.random() * 0.02, freq: 950 + Math.random() * 900, q: 0.95 });
    }
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, { type: "triangle", dur: 0.4, gain: 0.062, delay: 0.04 + i * 0.085 });
    });
    playTone(1318.5, { type: "sine", dur: 0.48, gain: 0.045, delay: 0.42 });
  },

  // ── 40 種故事擬聲詞與環境聲音合成器（免音檔、零流量、零版權） ──
  thunder() {
    playTone(110, { type: "sawtooth", dur: 0.48, gain: 0.052, slideTo: 42, cutoff: 280 });
    playNoiseBurst({ dur: 0.24, gain: 0.068, freq: 240, q: 0.6, delay: 0.02 });
    playNoiseBurst({ dur: 0.22, gain: 0.05, freq: 180, q: 0.5, delay: 0.2 });
    playNoiseBurst({ dur: 0.2, gain: 0.032, freq: 150, q: 0.5, delay: 0.36 });
  },
  wind() {
    playNoiseBurst({ dur: 0.24, gain: 0.03, freq: 520, q: 1.8, delay: 0 });
    playNoiseBurst({ dur: 0.24, gain: 0.038, freq: 780, q: 2.0, delay: 0.14 });
    playNoiseBurst({ dur: 0.22, gain: 0.025, freq: 440, q: 1.6, delay: 0.28 });
  },
  leaves() {
    for (let i = 0; i < 4; i++) {
      playNoiseBurst({ dur: 0.08, gain: 0.026, freq: 2400 + i * 260, q: 1.5, delay: i * 0.075 });
    }
  },
  rain() {
    for (let i = 0; i < 6; i++) {
      playNoiseBurst({ dur: 0.07, gain: 0.024, freq: 1800 + Math.random() * 1400, q: 1.2, delay: i * 0.065 });
    }
  },
  drip() {
    playTone(620, { type: "sine", dur: 0.09, gain: 0.055, delay: 0, slideTo: 1180 });
    playTone(540, { type: "sine", dur: 0.09, gain: 0.048, delay: 0.24, slideTo: 1020 });
  },
  splash() {
    playTone(260, { type: "sine", dur: 0.14, gain: 0.052, slideTo: 95 });
    playNoiseBurst({ dur: 0.22, gain: 0.06, freq: 1100, q: 0.7, delay: 0.05 });
    playNoiseBurst({ dur: 0.16, gain: 0.036, freq: 2100, q: 0.9, delay: 0.12 });
  },
  waveSea() {
    playNoiseBurst({ dur: 0.24, gain: 0.024, freq: 380, q: 0.7, delay: 0 });
    playNoiseBurst({ dur: 0.24, gain: 0.038, freq: 620, q: 0.75, delay: 0.15 });
    playNoiseBurst({ dur: 0.22, gain: 0.02, freq: 320, q: 0.65, delay: 0.3 });
  },
  doorbell() {
    playTone(659.25, { type: "triangle", dur: 0.34, gain: 0.075, delay: 0 });
    playTone(523.25, { type: "triangle", dur: 0.48, gain: 0.072, delay: 0.22 });
  },
  bellRing() {
    playTone(1046.5, { type: "sine", dur: 0.42, gain: 0.058, delay: 0 });
    playTone(1568, { type: "sine", dur: 0.34, gain: 0.032, delay: 0.01 });
    playTone(1046.5, { type: "sine", dur: 0.42, gain: 0.05, delay: 0.26 });
  },
  alarm() {
    for (let i = 0; i < 3; i++) {
      playTone(1040, { type: "triangle", dur: 0.08, gain: 0.05, delay: i * 0.13 });
    }
  },
  trainWhistle() {
    playTone(392, { type: "triangle", dur: 0.22, gain: 0.055, delay: 0 });
    playTone(493.88, { type: "triangle", dur: 0.22, gain: 0.042, delay: 0 });
    playTone(392, { type: "triangle", dur: 0.34, gain: 0.055, delay: 0.28 });
    playTone(493.88, { type: "triangle", dur: 0.34, gain: 0.042, delay: 0.28 });
  },
  whistle() {
    for (let i = 0; i < 5; i++) {
      playTone(i % 2 ? 2180 : 2420, { type: "sine", dur: 0.07, gain: 0.038, delay: i * 0.055 });
    }
  },
  carHorn() {
    playTone(349.23, { type: "sawtooth", dur: 0.13, gain: 0.035, delay: 0, cutoff: 1200 });
    playTone(440, { type: "sawtooth", dur: 0.13, gain: 0.03, delay: 0, cutoff: 1200 });
    playTone(349.23, { type: "sawtooth", dur: 0.18, gain: 0.035, delay: 0.18, cutoff: 1200 });
    playTone(440, { type: "sawtooth", dur: 0.18, gain: 0.03, delay: 0.18, cutoff: 1200 });
  },
  knock() {
    [0, 0.16, 0.32].forEach((d) => {
      playTone(175, { type: "triangle", dur: 0.07, gain: 0.085, delay: d, slideTo: 82 });
      playNoiseBurst({ dur: 0.04, gain: 0.04, freq: 920, q: 1.6, delay: d });
    });
  },
  cameraClick() {
    playNoiseBurst({ dur: 0.04, gain: 0.065, freq: 3200, q: 1.2, delay: 0 });
    playNoiseBurst({ dur: 0.05, gain: 0.052, freq: 1900, q: 1.4, delay: 0.065 });
  },
  clockTick() {
    playTone(980, { type: "triangle", dur: 0.03, gain: 0.04, delay: 0 });
    playTone(760, { type: "triangle", dur: 0.03, gain: 0.04, delay: 0.24 });
    playTone(980, { type: "triangle", dur: 0.03, gain: 0.04, delay: 0.48 });
  },
  footsteps() {
    [0, 0.2, 0.4, 0.6].forEach((d, i) => {
      playTone(i % 2 ? 128 : 148, { type: "sine", dur: 0.07, gain: 0.058, delay: d, slideTo: 58 });
      playNoiseBurst({ dur: 0.04, gain: 0.022, freq: 640, q: 1.1, delay: d });
    });
  },
  phoneRing() {
    for (let i = 0; i < 6; i++) {
      playTone(i % 2 ? 960 : 1220, { type: "sine", dur: 0.06, gain: 0.036, delay: i * 0.055 });
    }
  },
  laugh() {
    [520, 620, 740, 660, 820].forEach((f, i) => {
      playTone(f, { type: "triangle", dur: 0.09, gain: 0.048, delay: i * 0.085, slideTo: f * 1.16 });
    });
  },
  tummy() {
    playTone(135, { type: "sine", dur: 0.18, gain: 0.075, delay: 0, slideTo: 82 });
    playTone(98, { type: "triangle", dur: 0.16, gain: 0.065, delay: 0.16, slideTo: 168 });
    playTone(145, { type: "sine", dur: 0.2, gain: 0.06, delay: 0.3, slideTo: 64 });
  },
  snore() {
    playTone(125, { type: "sawtooth", dur: 0.34, gain: 0.03, delay: 0, slideTo: 88, cutoff: 340 });
    playNoiseBurst({ dur: 0.22, gain: 0.028, freq: 380, q: 1.0, delay: 0.12 });
  },
  cry() {
    playTone(540, { type: "triangle", dur: 0.2, gain: 0.048, delay: 0, slideTo: 390 });
    playTone(460, { type: "triangle", dur: 0.26, gain: 0.045, delay: 0.24, slideTo: 310 });
  },
  gasp() {
    playNoiseBurst({ dur: 0.1, gain: 0.038, freq: 1700, q: 1.4, delay: 0 });
    playTone(460, { type: "sine", dur: 0.14, gain: 0.052, delay: 0.02, slideTo: 920 });
  },
  sneeze() {
    playTone(380, { type: "sine", dur: 0.14, gain: 0.045, delay: 0, slideTo: 720 });
    playNoiseBurst({ dur: 0.16, gain: 0.068, freq: 2400, q: 0.85, delay: 0.16 });
  },
  heartbeat() {
    [0, 0.36].forEach((d) => {
      playTone(92, { type: "sine", dur: 0.12, gain: 0.09, delay: d, slideTo: 48 });
      playTone(76, { type: "sine", dur: 0.1, gain: 0.072, delay: d + 0.13, slideTo: 42 });
    });
  },
  whisperShh() {
    playNoiseBurst({ dur: 0.24, gain: 0.036, freq: 3200, q: 1.6, delay: 0 });
  },
  cheerClap() {
    for (let i = 0; i < 6; i++) {
      playNoiseBurst({ dur: 0.09, gain: 0.044, delay: i * 0.09, freq: 1100 + Math.random() * 500, q: 1.0 });
    }
  },
  catMeow() {
    playTone(580, { type: "triangle", dur: 0.18, gain: 0.055, delay: 0, slideTo: 920 });
    playTone(900, { type: "triangle", dur: 0.22, gain: 0.052, delay: 0.16, slideTo: 520 });
  },
  dogBark() {
    playTone(340, { type: "sawtooth", dur: 0.09, gain: 0.042, delay: 0, slideTo: 180, cutoff: 1050 });
    playTone(380, { type: "sawtooth", dur: 0.09, gain: 0.042, delay: 0.16, slideTo: 195, cutoff: 1050 });
  },
  birdChirp() {
    playTone(1760, { type: "sine", dur: 0.08, gain: 0.038, delay: 0, slideTo: 2480 });
    playTone(1980, { type: "sine", dur: 0.09, gain: 0.036, delay: 0.12, slideTo: 2780 });
  },
  duckQuack() {
    playTone(420, { type: "sawtooth", dur: 0.11, gain: 0.038, delay: 0, slideTo: 280, cutoff: 960 });
    playTone(410, { type: "sawtooth", dur: 0.12, gain: 0.038, delay: 0.16, slideTo: 260, cutoff: 960 });
  },
  sheepBaa() {
    for (let i = 0; i < 6; i++) {
      playTone(i % 2 ? 410 : 455, { type: "triangle", dur: 0.065, gain: 0.042, delay: i * 0.05 });
    }
  },
  cowMoo() {
    playTone(155, { type: "sawtooth", dur: 0.42, gain: 0.036, delay: 0, slideTo: 118, cutoff: 420 });
  },
  roar() {
    playTone(145, { type: "sawtooth", dur: 0.3, gain: 0.048, delay: 0, slideTo: 72, cutoff: 520 });
    playNoiseBurst({ dur: 0.24, gain: 0.04, freq: 420, q: 0.7, delay: 0.04 });
  },
  boing() {
    playTone(220, { type: "sine", dur: 0.12, gain: 0.065, delay: 0, slideTo: 520 });
    playTone(500, { type: "sine", dur: 0.12, gain: 0.052, delay: 0.1, slideTo: 260 });
    playTone(280, { type: "sine", dur: 0.14, gain: 0.04, delay: 0.2, slideTo: 420 });
  },
  crashBang() {
    playTone(150, { type: "triangle", dur: 0.18, gain: 0.095, delay: 0, slideTo: 52 });
    playNoiseBurst({ dur: 0.18, gain: 0.072, freq: 880, q: 0.7, delay: 0 });
    playNoiseBurst({ dur: 0.14, gain: 0.042, freq: 2400, q: 1.0, delay: 0.04 });
  },
  magic() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => {
      playTone(f, { type: "sine", dur: 0.24, gain: 0.038, delay: i * 0.048 });
    });
  },
  popBubble() {
    playTone(360, { type: "sine", dur: 0.07, gain: 0.058, delay: 0, slideTo: 980 });
  },
  sizzle() {
    for (let i = 0; i < 4; i++) {
      playNoiseBurst({ dur: 0.11, gain: 0.03, freq: 3400 + Math.random() * 800, q: 0.8, delay: i * 0.09 });
    }
  },
  crunch() {
    playNoiseBurst({ dur: 0.06, gain: 0.058, freq: 2200, q: 1.3, delay: 0 });
    playNoiseBurst({ dur: 0.07, gain: 0.052, freq: 1650, q: 1.2, delay: 0.09 });
    playNoiseBurst({ dur: 0.05, gain: 0.044, freq: 2600, q: 1.4, delay: 0.19 });
  },

  // 依文章出現順序偵測最多 4 個不重複的擬聲／聲音描寫音效（零外掛、純文字即時配音！）
  findSoundCues(rawText = "") {
    const text = String(rawText || "");
    if (!text) return [];
    const rules = [
      { id: "thunder", re: /轟隆隆?|打雷|雷聲|\bthunder\b/i },
      { id: "doorbell", re: /叮咚|門鈴|\bding[- ]?dong\b|\bdoorbell\b/i },
      { id: "bellRing", re: /鈴鐺|鐘響|噹噹|叮鈴|\bchime\b|\bbell\b/i },
      { id: "whistle", re: /吹哨|哨子|哨聲|\bwhistle\b/i },
      { id: "trainWhistle", re: /嘟嘟|鳴笛|汽笛|小火車|\bchoo\b|\btrain\b/i },
      { id: "carHorn", re: /喇叭|叭叭|逼叭|\bhonk\b|\bhorn\b/i },
      { id: "alarm", re: /鬧鐘|嗶嗶|逼逼|\bbeep\b|\balarm\b/i },
      { id: "knock", re: /敲門|咚咚|叩叩|\bknock\b/i },
      { id: "cameraClick", re: /咔嚓|喀嚓|拍照|快門|\bclick\b|\bsnap\b/i },
      { id: "clockTick", re: /嘀嗒|時鐘|\btick\b/i },
      { id: "phoneRing", re: /電話響|鈴鈴|\bring\b/i },
      { id: "tummy", re: /咕嚕咕嚕|咕嚕|肚子.{0,2}叫|餓扁|\brumble\b/i },
      { id: "heartbeat", re: /心跳|撲通撲通|像打鼓|\bheartbeat\b/i },
      { id: "laugh", re: /哈哈大笑|哈哈|嘻嘻|咯咯|笑得肚子痛|大笑|笑聲|\blaugh(?:s|ed|ing)?\b|\bgiggle\b/i },
      { id: "snore", re: /呼嚕|打呼|睡著|\bsnore\b/i },
      { id: "cry", re: /嗚嗚|哭聲|掉眼淚|哭喪|\bcry(?:ing)?\b|\bsob\b/i },
      { id: "sneeze", re: /哈啾|阿啾|噴嚏|打嗝|\bsneeze\b|\bhiccup\b/i },
      { id: "gasp", re: /嚇一跳|倒抽|\bgasp\b|\bwhoa\b/i },
      { id: "whisperShh", re: /靜悄悄|小聲嘀咕|壓低聲音|噓|\bshh\b/i },
      { id: "cheerClap", re: /拍手|鼓掌|歡呼|\bcheer(?:s|ed|ing)?\b|\bclap\b/i },
      { id: "catMeow", re: /喵喵|貓叫|\bmeow\b/i },
      { id: "dogBark", re: /汪汪|狗叫|\bbark\b|\bwoof\b/i },
      { id: "birdChirp", re: /啾啾|吱吱|鳥叫|\bchirp\b|\btweet\b/i },
      { id: "duckQuack", re: /呱呱|鴨子|\bquack\b|\bribbit\b/i },
      { id: "sheepBaa", re: /咩咩|\bbaa\b/i },
      { id: "cowMoo", re: /哞|\bmoo\b/i },
      { id: "roar", re: /咆哮|大吼|怒吼|\broar\b/i },
      { id: "splash", re: /撲通|濺起|水花|\bsplash\b/i },
      { id: "rain", re: /嘩啦|大雨|下雨|\brain\b/i },
      { id: "drip", re: /滴答|水滴|\bdrip\b/i },
      { id: "waveSea", re: /海浪|浪花|濤聲|\bocean\b/i },
      { id: "leaves", re: /沙沙|飄落|\brustl/i },
      { id: "wind", re: /呼呼|微風|冷風|刮起|\bwind\b|\bbreeze\b/i },
      { id: "footsteps", re: /腳步|踏步|噠噠|\bfootsteps?\b/i },
      { id: "crashBang", re: /砰一聲|重重砸|砰|碰|撞|\bcrash\b|\bbang\b/i },
      { id: "boing", re: /彈簧|\bboing\b/i },
      { id: "magic", re: /亮晶晶|閃光|魔法|叮[！!]?|\bmagic\b/i },
      { id: "popBubble", re: /啵|泡泡|\bbubble\b/i },
      { id: "sizzle", re: /滋滋|嘶嘶|剛出爐|\bsizzle\b/i },
      { id: "crunch", re: /咔滋|喀滋|脆脆|\bcrunch\b/i },
    ];
    const hits = [];
    for (const r of rules) {
      const m = text.match(r.re);
      if (m && typeof theaterAudio[r.id] === "function") {
        hits.push({ id: r.id, idx: m.index ?? 0 });
      }
    }
    hits.sort((a, b) => a.idx - b.idx);
    return hits.slice(0, 4).map((h) => h.id);
  },
  playSoundCue(id) {
    if (typeof theaterAudio[id] === "function") theaterAudio[id]();
  },

  dispose() {
    theaterAudio.stopAll();
    if (_ctx) {
      _ctx.close().catch(() => {});
      _ctx = null;
      _masterGain = null;
      _noiseBuf = null;
    }
  },
};
