// 4～6 年級開放式情境思辨與修辭題庫載入器
// 原始題庫資料已獨立存放於 /questions/shared/edu_scenarios_g46.json，方便未來擴充！

export const EDU_SCENARIOS_ZH = {};
export const EDU_SCENARIOS_EN = {};
export const EDU_RHETORIC_G56 = [];

function replaceObjectKeys(target, nextObj) {
  for (const k of Object.keys(target)) delete target[k];
  if (nextObj && typeof nextObj === "object") Object.assign(target, nextObj);
}

export function hydrateEduScenarios(data) {
  if (!data || typeof data !== "object") return;
  replaceObjectKeys(EDU_SCENARIOS_ZH, data.zh);
  replaceObjectKeys(EDU_SCENARIOS_EN, data.en);
  EDU_RHETORIC_G56.splice(0, EDU_RHETORIC_G56.length, ...(Array.isArray(data.rhetoricG56) ? data.rhetoricG56 : []));
}
