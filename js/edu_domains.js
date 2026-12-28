// 紙雕小鎮：單一來源「領域／學科」與店點主題對照表（供前端紀錄、後端驗證、適性化報告共用）
export const EDU_DOMAINS = {
  zh_lang: { key: "zh_lang", label: "國語文", color: "#2563eb", bg: "#eff6ff" },
  en_lang: { key: "en_lang", label: "英語文", color: "#7c3aed", bg: "#f5f3ff" },
  math:    { key: "math",    label: "數學",   color: "#d97706", bg: "#fffbeb" },
  science: { key: "science", label: "自然科學", color: "#16a34a", bg: "#f0fdf4" },
  health:  { key: "health",  label: "健康與體育", color: "#e11d48", bg: "#fff1f2" },
  social:  { key: "social",  label: "社會與生活", color: "#0f766e", bg: "#f0fdfa" },
  life:    { key: "life",    label: "綜合生活", color: "#57534e", bg: "#f5f5f4" },
};

export const EDU_DOMAIN_ORDER = ["zh_lang", "en_lang", "math", "science", "health", "social", "life"];

export const LANDMARK_META = {
  bookshop:   { label: "書局",   domain: "zh_lang", topic: "閱讀寫作・標點修辭" },
  postoffice: { label: "郵局",   domain: "zh_lang", topic: "應用文・書信禮儀" },
  market:     { label: "市集",   domain: "math",    topic: "金錢計算・理財觀念" },
  farm:       { label: "農田",   domain: "science", topic: "食農生態・植物生長" },
  fountain:   { label: "噴水池", domain: "science", topic: "環境教育・水資源" },
  bakery:     { label: "麵包店", domain: "health",  topic: "營養教育・飲食衛生" },
  gazebo:     { label: "涼亭",   domain: "health",  topic: "視力保健・情緒調節" },
  townhall:   { label: "市政廳", domain: "social",  topic: "公民素養・生活禮儀" },
  station:    { label: "車站",   domain: "social",  topic: "交通安全・乘車禮儀" },
};

export const KIND_LABELS = {
  cloze: "克漏字",
  scenario: "情境表達",
  arena: "知識競技場",
  principal: "校長巡堂抽考",
  exam: "測驗模式",
  ai: "自由 AI 問答",
};

export const VALID_ATTEMPT_KINDS = new Set(["cloze", "scenario", "arena", "principal", "exam", "ai"]);

const SUBJECT_DOMAIN_MAP = {
  zh: "zh_lang",
  en: "en_lang",
  math: "math",
  science: "science",
  social: "social",
  health: "health",
  life: "life",
};

export function resolveEduDomain(landmarkKey, lang = "zh") {
  if (String(lang || "").toLowerCase() === "en") return "en_lang";
  const key = String(landmarkKey || "").trim().toLowerCase();
  if (SUBJECT_DOMAIN_MAP[key]) return SUBJECT_DOMAIN_MAP[key];
  return LANDMARK_META[key]?.domain || "life";
}

export function getDomainLabel(domainKey) {
  return EDU_DOMAINS[domainKey]?.label || EDU_DOMAINS.life.label;
}

export function getLandmarkLabel(landmarkKey) {
  const key = String(landmarkKey || "").trim().toLowerCase();
  if (key === "arena") return "知識競技場";
  if (key === "principal") return "校長巡堂";
  if (key === "exam") return "測驗模式";
  if (SUBJECT_DOMAIN_MAP[key]) return EDU_DOMAINS[SUBJECT_DOMAIN_MAP[key]]?.label || key;
  return LANDMARK_META[key]?.label || key || "小鎮";
}

export function appendEduAttemptToProfile(profile, {
  landmarkKey = "townhall",
  domainKey = "",
  kind = "ai",
  lang = "zh",
  question = "",
  studentAns = "",
  refAns = "",
  knowledge = "",
  passed = false,
  hintLevel = 0,
  feedback = "",
} = {}) {
  if (!profile || typeof profile !== "object") return;
  const lm = String(landmarkKey || "townhall").trim().toLowerCase().replace(/[^a-z0-9_-]/gi, "").slice(0, 24) || "townhall";
  const k = VALID_ATTEMPT_KINDS.has(kind) ? kind : "ai";
  const l = lang === "en" ? "en" : "zh";
  const dom = (domainKey && EDU_DOMAINS[domainKey]) ? domainKey : resolveEduDomain(lm, l);
  const h = Math.max(0, Math.min(2, Math.floor(Number(hintLevel) || 0)));
  const ok = passed ? 1 : 0;

  if (!Array.isArray(profile.answerLog)) profile.answerLog = [];
  profile.answerLog.push({
    lm,
    dom,
    k,
    l,
    q: String(question || "").trim().slice(0, 120),
    a: String(studentAns || "").trim().slice(0, 120),
    r: String(refAns || "").trim().slice(0, 80),
    tp: String(knowledge || "").trim().slice(0, 80),
    ok,
    h,
    fb: String(feedback || "").trim().slice(0, 90),
    ts: Date.now(),
  });
  if (profile.answerLog.length > 60) {
    profile.answerLog = profile.answerLog.slice(-60);
  }

  const bump = (bucket, key) => {
    if (!bucket[key] || typeof bucket[key] !== "object") {
      bucket[key] = { tries: 0, ok: 0, ind: 0, hint: 0, fail: 0, en: 0 };
    }
    const b = bucket[key];
    b.tries = Number(b.tries || 0) + 1;
    if (ok) {
      b.ok = Number(b.ok || 0) + 1;
      if (h < 2) b.ind = Number(b.ind || 0) + 1;
      else b.hint = Number(b.hint || 0) + 1;
    } else {
      b.fail = Number(b.fail || 0) + 1;
    }
    if (l === "en") b.en = Number(b.en || 0) + 1;
  };
  if (!profile.topicStats || typeof profile.topicStats !== "object") profile.topicStats = {};
  if (!profile.domainStats || typeof profile.domainStats !== "object") profile.domainStats = {};
  bump(profile.topicStats, lm);
  bump(profile.domainStats, dom);
}
