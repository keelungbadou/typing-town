// 《紙雕小鎮：打字物語》學生端「測驗模式」強制鎖定視窗 ＋ 後台「模擬學生畫面」預覽
// 支援 6 種題型：選擇(choice)、是非(tf)、填空(fill)、問答(short)、中打測驗(typing_zh)、英打測驗(typing_en)
// 支援作答倒數計時（時間到自動交卷）、3 年級中文強制注音與打字防複製貼上

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const DOMAIN_ZH = {
  zh_lang: "國語文",
  en_lang: "英語文",
  math: "數學",
  science: "自然科學",
  health: "健康與體育",
  social: "社會與生活",
  life: "綜合生活",
};

const TYPE_BADGE = {
  choice: "選擇題",
  tf: "是非題",
  fill: "填空題",
  short: "問答題",
  typing_zh: "⌨️ 中打測驗",
  typing_en: "⌨️ 英打測驗",
};

let _overlayEl = null;
let _isOpen = false;
let _countdownTimer = 0;

export function isExamModeLocked() {
  return _isOpen;
}

function stopTimer() {
  if (_countdownTimer) {
    clearInterval(_countdownTimer);
    _countdownTimer = 0;
  }
}

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function resolveStudentGrade(cls) {
  const s = String(cls || "").trim();
  const m = s.match(/^([3-6])\d{2}/) || s.match(/^([3-6])\s*年/);
  return m ? Number(m[1]) : 0;
}

function ensureExamStyles() {
  if (document.getElementById("ttExamSharedStyles")) return;
  const st = document.createElement("style");
  st.id = "ttExamSharedStyles";
  st.textContent = `
    .tt-exam-overlay{position:fixed;inset:0;z-index:3000;background:rgba(24,20,15,.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));box-sizing:border-box}
    .tt-exam-overlay.hidden{display:none!important}
    .tt-exam-card{width:min(820px,100%);max-height:min(92dvh,860px);display:flex;flex-direction:column;border-radius:22px;background:#fdf9f0;border:2.5px solid #bfa37a;box-shadow:0 24px 60px rgba(0,0,0,.36);overflow:hidden;color:#2c241b}
    .tt-exam-preview-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 16px;background:#fef3c7;border-bottom:1.5px solid #f59e0b;color:#78350f;font-size:.84rem;font-weight:700}
    .tt-exam-preview-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .tt-exam-pv-btn{padding:4px 10px;border-radius:999px;border:1.5px solid rgba(120,53,15,.32);background:#fffdf6;color:#78350f;font-size:.78rem;font-weight:800;cursor:pointer}
    .tt-exam-pv-btn.is-active{background:#92400e;border-color:#78350f;color:#fffdf6}
    .tt-exam-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:18px 22px 14px;background:linear-gradient(135deg,#245c47 0%,#2f7559 100%);color:#fffdf6}
    .tt-exam-head.is-done{background:linear-gradient(135deg,#1f6b4b 0%,#3d8b62 100%)}
    .tt-exam-badge{display:inline-block;padding:2px 10px;border-radius:999px;background:rgba(255,253,246,.2);font-size:.78rem;font-weight:800;margin-bottom:6px}
    .tt-exam-head h2{margin:0;font-size:1.32rem;line-height:1.3}
    .tt-exam-desc{margin:4px 0 0;font-size:.88rem;opacity:.92}
    .tt-exam-head-meta{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
    .tt-exam-prog,.tt-exam-score-pill{flex:0 0 auto;padding:8px 14px;border-radius:14px;background:rgba(255,253,246,.18);font-size:.9rem;font-weight:700;white-space:nowrap}
    .tt-exam-timer{padding:6px 14px;border-radius:12px;background:#fff7dd;color:#8f5808;font-size:1.05rem;font-weight:900;white-space:nowrap}
    .tt-exam-timer.is-urgent{background:#fee2e2;color:#b91c1c}
    .tt-exam-score-pill{font-size:1.35rem;font-weight:900;background:#fff7dd;color:#8f5808}
    .tt-exam-body{flex:1 1 auto;overflow-y:auto;padding:16px 22px;display:grid;gap:12px}
    .tt-exam-q{padding:14px 16px;border-radius:16px;background:#fffdf8;border:1.5px solid rgba(154,128,96,.3);display:grid;gap:9px}
    .tt-exam-q.is-missing{border-color:#d9483b;background:#fff5f3}
    .tt-exam-q.is-ok{border-color:#2f855a;background:#f1fbf5}
    .tt-exam-q.is-wrong{border-color:#c53030;background:#fff5f5}
    .tt-exam-q-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .tt-exam-q-num{font-weight:800;color:#245c47;font-size:.92rem}
    .tt-exam-type-badge{font-style:normal;margin-left:6px;padding:1px 7px;border-radius:999px;background:#e6f2ec;color:#1f5c45;font-size:.72rem;font-weight:800}
    .tt-exam-q-dom{padding:2px 9px;border-radius:999px;background:#efe6d5;color:#5c4b34;font-size:.74rem;font-weight:700}
    .tt-exam-q-text{font-size:1.06rem;line-height:1.65;font-weight:600}
    .tt-exam-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .tt-exam-tf-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .tt-exam-opt{text-align:left;padding:10px 14px;border-radius:12px;border:1.5px solid rgba(154,128,96,.34);background:#fbf7ee;color:#352a1e;font-size:.96rem;font-weight:700;cursor:pointer}
    .tt-exam-tf-btn{text-align:center;font-size:1.05rem;padding:12px}
    .tt-exam-opt.is-picked{background:#246a50;border-color:#1a4f3b;color:#fffdf6}
    .tt-exam-typing-target{padding:10px 14px;border-radius:12px;background:#f5efe0;border:1.5px dashed rgba(61,122,110,.45);font-size:1.12rem;font-weight:700;letter-spacing:.04em;user-select:none;-webkit-user-select:none}
    .tt-exam-typing-target.is-zhuyin-force{font-family:'Bpmf Huninn','Noto Sans TC',sans-serif!important;font-weight:400!important;font-size:1.56rem;line-height:2.05;letter-spacing:.09em}
    .tt-exam-q-text.is-zhuyin-force{font-family:'Bpmf Huninn','Noto Sans TC',sans-serif!important;font-weight:400!important;font-size:1.18rem;line-height:1.85;letter-spacing:.05em}
    .tt-exam-typing-target.is-en-typing{font-family:'Outfit','Noto Sans TC',sans-serif!important;font-weight:700!important;letter-spacing:.02em}
    .tt-exam-typing-meta{font-size:.8rem;color:#5c5042;font-weight:700}
    .tt-exam-input{width:100%;box-sizing:border-box;padding:10px 14px;border-radius:12px;border:1.5px solid rgba(61,122,110,.45);background:#fff;font-size:1rem;color:#2c241b}
    .tt-exam-textarea{min-height:78px;resize:vertical;font-family:inherit;line-height:1.5}
    .tt-exam-ans-row{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:.9rem}
    .tt-exam-ref{color:#b91c1c}
    .tt-exam-know{padding:8px 11px;border-radius:10px;background:rgba(255,251,235,.95);border:1px solid rgba(217,152,46,.35);font-size:.88rem;line-height:1.5;color:#5c4620}
    .tt-exam-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 22px;background:#f3ecdd;border-top:1.5px solid rgba(154,128,96,.24)}
    .tt-exam-msg{font-size:.88rem;color:#4d4030;font-weight:700}
    .tt-exam-msg.is-err{color:#c53030}
    .tt-exam-submit{padding:10px 22px;font-size:.98rem;border:none;border-radius:12px;background:#246a50;color:#fffdf6;font-weight:800;cursor:pointer}
    @media(max-width:640px){.tt-exam-opts{grid-template-columns:1fr}.tt-exam-head{flex-direction:column}.tt-exam-head-meta{flex-direction:row;align-items:center;width:100%;justify-content:space-between}}
    @media(max-height:500px){.tt-exam-head{padding:10px 16px}.tt-exam-head h2{font-size:1.05rem}.tt-exam-desc{display:none}.tt-exam-body{padding:10px 14px;gap:8px}.tt-exam-foot{padding:8px 14px}.tt-exam-q{padding:10px 12px}}
    @media(pointer:coarse){.tt-exam-pv-btn{min-height:36px;padding:6px 12px}.tt-exam-opt{min-height:44px}}
  `;
  document.head.appendChild(st);
}

function ensureOverlay() {
  ensureExamStyles();
  if (_overlayEl && _overlayEl.isConnected) return _overlayEl;
  const el = document.createElement("div");
  el.id = "examModeOverlay";
  el.className = "tt-exam-overlay hidden";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  document.body.appendChild(el);
  _overlayEl = el;
  return el;
}

function normLocal(raw) {
  return String(raw ?? "")
    .trim()
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/．/g, ".")
    .replace(/：/g, ":")
    .replace(/／/g, "/")
    .replace(/[－—]/g, "-")
    .replace(/[\s　,?!，。？！、；;「」『』（）()~～'"]/g, "")
    .replace(/\.+$/g, "")
    .toLowerCase();
}

function typingAccLocal(targetRaw, userRaw) {
  const t = normLocal(targetRaw);
  const u = normLocal(userRaw);
  if (!t) return 100;
  if (!u) return 0;
  if (u === t) return 100;
  const m = t.length;
  const n = u.length;
  const prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (t[i - 1] === u[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return Math.max(0, Math.round((1 - prev[n] / Math.max(m, n, 1)) * 100));
}

function normalizeTfLocal(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (["是", "對", "正確", "○", "o", "true", "t", "yes", "y", "1"].includes(s)) return "是";
  if (["否", "錯", "錯誤", "×", "x", "false", "f", "no", "n", "0"].includes(s)) return "否";
  return s;
}

function gradeExamLocally(exam, answers, typingMeta, timedOut) {
  const results = [];
  let correct = 0;
  let scoreSum = 0;
  for (const q of exam.questions || []) {
    const userAns = String(answers[q.id] ?? "").trim();
    const dom = q.domain || exam.domain || "life";
    const rt = String(q.type || "short").toLowerCase();
    let ok = false;
    let scorePct = 0;
    let displayRef = q.sentence || q.answer || "";
    const entry = { id: q.id, type: rt, q: q.q, a: userAns, r: displayRef, ok: 0, dom, knowledge: q.knowledge || "" };
    if (rt === "tf") {
      displayRef = normalizeTfLocal(q.answer) || q.answer;
      ok = Boolean(userAns) && normalizeTfLocal(userAns) === normalizeTfLocal(q.answer);
      scorePct = ok ? 100 : 0;
    } else if (rt === "choice") {
      ok = normLocal(userAns) === normLocal(q.answer);
      scorePct = ok ? 100 : 0;
    } else if (rt === "typing_zh" || rt === "typing_en") {
      const isEn = rt === "typing_en";
      const acc = typingAccLocal(displayRef, userAns);
      const minAcc = Math.max(50, Math.min(100, Number(q.minAcc) || 85));
      const sec = Math.max(1, Number(typingMeta[q.id]?.elapsedSec) || 0);
      const speed = sec > 0 && userAns
        ? (isEn ? Math.round((userAns.split(/\s+/).filter(Boolean).length / sec) * 60) : Math.round((userAns.replace(/\s+/g, "").length / sec) * 60))
        : 0;
      ok = acc >= minAcc;
      scorePct = acc;
      entry.accuracy = acc;
      entry.speed = speed;
      entry.speedUnit = isEn ? "WPM" : "字/分";
    } else if (rt === "fill") {
      const accepted = Array.isArray(q.accept) && q.accept.length ? [q.answer, ...q.accept] : String(q.answer || "").split(/\s*[/|｜]\s*/).filter(Boolean);
      const uNorm = normLocal(userAns);
      ok = accepted.some((c) => normLocal(c) === uNorm && uNorm !== "");
      scorePct = ok ? 100 : 0;
    } else {
      const uNorm = normLocal(userAns);
      const tNorm = normLocal(q.answer);
      const kws = Array.isArray(q.keywords) ? q.keywords.map(normLocal).filter(Boolean) : [];
      ok = (tNorm && (uNorm === tNorm || (tNorm.length >= 2 && uNorm.includes(tNorm)))) || (kws.length > 0 && kws.some((k) => uNorm.includes(k)));
      scorePct = ok ? 100 : 0;
    }
    entry.r = displayRef;
    entry.ok = ok ? 1 : 0;
    if (ok) correct++;
    scoreSum += scorePct;
    results.push(entry);
  }
  const total = Math.max(1, (exam.questions || []).length);
  return {
    ok: true,
    score: Math.round(scoreSum / total),
    correct,
    total: (exam.questions || []).length,
    xpGain: 10 + correct * 3,
    timedOut,
    results,
  };
}

function mountExamSession(exam, { previewMode = false, initialGrade = 3, plaza = null, onComplete = null } = {}) {
  stopTimer();
  const el = ensureOverlay();
  let simGrade = initialGrade;
  let answers = {};
  let typingMeta = {};
  let startedAtAll = Date.now();
  const timeLimitSec = Math.max(0, Math.round((Number(exam.timeLimitMin) || 0) * 60));
  let submitting = false;
  let escHandler = null;

  const closeOverlay = () => {
    stopTimer();
    if (escHandler) {
      document.removeEventListener("keydown", escHandler);
      escHandler = null;
    }
    el.classList.add("hidden");
    _isOpen = false;
    plaza?.setPlayerMoveLock?.(false);
  };

  if (previewMode) {
    escHandler = (e) => { if (e.key === "Escape") closeOverlay(); };
    document.addEventListener("keydown", escHandler);
  }

  const submitExam = async ({ timedOut = false } = {}) => {
    if (submitting) return;
    if (!timedOut) {
      const missing = (exam.questions || []).filter((q) => !String(answers[q.id] ?? "").trim());
      if (missing.length) {
        missing.forEach((q) => {
          el.querySelector(`[data-exam-q-id="${CSS.escape(q.id)}"]`)?.classList.add("is-missing");
        });
        el.querySelector(`[data-exam-q-id="${CSS.escape(missing[0].id)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        const msg = el.querySelector("#examModeMsg");
        if (msg) {
          msg.textContent = `⚠️ 還有 ${missing.length} 題還沒作答，完成後才能交卷喔！`;
          msg.classList.add("is-err");
        }
        return;
      }
    }
    submitting = true;
    stopTimer();
    window.townAudio?.playSfx?.("stamp");
    if (previewMode) {
      const resJson = gradeExamLocally(exam, answers, typingMeta, timedOut);
      renderResult(resJson);
      return;
    }
    const submitBtn = el.querySelector("#btnExamSubmitAll");
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "⏳ 批改中…"; }
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtAll) / 1000));
    try {
      const resp = await fetch("/api/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "submit", examId: exam.id, answers, typingMeta, timedOut, elapsedSec }),
      });
      const resJson = await resp.json().catch(() => ({}));
      if (!resp.ok || !resJson.ok) throw new Error(resJson.error || "送出失敗");
      renderResult(resJson);
    } catch (err) {
      submitting = false;
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "✅ 交卷並進入小鎮"; }
      const msg = el.querySelector("#examModeMsg");
      if (msg) {
        msg.textContent = `⚠️ ${err.message || "網路忙碌，請再試一次"}`;
        msg.classList.add("is-err");
      }
    }
  };

  const previewBarHtml = () => previewMode ? `
    <div class="tt-exam-preview-bar">
      <span>👁 模擬學生畫面（不寫入資料庫）</span>
      <div class="tt-exam-preview-actions">
        <button type="button" class="tt-exam-pv-btn ${simGrade === 3 ? "is-active" : ""}" data-pv-grade="3">3 年級（含注音）</button>
        <button type="button" class="tt-exam-pv-btn ${simGrade >= 4 ? "is-active" : ""}" data-pv-grade="5">4–6 年級（無注音）</button>
        <button type="button" class="tt-exam-pv-btn" data-pv-close="1">✕ 關閉預覽</button>
      </div>
    </div>
  ` : "";

  const bindPreviewBar = () => {
    if (!previewMode) return;
    el.querySelectorAll("[data-pv-grade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        simGrade = Number(btn.getAttribute("data-pv-grade")) || 3;
        renderExam();
      });
    });
    el.querySelector("[data-pv-close]")?.addEventListener("click", closeOverlay);
  };

  const renderExam = () => {
    const isGrade3 = simGrade === 3;
    const qs = exam.questions || [];
    const total = qs.length;
    const answered = qs.filter((q) => String(answers[q.id] ?? "").trim().length > 0).length;
    el.innerHTML = `
      <div class="tt-exam-card ${isGrade3 ? "" : "is-no-zhuyin"}">
        ${previewBarHtml()}
        <div class="tt-exam-head">
          <div>
            <span class="tt-exam-badge">📝 課堂測驗模式</span>
            <h2>${esc(exam.title || "未命名測驗")}</h2>
            <p class="tt-exam-desc">${esc(exam.description || "請仔細作答每一題，完成並送出後即可進入紙雕小鎮自由遊玩！")}</p>
          </div>
          <div class="tt-exam-head-meta">
            ${timeLimitSec > 0 ? `<div id="examCountdown" class="tt-exam-timer">⏱ ${fmtClock(timeLimitSec)}</div>` : ""}
            <div class="tt-exam-prog">已完成 <b>${answered}</b> / ${total} 題</div>
          </div>
        </div>

        <div class="tt-exam-body">
          ${qs.map((q, idx) => {
            const val = String(answers[q.id] ?? "");
            const domLbl = DOMAIN_ZH[q.domain] || "綜合";
            const typeLbl = TYPE_BADGE[q.type] || "題目";
            let controlHtml = "";
            if (q.type === "choice" && Array.isArray(q.options) && q.options.length) {
              controlHtml = `
                <div class="tt-exam-opts">
                  ${q.options.map((opt) => `
                    <button type="button" class="tt-exam-opt ${val === opt ? "is-picked" : ""}" data-exam-pick-q="${esc(q.id)}" data-exam-pick-val="${esc(opt)}">${esc(opt)}</button>
                  `).join("")}
                </div>
              `;
            } else if (q.type === "tf") {
              controlHtml = `
                <div class="tt-exam-tf-row">
                  <button type="button" class="tt-exam-opt tt-exam-tf-btn ${val === "是" ? "is-picked" : ""}" data-exam-pick-q="${esc(q.id)}" data-exam-pick-val="是">⭕ 是（對）</button>
                  <button type="button" class="tt-exam-opt tt-exam-tf-btn ${val === "否" ? "is-picked" : ""}" data-exam-pick-q="${esc(q.id)}" data-exam-pick-val="否">❌ 否（錯）</button>
                </div>
              `;
            } else if (q.type === "typing_zh" || q.type === "typing_en") {
              const isEn = q.type === "typing_en";
              const targetCls = isEn ? "is-en-typing" : (isGrade3 ? "is-zhuyin-force" : "");
              controlHtml = `
                <div class="tt-exam-typing-target ${targetCls}" data-no-copy="1">${esc(q.sentence || q.answer || "")}</div>
                <input type="text" class="tt-exam-input tt-exam-typing-inp ${isEn ? "is-en-typing" : ""}" data-exam-typing="${esc(q.id)}" data-exam-typing-lang="${isEn ? "en" : "zh"}" maxlength="240" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${isEn ? "請照著上方英文親手輸入（禁止貼上）…" : "請照著上方中文親手輸入（禁止貼上）…"}" value="${esc(val)}" />
                <div class="tt-exam-typing-meta" id="examTypingMeta_${esc(q.id)}">過關標準：正確率 ${q.minAcc || 85}% 以上（不可複製貼上）</div>
              `;
            } else if (q.type === "short") {
              controlHtml = `<textarea class="tt-exam-input tt-exam-textarea" data-exam-inp="${esc(q.id)}" maxlength="300" placeholder="請寫下你的想法或答案…">${esc(val)}</textarea>`;
            } else {
              controlHtml = `<input type="text" class="tt-exam-input" data-exam-inp="${esc(q.id)}" maxlength="120" autocomplete="off" spellcheck="false" placeholder="請填入答案…" value="${esc(val)}" />`;
            }
            return `
              <div class="tt-exam-q" data-exam-q-id="${esc(q.id)}">
                <div class="tt-exam-q-head">
                  <span class="tt-exam-q-num">第 ${idx + 1} 題 <em class="tt-exam-type-badge">${esc(typeLbl)}</em></span>
                  <span class="tt-exam-q-dom">${esc(domLbl)}</span>
                </div>
                <div class="tt-exam-q-text ${isGrade3 && q.type === "typing_zh" ? "is-zhuyin-force" : ""}">${esc(q.q || (q.type?.startsWith("typing_") ? "請照著下方文字正確輸入。" : ""))}</div>
                ${controlHtml}
              </div>
            `;
          }).join("")}
        </div>

        <div class="tt-exam-foot">
          <div id="examModeMsg" class="tt-exam-msg">${previewMode ? "這是模擬作答，點交卷可在前端即時看批改結果！" : "作答完成後點擊右側按鈕送出，即可進入小鎮喔！"}</div>
          <button type="button" id="btnExamSubmitAll" class="tt-btn-primary tt-exam-submit">${previewMode ? "✅ 模擬交卷看結果" : "✅ 交卷並進入小鎮"}</button>
        </div>
      </div>
    `;
    el.classList.remove("hidden");
    bindPreviewBar();

    const syncProg = () => {
      const done = qs.filter((q) => String(answers[q.id] ?? "").trim().length > 0).length;
      const pEl = el.querySelector(".tt-exam-prog");
      if (pEl) pEl.innerHTML = `已完成 <b>${done}</b> / ${total} 題`;
    };

    el.querySelectorAll("[data-no-copy]").forEach((node) => {
      node.addEventListener("copy", (e) => e.preventDefault());
      node.addEventListener("contextmenu", (e) => e.preventDefault());
    });
    el.querySelectorAll("[data-exam-pick-q]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.getAttribute("data-exam-pick-q");
        answers[qid] = btn.getAttribute("data-exam-pick-val");
        el.querySelectorAll(`[data-exam-pick-q="${CSS.escape(qid)}"]`).forEach((b) => b.classList.toggle("is-picked", b === btn));
        el.querySelector(`[data-exam-q-id="${CSS.escape(qid)}"]`)?.classList.remove("is-missing");
        syncProg();
      });
    });
    el.querySelectorAll("[data-exam-inp]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const qid = inp.getAttribute("data-exam-inp");
        answers[qid] = inp.value;
        el.querySelector(`[data-exam-q-id="${CSS.escape(qid)}"]`)?.classList.remove("is-missing");
        syncProg();
      });
    });
    el.querySelectorAll("[data-exam-typing]").forEach((inp) => {
      const qid = inp.getAttribute("data-exam-typing");
      const isEn = inp.getAttribute("data-exam-typing-lang") === "en";
      const qObj = qs.find((x) => x.id === qid);
      const block = (e) => {
        e.preventDefault();
        const mEl = el.querySelector(`#examTypingMeta_${CSS.escape(qid)}`);
        if (mEl) mEl.textContent = "🛡️ 打字測驗禁止複製貼上，請親手用鍵盤輸入喔！";
      };
      inp.addEventListener("paste", block);
      inp.addEventListener("drop", block);
      inp.addEventListener("input", () => {
        if (!typingMeta[qid]) typingMeta[qid] = { startedAt: Date.now(), elapsedSec: 0 };
        typingMeta[qid].elapsedSec = Math.max(1, Math.round((Date.now() - typingMeta[qid].startedAt) / 1000));
        answers[qid] = inp.value;
        el.querySelector(`[data-exam-q-id="${CSS.escape(qid)}"]`)?.classList.remove("is-missing");
        syncProg();
        const sec = typingMeta[qid].elapsedSec;
        const speed = isEn
          ? Math.round((inp.value.trim().split(/\s+/).filter(Boolean).length / sec) * 60)
          : Math.round((inp.value.replace(/\s+/g, "").length / sec) * 60);
        const mEl = el.querySelector(`#examTypingMeta_${CSS.escape(qid)}`);
        if (mEl) mEl.textContent = `目前輸入：${inp.value.length} 字 · 暫計 ${speed} ${isEn ? "WPM" : "字/分"}（過關正確率 ${qObj?.minAcc || 85}%）`;
      });
    });
    el.querySelector("#btnExamSubmitAll")?.addEventListener("click", () => submitExam({ timedOut: false }));

    stopTimer();
    if (timeLimitSec > 0) {
      const tick = () => {
        const used = Math.floor((Date.now() - startedAtAll) / 1000);
        const left = Math.max(0, timeLimitSec - used);
        const cEl = el.querySelector("#examCountdown");
        if (cEl) {
          cEl.textContent = `⏱ ${fmtClock(left)}`;
          cEl.classList.toggle("is-urgent", left <= 60);
        }
        if (left > 0 && left <= 15) {
          window.townAudio?.playBgm?.("exam_urgent", { fadeMs: 400 });
        }
        if (left > 0 && left <= 10) {
          window.townAudio?.playSfx?.("tick");
        }
        if (left <= 0) {
          stopTimer();
          window.townAudio?.playSfx?.("stamp");
          submitExam({ timedOut: true });
        }
      };
      tick();
      _countdownTimer = setInterval(tick, 1000);
    }
  };

  const renderResult = (res) => {
    stopTimer();
    const score = Number(res.score ?? 0);
    const items = Array.isArray(res.results) ? res.results : [];
    el.innerHTML = `
      <div class="tt-exam-card ${isGrade3 ? "" : "is-no-zhuyin"}">
        ${previewBarHtml()}
        <div class="tt-exam-head is-done">
          <div>
            <span class="tt-exam-badge is-ok">${res.timedOut ? "⏱ 時間到已自動交卷" : "🎉 測驗完成！"}</span>
            <h2>${esc(exam.title || "未命名測驗")}</h2>
            <p class="tt-exam-desc">答對 <b>${res.correct}</b> / ${res.total} 題 · 獲得 <b>+${res.xpGain || 0} XP</b></p>
          </div>
          <div class="tt-exam-score-pill">${score} 分</div>
        </div>

        <div class="tt-exam-body">
          ${items.map((it, idx) => `
            <div class="tt-exam-q ${it.ok ? "is-ok" : "is-wrong"}">
              <div class="tt-exam-q-head">
                <span class="tt-exam-q-num">${it.ok ? "✅" : "❌"} 第 ${idx + 1} 題 <em class="tt-exam-type-badge">${esc(TYPE_BADGE[it.type] || "題目")}</em></span>
                <span class="tt-exam-q-dom">${esc(DOMAIN_ZH[it.dom] || "綜合")}</span>
              </div>
              <div class="tt-exam-q-text">${esc(it.q)}</div>
              <div class="tt-exam-ans-row">
                <span>你的答案：<b>${esc(it.a || "（未作答）")}</b></span>
                ${it.accuracy !== undefined ? `<span class="badge">正確率 ${it.accuracy}% · ${it.speed || 0} ${esc(it.speedUnit || "")}</span>` : ""}
                ${!it.ok ? `<span class="tt-exam-ref">參考答案：<b>${esc(it.r)}</b></span>` : ""}
              </div>
              ${it.knowledge ? `<div class="tt-exam-know">📘 ${esc(it.knowledge)}</div>` : ""}
            </div>
          `).join("")}
        </div>

        <div class="tt-exam-foot">
          <div class="tt-exam-msg">${previewMode ? "模擬結果不會寫入任何學生資料。" : "看完訂正後，點擊右側按鈕就能開始遊玩小鎮囉！"}</div>
          <div style="display:flex;gap:8px;">
            ${previewMode ? `<button type="button" id="btnExamPreviewRetry" class="tt-exam-pv-btn" style="padding:10px 16px;font-size:.9rem;">🔄 重新模擬</button>` : ""}
            <button type="button" id="btnExamEnterTown" class="tt-btn-primary tt-exam-submit">${previewMode ? "✕ 關閉預覽" : "🏘️ 進入紙雕小鎮"}</button>
          </div>
        </div>
      </div>
    `;
    bindPreviewBar();
    el.querySelector("#btnExamPreviewRetry")?.addEventListener("click", () => {
      submitting = false;
      answers = {};
      typingMeta = {};
      startedAtAll = Date.now();
      renderExam();
    });
    el.querySelector("#btnExamEnterTown")?.addEventListener("click", () => {
      closeOverlay();
      if (!previewMode) onComplete?.(res);
    });
  };

  _isOpen = true;
  if (!previewMode) plaza?.setPlayerMoveLock?.(true);
  renderExam();
}

export function openExamPreviewOverlay(exam, { grade = 3 } = {}) {
  if (!exam || !Array.isArray(exam.questions) || !exam.questions.length) return false;
  const safeExam = {
    ...exam,
    questions: exam.questions.map((q, idx) => ({
      ...q,
      id: q.id || `q${idx + 1}`,
      type: q.type || (Array.isArray(q.options) && q.options.length >= 2 ? "choice" : "short"),
    })),
  };
  mountExamSession(safeExam, { previewMode: true, initialGrade: grade });
  return true;
}

export async function checkAndRunExamMode({ profile, plaza, onComplete } = {}) {
  if (!profile || profile.role !== "student") return false;
  if (_isOpen) return true;
  const studentGrade = resolveStudentGrade(profile.className);
  let data;
  try {
    const resp = await fetch("/api/exam?action=check", { credentials: "same-origin", cache: "no-store" });
    if (!resp.ok) return false;
    data = await resp.json();
  } catch {
    return false;
  }
  const exam = data?.activeExam;
  if (!exam || !Array.isArray(exam.questions) || !exam.questions.length) return false;
  mountExamSession(exam, { previewMode: false, initialGrade: studentGrade || 5, plaza, onComplete });
  return true;
}
