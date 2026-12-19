import {
  generateBindCode,
  getSessionUser,
  getUserHistory,
  getUsersRegistry,
  mapWithConcurrency,
  readJsonBlob,
  saveUsersRegistry,
  writeJsonBlob,
} from "./_lib.js";

const PK_MATCHES_BLOB = "pk/matches.json";

function getTier(xp) {
  if (xp >= 20000) return { name: "王者", icon: "👑" };
  if (xp >= 12000) return { name: "宗師", icon: "⚔️" };
  if (xp >= 7000) return { name: "賢者", icon: "🔭" };
  if (xp >= 3500) return { name: "菁英", icon: "🚩" };
  if (xp >= 1500) return { name: "先鋒", icon: "✉️" };
  if (xp >= 500) return { name: "新星", icon: "🌟" };
  if (xp >= 150) return { name: "學徒", icon: "📘" };
  return { name: "平民", icon: "🌱" };
}

const ACH_AVATAR_ICONS = {
  first_q: "🌱", ten_q: "⚡", fifty_q: "🔥", q_200: "📘", q_500: "🏔️", q_1000: "🏛️", q_all: "🌌",
  combo_5: "🎯", combo_10: "👑", combo_25: "⚔️", combo_50: "🌩️", accuracy_master: "💎",
  boss_slayer: "🐉", boss_10: "🛡️", boss_30: "🔱", mistake_zero: "🧹",
  all_subj: "🌈", all_subj_200: "🧭", subj_master: "🎓",
  streak_7: "📅", streak_30: "🗓️", mock_3: "📝",
  lv5: "🏅", lv15: "🌟", lv30: "🏆",
  lab_1: "🔬", lab_10: "🧪", lab_all: "⚛️",
  pet_chinese: "🦝", pet_english: "🦉", pet_math: "🐕", pet_science: "🐱", pet_social: "🐢",
  pet_teacher_tsai: "👩‍🏫", pet_mentor_prince: "🤵", pet_mentor_goddess: "✨",
};

function calcLevel(xp) {
  let level = 1;
  let rem = xp || 0;
  let req = 100;
  while (rem >= req) {
    rem -= req;
    level++;
    req = 100 + (level - 1) * 40;
  }
  return level;
}

function getAdminUsername() {
  return (process.env.ADMIN_USERNAME || "admin").toLowerCase();
}

function ensureUserPkMeta(registry, session) {
  let dirty = false;
  const adminUser = getAdminUsername();
  if (session.username === adminUser) {
    if (!registry.adminPkCode) {
      registry.adminPkCode = generateBindCode();
      dirty = true;
    }
    if (!Array.isArray(registry.adminFriends)) {
      registry.adminFriends = [];
      dirty = true;
    }
    return {
      pkCode: registry.adminPkCode,
      friends: registry.adminFriends,
      dirty,
    };
  }
  const rec = registry.users[session.username];
  if (!rec) return { pkCode: null, friends: [], dirty: false };
  if (!rec.pkCode) {
    rec.pkCode = generateBindCode();
    dirty = true;
  }
  if (!Array.isArray(rec.friends)) {
    rec.friends = [];
    dirty = true;
  }
  return { pkCode: rec.pkCode, friends: rec.friends, dirty };
}

function getUserBasicInfo(registry, username) {
  const adminUser = getAdminUsername();
  if (username === adminUser) {
    return { username: adminUser, displayName: "系統管理員", role: "admin" };
  }
  const u = registry.users[username];
  if (!u) return null;
  return { username: u.username, displayName: u.displayName, role: u.role || "student" };
}

export default async function handler(req, res) {
  const session = getSessionUser(req);
  if (!session) {
    return res.status(401).json({ error: "未登入" });
  }

  try {
    const registry = await getUsersRegistry();
    const adminUsername = getAdminUsername();

    // POST actions: PK friend binding, PK match creation/submission, and mentor task completion
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const action = String(body.action || "");

      if (action === "bind_friend") {
        const code = String(body.pkCode || "").trim().toUpperCase();
        if (!code) return res.status(400).json({ error: "請輸入 6 碼好友／家長 PK 邀請碼" });

        const meMeta = ensureUserPkMeta(registry, session);
        if (code === meMeta.pkCode) {
          return res.status(400).json({ error: "不能輸入自己的邀請碼喔！" });
        }

        let targetUsername = null;
        let targetInfo = null;
        if (registry.adminPkCode && registry.adminPkCode === code) {
          targetUsername = adminUsername;
          targetInfo = { username: adminUsername, displayName: "系統管理員", role: "admin" };
          registry.adminFriends = registry.adminFriends || [];
          if (!registry.adminFriends.includes(session.username)) registry.adminFriends.push(session.username);
        } else {
          const found = Object.values(registry.users).find(
            u => u.status === "approved" && u.pkCode === code
          );
          if (!found) {
            return res.status(404).json({ error: "找不到對應的 PK 邀請碼，請向好友或家長確認 6 碼代碼" });
          }
          targetUsername = found.username;
          targetInfo = { username: found.username, displayName: found.displayName, role: found.role || "student" };
          found.friends = found.friends || [];
          if (!found.friends.includes(session.username)) found.friends.push(session.username);
        }

        if (!meMeta.friends.includes(targetUsername)) {
          meMeta.friends.push(targetUsername);
        }
        await saveUsersRegistry(registry);

        const roleLabel = targetInfo.role === "parent" ? "家長" : targetInfo.role === "teacher" ? "老師" : "好友";
        return res.status(200).json({
          ok: true,
          message: `已成功與 ${targetInfo.displayName}（${roleLabel}）完成 PK 綁定！`,
        });
      }

      if (action === "unbind_friend") {
        const target = String(body.friendUsername || "").trim().toLowerCase();
        const meMeta = ensureUserPkMeta(registry, session);
        if (session.username === adminUsername) {
          registry.adminFriends = (registry.adminFriends || []).filter(u => u !== target);
        } else if (registry.users[session.username]) {
          registry.users[session.username].friends = (registry.users[session.username].friends || []).filter(u => u !== target);
        }
        if (target === adminUsername) {
          registry.adminFriends = (registry.adminFriends || []).filter(u => u !== session.username);
        } else if (registry.users[target]) {
          registry.users[target].friends = (registry.users[target].friends || []).filter(u => u !== session.username);
        }
        await saveUsersRegistry(registry);
        return res.status(200).json({ ok: true });
      }

      if (action === "create_pk") {
        const opponent = String(body.opponentUsername || "").trim().toLowerCase();
        const oppInfo = getUserBasicInfo(registry, opponent);
        if (!oppInfo || opponent === session.username) {
          return res.status(400).json({ error: "請選擇有效的 PK 對手" });
        }
        const qIds = Array.isArray(body.questionIds) ? body.questionIds.slice(0, 15) : [];
        if (qIds.length === 0) {
          return res.status(400).json({ error: "題目清單不可為空" });
        }

        const matches = await readJsonBlob(PK_MATCHES_BLOB, []);
        const match = {
          id: "pk_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          title: String(body.title || "好友會考複習 PK").trim().slice(0, 60),
          mode: String(body.mode || "unit"),
          subjectKey: String(body.subjectKey || "math"),
          unit: String(body.unit || "all"),
          questionIds: qIds,
          challenger: {
            username: session.username,
            displayName: session.displayName || session.username,
            role: session.role || "student",
          },
          opponent: oppInfo,
          results: {},
          status: "active",
          winner: null,
          createdAt: new Date().toISOString(),
        };
        const updated = [match, ...matches].slice(0, 80);
        await writeJsonBlob(PK_MATCHES_BLOB, updated);
        return res.status(200).json({ ok: true, match });
      }

      if (action === "submit_pk") {
        const matchId = String(body.matchId || "");
        const matches = await readJsonBlob(PK_MATCHES_BLOB, []);
        const m = matches.find(x => x.id === matchId);
        if (!m) return res.status(404).json({ error: "找不到這場 PK 對戰" });
        if (m.challenger.username !== session.username && m.opponent.username !== session.username) {
          return res.status(403).json({ error: "您不是此場 PK 的參賽者" });
        }

        const total = Math.max(1, parseInt(body.totalCount || m.questionIds.length, 10));
        const correct = Math.max(0, Math.min(total, parseInt(body.correctCount || 0, 10)));
        const totalSec = Math.max(1, Math.round(Number(body.totalSec) || 1));
        const accuracy = Math.round((correct / total) * 100);

        m.results = m.results || {};
        m.results[session.username] = {
          correctCount: correct,
          totalCount: total,
          accuracy,
          totalSec,
          submittedAt: new Date().toISOString(),
        };

        const rA = m.results[m.challenger.username];
        const rB = m.results[m.opponent.username];
        if (rA && rB) {
          m.status = "completed";
          if (rA.correctCount > rB.correctCount) m.winner = m.challenger.username;
          else if (rB.correctCount > rA.correctCount) m.winner = m.opponent.username;
          else if (rA.totalSec < rB.totalSec) m.winner = m.challenger.username;
          else if (rB.totalSec < rA.totalSec) m.winner = m.opponent.username;
          else m.winner = "draw";
        }

        await writeJsonBlob(PK_MATCHES_BLOB, matches);
        return res.status(200).json({ ok: true, match: m });
      }

      if (action === "delete_pk") {
        const matchId = String(body.matchId || "");
        const matches = await readJsonBlob(PK_MATCHES_BLOB, []);
        const filtered = matches.filter(
          x => !(x.id === matchId && (x.challenger.username === session.username || x.opponent.username === session.username))
        );
        await writeJsonBlob(PK_MATCHES_BLOB, filtered);
        return res.status(200).json({ ok: true });
      }

      if (action === "complete_assignment") {
        const taskId = String(body.taskId || "");
        const mentorUsername = String(body.mentorUsername || "").trim().toLowerCase();
        const total = Math.max(1, parseInt(body.totalCount || 10, 10));
        const correct = Math.max(0, Math.min(total, parseInt(body.correctCount || 0, 10)));
        const accuracy = Math.round((correct / total) * 100);

        if (mentorUsername && /^[a-z0-9_]{1,32}$/.test(mentorUsername)) {
          const blobPath = `assignments/mentor_${mentorUsername}.json`;
          const mTasks = await readJsonBlob(blobPath, []);
          const task = mTasks.find(t => t.id === taskId);
          if (task) {
            task.completions = task.completions || {};
            const minAcc = task.minAccuracy ?? 60;
            const prev = task.completions[session.username];
            const earned = accuracy >= minAcc || Boolean(prev?.earned);
            task.completions[session.username] = {
              displayName: session.displayName || session.username,
              correctCount: correct,
              totalCount: total,
              accuracy,
              earned,
              redeemed: Boolean(prev?.redeemed),
              completedAt: new Date().toISOString(),
            };
            await writeJsonBlob(blobPath, mTasks);
            return res.status(200).json({
              ok: true,
              earned,
              minAccuracy: minAcc,
              rewardText: task.rewardText || "",
            });
          }
        }
        return res.status(200).json({ ok: true, earned: false });
      }

      return res.status(400).json({ error: "無效的操作" });
    }

    if (req.method !== "GET") {
      return res.status(405).json({ error: "Method not allowed" });
    }

    // Ensure current user has PK code & friends list
    const meMeta = ensureUserPkMeta(registry, session);
    if (meMeta.dirty) {
      await saveUsersRegistry(registry);
    }

    const approved = Object.values(registry.users).filter(u => u.status === "approved");
    const approvedPlazaUsers = approved.filter(
      u => (!u.role || ["student", "teacher", "parent"].includes(u.role)) && u.showInPlaza !== false
    );
    const meRecord = registry.users[session.username];
    const myManagedSet = new Set(Array.isArray(meRecord?.managedStudents) ? meRecord.managedStudents : []);
    const managingMentors = approved.filter(
      u => (u.role === "teacher" || u.role === "parent") && (u.managedStudents || []).includes(session.username)
    );

    const [plazaHistories, adminAssign, adminMentorTasks, mentorTaskLists, allMatches, plazaDefaultScene] = await Promise.all([
      mapWithConcurrency(approvedPlazaUsers, 8, u => getUserHistory(u.username)),
      readJsonBlob("admin/assignment.json", null),
      readJsonBlob(`assignments/mentor_${adminUsername}.json`, []),
      mapWithConcurrency(managingMentors, 6, u => readJsonBlob(`assignments/mentor_${u.username}.json`, [])),
      readJsonBlob(PK_MATCHES_BLOB, []),
      readJsonBlob("admin/plaza_default_scene.json", null),
    ]);

    const board = [];
    const userXpCache = {};
    for (let i = 0; i < approvedPlazaUsers.length; i++) {
      const u = approvedPlazaUsers[i];
      const hist = plazaHistories[i];
      const xp = hist.xp || 0;
      userXpCache[u.username] = xp;
      const solved = (hist.solvedIds || []).length;
      const correct = (hist.correctIds || []).length;
      const tier = getTier(xp);
      board.push({
        _u: u.username,
        isMe: u.username === session.username,
        role: u.role || "student",
        isMyWard: myManagedSet.has(u.username),
        displayName: u.displayName || u.username,
        avatarIcon: ACH_AVATAR_ICONS[hist.avatarAchId] || "",
        xp,
        solved,
        accuracy: solved > 0 ? Math.round((correct / solved) * 100) : 0,
        streakDays: hist.streakDays || 0,
        tier,
        paperDoll: hist.paperDoll || null,
        ownedWardrobe: Array.isArray(hist.ownedWardrobe) ? hist.ownedWardrobe : [],
      });
    }
    board.sort((a, b) => b.xp - a.xp || b.solved - a.solved);

    const finalBoard = board.map(({ _u, ...rest }) => rest);

    // Collect assignments from Admin + any Teachers/Parents managing this student
    const assignments = [];
    if (adminAssign) {
      assignments.push({ ...adminAssign, assignedBy: "管理員", assignedByRole: "管理員", mentorUsername: "" });
    }

    for (const t of Array.isArray(adminMentorTasks) ? adminMentorTasks : []) {
      if (t.targetStudent === "all" || t.targetStudent === session.username) {
        assignments.push({
          ...t,
          mentorUsername: t.mentorUsername || adminUsername,
          myCompletion: t.completions?.[session.username] || null,
        });
      }
    }

    for (let i = 0; i < managingMentors.length; i++) {
      const u = managingMentors[i];
      const mTasks = Array.isArray(mentorTaskLists[i]) ? mentorTaskLists[i] : [];
      for (const t of mTasks) {
        if (t.targetStudent === "all" || t.targetStudent === session.username) {
          assignments.push({
            ...t,
            mentorUsername: t.mentorUsername || u.username,
            myCompletion: t.completions?.[session.username] || null,
          });
        }
      }
    }

    // Build PK friends list & matches for current user
    const validFriendInfos = (meMeta.friends || [])
      .map(fUser => getUserBasicInfo(registry, fUser))
      .filter(Boolean);
    const missingXpFriends = validFriendInfos.filter(info => userXpCache[info.username] === undefined);
    const missingFriendHistories = await mapWithConcurrency(
      missingXpFriends,
      8,
      info => getUserHistory(info.username)
    );
    for (let i = 0; i < missingXpFriends.length; i++) {
      userXpCache[missingXpFriends[i].username] = missingFriendHistories[i].xp || 0;
    }

    const friendsList = validFriendInfos.map(info => {
      const fXp = userXpCache[info.username] || 0;
      return {
        ...info,
        xp: fXp,
        level: calcLevel(fXp),
      };
    });

    const myMatches = (Array.isArray(allMatches) ? allMatches : []).filter(
      m => m.challenger?.username === session.username || m.opponent?.username === session.username
    );

    return res.status(200).json({
      ok: true,
      leaderboard: finalBoard,
      plazaDefaultScene: plazaDefaultScene || null,
      assignment: assignments[0] || null,
      assignments,
      pk: {
        pkCode: meMeta.pkCode,
        friends: friendsList,
        matches: myMatches,
      },
    });
  } catch (err) {
    console.error("leaderboard/pk error:", err);
    return res.status(500).json({ error: "載入排行榜與 PK 資料失敗" });
  }
}
