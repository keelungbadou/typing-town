// 《紙雕小鎮：小鎮劇場》零成本本地預解析器 & AI 嚴格白名單過濾器（經 Debug/Edu 審查精修）

import {
  THEATER_ACTORS,
  THEATER_ACTIONS,
  THEATER_RHETORIC,
  THEATER_PROPS,
  THEATER_ACTION_IDS,
  THEATER_RHETORIC_ONLY_IDS,
  THEATER_PATTERN_IDS,
  getTheaterActorById,
} from "./theater_data.js";

function cleanText(raw) {
  return String(raw || "").trim().slice(0, 260);
}

// 最長關鍵字優先 + 區間遮罩（避免「熊貓」誤中「熊」、「生氣蔡老師」誤中「蔡老師」）
function buildSpanMatcher(items, { useLower = false } = {}) {
  const entries = [];
  for (const item of items) {
    const keys = [item.name, ...(item.aliases || [])].filter(Boolean);
    for (const k of keys) {
      entries.push({ id: item.id, key: useLower ? k.toLowerCase() : k });
    }
  }
  entries.sort((a, b) => b.key.length - a.key.length);
  return entries;
}

function matchWithMask(text, entries, { useLower = false } = {}) {
  const src = useLower ? text.toLowerCase() : text;
  const used = new Array(src.length).fill(false);
  const found = [];
  for (const { id, key } of entries) {
    let from = 0;
    while (from < src.length) {
      const idx = src.indexOf(key, from);
      if (idx < 0) break;
      let overlaps = false;
      for (let i = idx; i < idx + key.length; i++) {
        if (used[i]) { overlaps = true; break; }
      }
      if (!overlaps) {
        for (let i = idx; i < idx + key.length; i++) used[i] = true;
        if (!found.includes(id)) found.push(id);
        break;
      }
      from = idx + 1;
    }
  }
  return found;
}

function detectActors(text, castIds = []) {
  const pool = castIds.length
    ? THEATER_ACTORS.filter((a) => castIds.includes(a.id))
    : THEATER_ACTORS;
  const inCast = matchWithMask(text, buildSpanMatcher(pool));
  if (inCast.length) return inCast;
  const anyActor = matchWithMask(text, buildSpanMatcher(THEATER_ACTORS));
  if (anyActor.length) return anyActor;
  return [castIds[0] || "player"];
}

function detectProps(text) {
  return matchWithMask(text, buildSpanMatcher(THEATER_PROPS, { useLower: true }), { useLower: true });
}

function extractDialogue(text) {
  // 嚴格配對同一組開關引號
  const qPairs = [
    /「([^」]{1,90})」/,
    /『([^』]{1,90})』/,
    /“([^”]{1,90})”/,
    /"([^"]{1,90})"/,
  ];
  for (const re of qPairs) {
    const m = text.match(re);
    if (m) {
      const q = m[1].trim();
      const isWhisper = /小聲|悄悄|低語|輕聲|whisper/i.test(text);
      const isShout = /大喊|怒吼|大叫|驚呼|shout|[！!]{1,}/.test(text) && !isWhisper;
      return { text: q, bubble: isWhisper ? "whisper" : (isShout ? "shout" : "round") };
    }
  }
  // 零碎句容錯：排除「聽說、據說、解說、說明、說法、說話、說說、說不定、請問、疑問、問題、叫作、叫做」
  const shortSay = text.match(/(?<![聽據解請疑說])(?:說|喊|問|叫)(?!明|不定|法|話|說|到|穿|破|題|作|做|號|書)\s*[:：]?\s*([^\s，,。！？!?]{1,18})/);
  if (shortSay && shortSay[1]) {
    return { text: shortSay[1].trim(), bubble: "round" };
  }
  return null;
}

function buildGuidedSample(mainActorId, lang, tier) {
  const actor = getTheaterActorById(mainActorId || "npc_bunny");
  const name = actor?.id === "player" ? "奶霜兔" : (actor?.name || "奶霜兔");
  if (lang === "en") {
    if (tier <= 1) return `${name} waves happily and says, "Hello! Nice to meet you!"`;
    return `Look! ${name} is jumping excitedly, "I feel happy because the sunshine is warm!"`;
  }
  if (tier <= 1) return `${name}開心地揮揮手說：「早安，今天真開心！」`;
  if (tier === 2) return `${name}蹦蹦跳跳地走上前，眼睛亮晶晶的，彷彿看見兩顆閃閃發光的小星星！`;
  return "可以試試在下一幕加入一個小小的「轉折」或「設問」，讓故事更有起伏喔！";
}

export function parseSceneLocally(rawText, { castIds = [], lang = "zh", usedSample = false } = {}) {
  const text = cleanText(rawText);
  if (!text) {
    return {
      ok: true,
      fallback: true,
      performanceTier: 1,
      originalEligible: !usedSample,
      detectedRhetoric: [],
      detectedPatterns: [],
      actions: [],
      stageFx: [],
      adaptedNotes: [],
      stageFeedback: "先寫下這一幕發生了什麼事吧！就算只有幾個詞，也能先彩排看看喔。",
      guidedPrompts: ["誰登場了？", "他做了什麼動作或說了什麼話？"],
      vocabHints: lang === "en" ? ["happily", "waving", "excited"] : ["蹦蹦跳跳", "開開心心", "揮揮手"],
      sampleSentence: buildGuidedSample(castIds[0], lang, 1),
    };
  }

  const actors = detectActors(text, castIds);
  const mainActor = actors[0];
  const props = detectProps(text);
  const dialogue = extractDialogue(text);

  // 偵測 16 動作
  const matchedActionDefs = [];
  for (const act of THEATER_ACTIONS) {
    if (act.regex && act.regex.test(text)) {
      matchedActionDefs.push(act);
    }
  }

  // 偵測 18 修辭與句型
  const detectedRhetoric = [];
  const detectedPatterns = [];
  const stageFx = [];
  const hasEnCue = lang === "en" || /\bhi\b|\bhello\b|[a-zA-Z]{3,}/i.test(text);
  for (const r of THEATER_RHETORIC) {
    if (lang === "en" && r.lang === "zh") continue;
    if (lang !== "en" && r.lang === "en" && !hasEnCue) continue;
    if (r.regex && r.regex.test(text)) {
      if (r.group === "rhetoric") detectedRhetoric.push(r.id);
      else detectedPatterns.push(r.id);
      if (r.fx && !stageFx.includes(r.fx)) stageFx.push(r.fx);
    }
  }

  // 編排簡易時間軸
  const actions = [];
  let t = 0.0;
  const maxBodyActions = matchedActionDefs.slice(0, 4);
  if (!maxBodyActions.length && !dialogue) {
    actions.push({ t: 0.0, actor: mainActor, cmd: "enter_left", note: "登場" });
    t += 0.9;
  } else {
    for (let i = 0; i < maxBodyActions.length; i++) {
      const act = maxBodyActions[i];
      const actor = (act.id === "enter_right" && actors[1]) ? actors[1] : mainActor;
      const entry = { t: Number(t.toFixed(2)), actor, cmd: act.id, note: act.name };
      if (act.id === "prop_spotlight" && props[0]) entry.propId = props[0];
      actions.push(entry);
      t += act.category === "move" ? 0.85 : 0.65;
    }
  }
  if (dialogue) {
    actions.push({
      t: Number(t.toFixed(2)),
      actor: mainActor,
      cmd: "say",
      text: dialogue.text,
      bubble: dialogue.bubble,
    });
  }

  // 公平評分：避免重疊標籤雙重計分，讓「純寫景 2+ 修辭」與「豐富對話」都能衝上 3 級
  const uniqueRhetoric = new Set(detectedRhetoric);
  const nonOverlapPatterns = detectedPatterns.filter((id) => id !== "sp_quote");
  const len = text.replace(/\s+/g, "").length;
  const hasPunctuation = /[，,。！？!?「」『』“”"]/.test(text);

  let score = 0;
  if (len >= 12) score += 1;
  if (len >= 26) score += 1;
  if (matchedActionDefs.length >= 1) score += 1;
  if (matchedActionDefs.length >= 2) score += 1;
  if (hasPunctuation) score += 1;
  score += Math.min(3, uniqueRhetoric.size);
  score += Math.min(2, nonOverlapPatterns.length);
  if (dialogue && uniqueRhetoric.size >= 1) score += 1;

  const performanceTier = (score >= 8 || uniqueRhetoric.size >= 3 || (uniqueRhetoric.size >= 2 && nonOverlapPatterns.length >= 1))
    ? 3
    : (score >= 3 ? 2 : 1);

  if (performanceTier === 3 && !stageFx.includes("fx_confetti")) {
    stageFx.push("fx_confetti");
  }

  const guidedPrompts = [];
  if (!matchedActionDefs.length) guidedPrompts.push("試著加上角色的動作詞（如跳躍、揮手、發抖）");
  if (!dialogue && uniqueRhetoric.size < 2) guidedPrompts.push("試著用「……」加上角色說的話，或寫寫周圍景色");
  if (!uniqueRhetoric.size) {
    guidedPrompts.push(lang === "en"
      ? "Try adding a feeling with 'because' (e.g. happy because...)"
      : "挑戰加一個亮晶晶的「疊字詞」或「像…一樣」比喻吧");
  }
  if (len < 12) guidedPrompts.push("試著用逗號把零碎的詞連成一句順暢的話");

  const feedbackByTier = {
    3: "劇場大師！你的描寫畫面感十足、修辭層次豐富，聚光燈與紙花全場為你亮起！",
    2: "生動演出！動作與情緒已經跳出來囉，再加一點比喻或五感描寫就能衝上大師級！",
    1: "初稿彩排也能存檔喔！重點都有抓到，試著補上表情、動作副詞或一句台詞讓紙偶活起來！",
  };

  return {
    ok: true,
    fallback: true,
    performanceTier,
    originalEligible: !usedSample && performanceTier >= 2,
    detectedRhetoric,
    detectedPatterns,
    actions,
    stageFx,
    adaptedNotes: [],
    stageFeedback: feedbackByTier[performanceTier],
    guidedPrompts: guidedPrompts.slice(0, 3),
    vocabHints: lang === "en"
      ? ["happily", "excitedly", "because", "shiny"]
      : ["蹦蹦跳跳", "亮晶晶", "彷彿", "暖呼呼"],
    sampleSentence: buildGuidedSample(mainActor, lang, performanceTier),
  };
}

// 嚴格白名單驗證：防止 AI 產出不存在的指令、跨組污染或隱式型別繞過
export function sanitizeCoachResult(raw, { castIds = [], lang = "zh", text = "", usedSample = false } = {}) {
  if (!raw || typeof raw !== "object") {
    return parseSceneLocally(text, { castIds, lang, usedSample });
  }
  const actorSet = new Set(THEATER_ACTORS.map((a) => a.id));
  const fallbackActor = castIds[0] && actorSet.has(castIds[0]) ? castIds[0] : "player";
  const rawTier = raw.performanceTier;
  const safeTier = (Number.isInteger(rawTier) && rawTier >= 1 && rawTier <= 3) ? rawTier : 1;

  const safeActions = (Array.isArray(raw.actions) ? raw.actions : [])
    .slice(0, 12)
    .map((item, idx) => {
      if (!item || typeof item !== "object") return null;
      const actor = actorSet.has(item.actor) ? item.actor : fallbackActor;
      const tVal = (typeof item.t === "number" && Number.isFinite(item.t)) ? Math.max(0, Math.min(20, item.t)) : idx * 0.7;
      if (item.cmd === "say" || item.cmd === "narrate") {
        const line = String(item.text || "").trim().slice(0, 90);
        if (!line) return null;
        const bubble = ["round", "shout", "whisper"].includes(item.bubble) ? item.bubble : "round";
        return { t: tVal, actor, cmd: item.cmd, text: line, bubble };
      }
      if (!THEATER_ACTION_IDS.has(item.cmd)) return null;
      const out = { t: tVal, actor, cmd: item.cmd };
      if (item.note) out.note = String(item.note).slice(0, 24);
      if (item.propId && THEATER_PROPS.some((p) => p.id === item.propId)) out.propId = item.propId;
      return out;
    })
    .filter(Boolean)
    .sort((a, b) => a.t - b.t);

  // 分組嚴格過濾：防止 sp_* 混入 detectedRhetoric 或 rh_* 混入 detectedPatterns
  const safeRhetoric = [...new Set(
    (Array.isArray(raw.detectedRhetoric) ? raw.detectedRhetoric : [])
      .filter((id) => THEATER_RHETORIC_ONLY_IDS.has(id))
  )];
  const safePatterns = [...new Set(
    (Array.isArray(raw.detectedPatterns) ? raw.detectedPatterns : [])
      .filter((id) => THEATER_PATTERN_IDS.has(id))
  )];

  const allowedFx = new Set([
    ...THEATER_RHETORIC.map((r) => r.fx).filter(Boolean),
    "fx_confetti", "fx_sparkle", "fx_spotlight",
  ]);
  const safeFx = [...new Set(
    (Array.isArray(raw.stageFx) ? raw.stageFx : []).filter((fx) => allowedFx.has(fx))
  )];

  return {
    ok: true,
    fallback: Boolean(raw.fallback),
    performanceTier: safeTier,
    originalEligible: !usedSample && safeTier >= 2,
    detectedRhetoric: safeRhetoric,
    detectedPatterns: safePatterns,
    actions: safeActions.length ? safeActions : parseSceneLocally(text, { castIds, lang, usedSample }).actions,
    stageFx: safeFx,
    adaptedNotes: (Array.isArray(raw.adaptedNotes) ? raw.adaptedNotes : []).map((s) => String(s || "").slice(0, 60)).slice(0, 3),
    stageFeedback: String(raw.stageFeedback || "").trim().slice(0, 80) || "好棒的起頭！再加一個動作或感受，舞台就會更亮眼喔！",
    guidedPrompts: (Array.isArray(raw.guidedPrompts) ? raw.guidedPrompts : []).map((s) => String(s || "").slice(0, 50)).slice(0, 3),
    vocabHints: (Array.isArray(raw.vocabHints) ? raw.vocabHints : []).map((s) => String(s || "").slice(0, 20)).slice(0, 5),
    sampleSentence: String(raw.sampleSentence || "").trim().slice(0, 120),
  };
}
