// /api/_rbac.js — Shared Role-Based Access Control for Admin & Teacher Staff
import { getStaffCookieSession, rtdbGet } from "./_firebase.js";

export function normalizeClassCode(raw) {
  const s = String(raw || "").trim().replace(/\s+/g, "");
  if (!s) return "";
  const m = s.match(/^(\d+)\s*年\s*(\d+)\s*班?$/);
  if (m) return `${m[1]}${String(m[2]).padStart(2, "0")}`;
  return s.toUpperCase().slice(0, 20);
}

export function normalizeAssignedClasses(raw) {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map(normalizeClassCode).filter(Boolean))].slice(0, 80);
}

export function normalizeAssignedUids(raw) {
  if (!Array.isArray(raw)) return [];
  return [...new Set(
    raw.map((x) => String(x || "").trim())
      .filter((x) => /^u_[a-f0-9]{16}$/.test(x))
  )].slice(0, 500);
}

/**
 * Verifies the caller is either an admin or an active approved teacher.
 * Re-reads teacher record from RTDB so revoked/demoted/reset sessions fail immediately.
 */
export async function getVerifiedStaffContext(req) {
  const sess = getStaffCookieSession(req);
  if (!sess) {
    return { ok: false, status: 401, error: "尚未登入" };
  }
  if (sess.role === "admin") {
    return {
      ok: true,
      role: "admin",
      uid: sess.uid,
      displayName: sess.displayName || "小鎮管理員",
      assignedClasses: [],
      assignedStudentUids: [],
    };
  }
  if (sess.role !== "teacher") {
    return { ok: false, status: 403, error: "需要管理員或教師權限" };
  }
  const stored = await rtdbGet(`players/${sess.uid}`, null);
  if (
    !stored
    || stored.role !== "teacher"
    || stored.status !== "approved"
    || Number(stored.sessionVer || 0) !== Number(sess.ver || 0)
  ) {
    return { ok: false, status: 401, error: "教師登入狀態已失效，請重新登入" };
  }
  return {
    ok: true,
    role: "teacher",
    uid: stored.uid,
    displayName: String(stored.displayName || stored.nickname || "班級教師").trim(),
    assignedClasses: normalizeAssignedClasses(stored.assignedClasses),
    assignedStudentUids: normalizeAssignedUids(stored.assignedStudentUids),
  };
}

export function canStaffManagePlayer(staff, target) {
  if (!staff?.ok || !target) return false;
  if (staff.role === "admin") return true;
  if (staff.role !== "teacher") return false;
  if (target.role && target.role !== "student") return false;
  const cls = normalizeClassCode(target.className);
  if (cls && staff.assignedClasses.includes(cls)) return true;
  if (target.uid && staff.assignedStudentUids.includes(target.uid)) return true;
  return false;
}

export function filterPlayersForStaff(staff, list = []) {
  if (!staff?.ok) return [];
  if (staff.role === "admin") return list;
  return list.filter((p) => canStaffManagePlayer(staff, p));
}

export function canStaffSeeMail(staff, entry, playersByUid) {
  if (!staff?.ok || !entry) return false;
  if (staff.role === "admin") return true;
  if (staff.role !== "teacher") return false;
  if (entry.toUid === staff.uid || entry.fromUid === staff.uid) return true;
  const sender = playersByUid[entry.fromUid];
  const recipient = playersByUid[entry.toUid];
  if (sender && canStaffManagePlayer(staff, sender)) return true;
  if (recipient && canStaffManagePlayer(staff, recipient)) return true;
  return false;
}
