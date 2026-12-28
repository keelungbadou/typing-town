// 《紙雕小鎮：打字物語》後台「測驗模式」管理模組（支援分年段／班級鎖定、JSON 匯入、成績檢視與 CSV 匯出）

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtTs(ts) {
  const n = Number(ts || 0);
  if (!n) return "—";
  try {
    const d = new Date(n);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  } catch { return "—"; }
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

const SAMPLE_EXAM_JSON = {
  title: "四年級綜合隨堂小測驗（範例）",
  subject: "science",
  domain: "science",
  description: "請仔細閱讀每一題，全部作答完成並送出後即可進入紙雕小鎮自由遊玩！",
  targetType: "class",
  targetGrades: [4],
  targetClasses: ["401"],
  active: false,
  questions: [
    {
      id: "q1",
      type: "choice",
      domain: "science",
      q: "植物進行光合作用時，除了陽光和水，還需要吸收哪一種氣體？",
      options: ["氧氣", "二氧化碳", "氮氣", "氫氣"],
      answer: "二氧化碳",
      knowledge: "植物會吸收二氧化碳並釋放氧氣。",
    },
    {
      id: "q2",
      type: "choice",
      domain: "math",
      q: "一個長方形長 12 公分、寬 5 公分，請問它的周長是多少公分？",
      options: ["17 公分", "34 公分", "60 公分", "24 公分"],
      answer: "34 公分",
      knowledge: "長方形周長 =（長 + 寬）× 2 =（12 + 5）× 2 = 34 公分。",
    },
    {
      id: "q3",
      type: "short",
      domain: "zh_lang",
      q: "「小鳥在枝頭快樂地唱歌」運用了哪一種修辭法？（請填兩字）",
      answer: "擬人",
      knowledge: "把動物當作人一樣賦予人類的動作或情感，就是「擬人」修辭。",
    },
    {
      id: "q4",
      type: "choice",
      domain: "en_lang",
      q: "填空：\"She ____ a cute cat.\"（請選擇正確的動詞）",
      options: ["have", "has", "is", "are"],
      answer: "has",
      knowledge: "第三人稱單數主詞 She 搭配動詞 has。",
    },
  ],
};

const AI_PROMPT_TEMPLATE = `請幫我出 5 題適合國小 [填年級，如 4 年級] 的 [填科目，如自然／數學／國語／英語] 測驗題，嚴格只輸出合法 JSON（繁體中文），格式必須符合以下範本：
${JSON.stringify(SAMPLE_EXAM_JSON, null, 2)}

規則：
1. domain 可用：zh_lang / en_lang / math / science / health / social / life
2. type 為 "choice"（單選題，必須含 4 個 options，answer 必須與其中一個選項完全相同）或 "short"（簡答/填空題，不需要 options）
3. 每題都要附簡短 knowledge 解析，方便學生送出後訂正學習。`;

let _container = null;
let _toast = () => {};
let _state = {
  staffRole: "admin",
  exams: [],
  availableClasses: [],
  view: "list", // "list" | "create" | "results"
  parsedDraft: null,
  activeResultExam: null,
  activeResults: [],
  busy: false,
};

function targetLabel(ex) {
  if (!ex) return "—";
  if (ex.targetType === "all") return "全校所有學生";
  if (ex.targetType === "grade") {
    return (ex.targetGrades || []).map((g) => `${g} 年級`).join("、") || "未指定年段";
  }
  return (ex.targetClasses || []).join("、") || "未指定班級";
}

async function apiGet(url) {
  const resp = await fetch(url, { credentials: "same-origin" });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || !json.ok) throw new Error(json.error || `HTTP ${resp.status}`);
  return json;
}

async function apiPost(body) {
  const resp = await fetch("/api/exam", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(body),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || !json.ok) throw new Error(json.error || `HTTP ${resp.status}`);
  return json;
}

export async function mountAdminExamPane(container, toastFn) {
  if (!container) return;
  _container = container;
  _toast = typeof toastFn === "function" ? toastFn : () => {};
  renderShell();
  await loadExamList();
}

async function loadExamList() {
  try {
    const data = await apiGet("/api/exam?action=list");
    _state.staffRole = data.staffRole || "admin";
    _state.exams = Array.isArray(data.exams) ? data.exams : [];
    _state.availableClasses = Array.isArray(data.availableClasses) ? data.availableClasses : [];
    render();
  } catch (err) {
    _toast(`⚠️ 載入測驗清單失敗：${err.message}`);
    if (_container) {
      _container.innerHTML = `<div class="card"><p class="muted">無法載入測驗模式：${esc(err.message)}</p></div>`;
    }
  }
}

function renderShell() {
  if (!_container) return;
  _container.innerHTML = `<div class="card"><p class="muted">正在載入測驗模式管理…</p></div>`;
}

function render() {
  if (!_container) return;
  if (_state.view === "create") {
    renderCreateView();
    return;
  }
  if (_state.view === "results") {
    renderResultsView();
    return;
  }
  renderListView();
}

function renderListView() {
  const activeCount = _state.exams.filter((e) => e.active).length;
  const totalSubs = _state.exams.reduce((a, e) => a + Number(e.submittedCount || 0), 0);

  _container.innerHTML = `
    <div class="card">
      <div class="card-header" style="flex-wrap:wrap; gap:10px;">
        <div>
          <h2 class="hand-title" style="font-size:1.15rem;">📝 測驗模式管理</h2>
          <p class="muted" style="font-size:0.84rem; margin-top:4px;">開啟測驗後，符合年段／班級的學生登入時只會看到測驗畫面，完成並送出才能進入小鎮自由遊玩。成績也會同步寫入「適性化分析」。</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" id="btnExamDownloadTpl">⬇ 下載試題範本 JSON</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamCopyPrompt">📋 複製 AI 出題指令</button>
          <button type="button" class="btn btn-primary btn-sm" id="btnExamOpenCreate">＋ 匯入／新增測驗</button>
        </div>
      </div>

      <div class="adm-kpi-strip" style="margin:12px 0 14px;">
        <div class="adm-kpi-box"><span class="k-lbl">測驗份數</span><span class="k-val">${_state.exams.length}</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">進行中測驗</span><span class="k-val" style="color:${activeCount ? "#15803d" : "inherit"};">${activeCount}</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">累計繳交人次</span><span class="k-val">${totalSubs}</span></div>
      </div>

      ${_state.exams.length ? `
        <div style="display:grid; gap:10px;">
          ${_state.exams.map((ex) => `
            <div class="adm-tool-card" style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; ${ex.active ? "border:1.5px solid #16a34a; background:#f0fdf4;" : ""}">
              <div style="min-width:220px; flex:1;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span class="badge ${ex.active ? "badge-ok" : ""}" style="${ex.active ? "background:#16a34a;color:#fff;" : ""}">${ex.active ? "🟢 進行中（登入鎖定）" : "⏸ 已關閉"}</span>
                  <strong style="font-size:1rem;">${esc(ex.title)}</strong>
                </div>
                <p class="muted" style="font-size:0.83rem; margin-top:5px;">
                  對象：<b>${esc(targetLabel(ex))}</b> ·
                  領域：${esc(DOMAIN_ZH[ex.domain] || "綜合")} ·
                  題數：${ex.questionCount || 0} 題 ·
                  已繳交：<b>${ex.submittedCount || 0}</b> 人${ex.avgScore !== null && ex.avgScore !== undefined ? `（平均 ${ex.avgScore} 分）` : ""}
                </p>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn ${ex.active ? "btn-outline" : "btn-primary"} btn-sm" data-exam-toggle="${esc(ex.id)}" data-exam-next="${ex.active ? "0" : "1"}">${ex.active ? "⏸ 關閉測驗" : "▶ 開啟測驗"}</button>
                <button type="button" class="btn btn-outline btn-sm" data-exam-results="${esc(ex.id)}">📊 查看成績</button>
                <button type="button" class="btn btn-danger btn-sm" data-exam-del="${esc(ex.id)}">刪除</button>
              </div>
            </div>
          `).join("")}
        </div>
      ` : `
        <div class="adm-r-card" style="text-align:center; padding:26px 16px;">
          <p class="muted" style="margin-bottom:10px;">目前還沒有建立任何測驗。先下載範本請 AI 出題，再點「匯入／新增測驗」即可！</p>
        </div>
      `}
    </div>
  `;

  _container.querySelector("#btnExamDownloadTpl")?.addEventListener("click", downloadTemplateJson);
  _container.querySelector("#btnExamCopyPrompt")?.addEventListener("click", copyAiPrompt);
  _container.querySelector("#btnExamOpenCreate")?.addEventListener("click", () => {
    _state.parsedDraft = null;
    _state.view = "create";
    render();
  });
  _container.querySelectorAll("[data-exam-toggle]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (_state.busy) return;
      _state.busy = true;
      try {
        const examId = btn.getAttribute("data-exam-toggle");
        const nextActive = btn.getAttribute("data-exam-next") === "1";
        await apiPost({ action: "toggle", examId, active: nextActive });
        _toast(nextActive ? "🟢 已開啟測驗！學生登入將會鎖定作答畫面" : "⏸ 已關閉測驗，學生可自由進入小鎮");
        await loadExamList();
      } catch (err) {
        _toast(`⚠️ 操作失敗：${err.message}`);
      } finally {
        _state.busy = false;
      }
    });
  });
  _container.querySelectorAll("[data-exam-results]").forEach((btn) => {
    btn.addEventListener("click", () => openExamResults(btn.getAttribute("data-exam-results")));
  });
  _container.querySelectorAll("[data-exam-del]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (_state.busy) return;
      if (!confirm("確定刪除此份測驗與所有繳交成績嗎？此動作無法復原。")) return;
      _state.busy = true;
      try {
        await apiPost({ action: "delete", examId: btn.getAttribute("data-exam-del") });
        _toast("🗑️ 已刪除測驗");
        await loadExamList();
      } catch (err) {
        _toast(`⚠️ 刪除失敗：${err.message}`);
      } finally {
        _state.busy = false;
      }
    });
  });
}

function renderCreateView() {
  const isAdmin = _state.staffRole === "admin";
  const classes = _state.availableClasses || [];
  _container.innerHTML = `
    <div class="card">
      <div class="card-header" style="flex-wrap:wrap; gap:10px;">
        <h2 class="hand-title" style="font-size:1.12rem;">＋ 匯入 JSON 建立測驗</h2>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" id="btnExamDownloadTpl">⬇ 下載 JSON 範本</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamCopyPrompt">📋 複製 AI 出題指令</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamBackList">← 返回清單</button>
        </div>
      </div>

      <div class="adm-form" style="max-width:none; margin-top:10px; display:grid; gap:12px;">
        <div>
          <label for="examJsonFile">1. 上傳試題 JSON 檔案（或於下方直接貼上 AI 產生的 JSON）</label>
          <input type="file" id="examJsonFile" accept=".json,application/json" class="adm-input" />
        </div>
        <div>
          <label for="examJsonPaste">試題 JSON 內容</label>
          <textarea id="examJsonPaste" class="adm-textarea" style="min-height:160px; font-family:monospace; font-size:0.82rem;" placeholder="貼上符合範本格式的 JSON…"></textarea>
          <div style="margin-top:6px;">
            <button type="button" class="btn btn-outline btn-sm" id="btnExamParseJson">🔍 解析並預覽題目</button>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
          <div>
            <label for="examTitleInp">2. 測驗名稱（可覆蓋 JSON 內標題）</label>
            <input type="text" id="examTitleInp" class="adm-input" placeholder="例：304 班第四週自然隨堂考" />
          </div>
          <div>
            <label for="examTargetType">3. 套用對象</label>
            <select id="examTargetType" class="adm-select">
              <option value="class" selected>依指定班級</option>
              ${isAdmin ? `<option value="grade">依年段（3–6 年級）</option><option value="all">全校所有學生</option>` : ""}
            </select>
          </div>
        </div>

        <div id="examGradesBox" class="hidden" style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
          <strong style="font-size:0.88rem;">勾選年段：</strong>
          ${[3, 4, 5, 6].map((g) => `<label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" data-exam-grade="${g}" /> ${g} 年級</label>`).join("")}
        </div>

        <div id="examClassesBox" style="display:grid; gap:6px;">
          <strong style="font-size:0.88rem;">勾選班級（或於右側手動輸入逗號分隔）：</strong>
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            ${classes.map((c) => `<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;padding:3px 8px;border:1px solid var(--border);border-radius:999px;background:#fff;"><input type="checkbox" data-exam-cls="${esc(c)}" /> ${esc(c)}</label>`).join("") || `<span class="muted" style="font-size:0.82rem;">尚無已核准學生班級</span>`}
          </div>
          <input type="text" id="examClassesExtra" class="adm-input" placeholder="也可手動輸入班級代碼，逗號分隔（例：304,305）" />
        </div>

        <label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-weight:700;">
          <input type="checkbox" id="examActiveNow" style="width:16px; height:16px;" checked />
          <span>儲存後立即開啟測驗（符合對象的學生下次登入就會鎖定作答）</span>
        </label>

        <div id="examPreviewBox" class="hidden adm-r-card"></div>

        <div style="display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" id="btnExamCancel">取消</button>
          <button type="button" class="btn btn-primary" id="btnExamSaveConfirm" disabled>✅ 確認建立並匯入測驗</button>
        </div>
      </div>
    </div>
  `;

  const syncTargetVis = () => {
    const t = _container.querySelector("#examTargetType")?.value || "class";
    _container.querySelector("#examGradesBox")?.classList.toggle("hidden", t !== "grade");
    _container.querySelector("#examClassesBox")?.classList.toggle("hidden", t !== "class");
  };
  _container.querySelector("#examTargetType")?.addEventListener("change", syncTargetVis);
  syncTargetVis();

  const applyParsedJson = (text) => {
    let raw;
    try {
      raw = JSON.parse(String(text || "").replace(/^\uFEFF/, ""));
    } catch (e) {
      _toast(`⚠️ JSON 格式錯誤：${e.message}`);
      return;
    }
    const qs = Array.isArray(raw?.questions) ? raw.questions : [];
    if (!qs.length) {
      _toast("⚠️ JSON 裡找不到 questions 題目陣列");
      return;
    }
    _state.parsedDraft = raw;
    const titleInp = _container.querySelector("#examTitleInp");
    if (titleInp && !titleInp.value.trim() && raw.title) titleInp.value = raw.title;
    if (Array.isArray(raw.targetGrades)) {
      raw.targetGrades.forEach((g) => {
        const chk = _container.querySelector(`[data-exam-grade="${Number(g)}"]`);
        if (chk) chk.checked = true;
      });
    }
    if (Array.isArray(raw.targetClasses) && raw.targetClasses.length) {
      const matched = [];
      const extra = [];
      raw.targetClasses.forEach((c) => {
        const chk = _container.querySelector(`[data-exam-cls="${CSS.escape(String(c))}"]`);
        if (chk) { chk.checked = true; matched.push(c); } else extra.push(c);
      });
      const extraInp = _container.querySelector("#examClassesExtra");
      if (extraInp && extra.length) extraInp.value = extra.join(",");
    }
    if (raw.targetType && ["all", "grade", "class"].includes(raw.targetType)) {
      const sel = _container.querySelector("#examTargetType");
      if (sel && sel.querySelector(`option[value="${raw.targetType}"]`)) {
        sel.value = raw.targetType;
        syncTargetVis();
      }
    }
    const prev = _container.querySelector("#examPreviewBox");
    if (prev) {
      prev.classList.remove("hidden");
      prev.innerHTML = `
        <h4>👀 預覽：共 ${qs.length} 題（領域：${esc(DOMAIN_ZH[raw.domain] || raw.domain || "綜合")}）</h4>
        <ol style="margin:6px 0 0 18px; display:grid; gap:6px; font-size:0.86rem;">
          ${qs.slice(0, 12).map((q) => `
            <li>
              <strong>[${q.type === "choice" || (Array.isArray(q.options) && q.options.length >= 2) ? "選擇" : "簡答"}]</strong>
              ${esc(q.q || q.question || "")}
              <span class="badge" style="margin-left:4px;">答案：${esc(q.answer ?? q.ans ?? "")}</span>
            </li>
          `).join("")}
          ${qs.length > 12 ? `<li class="muted">…其餘 ${qs.length - 12} 題已一併載入</li>` : ""}
        </ol>
      `;
    }
    const saveBtn = _container.querySelector("#btnExamSaveConfirm");
    if (saveBtn) saveBtn.disabled = false;
    _toast(`✅ 成功解析 ${qs.length} 題！確認對象後即可儲存`);
  };

  _container.querySelector("#examJsonFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ta = _container.querySelector("#examJsonPaste");
    if (ta) ta.value = text;
    applyParsedJson(text);
  });
  _container.querySelector("#btnExamParseJson")?.addEventListener("click", () => {
    applyParsedJson(_container.querySelector("#examJsonPaste")?.value || "");
  });
  _container.querySelector("#btnExamDownloadTpl")?.addEventListener("click", downloadTemplateJson);
  _container.querySelector("#btnExamCopyPrompt")?.addEventListener("click", copyAiPrompt);
  const goBack = () => { _state.view = "list"; render(); };
  _container.querySelector("#btnExamBackList")?.addEventListener("click", goBack);
  _container.querySelector("#btnExamCancel")?.addEventListener("click", goBack);

  _container.querySelector("#btnExamSaveConfirm")?.addEventListener("click", async () => {
    if (!_state.parsedDraft || _state.busy) return;
    const targetType = _container.querySelector("#examTargetType")?.value || "class";
    const targetGrades = [..._container.querySelectorAll("[data-exam-grade]:checked")].map((c) => Number(c.getAttribute("data-exam-grade")));
    const checkedCls = [..._container.querySelectorAll("[data-exam-cls]:checked")].map((c) => c.getAttribute("data-exam-cls"));
    const extraCls = String(_container.querySelector("#examClassesExtra")?.value || "").split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean);
    const targetClasses = [...new Set([...checkedCls, ...extraCls])];
    const payload = {
      ..._state.parsedDraft,
      title: String(_container.querySelector("#examTitleInp")?.value || _state.parsedDraft.title || "").trim(),
      targetType,
      targetGrades,
      targetClasses,
      active: Boolean(_container.querySelector("#examActiveNow")?.checked),
    };
    _state.busy = true;
    try {
      await apiPost({ action: "import", exam: payload });
      _toast("✅ 測驗已建立並匯入成功！");
      _state.view = "list";
      await loadExamList();
    } catch (err) {
      _toast(`⚠️ 建立失敗：${err.message}`);
    } finally {
      _state.busy = false;
    }
  });
}

async function openExamResults(examId) {
  try {
    const data = await apiGet(`/api/exam?action=results&examId=${encodeURIComponent(examId)}`);
    _state.activeResultExam = data.exam;
    _state.activeResults = Array.isArray(data.submissions) ? data.submissions : [];
    _state.view = "results";
    render();
  } catch (err) {
    _toast(`⚠️ 讀取成績失敗：${err.message}`);
  }
}

function renderResultsView() {
  const ex = _state.activeResultExam;
  const subs = _state.activeResults || [];
  const avg = subs.length ? Math.round(subs.reduce((a, s) => a + Number(s.score || 0), 0) / subs.length) : "—";
  _container.innerHTML = `
    <div class="card">
      <div class="card-header" style="flex-wrap:wrap; gap:10px;">
        <div>
          <h2 class="hand-title" style="font-size:1.12rem;">📊 測驗成績：${esc(ex?.title || "")}</h2>
          <p class="muted" style="font-size:0.83rem; margin-top:4px;">對象：${esc(targetLabel(ex))} · 繳交 ${subs.length} 人 · 平均 ${avg}${avg === "—" ? "" : " 分"}</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" id="btnExamExportCsv">⬇ 匯出成績 CSV</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamBackList">← 返回清單</button>
        </div>
      </div>

      ${subs.length ? `
        <div class="adm-table-wrap" style="margin-top:10px;">
          <table style="min-width:560px;">
            <thead><tr><th>班級</th><th>座號</th><th>姓名</th><th>分數</th><th>答對</th><th>繳交時間</th><th>操作</th></tr></thead>
            <tbody>
              ${subs.map((s) => `
                <tr>
                  <td>${esc(s.className || "—")}</td>
                  <td>${esc(s.seatNo || "—")}</td>
                  <td><strong>${esc(s.displayName || "—")}</strong></td>
                  <td><span class="badge ${Number(s.score) >= 60 ? "badge-ok" : "badge-err"}">${s.score} 分</span></td>
                  <td>${s.correct}/${s.total}</td>
                  <td class="muted">${fmtTs(s.submittedAt)}</td>
                  <td><button type="button" class="btn btn-outline btn-sm" data-exam-reset-uid="${esc(s.uid)}">開放重考</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `<p class="muted" style="padding:18px 0;">目前尚無學生完成繳交。</p>`}
    </div>
  `;
  _container.querySelector("#btnExamBackList")?.addEventListener("click", () => { _state.view = "list"; render(); });
  _container.querySelector("#btnExamExportCsv")?.addEventListener("click", () => {
    const header = ["班級", "座號", "姓名", "分數", "答對題數", "總題數", "繳交時間"];
    const rows = subs.map((s) => [s.className, s.seatNo, s.displayName, s.score, s.correct, s.total, fmtTs(s.submittedAt)]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `測驗成績_${(ex?.title || "exam").replace(/[\\/:*?"<>|]/g, "")}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  _container.querySelectorAll("[data-exam-reset-uid]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (_state.busy || !ex) return;
      if (!confirm("確定清除此學生的繳交紀錄並讓他重新測驗嗎？")) return;
      _state.busy = true;
      try {
        await apiPost({ action: "reset_submission", examId: ex.id, uid: btn.getAttribute("data-exam-reset-uid") });
        _toast("✅ 已開放重考！");
        await openExamResults(ex.id);
      } catch (err) {
        _toast(`⚠️ 操作失敗：${err.message}`);
      } finally {
        _state.busy = false;
      }
    });
  });
}

function downloadTemplateJson() {
  const blob = new Blob([JSON.stringify(SAMPLE_EXAM_JSON, null, 2)], { type: "application/json;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "紙雕小鎮_測驗試題範本.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  _toast("⬇ 已下載試題範本 JSON！");
}

async function copyAiPrompt() {
  try {
    await navigator.clipboard.writeText(AI_PROMPT_TEMPLATE);
    _toast("📋 已複製 AI 出題指令！直接貼給 ChatGPT / Gemini 即可");
  } catch {
    window.prompt("請手動複製以下 AI 出題指令：", AI_PROMPT_TEMPLATE);
  }
}
