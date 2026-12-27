// 《紙雕小鎮：小鎮劇場》零成本本地預解析器 & AI 嚴格白名單過濾器（經 Debug/Edu 審查精修）

import {
  THEATER_ACTORS,
  THEATER_ACTIONS,
  THEATER_RHETORIC,
  THEATER_PROPS,
  THEATER_STAGE_PROPS,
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

function matchWithMask(text, entries, { useLower = false, sortByPos = false } = {}) {
  const src = useLower ? text.toLowerCase() : text;
  const used = new Array(src.length).fill(false);
  const hits = [];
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
        if (!hits.some((h) => h.id === id)) hits.push({ id, idx });
        break;
      }
      from = idx + 1;
    }
  }
  if (sortByPos) hits.sort((a, b) => a.idx - b.idx);
  return hits.map((h) => h.id);
}

function findActorMentions(text, castIds = []) {
  const pool = castIds.length
    ? THEATER_ACTORS.filter((a) => castIds.includes(a.id))
    : THEATER_ACTORS;
  const entries = buildSpanMatcher(pool);
  const used = new Array(text.length).fill(false);
  const mentions = [];
  for (const { id, key } of entries) {
    let from = 0;
    while (from < text.length) {
      const idx = text.indexOf(key, from);
      if (idx < 0) break;
      let overlaps = false;
      for (let i = idx; i < idx + key.length; i++) {
        if (used[i]) { overlaps = true; break; }
      }
      if (!overlaps) {
        for (let i = idx; i < idx + key.length; i++) used[i] = true;
        mentions.push({ id, idx, end: idx + key.length });
      }
      from = idx + 1;
    }
  }
  mentions.sort((a, b) => a.idx - b.idx);
  return mentions;
}

function findNearestActorBefore(mentions, pos, fallbackId, { skipPossessive = false, text = "" } = {}) {
  let picked = "";
  let fallbackPos = "";
  for (const m of mentions) {
    if (m.idx <= pos) {
      fallbackPos = m.id;
      const nextCh = text ? text[m.end] : "";
      if (!skipPossessive || nextCh !== "的") picked = m.id;
    } else break;
  }
  return picked || fallbackPos || mentions[0]?.id || fallbackId || "player";
}

function detectActors(text, castIds = []) {
  const pool = castIds.length
    ? THEATER_ACTORS.filter((a) => castIds.includes(a.id))
    : THEATER_ACTORS;
  const inCast = matchWithMask(text, buildSpanMatcher(pool), { sortByPos: true });
  if (inCast.length) return inCast;
  const anyActor = matchWithMask(text, buildSpanMatcher(THEATER_ACTORS), { sortByPos: true });
  if (anyActor.length) return anyActor;
  return [castIds[0] || "player"];
}

function detectProps(text) {
  return matchWithMask(text, buildSpanMatcher(THEATER_PROPS, { useLower: true }), { useLower: true, sortByPos: true });
}

function classifyBubbleTone(leadContext, quoteText) {
  if (/小聲|悄悄|低語|輕聲|whisper/i.test(leadContext)) return "whisper";
  if (/大喊|怒吼|大叫|驚呼|呼喊|叫道|喊道|shout/i.test(leadContext) || /[！!]{1,}/.test(quoteText)) return "shout";
  return "round";
}

function extractDialoguesWithSpeaker(text, castIds = []) {
  const mentions = findActorMentions(text, castIds);
  const fallbackActor = mentions[0]?.id || castIds[0] || "player";
  const qRe = /「([^」]{1,90})」|『([^』]{1,90})』|“([^”]{1,90})”|"([^"]{1,90})"/g;
  const results = [];
  let m;
  while ((m = qRe.exec(text)) !== null) {
    const q = (m[1] || m[2] || m[3] || m[4] || "").trim();
    if (!q) continue;
    const startIdx = m.index;
    const lead = text.slice(Math.max(0, startIdx - 18), startIdx);
    const speaker = findNearestActorBefore(mentions, startIdx, fallbackActor);
    results.push({
      text: q,
      actor: speaker,
      bubble: classifyBubbleTone(lead, q),
      idx: startIdx,
    });
    if (results.length >= 3) break;
  }
  if (results.length) return results;
  // 零碎句容錯：排除「聽說、據說、解說、說明、說法、說話、說說、說不定、請問、疑問、問題、叫作、叫做」
  const shortSay = text.match(/(?<![聽據解請疑說])(?:說|喊|問|叫)(?!明|不定|法|話|說|到|穿|破|題|作|做|號|書)\s*[:：]?\s*([^\s，,。！？!?]{1,18})/);
  if (shortSay && shortSay[1]) {
    const idx = shortSay.index ?? 0;
    const lead = text.slice(Math.max(0, idx - 12), idx + 4);
    results.push({
      text: shortSay[1].trim(),
      actor: findNearestActorBefore(mentions, idx, fallbackActor),
      bubble: classifyBubbleTone(lead, shortSay[1]),
      idx,
    });
  }
  return results;
}

function extractDialogue(text) {
  const list = extractDialoguesWithSpeaker(text, []);
  return list[0] || null;
}

function normalizeSpeechKey(s) {
  return String(s || "").replace(/[\s「」『』“”"！？!?。，,、：:…\.]/g, "").toLowerCase();
}

function stripDialogueFromNarration(raw) {
  let s = String(raw || "");
  // 移除「（逗號後的說話者名稱＋）動詞 + 引號台詞」與單獨的引號台詞（避免應該放在角色對話框的文字跑進旁白 HUD）
  s = s.replace(
    /(?:(?:^|[，,。；;！？!?]\s*)[^，,。；;！？!?「『“"\s]{1,6}(?:又|還|連忙|急得|委屈地|壓低聲音|笑得|笑著|小聲|輕聲|大聲|悄悄|哭喪著臉|一本正經地)?\s*(?:大喊|怒吼|大叫|驚呼|呼喊|嘀咕|嘟囔|偷唸|哭喊|笑說|喊道|叫道|說道|回答|轉頭說|問道|喊|叫|說|問)|(?:又|還|連忙|急得|委屈地|壓低聲音|笑得|笑著|小聲|輕聲|大聲|悄悄|哭喪著臉|一本正經地)?\s*(?:大喊|怒吼|大叫|驚呼|呼喊|嘀咕|嘟囔|偷唸|哭喊|笑說|喊道|叫道|說道|回答|轉頭說|問道|喊|叫|說|問|shouts?|roars?|cries?|yells?|whispers?|calls?(?:\s+out)?|says?|asks?))?\s*[,，:：]?\s*(?:「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*")/gi,
    "｜"
  );
  // 若還有截斷未閉合的引號尾巴，一併切除
  s = s.replace(/[「『“][^」』”]*$/g, "");
  return s
    .split("｜")
    .map((part) => part.replace(/^[\s，,、。；;：:！!？?\-]+|[\s，,、；;：:]+$/g, "").trim())
    .filter((part) => part.length >= 2)
    .join("，")
    .replace(/，+/g, "，")
    .trim();
}

function extractNarrationSegments(text) {
  // 移除引號內的對白文字（含引號與引導說話動詞），保留學生原文旁白，絕不改寫或潤飾！
  const stripped = String(text || "")
    .replace(
      /(?:(?:又|還|連忙|急得|委屈地|壓低聲音|笑得|笑著|小聲|輕聲|大聲|悄悄|哭喪著臉|一本正經地)?\s*(?:大喊|怒吼|大叫|驚呼|呼喊|嘀咕|嘟囔|偷唸|哭喊|笑說|喊道|叫道|說道|回答|轉頭說|問道|喊|叫|說|問|shouts?|roars?|cries?|yells?|whispers?|calls?(?:\s+out)?|says?|asks?))?\s*[,，:：]?\s*(?:「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*")/gi,
      "｜"
    )
    .trim();
  const parts = stripped
    .split(/(?:[。！？!?；;｜]+)/)
    .map((s) => s.replace(/^[，,、：\s]+|[，,、：\s]+$/g, "").trim())
    .filter((s) => s.length >= 4 && !/^(?:接著|然後|於是|後來)$/.test(s));
  if (!parts.length) return [];
  // 合併過短碎句，控制每則旁白簡潔易讀（上限 68 字，最多 2 則）
  const out = [];
  for (const p of parts) {
    if (out.length && (out[out.length - 1].length + p.length + 1) <= 56) {
      out[out.length - 1] += `，${p}`;
    } else if (out.length < 2) {
      out.push(p.slice(0, 68));
    }
  }
  return out;
}

function buildGuidedSample(castIds = [], lang = "zh", tier = 1) {
  // 選用不在目前選角中的通用夥伴，與後端反換皮代寫原則一致！
  const candidates = [
    { id: "animal_rabbit", en: "Little Rabbit" },
    { id: "animal_fox", en: "Red Fox" },
    { id: "npc_turtle", en: "Pip the Turtle" },
    { id: "npc_panda", en: "Mochi Panda" },
  ];
  const pick = candidates.find((c) => !castIds.includes(c.id)) || candidates[0];
  const name = lang === "en" ? pick.en : (getTheaterActorById(pick.id)?.name || "小兔子");
  if (tier >= 3) return ""; // 大師級不塞示範句，免得點開誤扣原創星！
  if (lang === "en") {
    if (tier <= 1) return `${name} waves happily and says, "Hi! Nice to meet you!"`;
    return `${name} is smiling, "I feel excited because the sun is shining!"`;
  }
  if (tier <= 1) return `${name}開心地揮揮手，笑咪咪地說：「今天天氣真棒！」`;
  return `${name}靜悄悄地走上前，眼睛亮晶晶的，彷彿看見兩顆閃閃發光的小星星！`;
}

export function parseSceneLocally(rawText, { castIds = [], lang = "zh", usedSample = false, grade = 4 } = {}) {
  const text = cleanText(rawText);
  const isLowerGrade = Number(grade) <= 2;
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
      stageFeedback: lang === "en"
        ? "Write 1–2 short English sentences about what happens in this scene!"
        : "先寫下這一段發生了什麼事吧！就算只有幾個詞，也能先彩排看看喔。",
      guidedPrompts: lang === "en"
        ? ["Who is on stage?", "What is the character doing or saying?"]
        : ["誰登場了？", "他做了什麼動作或說了什麼話？"],
      vocabHints: lang === "en" ? ["happily", "waving", "excited"] : ["蹦蹦跳跳", "開開心心", "揮揮手"],
      sampleSentence: buildGuidedSample(castIds, lang, 1),
    };
  }

  const actors = detectActors(text, castIds);
  const actorMentions = findActorMentions(text, castIds);
  const mainActor = actors[0];
  const props = detectProps(text);
  const dialogues = extractDialoguesWithSpeaker(text, castIds);
  const dialogue = dialogues[0] || null;
  const narrations = extractNarrationSegments(text);

  // 偵測 28 動作／運鏡／投擲指令（依文字出現先後順序排列，避免先退場再丟道具；命中 exit_left 時略過 exit）
  const matchedWithPos = [];
  for (const act of THEATER_ACTIONS) {
    if (!act.regex) continue;
    const m = text.match(act.regex);
    if (m) matchedWithPos.push({ act, idx: m.index ?? 0 });
  }
  const hasExitLeft = matchedWithPos.some((x) => x.act.id === "exit_left");
  const matchedActionDefs = matchedWithPos
    .filter((x) => !(hasExitLeft && x.act.id === "exit"))
    .sort((a, b) => a.idx - b.idx);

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

  // 編排 Cinetic 動態時間軸（旁白 HUD + 依角色位置分配動作 + 舒緩節奏 + 說話角色對白）
  const actions = [];
  let t = 0.0;
  if (narrations[0]) {
    actions.push({ t: 0.0, cmd: "narrate", text: narrations[0] });
    t = 0.65;
  }
  const maxBodyActions = matchedActionDefs.slice(0, 6);
  if (!maxBodyActions.length && !dialogue) {
    actions.push({ t: Number(t.toFixed(2)), actor: mainActor, cmd: "enter_left", note: "登場" });
    t += 1.3;
  } else {
    const midNarIdx = Math.ceil(maxBodyActions.length / 2);
    for (let i = 0; i < maxBodyActions.length; i++) {
      if (narrations[1] && i === midNarIdx) {
        actions.push({ t: Number(t.toFixed(2)), cmd: "narrate", text: narrations[1] });
        t += 0.55;
      }
      const { act, idx: mIdx } = maxBodyActions[i];
      let actor = findNearestActorBefore(actorMentions, mIdx, mainActor, { skipPossessive: true, text });
      if (act.id === "enter_right" && actor === mainActor && actors[1] && mIdx > 12) actor = actors[1];
      const entry = { t: Number(t.toFixed(2)), actor, cmd: act.id, note: act.name };
      if ((act.id === "prop_spotlight" || act.id === "throw_prop" || act.id === "drop_prop") && props[0]) {
        entry.propId = props[0];
      }
      if (act.id === "throw_prop") {
        const tgt = actors.find((id) => id !== actor) || castIds.find((id) => id !== actor) || "";
        if (tgt) entry.target = tgt;
      }
      actions.push(entry);
      if (act.category === "camera") t += 0.9;
      else if (act.id === "throw_prop" || act.id === "drop_prop") t += 1.35;
      else if (act.category === "move") t += 1.45;
      else t += 1.15;
    }
  }
  for (const dlg of dialogues) {
    actions.push({
      t: Number(t.toFixed(2)),
      actor: dlg.actor || mainActor,
      cmd: "say",
      text: dlg.text,
      bubble: dlg.bubble,
    });
    t += Math.min(3.8, Math.max(2.2, 1.6 + dlg.text.length * 0.08));
  }

    // 想像動作友善替代說明（例如「騎恐龍飛上火星」）
  const adaptedNotes = [];
  if (/飛上|外太空|火星|飛碟|太空|騎.*龍|變身/.test(text)) {
    adaptedNotes.push("想像力超棒！舞台先用「飛天浮起＋星光特效」幫你演出飛翔的感覺喔！");
    if (!stageFx.includes("fx_sparkle")) stageFx.push("fx_sparkle");
    if (!actions.some((a) => a.cmd === "fly_up" || a.cmd === "jump")) actions.push({ t: 0.2, actor: mainActor, cmd: "fly_up", note: "飛天演出" });
  }

  // 公平評分：中／英文分流計算（修復英文模式本地最高僅 7 分的天花板 bug！）
  const uniqueRhetoric = new Set(detectedRhetoric);
  const nonOverlapPatterns = detectedPatterns.filter((id) => id !== "sp_quote");
  const hasPunctuation = /[，,。！？!?「」『』“”"]/.test(text);
  let performanceTier = 1;

  if (lang === "en") {
    const words = text.split(/\s+/).filter(Boolean).length;
    const enHits = detectedPatterns.filter((id) => id.startsWith("en_")).length;
    let enScore = 0;
    if (words >= 4) enScore += 1;
    if (words >= 8) enScore += 1;
    if (matchedActionDefs.length >= 1) enScore += 1;
    if (hasPunctuation) enScore += 1;
    if (dialogue) enScore += 1;
    enScore += Math.min(3, enHits * 1.5);
    performanceTier = (enScore >= 6 || enHits >= 2 && (dialogue || words >= 7)) ? 3 : (enScore >= 3 ? 2 : 1);
  } else {
    const len = text.replace(/\s+/g, "").length;
    let score = 0;
    if (len >= 12) score += 1;
    if (len >= 26) score += 1;
    if (matchedActionDefs.length >= 1) score += 1;
    if (matchedActionDefs.length >= 2) score += 1;
    if (hasPunctuation) score += 1;
    score += Math.min(3, uniqueRhetoric.size);
    score += Math.min(2, nonOverlapPatterns.length);
    if (dialogue && uniqueRhetoric.size >= 1) score += 1;
    performanceTier = (score >= 8 || uniqueRhetoric.size >= 3 || (uniqueRhetoric.size >= 2 && nonOverlapPatterns.length >= 1))
      ? 3
      : (score >= 3 ? 2 : 1);
  }

  if (performanceTier === 3 && !stageFx.includes("fx_confetti")) {
    stageFx.push("fx_confetti");
  }

  const guidedPrompts = [];
  if (lang === "en") {
    if (!matchedActionDefs.length) guidedPrompts.push("Add an action word (e.g., jumping, waving, bowing)");
    if (!dialogue) guidedPrompts.push('Add spoken lines with quotes: "Hello! Nice to meet you!"');
    if (!detectedPatterns.some((id) => id === "en_feel")) guidedPrompts.push("Try sharing a feeling with 'because' (happy because...)");
  } else {
    if (text.replace(/\s+/g, "").length < 12) guidedPrompts.push("試著用逗號把零碎的詞連成一句順暢的話");
    if (!matchedActionDefs.length) guidedPrompts.push(isLowerGrade ? "說說看他怎麼動？（跳一跳、揮揮手、發抖）" : "試著加上角色的動作詞（如跳躍、揮手、發抖）");
    if (!dialogue && uniqueRhetoric.size < 2) guidedPrompts.push("加上「……」讓角色開口說話，會更有戲感！");
    if (!uniqueRhetoric.size) {
      guidedPrompts.push(isLowerGrade
        ? "加一個可愛的疊字詞吧！（如蹦蹦跳跳、亮晶晶）"
        : "挑戰加一種修辭法（如疊字詞或「像……一樣」比喻）");
    }
  }

  const feedbackByTier = lang === "en"
    ? {
        3: "Master Show! Your English lines are lively and expressive — spotlights and confetti are on!",
        2: "Great scene! Add one more feeling or action (-ing) word to reach Master level!",
        1: "Draft ready! Try adding an action or quoted line to bring your puppets to life!",
      }
    : {
        3: "劇場大師！你的描寫畫面感十足、修辭層次豐富，聚光燈與紙花全場為你亮起！",
        2: isLowerGrade
          ? "生動演出！動作和心情都跳出來囉，再加一句可愛的比喻或聲音詞，就能衝上大師級！"
          : "生動演出！動作與情緒已經跳出來囉，再加一點比喻或五感描寫就能衝上大師級！",
        1: isLowerGrade
          ? "初稿完成囉！試著多說一句「他怎麼動」和「他說了什麼」，紙偶就會跳起來！"
          : "初稿彩排也能存檔喔！重點都有抓到，試著補上表情、動作細節或一句台詞吧！",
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
    adaptedNotes,
    stageFeedback: feedbackByTier[performanceTier],
    guidedPrompts: guidedPrompts.slice(0, 3),
    vocabHints: lang === "en"
      ? ["happily", "excitedly", "because", "shiny"]
      : (isLowerGrade ? ["蹦蹦跳跳", "開開心心", "笑咪咪", "暖呼呼"] : ["蹦蹦跳跳", "亮晶晶", "彷彿", "暖呼呼"]),
    sampleSentence: buildGuidedSample(castIds, lang, performanceTier),
  };
}

// 嚴格白名單驗證：防止 AI 產出不存在的指令、跨組污染或隱式型別繞過
export function sanitizeCoachResult(raw, { castIds = [], lang = "zh", text = "", usedSample = false, grade = 4 } = {}) {
  if (!raw || typeof raw !== "object") {
    return parseSceneLocally(text, { castIds, lang, usedSample, grade });
  }
  const actorSet = new Set(THEATER_ACTORS.map((a) => a.id));
  const fallbackActor = castIds[0] && actorSet.has(castIds[0]) ? castIds[0] : "player";
  const rawTier = raw.performanceTier;
  const safeTier = (Number.isInteger(rawTier) && rawTier >= 1 && rawTier <= 3) ? rawTier : 1;

  const MOVE_MIN_DUR = {
    enter_left: 0.95,
    enter_right: 0.95,
    move_to: 0.9,
    dash_across: 1.05,
    peek: 0.85,
    retreat: 0.85,
    exit_left: 1.0,
    exit: 1.0,
  };
  const safeActions = (Array.isArray(raw.actions) ? raw.actions : [])
    .slice(0, 18)
    .map((item, idx) => {
      if (!item || typeof item !== "object") return null;
      const tVal = (typeof item.t === "number" && Number.isFinite(item.t)) ? Math.max(0, Math.min(30, item.t)) : idx * 1.1;
      if (item.cmd === "narrate") {
        const rawLine = String(item.text || "").trim().slice(0, 120);
        if (!rawLine) return null;
        const existingSayKeys = new Set(
          (Array.isArray(raw.actions) ? raw.actions : [])
            .filter((other) => other?.cmd === "say" && other.text)
            .map((other) => normalizeSpeechKey(other.text))
            .filter(Boolean)
        );
        // 絕不讓角色引號台詞混入旁白 HUD；若整句只有台詞且未重複，自動升級為 say
        const cleanNarr = stripDialogueFromNarration(rawLine);
        if (!cleanNarr || cleanNarr.length < 2) {
          const dlgs = extractDialoguesWithSpeaker(rawLine, castIds);
          if (dlgs[0] && !existingSayKeys.has(normalizeSpeechKey(dlgs[0].text))) {
            const spk = actorSet.has(item.actor) ? item.actor : dlgs[0].actor;
            return { t: tVal, actor: spk, cmd: "say", text: dlgs[0].text.slice(0, 90), bubble: dlgs[0].bubble };
          }
          return null;
        }
        // 若旁白只是某句既定台詞的複製（去除標點後完全相同），直接丟棄避免重複
        const srcNorm = normalizeSpeechKey(cleanNarr);
        if (srcNorm && existingSayKeys.has(srcNorm)) {
          return null;
        }
        return { t: tVal, cmd: "narrate", text: cleanNarr.slice(0, 90) };
      }
      const actor = actorSet.has(item.actor) ? item.actor : fallbackActor;
      const safeFace = (item.face === "left" || item.face === "right") ? item.face : undefined;
      if (item.cmd === "say") {
        const line = String(item.text || "").trim().slice(0, 90);
        if (!line) return null;
        const bubble = ["round", "shout", "whisper"].includes(item.bubble) ? item.bubble : "round";
        const sayOut = { t: tVal, actor, cmd: "say", text: line, bubble };
        if (safeFace) sayOut.face = safeFace;
        return sayOut;
      }
      if (!THEATER_ACTION_IDS.has(item.cmd)) return null;
      const out = { t: tVal, actor, cmd: item.cmd };
      if (item.note) out.note = String(item.note).slice(0, 24);
      if (item.propId && THEATER_PROPS.some((p) => p.id === item.propId)) out.propId = item.propId;
      if (item.target && actorSet.has(item.target)) out.target = item.target;
      if (safeFace) out.face = safeFace;
      if (typeof item.toX === "number" && Number.isFinite(item.toX)) out.toX = Math.max(-25, Math.min(125, Math.round(item.toX)));
      if (typeof item.fromX === "number" && Number.isFinite(item.fromX)) out.fromX = Math.max(-25, Math.min(125, Math.round(item.fromX)));
      const minDur = MOVE_MIN_DUR[item.cmd] || 0.25;
      if (typeof item.dur === "number" && Number.isFinite(item.dur)) {
        out.dur = Math.max(minDur, Math.min(4.0, Number(item.dur.toFixed(2))));
      } else if (MOVE_MIN_DUR[item.cmd]) {
        out.dur = MOVE_MIN_DUR[item.cmd];
      }
      return out;
    })
    .filter(Boolean)
    .sort((a, b) => a.t - b.t);

  // 保底機制：AI 若漏掉旁白或引號台詞，自動補回學生原文的 narrate / say（絕不代寫）
  const cleanSrc = cleanText(text);
  const finalActions = safeActions.length ? [...safeActions] : parseSceneLocally(text, { castIds, lang, usedSample, grade }).actions;
  if (cleanSrc) {
    if (!finalActions.some((a) => a.cmd === "narrate")) {
      const narrs = extractNarrationSegments(cleanSrc);
      if (narrs[0]) finalActions.unshift({ t: 0, cmd: "narrate", text: narrs[0] });
    }
    if (!finalActions.some((a) => a.cmd === "say")) {
      const dlgs = extractDialoguesWithSpeaker(cleanSrc, castIds);
      if (dlgs.length) {
        let endT = finalActions.reduce((mx, a) => Math.max(mx, a.t || 0), 0) + 1.0;
        for (const dlg of dlgs) {
          finalActions.push({ t: endT, actor: dlg.actor, cmd: "say", text: dlg.text, bubble: dlg.bubble });
          endT += 2.6;
        }
      }
    }
  }

  // 節奏防瞬移正規化：確保相鄰動作與旁白／對話留有舒適閱讀與觀看時間
  let prevT = -1;
  let prevCmd = "";
  let prevLen = 0;
  for (const a of finalActions) {
    if (prevT >= 0) {
      let minGap = 1.05;
      if (prevCmd === "narrate") minGap = 0.55;
      else if (prevCmd === "say") minGap = Math.min(3.2, Math.max(1.8, 1.3 + prevLen * 0.06));
      else if (a.cmd === "say") minGap = 1.15;
      else if (prevCmd.startsWith("cam_")) minGap = 0.65;
      else if (MOVE_MIN_DUR[prevCmd]) minGap = 1.2;
      if (a.t < prevT + minGap) a.t = Number((prevT + minGap).toFixed(2));
    }
    prevT = a.t;
    prevCmd = a.cmd;
    prevLen = String(a.text || "").length;
  }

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
    actions: finalActions,
    stageFx: safeFx,
    adaptedNotes: (Array.isArray(raw.adaptedNotes) ? raw.adaptedNotes : []).map((s) => String(s || "").slice(0, 60)).slice(0, 3),
    stageFeedback: String(raw.stageFeedback || "").trim().slice(0, 120) || "好棒的起頭！再加一個動作或感受，舞台就會更亮眼喔！",
    guidedPrompts: (Array.isArray(raw.guidedPrompts) ? raw.guidedPrompts : []).map((s) => String(s || "").slice(0, 120)).slice(0, 3),
    vocabHints: (Array.isArray(raw.vocabHints) ? raw.vocabHints : []).map((s) => String(s || "").slice(0, 20)).slice(0, 5),
    sampleSentence: String(raw.sampleSentence || "").trim().slice(0, 120),
  };
}

// ── 後台清單 vs. 段落文字 一致性檢查（瀏覽器即時預檢 & AI 教練後端共用） ──
const _STAGE_PROP_MATCHER = buildSpanMatcher(THEATER_STAGE_PROPS, { useLower: true });
const _ACTOR_MATCHER = buildSpanMatcher(
  THEATER_ACTORS.filter((a) => a.id !== "player"),
  { useLower: true }
);

function doesWardrobePropMatchText(prop, lowerText) {
  const nm = String(prop?.name || "").trim().toLowerCase();
  if (!nm) return false;
  if (lowerText.includes(nm)) return true;
  if (nm.length >= 4 && lowerText.includes(nm.slice(-2))) return true;
  return false;
}

export function checkSceneBackstageConsistency(rawText, { backdropId = "", castIds = [], stageProps = [], lang = "zh" } = {}) {
  const text = cleanText(rawText);
  const safeCast = [...new Set(Array.isArray(castIds) ? castIds : [])].filter(Boolean);
  const safeProps = Array.isArray(stageProps) ? stageProps.filter((p) => p && typeof p === "object") : [];
  const missingBackdrop = Boolean(text && !backdropId);

  if (!text) {
    return {
      ok: true,
      missingBackdrop: false,
      mentionedCastIds: [],
      mentionedPropIds: [],
      missingCast: [],
      unusedCast: [],
      missingProps: [],
      unusedProps: [],
      hints: [],
    };
  }

  const lower = text.toLowerCase();
  const mentionedCastIds = matchWithMask(text, _ACTOR_MATCHER, { useLower: true });
  // 先遮罩已命中的角色名稱（避免「紫角蔥棒怪」誤觸道具「青蔥棒」！）
  let propScanText = lower;
  for (const e of _ACTOR_MATCHER) {
    if (propScanText.includes(e.key)) propScanText = propScanText.split(e.key).join(" ".repeat(e.key.length));
  }
  const mentionedSet = new Set(mentionedCastIds);
  if (/jigura/i.test(text)) mentionedSet.add("jigura");
  if (/cream bunny|bunny|rabbit/i.test(text) && safeCast.includes("npc_bunny")) mentionedSet.add("npc_bunny");
  if (/prof\.?\s*owl|owl/i.test(text)) mentionedSet.add("npc_owl");
  if (/penguin|bobo/i.test(text) && safeCast.includes("npc_penguin")) mentionedSet.add("npc_penguin");
  if (safeCast.includes("player") && (/我|my\b|\bi\b|\bme\b/i.test(text))) mentionedSet.add("player");

  const propMatchedIds = matchWithMask(propScanText, _STAGE_PROP_MATCHER, { useLower: true });
  const mentionedPropSet = new Set(propMatchedIds);
  for (const p of safeProps) {
    if (String(p.id || "").startsWith("wb_") && doesWardrobePropMatchText(p, lower)) {
      mentionedPropSet.add(p.id);
    }
  }

  const missingCast = [...mentionedSet]
    .filter((id) => id !== "player" && !safeCast.includes(id))
    .slice(0, 3)
    .map((id) => {
      const a = getTheaterActorById(id);
      return { id, name: a?.name || id, icon: a?.emoji || "🎭" };
    });

  const unusedCast = safeCast
    .filter((id) => !mentionedSet.has(id))
    .slice(0, 4)
    .map((id) => {
      const a = getTheaterActorById(id);
      return { id, name: a?.name || id, icon: a?.emoji || "🎭" };
    });

  const placedPropIds = new Set(safeProps.map((p) => p.id));
  const missingProps = [...mentionedPropSet]
    .filter((id) => !placedPropIds.has(id))
    .slice(0, 3)
    .map((id) => {
      const p = THEATER_STAGE_PROPS.find((x) => x.id === id);
      return p ? { id: p.id, name: p.name, icon: p.icon || "🎁" } : null;
    })
    .filter(Boolean);

  const unusedProps = safeProps
    .filter((p) => !mentionedPropSet.has(p.id))
    .slice(0, 6)
    .map((p) => ({ id: p.id, name: p.name || p.id, icon: p.icon || "🎁" }));

  const hints = [];
  if (missingBackdrop) {
    hints.push(lang === "en" ? "Pick a backdrop from the right panel so your stage has a setting!" : "本段還沒選背景喔！請從右側「背景」挑一張吧。");
  }
  if (missingCast.length) {
    const names = missingCast.map((x) => `「${x.name}」`).join("、");
    hints.push(lang === "en"
      ? `Your story mentions ${names} — add them to Backstage from the Cast tab!`
      : `文章寫到${names}，但後台還沒安排登場喔，記得從右側「角色」放進來！`);
  }
  if (missingProps.length) {
    const names = missingProps.map((x) => `「${x.name}」`).join("、");
    hints.push(lang === "en"
      ? `Your story mentions ${names} — add them to Backstage from the Props tab!`
      : `文章寫到${names}，但後台還沒準備喔，記得從右側「道具」放進來！`);
  }
  if (unusedCast.length) {
    const names = unusedCast.map((x) => `「${x.name}」`).join("、");
    hints.push(lang === "en"
      ? `${names} is waiting backstage — write them into the scene or remove them.`
      : `後台的${names}還沒寫進文章裡喔！試著寫出他做了什麼，或先從後台移開吧。`);
  }
  if (unusedProps.length) {
    const names = unusedProps.map((x) => `「${x.name}」`).join("、");
    hints.push(lang === "en"
      ? `${names} is waiting backstage — describe it in your scene or remove it.`
      : `後台的${names}還沒寫進文章裡喔！試著寫出它在哪裡或怎麼用，或先從後台移開吧。`);
  }

  return {
    ok: !missingBackdrop && !missingCast.length && !missingProps.length && !unusedCast.length && !unusedProps.length,
    missingBackdrop,
    mentionedCastIds: [...mentionedSet],
    mentionedPropIds: [...mentionedPropSet],
    missingCast,
    unusedCast,
    missingProps,
    unusedProps,
    hints: hints.slice(0, 4),
  };
}

// 嚴格依段落文字過濾「實際上台演出」的後台角色與道具（未寫到者留在後台，不搶戲！）
export function filterCastAndPropsByProse(rawText, { castIds = [], stageProps = [], actions = [] } = {}) {
  const safeCast = [...new Set(Array.isArray(castIds) ? castIds : [])].filter(Boolean);
  const safeProps = Array.isArray(stageProps) ? stageProps.filter((p) => p && typeof p === "object") : [];
  if (!cleanText(rawText)) return { castIds: [], stageProps: [] };

  const chk = checkSceneBackstageConsistency(rawText, { castIds: safeCast, stageProps: safeProps });
  const activeCastSet = new Set(chk.mentionedCastIds);
  const activePropSet = new Set(chk.mentionedPropIds);
  for (const a of Array.isArray(actions) ? actions : []) {
    if (a?.actor && safeCast.includes(a.actor)) activeCastSet.add(a.actor);
    if (a?.target && safeCast.includes(a.target)) activeCastSet.add(a.target);
    if (a?.propId) activePropSet.add(a.propId);
  }
  return {
    castIds: safeCast.filter((id) => activeCastSet.has(id)),
    stageProps: safeProps.filter((p) => activePropSet.has(p.id)),
  };
}
