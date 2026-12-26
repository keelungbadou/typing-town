// /api/admin-ai-report.js — 會考網風格 AI 適性化學習診斷報告（個人 & 班級）
// 主力：AGNES_API_KEYS（agnes-3.0-flash）｜備援：GEMINI_API_KEYS（gemini-flash-lite-latest）｜兩池皆無或失敗時使用數據驅動結構化備援
import { isRtdbConfigured, isValidUid, rtdbGet, rtdbSet } from "./_firebase.js";
import { canStaffManagePlayer, filterPlayersForStaff, getVerifiedStaffContext, normalizeClassCode } from "./_rbac.js";
import { computeClassTypingScore } from "../js/typing_engine.js";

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
      "你是台灣國小「紙雕小鎮：打字物語」的專業資訊科技與學習適性診斷教師，專精比照會考網學習歷程分析產出溫暖、精準、可執行的教學診斷報告。",
      "請一律使用台灣繁體中文，語氣鼓勵且務實，絕對不要編造未提供的數據。",
      "請嚴格回傳單一 JSON 物件，欄位包含：",
      "- overall_summary: string (80~140字綜合診斷總評)",
      "- strengths: string[] (2~4項具體優勢)",
      "- weaknesses: string[] (2~4項待加強問題與數據依據)",
      "- focus_areas: string[] (2~4項最優先補強焦點)",
      "- action_plan: string (下週具體練習處方，80~160字)",
      "- teacher_tips: string[] (2~3項給老師／家長的教學建議)",
      "- grouping_suggestions: string[] (2~3項分組或個別化引導建議)",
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
      const fb = buildStudentFallbackReport(metrics);
      const userPrompt = `請針對以下學生數據產生個人適性化打字與學習診斷報告：\n${JSON.stringify(metrics)}`;
      const llm = await callLlmJson(systemPrompt, userPrompt);
      const reportKey = sanitizeReportKey(`stu_${uid}`);
      const report = {
        key: reportKey,
        scope: "student",
        targetUid: uid,
        label: `${metrics.displayName}${metrics.className ? `（${metrics.className}）` : ""}`,
        updatedAt: new Date().toISOString(),
        aiUsed: llm.ok,
        provider: llm.provider,
        metrics,
        analysis: finalizeAnalysis(llm.ok ? llm.data : null, fb),
      };
      await rtdbSet(`reports/${reportKey}`, report).catch(() => {});
      await rtdbSet(`reports_index/${reportKey}`, { updatedAt: report.updatedAt, aiUsed: report.aiUsed }).catch(() => {});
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
    const fb = buildClassFallbackReport(metrics);
    const userPrompt = `請針對以下班級學習數據產生班級適性化分析與教學建議報告：\n${JSON.stringify(metrics)}`;
    const llm = await callLlmJson(systemPrompt, userPrompt);
    const reportKey = sanitizeReportKey(normCls === "ALL"
      ? (staff.role === "teacher" ? `cls_T_${staff.uid}` : "cls_ALL")
      : `cls_${normCls}`);
    const report = {
      key: reportKey,
      scope: "class",
      className: normCls,
      label,
      updatedAt: new Date().toISOString(),
      aiUsed: llm.ok,
      provider: llm.provider,
      metrics,
      analysis: finalizeAnalysis(llm.ok ? llm.data : null, fb),
    };
    await rtdbSet(`reports/${reportKey}`, report).catch(() => {});
    await rtdbSet(`reports_index/${reportKey}`, { updatedAt: report.updatedAt, aiUsed: report.aiUsed }).catch(() => {});
    return res.status(200).json({ ok: true, report });
  } catch (err) {
    console.error("[api/admin-ai-report]", err);
    return res.status(500).json({ ok: false, error: "AI 報告產生失敗，請稍後再試" });
  }
}
