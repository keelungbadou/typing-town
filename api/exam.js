// /api/exam — 班級／年段強制測驗模式 API（支援 6 種題型＋限時倒數）
// 支援題型：choice（選擇）、tf（是非）、fill（填空）、short（問答）、typing_zh（中打測驗）、typing_en（英打測驗）
// - 學生 GET ?action=check 絕不回傳標準答案／關鍵字／解析
// - 交卷時由伺服器統一批改並寫入 exam_submissions 及學生 answerLog / domainStats / topicStats
import crypto from "node:crypto";
import {
  getSession,
  isRtdbConfigured,
  rtdbGet,
  rtdbSet,
} from "./_firebase.js";
import {
  getVerifiedStaffContext,
  normalizeClassCode,
} from "./_rbac.js";
import {
  EDU_DOMAINS,
  appendEduAttemptToProfile,
} from "../js/edu_domains.js";

// Note: rtdbGet / rtdbSet automatically prefix "typing_town/"!
const EXAMS_PATH = "exams";
const SUBS_PATH = "exam_submissions";
const PLAYERS_PATH = "players";

const VALID_TYPES = new Set(["choice", "tf", "fill", "short", "typing_zh", "typing_en"]);

function resolveGradeFromClass(cls) {
  const s = String(cls || "").trim();
  const m = s.match(/^([3-6])\d{2}/) || s.match(/^([3-6])\s*年/);
  return m ? Number(m[1]) : 0;
}

function normalizeAnswer(raw, lang = "zh") {
  const s = String(raw ?? "")
    .trim()
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/．/g, ".")
    .replace(/：/g, ":")
    .replace(/／/g, "/")
    .replace(/[－—]/g, "-")
    .replace(/[\s　,?!，。？！、；;「」『』（）()~～'"]/g, "")
    .replace(/\.+$/g, "");
  return s.toLowerCase();
}

function computeTypingAccuracy(targetRaw, userRaw, isEn = false) {
  const t = normalizeAnswer(targetRaw, isEn ? "en" : "zh");
  const u = normalizeAnswer(userRaw, isEn ? "en" : "zh");
  if (!t) return 100;
  if (!u) return 0;
  if (u === t) return 100;
  // Levenshtein distance for fair kid-friendly accuracy %
  const m = t.length;
  const n = u.length;
  const prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = prev[j];
      const cost = t[i - 1] === u[j - 1] ? 0 : 1;
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + cost);
      diag = tmp;
    }
  }
  const dist = prev[n];
  return Math.max(0, Math.round((1 - dist / Math.max(m, n, 1)) * 100));
}

function normalizeTfVal(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (["是", "對", "正確", "○", "o", "true", "t", "yes", "y", "1"].includes(s)) return "是";
  if (["否", "錯", "錯誤", "×", "x", "false", "f", "no", "n", "0"].includes(s)) return "否";
  return s;
}

function gradeQuestion(q, userAnsRaw, meta = {}) {
  const userAns = String(userAnsRaw ?? "").trim().slice(0, 400);
  const type = VALID_TYPES.has(q.type) ? q.type : "short";
  const dom = sanitizeDomain(q.domain, "life");

  if (type === "tf") {
    const ok = Boolean(userAns) && normalizeTfVal(userAns) === normalizeTfVal(q.answer);
    return { ok, scorePct: ok ? 100 : 0, displayRef: normalizeTfVal(q.answer) || q.answer };
  }

  if (type === "choice") {
    const ok = normalizeAnswer(userAns, dom === "en_lang" ? "en" : "zh") === normalizeAnswer(q.answer, dom === "en_lang" ? "en" : "zh");
    return { ok, scorePct: ok ? 100 : 0, displayRef: q.answer };
  }

  if (type === "typing_zh" || type === "typing_en") {
    const isEn = type === "typing_en";
    const target = String(q.sentence || q.answer || "").trim();
    const acc = computeTypingAccuracy(target, userAns, isEn);
    const minAcc = Math.max(50, Math.min(100, Number(q.minAcc) || 85));
    const sec = Math.max(1, Number(meta?.elapsedSec) || 0);
    let speed = 0;
    if (sec > 0 && userAns.length > 0) {
      speed = isEn
        ? Math.round((userAns.replace(/\s+/g, " ").trim().split(/\s+/).length / sec) * 60)
        : Math.round((userAns.replace(/\s+/g, "").length / sec) * 60);
    }
    const ok = acc >= minAcc;
    return {
      ok,
      scorePct: acc,
      accuracy: acc,
      speed,
      speedUnit: isEn ? "WPM" : "字/分",
      displayRef: target,
    };
  }

  if (type === "fill") {
    const accepted = Array.isArray(q.accept) && q.accept.length
      ? [q.answer, ...q.accept]
      : String(q.answer || "").split(/\s*[/|｜]\s*/).filter(Boolean);
    const lang = dom === "en_lang" ? "en" : "zh";
    const uNorm = normalizeAnswer(userAns, lang);
    const matched = accepted.some((cand) => {
      const cNorm = normalizeAnswer(cand, lang);
      if (!cNorm) return false;
      if (uNorm === cNorm) return true;
      if (dom === "math") {
        const stripUnit = (v) => v.replace(/(公分|公尺|平方公分|平方公尺|立方公分|公斤|公克|元|人|棵|顆|隻|條|度|秒|分|小時|天|倍|張|塊|階|圈|題|折|%|％)$/g, "");
        const u2 = stripUnit(uNorm);
        const c2 = stripUnit(cNorm);
        if (u2 && u2 === c2) return true;
        if (Number.isFinite(Number(u2)) && Number.isFinite(Number(c2)) && u2 !== "" && c2 !== "" && Number(u2) === Number(c2)) return true;
      }
      return false;
    });
    return { ok: matched, scorePct: matched ? 100 : 0, displayRef: q.answer };
  }

  // short (問答題): exact match OR keyword hit
  const lang = dom === "en_lang" ? "en" : "zh";
  const uNorm = normalizeAnswer(userAns, lang);
  const tNorm = normalizeAnswer(q.answer, lang);
  if (tNorm && (uNorm === tNorm || (tNorm.length >= 2 && uNorm.includes(tNorm)))) {
    return { ok: true, scorePct: 100, displayRef: q.answer };
  }
  const kws = Array.isArray(q.keywords) ? q.keywords.map((k) => normalizeAnswer(k, lang)).filter(Boolean) : [];
  if (kws.length) {
    const hitCount = kws.filter((kw) => uNorm.includes(kw)).length;
    const minHits = Math.max(1, Math.min(kws.length, Number(q.minKeywords) || 1));
    if (hitCount >= minHits) {
      const pct = Math.min(100, Math.round((hitCount / kws.length) * 100));
      return { ok: true, scorePct: Math.max(80, pct), displayRef: q.answer };
    }
  }
  return { ok: false, scorePct: 0, displayRef: q.answer };
}

function sanitizeDomain(raw, fallback = "life") {
  const k = String(raw || "").trim().toLowerCase();
  const map = {
    zh: "zh_lang", chinese: "zh_lang", "國語": "zh_lang", "國文": "zh_lang", "國語文": "zh_lang",
    en: "en_lang", english: "en_lang", "英語": "en_lang", "英文": "en_lang", "英語文": "en_lang",
    math: "math", "數學": "math",
    science: "science", "自然": "science", "自然科學": "science",
    health: "health", "健康": "health", "健體": "health", "健康與體育": "health",
    social: "social", "社會": "social", "社會與生活": "social",
    life: "life", "綜合": "life", "綜合生活": "life",
  };
  if (EDU_DOMAINS[k]) return k;
  if (map[k]) return map[k];
  return EDU_DOMAINS[fallback] ? fallback : "life";
}

function sanitizeQuestion(raw, idx, fallbackDomain) {
  if (!raw || typeof raw !== "object") return null;
  const rawType = String(raw.type || "").trim().toLowerCase();
  const rawOptions = Array.isArray(raw.options)
    ? raw.options.map((x) => String(x ?? "").trim().slice(0, 120)).filter(Boolean).slice(0, 6)
    : [];

  let type = "short";
  if (["choice", "mcq", "single"].includes(rawType)) type = "choice";
  else if (["tf", "boolean", "truefalse", "yesno", "ox"].includes(rawType)) type = "tf";
  else if (["fill", "blank", "cloze"].includes(rawType)) type = "fill";
  else if (["typing_zh", "typing-zh", "zh_typing"].includes(rawType)) type = "typing_zh";
  else if (["typing_en", "typing-en", "en_typing"].includes(rawType)) type = "typing_en";
  else if (["short", "essay", "qa", "open"].includes(rawType)) type = "short";
  else if (rawOptions.length >= 2) type = "choice";

  const q = String(raw.q || raw.question || (type.startsWith("typing_") ? "請照著下方文字正確打出：" : "")).trim().slice(0, 400);
  const sentence = type.startsWith("typing_")
    ? String(raw.sentence || raw.answer || raw.text || "").trim().slice(0, 240)
    : "";
  let answer = type.startsWith("typing_")
    ? sentence
    : String(raw.answer ?? raw.ans ?? "").trim().slice(0, 200);
  if (type === "tf") {
    answer = normalizeTfVal(answer);
    if (answer !== "是" && answer !== "否") return null;
  }
  if (!q || !answer) return null;
  if (type === "choice" && rawOptions.length < 2) return null;

  const id = String(raw.id || `q${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || `q${idx + 1}`;
  const fallbackDom = type === "typing_en" ? "en_lang" : (type === "typing_zh" ? "zh_lang" : fallbackDomain);
  const item = {
    id,
    type,
    domain: sanitizeDomain(raw.domain || raw.subject, fallbackDom),
    q,
    options: type === "choice" ? rawOptions : [],
    answer,
    knowledge: String(raw.knowledge || raw.explanation || "").trim().slice(0, 260),
  };
  if (type.startsWith("typing_")) {
    item.sentence = sentence;
    item.minAcc = Math.max(50, Math.min(100, Math.round(Number(raw.minAcc) || 85)));
  }
  if (type === "short" && Array.isArray(raw.keywords)) {
    item.keywords = raw.keywords.map((k) => String(k || "").trim().slice(0, 40)).filter(Boolean).slice(0, 10);
    if (raw.minKeywords) item.minKeywords = Math.max(1, Math.min(item.keywords.length, Math.round(Number(raw.minKeywords) || 1)));
  }
  if (type === "fill" && Array.isArray(raw.accept)) {
    item.accept = raw.accept.map((k) => String(k || "").trim().slice(0, 80)).filter(Boolean).slice(0, 8);
  }
  return item;
}

function sanitizeExamPayload(raw, staff) {
  const title = String(raw?.title || "").trim().slice(0, 80);
  if (!title) return { error: "請填寫測驗名稱（title）" };
  const domain = sanitizeDomain(raw?.domain || raw?.subject, "life");
  const rawQs = Array.isArray(raw?.questions) ? raw.questions : [];
  if (!rawQs.length) return { error: "測驗至少需要 1 題（questions）" };
  if (rawQs.length > 60) return { error: "單份測驗上限為 60 題" };
  const questions = [];
  for (let i = 0; i < rawQs.length; i++) {
    const clean = sanitizeQuestion(rawQs[i], i, domain);
    if (!clean) {
      return { error: `第 ${i + 1} 題格式不完整（選擇題需 options；是非題 answer 請填「是」或「否」；打字題需 sentence 或 answer）` };
    }
    questions.push(clean);
  }

  const isAdmin = staff?.role === "admin";
  const targetType = ["all", "grade", "class"].includes(raw?.targetType) ? raw.targetType : "class";
  const targetGrades = [...new Set(
    (Array.isArray(raw?.targetGrades) ? raw.targetGrades : [])
      .map((g) => Number(g))
      .filter((g) => [3, 4, 5, 6].includes(g))
  )].sort((a, b) => a - b);
  let targetClasses = [...new Set(
    (Array.isArray(raw?.targetClasses) ? raw.targetClasses : [])
      .map((c) => normalizeClassCode(c))
      .filter(Boolean)
  )].slice(0, 40);

  if (!isAdmin) {
    const allowed = new Set((staff.assignedClasses || []).map(normalizeClassCode).filter(Boolean));
    targetClasses = targetClasses.filter((c) => allowed.has(c));
    if (targetType !== "class" || !targetClasses.length) {
      return { error: "教師帳號僅能針對自己負責的班級建立測驗" };
    }
  } else {
    if (targetType === "grade" && !targetGrades.length) return { error: "請至少勾選 1 個年段" };
    if (targetType === "class" && !targetClasses.length) return { error: "請至少指定 1 個班級" };
  }

  const timeLimitMin = Math.max(0, Math.min(120, Math.round(Number(raw?.timeLimitMin) || 0)));
  const now = Date.now();
  const id = String(raw?.id || `exam_${now}_${crypto.randomBytes(3).toString("hex")}`)
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 48);

  return {
    exam: {
      id,
      title,
      subject: String(raw?.subject || domain).slice(0, 24),
      domain,
      description: String(raw?.description || "請仔細閱讀每一題，全部作答完成並送出後即可進入小鎮自由遊玩！").trim().slice(0, 200),
      targetType,
      targetGrades: targetType === "grade" ? targetGrades : [],
      targetClasses: targetType === "class" ? targetClasses : [],
      timeLimitMin,
      active: Boolean(raw?.active),
      createdBy: staff?.displayName || staff?.uid || "admin",
      createdAt: Number(raw?.createdAt) || now,
      updatedAt: now,
      questions,
    },
  };
}

function examMatchesStudent(exam, student) {
  if (!exam || !exam.active || !student) return false;
  if (exam.targetType === "all") return true;
  const cls = normalizeClassCode(student.className);
  const g = resolveGradeFromClass(cls);
  if (exam.targetType === "grade") {
    return g > 0 && Array.isArray(exam.targetGrades) && exam.targetGrades.includes(g);
  }
  if (exam.targetType === "class") {
    return Boolean(cls) && Array.isArray(exam.targetClasses) && exam.targetClasses.map(normalizeClassCode).includes(cls);
  }
  return false;
}

function staffCanAccessExam(exam, staff) {
  if (!staff?.ok) return false;
  if (staff.role === "admin") return true;
  if (!exam || exam.targetType !== "class") return false;
  const allowed = new Set((staff.assignedClasses || []).map(normalizeClassCode).filter(Boolean));
  return (exam.targetClasses || []).some((c) => allowed.has(normalizeClassCode(c)));
}

function stripExamAnswers(exam) {
  return {
    id: exam.id,
    title: exam.title,
    subject: exam.subject || exam.domain || "life",
    domain: exam.domain || "life",
    description: exam.description || "",
    timeLimitMin: Math.max(0, Number(exam.timeLimitMin) || 0),
    questionCount: Array.isArray(exam.questions) ? exam.questions.length : 0,
    questions: (exam.questions || []).map((q) => ({
      id: q.id,
      type: q.type,
      domain: q.domain || exam.domain || "life",
      q: q.q,
      options: q.type === "choice" ? (q.options || []) : [],
      sentence: q.type?.startsWith("typing_") ? (q.sentence || q.answer || "") : undefined,
      minAcc: q.type?.startsWith("typing_") ? (q.minAcc || 85) : undefined,
    })),
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!isRtdbConfigured()) {
    return res.status(503).json({ ok: false, error: "FIREBASE_NOT_CONFIGURED" });
  }

  try {
    if (req.method === "GET") {
      const action = String(req.query?.action || "check");

      if (action === "check") {
        const sess = getSession(req);
        if (!sess?.uid) return res.status(200).json({ ok: true, activeExam: null });
        const student = await rtdbGet(`${PLAYERS_PATH}/${sess.uid}`);
        if (!student || student.role !== "student" || student.status !== "approved") {
          return res.status(200).json({ ok: true, activeExam: null });
        }
        const examsObj = (await rtdbGet(EXAMS_PATH)) || {};
        const exams = Object.values(examsObj)
          .filter((ex) => examMatchesStudent(ex, student))
          .sort((a, b) => Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0));
        if (!exams.length) return res.status(200).json({ ok: true, activeExam: null });
        for (const ex of exams) {
          const existingSub = await rtdbGet(`${SUBS_PATH}/${ex.id}/${sess.uid}`);
          if (!existingSub) {
            return res.status(200).json({ ok: true, activeExam: stripExamAnswers(ex) });
          }
        }
        return res.status(200).json({ ok: true, activeExam: null });
      }

      const staff = await getVerifiedStaffContext(req);
      if (!staff?.ok) {
        return res.status(staff?.status || 401).json({ ok: false, error: staff?.error || "需要教師或管理員權限" });
      }
      const isAdmin = staff.role === "admin";

      if (action === "list") {
        const [examsObj, subsObj, playersObj] = await Promise.all([
          rtdbGet(EXAMS_PATH),
          rtdbGet(SUBS_PATH),
          rtdbGet(PLAYERS_PATH),
        ]);
        const classSet = new Set();
        const allowed = new Set((staff.assignedClasses || []).map(normalizeClassCode).filter(Boolean));
        if (!isAdmin) allowed.forEach((c) => classSet.add(c));
        for (const p of Object.values(playersObj || {})) {
          if (p?.role === "student" && p?.className) {
            const nc = normalizeClassCode(p.className);
            if (nc && (isAdmin || allowed.has(nc))) classSet.add(nc);
          }
        }
        const exams = Object.values(examsObj || {})
          .filter((ex) => staffCanAccessExam(ex, staff))
          .sort((a, b) => Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0))
          .map((ex) => {
            const exSubs = subsObj?.[ex.id] && typeof subsObj[ex.id] === "object" ? Object.values(subsObj[ex.id]) : [];
            const avgScore = exSubs.length
              ? Math.round(exSubs.reduce((acc, s) => acc + Number(s?.score || 0), 0) / exSubs.length)
              : null;
            return {
              ...ex,
              questionCount: Array.isArray(ex.questions) ? ex.questions.length : 0,
              submittedCount: exSubs.length,
              avgScore,
            };
          });
        return res.status(200).json({
          ok: true,
          staffRole: staff.role,
          exams,
          availableClasses: [...classSet].sort((a, b) => a.localeCompare(b, "zh-Hant", { numeric: true })),
        });
      }

      if (action === "results") {
        const examId = String(req.query?.examId || "").replace(/[^a-zA-Z0-9_-]/g, "");
        if (!examId) return res.status(400).json({ ok: false, error: "缺少 examId" });
        const exam = await rtdbGet(`${EXAMS_PATH}/${examId}`);
        if (!exam || !staffCanAccessExam(exam, staff)) {
          return res.status(404).json({ ok: false, error: "找不到此測驗或無權限" });
        }
        const subsObj = (await rtdbGet(`${SUBS_PATH}/${examId}`)) || {};
        const submissions = Object.values(subsObj)
          .filter((s) => s && typeof s === "object")
          .sort((a, b) => String(a.className || "").localeCompare(String(b.className || ""), "zh-Hant", { numeric: true })
            || (Number(a.seatNo || 999) - Number(b.seatNo || 999)));
        return res.status(200).json({ ok: true, exam, submissions });
      }

      return res.status(400).json({ ok: false, error: "未知查詢動作" });
    }

    if (req.method !== "POST") {
      return res.status(405).json({ ok: false, error: "Method not allowed" });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const action = String(body.action || "");

    if (action === "submit") {
      const sess = getSession(req);
      if (!sess?.uid) return res.status(401).json({ ok: false, error: "請先登入學生帳號" });
      const student = await rtdbGet(`${PLAYERS_PATH}/${sess.uid}`);
      if (!student || student.role !== "student" || student.status !== "approved") {
        return res.status(403).json({ ok: false, error: "僅限已核准學生送出測驗" });
      }
      const examId = String(body.examId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      if (!examId) return res.status(400).json({ ok: false, error: "缺少測驗編號" });
      const exam = await rtdbGet(`${EXAMS_PATH}/${examId}`);
      if (!exam || !Array.isArray(exam.questions) || !exam.questions.length) {
        return res.status(404).json({ ok: false, error: "測驗不存在或已下架" });
      }
      const existingSub = await rtdbGet(`${SUBS_PATH}/${examId}/${sess.uid}`);
      if (existingSub) {
        return res.status(200).json({
          ok: true,
          alreadySubmitted: true,
          score: existingSub.score,
          correct: existingSub.correct,
          total: existingSub.total,
          results: existingSub.answers || [],
        });
      }

      const rawAnswers = body.answers && typeof body.answers === "object" ? body.answers : {};
      const typingMeta = body.typingMeta && typeof body.typingMeta === "object" ? body.typingMeta : {};
      const timedOut = Boolean(body.timedOut);
      const elapsedSecTotal = Math.max(0, Math.round(Number(body.elapsedSec) || 0));
      const results = [];
      let correct = 0;
      let scoreSum = 0;
      const attemptTarget = {
        answerLog: Array.isArray(student.answerLog) ? [...student.answerLog] : [],
        topicStats: student.topicStats && typeof student.topicStats === "object" ? JSON.parse(JSON.stringify(student.topicStats)) : {},
        domainStats: student.domainStats && typeof student.domainStats === "object" ? JSON.parse(JSON.stringify(student.domainStats)) : {},
      };

      for (const q of exam.questions) {
        const userAns = String(rawAnswers[q.id] ?? "").trim().slice(0, 400);
        const dom = sanitizeDomain(q.domain, exam.domain || "life");
        const g = gradeQuestion(q, userAns, typingMeta[q.id] || {});
        if (g.ok) correct++;
        scoreSum += g.scorePct;
        const entry = {
          id: q.id,
          type: q.type,
          q: q.q,
          a: userAns,
          r: g.displayRef,
          ok: g.ok ? 1 : 0,
          dom,
          knowledge: q.knowledge || "",
        };
        if (q.type?.startsWith("typing_")) {
          entry.accuracy = g.accuracy;
          entry.speed = g.speed;
          entry.speedUnit = g.speedUnit;
        }
        results.push(entry);
        appendEduAttemptToProfile(attemptTarget, {
          landmarkKey: "exam",
          domainKey: dom,
          kind: "exam",
          lang: (dom === "en_lang" || q.type === "typing_en") ? "en" : "zh",
          question: q.type?.startsWith("typing_") ? `${q.q} ${q.sentence || ""}` : q.q,
          studentAns: userAns || (timedOut ? "（時間到未作答）" : ""),
          refAns: g.displayRef,
          knowledge: q.knowledge || (q.type?.startsWith("typing_") ? `正確率 ${g.accuracy}%・${g.speed} ${g.speedUnit}` : ""),
          passed: g.ok,
          hintLevel: 0,
          feedback: g.ok ? "" : (q.knowledge || ""),
        });
      }

      const total = exam.questions.length;
      const score = Math.round(scoreSum / Math.max(1, total));
      const xpGain = 10 + correct * 3;
      const subDoc = {
        uid: sess.uid,
        displayName: String(student.displayName || student.nickname || "同學"),
        className: normalizeClassCode(student.className || ""),
        seatNo: String(student.seatNo || ""),
        examId: exam.id,
        examTitle: exam.title,
        submittedAt: Date.now(),
        elapsedSec: elapsedSecTotal,
        timedOut,
        correct,
        total,
        score,
        answers: results,
      };

      await Promise.all([
        rtdbSet(`${SUBS_PATH}/${exam.id}/${sess.uid}`, subDoc),
        rtdbSet(`${PLAYERS_PATH}/${sess.uid}/answerLog`, attemptTarget.answerLog),
        rtdbSet(`${PLAYERS_PATH}/${sess.uid}/topicStats`, attemptTarget.topicStats),
        rtdbSet(`${PLAYERS_PATH}/${sess.uid}/domainStats`, attemptTarget.domainStats),
        rtdbSet(`${PLAYERS_PATH}/${sess.uid}/xp`, Math.max(0, Number(student.xp || 0)) + xpGain),
      ]);

      return res.status(200).json({
        ok: true,
        score,
        correct,
        total,
        xpGain,
        timedOut,
        results,
        answerLog: attemptTarget.answerLog,
        topicStats: attemptTarget.topicStats,
        domainStats: attemptTarget.domainStats,
      });
    }

    const staff = await getVerifiedStaffContext(req);
    if (!staff?.ok) {
      return res.status(staff?.status || 401).json({ ok: false, error: staff?.error || "需要教師或管理員權限" });
    }

    if (action === "save" || action === "import") {
      const existingId = body.exam?.id ? String(body.exam.id).replace(/[^a-zA-Z0-9_-]/g, "") : "";
      const existing = existingId ? await rtdbGet(`${EXAMS_PATH}/${existingId}`) : null;
      if (existing && !staffCanAccessExam(existing, staff)) {
        return res.status(403).json({ ok: false, error: "無權限編輯此測驗" });
      }
      const { exam, error } = sanitizeExamPayload(
        { ...(body.exam || {}), createdAt: existing?.createdAt },
        staff
      );
      if (error) return res.status(400).json({ ok: false, error });
      await rtdbSet(`${EXAMS_PATH}/${exam.id}`, exam);
      return res.status(200).json({ ok: true, exam });
    }

    if (action === "toggle") {
      const examId = String(body.examId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      const exam = await rtdbGet(`${EXAMS_PATH}/${examId}`);
      if (!exam || !staffCanAccessExam(exam, staff)) {
        return res.status(404).json({ ok: false, error: "找不到測驗或無權限" });
      }
      const nextActive = Boolean(body.active);
      await rtdbSet(`${EXAMS_PATH}/${examId}/active`, nextActive);
      await rtdbSet(`${EXAMS_PATH}/${examId}/updatedAt`, Date.now());
      return res.status(200).json({ ok: true, examId, active: nextActive });
    }

    if (action === "delete") {
      const examId = String(body.examId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      const exam = await rtdbGet(`${EXAMS_PATH}/${examId}`);
      if (!exam || !staffCanAccessExam(exam, staff)) {
        return res.status(404).json({ ok: false, error: "找不到測驗或無權限" });
      }
      await Promise.all([
        rtdbSet(`${EXAMS_PATH}/${examId}`, null),
        rtdbSet(`${SUBS_PATH}/${examId}`, null),
      ]);
      return res.status(200).json({ ok: true, examId });
    }

    if (action === "reset_submission") {
      const examId = String(body.examId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      const uid = String(body.uid || "").replace(/[^a-zA-Z0-9_-]/g, "");
      const exam = await rtdbGet(`${EXAMS_PATH}/${examId}`);
      if (!exam || !staffCanAccessExam(exam, staff)) {
        return res.status(404).json({ ok: false, error: "找不到測驗或無權限" });
      }
      await rtdbSet(`${SUBS_PATH}/${examId}/${uid}`, null);
      return res.status(200).json({ ok: true, examId, uid });
    }

    return res.status(400).json({ ok: false, error: "未知操作" });
  } catch (err) {
    console.error("[api/exam]", err);
    return res.status(500).json({ ok: false, error: err?.message || "SERVER_ERROR" });
  }
}
