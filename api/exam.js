// /api/exam — 班級／年段強制測驗模式 API
// - 學生登入時呼叫 GET ?action=check（絕不回傳標準答案與解析！）
// - 學生送出後由伺服器統一批改、寫入 exam_submissions 與學生 answerLog / domainStats / topicStats
// - 管理員／教師可建立、匯入 JSON、啟用／關閉、查看成績與開放重考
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

const EXAMS_PATH = "typing_town/exams";
const SUBS_PATH = "typing_town/exam_submissions";
const PLAYERS_PATH = "typing_town/players";

function resolveGradeFromClass(cls) {
  const s = String(cls || "").trim();
  const m = s.match(/^([3-6])\d{2}/) || s.match(/^([3-6])\s*年/);
  return m ? Number(m[1]) : 0;
}

function normalizeAnswer(raw, lang = "zh") {
  let s = String(raw ?? "")
    .trim()
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/．/g, ".")
    .replace(/：/g, ":")
    .replace(/／/g, "/")
    .replace(/[－—]/g, "-")
    .replace(/[\s　,?!，。？！、；;「」『』（）()~～'"]/g, "")
    .replace(/\.+$/g, "");
  return lang === "en" ? s.toLowerCase() : s.toLowerCase();
}

function isAnswerMatch(userRaw, targetRaw, domain = "") {
  const lang = domain === "en_lang" ? "en" : "zh";
  const u = normalizeAnswer(userRaw, lang);
  const t = normalizeAnswer(targetRaw, lang);
  if (!u || !t) return false;
  if (u === t) return true;
  if (domain === "math") {
    const stripUnit = (v) => v.replace(/(公分|公尺|平方公分|平方公尺|立方公分|公斤|公克|元|人|棵|顆|隻|條|度|秒|分|小時|天|倍|張|塊|階|圈|題|折|%|％)$/g, "");
    const u2 = stripUnit(u);
    const t2 = stripUnit(t);
    if (u2 && u2 === t2) return true;
    const un = Number(u2);
    const tn = Number(t2);
    if (Number.isFinite(un) && Number.isFinite(tn) && un === tn) return true;
  }
  return false;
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
  const q = String(raw.q || raw.question || "").trim().slice(0, 400);
  const answer = String(raw.answer ?? raw.ans ?? "").trim().slice(0, 120);
  if (!q || !answer) return null;
  const rawOptions = Array.isArray(raw.options)
    ? raw.options.map((x) => String(x ?? "").trim().slice(0, 100)).filter(Boolean).slice(0, 6)
    : [];
  const type = (raw.type === "choice" || (raw.type !== "short" && rawOptions.length >= 2)) ? "choice" : "short";
  if (type === "choice" && rawOptions.length < 2) return null;
  const id = String(raw.id || `q${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || `q${idx + 1}`;
  return {
    id,
    type,
    domain: sanitizeDomain(raw.domain || raw.subject, fallbackDomain),
    q,
    options: type === "choice" ? rawOptions : [],
    answer,
    knowledge: String(raw.knowledge || raw.explanation || "").trim().slice(0, 260),
  };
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
    if (!clean) return { error: `第 ${i + 1} 題格式不完整（需包含 q 與 answer；選擇題需至少 2 個 options）` };
    questions.push(clean);
  }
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

  if (staff && !staff.isAdmin) {
    // 教師僅可指派自己負責的班級
    const allowed = new Set((staff.assignedClasses || []).map(normalizeClassCode).filter(Boolean));
    targetClasses = targetClasses.filter((c) => allowed.has(c));
    if (targetType !== "class" || !targetClasses.length) {
      return { error: "教師帳號僅能針對自己負責的班級建立測驗" };
    }
  } else {
    if (targetType === "grade" && !targetGrades.length) return { error: "請至少勾選 1 個年段" };
    if (targetType === "class" && !targetClasses.length) return { error: "請至少指定 1 個班級" };
  }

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
      active: Boolean(raw?.active),
      createdBy: staff?.username || "admin",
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
  if (!staff) return false;
  if (staff.isAdmin) return true;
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
    questionCount: Array.isArray(exam.questions) ? exam.questions.length : 0,
    questions: (exam.questions || []).map((q) => ({
      id: q.id,
      type: q.type,
      domain: q.domain || exam.domain || "life",
      q: q.q,
      options: q.type === "choice" ? (q.options || []) : [],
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

      // 1) Student check: return first active matching unsubmitted exam (no answers!)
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

      // Staff endpoints below
      const staff = await getVerifiedStaffContext(req);
      if (!staff) return res.status(401).json({ ok: false, error: "需要教師或管理員權限" });

      if (action === "list") {
        const [examsObj, subsObj, playersObj] = await Promise.all([
          rtdbGet(EXAMS_PATH),
          rtdbGet(SUBS_PATH),
          rtdbGet(PLAYERS_PATH),
        ]);
        const classSet = new Set();
        const players = Object.values(playersObj || {});
        for (const p of players) {
          if (p?.role === "student" && p?.status === "approved" && p?.className) {
            const nc = normalizeClassCode(p.className);
            if (nc && (staff.isAdmin || (staff.assignedClasses || []).includes(nc))) classSet.add(nc);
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
          staffRole: staff.isAdmin ? "admin" : "teacher",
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

    // Student submit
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
      const results = [];
      let correct = 0;
      const attemptTarget = {
        answerLog: Array.isArray(student.answerLog) ? [...student.answerLog] : [],
        topicStats: student.topicStats && typeof student.topicStats === "object" ? JSON.parse(JSON.stringify(student.topicStats)) : {},
        domainStats: student.domainStats && typeof student.domainStats === "object" ? JSON.parse(JSON.stringify(student.domainStats)) : {},
      };

      for (const q of exam.questions) {
        const userAns = String(rawAnswers[q.id] ?? "").trim().slice(0, 120);
        const dom = sanitizeDomain(q.domain, exam.domain || "life");
        const ok = isAnswerMatch(userAns, q.answer, dom);
        if (ok) correct++;
        results.push({
          id: q.id,
          q: q.q,
          a: userAns,
          r: q.answer,
          ok: ok ? 1 : 0,
          dom,
          knowledge: q.knowledge || "",
        });
        appendEduAttemptToProfile(attemptTarget, {
          landmarkKey: "exam",
          domainKey: dom,
          kind: "exam",
          lang: dom === "en_lang" ? "en" : "zh",
          question: q.q,
          studentAns: userAns,
          refAns: q.answer,
          knowledge: q.knowledge || "",
          passed: ok,
          hintLevel: 0,
          feedback: ok ? "" : (q.knowledge || ""),
        });
      }

      const total = exam.questions.length;
      const score = Math.round((correct / Math.max(1, total)) * 100);
      const xpGain = 10 + correct * 3;
      const subDoc = {
        uid: sess.uid,
        displayName: String(student.displayName || student.nickname || "同學"),
        className: normalizeClassCode(student.className || ""),
        seatNo: String(student.seatNo || ""),
        examId: exam.id,
        examTitle: exam.title,
        submittedAt: Date.now(),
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
        results,
        answerLog: attemptTarget.answerLog,
        topicStats: attemptTarget.topicStats,
        domainStats: attemptTarget.domainStats,
      });
    }

    // Staff actions below
    const staff = await getVerifiedStaffContext(req);
    if (!staff) return res.status(401).json({ ok: false, error: "需要教師或管理員權限" });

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
