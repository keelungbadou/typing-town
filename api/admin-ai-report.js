// /api/admin-ai-report.js — 會考網風格 AI 適性化學習診斷報告（個人 & 班級）
// 主力：AGNES_API_KEYS（agnes-3.0-flash）｜備援：GEMINI_API_KEYS（gemini-flash-lite-latest）｜兩池皆無或失敗時使用數據驅動結構化備援
import { isRtdbConfigured, isValidUid, rtdbGet, rtdbSet } from "./_firebase.js";
import { canStaffManagePlayer, filterPlayersForStaff, getVerifiedStaffContext, normalizeClassCode } from "./_rbac.js";
import { computeClassTypingScore } from "../js/typing_engine.js";
import { EDU_DOMAIN_ORDER, KIND_LABELS, resolveEduDomain, getDomainLabel, getLandmarkLabel } from "../js/edu_domains.js";
import { THEATER_RHETORIC } from "../js/theater_data.js";

const AGNES_ENDPOINT = "https://apihub.agnes-ai.com/v1/chat/completions";
const AGNES_MODEL = "agnes-3.0-flash";
const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";

function getAgnesPool() {
  return [...new Set(
    String(process.env.AGNES_API_KEYS || "")
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith("sk-"))
  )];
}

function getGeminiPool() {
  const raw = `${process.env.GEMINI_API_KEYS || ""} ${process.env.GEMINI_API_KEY || ""}`;
  return [...new Set(
    raw
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith("AQ.") || s.startsWith("AIza"))
  )];
}

// 安全簡轉繁後處理（排除台灣亦常用之歧義字）
const S2T_PAIRS =
  "万萬与與专專业業丛叢东東丝絲丢丟两兩严嚴丧喪个個丰豐临臨为為丽麗举舉义義乌烏乐樂乔喬习習乡鄉书書买買乱亂亏虧亚亞产產亲親亿億仅僅仑侖仓倉仪儀们們价價优優会會伞傘伟偉传傳伤傷伦倫伪偽体體债債偿償储儲儿兒兑兌党黨兰蘭关關兴興养養兽獸冈岡册冊写寫军軍农農冲衝决決况況冻凍净淨凉涼减減几幾凤鳳凭憑击擊划劃则則刚剛创創删刪别別剂劑剧劇劝勸办辦务務动動助助努努劫劫励勵劲勁劳勞势勢" +
  "区區医醫华華协協单單卖賣卢盧卫衛却卻厅廳历歷厉厲压壓厌厭参參双雙发發变變叙敘叠疊叹嘆听聽启啟员員团團园園围圍国國图圖圆圓圣聖场場坏壞块塊坚堅增增声聲处處备備复復够夠头頭夸誇奋奮奖獎妇婦妈媽孙孫学學宝寶实實审審宪憲宽寬宾賓对對寻尋导導将將尔爾尝嘗尽盡层層届屆属屬岁歲岛島币幣师師带帶帮幫广廣庄莊庆慶库庫应應废廢开開异異弃棄张張弹彈强強归歸当當录錄彻徹" +
  "忆憶忧憂怀懷态態总總恶惡惊驚惯慣愿願懒懶戏戲战戰执執扩擴扫掃扬揚护護报報担擔拟擬拥擁拦攔择擇挂掛损損换換据據数數断斷无無旧舊时時显顯暂暫术術杀殺杂雜权權条條来來极極构構标標栏欄树樹样樣档檔桥橋梦夢检檢楼樓欢歡欧歐残殘毁毀毕畢气氣汉漢测測温溫湿濕灭滅灯燈灵靈灾災点點热熱爱愛爷爺独獨猫貓环環现現画畫没沒间間湾灣宁寧" +
  "盐鹽监監盖蓋盘盤码碼确確离離积積称稱税稅稳穩穷窮竞競笔筆筑築简簡篮籃类類粮糧紧緊红紅约約纪紀纯純纳納纵縱纷紛纸紙纹紋线線练練组組细細织織终終绍紹经經结結绕繞绘繪给給络絡绝絕统統继繼绩績绪緒续續绳繩维維绵綿绿綠缓緩缘緣编編缩縮缴繳罗羅罚罰职職联聯聪聰脑腦脚腳脱脫脸臉节節营營藏藏补補装裝见見观觀规規视視览覽觉覺誉譽" +
  "计計订訂认認讨討让讓训訓议議讯訊记記讲講许許论論设設访訪证證评評识識词詞译譯试試诗詩诚誠话話详詳语語误誤说說请請诸諸读讀课課谁誰调調谈談谢謝谨謹谱譜负負贡貢财財责責贤賢败敗质質购購贴貼贵貴费費资資赋賦赏賞赚賺赛賽赞贊赠贈赢贏赶趕跃躍车車轨軌转轉轮輪软軟轻輕载載较較辅輔辆輛辈輩输輸达達迁遷过過迈邁运運还還这這进進远遠违違连連迟遲适適选選递遞逻邏邻鄰邮郵" +
  "错錯镇鎮键鍵长長门門闪閃闭閉问問闯闖闲閒间間闹鬧闻聞阅閱队隊阳陽阴陰阵陣阶階际際陆陸陈陳险險陪陪隐隱隔隔难難雾霧页頁顶頂项項顺順须須顾顧预預领領题題风風飘飄飞飛饭飯馆館马馬验驗鲜鮮鸡雞麦麥齐齊齿齒龄齡龙龍";
const S2T_MAP = new Map();
for (let i = 0; i + 1 < S2T_PAIRS.length; i += 2) {
  if (S2T_PAIRS[i] !== S2T_PAIRS[i + 1]) S2T_MAP.set(S2T_PAIRS[i], S2T_PAIRS[i + 1]);
}
function toTradZh(val) {
  if (typeof val !== "string") return val;
  let out = "";
  for (let i = 0; i < val.length; i++) out += S2T_MAP.get(val[i]) || val[i];
  return out;
}

function sanitizeReportKey(raw) {
  return String(raw || "")
    .trim()
    .replace(/[.#$/[\]\x00-\x1f]/g, "")
    .slice(0, 80);
}

function parseJsonObject(raw) {
  const s = String(raw || "").trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : s).trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

function nextPoolStart(name, len) {
  if (len <= 1) return 0;
  const k = `__tt_rep_${name}_idx`;
  globalThis[k] = ((Number(globalThis[k]) || 0) + 1) % len;
  return globalThis[k];
}

async function callLlmJson(systemPrompt, userPrompt) {
  const pools = [];
  const agnesKeys = getAgnesPool();
  const geminiKeys = getGeminiPool();
  if (agnesKeys.length) {
    pools.push({ name: "agnes", endpoint: AGNES_ENDPOINT, model: AGNES_MODEL, keys: agnesKeys, max_tokens: 1800, timeoutMs: 14000 });
  }
  if (geminiKeys.length) {
    pools.push({ name: "gemini", endpoint: GEMINI_ENDPOINT, model: GEMINI_MODEL, keys: geminiKeys, max_tokens: 2000, timeoutMs: 15000 });
  }
  for (const pool of pools) {
    const startIdx = nextPoolStart(pool.name, pool.keys.length);
    for (let i = 0; i < Math.min(3, pool.keys.length); i++) {
      const key = pool.keys[(startIdx + i) % pool.keys.length];
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), pool.timeoutMs);
      try {
        const resp = await fetch(pool.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: pool.model,
            temperature: 0.45,
            max_tokens: pool.max_tokens,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
          signal: ctrl.signal,
        });
        if (!resp.ok) continue;
        const data = await resp.json();
        const text = data?.choices?.[0]?.message?.content || "";
        const parsed = parseJsonObject(text);
        if (parsed && typeof parsed === "object" && typeof parsed.overall_summary === "string" && parsed.overall_summary.trim()) {
          return { ok: true, provider: pool.name, data: parsed };
        }
      } catch {
        // try next key/pool
      } finally {
        clearTimeout(timer);
      }
    }
  }
  return { ok: false, provider: "fallback", data: null };
}

function daysSince(ts) {
  const n = Number(ts || 0);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.max(0, Math.floor((Date.now() - n) / 86400000));
}

function calcDistrictSummary(p) {
  const te = p?.townEngine || {};
  const unlockedDistricts = Array.isArray(te.unlockedDistricts) ? te.unlockedDistricts.length : 1;
  let totalBuildings = 0;
  let totalUnlockedCells = 0;
  const dists = te.districts && typeof te.districts === "object" ? Object.values(te.districts) : [];
  for (const d of dists) {
    totalBuildings += Object.keys(d?.placed || {}).length;
    totalUnlockedCells += Object.values(d?.unlockedCells || {}).filter(Boolean).length;
  }
  return {
    unlockedDistricts,
    totalBuildings,
    totalUnlockedCells,
    prosperity: Math.max(0, Number(te.empireProsperity || 0)),
    taxCycles: Math.max(0, Number(te.stats?.taxCycles || 0)),
    totalTaxCoins: Math.max(0, Number(te.stats?.totalTaxCoins || 0)),
  };
}

function buildStudentMetrics(p, peers) {
  const edu = p?.eduStats || {};
  const ind = Math.max(0, Number(edu.independentHits || 0));
  const hint = Math.max(0, Number(edu.hintedHits || 0));
  const enAns = Math.max(0, Number(edu.enExpressHits || 0));
  const totalAns = ind + hint;
  const indRate = totalAns > 0 ? Math.round((ind / totalAns) * 100) : null;
  const zhRounds = Math.max(0, Number(p?.typingStats?.zh?.rounds || 0));
  const enRounds = Math.max(0, Number(p?.typingStats?.en?.rounds || 0));
  const totalRounds = Math.max(Number(p?.totalRounds || 0), zhRounds + enRounds);
  const hasPractice = totalRounds > 0 || Number(p?.bestCpm || 0) > 0 || Number(p?.bestWpm || 0) > 0;
  const zhChars = Math.max(0, Number(p?.typingStats?.zh?.totalChars || 0));
  const zhSec = Math.max(0, Number(p?.typingStats?.zh?.totalSec || 0));
  const realAvgCpm = zhSec > 5 && zhChars > 0 ? Math.round((zhChars / zhSec) * 60) : null;
  const avgAccuracy = hasPractice && Number.isFinite(Number(p?.avgAccuracy))
    ? Math.max(0, Math.min(100, Number(p.avgAccuracy)))
    : null;

  const zhScore = hasPractice ? (computeClassTypingScore(p, peers, "zh")?.score ?? null) : null;
  const enScore = hasPractice ? (computeClassTypingScore(p, peers, "en")?.score ?? null) : null;
  // 與學生列表一致：雙語皆有才計綜合分
  const totalScore = (zhScore !== null && enScore !== null) ? Math.round(zhScore * 0.5 + enScore * 0.5) : null;
  const scoreBasis = totalScore !== null ? "both" : (zhScore !== null ? "zh_only" : (enScore !== null ? "en_only" : "none"));

  const weakList = Object.entries(p?.weakChars || {})
    .map(([ch, cnt]) => ({ ch: String(ch), cnt: Math.max(0, Number(cnt || 0)) }))
    .filter((x) => x.cnt > 0)
    .sort((a, b) => b.cnt - a.cnt)
    .slice(0, 8);
  const inactiveDays = daysSince(p?.updatedAt);
  const riskFlags = [];
  if (!hasPractice) riskFlags.push("尚未開始練習");
  else {
    if (avgAccuracy !== null && avgAccuracy < 88) riskFlags.push("正確率偏低");
    if (totalAns >= 5 && indRate !== null && indRate < 45) riskFlags.push("高度依賴提示");
    if (zhRounds >= 5 && enRounds === 0) riskFlags.push("尚未練英打");
  }
  if (inactiveDays === null) riskFlags.push("尚無上線紀錄");
  else if (inactiveDays >= 7) riskFlags.push(`${inactiveDays} 天未練習`);
  if (Number(p?.energy ?? 100) < 15) riskFlags.push("能量偏低");

  return {
    uid: p.uid,
    displayName: p.displayName || p.nickname || p.email || "未命名",
    className: p.className || "未分班",
    seatNo: p.seatNo || "",
    hasPractice,
    xp: Math.max(0, Number(p.xp || 0)),
    coins: Math.max(0, Number(p.coins || 0)),
    energy: Math.max(0, Number(p.energy ?? 100)),
    bestCpm: Math.max(0, Number(p.bestCpm || 0)),
    realAvgCpm,
    bestWpm: Math.max(0, Number(p.bestWpm || 0)),
    avgAccuracy,
    totalRounds,
    zhRounds,
    enRounds,
    maxCombo: Math.max(0, Number(p.maxCombo || 0)),
    streakDays: Math.max(0, Number(p.streakDays || 0)),
    independentHits: ind,
    hintedHits: hint,
    totalAns,
    enExpressHits: enAns,
    independentRate: indRate,
    zhScore,
    enScore,
    totalScore,
    scoreBasis,
    weakChars: weakList,
    inactiveDays,
    riskFlags,
    district: calcDistrictSummary(p),
  };
}

function mergeStatsEntry(targetMap, key, src) {
  if (!key || !src || typeof src !== "object") return;
  if (!targetMap[key]) targetMap[key] = { tries: 0, ok: 0, ind: 0, hint: 0, fail: 0, en: 0 };
  const t = targetMap[key];
  t.tries += Math.max(0, Number(src.tries || 0));
  t.ok += Math.max(0, Number(src.ok || 0));
  t.ind += Math.max(0, Number(src.ind || 0));
  t.hint += Math.max(0, Number(src.hint || 0));
  t.fail += Math.max(0, Number(src.fail || 0));
  t.en += Math.max(0, Number(src.en || 0));
}

function finalizeStatsArray(statsMap, labelFn, keyName) {
  return Object.entries(statsMap)
    .map(([k, v]) => ({
      [keyName]: k,
      label: labelFn(k),
      tries: v.tries,
      ok: v.ok,
      fail: v.fail,
      ind: v.ind,
      hint: v.hint,
      en: v.en,
      passRate: v.tries > 0 ? Math.round((v.ok / v.tries) * 100) : null,
      indRate: v.ok > 0 ? Math.round((v.ind / v.ok) * 100) : null,
    }))
    .filter((x) => x.tries > 0)
    .sort((a, b) => (a.passRate ?? 999) - (b.passRate ?? 999) || b.tries - a.tries);
}

function formatHintLabel(h) {
  const n = Number(h || 0);
  if (n >= 2) return "看了參考答案";
  if (n === 1) return "使用提示";
  return "未用提示";
}

function buildStudentQaStats(p) {
  const log = Array.isArray(p?.answerLog) ? p.answerLog.filter((x) => x && typeof x === "object") : [];
  const topicMap = {};
  const domainMap = {};
  if (p?.topicStats && typeof p.topicStats === "object") {
    for (const [k, v] of Object.entries(p.topicStats)) mergeStatsEntry(topicMap, k, v);
  }
  if (p?.domainStats && typeof p.domainStats === "object") {
    for (const [k, v] of Object.entries(p.domainStats)) mergeStatsEntry(domainMap, k, v);
  }
  // 相容：若僅有 topicStats 或 answerLog，自動補齊領域／學科統計
  if (!Object.keys(domainMap).length) {
    if (log.length) {
      for (const item of log) {
        const dom = item.dom || resolveEduDomain(item.lm, item.l);
        mergeStatsEntry(domainMap, dom, {
          tries: 1, ok: item.ok ? 1 : 0, ind: item.ok && Number(item.h || 0) < 2 ? 1 : 0,
          hint: item.ok && Number(item.h || 0) >= 2 ? 1 : 0, fail: item.ok ? 0 : 1, en: item.l === "en" ? 1 : 0,
        });
      }
    } else {
      for (const [lm, v] of Object.entries(topicMap)) {
        const enTries = Math.min(v.tries || 0, v.en || 0);
        const zhTries = Math.max(0, (v.tries || 0) - enTries);
        if (zhTries > 0) {
          const dom = resolveEduDomain(lm, "zh");
          const r = zhTries / Math.max(1, v.tries);
          mergeStatsEntry(domainMap, dom, { tries: zhTries, ok: Math.round(v.ok * r), ind: Math.round(v.ind * r), hint: Math.round(v.hint * r), fail: Math.round(v.fail * r), en: 0 });
        }
        if (enTries > 0) {
          const r = enTries / Math.max(1, v.tries);
          mergeStatsEntry(domainMap, "en_lang", { tries: enTries, ok: Math.round(v.ok * r), ind: Math.round(v.ind * r), hint: Math.round(v.hint * r), fail: Math.round(v.fail * r), en: enTries });
        }
      }
    }
  }

  const byKind = {
    cloze: { label: "克漏字", tries: 0, ok: 0, fail: 0, hint: 0 },
    scenario: { label: "情境表達", tries: 0, ok: 0, fail: 0, hint: 0 },
    arena: { label: "知識競技場", tries: 0, ok: 0, fail: 0, hint: 0 },
    principal: { label: "校長巡堂抽考", tries: 0, ok: 0, fail: 0, hint: 0 },
    exam: { label: "測驗模式", tries: 0, ok: 0, fail: 0, hint: 0 },
    ai: { label: "自由 AI 問答", tries: 0, ok: 0, fail: 0, hint: 0 },
  };
  const byLang = { zh: { label: "中文作答", tries: 0, ok: 0, fail: 0 }, en: { label: "英文作答", tries: 0, ok: 0, fail: 0 } };
  const toSample = (item) => {
    const dom = item.dom || resolveEduDomain(item.lm, item.l);
    return {
      domain: dom,
      domainLabel: getDomainLabel(dom),
      landmark: item.lm || "",
      landmarkLabel: getLandmarkLabel(item.lm),
      kind: item.k || "ai",
      kindLabel: KIND_LABELS[item.k] || "問答",
      lang: item.l === "en" ? "en" : "zh",
      question: String(item.q || ""),
      studentAns: String(item.a || ""),
      refAns: String(item.r || ""),
      knowledge: String(item.tp || ""),
      passed: Boolean(item.ok),
      hintLevel: Number(item.h || 0),
      hintLabel: formatHintLabel(item.h),
      feedback: String(item.fb || ""),
      ts: Number(item.ts || 0),
    };
  };

  for (const item of log) {
    const k = byKind[item.k] ? item.k : "ai";
    byKind[k].tries++;
    if (item.ok) byKind[k].ok++; else byKind[k].fail++;
    if (Number(item.h || 0) >= 1) byKind[k].hint++;
    const lk = item.l === "en" ? "en" : "zh";
    byLang[lk].tries++;
    if (item.ok) byLang[lk].ok++; else byLang[lk].fail++;
  }

  const samples = [...log].sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0)).map(toSample);
  const wrongSamples = samples.filter((s) => !s.passed).slice(0, 12);
  const hintedSamples = samples.filter((s) => s.passed && s.hintLevel >= 2).slice(0, 8);
  const strongSamples = samples.filter((s) => s.passed && s.hintLevel === 0).slice(0, 6);

  const byDomain = finalizeStatsArray(domainMap, getDomainLabel, "domain")
    .sort((a, b) => (a.passRate ?? 999) - (b.passRate ?? 999) || EDU_DOMAIN_ORDER.indexOf(a.domain) - EDU_DOMAIN_ORDER.indexOf(b.domain));
  const byTopic = finalizeStatsArray(topicMap, getLandmarkLabel, "landmark");
  const totalTries = byDomain.reduce((s, x) => s + x.tries, 0) || log.length;
  const totalPass = byDomain.reduce((s, x) => s + x.ok, 0);
  const totalFail = byDomain.reduce((s, x) => s + x.fail, 0);
  const totalInd = byDomain.reduce((s, x) => s + x.ind, 0);
  const totalHinted = byDomain.reduce((s, x) => s + x.hint, 0);

  return {
    hasQaData: totalTries > 0 || log.length > 0,
    totalLogged: log.length,
    totalTries,
    totalPass,
    totalFail,
    totalInd,
    totalHinted,
    passRate: totalTries > 0 ? Math.round((totalPass / totalTries) * 100) : null,
    indRate: totalPass > 0 ? Math.round((totalInd / totalPass) * 100) : null,
    byDomain,
    byTopic,
    byKind,
    byLang,
    wrongSamples,
    hintedSamples,
    strongSamples,
  };
}

function buildClassQaStats(students) {
  const domainMap = {};
  const topicMap = {};
  const byKind = {
    cloze: { label: "克漏字", tries: 0, ok: 0, fail: 0, hint: 0 },
    scenario: { label: "情境表達", tries: 0, ok: 0, fail: 0, hint: 0 },
    arena: { label: "知識競技場", tries: 0, ok: 0, fail: 0, hint: 0 },
    principal: { label: "校長巡堂抽考", tries: 0, ok: 0, fail: 0, hint: 0 },
    exam: { label: "測驗模式", tries: 0, ok: 0, fail: 0, hint: 0 },
    ai: { label: "自由 AI 問答", tries: 0, ok: 0, fail: 0, hint: 0 },
  };
  const byLang = { zh: { label: "中文作答", tries: 0, ok: 0, fail: 0 }, en: { label: "英文作答", tries: 0, ok: 0, fail: 0 } };
  const wrongSamples = [];
  const hintedSamples = [];
  let qaStudentCount = 0;

  students.forEach((p, idx) => {
    const q = buildStudentQaStats(p);
    if (!q.hasQaData) return;
    qaStudentCount++;
    const anonTag = p.seatNo ? `${p.seatNo}號樣本` : `樣本${idx + 1}`;
    for (const d of q.byDomain) mergeStatsEntry(domainMap, d.domain, d);
    for (const t of q.byTopic) mergeStatsEntry(topicMap, t.landmark, t);
    for (const k of ["cloze", "scenario", "ai"]) {
      byKind[k].tries += q.byKind[k].tries;
      byKind[k].ok += q.byKind[k].ok;
      byKind[k].fail += q.byKind[k].fail;
      byKind[k].hint += q.byKind[k].hint;
    }
    for (const lk of ["zh", "en"]) {
      byLang[lk].tries += q.byLang[lk].tries;
      byLang[lk].ok += q.byLang[lk].ok;
      byLang[lk].fail += q.byLang[lk].fail;
    }
    q.wrongSamples.slice(0, 3).forEach((s) => wrongSamples.push({ ...s, studentTag: anonTag }));
    q.hintedSamples.slice(0, 2).forEach((s) => hintedSamples.push({ ...s, studentTag: anonTag }));
  });

  wrongSamples.sort((a, b) => b.ts - a.ts);
  hintedSamples.sort((a, b) => b.ts - a.ts);
  const byDomain = finalizeStatsArray(domainMap, getDomainLabel, "domain")
    .sort((a, b) => (a.passRate ?? 999) - (b.passRate ?? 999) || EDU_DOMAIN_ORDER.indexOf(a.domain) - EDU_DOMAIN_ORDER.indexOf(b.domain));
  const byTopic = finalizeStatsArray(topicMap, getLandmarkLabel, "landmark");
  const totalTries = byDomain.reduce((s, x) => s + x.tries, 0);
  const totalPass = byDomain.reduce((s, x) => s + x.ok, 0);
  const totalFail = byDomain.reduce((s, x) => s + x.fail, 0);
  const totalInd = byDomain.reduce((s, x) => s + x.ind, 0);
  const totalHinted = byDomain.reduce((s, x) => s + x.hint, 0);

  return {
    hasQaData: qaStudentCount > 0 && totalTries > 0,
    qaStudentCount,
    totalStudents: students.length,
    totalTries,
    totalPass,
    totalFail,
    totalInd,
    totalHinted,
    passRate: totalTries > 0 ? Math.round((totalPass / totalTries) * 100) : null,
    indRate: totalPass > 0 ? Math.round((totalInd / totalPass) * 100) : null,
    byDomain,
    byTopic,
    byKind,
    byLang,
    wrongSamples: wrongSamples.slice(0, 14),
    hintedSamples: hintedSamples.slice(0, 8),
    strongSamples: [],
  };
}

function buildZhQaPromptData(qaStats, label, isClass) {
  const sampleFmt = (s) => ({
    ...(isClass && s.studentTag ? { 匿名樣本: s.studentTag } : {}),
    領域: s.domainLabel,
    主題: s.landmarkLabel,
    題型: s.kindLabel,
    語言: s.lang === "en" ? "英文" : "中文",
    題目: s.question || "（未記錄題幹）",
    學生作答: s.studentAns || "（空白）",
    ...(s.refAns ? { 參考答案: s.refAns } : {}),
    ...(s.knowledge ? { 知識點: s.knowledge } : {}),
    提示狀態: s.hintLabel,
    ...(s.feedback ? { 批改意見: s.feedback } : {}),
  });
  return {
    分析對象: label,
    對象類型: isClass ? "班級作答彙整" : "單一學生作答",
    ...(isClass ? { 有作答紀錄人數: `${qaStats.qaStudentCount} / ${qaStats.totalStudents} 人` } : {}),
    累計作答次數: `${qaStats.totalTries} 次（通過 ${qaStats.totalPass}、未通過 ${qaStats.totalFail}、看答案才通過 ${qaStats.totalHinted}）`,
    各領域學科掌握度: qaStats.byDomain.map((d) => ({
      領域: d.label,
      作答次數: d.tries,
      通過率: d.passRate !== null ? `${d.passRate}%` : "無",
      未用答案獨立率: d.indRate !== null ? `${d.indRate}%` : "無",
    })),
    各主題店點表現: qaStats.byTopic.slice(0, 9).map((t) => ({
      主題: t.label,
      作答次數: t.tries,
      通過率: t.passRate !== null ? `${t.passRate}%` : "無",
      未通過次數: t.fail,
    })),
    題型統計: Object.values(qaStats.byKind).filter((x) => x.tries > 0).map((x) => ({
      題型: x.label,
      作答次數: x.tries,
      通過: x.ok,
      未通過: x.fail,
      曾開提示: x.hint,
    })),
    作答語言統計: Object.values(qaStats.byLang).filter((x) => x.tries > 0).map((x) => ({
      語言: x.label,
      作答次數: x.tries,
      通過: x.ok,
      未通過: x.fail,
    })),
    未通過或錯誤作答樣本: qaStats.wrongSamples.map(sampleFmt),
    看參考答案才通過樣本: qaStats.hintedSamples.map(sampleFmt),
    無提示一次答對樣本: qaStats.strongSamples.map(sampleFmt),
  };
}

function buildQaFallback(qaStats, label, isClass) {
  const weakest = qaStats.byDomain[0];
  const strongest = [...qaStats.byDomain].sort((a, b) => (b.passRate ?? -1) - (a.passRate ?? -1))[0];
  const domainInsights = qaStats.byDomain.map((d) => `${d.label}：作答 ${d.tries} 次，通過率 ${d.passRate ?? "—"}%、獨立率 ${d.indRate ?? "—"}%。`);
  const conceptGaps = qaStats.wrongSamples.length
    ? qaStats.wrongSamples.slice(0, 4).map((w) => `[${w.domainLabel}・${w.landmarkLabel}] 題目「${(w.question || "未記錄").slice(0, 28)}」→ 作答「${w.studentAns.slice(0, 20)}」${w.refAns ? `（參考：${w.refAns.slice(0, 20)}）` : ""}`)
    : ["目前紀錄中尚無未通過的錯題樣本，可持續增加題目難度與開放式問答。"];
  const hintPatterns = qaStats.totalHinted > 0
    ? [`共有 ${qaStats.totalHinted} 次作答是看了參考答案後才通過${qaStats.hintedSamples[0] ? `，集中於「${qaStats.hintedSamples[0].domainLabel}・${qaStats.hintedSamples[0].kindLabel}」` : ""}。`]
    : ["作答時多能自行嘗試思考，未過度依賴直接看答案。"];
  const focusQuestions = qaStats.wrongSamples.length
    ? qaStats.wrongSamples.slice(0, 3).map((w) => `回顧「${w.domainLabel}・${w.landmarkLabel}」的${w.kindLabel}：${(w.knowledge || w.refAns || w.question).slice(0, 36)}`)
    : (weakest ? [`加強「${weakest.label}」領域的主題問答練習`] : ["持續維持各領域均衡作答"]);

  return {
    overall_summary: `${label}已累積 ${qaStats.totalTries} 次題目作答（整體通過率 ${qaStats.passRate ?? "—"}%、獨立率 ${qaStats.indRate ?? "—"}%）${weakest ? `，目前以「${weakest.label}」掌握度最低（${weakest.passRate ?? "—"}%）` : ""}${strongest && strongest !== weakest ? `，「${strongest.label}」表現最佳（${strongest.passRate ?? "—"}%）` : ""}。`,
    domain_insights: domainInsights.length ? domainInsights : ["尚無各領域分項統計。"],
    concept_gaps: conceptGaps,
    expression_quality: [
      isClass
        ? `共彙整 ${qaStats.qaStudentCount} 位學生的作答樣本，建議對照下方錯題明細確認常見迷思或離題狀況。`
        : (qaStats.wrongSamples.length ? "部分作答尚未扣住題目重點或關鍵知識詞，建議先讀懂題意再組織完整句子。" : "近期作答皆能順利通過檢核，可鼓勵拉長敘述並加入具體理由。"),
    ],
    hint_patterns: hintPatterns,
    focus_questions: focusQuestions,
    action_plan: weakest
      ? `建議下週優先安排「${weakest.label}」領域補強：挑選 2～3 題類似的${qaStats.wrongSamples[0]?.kindLabel || "情境問答"}，先口頭引導學生抓出題目關鍵字，不急著點「看答案」，並鼓勵用自己的話完整表達。`
      : "建議持續均衡輪流體驗各店點與雙語問答，逐步累積作答樣本。",
    teacher_tips: [
      "可搭配下方「作答明細表」直接挑出錯題，於課堂花 2 分鐘進行觀念澄清。",
      "若學生在英語文領域卡關，可先從中文提示理解句意，再練習關鍵英文表達。",
    ],
  };
}

function finalizeQaAnalysis(parsed, fallback) {
  const pickArr = (val, fb) => {
    const clean = Array.isArray(val) ? val.map((x) => toTradZh(String(x || "").trim())).filter(Boolean).slice(0, 6) : [];
    return clean.length ? clean : fb;
  };
  return {
    overall_summary: toTradZh(String(parsed?.overall_summary || fallback.overall_summary).trim()),
    domain_insights: pickArr(parsed?.domain_insights, fallback.domain_insights),
    concept_gaps: pickArr(parsed?.concept_gaps, fallback.concept_gaps),
    expression_quality: pickArr(parsed?.expression_quality, fallback.expression_quality),
    hint_patterns: pickArr(parsed?.hint_patterns, fallback.hint_patterns),
    focus_questions: pickArr(parsed?.focus_questions, fallback.focus_questions),
    action_plan: toTradZh(String(parsed?.action_plan || fallback.action_plan).trim()),
    teacher_tips: pickArr(parsed?.teacher_tips, fallback.teacher_tips),
  };
}

function buildStudentFallbackReport(m) {
  const strengths = [];
  const weaknesses = [];
  const focus = [];
  if (!m.hasPractice) {
    return {
      overall_summary: `${m.displayName} 目前尚未完成任何打字練習回合，建議先引導進入主小鎮「麵包店」或「書局」完成首輪體驗。`,
      strengths: ["帳號已核准啟用，可隨時展開小鎮學習旅程。"],
      weaknesses: ["尚無足夠作答紀錄可診斷速度、正確率與常錯字。"],
      focus_areas: ["完成前 3 局每日雙倍原料練習回合"],
      action_plan: "建議本週先陪學生完成 1～3 局基礎中文練習，不追求速度，熟悉鍵盤與 Enter 送出流程。",
      teacher_tips: ["可發送一封鼓勵歡迎信並搭配 20～50 金幣啟動獎勵，降低開局門檻。"],
      grouping_suggestions: ["新手啟航組（先完成基礎教學與首輪採集）"],
    };
  }
  if (m.avgAccuracy !== null && m.avgAccuracy >= 95) strengths.push(`整體打字正確率達 ${m.avgAccuracy}%，指法穩定度優良。`);
  if (m.bestCpm >= 80) strengths.push(`中文打字最佳速度達 ${m.bestCpm} 字/分，具備良好的輸出流暢度。`);
  if (m.independentRate !== null && m.independentRate >= 70 && m.totalAns >= 5) strengths.push(`獨立作答率達 ${m.independentRate}%（共 ${m.totalAns} 題），能自主完成輸入。`);
  if (m.enExpressHits >= 15) strengths.push(`英文表達作答累計 ${m.enExpressHits} 次，雙語投入度佳。`);
  if (!strengths.length) strengths.push(`已累計 ${m.totalRounds} 回合練習與 ${m.xp} XP，建議持續保持穩定練習節奏。`);

  if (m.avgAccuracy !== null && m.avgAccuracy < 90) {
    weaknesses.push(`平均正確率 ${m.avgAccuracy}% 偏低，建議先降速追求準確率再提速。`);
    focus.push("正確率基礎校正（每回合錯誤控制於 2 字內）");
  }
  if (m.weakChars.length) {
    weaknesses.push(`常錯字元集中於：${m.weakChars.slice(0, 5).map((x) => `${x.ch}(${x.cnt}次)`).join("、")}。`);
    focus.push(`針對常錯鍵位「${m.weakChars.slice(0, 3).map((x) => x.ch).join("、")}」強化盲打定位`);
  }
  if (m.totalAns >= 5 && m.independentRate !== null && m.independentRate < 50) {
    weaknesses.push(`獨立完成率僅 ${m.independentRate}%（提示 ${m.hintedHits} 次），對參考答案依賴偏高。`);
    focus.push("逐步減少使用提示按鈕，建立自主拼打信心");
  }
  if (m.zhRounds >= 5 && m.enRounds === 0) {
    weaknesses.push("目前僅練習中文，尚未開始英文打字。");
    focus.push("引導學生前往英語商業港或切換英文模式練習");
  }
  if (m.inactiveDays !== null && m.inactiveDays >= 7) {
    weaknesses.push(`已超過 ${m.inactiveDays} 天未上線練習，建議關心學習狀況。`);
  }
  if (!weaknesses.length) weaknesses.push("各項指標均衡，可挑戰英語商業港與數學幾何城進階句型。");
  if (!focus.length) focus.push("提升英文 WPM 與知識城鎮跨學科應用");

  const refScore = m.totalScore ?? m.zhScore ?? m.enScore ?? null;
  const scoreTxt = m.totalScore !== null ? `綜合 ${m.totalScore} 分` : (m.zhScore !== null ? `僅中打 ${m.zhScore} 分` : (m.enScore !== null ? `僅英打 ${m.enScore} 分` : "尚未取得評分"));
  return {
    overall_summary: `${m.displayName} 目前評分為「${scoreTxt}」，最佳中打 ${m.bestCpm} 字/分${m.realAvgCpm ? `（常態約 ${m.realAvgCpm} 字/分）` : ""}、正確率 ${m.avgAccuracy ?? "—"}%，獨立率 ${m.independentRate ?? "—"}%。`,
    strengths,
    weaknesses,
    focus_areas: focus,
    action_plan: `建議未來一週每日 10 分鐘：前 3 分鐘專攻常錯字元「${m.weakChars.slice(0, 3).map((x) => x.ch).join("、") || "基礎鍵位"}」，接著完成 3 局雙倍原料採集（減少開提示），再回知識城鎮蓋樓或升星。`,
    teacher_tips: [
      m.totalAns >= 5 && m.independentRate !== null && m.independentRate < 50
        ? "課堂巡視時可先給予口頭線索，鼓勵學生先試打再按提示。"
        : "可指派擔任同桌小老師，協助帶練打字姿勢與英文拼打。",
      m.inactiveDays !== null && m.inactiveDays >= 7
        ? "建議透過郵局寄出鼓勵信件並搭配小額金幣獎勵。"
        : "可鼓勵將原料投入知識城鎮升星與開墾，維持長期動機。",
    ],
    grouping_suggestions: [
      (refScore ?? 75) >= 88 ? "進階領航組（挑戰英語強制模式與三階奇觀）" : ((refScore ?? 75) >= 78 ? "穩定精進組（強化獨立作答率與英打速度）" : "基礎陪跑組（先穩定正確率與常錯鍵位）"),
    ],
  };
}

function buildClassMetrics(students, label) {
  const n = students.length;
  const rows = students.map((p) => buildStudentMetrics(p, students));
  const practiced = rows.filter((r) => r.hasPractice);
  const avg = (arr) => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;
  const validAcc = practiced.map((r) => r.avgAccuracy).filter((x) => x !== null);
  const validScores = rows.map((r) => r.totalScore ?? r.zhScore ?? r.enScore).filter((x) => x !== null);
  const validInd = rows.filter((r) => r.totalAns >= 3 && r.independentRate !== null).map((r) => r.independentRate);
  const validRealCpm = practiced.map((r) => r.realAvgCpm).filter((x) => x !== null);

  const scoreBands = {
    high: validScores.filter((s) => s >= 90).length,
    mid: validScores.filter((s) => s >= 80 && s < 90).length,
    low: validScores.filter((s) => s < 80).length,
    untested: n - validScores.length,
  };
  const weakTotals = new Map();
  for (const r of rows) {
    for (const w of r.weakChars) weakTotals.set(w.ch, (weakTotals.get(w.ch) || 0) + w.cnt);
  }
  const topWeakChars = [...weakTotals.entries()].map(([ch, cnt]) => ({ ch, cnt })).sort((a, b) => b.cnt - a.cnt).slice(0, 10);
  const atRisk = rows
    .filter((r) => r.riskFlags.length > 0)
    .sort((a, b) => b.riskFlags.length - a.riskFlags.length || (a.totalScore ?? a.zhScore ?? 0) - (b.totalScore ?? b.zhScore ?? 0))
    .slice(0, 14)
    .map((r) => ({
      uid: r.uid,
      displayName: r.displayName,
      className: r.className,
      seatNo: r.seatNo,
      avgAccuracy: r.avgAccuracy,
      bestCpm: r.bestCpm,
      independentRate: r.independentRate,
      inactiveDays: r.inactiveDays,
      riskFlags: r.riskFlags,
    }));
  const topPerformers = [...practiced]
    .sort((a, b) => (b.totalScore ?? b.zhScore ?? 0) - (a.totalScore ?? a.zhScore ?? 0) || b.xp - a.xp)
    .slice(0, 5)
    .map((r) => ({ uid: r.uid, displayName: r.displayName, className: r.className, totalScore: r.totalScore ?? r.zhScore, bestCpm: r.bestCpm, avgAccuracy: r.avgAccuracy }));

  return {
    label,
    studentCount: n,
    practicedCount: practiced.length,
    avgCpm: avg(practiced.map((r) => r.bestCpm)),
    avgRealCpm: validRealCpm.length ? avg(validRealCpm) : null,
    avgWpm: avg(practiced.map((r) => r.bestWpm)),
    avgAccuracy: validAcc.length ? avg(validAcc) : null,
    avgScore: validScores.length ? avg(validScores) : null,
    avgIndependentRate: validInd.length ? avg(validInd) : null,
    activeLast3Days: rows.filter((r) => r.inactiveDays !== null && r.inactiveDays <= 3).length,
    inactive4to6Days: rows.filter((r) => r.inactiveDays !== null && r.inactiveDays >= 4 && r.inactiveDays <= 6).length,
    inactive7DaysPlus: rows.filter((r) => r.inactiveDays === null || r.inactiveDays >= 7).length,
    scoreBands,
    topWeakChars,
    atRisk,
    topPerformers,
    enAvgRounds: practiced.length ? Math.round(practiced.reduce((a, r) => a + r.enRounds, 0) / practiced.length) : 0,
    zhAvgRounds: practiced.length ? Math.round(practiced.reduce((a, r) => a + r.zhRounds, 0) / practiced.length) : 0,
    avgBuildings: Number((rows.reduce((a, r) => a + r.district.totalBuildings, 0) / Math.max(1, n)).toFixed(1)),
  };
}

function buildClassFallbackReport(cm) {
  const strengths = [];
  const weaknesses = [];
  const focus = [];
  if (cm.avgAccuracy !== null && cm.avgAccuracy >= 92) strengths.push(`已施測學生（${cm.practicedCount} 人）平均正確率達 ${cm.avgAccuracy}%，品質良好。`);
  if (cm.activeLast3Days >= Math.ceil(cm.studentCount * 0.5)) strengths.push(`近 3 天活躍人數 ${cm.activeLast3Days}/${cm.studentCount} 人，學習動能佳。`);
  if (cm.topPerformers.length) strengths.push(`標竿學生（${cm.topPerformers.slice(0, 3).map((x) => x.displayName).join("、")}）表現突出，適合擔任小老師。`);
  if (!strengths.length) strengths.push(`班級已完成初步建置（平均每人 ${cm.avgBuildings} 棟知識城鎮建築）。`);

  if (cm.scoreBands.untested > 0) {
    weaknesses.push(`仍有 ${cm.scoreBands.untested} 位學生尚未開始練習。`);
    focus.push("優先協助未施測學生完成首次登入與前 3 局體驗");
  }
  if (cm.topWeakChars.length) {
    weaknesses.push(`全體高頻錯字熱點：${cm.topWeakChars.slice(0, 6).map((x) => `${x.ch}(${x.cnt})`).join("、")}。`);
    focus.push(`全班統一暖身：針對「${cm.topWeakChars.slice(0, 4).map((x) => x.ch).join("、")}」練習 3 分鐘`);
  }
  if (cm.avgIndependentRate !== null && cm.avgIndependentRate < 60) {
    weaknesses.push(`平均獨立完成率僅 ${cm.avgIndependentRate}%，部分學生過度依賴提示。`);
    focus.push("設定課堂小挑戰：前 3 回合少用提示可領額外獎勵金幣");
  }
  if (cm.inactive7DaysPlus > 0) {
    weaknesses.push(`共 ${cm.inactive7DaysPlus} 位學生超過 7 天未上線或無紀錄。`);
  }
  if (!weaknesses.length) weaknesses.push("班級各項指標均衡，可逐步開啟「雙語輪替」模式拉升英文輸入量。");
  if (!focus.length) focus.push("提升英文打字比重與知識城鎮高階建築解鎖率");

  return {
    overall_summary: `${cm.label}（共 ${cm.studentCount} 人，已練習 ${cm.practicedCount} 人）平均綜合分 ${cm.avgScore ?? "—"} 分、平均中打 ${cm.avgCpm} 字/分、平均正確率 ${cm.avgAccuracy ?? "—"}%，共有 ${cm.atRisk.length} 位需優先關懷。`,
    strengths,
    weaknesses,
    focus_areas: focus,
    action_plan: "建議下週課堂採三段式進行：(1) 3 分鐘全班錯字熱身、(2) 10 分鐘分組實戰（前段班挑戰英語港、待加強組穩固準確率）、(3) 2 分鐘檢視進度並寄出鼓勵信。",
    teacher_tips: [
      `A 區間（90 分+）${cm.scoreBands.high} 人、B 區間（80–89）${cm.scoreBands.mid} 人、待加強（<80）${cm.scoreBands.low} 人、未施測 ${cm.scoreBands.untested} 人。`,
      cm.atRisk.length ? `建議優先關注：${cm.atRisk.slice(0, 5).map((x) => `${x.displayName}(${x.riskFlags.join("/")})`).join("、")}。` : "目前無高風險預警學生。",
    ],
    grouping_suggestions: [
      `領航組（${cm.scoreBands.high} 人）：挑戰英語商業港與強制英文模式`,
      `穩健組（${cm.scoreBands.mid} 人）：提升獨立率至 75% 以上與穩定中打速度`,
      `關懷組（${cm.scoreBands.low + cm.scoreBands.untested} 人）：搭配小老師陪練，先穩固基礎與完成首輪體驗`,
    ],
  };
}

function finalizeAnalysis(parsed, fallback) {
  const pickArr = (val, fb) => {
    const clean = Array.isArray(val) ? val.map((x) => toTradZh(String(x || "").trim())).filter(Boolean).slice(0, 6) : [];
    return clean.length ? clean : fb;
  };
  return {
    overall_summary: toTradZh(String(parsed?.overall_summary || fallback.overall_summary).trim()),
    strengths: pickArr(parsed?.strengths, fallback.strengths),
    weaknesses: pickArr(parsed?.weaknesses, fallback.weaknesses),
    focus_areas: pickArr(parsed?.focus_areas, fallback.focus_areas),
    action_plan: toTradZh(String(parsed?.action_plan || fallback.action_plan).trim()),
    teacher_tips: pickArr(parsed?.teacher_tips, fallback.teacher_tips),
    grouping_suggestions: pickArr(parsed?.grouping_suggestions, fallback.grouping_suggestions),
  };
}

export default async function handler(req, res) {
  if (!isRtdbConfigured()) {
    return res.status(200).json({ ok: false, error: "FIREBASE_NOT_CONFIGURED" });
  }
  const staff = await getVerifiedStaffContext(req);
  if (!staff.ok) {
    return res.status(staff.status || 403).json({ ok: false, error: staff.error || "權限不足" });
  }

  try {
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "private, no-store");
      const url = new URL(req.url || "/", "http://127.0.0.1");
      if (url.searchParams.get("index") === "1") {
        const idx = (await rtdbGet("reports_index", {})) || {};
        const allowed = {};
        if (staff.role === "admin") {
          for (const [k, v] of Object.entries(idx)) {
            if (v && typeof v === "object") allowed[k] = v;
          }
        } else {
          const allMap = (await rtdbGet("players", {})) || {};
          for (const [k, v] of Object.entries(idx)) {
            if (!v || typeof v !== "object") continue;
            if (k.startsWith("cls_")) {
              const isOwnAll = k === `cls_T_${staff.uid}`;
              const cls = normalizeClassCode(k.slice(4));
              if (isOwnAll || staff.assignedClasses.includes(cls)) allowed[k] = v;
            } else if (k.startsWith("stu_")) {
              const sUid = k.slice(4);
              const target = allMap[sUid];
              if (target && canStaffManagePlayer(staff, target)) allowed[k] = v;
            }
          }
        }
        return res.status(200).json({ ok: true, index: allowed });
      }
      const key = sanitizeReportKey(url.searchParams.get("key") || "");
      if (!key) return res.status(400).json({ ok: false, error: "缺少報告 key" });
      if (staff.role === "teacher") {
        if (key.startsWith("cls_")) {
          const isOwnAll = key === `cls_T_${staff.uid}`;
          const cls = normalizeClassCode(key.slice(4));
          if (!isOwnAll && !staff.assignedClasses.includes(cls)) {
            return res.status(403).json({ ok: false, error: "無權查看此班級報告" });
          }
        } else if (key.startsWith("stu_")) {
          const sUid = key.slice(4);
          if (!isValidUid(sUid)) return res.status(400).json({ ok: false, error: "無效學生編號" });
          const target = await rtdbGet(`players/${sUid}`, null);
          if (!target || !canStaffManagePlayer(staff, target)) {
            return res.status(403).json({ ok: false, error: "無權查看此學生報告" });
          }
        } else {
          return res.status(403).json({ ok: false, error: "無權查看此報告" });
        }
      }
      const cached = await rtdbGet(`reports/${key}`, null);
      if (cached && cached.updatedAt) {
        rtdbSet(`reports_index/${key}`, { updatedAt: cached.updatedAt, aiUsed: Boolean(cached.aiUsed) }).catch(() => {});
      }
      return res.status(200).json({ ok: true, report: cached });
    }

    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const scope = String(body.scope || "class");

    const allMap = (await rtdbGet("players", {})) || {};
    const approvedStudents = Object.values(allMap).filter((p) => (
      p && (p.role || "student") === "student" && p.status === "approved" && p.hideFromPublic !== true
    ));
    const allowedApproved = filterPlayersForStaff(staff, approvedStudents);

    const systemPrompt = [
      "你是台灣國小「紙雕小鎮：打字物語」的專業領域教學診斷教師，專精分析學生在各「領域／學科」與題型上的實際作答內容。",
      "【嚴格要求】",
      "1. 一律使用台灣繁體中文，語氣溫暖、具體、可執行，絕對不要編造未提供的題目或數據。",
      "2. **嚴禁分析或提及打字速度、CPM、WPM、連續登入天數，也嚴禁輸出任何英文程式欄位名稱**（打字統計已另列純數據區）。",
      "3. 請聚焦診斷：各領域／學科（國語文、英語文、數學、自然科學、健康與體育、社會與生活）的掌握差異、學生錯題反映的觀念盲點、作答表達品質（是否離題／過短／詞彙誤用）、提示依賴集中的題型，並給老師具體補強處方。",
      "請嚴格回傳單一 JSON 物件，欄位包含：",
      "- overall_summary: string (70~130字，聚焦作答內容與領域表現的總評)",
      "- domain_insights: string[] (2~5項，針對各領域／學科強弱的具體觀察)",
      "- concept_gaps: string[] (2~4項，從錯題／未通過作答歸納出的觀念盲點或迷思，可簡短引用作答例)",
      "- expression_quality: string[] (1~3項，觀察學生的語句完整度、扣題程度或英文表達品質)",
      "- hint_patterns: string[] (1~3項，觀察提示與參考答案依賴集中於哪些領域或題型)",
      "- focus_questions: string[] (2~4項，建議師生優先回顧或補強的題目類型／知識點)",
      "- action_plan: string (70~140字，下週具體的課堂／回家題目補強處方)",
      "- teacher_tips: string[] (2~3項，給老師的課堂提問與引導建議)",
    ].join("\n");

    if (scope === "student") {
      const uid = String(body.uid || "").trim();
      if (!uid || !isValidUid(uid)) return res.status(400).json({ ok: false, error: "無效的學生 uid" });
      const target = allMap[uid];
      if (!target || (target.role && target.role !== "student")) {
        return res.status(400).json({ ok: false, error: "僅能針對學生帳號產生適性化分析報告" });
      }
      if (!canStaffManagePlayer(staff, target)) {
        return res.status(403).json({ ok: false, error: "無權分析此學生" });
      }
      const clsPeers = allowedApproved.filter((p) => normalizeClassCode(p.className) === normalizeClassCode(target.className));
      const metrics = buildStudentMetrics(target, clsPeers.length ? clsPeers : [target]);
      const qaStats = buildStudentQaStats(target);
      const label = `${metrics.displayName}${metrics.className ? `（${metrics.className}）` : ""}`;
      const reportKey = sanitizeReportKey(`stu_${uid}`);

      // 彙整小鎮劇場創作與修辭句型使用統計（轉譯為全中文鍵名，僅於有作答診斷時抓取以免徒增 RTDB 負載）
      let theaterStats = null;
      let theaterZhPayload = null;
      if (qaStats.hasQaData) {
        try {
          const allScripts = await rtdbGet("theater/scripts", {});
          const mine = Object.values(allScripts || {}).filter((s) => s && s.authorUid === uid && s.status !== "hidden");
          if (mine.length) {
            const rhetoricCounts = {};
            const rhetoricZh = {};
            let sumTier = 0;
            let origStars = 0;
            for (const s of mine) {
              sumTier += Math.max(1, Math.min(3, Number(s.avgTier || 1)));
              origStars += Math.max(0, Number(s.originalStars || 0));
              for (const [k, v] of Object.entries(s.rhetoricCounts || {})) {
                const n = Math.max(0, Number(v || 0));
                rhetoricCounts[k] = (rhetoricCounts[k] || 0) + n;
                const def = THEATER_RHETORIC.find((x) => x.id === k);
                const zhName = def ? def.name : k;
                rhetoricZh[zhName] = (rhetoricZh[zhName] || 0) + n;
              }
            }
            const avgTier = Number((sumTier / mine.length).toFixed(2));
            theaterStats = {
              scriptCount: mine.length,
              publishedCount: mine.filter((s) => s.status === "published").length,
              featuredCount: mine.filter((s) => s.featured).length,
              avgTier,
              originalStars: origStars,
              rhetoricCounts,
            };
            theaterZhPayload = {
              劇本總數: theaterStats.scriptCount,
              公演劇本數: theaterStats.publishedCount,
              老師精選數: theaterStats.featuredCount,
              平均演出等級: avgTier,
              原創靈感星總數: origStars,
              已使用修辭與句型統計: rhetoricZh,
            };
          }
        } catch {}
      }

      // 純打字數據不送 AI：只有累積題目作答明細時才調用 AI 進行作答與領域診斷
      let aiUsed = false;
      let provider = "stats_only";
      let analysis = null;
      if (qaStats.hasQaData) {
        const zhPayload = buildZhQaPromptData(qaStats, label, false);
        if (theaterZhPayload) zhPayload.小鎮劇場寫作統計 = theaterZhPayload;
        const fb = buildQaFallback(qaStats, label, false);
        const userPrompt = `請針對以下學生的「各領域／學科作答紀錄與錯題樣本（若含小鎮劇場寫作統計則一併補充寫作修辭表現）」進行教學診斷分析：\n${JSON.stringify(zhPayload)}`;
        const llm = await callLlmJson(systemPrompt, userPrompt);
        aiUsed = llm.ok;
        provider = llm.provider;
        analysis = finalizeQaAnalysis(llm.ok ? llm.data : null, fb);
      }

      const report = {
        key: reportKey,
        reportType: "qa_v2",
        scope: "student",
        targetUid: uid,
        label,
        updatedAt: new Date().toISOString(),
        aiUsed,
        provider,
        noQaData: !qaStats.hasQaData,
        metrics,
        qaStats,
        theaterStats,
        analysis,
      };
      await rtdbSet(`reports/${reportKey}`, report).catch(() => {});
      await rtdbSet(`reports_index/${reportKey}`, { updatedAt: report.updatedAt, aiUsed: report.aiUsed, hasQa: qaStats.hasQaData }).catch(() => {});
      return res.status(200).json({ ok: true, report });
    }

    const rawCls = String(body.className || "ALL").trim();
    const normCls = normalizeClassCode(rawCls);
    if (normCls !== "ALL" && staff.role === "teacher" && !staff.assignedClasses.includes(normCls)) {
      return res.status(403).json({ ok: false, error: "無權分析此班級" });
    }
    const pool = normCls === "ALL"
      ? allowedApproved
      : allowedApproved.filter((p) => normalizeClassCode(p.className) === normCls);
    if (!pool.length) {
      return res.status(400).json({ ok: false, error: "此範圍目前沒有已核准且公開的學生資料" });
    }
    const label = normCls === "ALL"
      ? (staff.role === "teacher" ? `${staff.displayName} 所管學生總覽` : "全校學生總覽")
      : `${normCls} 班`;
    const metrics = buildClassMetrics(pool, label);
    const qaStats = buildClassQaStats(pool);
    const reportKey = sanitizeReportKey(normCls === "ALL"
      ? (staff.role === "teacher" ? `cls_T_${staff.uid}` : "cls_ALL")
      : `cls_${normCls}`);

    let aiUsed = false;
    let provider = "stats_only";
    let analysis = null;
    if (qaStats.hasQaData) {
      const zhPayload = buildZhQaPromptData(qaStats, label, true);
      const fb = buildQaFallback(qaStats, label, true);
      const userPrompt = `請針對以下班級的「各領域／學科作答統計與匿名錯題樣本」進行教學診斷分析：\n${JSON.stringify(zhPayload)}`;
      const llm = await callLlmJson(systemPrompt, userPrompt);
      aiUsed = llm.ok;
      provider = llm.provider;
      analysis = finalizeQaAnalysis(llm.ok ? llm.data : null, fb);
    }

    const report = {
      key: reportKey,
      reportType: "qa_v2",
      scope: "class",
      className: normCls,
      label,
      updatedAt: new Date().toISOString(),
      aiUsed,
      provider,
      noQaData: !qaStats.hasQaData,
      metrics,
      qaStats,
      analysis,
    };
    await rtdbSet(`reports/${reportKey}`, report).catch(() => {});
    await rtdbSet(`reports_index/${reportKey}`, { updatedAt: report.updatedAt, aiUsed: report.aiUsed, hasQa: qaStats.hasQaData }).catch(() => {});
    return res.status(200).json({ ok: true, report });
  } catch (err) {
    console.error("[api/admin-ai-report]", err);
    return res.status(500).json({ ok: false, error: "AI 報告產生失敗，請稍後再試" });
  }
}
