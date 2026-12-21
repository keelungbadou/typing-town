// Shared classroom settings & class sandbox isolation helpers
import { rtdbGet, rtdbSet } from "./_firebase.js";

export const DEFAULT_SETTINGS = {
  classLangMode: "free", // "free" | "bilingual" | "en_only"
  sandboxes: {
    enabled: false,
    unassignedMode: "own_class", // "own_class" | "all_unassigned" | "global"
    groups: [],
  },
};

export function normalizeClassKey(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const m = s.match(/^(\d+)\s*年\s*(\d+)\s*班?$/);
  if (m) return `${m[1]}${String(m[2]).padStart(2, "0")}`;
  const digits = s.match(/^(\d{3,4})$/);
  if (digits) return digits[1];
  return s.toLowerCase();
}

export function sanitizeSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const classLangMode = ["free", "bilingual", "en_only"].includes(src.classLangMode)
    ? src.classLangMode
    : "free";
  const sb = src.sandboxes && typeof src.sandboxes === "object" ? src.sandboxes : {};
  const unassignedMode = ["own_class", "all_unassigned", "global"].includes(sb.unassignedMode)
    ? sb.unassignedMode
    : "own_class";
  const rawGroups = Array.isArray(sb.groups) ? sb.groups.slice(0, 40) : [];
  const groups = [];
  const seenIds = new Set();
  for (let i = 0; i < rawGroups.length; i++) {
    const g = rawGroups[i];
    if (!g || typeof g !== "object") continue;
    const rawId = String(g.id || `sb_${i + 1}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || `sb_${i + 1}`;
    const id = seenIds.has(rawId) ? `${rawId}_${i}` : rawId;
    seenIds.add(id);
    const name = String(g.name || "").trim().slice(0, 24) || `群組 ${i + 1}`;
    const clsList = Array.isArray(g.classes)
      ? g.classes
      : String(g.classes || "").split(/[,，\s]+/);
    const classes = [...new Set(clsList.map(normalizeClassKey).filter(Boolean))].slice(0, 60);
    groups.push({ id, name, classes });
  }
  return {
    classLangMode,
    sandboxes: {
      enabled: Boolean(sb.enabled),
      unassignedMode,
      groups,
    },
  };
}

export async function getTownSettings() {
  const raw = await rtdbGet("settings", null);
  return sanitizeSettings(raw);
}

export async function saveTownSettings(raw) {
  const clean = sanitizeSettings(raw);
  await rtdbSet("settings", { ...clean, updatedAt: Date.now() });
  return clean;
}

export function canViewerSeePlayer(viewer, target, settings) {
  if (!target) return false;
  if (!viewer) return !settings?.sandboxes?.enabled; // 沙盒啟用時，未登入／試玩不曝光全校學生名單
  if (viewer.role === "admin") return true;
  if (viewer.uid && target.uid && viewer.uid === target.uid) return true;
  if (target.role === "admin") return true;
  const sb = settings?.sandboxes;
  if (!sb?.enabled) return true;

  const groups = Array.isArray(sb.groups) ? sb.groups : [];
  const vCls = normalizeClassKey(viewer.className);
  const tCls = normalizeClassKey(target.className);

  const viewerGroups = vCls ? groups.filter((g) => Array.isArray(g.classes) && g.classes.includes(vCls)) : [];
  if (viewerGroups.length > 0) {
    if (!tCls) return false;
    return viewerGroups.some((g) => g.classes.includes(tCls));
  }

  const mode = sb.unassignedMode || "own_class";
  if (mode === "global") return true;
  if (mode === "all_unassigned") {
    const targetAssigned = tCls ? groups.some((g) => Array.isArray(g.classes) && g.classes.includes(tCls)) : false;
    return !targetAssigned;
  }
  return Boolean(vCls) && vCls === tCls;
}
