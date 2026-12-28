// 《紙雕小鎮：打字物語》學生端「測驗模式」強制鎖定視窗
// 當教師／管理員對該學生所屬年段或班級開啟測驗時，登入後只顯示此測驗畫面；
// 完成所有題目並送出後，伺服器批改並自動同步至適性化分析報告，才可點擊「進入小鎮」開始遊玩。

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

let _overlayEl = null;
let _isOpen = false;

export function isExamModeLocked() {
  return _isOpen;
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

export async function checkAndRunExamMode({ profile, plaza, onComplete } = {}) {
  if (!profile || profile.role !== "student") return false;
  if (_isOpen) return true;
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
  let submitting = false;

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
          <div class="tt-exam-prog">已完成 <b>${answered}</b> / ${total} 題</div>
        </div>

        <div class="tt-exam-body">
          ${exam.questions.map((q, idx) => {
            const val = String(answers[q.id] ?? "");
            const domLbl = DOMAIN_ZH[q.domain] || "綜合";
            return `
              <div class="tt-exam-q" data-exam-q-id="${esc(q.id)}">
                <div class="tt-exam-q-head">
                  <span class="tt-exam-q-num">第 ${idx + 1} 題</span>
                  <span class="tt-exam-q-dom">${esc(domLbl)}</span>
                </div>
                <div class="tt-exam-q-text">${esc(q.q)}</div>
                ${q.type === "choice" && Array.isArray(q.options) && q.options.length ? `
                  <div class="tt-exam-opts">
                    ${q.options.map((opt) => `
                      <button type="button" class="tt-exam-opt ${val === opt ? "is-picked" : ""}" data-exam-pick-q="${esc(q.id)}" data-exam-pick-val="${esc(opt)}">
                        ${esc(opt)}
                      </button>
                    `).join("")}
                  </div>
                ` : `
                  <input type="text" class="tt-exam-input" data-exam-inp="${esc(q.id)}" maxlength="120" autocomplete="off" spellcheck="false" placeholder="請輸入答案…" value="${esc(val)}" />
                `}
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

    el.querySelector("#btnExamSubmitAll")?.addEventListener("click", async () => {
      if (submitting) return;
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
      submitting = true;
      const submitBtn = el.querySelector("#btnExamSubmitAll");
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "⏳ 批改中…"; }
      try {
        const resp = await fetch("/api/exam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ action: "submit", examId: exam.id, answers }),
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
    });
  };

  const renderResult = (res) => {
    const score = Number(res.score ?? 0);
    const items = Array.isArray(res.results) ? res.results : [];
    el.innerHTML = `
      <div class="tt-exam-card">
        <div class="tt-exam-head is-done">
          <div>
            <span class="tt-exam-badge is-ok">🎉 測驗完成！</span>
            <h2>${esc(exam.title)}</h2>
            <p class="tt-exam-desc">答對 <b>${res.correct}</b> / ${res.total} 題 · 獲得 <b>+${res.xpGain || 0} XP</b></p>
          </div>
          <div class="tt-exam-score-pill">${score} 分</div>
        </div>

        <div class="tt-exam-body">
          ${items.map((it, idx) => `
            <div class="tt-exam-q ${it.ok ? "is-ok" : "is-wrong"}">
              <div class="tt-exam-q-head">
                <span class="tt-exam-q-num">${it.ok ? "✅" : "❌"} 第 ${idx + 1} 題</span>
                <span class="tt-exam-q-dom">${esc(DOMAIN_ZH[it.dom] || "綜合")}</span>
              </div>
              <div class="tt-exam-q-text">${esc(it.q)}</div>
              <div class="tt-exam-ans-row">
                <span>你的答案：<b>${esc(it.a || "（未作答）")}</b></span>
                ${!it.ok ? `<span class="tt-exam-ref">正確答案：<b>${esc(it.r)}</b></span>` : ""}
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
