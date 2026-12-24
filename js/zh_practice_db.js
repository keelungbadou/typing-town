// 國小 3～6 年級國語四大專項練習題庫載入器
// 原始題庫資料已獨立存放於 /questions/shared/zh_practice.json，方便未來擴充！

export const ZH_PATTERN_SENTENCES = [];
export const ZH_PATTERN_PHRASES = [];
export const ZH_FIX_TYPOS = [];
export const ZH_ZHUYIN_TO_HANZI = [];

function replaceArray(target, nextArr) {
  target.splice(0, target.length, ...(Array.isArray(nextArr) ? nextArr : []));
}

export function hydrateZhPractice(data) {
  if (!data || typeof data !== "object") return;
  replaceArray(ZH_PATTERN_SENTENCES, data.patternSentences);
  replaceArray(ZH_PATTERN_PHRASES, data.patternPhrases);
  replaceArray(ZH_FIX_TYPOS, data.fixTypos);
  replaceArray(ZH_ZHUYIN_TO_HANZI, data.zhuyinToHanzi);
}

export function getZhPracticePool(list, grade = 4) {
  const g = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 4;
  const matched = (list || []).filter((it) => (Array.isArray(it.grades) ? it.grades.includes(g) : true));
  return matched.length ? matched : (list || []);
}
