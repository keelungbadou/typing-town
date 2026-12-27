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
