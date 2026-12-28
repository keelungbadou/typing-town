// 《紙雕小鎮：打字物語》後台「測驗模式」管理模組
// 支援：全校／年段／班級鎖定、限時倒數設定、6 種題型 JSON 匯入（選擇／是非／填空／問答／中打／英打）、成績檢視與 CSV 匯出

import { openExamPreviewOverlay } from "./exam_mode.js";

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

const TYPE_ZH = {
  choice: "選擇題",
  tf: "是非題",
  fill: "填空題",
  short: "問答題",
  typing_zh: "中打測驗",
  typing_en: "英打測驗",
};

const SAMPLE_EXAM_JSON = {
  title: "三年級全題型綜合小測驗（範例）",
  subject: "zh",
  domain: "zh_lang",
  description: "包含選擇、是非、填空、問答與中英文打字測驗，時間內完成並送出即可進入小鎮！",
  targetType: "grade",
  targetGrades: [3],
  targetClasses: [],
  timeLimitMin: 10,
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
      type: "tf",
      domain: "social",
      q: "在溪邊戲水時，如果遇到雷雨天應該立刻離開水域。",
      answer: "是",
      knowledge: "雷雨天容易發生落雷與溪水暴漲，必須立刻遠離水域。",
    },
    {
      id: "q3",
      type: "fill",
      domain: "math",
      q: "一條長 40 公尺的步道一旁種樹，每隔 5 公尺種 1 棵，頭尾都種，一共種 ＿＿ 棵樹。",
      answer: "9",
      accept: ["9棵", "九棵", "九"],
      knowledge: "40 ÷ 5 = 8 個間隔，頭尾都種要加 1：8 + 1 = 9 棵。",
    },
    {
      id: "q4",
      type: "short",
      domain: "zh_lang",
      q: "「小鳥在枝頭快樂地唱歌」運用了哪一種修辭法？為什麼？",
      answer: "擬人，把小鳥當成人一樣會唱歌。",
      keywords: ["擬人"],
      minKeywords: 1,
      knowledge: "把動物或物品賦予人的動作或情感，就是「擬人」修辭。",
    },
    {
      id: "q5",
      type: "typing_zh",
      domain: "zh_lang",
      q: "中文打字測驗：請照著下方句子正確輸入（不可複製貼上）。",
      sentence: "紙雕小鎮裡的大家最喜歡一起打字蓋房子。",
      minAcc: 85,
      knowledge: "打字測驗會紀錄中文打字速度（字/分）與正確率。",
    },
    {
      id: "q6",
      type: "typing_en",
      domain: "en_lang",
      q: "英文打字測驗：請照著下方英文句子正確輸入（不可複製貼上）。",
      sentence: "We love to read and type in our town.",
      minAcc: 85,
      knowledge: "英文打字測驗會紀錄英打速度（WPM）與正確率。",
    },
  ],
};

const AI_PROMPT_TEMPLATE = `請幫我出適合國小 [填年級，如 3 年級] 的 [填科目，如國語／數學／自然／英語／綜合] 測驗，嚴格只輸出合法 JSON（繁體中文），格式必須符合以下範本：
${JSON.stringify(SAMPLE_EXAM_JSON, null, 2)}

支援的 6 種題型（type）：
1. "choice"：選擇題，必填 4 個 options，answer 必須與其中一個選項完全相同。
2. "tf"：是非題，answer 只能填 "是" 或 "否"。
3. "fill"：填空題，可選填 accept 陣列放其他等價答案（如 ["9棵", "九"]）。
4. "short"：問答題，可選填 keywords 關鍵詞陣列（學生答中 minKeywords 個關鍵詞即給分）。
5. "typing_zh"：中文打字測驗，必填 sentence（目標中文句子）與 minAcc（過關正確率，建議 85）。
6. "typing_en"：英文打字測驗，必填 sentence（目標英文句子）與 minAcc（過關正確率，建議 85）。

其他規則：
- timeLimitMin 為作答限時（分鐘，0 代表不限時）。
- domain 可用：zh_lang / en_lang / math / science / health / social / life。
- 每題都請附上簡短 knowledge 解析，方便學生送出後訂正學習。`;

let _container = null;
let _toast = () => {};
let _state = {
  staffRole: "admin",
  exams: [],
  availableClasses: [],
  view: "list", // "list" | "ai_typing" | "create" | "results"
  parsedDraft: null,
  activeResultExam: null,
  activeResults: [],
  normScope: "all", // "all" | "class"
  busy: false,
};

function calcPercentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * Math.max(0, Math.min(1, p));
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/**
 * 測驗得分正規化（70～95 分，比照綜合得分之 Tukey IQR 去極端值演算法，同時裁切高低端極端值）
 * 回傳：{ byUid: Map<uid, { norm, isLowOutlier, isHighOutlier }>, floor, cap, outlierCount }
 */
function normalizeExamScoresGroup(list) {
  const byUid = new Map();
  if (!Array.isArray(list) || !list.length) {
    return { byUid, floor: 0, cap: 100, outlierCount: 0 };
  }
  const scores = list.map((s) => Math.max(0, Math.min(100, Number(s?.score) || 0)));
  if (scores.length < 2) {
    const only = list[0];
    const norm = Math.max(70, Math.min(95, Math.round(70 + 25 * (scores[0] / 100))));
    byUid.set(only.uid, { norm, isLowOutlier: false, isHighOutlier: false });
    return { byUid, floor: scores[0], cap: scores[0], outlierCount: 0 };
  }

  const sorted = [...scores].sort((a, b) => a - b);
  let floor = sorted[0];
  let cap = sorted[sorted.length - 1];
  if (sorted.length >= 4) {
    const q1 = calcPercentile(sorted, 0.25);
    const q3 = calcPercentile(sorted, 0.75);
    const iqr = Math.max(q3 - q1, Math.max(6, q3 * 0.12));
    const lowFence = q1 - 1.5 * iqr;
    const highFence = q3 + 1.5 * iqr;
    const trimmed = sorted.filter((v) => v >= lowFence && v <= highFence);
    if (trimmed.length >= 2) {
      floor = trimmed[0];
      cap = trimmed[trimmed.length - 1];
    } else {
      floor = calcPercentile(sorted, 0.1);
      cap = calcPercentile(sorted, 0.9);
    }
  }

  let outlierCount = 0;
  for (const s of list) {
    const raw = Math.max(0, Math.min(100, Number(s?.score) || 0));
    const isLowOutlier = sorted.length >= 4 && raw < floor;
    const isHighOutlier = sorted.length >= 4 && raw > cap;
    if (isLowOutlier || isHighOutlier) outlierCount++;
    const normRatio = cap > floor
      ? Math.max(0, Math.min(1, (raw - floor) / (cap - floor)))
      : (raw / 100);
    const norm = Math.max(70, Math.min(95, Math.round(70 + 25 * normRatio)));
    byUid.set(s.uid, { norm, isLowOutlier, isHighOutlier });
  }
  return { byUid, floor: Math.round(floor * 10) / 10, cap: Math.round(cap * 10) / 10, outlierCount };
}

function computeNormalizedExamMap(subs, scope = "all") {
  if (scope !== "class") {
    const res = normalizeExamScoresGroup(subs);
    return { ...res, scopeLabel: "全體合併" };
  }
  const byCls = new Map();
  for (const s of subs) {
    const cls = String(s.className || "未分班").trim();
    if (!byCls.has(cls)) byCls.set(cls, []);
    byCls.get(cls).push(s);
  }
  const merged = new Map();
  let totalOutliers = 0;
  for (const [, grp] of byCls.entries()) {
    const gRes = normalizeExamScoresGroup(grp);
    totalOutliers += gRes.outlierCount;
    for (const [k, v] of gRes.byUid.entries()) merged.set(k, v);
  }
  return { byUid: merged, floor: null, cap: null, outlierCount: totalOutliers, scopeLabel: `分班計算（${byCls.size} 班）` };
}

function targetLabel(ex) {
  if (!ex) return "—";
  if (ex.targetType === "all") return "全校所有學生";
  if (ex.targetType === "grade") {
    return (ex.targetGrades || []).map((g) => `${g} 年級`).join("、") || "未指定年段";
  }
  return (ex.targetClasses || []).join("、") || "未指定班級";
}

function timeLabel(ex) {
  const m = Number(ex?.timeLimitMin || 0);
  return m > 0 ? `⏱ 限時 ${m} 分鐘` : "⏱ 不限時";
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
  if (_state.view === "ai_typing") {
    renderAiTypingView();
    return;
  }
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

function groupClassesByGrade(classes = []) {
  const groups = new Map();
  for (const c of classes) {
    const m = String(c).match(/^([3-6])\d{2}/);
    const key = m ? `${m[1]} 年級` : "其他班級";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  return [...groups.entries()];
}

function renderAiTypingView() {
  const isAdmin = _state.staffRole === "admin";
  const classes = _state.availableClasses || [];
  const clsGroups = groupClassesByGrade(classes);
  let genQuestions = [];

  _container.innerHTML = `
    <div class="card">
      <div class="card-header" style="flex-wrap:wrap; gap:10px; border-bottom:1px solid var(--border); padding-bottom:12px;">
        <div>
          <h2 class="hand-title" style="font-size:1.15rem;">⌨️ AI 快速建立打字測驗</h2>
          <p class="muted" style="font-size:0.83rem; margin-top:3px;">免寫 JSON：先設條件產生句子，再選擇班級或年段即可一鍵發佈。</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="btnExamBackList">← 返回清單</button>
      </div>

      <div style="display:grid; gap:14px; margin-top:14px;">
        <!-- 步驟 1：題目條件與 AI 產生 -->
        <section style="padding:14px 16px; border:1px solid var(--border); border-radius:14px; background:#fbf8f2; display:grid; gap:12px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <strong style="font-size:0.95rem; color:#234a3b;">① 題目條件設定</strong>
            <span class="muted" style="font-size:0.78rem;">3 年級中文題自動顯示注音</span>
          </div>

          <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:10px 12px;">
            <div class="adm-field">
              <label for="aiTypLang" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">打字語言</label>
              <select id="aiTypLang" class="adm-select" style="width:100%;">
                <option value="zh">中文打字</option>
                <option value="en">英文打字</option>
                <option value="both">中英混合交替</option>
              </select>
            </div>
            <div class="adm-field">
              <label for="aiTypGrade" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">適性年段</label>
              <select id="aiTypGrade" class="adm-select" style="width:100%;">
                <option value="3" selected>3 年級</option>
                <option value="4">4 年級</option>
                <option value="5">5 年級</option>
                <option value="6">6 年級</option>
              </select>
            </div>
            <div class="adm-field">
              <label for="aiTypLen" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">句子長度</label>
              <select id="aiTypLen" class="adm-select" style="width:100%;">
                <option value="short">短句（入門）</option>
                <option value="medium" selected>中句（標準）</option>
                <option value="long">長句（進階）</option>
              </select>
            </div>
            <div class="adm-field">
              <label for="aiTypCount" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">題數（1–10）</label>
              <input type="number" id="aiTypCount" class="adm-input" style="width:100%;" min="1" max="10" value="3" />
            </div>
            <div class="adm-field">
              <label for="aiTypMinAcc" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">過關正確率（%）</label>
              <input type="number" id="aiTypMinAcc" class="adm-input" style="width:100%;" min="50" max="100" value="85" />
            </div>
            <div class="adm-field">
              <label for="aiTypTime" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">限時（分鐘，0=不限時）</label>
              <input type="number" id="aiTypTime" class="adm-input" style="width:100%;" min="0" max="120" value="5" />
            </div>
          </div>

          <div style="display:flex; gap:10px; align-items:flex-end; flex-wrap:wrap;">
            <div style="flex:1; min-width:240px;">
              <label for="aiTypTopic" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">主題關鍵字（選填，留空由 AI 自由發揮）</label>
              <input type="text" id="aiTypTopic" class="adm-input" style="width:100%;" placeholder="例：基隆海科館、交通安全、春季賞櫻…" />
            </div>
            <button type="button" class="btn btn-primary" id="btnAiTypGenerate" style="height:38px; white-space:nowrap;">✨ 產生打字題目</button>
          </div>
          <div id="aiTypGenStatus" class="muted" style="font-size:0.82rem; display:none;"></div>

          <div id="aiTypPreviewWrap" class="hidden" style="padding:12px; border-radius:12px; background:#fff; border:1.5px dashed rgba(35,74,59,0.32); display:grid; gap:8px;"></div>
        </section>

        <!-- 步驟 2：對象與發佈 -->
        <section style="padding:14px 16px; border:1px solid var(--border); border-radius:14px; background:#fbf8f2; display:grid; gap:12px;">
          <strong style="font-size:0.95rem; color:#234a3b;">② 套用對象與發佈設定</strong>

          <div style="display:grid; grid-template-columns:minmax(0, 1.4fr) minmax(0, 1fr); gap:10px 12px;">
            <div>
              <label for="aiTypTitle" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">測驗名稱</label>
              <input type="text" id="aiTypTitle" class="adm-input" style="width:100%;" placeholder="例：304 班中文打字小測驗（產生後會自動填入）" />
            </div>
            <div>
              <label for="aiTypTargetType" style="display:block; font-size:0.8rem; font-weight:700; margin-bottom:4px;">對象範圍</label>
              <select id="aiTypTargetType" class="adm-select" style="width:100%;">
                <option value="class" selected>依指定班級</option>
                ${isAdmin ? `<option value="grade">依年段（3–6 年級）</option><option value="all">全校所有學生</option>` : ""}
              </select>
            </div>
          </div>

          <div id="aiTypGradesBox" class="hidden" style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            ${[3, 4, 5, 6].map((g) => `<label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;padding:5px 12px;border:1px solid var(--border);border-radius:999px;background:#fff;font-size:0.86rem;font-weight:700;"><input type="checkbox" data-ai-grade="${g}" ${g === 3 ? "checked" : ""} /> ${g} 年級</label>`).join("")}
          </div>

          <div id="aiTypClassesBox" style="display:grid; gap:8px;">
            ${clsGroups.length ? clsGroups.map(([gLabel, list]) => `
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:6px 10px; border-radius:10px; background:#fff; border:1px solid rgba(154,128,96,0.22);">
                <button type="button" class="btn btn-outline btn-sm" data-ai-toggle-grp="${esc(gLabel)}" style="padding:2px 9px; font-size:0.76rem; min-width:66px;">${esc(gLabel)}</button>
                <div style="display:flex; gap:6px; flex-wrap:wrap; flex:1;">
                  ${list.map((c) => `<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;padding:3px 9px;border:1px solid rgba(154,128,96,0.28);border-radius:999px;background:#fbf8f2;font-size:0.83rem;font-weight:600;"><input type="checkbox" data-ai-cls="${esc(c)}" data-ai-cls-grp="${esc(gLabel)}" /> ${esc(c)}</label>`).join("")}
                </div>
              </div>
            `).join("") : `<span class="muted" style="font-size:0.82rem;">尚無學生班級資料，請於下方手動輸入。</span>`}
            <input type="text" id="aiTypClassesExtra" class="adm-input" style="width:100%;" placeholder="手動補充班級代碼（選填，逗號分隔，例：304,305）" />
          </div>
        </section>

        <!-- 底部確認列 -->
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding-top:4px;">
          <label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-size:0.9rem; font-weight:700;">
            <input type="checkbox" id="aiTypActiveNow" style="width:16px; height:16px;" checked />
            <span>儲存後立即開啟（符合對象的學生登入即作答）</span>
          </label>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-outline" id="btnAiTypCancel">取消</button>
            <button type="button" class="btn btn-primary" id="btnAiTypSave" disabled>✅ 確認建立打字測驗</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const syncTargetVis = () => {
    const t = _container.querySelector("#aiTypTargetType")?.value || "class";
    _container.querySelector("#aiTypGradesBox")?.classList.toggle("hidden", t !== "grade");
    _container.querySelector("#aiTypClassesBox")?.classList.toggle("hidden", t !== "class");
  };
  _container.querySelector("#aiTypTargetType")?.addEventListener("change", syncTargetVis);
  syncTargetVis();

  // Clicking a grade badge toggles all classes in that grade
  _container.querySelectorAll("[data-ai-toggle-grp]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const grp = btn.getAttribute("data-ai-toggle-grp");
      const chks = [..._container.querySelectorAll(`[data-ai-cls-grp="${CSS.escape(grp)}"]`)];
      const allChecked = chks.every((c) => c.checked);
      chks.forEach((c) => { c.checked = !allChecked; });
    });
  });

  const renderPreview = (provider) => {
    const wrap = _container.querySelector("#aiTypPreviewWrap");
    if (!wrap) return;
    wrap.classList.remove("hidden");
    const srcLbl = provider === "local" ? "內建備援句庫" : `AI 生成（${provider}）`;
    wrap.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
        <strong style="font-size:0.88rem; color:#234a3b;">已產生 ${genQuestions.length} 題（${esc(srcLbl)}）— 可直接修改文字</strong>
        <button type="button" class="btn btn-outline btn-sm" id="btnAiTypPreviewStudent">👁 模擬學生畫面</button>
      </div>
      <div style="display:grid; gap:7px;">
        ${genQuestions.map((q, i) => `
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:nowrap;">
            <span class="badge" style="flex-shrink:0;">${q.type === "typing_en" ? "英打" : "中打"} #${i + 1}</span>
            <input type="text" class="adm-input" style="flex:1; min-width:0;" data-ai-edit-idx="${i}" value="${esc(q.sentence)}" />
          </div>
        `).join("")}
      </div>
    `;
    wrap.querySelectorAll("[data-ai-edit-idx]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const idx = Number(inp.getAttribute("data-ai-edit-idx"));
        if (genQuestions[idx]) {
          genQuestions[idx].sentence = inp.value;
          genQuestions[idx].answer = inp.value;
        }
      });
    });
    wrap.querySelector("#btnAiTypPreviewStudent")?.addEventListener("click", () => {
      const grade = Number(_container.querySelector("#aiTypGrade")?.value) || 3;
      const timeLimitMin = Math.max(0, Math.round(Number(_container.querySelector("#aiTypTime")?.value) || 0));
      const title = String(_container.querySelector("#aiTypTitle")?.value || `${grade} 年級打字測驗（預覽）`).trim();
      openExamPreviewOverlay({ title, timeLimitMin, description: "請在時間內照著題目文字親手輸入（禁止複製貼上），交卷後即可進入小鎮自由遊玩！", questions: genQuestions }, { grade });
    });
    const saveBtn = _container.querySelector("#btnAiTypSave");
    if (saveBtn) saveBtn.disabled = genQuestions.length === 0;
  };

  _container.querySelector("#btnAiTypGenerate")?.addEventListener("click", async () => {
    if (_state.busy) return;
    const btn = _container.querySelector("#btnAiTypGenerate");
    const st = _container.querySelector("#aiTypGenStatus");
    const langMode = _container.querySelector("#aiTypLang")?.value || "zh";
    const grade = Number(_container.querySelector("#aiTypGrade")?.value) || 3;
    const count = Math.max(1, Math.min(10, Number(_container.querySelector("#aiTypCount")?.value) || 3));
    const lengthMode = _container.querySelector("#aiTypLen")?.value || "medium";
    const minAcc = Math.max(50, Math.min(100, Number(_container.querySelector("#aiTypMinAcc")?.value) || 85));
    const topic = String(_container.querySelector("#aiTypTopic")?.value || "").trim();
    _state.busy = true;
    if (btn) { btn.disabled = true; btn.textContent = "⏳ 出題中…"; }
    if (st) { st.style.display = "block"; st.textContent = "正在呼叫後端 AI 產生符合年段的句子…"; }
    try {
      const res = await apiPost({ action: "generate_typing", langMode, grade, count, lengthMode, minAcc, topic });
      genQuestions = Array.isArray(res.questions) ? res.questions : [];
      const titleInp = _container.querySelector("#aiTypTitle");
      if (titleInp && !titleInp.value.trim()) {
        const langZh = langMode === "en" ? "英文打字" : (langMode === "both" ? "中英文打字" : "中文打字");
        titleInp.value = `${grade} 年級${langZh}測驗${topic ? `（${topic}）` : ""}`;
      }
      if (st) st.style.display = "none";
      renderPreview(res.provider || "ai");
    } catch (err) {
      if (st) { st.style.display = "block"; st.textContent = `⚠️ 生成失敗：${err.message}`; }
      _toast(`⚠️ AI 生成失敗：${err.message}`);
    } finally {
      _state.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = "🔄 重新產生"; }
    }
  });

  const goBack = () => { _state.view = "list"; render(); };
  _container.querySelector("#btnExamBackList")?.addEventListener("click", goBack);
  _container.querySelector("#btnAiTypCancel")?.addEventListener("click", goBack);

  _container.querySelector("#btnAiTypSave")?.addEventListener("click", async () => {
    if (_state.busy || !genQuestions.length) return;
    const targetType = _container.querySelector("#aiTypTargetType")?.value || "class";
    const targetGrades = [..._container.querySelectorAll("[data-ai-grade]:checked")].map((c) => Number(c.getAttribute("data-ai-grade")));
    const checkedCls = [..._container.querySelectorAll("[data-ai-cls]:checked")].map((c) => c.getAttribute("data-ai-cls"));
    const extraCls = String(_container.querySelector("#aiTypClassesExtra")?.value || "").split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean);
    const targetClasses = [...new Set([...checkedCls, ...extraCls])];
    const langMode = _container.querySelector("#aiTypLang")?.value || "zh";
    const grade = Number(_container.querySelector("#aiTypGrade")?.value) || 3;
    const timeLimitMin = Math.max(0, Math.min(120, Math.round(Number(_container.querySelector("#aiTypTime")?.value) || 0)));
    const title = String(_container.querySelector("#aiTypTitle")?.value || `${grade} 年級打字測驗`).trim();
    const cleaned = genQuestions.filter((q) => String(q.sentence || "").trim());
    if (!cleaned.length) { _toast("⚠️ 至少要保留 1 句非空白題目"); return; }
    _state.busy = true;
    try {
      await apiPost({
        action: "save",
        exam: {
          title,
          subject: langMode === "en" ? "en" : "zh",
          domain: langMode === "en" ? "en_lang" : "zh_lang",
          description: "請在時間內照著題目文字親手輸入（禁止複製貼上），交卷後即可進入小鎮自由遊玩！",
          targetType,
          targetGrades,
          targetClasses,
          timeLimitMin,
          active: Boolean(_container.querySelector("#aiTypActiveNow")?.checked),
          questions: cleaned,
        },
      });
      _toast("✅ 打字測驗已建立完成！");
      _state.view = "list";
      await loadExamList();
    } catch (err) {
      _toast(`⚠️ 建立失敗：${err.message}`);
    } finally {
      _state.busy = false;
    }
  });
}

function renderListView() {
  const activeCount = _state.exams.filter((e) => e.active).length;
  const totalSubs = _state.exams.reduce((a, e) => a + Number(e.submittedCount || 0), 0);

  _container.innerHTML = `
    <div class="card">
      <div class="card-header" style="flex-wrap:wrap; gap:10px;">
        <div>
          <h2 class="hand-title" style="font-size:1.15rem;">📝 測驗模式管理</h2>
          <p class="muted" style="font-size:0.84rem; margin-top:4px;">支援 <b>選擇、是非、填空、問答、中打測驗、英打測驗</b> 與 <b>作答限時</b>。開啟後符合年段／班級的學生登入時只會看到測驗畫面，送出才能進入小鎮。</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" id="btnExamOpenAiTyping">⌨️ AI 打字測驗（免 JSON）</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamDownloadTpl">⬇ 下載 JSON 範本</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamCopyPrompt">📋 複製 AI 出題指令</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamOpenCreate">＋ 匯入 JSON 測驗</button>
        </div>
      </div>

      <div class="adm-kpi-strip" style="margin:12px 0 14px;">
        <div class="adm-kpi-box"><span class="k-lbl">測驗份數</span><span class="k-val">${_state.exams.length}</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">進行中測驗</span><span class="k-val" style="color:${activeCount ? "#15803d" : "inherit"};">${activeCount}</span></div>
        <div class="adm-kpi-box"><span class="k-lbl">累計繳交人次</span><span class="k-val">${totalSubs}</span></div>
      </div>

      ${_state.exams.length ? `
        <div style="display:grid; gap:10px;">
          ${_state.exams.map((ex) => {
            const typeCounts = {};
            (ex.questions || []).forEach((q) => { typeCounts[q.type] = (typeCounts[q.type] || 0) + 1; });
            const typeSummary = Object.entries(typeCounts).map(([t, c]) => `${TYPE_ZH[t] || t} ${c}`).join("・");
            return `
              <div class="adm-tool-card" style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; ${ex.active ? "border:1.5px solid #16a34a; background:#f0fdf4;" : ""}">
                <div style="min-width:220px; flex:1;">
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span class="badge ${ex.active ? "badge-ok" : ""}" style="${ex.active ? "background:#16a34a;color:#fff;" : ""}">${ex.active ? "🟢 進行中（登入鎖定）" : "⏸ 已關閉"}</span>
                    <strong style="font-size:1rem;">${esc(ex.title)}</strong>
                    <span class="badge">${esc(timeLabel(ex))}</span>
                  </div>
                  <p class="muted" style="font-size:0.83rem; margin-top:5px;">
                    對象：<b>${esc(targetLabel(ex))}</b> ·
                    領域：${esc(DOMAIN_ZH[ex.domain] || "綜合")} ·
                    題數：${ex.questionCount || 0} 題${typeSummary ? `（${esc(typeSummary)}）` : ""} ·
                    已繳交：<b>${ex.submittedCount || 0}</b> 人${ex.avgScore !== null && ex.avgScore !== undefined ? `（平均 ${ex.avgScore} 分）` : ""}
                  </p>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button type="button" class="btn ${ex.active ? "btn-outline" : "btn-primary"} btn-sm" data-exam-toggle="${esc(ex.id)}" data-exam-next="${ex.active ? "0" : "1"}">${ex.active ? "⏸ 關閉測驗" : "▶ 開啟測驗"}</button>
                  <button type="button" class="btn btn-outline btn-sm" data-exam-preview="${esc(ex.id)}">👁 模擬學生畫面</button>
                  <button type="button" class="btn btn-outline btn-sm" data-exam-results="${esc(ex.id)}">📊 查看成績</button>
                  <button type="button" class="btn btn-danger btn-sm" data-exam-del="${esc(ex.id)}">刪除</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="adm-r-card" style="text-align:center; padding:26px 16px;">
          <p class="muted" style="margin-bottom:10px;">目前還沒有建立任何測驗。先下載含 6 種題型的範本請 AI 出題，再點「匯入／新增測驗」即可！</p>
        </div>
      `}
    </div>
  `;

  _container.querySelector("#btnExamDownloadTpl")?.addEventListener("click", downloadTemplateJson);
  _container.querySelector("#btnExamCopyPrompt")?.addEventListener("click", copyAiPrompt);
  _container.querySelector("#btnExamOpenAiTyping")?.addEventListener("click", () => {
    _state.parsedDraft = null;
    _state.view = "ai_typing";
    render();
  });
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
  _container.querySelectorAll("[data-exam-preview]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = _state.exams.find((x) => x.id === btn.getAttribute("data-exam-preview"));
      if (!ex) return;
      const g = ex.targetType === "grade" && ex.targetGrades?.includes(3)
        ? 3
        : (ex.targetType === "class" && (ex.targetClasses || []).some((c) => /^3/.test(String(c))) ? 3 : 5);
      openExamPreviewOverlay(ex, { grade: g });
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
        <div>
          <h2 class="hand-title" style="font-size:1.12rem;">＋ 匯入 JSON 建立測驗</h2>
          <p class="muted" style="font-size:0.82rem; margin-top:2px;">支援題型：<b>選擇 (choice)</b>、<b>是非 (tf)</b>、<b>填空 (fill)</b>、<b>問答 (short)</b>、<b>中打 (typing_zh)</b>、<b>英打 (typing_en)</b></p>
        </div>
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
          <textarea id="examJsonPaste" class="adm-textarea" style="min-height:150px; font-family:monospace; font-size:0.82rem;" placeholder="貼上符合範本格式的 JSON…"></textarea>
          <div style="margin-top:6px;">
            <button type="button" class="btn btn-outline btn-sm" id="btnExamParseJson">🔍 解析並預覽題目</button>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:10px;">
          <div>
            <label for="examTitleInp">2. 測驗名稱（可覆蓋 JSON 內標題）</label>
            <input type="text" id="examTitleInp" class="adm-input" placeholder="例：304 班第四週綜合隨堂考" />
          </div>
          <div>
            <label for="examTargetType">3. 套用對象</label>
            <select id="examTargetType" class="adm-select">
              <option value="class" selected>依指定班級</option>
              ${isAdmin ? `<option value="grade">依年段（3–6 年級）</option><option value="all">全校所有學生</option>` : ""}
            </select>
          </div>
          <div>
            <label for="examTimeLimit">4. 作答時間限制（分鐘，0＝不限時）</label>
            <input type="number" id="examTimeLimit" class="adm-input" min="0" max="120" step="1" value="0" placeholder="0 表示不限時" />
          </div>
        </div>

        <div id="examGradesBox" class="hidden" style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
          <strong style="font-size:0.88rem;">勾選年段：</strong>
          ${[3, 4, 5, 6].map((g) => `<label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;padding:4px 10px;border:1px solid var(--border);border-radius:999px;background:#fff;"><input type="checkbox" data-exam-grade="${g}" /> ${g} 年級</label>`).join("")}
        </div>

        <div id="examClassesBox" style="display:grid; gap:6px;">
          <strong style="font-size:0.88rem;">勾選班級（或於下方手動輸入逗號分隔）：</strong>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            ${classes.map((c) => `<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;padding:3px 9px;border:1px solid var(--border);border-radius:999px;background:#fff;"><input type="checkbox" data-exam-cls="${esc(c)}" /> ${esc(c)}</label>`).join("") || `<span class="muted" style="font-size:0.82rem;">尚無學生班級資料，請於下方手動輸入班級代碼</span>`}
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

  const detectTypeLbl = (q) => {
    const rt = String(q?.type || "").toLowerCase();
    if (["choice", "mcq", "single"].includes(rt)) return "選擇題";
    if (["tf", "boolean", "truefalse", "yesno", "ox"].includes(rt)) return "是非題";
    if (["fill", "blank", "cloze"].includes(rt)) return "填空題";
    if (["typing_zh", "typing-zh", "zh_typing"].includes(rt)) return "中打測驗";
    if (["typing_en", "typing-en", "en_typing"].includes(rt)) return "英打測驗";
    if (["short", "essay", "qa", "open"].includes(rt)) return "問答題";
    if (Array.isArray(q?.options) && q.options.length >= 2) return "選擇題";
    return "問答題";
  };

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
    const timeInp = _container.querySelector("#examTimeLimit");
    if (timeInp && raw.timeLimitMin !== undefined && Number(raw.timeLimitMin) >= 0) {
      timeInp.value = String(Math.round(Number(raw.timeLimitMin) || 0));
    }
    if (Array.isArray(raw.targetGrades)) {
      raw.targetGrades.forEach((g) => {
        const chk = _container.querySelector(`[data-exam-grade="${Number(g)}"]`);
        if (chk) chk.checked = true;
      });
    }
    if (Array.isArray(raw.targetClasses) && raw.targetClasses.length) {
      const extra = [];
      raw.targetClasses.forEach((c) => {
        const chk = _container.querySelector(`[data-exam-cls="${CSS.escape(String(c))}"]`);
        if (chk) chk.checked = true; else extra.push(c);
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
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <h4>👀 預覽：共 ${qs.length} 題（領域：${esc(DOMAIN_ZH[raw.domain] || raw.domain || "綜合")}）</h4>
          <button type="button" class="btn btn-outline btn-sm" id="btnJsonPreviewStudent">👁 模擬學生畫面</button>
        </div>
        <ol style="margin:6px 0 0 18px; display:grid; gap:6px; font-size:0.86rem;">
          ${qs.slice(0, 15).map((q) => {
            const lbl = detectTypeLbl(q);
            const ansTxt = q.sentence || q.answer || q.ans || "";
            return `
              <li>
                <span class="badge" style="margin-right:4px;">${esc(lbl)}</span>
                ${esc(q.q || q.question || "")}
                <span class="badge badge-blue" style="margin-left:4px;">答案：${esc(ansTxt)}</span>
              </li>
            `;
          }).join("")}
          ${qs.length > 15 ? `<li class="muted">…其餘 ${qs.length - 15} 題已一併載入</li>` : ""}
        </ol>
      `;
    }
    prev?.querySelector("#btnJsonPreviewStudent")?.addEventListener("click", () => {
      const timeLimitMin = Math.max(0, Math.round(Number(_container.querySelector("#examTimeLimit")?.value) || raw.timeLimitMin || 0));
      const title = String(_container.querySelector("#examTitleInp")?.value || raw.title || "測驗預覽").trim();
      const g = (Array.isArray(raw.targetGrades) && raw.targetGrades.includes(3)) ? 3 : 5;
      openExamPreviewOverlay({ ...raw, title, timeLimitMin, questions: qs }, { grade: g });
    });
    const saveBtn = _container.querySelector("#btnExamSaveConfirm");
    if (saveBtn) saveBtn.disabled = false;
    _toast(`✅ 成功解析 ${qs.length} 題！確認對象與時間後即可儲存`);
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
    const timeLimitMin = Math.max(0, Math.min(120, Math.round(Number(_container.querySelector("#examTimeLimit")?.value) || 0)));
    const payload = {
      ..._state.parsedDraft,
      title: String(_container.querySelector("#examTitleInp")?.value || _state.parsedDraft.title || "").trim(),
      targetType,
      targetGrades,
      targetClasses,
      timeLimitMin,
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
  const normInfo = computeNormalizedExamMap(subs, _state.normScope);
  const normAvg = subs.length
    ? Math.round(subs.reduce((a, s) => a + (normInfo.byUid.get(s.uid)?.norm ?? 70), 0) / subs.length)
    : "—";
  _container.innerHTML = `
    <div class="card">
      <div class="card-header" style="flex-wrap:wrap; gap:10px;">
        <div>
          <h2 class="hand-title" style="font-size:1.12rem;">📊 測驗成績：${esc(ex?.title || "")}</h2>
          <p class="muted" style="font-size:0.83rem; margin-top:4px;">對象：${esc(targetLabel(ex))} · ${esc(timeLabel(ex))} · 繳交 ${subs.length} 人 · 原始均分 ${avg}${avg === "—" ? "" : " 分"} · 正規化均分 ${normAvg}${normAvg === "—" ? "" : " 分"}</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <select id="examNormScopeSel" class="adm-select" style="width:auto; min-width:160px; padding:5px 10px;">
            <option value="all" ${_state.normScope === "all" ? "selected" : ""}>正規化：全體合併</option>
            <option value="class" ${_state.normScope === "class" ? "selected" : ""}>正規化：分班各自計算</option>
          </select>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamExportCsv">⬇ 匯出成績 CSV</button>
          <button type="button" class="btn btn-outline btn-sm" id="btnExamBackList">← 返回清單</button>
        </div>
      </div>

      ${subs.length ? `
        <div class="adm-r-card" style="margin:10px 0 6px; padding:8px 12px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:0.82rem;">
          <span>📐 <strong>去極端值正規化（70～95 分）</strong>：${esc(normInfo.scopeLabel)}${normInfo.floor !== null ? ` · 有效基準 ${normInfo.floor}～${normInfo.cap} 分` : ""}</span>
          <span class="muted">${normInfo.outlierCount ? `已裁切極端值 ${normInfo.outlierCount} 人（低於下界計 70／高於上界計 95）` : "無明顯極端值"}</span>
        </div>
        <div class="adm-table-wrap" style="margin-top:8px;">
          <table style="min-width:700px;">
            <thead><tr><th>班級</th><th>座號</th><th>姓名</th><th>原始分數</th><th>正規化 (70–95)</th><th>答對</th><th>用時</th><th>繳交時間</th><th>操作</th></tr></thead>
            <tbody>
              ${subs.map((s) => {
                const sec = Number(s.elapsedSec || 0);
                const useTxt = sec > 0 ? `${Math.floor(sec / 60)}分${sec % 60}秒${s.timedOut ? "（逾時）" : ""}` : "—";
                const nRec = normInfo.byUid.get(s.uid) || { norm: 70, isLowOutlier: false, isHighOutlier: false };
                const outTag = nRec.isHighOutlier ? " ↑極端高" : (nRec.isLowOutlier ? " ↓極端低" : "");
                return `
                  <tr>
                    <td>${esc(s.className || "—")}</td>
                    <td>${esc(s.seatNo || "—")}</td>
                    <td><strong>${esc(s.displayName || "—")}</strong></td>
                    <td><span class="badge ${Number(s.score) >= 60 ? "badge-ok" : "badge-err"}">${s.score} 分</span></td>
                    <td><span class="badge badge-blue" title="${nRec.isHighOutlier ? "高於 Tukey 上界，以 95 分計算" : (nRec.isLowOutlier ? "低於 Tukey 下界，以 70 分計算" : "Tukey 去極端值線性正規化 70～95 分")}">${nRec.norm} 分${outTag}</span></td>
                    <td>${s.correct}/${s.total}</td>
                    <td class="muted">${esc(useTxt)}</td>
                    <td class="muted">${fmtTs(s.submittedAt)}</td>
                    <td><button type="button" class="btn btn-outline btn-sm" data-exam-reset-uid="${esc(s.uid)}">開放重考</button></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      ` : `<p class="muted" style="padding:18px 0;">目前尚無學生完成繳交。</p>`}
    </div>
  `;
  _container.querySelector("#examNormScopeSel")?.addEventListener("change", (e) => {
    _state.normScope = e.target?.value === "class" ? "class" : "all";
    renderResultsView();
  });
  _container.querySelector("#btnExamBackList")?.addEventListener("click", () => { _state.view = "list"; render(); });
  _container.querySelector("#btnExamExportCsv")?.addEventListener("click", () => {
    const header = ["班級", "座號", "姓名", "原始分數", "正規化分數(70-95)", "極端值標記", "答對題數", "總題數", "作答秒數", "是否逾時", "繳交時間"];
    const rows = subs.map((s) => {
      const nRec = normInfo.byUid.get(s.uid) || { norm: 70, isLowOutlier: false, isHighOutlier: false };
      const tag = nRec.isHighOutlier ? "高極端值" : (nRec.isLowOutlier ? "低極端值" : "");
      return [s.className, s.seatNo, s.displayName, s.score, nRec.norm, tag, s.correct, s.total, s.elapsedSec || "", s.timedOut ? "是" : "否", fmtTs(s.submittedAt)];
    });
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
  _toast("⬇ 已下載全題型試題範本 JSON！");
}

async function copyAiPrompt() {
  try {
    await navigator.clipboard.writeText(AI_PROMPT_TEMPLATE);
    _toast("📋 已複製 AI 出題指令！直接貼給 ChatGPT / Gemini 即可");
  } catch {
    window.prompt("請手動複製以下 AI 出題指令：", AI_PROMPT_TEMPLATE);
  }
}
