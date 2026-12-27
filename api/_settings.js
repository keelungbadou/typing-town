// Shared classroom settings & class sandbox isolation helpers
import { rtdbGet, rtdbSet } from "./_firebase.js";

export const DEFAULT_SETTINGS = {
  classLangMode: "free", // "free" | "bilingual" | "en_only"
  sandboxes: {
    enabled: false,
    unassignedMode: "own_class", // "own_class" | "all_unassigned" | "global"
    groups: [],
  },
  perfProfiles: {}, // optional admin-saved cloud defaults per tier: { smooth?, standard?, high? }
  districtSceneryEdits: {}, // optional admin-saved surrounding scenery presets per districtId
  plazaDefaultScene: null, // optional admin-saved default main town plaza layout
};

const clampNum = (v, min, max, fallback = null) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
};

export function sanitizePerfProfile(raw) {
  if (!raw || typeof raw !== "object") return null;
  const out = {};
  const dpr = clampNum(raw.dpr, 0.4, 2.0);
  if (dpr !== null) out.dpr = Number(dpr.toFixed(2));
  const defaultDist = clampNum(raw.defaultDist, 32, 96);
  if (defaultDist !== null) out.defaultDist = Math.round(defaultDist);
  if (typeof raw.shadows === "boolean") out.shadows = raw.shadows;
  const shadowStep = clampNum(raw.shadowStep, 5, 300);
  if (shadowStep !== null) out.shadowStep = Math.round(shadowStep);
  if (typeof raw.postEnabled === "boolean") out.postEnabled = raw.postEnabled;
  const exposure = clampNum(raw.exposure, 0.4, 1.6);
  if (exposure !== null) out.exposure = Number(exposure.toFixed(2));
  const ao = clampNum(raw.ao, 0, 2.0);
  if (ao !== null) out.ao = Number(ao.toFixed(2));
  const maxBlur = clampNum(raw.maxBlur, 0, 3.0);
  if (maxBlur !== null) out.maxBlur = Number(maxBlur.toFixed(1));
  const edgeLine = clampNum(raw.edgeLine, 0, 2.0);
  if (edgeLine !== null) out.edgeLine = Number(edgeLine.toFixed(2));
  const sharpen = clampNum(raw.sharpen, 0, 2.0);
  if (sharpen !== null) out.sharpen = Number(sharpen.toFixed(2));
  if ([1, 3, 5].includes(Number(raw.taps))) out.taps = Number(raw.taps);
  if ([1, 2, 4, 8, 16].includes(Number(raw.anisotropy))) out.anisotropy = Number(raw.anisotropy);
  if (typeof raw.cardPerfMode === "boolean") out.cardPerfMode = raw.cardPerfMode;
  if ([256, 512, 768, 1024, 1536, 2048].includes(Number(raw.mapSize))) out.mapSize = Number(raw.mapSize);
  if ([0, 2, 4].includes(Number(raw.samples))) out.samples = Number(raw.samples);
  return Object.keys(out).length > 0 ? out : null;
}

export function sanitizeDistrictSceneryEdits(raw) {
  if (!raw || typeof raw !== "object") return null;
  const moved = {};
  if (raw.moved && typeof raw.moved === "object") {
    let cnt = 0;
    for (const [k, v] of Object.entries(raw.moved)) {
      if (cnt++ >= 160) break;
      const id = String(k || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
      if (!id || !v || typeof v !== "object") continue;
      const x = clampNum(v.x, -160, 160);
      const z = clampNum(v.z, -140, 140);
      const yaw = clampNum(v.yaw, -10, 10, 0);
      const sc = clampNum(v.sc, 0.4, 2.6, 1);
      if (x !== null && z !== null) moved[id] = { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), yaw: Number(yaw.toFixed(3)), sc: Number(sc.toFixed(2)) };
    }
  }
  const deleted = Array.isArray(raw.deleted)
    ? [...new Set(raw.deleted.map((s) => String(s || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48)).filter(Boolean))].slice(0, 160)
    : [];
  const added = [];
  if (Array.isArray(raw.added)) {
    for (const a of raw.added.slice(0, 120)) {
      if (!a || typeof a !== "object") continue;
      const id = String(a.id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
      const type = String(a.type || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
      const kind = a.kind === "tree" ? "tree" : "prop";
      const x = clampNum(a.x, -160, 160);
      const z = clampNum(a.z, -140, 140);
      const yaw = clampNum(a.yaw, -10, 10, 0);
      const sc = clampNum(a.sc, 0.4, 2.6, 1);
      if (id && type && x !== null && z !== null) {
        added.push({ id, type, kind, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), yaw: Number(yaw.toFixed(3)), sc: Number(sc.toFixed(2)) });
      }
    }
  }
  return { moved, deleted, added };
}

export function sanitizePlazaDefaultScene(raw) {
  if (!raw || typeof raw !== "object") return null;
  const moved = {};
  if (raw.moved && typeof raw.moved === "object") {
    let cnt = 0;
    for (const [k, v] of Object.entries(raw.moved)) {
      if (cnt++ >= 220) break;
      const id = String(k || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
      if (!id || !v || typeof v !== "object") continue;
      const x = clampNum(v.x, -140, 140);
      const z = clampNum(v.z, -120, 120);
      const yaw = clampNum(v.yaw, -10, 10, 0);
      const sc = clampNum(v.sc, 0.4, 2.6, 1);
      if (x !== null && z !== null) moved[id] = { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), yaw: Number(yaw.toFixed(3)), sc: Number(sc.toFixed(2)) };
    }
  }
  const deleted = Array.isArray(raw.deleted)
    ? [...new Set(raw.deleted.map((s) => String(s || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48)).filter(Boolean))].slice(0, 220)
    : [];
  const added = [];
  if (Array.isArray(raw.added)) {
    for (const a of raw.added.slice(0, 220)) {
      if (!a || typeof a !== "object") continue;
      const id = String(a.id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
      const type = String(a.type || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
      const x = clampNum(a.x, -140, 140);
      const z = clampNum(a.z, -120, 120);
      const yaw = clampNum(a.yaw, -10, 10, 0);
      const sc = clampNum(a.sc, 0.4, 2.6, 1);
      if (id && type && x !== null && z !== null) {
        const item = { id, type, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), yaw: Number(yaw.toFixed(3)), sc: Number(sc.toFixed(2)) };
        if (a.adminOnly) item.adminOnly = true;
        if (a.label) item.label = String(a.label).slice(0, 30);
        added.push(item);
      }
    }
  }
  return { moved, deleted, added };
}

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
  const perfProfiles = {};
  if (src.perfProfiles && typeof src.perfProfiles === "object") {
    for (const tier of ["smooth", "standard", "high"]) {
      const cleaned = sanitizePerfProfile(src.perfProfiles[tier]);
      if (cleaned) perfProfiles[tier] = cleaned;
    }
  }
  const districtSceneryEdits = {};
  if (src.districtSceneryEdits && typeof src.districtSceneryEdits === "object") {
    for (const did of ["science_ecosystem_v1", "english_harbor_v1", "math_geometry_v1"]) {
      const cleaned = sanitizeDistrictSceneryEdits(src.districtSceneryEdits[did]);
      if (cleaned) districtSceneryEdits[did] = cleaned;
    }
  }
  return {
    classLangMode,
    sandboxes: {
      enabled: Boolean(sb.enabled),
      unassignedMode,
      groups,
    },
    perfProfiles,
    districtSceneryEdits,
    plazaDefaultScene: sanitizePlazaDefaultScene(src.plazaDefaultScene),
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
