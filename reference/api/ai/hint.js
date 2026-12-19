import {
  callAiForSession,
  COMPANION_AI_PERSONAS,
  getCompanionPromptSnippet,
  getSessionUser,
} from "../_lib.js";

function sanitizeHistory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-6)
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, 600) }));
}

function sanitizeImageDataUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return "";
  if (s.length > 420000) return ""; // cap ~300KB binary payload
  return s;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const session = getSessionUser(req);
  if (!session) {
    return res.status(401).json({ error: "請先登入" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const mode = String(body.mode || "quiz_hint");
    const companion = body.companion || null;
    const companionId = typeof companion === "string" ? companion : String(companion?.id || "");
    const companionName =
      (typeof companion === "object" && companion?.name ? String(companion.name).slice(0, 24) : "") ||
      COMPANION_AI_PERSONAS[companionId]?.name ||
      "伴讀夥伴";
    const personaLine = getCompanionPromptSnippet(companion);

    const wantsVisualCode = (q) =>
      /(圖解|畫一張|畫出|畫個|畫圖|示意圖|圖表|流程圖|對照表|比較表|總表|表格|心智圖|3d|立體模型|模型|動畫|視覺化|canvas|three|html)/i.test(
        String(q || "")
      );

    const PLAIN_TEXT_LATEX_RULE =
      "【純文字公式規範】若回答包含數學算式、分數、次方、根號、不等式或化學式，請使用標準 LaTeX（行內用 $...$，金額請寫「元」不要用 $）；本次回覆僅需清晰白話文字說明，無須輸出 ```html 或任何程式碼區塊。";

    const MATH_SCI_VISUAL_RULE =
      "【數理圖解與公式規範（三層智慧分流）】\n" +
      "1. 圖解下方文字的公式排版：在 ```html 區塊之外的講解文字裡，數學算式、分數、次方、根號、絕對值、不等式與化學式請使用標準 LaTeX（行內用 $...$，獨立公式用 $$...$$，例：$|x-3|=5$、$(-2)^4=16$、$1 \\le a < 10$、$\\frac{2}{3}$）；金額請寫「元」不要用 $ 符號。\n" +
      "2. 視覺圖解一律包在 ```html 與 ``` 之間（嚴禁使用 <svg>！），請依題目／觀念性質自動判斷並只選最適合的一種呈現方式：\n" +
      "   - 【層級 A｜純 HTML + CSS 視覺圖卡（優先預設）】：凡屬「觀念比較、分類總表、化學反應流程、口訣步驟、公式整理、生物／地科／文科比較」，請直接用乾淨的 HTML + CSS 排版（彩色圓角卡片、2欄 Grid 對照、流程箭頭 →、醒目標籤，寬度自適應 `max-width:100%`、背景 `#fffdf8`、色系 `#3d7a6e`／`#d97706`／`#dc2626`／`#2563eb`），**絕不要用 Canvas 或 Three.js 硬寫文字總表！**\n" +
      "   - 【層級 B｜2D Canvas 平面繪圖】：凡屬「平面幾何（三角形、圓、角度、坐標平面、函數拋物線、數線）」或「平面物理示意（光路反射折射、受力箭頭、電路圖、波形）」，使用 `<canvas id=\"c\" width=\"560\" height=\"220\"></canvas>` 搭配簡潔 `<script>` 繪製精準幾何與箭頭；畫布內僅放簡短點名或數值（如 A、B、30°、F），長文字說明與公式請放在 Canvas 外的 HTML 區塊。\n" +
      "   - 【層級 C｜3D Three.js 互動模型（僅在 3D 空間理解明顯更好時啟用）】：凡屬「立體幾何（角柱、角錐、圓柱、圓錐、球體、三視圖、立體展開與截面）」、「立體分子／晶格結構（如正四面體、水分子、晶格）」、「3D 地科天體運行（日月地公轉自轉、月相、四季直射、板塊立體剖面）」或「電磁 3D 空間方向（右手定則磁場）」，可直接使用環境已預載的全域 `THREE`（**不需**自行寫 `<script src>`！直接建立 `<div id=\"scene3d\" style=\"width:100%;height:260px;border-radius:10px;overflow:hidden;cursor:grab;\"></div>` 並在 `<script>` 使用 `new THREE.Scene()`、`PerspectiveCamera`、`WebGLRenderer({antialias:true})`、柔和背景 `0xfffdf8`、燈光、自動緩慢旋轉並支援滑鼠／觸控拖曳旋轉，搭配外層簡短 HTML 標題與圖例說明）。\n" +
      "   - 【關鍵防亂碼規則】在 ```html 區塊內的 HTML 卡片／表格請用原生上下標（如 `Mg<sup>2+</sup>`、`Ca(OH)<sub>2</sub>`、`N<sub>2</sub>O<sub>4</sub>`、`x<sup>2</sup>`）或 Unicode 符號（`Mg²⁺`、`H⁺`、`OH⁻`、`≤`、`≥`、`×`、`→`），不要在 HTML/Canvas/Three.js 腳本裡寫 `$...$` 或 `\\text{...}`。\n" +
      "   - 嚴禁使用 `<svg>` 標籤、圖片網址或任意外部網路請求，並務必確實閉合 ```。\n" +
      "3. 圖解下方再用 2～4 句白話繁體中文講解關鍵步驟與段考／會考易錯點。";

    /* ==================== MODE A: Interactive Lab Point-to-Ask (+ Screenshot) ==================== */
    if (mode === "lab_ask") {
      const userQuestion = String(body.userQuestion || "").trim().slice(0, 500);
      if (!userQuestion) {
        return res.status(400).json({ error: "請輸入想問的問題" });
      }
      const labTitle = String(body.labTitle || "").slice(0, 120);
      const labSubject = String(body.labSubject || "").slice(0, 40);
      const unit = String(body.unit || "").slice(0, 80);
      const slideTitle = String(body.slideTitle || "").slice(0, 100);
      const slideIndex = Number(body.slideIndex || 1);
      const slideSpeech = String(body.slideSpeech || "").slice(0, 700);
      const targetSummary = String(body.targetSummary || "").slice(0, 900);
      const targetType = String(body.targetType || "").slice(0, 40);
      const clickPos = String(body.clickPos || "").slice(0, 80);
      const liveState = String(body.liveState || "").slice(0, 700);
      const screenshotDataUrl = sanitizeImageDataUrl(body.screenshotDataUrl);
      const history = sanitizeHistory(body.history);
      const needsVisualOrVision = Boolean(screenshotDataUrl) || wantsVisualCode(userQuestion);

      const sysContent = [
        "你是台灣國中教育會考專屬的互動實驗室伴讀小老師，請一律使用「台灣正體（繁體）中文」回覆（嚴禁簡體字）。",
        personaLine,
        "教學規則：",
        "1. 嚴格控制在「台灣 108 課綱國中程度」，不可搬出高中或大學公式。",
        "2. 直接回答學生剛才指到的內容（若附有紅圈截圖，請優先觀察紅圈標示的畫面細節）與目前的實驗數值。",
        "3. 先用 1 句超白話生活比喻點破，再用 2 句說清「為什麼會這樣」或「會考最愛考的關鍵」。",
        needsVisualOrVision
          ? "4. 若為數理科目（數學、理化、生物、地科）且圖解有助理解，請附上一塊清晰簡潔的 ```html ... ``` 視覺圖解（依題型自動選用純 HTML 圖卡、2D Canvas 幾何／物理圖，或 3D Three.js 立體模型），文字精簡在 180 字以內，重點詞可用 **粗體** 標記。"
          : "4. 文字精簡在 180 字以內，重點詞可用 **粗體** 標記。",
        needsVisualOrVision ? MATH_SCI_VISUAL_RULE : PLAIN_TEXT_LATEX_RULE,
      ].filter(Boolean).join("\n");

      const ctxLines = [
        `【課程】${labSubject ? `${labSubject}｜` : ""}${labTitle}${unit ? `（對應單元：${unit}）` : ""}`,
        `【目前頁面】第 ${slideIndex} 頁${slideTitle ? `：${slideTitle}` : ""}`,
        slideSpeech ? `【本頁講解重點】${slideSpeech}` : "",
        liveState ? `【目前畫面實驗狀態】${liveState}` : "",
        targetSummary
          ? `【學生剛才用問號點到的目標（${targetType || "畫面區域"}${clickPos ? `，位置：${clickPos}` : ""}）】\n${targetSummary}`
          : "【提問範圍】針對本頁內容自由提問",
        screenshotDataUrl ? "【附圖說明】已附上學生點擊處的畫面截圖，畫面中紅色圓圈就是學生指的位置。" : "",
        `【學生提問】${userQuestion}`,
      ].filter(Boolean).join("\n");

      const userMsgContent = screenshotDataUrl
        ? [
            { type: "text", text: ctxLines },
            { type: "image_url", image_url: { url: screenshotDataUrl } },
          ]
        : ctxLines;

      const messages = [
        { role: "system", content: sysContent },
        ...history,
        { role: "user", content: userMsgContent },
      ];

      try {
        const aiRes = await callAiForSession(session, messages, {
          temperature: 0.45,
          max_tokens: needsVisualOrVision ? 1700 : 650,
          preferProvider: needsVisualOrVision ? "gemini" : "agnes",
        });
        return res.status(200).json({
          ok: true,
          reply: aiRes.content.trim(),
          usedVision: Boolean(aiRes.usedVision),
          companionName,
          ...(session.role === "admin" ? { aiSource: aiRes.source || null, aiModel: aiRes.model || null } : {}),
        });
      } catch (err) {
        if (err?.code === "CUSTOM_API_KEY_REQUIRED") {
          return res.status(403).json({ error: err.message, code: err.code });
        }
        return res.status(502).json({ error: err?.message || "伴讀夥伴暫時忙線，請稍後再問一次" });
      }
    }

    /* ==================== MODE B: Main-Site Floating Companion Quick Chat ==================== */
    if (mode === "companion_chat") {
      const userQuestion = String(body.userQuestion || "").trim().slice(0, 600);
      if (!userQuestion) {
        return res.status(400).json({ error: "請輸入想問的問題" });
      }
      const pageContext = String(body.pageContext || "").slice(0, 2200);
      const history = sanitizeHistory(body.history);
      const needsVisualCode = wantsVisualCode(userQuestion);

      const sysContent = [
        "你是台灣國中教育會考網站裡的專屬伴讀家教，請一律使用「台灣正體（繁體）中文」回覆（嚴禁簡體字）。",
        personaLine,
        "規則：",
        "1. 緊扣台灣 108 課綱國中五科（國英數自社）觀念，親切簡潔，文字說明控制在 200 字以內。",
        "2. 若學生問到目前正在看或剛做錯的題目／重點整理／單元，請結合下方頁面語境直接幫忙釐清觀念。",
        "3. 若學生正在刷題且尚未交卷，請給予蘇格拉底式思考提示，不要直接暴雷答案選項。",
        "4. 數學／自然公式請使用標準 LaTeX（$...$ 或 $$...$$），重點詞可用 **粗體** 標記。",
        needsVisualCode ? MATH_SCI_VISUAL_RULE : PLAIN_TEXT_LATEX_RULE,
      ].filter(Boolean).join("\n");

      const userPrompt = pageContext
        ? `【學生目前在網站上的狀態】\n${pageContext}\n\n【學生對你說】\n${userQuestion}`
        : userQuestion;

      const messages = [
        { role: "system", content: sysContent },
        ...history,
        { role: "user", content: userPrompt },
      ];

      try {
        const aiRes = await callAiForSession(session, messages, {
          temperature: 0.45,
          max_tokens: needsVisualCode ? 1850 : 750,
          preferProvider: needsVisualCode ? "gemini" : "agnes",
        });
        return res.status(200).json({
          ok: true,
          reply: aiRes.content.trim(),
          companionName,
          ...(session.role === "admin" ? { aiSource: aiRes.source || null, aiModel: aiRes.model || null } : {}),
        });
      } catch (err) {
        if (err?.code === "CUSTOM_API_KEY_REQUIRED") {
          return res.status(403).json({ error: err.message, code: err.code });
        }
        return res.status(502).json({ error: err?.message || "伴讀夥伴暫時忙線，請稍後再問一次" });
      }
    }

    /* ==================== MODE C (Default): Socratic Quiz Hint ==================== */
    const question = String(body.question || "").slice(0, 1200);
    const unit = String(body.unit || "");
    const concept = String(body.concept || "");
    const answer = String(body.answer || "").slice(0, 20);
    const explanation = String(body.explanation || "").slice(0, 600);
    const userChoice = body.userChoice ? String(body.userChoice) : null;

    if (!question) {
      return res.status(400).json({ error: "缺少題目內容" });
    }

    const isMathOrSci = /^(數學|自然)/.test(unit) || /幾何|函數|三角形|圓|坐標|數線|不等式|浮力|電路|透鏡|力矩|牛頓|酸鹼|莫耳|反應|板塊|地層|細胞|遺傳/.test(`${unit} ${concept}`);
    const messages = [
      {
        role: "system",
        content:
          "你是台灣國中會考溫柔且專業的蘇格拉底式家教。請嚴格使用「台灣正體（繁體）中文」回覆（絕對不可出現簡體字如「键、为、这、说、问」）。\n" +
          (personaLine ? `${personaLine}\n` : "") +
          "請用 2 到 3 句給予學生「思考線索與破題方向」：\n" +
          "1. 你的引導邏輯必須 100% 符合後台提供的官方正解與解析，絕不可誤導學生往錯誤選項思考。\n" +
          "2. 絕對不要直接說出正確選項字母（A、B、C 或 D）或直接照抄答案文字。\n" +
          "3. 若學生已選錯選項，請溫和點出該選項的思維陷阱，並提示他回頭檢查哪個關鍵字或觀念。" +
          (isMathOrSci ? `\n4. 本題屬數理科目，請優先附上一塊簡潔引導用視覺圖解（嚴禁 SVG、不直接標出最終選項字母；依題型自動選用純 HTML 圖卡、2D Canvas 或 3D Three.js 模型）：\n${MATH_SCI_VISUAL_RULE}` : ""),
      },
      {
        role: "user",
        content: `單元：${unit}\n核心概念：${concept}\n題目：${question}\n【後台機密參考，禁止直接透漏給學生】官方正解：${answer}；官方解析：${explanation}\n${
          userChoice ? `學生剛才選了 (${userChoice}) 但答錯了，請引導他重新思考。` : "學生還沒作答，請給他一個解題線索。"
        }`,
      },
    ];

    let hint = "";
    let aiMeta = null;
    try {
      const aiRes = await callAiForSession(session, messages, {
        temperature: 0.4,
        max_tokens: isMathOrSci ? 1300 : 360,
        preferProvider: isMathOrSci ? "gemini" : "agnes",
      });
      hint = aiRes.content.trim();
      aiMeta = { aiSource: aiRes.source || null, aiModel: aiRes.model || null };
    } catch (err) {
      if (err?.code === "CUSTOM_API_KEY_REQUIRED") {
        return res.status(403).json({ error: err.message, code: err.code });
      }
      hint = `這題考驗「${concept || unit}」，建議先圈出題幹中的關鍵條件，再逐一刪除明顯不符合題意的選項。`;
    }

    return res.status(200).json({
      ok: true,
      hint,
      companionName,
      ...(session.role === "admin" && aiMeta ? aiMeta : {}),
    });
  } catch (err) {
    console.error("hint error:", err);
    return res.status(500).json({ error: "取得提示失敗" });
  }
}
