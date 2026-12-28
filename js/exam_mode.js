// 《紙雕小鎮：打字物語》學生端「測驗模式」強制鎖定視窗
// 支援 6 種題型：選擇(choice)、是非(tf)、填空(fill)、問答(short)、中打測驗(typing_zh)、英打測驗(typing_en)
// 支援作答倒數計時（時間到自動交卷）與打字防複製貼上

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

function ensureOverlay() {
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

function resolveStudentGrade(cls) {
  const s = String(cls || "").trim();
  const m = s.match(/^([3-6])\d{2}/) || s.match(/^([3-6])\s*年/);
  return m ? Number(m[1]) : 0;
}

export async function checkAndRunExamMode({ profile, plaza, onComplete } = {}) {
  if (!profile || profile.role !== "student") return false;
  if (_isOpen) return true;
  const studentGrade = resolveStudentGrade(profile.className);
  const isGrade3 = studentGrade === 3;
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

  _isOpen = true;
  plaza?.setPlayerMoveLock?.(true);
  const el = ensureOverlay();
  const answers = {};
  const typingMeta = {}; // { [qid]: { startedAt, elapsedSec } }
  const startedAtAll = Date.now();
  const timeLimitSec = Math.max(0, Math.round((Number(exam.timeLimitMin) || 0) * 60));
  let submitting = false;

  const submitExam = async ({ timedOut = false } = {}) => {
    if (submitting) return;
    if (!timedOut) {
      const missing = exam.questions.filter((q) => !String(answers[q.id] ?? "").trim());
      if (missing.length) {
        missing.forEach((q) => {
          el.querySelector(`[data-exam-q-id="${CSS.escape(q.id)}"]`)?.classList.add("is-missing");
        });
        const firstEl = el.querySelector(`[data-exam-q-id="${CSS.escape(missing[0].id)}"]`);
        firstEl?.scrollIntoView({ behavior: "smooth", block: "center" });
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
    const submitBtn = el.querySelector("#btnExamSubmitAll");
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "⏳ 批改中…"; }
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAtAll) / 1000));
    try {
      const resp = await fetch("/api/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "submit",
          examId: exam.id,
          answers,
          typingMeta,
          timedOut,
          elapsedSec,
        }),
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

  const renderExam = () => {
    const total = exam.questions.length;
    const answered = exam.questions.filter((q) => String(answers[q.id] ?? "").trim().length > 0).length;
    el.innerHTML = `
      <div class="tt-exam-card">
        <div class="tt-exam-head">
          <div>
            <span class="tt-exam-badge">📝 課堂測驗模式</span>
            <h2>${esc(exam.title)}</h2>
            <p class="tt-exam-desc">${esc(exam.description || "請仔細作答每一題，完成並送出後即可進入紙雕小鎮自由遊玩！")}</p>
          </div>
          <div class="tt-exam-head-meta">
            ${timeLimitSec > 0 ? `<div id="examCountdown" class="tt-exam-timer">⏱ ${fmtClock(timeLimitSec)}</div>` : ""}
            <div class="tt-exam-prog">已完成 <b>${answered}</b> / ${total} 題</div>
          </div>
        </div>

        <div class="tt-exam-body">
          ${exam.questions.map((q, idx) => {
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
                <div class="tt-exam-typing-target ${targetCls}" data-no-copy="1">${esc(q.sentence || "")}</div>
                <input type="text" class="tt-exam-input tt-exam-typing-inp" data-exam-typing="${esc(q.id)}" data-exam-typing-lang="${isEn ? "en" : "zh"}" maxlength="240" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${isEn ? "請照著上方英文親手輸入（禁止貼上）…" : "請照著上方中文親手輸入（禁止貼上）…"}" value="${esc(val)}" />
                <div class="tt-exam-typing-meta" id="examTypingMeta_${esc(q.id)}">過關標準：正確率 ${q.minAcc || 85}% 以上（不可複製貼上）</div>
              `;
            } else if (q.type === "short") {
              controlHtml = `
                <textarea class="tt-exam-input tt-exam-textarea" data-exam-inp="${esc(q.id)}" maxlength="300" placeholder="請寫下你的想法或答案…">${esc(val)}</textarea>
              `;
            } else {
              controlHtml = `
                <input type="text" class="tt-exam-input" data-exam-inp="${esc(q.id)}" maxlength="120" autocomplete="off" spellcheck="false" placeholder="請填入答案…" value="${esc(val)}" />
              `;
            }
            return `
              <div class="tt-exam-q" data-exam-q-id="${esc(q.id)}">
                <div class="tt-exam-q-head">
                  <span class="tt-exam-q-num">第 ${idx + 1} 題 <em class="tt-exam-type-badge">${esc(typeLbl)}</em></span>
                  <span class="tt-exam-q-dom">${esc(domLbl)}</span>
                </div>
                <div class="tt-exam-q-text ${isGrade3 && q.type === "typing_zh" ? "is-zhuyin-force" : ""}">${esc(q.q)}</div>
                ${controlHtml}
              </div>
            `;
          }).join("")}
        </div>

        <div class="tt-exam-foot">
          <div id="examModeMsg" class="tt-exam-msg">作答完成後點擊右側按鈕送出，即可進入小鎮喔！</div>
          <button type="button" id="btnExamSubmitAll" class="tt-btn-primary tt-exam-submit">✅ 交卷並進入小鎮</button>
        </div>
      </div>
    `;
    el.classList.remove("hidden");

    const syncProg = () => {
      const done = exam.questions.filter((q) => String(answers[q.id] ?? "").trim().length > 0).length;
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
        const optVal = btn.getAttribute("data-exam-pick-val");
        answers[qid] = optVal;
        el.querySelectorAll(`[data-exam-pick-q="${CSS.escape(qid)}"]`).forEach((b) => {
          b.classList.toggle("is-picked", b === btn);
        });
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
      const qObj = exam.questions.find((x) => x.id === qid);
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
        if (left <= 0) {
          stopTimer();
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
      <div class="tt-exam-card">
        <div class="tt-exam-head is-done">
          <div>
            <span class="tt-exam-badge is-ok">${res.timedOut ? "⏱ 時間到已自動交卷" : "🎉 測驗完成！"}</span>
            <h2>${esc(exam.title)}</h2>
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
          <div class="tt-exam-msg">看完訂正後，點擊右側按鈕就能開始遊玩小鎮囉！</div>
          <button type="button" id="btnExamEnterTown" class="tt-btn-primary tt-exam-submit">🏘️ 進入紙雕小鎮</button>
        </div>
      </div>
    `;

    el.querySelector("#btnExamEnterTown")?.addEventListener("click", () => {
      el.classList.add("hidden");
      _isOpen = false;
      plaza?.setPlayerMoveLock?.(false);
      onComplete?.(res);
    });
  };

  renderExam();
  return true;
}
