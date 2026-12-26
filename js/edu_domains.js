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
  ai: "自由 AI 問答",
};

export function resolveEduDomain(landmarkKey, lang = "zh") {
  if (String(lang || "").toLowerCase() === "en") return "en_lang";
  const key = String(landmarkKey || "").trim().toLowerCase();
  return LANDMARK_META[key]?.domain || "life";
}

export function getDomainLabel(domainKey) {
  return EDU_DOMAINS[domainKey]?.label || EDU_DOMAINS.life.label;
}

export function getLandmarkLabel(landmarkKey) {
  const key = String(landmarkKey || "").trim().toLowerCase();
  return LANDMARK_META[key]?.label || key || "小鎮";
}
