// 紙雕小鎮 AI 連續對話後端代理（比照會考網 api/_lib.js）
// 無選項、純 RPG 連續對話：AI 依據上一輪學生打出的內容自然接話，並給下一句三年級適用的打字練習句

const PRESETS = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    defaultModel: "gemini-flash-lite-latest",
  },
  openai: {
    baseUrl: "https://api.openai.com/v1/chat/completions",
    defaultModel: "gpt-4o-mini",
  },
  claude: {
    baseUrl: "https://api.anthropic.com/v1/messages",
    defaultModel: "claude-3-5-haiku-latest",
  },
};

function getGeminiPool() {
  const raw = `${process.env.GEMINI_API_KEYS || ""} ${process.env.GEMINI_API_KEY || ""}`;
  return [...new Set(raw.split(/[\s,]+/).map((s) => s.trim()).filter((s) => s.startsWith("AQ.") || s.startsWith("AIza")))];
}

function resolveAiTarget(customAi) {
  if (customAi && customAi.apiKey) {
    const provider = String(customAi.provider || "gemini");
    const preset = PRESETS[provider];
    let endpoint = preset ? preset.baseUrl : String(customAi.baseUrl || "").trim();
    if (!endpoint) return null;
    if (!preset && !endpoint.endsWith("/chat/completions")) endpoint = endpoint.replace(/\/+$/, "") + "/chat/completions";
    return {
      provider,
      endpoint,
      keys: [String(customAi.apiKey).trim()],
      model: String(customAi.model || preset?.defaultModel || "gemini-flash-lite-latest").trim(),
      source: "custom",
    };
  }
  const gPool = getGeminiPool();
  if (gPool.length > 0) {
    return {
      provider: "gemini",
      endpoint: PRESETS.gemini.baseUrl,
      keys: gPool,
      model: process.env.GEMINI_MODEL || PRESETS.gemini.defaultModel,
      source: "ai",
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      endpoint: process.env.OPENAI_BASE_URL || PRESETS.openai.baseUrl,
      keys: [process.env.OPENAI_API_KEY],
      model: process.env.OPENAI_MODEL || PRESETS.openai.defaultModel,
      source: "ai",
    };
  }
  return null;
}

function parseJsonLoose(raw) {
  const txt = String(raw || "").trim();
  const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : txt;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("AI did not return JSON");
  return JSON.parse(candidate.slice(start, end + 1));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const target = resolveAiTarget(body.customAi);
    if (!target) {
      return res.status(200).json({ ok: false, fallback: true, error: "AI_KEY_NOT_CONFIGURED" });
    }

    const lang = body.lang === "en" ? "en" : "zh";
    const npcName = String(body.npcName || "蔡老師").slice(0, 32);
    const persona = String(body.persona || "親切的小鎮店長").slice(0, 200);
    const landmarkName = String(body.landmarkName || "小鎮").slice(0, 32);
    const timeOfDay = String(body.timeOfDay || "day").slice(0, 16);
    const userText = String(body.userText || "").trim().slice(0, 180);
    const weakChars = Array.isArray(body.weakChars) ? body.weakChars.slice(0, 4).map(String) : [];
    const difficulty = [1, 2, 3].includes(Number(body.difficulty)) ? Number(body.difficulty) : 1;
    const diffDescZh = {
      1: "L1 簡單（4～8字短詞或超簡單招呼句，國小三年級常用字）",
      2: "L2 普通（8～14字生活短句，國小三年級輕鬆讀懂）",
      3: "L3 挑戰（14～22字完整句子，避免生僻字與艱澀成語）",
    }[difficulty];
    const diffDescEn = {
      1: "L1 Easy (2-4 simple English words)",
      2: "L2 Medium (4-7 simple English words)",
      3: "L3 Challenge (7-11 friendly English words)",
    }[difficulty];

    const worldContext = String(body.worldContext || "").trim().slice(0, 420);
    const lessonTheme = String(body.lessonTheme || "生活小常識").trim().slice(0, 120);
    const historyArr = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const messages = [];

    if (lang === "en") {
      messages.push({
        role: "system",
        content: [
          `You are "${npcName}" at "${landmarkName}" in a cozy 3D town typing game for 3rd-grade students (age 8-9) in Taiwan.`,
          `Teaching theme to weave in naturally: ${lessonTheme}.`,
          worldContext ? `Live facts (only mention if asked!): ${worldContext}` : "",
          "RULES: Keep npcReply VERY SHORT (1 short sentence, max 14 words!). Do NOT recite coins or energy unless the student asks! Directly answer the student's question.",
          "Respond ONLY with valid JSON:",
          `{"npcReply":"short friendly English reply (<=14 words)","npcReplyZh":"簡短繁中翻譯","mood":"happy","typingGoal":{"sentence":"short optional English reply (${diffDescEn})","zhSub":"繁中翻譯"},"bonusTip":"一句簡短小知識（<=20字）"}`,
        ].filter(Boolean).join("\n"),
      });
    } else {
      messages.push({
        role: "system",
        content: [
          `你扮演 3D 紙雕小鎮「${landmarkName}」的老闆「${npcName}」。個性：${persona}。`,
          `【教學主題】${lessonTheme}。請在每次對話中「自然融入一個適合國小三年級的小知識或引導」！`,
          worldContext ? `【小鎮資訊（只有學生問到時才回答，平時不要念出金幣與能量數字！）】${worldContext}` : "",
          `【嚴格字數限制】npcReply 必須簡短俐落！最多 1～2 句、**不超過 35 個字**（像真正 RPG 對話框，不要長篇大論！）。`,
          `學生發問時請直接回答重點；沒發問時就親切講一句短教學引導。`,
          `參考練習句難度：${diffDescZh}。`,
          "只能回傳單一合法 JSON 物件：",
          `{"npcReply":"簡短回答+小教學（<=35字，適合三年級）","npcReplyZh":"","mood":"happy","typingGoal":{"sentence":"給學生參考的簡短回覆（嚴格符合難度字數）","zhSub":""},"bonusTip":"1句超短小提醒（<=16字）"}`,
        ].filter(Boolean).join("\n"),
      });
    }

    for (const m of historyArr) {
      if (!m || !m.text) continue;
      messages.push({
        role: m.role === "user" ? "user" : "assistant",
        content: String(m.text).slice(0, 160),
      });
    }
    messages.push({
      role: "user",
      content: userText
        ? (lang === "en" ? `The student just typed: "${userText}". Answer them warmly and give a natural next typing sentence!` : `學生剛剛打字說：「${userText}」。請真正回答他的話，再自然接續對話！`)
        : (lang === "en" ? "The student just walked into your shop. Greet them warmly and give a first typing sentence!" : "學生剛走進你的店裡，請親切打招呼，並給第一句可以參考回覆的句子！"),
    });

    if (typeof globalThis.__ttKeyIdx !== "number") globalThis.__ttKeyIdx = 0;
    const startIdx = globalThis.__ttKeyIdx % target.keys.length;
    globalThis.__ttKeyIdx = (startIdx + 1) % target.keys.length;

    let lastErr = null;
    const maxAttempts = Math.min(target.keys.length, 3);
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const apiKey = target.keys[(startIdx + attempt) % target.keys.length];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 16000);
      try {
        let resp;
        if (target.provider === "claude") {
          const sys = messages[0].content;
          const rest = messages.slice(1);
          resp = await fetch(target.endpoint, {
            method: "POST",
            headers: {
              "x-api-key": apiKey,
              "anthropic-version": "2023-06-01",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ model: target.model, max_tokens: 900, temperature: 0.75, system: sys, messages: rest }),
            signal: controller.signal,
          });
        } else {
          resp = await fetch(target.endpoint, {
            method: "POST",
            headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model: target.model, temperature: 0.75, max_tokens: 1800, messages }),
            signal: controller.signal,
          });
        }
        if (!resp.ok) {
          const txt = await resp.text().catch(() => "");
          lastErr = `HTTP ${resp.status}: ${txt.slice(0, 120)}`;
          continue;
        }
        const json = await resp.json();
        const rawContent = target.provider === "claude"
          ? (json?.content || []).filter((b) => b.type === "text").map((b) => b.text).join("")
          : (json?.choices?.[0]?.message?.content || "");
        const parsed = parseJsonLoose(rawContent);
        return res.status(200).json({ ok: true, source: target.source, data: parsed });
      } catch (err) {
        lastErr = err?.message || "AI error";
      } finally {
        clearTimeout(timer);
      }
    }
    return res.status(200).json({ ok: false, fallback: true, error: lastErr || "All keys failed" });
  } catch (err) {
    return res.status(200).json({ ok: false, fallback: true, error: err?.message || "AI error" });
  }
}
