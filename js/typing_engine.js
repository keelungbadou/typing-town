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

  const isPunct = (ch) => /[\s\u3000，。！？、；：「」『』（）(),.!?;:'"~～—…·]/.test(ch);

  const states = [];
  const wrongChars = [];
  let j = 0;
  let correctCount = 0;
  let comparedCount = 0;

  for (let i = 0; i < tgt.length; i++) {
    const ch = tgt[i];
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
 * 建立 IME 安全的輸入綁定器
 */
export function attachImeSafeInput(inputEl, { onProgress, onSubmit, onCancel }) {
  let composing = false;
  let startedAt = 0;

  const resetTimer = () => { startedAt = 0; };
  const getElapsedSec = () => (startedAt > 0 ? Math.max(0.4, (performance.now() - startedAt) / 1000) : 0);

  const handleCompStart = () => { composing = true; };
  const handleCompEnd = () => {
    composing = false;
    if (!startedAt && inputEl.value.trim().length > 0) startedAt = performance.now();
    onProgress?.(inputEl.value, false);
  };
  const handleInput = () => {
    if (composing) {
      onProgress?.(inputEl.value, true);
      return;
    }
    if (!startedAt && inputEl.value.trim().length > 0) startedAt = performance.now();
    onProgress?.(inputEl.value, false);
  };
  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onCancel?.();
      return;
    }
    if (e.key === "Enter" && !composing && !e.isComposing) {
      e.preventDefault();
      onSubmit?.(inputEl.value, getElapsedSec());
    }
  };

  inputEl.addEventListener("compositionstart", handleCompStart);
  inputEl.addEventListener("compositionend", handleCompEnd);
  inputEl.addEventListener("input", handleInput);
  inputEl.addEventListener("keydown", handleKeyDown);

  return {
    resetTimer,
    getElapsedSec,
    isComposing: () => composing,
    destroy: () => {
      inputEl.removeEventListener("compositionstart", handleCompStart);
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
  let req = 100;
  while (rem >= req) {
    rem -= req;
    lv++;
    req = 100 + (lv - 1) * 40;
  }
  return { level: lv, rem, req };
}

export function getRankTitle(xp) {
  const n = Number(xp) || 0;
  if (n >= 6000) return { title: "王者", icon: "👑" };
  if (n >= 3500) return { title: "宗師", icon: "⚔️" };
  if (n >= 1800) return { title: "賢者", icon: "🔭" };
  if (n >= 900) return { title: "菁英", icon: "🚩" };
  if (n >= 400) return { title: "先鋒", icon: "✉️" };
  if (n >= 180) return { title: "新星", icon: "🌟" };
  if (n >= 60) return { title: "學徒", icon: "📘" };
  return { title: "平民", icon: "🌱" };
}
