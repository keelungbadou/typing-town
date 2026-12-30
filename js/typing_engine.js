// IME 安全的中文/英文雙語打字比對與數據統計引擎
// 專為台灣注音（及倉頡、無蝦米、英文）輸入法設計

export function normalizeText(raw, { loose = true, lang = "zh" } = {}) {
  let s = String(raw || "").trim();
  if (loose) {
    // 忽略全半形空白與常見標點差異，避免初學者因標點卡死
    s = s.replace(/[\s\u3000]+/g, lang === "en" ? " " : "");
    s = s.replace(/[，。！？、；：「」『』（）(),.!?;:'"~～—…·]/g, "");
  }
  if (lang === "en") {
    s = s.toLowerCase();
  }
  return s;
}

/**
 * 計算逐字比對狀態（用於高亮顯示）
 * 回傳 { states: ['ok'|'err'|'pending'], matchedLen, totalLen, accuracy, isComplete, wrongChars }
 */
export function compareTypingProgress(target, typed, { loose = true, lang = "zh" } = {}) {
  const tgt = String(target || "");
  const cur = String(typed || "");
  const normTgt = normalizeText(tgt, { loose, lang });
  const normCur = normalizeText(cur, { loose, lang });

  const isSpace = (ch) => /[\s\u3000]/.test(ch);
  const isPunct = (ch) => /[，。！？、；：「」『』（）(),.!?;:'"~～—…·]/.test(ch);

  const states = [];
  const wrongChars = [];
  let j = 0;
  let correctCount = 0;
  let comparedCount = 0;

  for (let i = 0; i < tgt.length; i++) {
    const ch = tgt[i];
    if (loose && isSpace(ch)) {
      if (lang === "en") {
        // normalizeText keeps single spaces in English: consume matching space so words stay aligned!
        if (j < normCur.length && normCur[j] === " ") {
          j++;
          states.push("ok");
        } else {
          states.push(j >= normCur.length ? "pending" : "ok");
        }
      } else {
        states.push(j > 0 && j >= normCur.length ? "pending" : "ok");
      }
      continue;
    }
    if (loose && isPunct(ch)) {
      states.push(j > 0 && j >= normCur.length ? "pending" : "ok");
      continue;
    }
    if (j >= normCur.length) {
      states.push("pending");
    } else {
      const a = lang === "en" ? ch.toLowerCase() : ch;
      const b = normCur[j];
      comparedCount++;
      if (a === b) {
        states.push("ok");
        correctCount++;
      } else {
        states.push("err");
        wrongChars.push(ch);
      }
      j++;
    }
  }

  const accuracy = comparedCount > 0 ? Math.round((correctCount / comparedCount) * 100) : 100;
  const isComplete = normTgt.length > 0 && normCur === normTgt;

  return {
    states,
    matchedLen: correctCount,
    totalLen: Math.max(1, normTgt.length),
    accuracy,
    isComplete,
    hasError: wrongChars.length > 0,
    wrongChars,
  };
}

/**
 * 編輯距離（用來分辨「打預設句時打錯字」vs「真的想自由聊天叫 AI」）
 */
export function levenshteinDist(a, b) {
  const s = String(a || "");
  const t = String(b || "");
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const curr = [i];
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[n];
}

/**
 * 判斷學生送出的內容是：
 * - "exact": 完全符合預設練習句（不叫 AI，直接換下一組內建句子）
 * - "typo":  明顯在打預設練習句但有錯字/漏字/多字（不叫 AI，提示錯字讓學生修正）
 * - "free":  非預設句子的自由對話或提問（才呼叫 AI 回應）
 */
export function classifyTypingIntent(target, typed, { lang = "zh" } = {}) {
  const normTgt = normalizeText(target, { loose: true, lang });
  const normCur = normalizeText(typed, { loose: true, lang });
  if (!normTgt || !normCur) {
    return { mode: "free", similarity: 0, cmp: null, diffChars: [], lengthDiff: 0 };
  }
  if (normCur === normTgt) {
    return { mode: "exact", similarity: 1, cmp: null, diffChars: [], lengthDiff: 0 };
  }

  const trimmed = String(typed || "").trim();
  const hasQuestionCue = lang === "zh"
    ? /[嗎呢？?]|^(請問|什麼|怎麼|哪裡|為什麼|有沒有|可以|我想問|幫我)/.test(trimmed)
    : /\?|^(what|where|when|who|why|how|can|do|does|is|are)\b/i.test(trimmed);
  const tgtHasQuestion = lang === "zh"
    ? /[嗎呢？?]/.test(String(target || ""))
    : /\?/.test(String(target || ""));

  const dist = levenshteinDist(normTgt, normCur);
  const maxLen = Math.max(normTgt.length, normCur.length);
  const similarity = maxLen > 0 ? 1 - dist / maxLen : 0;

  const tgtSet = new Set([...normTgt]);
  let shared = 0;
  for (const ch of normCur) {
    if (tgtSet.has(ch)) shared++;
  }
  const overlapRatio = normCur.length > 0 ? shared / normCur.length : 0;

  const isCloseLen = normCur.length >= Math.max(1, Math.floor(normTgt.length * 0.5))
    && normCur.length <= Math.ceil(normTgt.length * 1.45);

  const looksLikeTypo = (!hasQuestionCue || tgtHasQuestion || similarity >= 0.72)
    && isCloseLen
    && (
      (normTgt.length <= 4 && similarity >= 0.5)
      || (normTgt.length >= 5 && (
        similarity >= 0.45
        || (overlapRatio >= 0.55 && normCur.length >= Math.floor(normTgt.length * 0.65))
      ))
    );

  if (looksLikeTypo) {
    const cmp = compareTypingProgress(target, typed, { loose: true, lang });
    const diffChars = [];
    if (normTgt.length === normCur.length) {
      for (let i = 0; i < normTgt.length; i++) {
        if (normTgt[i] !== normCur[i]) diffChars.push({ got: normCur[i], exp: normTgt[i] });
      }
    }
    return {
      mode: "typo",
      similarity,
      cmp,
      diffChars,
      lengthDiff: normCur.length - normTgt.length,
    };
  }

  return { mode: "free", similarity, cmp: null, diffChars: [], lengthDiff: 0 };
}

/**
 * 打字選選項（Typing-to-Select Menu）：
 * 依學生已輸入的前綴，找出最匹配的選項並回傳各選項匹配狀態
 */
export function matchChoiceByTyping(choices, typed, { lang = "zh" } = {}) {
  const normCur = normalizeText(typed, { loose: true, lang });
  if (!normCur) {
    return { exact: null, bestIdx: -1, scores: choices.map(() => 0) };
  }
  let exact = null;
  let bestIdx = -1;
  let bestScore = 0;
  const scores = [];

  for (let i = 0; i < choices.length; i++) {
    const ch = choices[i];
    const label = ch.text || ch.nameZh || ch.nameEn || "";
    const normLabel = normalizeText(label, { loose: true, lang });
    const numMatch = normCur === String(i + 1);
    if (numMatch || normCur === normLabel) {
      exact = ch;
      bestIdx = i;
      bestScore = 100;
      scores.push(100);
      continue;
    }
    let prefix = 0;
    while (prefix < normCur.length && prefix < normLabel.length && normCur[prefix] === normLabel[prefix]) {
      prefix++;
    }
    const score = normLabel.length > 0 && prefix === normCur.length ? Math.round((prefix / normLabel.length) * 95) : 0;
    scores.push(score);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return { exact, bestIdx, scores };
}

/**
 * 建立 IME 安全的輸入綁定器（內建防貼上／防拖放／防語音輸入按鍵比對）
 */
export function attachImeSafeInput(inputEl, { onProgress, onSubmit, onCancel, isExempt, onBlocked, strictAntiVoice = false }) {
  let composing = false;
  let startedAt = 0;
  let prevVal = String(inputEl?.value || "");
  let keyCount = 0;
  let compCount = 0;
  let keysSinceInput = 0;
  let lastCompAt = 0;

  const isBypassed = () => Boolean(typeof isExempt === "function" && isExempt());
  const countCleanChars = (s) => String(s || "").replace(/[\s\u3000，。！？、；：「」『』（）(),.!?;:'"~～—…·]/g, "").length;
  const resetCounters = () => {
    startedAt = 0;
    keyCount = 0;
    compCount = 0;
    keysSinceInput = 0;
    prevVal = String(inputEl?.value || "");
  };
  const resetTimer = () => { resetCounters(); };
  const getElapsedSec = () => (startedAt > 0 ? Math.max(0.4, (performance.now() - startedAt) / 1000) : 0);

  const checkAntiCheat = (val = inputEl?.value || "") => {
    if (isBypassed() || !strictAntiVoice) return { ok: true, reason: "" };
    const len = countCleanChars(val);
    if (len < 6) return { ok: true, reason: "" };
    // 若已有任何 IME 組字／候選詞選取或按鍵紀錄，避免誤殺觸控大屏／手機／新注音整詞輸出
    if (compCount > 0 && (keyCount + compCount) >= 1) return { ok: true, reason: "" };
    const minEvents = Math.max(2, Math.floor(len * 0.35));
    if ((keyCount + compCount) < minEvents) {
      return { ok: false, reason: "voice" };
    }
    return { ok: true, reason: "" };
  };

  const handlePaste = (e) => {
    if (isBypassed()) return;
    e.preventDefault();
    onBlocked?.("paste");
  };
  const handleDrop = (e) => {
    if (isBypassed()) return;
    e.preventDefault();
    onBlocked?.("paste");
  };
  const handleCompStart = () => {
    composing = true;
    compCount += 1;
    lastCompAt = Date.now();
  };
  const handleCompUpdate = () => {
    compCount += 1;
    lastCompAt = Date.now();
  };
  const handleCompEnd = () => {
    composing = false;
    compCount += 1;
    lastCompAt = Date.now();
    prevVal = String(inputEl.value || "");
    keysSinceInput = 0;
    if (!startedAt && inputEl.value.trim().length > 0) startedAt = performance.now();
    onProgress?.(inputEl.value, false);
  };
  const handleInput = (e) => {
    const curVal = String(inputEl.value || "");
    const inputType = String(e?.inputType || "");
    if (!isBypassed()) {
      if (inputType === "insertFromPaste" || inputType === "insertFromDrop" || inputType === "insertFromPasteAsQuotation") {
        inputEl.value = prevVal;
        onBlocked?.("paste");
        return;
      }
      if (inputType === "insertFromDictation") {
        inputEl.value = prevVal;
        onBlocked?.("voice");
        return;
      }
      if (inputType === "insertCompositionText" || inputType === "insertReplacementText" || inputType === "insertFromComposition") {
        compCount += 1;
        lastCompAt = Date.now();
      }
      const deltaLen = countCleanChars(curVal) - countCleanChars(prevVal);
      const fromRecentComp = (Date.now() - lastCompAt) <= 2500;
      if (!composing && !fromRecentComp && deltaLen >= 6 && keysSinceInput <= 1) {
        inputEl.value = prevVal;
        keysSinceInput = 0;
        onBlocked?.("voice");
        return;
      }
    }
    prevVal = curVal;
    keysSinceInput = 0;
    if (!curVal) {
      keyCount = 0;
      compCount = 0;
      startedAt = 0;
    }
    if (composing) {
      onProgress?.(curVal, true);
      return;
    }
    if (!startedAt && curVal.trim().length > 0) startedAt = performance.now();
    onProgress?.(curVal, false);
  };
  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      if (composing || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      onCancel?.();
      return;
    }
    if (e.key === "Enter" && !composing && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      const chk = checkAntiCheat(inputEl.value);
      if (!chk.ok) {
        onBlocked?.(chk.reason);
        return;
      }
      onSubmit?.(inputEl.value, getElapsedSec());
      setTimeout(() => {
        if (!String(inputEl.value || "").trim()) resetCounters();
      }, 0);
      return;
    }
    const ignoreKey = e.ctrlKey || e.metaKey || e.altKey
      || ["Shift", "Control", "Alt", "Meta", "CapsLock", "Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key);
    if (!ignoreKey) {
      keyCount += 1;
      keysSinceInput += 1;
    }
  };

  inputEl.addEventListener("paste", handlePaste);
  inputEl.addEventListener("drop", handleDrop);
  inputEl.addEventListener("compositionstart", handleCompStart);
  inputEl.addEventListener("compositionupdate", handleCompUpdate);
  inputEl.addEventListener("compositionend", handleCompEnd);
  inputEl.addEventListener("input", handleInput);
  inputEl.addEventListener("keydown", handleKeyDown);

  return {
    resetTimer,
    getElapsedSec,
    checkAntiCheat,
    isComposing: () => composing,
    destroy: () => {
      inputEl.removeEventListener("paste", handlePaste);
      inputEl.removeEventListener("drop", handleDrop);
      inputEl.removeEventListener("compositionstart", handleCompStart);
      inputEl.removeEventListener("compositionupdate", handleCompUpdate);
      inputEl.removeEventListener("compositionend", handleCompEnd);
      inputEl.removeEventListener("input", handleInput);
      inputEl.removeEventListener("keydown", handleKeyDown);
    },
  };
}

export function calcSpeedMetric(charCount, elapsedSec, lang = "zh") {
  const mins = Math.max(0.02, elapsedSec / 60);
  if (lang === "en") {
    return { value: Math.round((charCount / 5) / mins), unit: "WPM" };
  }
  return { value: Math.round(charCount / mins), unit: "字/分" };
}

export function calcLevelFromXp(xp) {
  let lv = 1;
  let rem = Math.max(0, Number(xp) || 0);
  let req = 150;
  while (rem >= req) {
    rem -= req;
    lv++;
    req = 150 + (lv - 1) * 100;
  }
  return { level: lv, rem, req };
}

export const RANK_TIERS = [
  { title: "王者", icon: "👑" }, // #1 (唯一站高台)
  { title: "領主", icon: "🏆" }, // #2
  { title: "宗師", icon: "⚔️" }, // #3
  { title: "導師", icon: "📜" }, // #4
  { title: "賢者", icon: "🔭" }, // #5
  { title: "騎士", icon: "🛡️" }, // #6–#7
  { title: "菁英", icon: "🚩" }, // #8–#9
  { title: "先鋒", icon: "✉️" }, // #10–#11
  { title: "新星", icon: "🌟" }, // #12–#13
  { title: "旅者", icon: "🧭" }, // #14–#15
  { title: "學徒", icon: "📘" }, // #16
  { title: "平民", icon: "🌱" }, // #17+
];

/**
 * 依絕對名次決定 12 階稱號（不再用百分比拉寬，避免全校人數多時整排撞稱號、叫不到下屬；前 16 名永遠不含平民）
 * - #1 王者 / #2 領主 / #3 宗師 / #4 導師 / #5 賢者
 * - #6–#7 騎士 / #8–#9 菁英 / #10–#11 先鋒 / #12–#13 新星 / #14–#15 旅者 / #16 學徒
 * - #17 以後為平民
 */
export function getRankByStanding(rank1Based, totalCount) {
  const r = Math.max(1, Math.floor(Number(rank1Based) || 1));
  if (r === 1) return RANK_TIERS[0];
  if (r === 2) return RANK_TIERS[1];
  if (r === 3) return RANK_TIERS[2];
  if (r === 4) return RANK_TIERS[3];
  if (r === 5) return RANK_TIERS[4];
  if (r <= 7) return RANK_TIERS[5];
  if (r <= 9) return RANK_TIERS[6];
  if (r <= 11) return RANK_TIERS[7];
  if (r <= 13) return RANK_TIERS[8];
  if (r <= 15) return RANK_TIERS[9];
  if (r === 16) return RANK_TIERS[10];
  return RANK_TIERS[11];
}

export function buildStandingRankMap(players) {
  const sorted = [...(Array.isArray(players) ? players : [])]
    .filter((p) => p && p.uid)
    .sort((a, b) => (Number(b.xp || 0) - Number(a.xp || 0))
      || (Number(b.bestCpm || 0) - Number(a.bestCpm || 0))
      || String(a.uid).localeCompare(String(b.uid)));
  const total = sorted.length;
  const map = new Map();
  sorted.forEach((p, i) => {
    const rank = i + 1;
    const tier = getRankByStanding(rank, total);
    map.set(p.uid, { rank, total, title: tier.title, icon: tier.icon });
  });
  return { sorted, total, map };
}

// 舊介面相容（未帶榜單時預設平民）
export function getRankTitle() {
  return RANK_TIERS[11];
}

/**
 * 計算同班級正規化打字評分（70～95 分，去高分極端值 P90）
 * 公平修正基準：努力量 50%（開根號防極端值）＋正確率 35%（防少句灌水）＋平均速度 15%（防短句爆衝）
 * 回傳 { score: number|null, classSize: number, mode: "class"|"solo"|"empty" }
 */
function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * Math.max(0, Math.min(1, p));
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function trimHighCap(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length < 4) return sorted[sorted.length - 1];
  const q1 = percentile(sorted, 0.25);
  const q3 = percentile(sorted, 0.75);
  const iqr = q3 - q1;
  const fence = q3 + 1.5 * Math.max(iqr, q3 * 0.12);
  const trimmed = sorted.filter((v) => v <= fence);
  return trimmed.length >= 2 ? trimmed[trimmed.length - 1] : percentile(sorted, 0.9);
}

export function computeClassTypingScore(target, allPlayers, lang = "zh") {
  const key = lang === "en" ? "en" : "zh";
  const speedCap = key === "en" ? 200 : 80;
  const pickBucket = (p) => {
    const b = p?.typingStats?.[key] || {};
    const ok = Math.max(0, Number(b.correctChars) || 0);
    const err = Math.max(0, Number(b.wrongChars) || 0);
    const totC = Math.max(0, Number(b.totalChars) || 0);
    const totS = Math.max(0, Number(b.totalSec) || 0);
    const rounds = Math.max(0, Number(b.rounds) || 0);
    const best = Math.max(0, Number(b.bestCpm) || 0);
    const avgSpd = totS > 0 && totC > 0 ? Math.min(speedCap, (totC / totS) * 60) : Math.min(speedCap, best);
    const hasPractice = ok > 0 || err > 0 || rounds > 0;
    const effort = ok > 0 ? ok : (rounds * 8);
    // 貝葉斯少樣本平滑（先驗 20 字 @ 72%），避免只打 1 句 100% 正確率壓過努力多練的同學
    const smoothAcc = (ok + 20 * 0.72) / (ok + err + 20);
    return { hasPractice, effort, sqrtEffort: Math.sqrt(effort), smoothAcc, avgSpd };
  };

  const me = pickBucket(target);
  if (!me.hasPractice) {
    return { score: null, classSize: 0, mode: "empty" };
  }

  const myCls = String(target?.className || "").trim();
  const peers = (Array.isArray(allPlayers) ? allPlayers : [])
    .filter((p) => p && (p.role || "student") === "student")
    .filter((p) => (myCls ? String(p.className || "").trim() === myCls : true))
    .map((p) => ({ uid: p.uid, ...pickBucket(p) }))
    .filter((x) => x.hasPractice);

  const meIncluded = target?.uid ? peers.some((p) => p.uid === target.uid) : false;
  const group = meIncluded ? peers : [...peers, { uid: target?.uid || "__me__", ...me }];

  // 去除高分極端值（Tukey 上界 Q3 + 1.5×IQR），超過基準者直接以 95 分計算
  const capSqrtEffort = Math.max(Math.sqrt(120), trimHighCap(group.map((x) => x.sqrtEffort)));
  const capSpd = Math.max(key === "en" ? 80 : 30, trimHighCap(group.map((x) => x.avgSpd)));

  const calcRaw = (x) => {
    const effNorm = Math.min(1, x.sqrtEffort / capSqrtEffort);
    const spdNorm = Math.min(1, x.avgSpd / capSpd);
    return 0.50 * effNorm + 0.35 * x.smoothAcc + 0.15 * spdNorm;
  };

  const myRaw = calcRaw(me);
  if (group.length < 2) {
    return { score: Math.round(70 + 25 * Math.max(0, Math.min(1, myRaw))), classSize: 1, mode: "solo" };
  }

  const raws = group.map(calcRaw);
  const minRaw = Math.min(...raws);
  const capRaw = trimHighCap(raws);
  if (capRaw <= minRaw) {
    return { score: Math.round(70 + 25 * Math.max(0, Math.min(1, myRaw))), classSize: group.length, mode: "class" };
  }
  const norm = Math.max(0, Math.min(1, (myRaw - minRaw) / (capRaw - minRaw)));
  return {
    score: Math.max(70, Math.min(95, Math.round(70 + 25 * norm))),
    classSize: group.length,
    mode: "class",
  };
}
