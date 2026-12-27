// 《紙雕小鎮：小鎮劇場》專屬手作紙雕 SVG 角色剪影庫（經 Aesthetic / Debug 審查精修）

import { getTheaterActorById } from "./theater_data.js";

const SAFE_ASSET_RE = /^assets\/(?!.*\.\.)[a-z0-9_\/.-]+\.(?:webp|png|jpg|jpeg)$/i;

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeSheetUrl(raw) {
  const s = String(raw || "").trim();
  return SAFE_ASSET_RE.test(s) ? s : "";
}

// === 真實小鎮去背快照快取（主角紙娃娃 + 3D 特別來賓／後山怪獸） ===
let _playerDollConfig = null;
let _playerDollDataUrl = "";
let _playerDollCfgKey = "";
let _playerDollLoading = false;
const _townActorSnapCache = new Map();

export function setTheaterPlayerPaperDollConfig(cfg) {
  const next = cfg && typeof cfg === "object" ? cfg : null;
  const key = next ? JSON.stringify(next) : "";
  if (key === _playerDollCfgKey) return;
  _playerDollCfgKey = key;
  _playerDollConfig = next;
  _playerDollDataUrl = "";
}

export async function ensureTheaterRealCutouts(castIds = [], onReady = null) {
  if (typeof window === "undefined") return false;
  let changed = false;
  const list = Array.isArray(castIds) ? castIds : [];

  // 1) 主角真實水彩紙娃娃（來自 window.renderPaperDollToCanvas）
  if ((list.includes("player") || !_playerDollDataUrl) && typeof window.renderPaperDollToCanvas === "function" && !_playerDollLoading) {
    _playerDollLoading = true;
    try {
      const cv = document.createElement("canvas");
      cv.width = 192;
      cv.height = 240;
      const ctx = cv.getContext("2d");
      const ok = await window.renderPaperDollToCanvas(ctx, _playerDollConfig || {}, { cx: 96, baseY: 224, scale: 45 });
      if (ok) {
        _playerDollDataUrl = cv.toDataURL("image/png");
        changed = true;
      }
    } catch {}
    finally { _playerDollLoading = false; }
  }

  // 2) 吉古拉／女校長／外星人／小火車／後山怪獸（真實 3D 去背快照）
  const plaza = window.getActivePapercraftPlaza?.();
  if (plaza && typeof plaza.captureTownActorSprite === "function") {
    for (const id of list) {
      if (_townActorSnapCache.has(id)) continue;
      if (id === "jigura" || id === "principal" || id === "alien" || id === "paper_train" || id.startsWith("goof_")) {
        const url = plaza.captureTownActorSprite(id);
        if (url && url.startsWith("data:image/")) {
          _townActorSnapCache.set(id, url);
          changed = true;
        }
      }
    }
  }
  if (changed && typeof onReady === "function") onReady();
  return changed;
}

export function getTownActorCutoutUrl(actorId) {
  if (actorId === "player") return _playerDollDataUrl || "";
  if (_townActorSnapCache.has(actorId)) return _townActorSnapCache.get(actorId) || "";
  const plaza = typeof window !== "undefined" ? window.getActivePapercraftPlaza?.() : null;
  if (plaza && typeof plaza.captureTownActorSprite === "function" && (actorId === "jigura" || actorId === "principal" || actorId === "alien" || actorId === "paper_train" || String(actorId).startsWith("goof_"))) {
    const url = plaza.captureTownActorSprite(actorId);
    if (url && url.startsWith("data:image/")) {
      _townActorSnapCache.set(actorId, url);
      return url;
    }
  }
  return "";
}

export function getTheaterWardrobeCatalog(cat = "hat", profile = null) {
  if (typeof window === "undefined") return [];
  const wb = window.PAPERCRAFT_WARDROBE;
  const list = Array.isArray(wb?.[cat]) ? wb[cat] : [];
  const ownedSet = new Set(Array.isArray(profile?.ownedWardrobe) ? profile.ownedWardrobe : []);
  const xp = Number(profile?.xp || 0);
  const isAdmin = Boolean(profile?.role === "admin" || profile?.isAdmin);
  return list
    .filter((it) => it && it.atlas && it.cell != null && it.cell >= 0)
    .map((it) => ({
      id: it.id,
      cat,
      atlas: it.atlas,
      cell: Number(it.cell),
      label: it.label || it.id,
      price: Number(it.price || 0),
      owned: isAdmin || Number(it.price || 0) === 0 || ownedSet.has(it.id) || (it.xp <= xp && Number(it.price || 0) <= 0),
    }));
}

export function renderWardrobeCellHtml(atlas, cell, label = "") {
  const safeAtlas = /^[a-z0-9_]+$/i.test(String(atlas || "")) ? String(atlas) : "";
  const idx = Number(cell);
  if (!safeAtlas || !Number.isInteger(idx) || idx < 0 || idx > 15) return "";
  const col = idx % 4;
  const row = Math.floor(idx / 4);
  const px = (col * 100) / 3;
  const py = (row * 100) / 3;
  return `<span class="tt-th-wb-cell" role="img" aria-label="${esc(label)}" style="background-image:url('assets/paper_doll/${safeAtlas}.webp?v=1kclean');background-position:${px.toFixed(3)}% ${py.toFixed(3)}%;"></span>`;
}

function buildCustomSvg(id, hideAttr) {
  const wh = `viewBox="0 0 80 80" ${hideAttr}`;
  switch (id) {
    // 🦖 吉古拉：縮短肚皮凸顯白牙＋可愛圓短小手＋背鰭尾巴
    case "jigura":
      return `<svg ${wh}>
        <path d="M12 58 Q4 48 16 42 L24 52 Z" fill="#3f6e56" stroke="#2d2018" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M26 16 L32 8 L36 18 L44 7 L49 18 L55 12 L56 26 Z" fill="#e8a84b" stroke="#2d2018" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M20 34 Q20 14 40 14 Q58 14 59 34 L62 66 Q40 72 18 66 Z" fill="#4f8368" stroke="#2d2018" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="42" cy="57" rx="12" ry="9.5" fill="#e3ecc4"/>
        <ellipse cx="22" cy="48" rx="6" ry="4" transform="rotate(-18 22 48)" fill="#4f8368" stroke="#2d2018" stroke-width="2.4"/>
        <ellipse cx="59" cy="48" rx="6" ry="4" transform="rotate(18 59 48)" fill="#4f8368" stroke="#2d2018" stroke-width="2.4"/>
        <ellipse cx="34" cy="29" rx="5.5" ry="6" fill="#fff7d1" stroke="#2d2018" stroke-width="1.6"/>
        <circle cx="35" cy="29" r="2.8" fill="#2d2018"/>
        <ellipse cx="49" cy="29" rx="5.5" ry="6" fill="#fff7d1" stroke="#2d2018" stroke-width="1.6"/>
        <circle cx="48" cy="29" r="2.8" fill="#2d2018"/>
        <path d="M32 39 Q41 44 50 38" fill="none" stroke="#2d2018" stroke-width="2.4" stroke-linecap="round"/>
        <polygon points="35,40 37.5,45 40,40" fill="#fff" stroke="#2d2018" stroke-width="1"/>
        <polygon points="43,40 45.5,45 48,40" fill="#fff" stroke="#2d2018" stroke-width="1"/>
      </svg>`;

    // 👩‍🏫 女校長：髮髻＋金框眼鏡＋手托板夾（附鐵夾頭）
    case "principal":
      return `<svg ${wh}>
        <circle cx="40" cy="14" r="9" fill="#3e2d25" stroke="#2b1f18" stroke-width="2.4"/>
        <path d="M19 70 L24 44 L56 44 L61 70 Z" fill="#4e5874" stroke="#2b1f18" stroke-width="2.8" stroke-linejoin="round"/>
        <polygon points="34,44 40,56 46,44" fill="#faf4e8"/>
        <path d="M38 48 L42 48 L40 59 Z" fill="#c85e4c"/>
        <circle cx="40" cy="31" r="15" fill="#fae2c8" stroke="#2b1f18" stroke-width="2.8"/>
        <path d="M24 29 Q32 16 40 20 Q48 16 56 29 L55 24 Q40 12 25 24 Z" fill="#3e2d25"/>
        <rect x="28" y="27" width="10" height="7" rx="2" fill="#fff" fill-opacity="0.7" stroke="#b8842e" stroke-width="2"/>
        <rect x="42" y="27" width="10" height="7" rx="2" fill="#fff" fill-opacity="0.7" stroke="#b8842e" stroke-width="2"/>
        <line x1="38" y1="30" x2="42" y2="30" stroke="#b8842e" stroke-width="2"/>
        <circle cx="33" cy="30.5" r="1.8" fill="#2b1f18"/><circle cx="47" cy="30.5" r="1.8" fill="#2b1f18"/>
        <path d="M36 39 Q40 42 44 39" fill="none" stroke="#9e4d41" stroke-width="2" stroke-linecap="round"/>
        <rect x="49" y="48" width="16" height="20" rx="2" fill="#b8844c" stroke="#2b1f18" stroke-width="2.2"/>
        <rect x="54" y="46" width="6" height="4" rx="1" fill="#7d8894" stroke="#2b1f18" stroke-width="1.4"/>
        <rect x="52" y="51" width="10" height="14" fill="#fffbf0"/>
        <line x1="54" y1="55" x2="60" y2="55" stroke="#98a2ad" stroke-width="1.4"/>
        <line x1="54" y1="59" x2="59" y2="59" stroke="#98a2ad" stroke-width="1.4"/>
        <circle cx="51" cy="58" r="4" fill="#fae2c8" stroke="#2b1f18" stroke-width="1.8"/>
      </svg>`;

    // 👽 外星人：頭部／玻璃罩／天線整體上移，完全避開飛碟邊緣＋加入小微笑
    case "alien":
      return `<svg ${wh}>
        <ellipse cx="40" cy="32" rx="18" ry="18" fill="#bce6f5" fill-opacity="0.58" stroke="#4f6d7a" stroke-width="2.4"/>
        <line x1="34" y1="21" x2="29" y2="9" stroke="#2f4d40" stroke-width="2.2"/>
        <circle cx="29" cy="8" r="3" fill="#f7c954" stroke="#2f4d40" stroke-width="1.5"/>
        <line x1="46" y1="21" x2="51" y2="9" stroke="#2f4d40" stroke-width="2.2"/>
        <circle cx="51" cy="8" r="3" fill="#f7c954" stroke="#2f4d40" stroke-width="1.5"/>
        <ellipse cx="40" cy="31" rx="12" ry="11.5" fill="#6bc49c" stroke="#263d33" stroke-width="2.4"/>
        <ellipse cx="35" cy="29.5" rx="3.2" ry="4.2" transform="rotate(-14 35 29.5)" fill="#1d2c28"/>
        <ellipse cx="45" cy="29.5" rx="3.2" ry="4.2" transform="rotate(14 45 29.5)" fill="#1d2c28"/>
        <circle cx="36" cy="28" r="1.1" fill="#fff"/><circle cx="44" cy="28" r="1.1" fill="#fff"/>
        <path d="M36 37 Q40 40 44 37" fill="none" stroke="#263d33" stroke-width="1.8" stroke-linecap="round"/>
        <ellipse cx="40" cy="54" rx="31" ry="10" fill="#a8b4bc" stroke="#363f47" stroke-width="2.8"/>
        <ellipse cx="40" cy="50" rx="22" ry="4.8" fill="#d9e2e8"/>
        <circle cx="24" cy="56" r="3" fill="#ffd966"/><circle cx="40" cy="59" r="3" fill="#ff857a"/><circle cx="56" cy="56" r="3" fill="#77e0b8"/>
      </svg>`;

    // 🚂 紙雕小火車：蒸氣煙囪＋圓輪＋暖燈＋前方排障器
    case "paper_train":
      return `<svg ${wh}>
        <circle cx="22" cy="14" r="5" fill="#faf4e8" stroke="#857b6d" stroke-width="1.5"/>
        <circle cx="32" cy="10" r="6.5" fill="#faf4e8" stroke="#857b6d" stroke-width="1.5"/>
        <rect x="17" y="21" width="10" height="17" rx="2" fill="#465259" stroke="#2b211a" stroke-width="2.4"/>
        <rect x="44" y="22" width="24" height="32" rx="4" fill="#b55645" stroke="#2b211a" stroke-width="2.8"/>
        <rect x="49" y="28" width="14" height="11" rx="2" fill="#ffe6a1" stroke="#2b211a" stroke-width="2"/>
        <polygon points="6,59 14,49 14,59" fill="#5b666e" stroke="#2b211a" stroke-width="2" stroke-linejoin="round"/>
        <rect x="13" y="34" width="37" height="22" rx="5" fill="#c96b57" stroke="#2b211a" stroke-width="2.8"/>
        <rect x="41" y="18" width="30" height="6" rx="2" fill="#465259" stroke="#2b211a" stroke-width="2"/>
        <circle cx="13" cy="45" r="4" fill="#ffe484" stroke="#2b211a" stroke-width="2"/>
        <circle cx="23" cy="60" r="8" fill="#465259" stroke="#2b211a" stroke-width="2.4"/><circle cx="23" cy="60" r="3" fill="#e8c26b"/>
        <circle cx="42" cy="60" r="8" fill="#465259" stroke="#2b211a" stroke-width="2.4"/><circle cx="42" cy="60" r="3" fill="#e8c26b"/>
        <circle cx="60" cy="60" r="8" fill="#465259" stroke="#2b211a" stroke-width="2.4"/><circle cx="60" cy="60" r="3" fill="#e8c26b"/>
      </svg>`;

    // 👾 紫角蔥棒怪：薰衣草圓體＋手臂連大蔥
    case "goof_leek":
      return `<svg ${wh}>
        <polygon points="24,19 20,6 32,16" fill="#e8d08a" stroke="#362c3f" stroke-width="2.2"/>
        <polygon points="50,19 54,6 42,16" fill="#e8d08a" stroke="#362c3f" stroke-width="2.2"/>
        <path d="M16 68 L18 28 Q37 10 56 28 L58 68 Z" fill="#988ab4" stroke="#362c3f" stroke-width="3" stroke-linejoin="round"/>
        <path d="M55 48 Q60 48 63 50" stroke="#988ab4" stroke-width="6" stroke-linecap="round"/>
        <circle cx="30" cy="34" r="6" fill="#faf3e2"/><circle cx="32" cy="34" r="2.6" fill="#3a2f27"/>
        <circle cx="45" cy="34" r="5" fill="#faf3e2"/><circle cx="44" cy="34" r="2.3" fill="#3a2f27"/>
        <rect x="27" y="47" width="20" height="6" rx="3" fill="#e4a5ae" stroke="#362c3f" stroke-width="1.6"/>
        <rect x="61" y="34" width="6" height="32" rx="3" fill="#f7f4e6" stroke="#3d4f38" stroke-width="2"/>
        <path d="M61 36 L58 18 M64 36 L66 15 M67 36 L71 21" stroke="#6aa063" stroke-width="4" stroke-linecap="round"/>
        <circle cx="62" cy="50" r="4" fill="#988ab4" stroke="#362c3f" stroke-width="1.8"/>
      </svg>`;

    // 🐙 獨眼章魚怪：抹茶大獨眼＋觸手握平底鍋
    case "goof_pan":
      return `<svg ${wh}>
        <polygon points="27,18 30,8 37,15 44,8 48,18" fill="#dfb45c" stroke="#304236" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M15 66 Q14 22 37 18 Q60 22 59 66 Q50 58 44 66 Q37 58 30 66 Q23 58 15 66 Z" fill="#7ea88e" stroke="#304236" stroke-width="3" stroke-linejoin="round"/>
        <path d="M56 49 Q62 52 65 55" stroke="#7ea88e" stroke-width="6" stroke-linecap="round"/>
        <circle cx="37" cy="35" r="11" fill="#faf3e2" stroke="#304236" stroke-width="2.2"/>
        <circle cx="39" cy="35" r="4.5" fill="#3b2f26"/><circle cx="41" cy="33" r="1.5" fill="#fff"/>
        <ellipse cx="37" cy="52" rx="6" ry="3.5" fill="#d98b7c"/>
        <circle cx="65" cy="34" r="9" fill="#464d52" stroke="#26292c" stroke-width="2.2"/>
        <line x1="65" y1="43" x2="65" y2="63" stroke="#464d52" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="65" cy="55" r="3.8" fill="#7ea88e" stroke="#304236" stroke-width="1.6"/>
      </svg>`;

    // 🤖 吐司機器人：方吐司臉＋金奶油片＋紅球天線
    case "goof_toast":
      return `<svg ${wh}>
        <line x1="40" y1="20" x2="40" y2="9" stroke="#5e564e" stroke-width="3"/>
        <circle cx="40" cy="8" r="5" fill="#c96256" stroke="#3b2d22" stroke-width="2"/>
        <rect x="16" y="19" width="48" height="48" rx="10" fill="#c9945c" stroke="#4a3322" stroke-width="3"/>
        <rect x="22" y="25" width="36" height="36" rx="7" fill="#f5e8cc" stroke="#8b6540" stroke-width="1.5"/>
        <rect x="33" y="21" width="14" height="8" rx="2" transform="rotate(-8 40 25)" fill="#f7d66b" stroke="#8a6820" stroke-width="1.6"/>
        <rect x="27" y="34" width="9" height="5" rx="2" fill="#4a382c"/>
        <rect x="44" y="34" width="9" height="5" rx="2" fill="#4a382c"/>
        <rect x="31" y="47" width="18" height="6" rx="2" fill="#4a382c"/>
        <line x1="35" y1="47" x2="35" y2="53" stroke="#f5e8cc" stroke-width="1.6"/>
        <line x1="45" y1="47" x2="45" y2="53" stroke="#f5e8cc" stroke-width="1.6"/>
      </svg>`;

    // 👹 珊瑚拖鞋怪：三根金刺＋鋸齒牙＋高舉藍白拖鞋！
    case "goof_slipper":
      return `<svg ${wh}>
        <polygon points="34,17 40,4 46,17" fill="#e6c67c" stroke="#4f2d24" stroke-width="2"/>
        <polygon points="21,25 18,12 31,20" fill="#e6c67c" stroke="#4f2d24" stroke-width="2"/>
        <polygon points="56,25 59,12 48,20" fill="#e6c67c" stroke="#4f2d24" stroke-width="2"/>
        <path d="M14 66 Q10 24 37 16 Q64 24 60 66 Z" fill="#d4836c" stroke="#4f2d24" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="29" cy="34" r="5.5" fill="#faf3e2"/><circle cx="28" cy="34" r="2.5" fill="#3a2c24"/>
        <circle cx="46" cy="34" r="5.5" fill="#faf3e2"/><circle cx="45" cy="34" r="2.5" fill="#3a2c24"/>
        <polygon points="26,48 31,55 36,48 41,55 47,48" fill="#faf3e2" stroke="#4f2d24" stroke-width="1.6"/>
        <g transform="rotate(-18 65 44)">
          <rect x="57" y="31" width="14" height="27" rx="7" fill="#5e9ad6" stroke="#2c3e52" stroke-width="2.2"/>
          <path d="M58 43 Q64 36 70 43" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
        </g>
        <circle cx="58" cy="52" r="4" fill="#d4836c" stroke="#4f2d24" stroke-width="1.8"/>
      </svg>`;

    // 🦕 爆炸頭恐龍：粉彩雲球爆炸頭＋可愛恐龍尾巴
    case "goof_afro_dino":
      return `<svg ${wh}>
        <path d="M22 59 Q8 55 15 44 L26 51 Z" fill="#c9a552" stroke="#5a4534" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="27" cy="21" r="11" fill="#e8a8b2" stroke="#5a4534" stroke-width="2.2"/>
        <circle cx="53" cy="21" r="11" fill="#8eb8a8" stroke="#5a4534" stroke-width="2.2"/>
        <circle cx="40" cy="16" r="13" fill="#a692b8" stroke="#5a4534" stroke-width="2.2"/>
        <path d="M22 68 L24 31 Q40 22 56 31 L58 68 Z" fill="#e2c06e" stroke="#5a4534" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="33" cy="40" r="5" fill="#faf3e2"/><circle cx="32" cy="40" r="2.3" fill="#3a2c24"/>
        <circle cx="47" cy="40" r="5" fill="#faf3e2"/><circle cx="46" cy="40" r="2.3" fill="#3a2c24"/>
        <rect x="33" y="51" width="14" height="5" rx="2.5" fill="#c96a5d"/>
      </svg>`;

    // 🍆 墨鏡茄子幽靈：綠蒂頭帽＋黑框墨鏡＋波浪幽靈裙擺
    case "goof_eggplant":
      return `<svg ${wh}>
        <rect x="37" y="4" width="6" height="12" rx="2" fill="#6d9468" stroke="#2f2536" stroke-width="2"/>
        <path d="M18 42 Q17 16 40 16 Q63 16 62 42 L62 64 Q55 57 49 64 Q40 56 31 64 Q24 57 18 64 Z" fill="#846b8e" stroke="#2f2536" stroke-width="3" stroke-linejoin="round"/>
        <path d="M22 22 Q40 8 58 22 Q48 19 40 25 Q32 19 22 22 Z" fill="#8db382" stroke="#2f2536" stroke-width="2.2"/>
        <rect x="21" y="31" width="16" height="10" rx="3" fill="#322823" stroke="#1b1512" stroke-width="2"/>
        <rect x="43" y="31" width="16" height="10" rx="3" fill="#322823" stroke="#1b1512" stroke-width="2"/>
        <line x1="37" y1="35" x2="43" y2="35" stroke="#1b1512" stroke-width="2.5"/>
        <line x1="25" y1="34" x2="30" y2="38" stroke="#fff" stroke-width="1.6" stroke-opacity="0.55"/>
        <line x1="47" y1="34" x2="52" y2="38" stroke="#fff" stroke-width="1.6" stroke-opacity="0.55"/>
        <polygon points="34,50 40,56 46,50" fill="#e6c67c" stroke="#2f2536" stroke-width="1.8"/>
      </svg>`;

    default:
      return null;
  }
}

export function renderActorPortraitHtml(actor, { mini = false, labelled = false } = {}) {
  const a = typeof actor === "string" ? getTheaterActorById(actor) : actor;
  if (!a) return `<span aria-hidden="true">❓</span>`;
  const hideAttr = labelled ? `aria-hidden="true"` : `role="img" aria-label="${esc(a.name)}"`;

  // 🧑‍🎨 主角紙娃娃：優先使用真實小鎮水彩紙娃娃去背圖，未載入時退回紙雕剪影
  if (a.render === "player") {
    const realUrl = getTownActorCutoutUrl("player");
    if (realUrl) {
      return `<img class="tt-th-real-cutout" src="${esc(realUrl)}" alt="${esc(a.name)}" ${hideAttr} draggable="false" />`;
    }
    return `<svg viewBox="0 0 80 80" ${hideAttr}>
      <rect x="35" y="39" width="10" height="8" rx="3" fill="#f0d3b6" stroke="#3f2d1e" stroke-width="1.8"/>
      <circle cx="26" cy="30" r="4" fill="#fae2c8" stroke="#3f2d1e" stroke-width="2"/>
      <circle cx="54" cy="30" r="4" fill="#fae2c8" stroke="#3f2d1e" stroke-width="2"/>
      <circle cx="40" cy="28" r="14" fill="#fae2c8" stroke="#3f2d1e" stroke-width="2.8"/>
      <path d="M24 27 Q32 10 40 15 Q48 10 56 27 L54 20 Q40 8 26 20 Z" fill="#5e432c"/>
      <circle cx="34" cy="29" r="2.2" fill="#2b2119"/><circle cx="46" cy="29" r="2.2" fill="#2b2119"/>
      <ellipse cx="30" cy="33.5" rx="3" ry="1.8" fill="#efa9a0" fill-opacity="0.65"/>
      <ellipse cx="50" cy="33.5" rx="3" ry="1.8" fill="#efa9a0" fill-opacity="0.65"/>
      <path d="M35 35 Q40 39 45 35" fill="none" stroke="#c06b5c" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M22 68 L26 44 L54 44 L58 68 Z" fill="#2e6f56" stroke="#2b2119" stroke-width="2.8" stroke-linejoin="round"/>
      <polygon points="34,44 40,53 46,44" fill="#f7eed8"/>
      <polygon points="30,15 40,6 50,15" fill="#e6b754" stroke="#3f2d1e" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="40" cy="5.5" r="2.2" fill="#fff0ad" stroke="#3f2d1e" stroke-width="1.4"/>
    </svg>`;
  }
  const safeUrl = safeSheetUrl(a.sheet);
  if (a.render === "sheet2x2" && safeUrl) {
    return `<div class="tt-th-puppet-sheet2" style="background-image:url('${esc(safeUrl)}');" ${hideAttr}></div>`;
  }
  if (a.render === "sheet12x4" && safeUrl) {
    return `<div class="tt-th-puppet-sheet12" style="background-image:url('${esc(safeUrl)}');" ${hideAttr}></div>`;
  }
  if (a.render === "svg_puppet") {
    const snapUrl = getTownActorCutoutUrl(a.id);
    if (snapUrl) {
      return `<img class="tt-th-real-cutout" src="${esc(snapUrl)}" alt="${esc(a.name)}" ${hideAttr} draggable="false" />`;
    }
    const custom = buildCustomSvg(a.id, hideAttr);
    if (custom) return custom;
  }
  return `<span ${hideAttr}>${esc(a.emoji)}</span>`;
}

// === 手作紙雕造景 SVG 庫（花草樹木、街燈長椅、拱橋、教室家具，供五感摹寫與運鏡層次） ===
export function renderScenicPropHtml(svgKey, label = "") {
  const k = String(svgKey || "");
  const a = `viewBox="0 0 100 100" role="img" aria-label="${esc(label || k)}"`;
  switch (k) {
    case "tree_sakura":
      return `<svg ${a}>
        <path d="M44 96 L46 58 Q40 48 34 42 L39 39 Q46 46 50 52 Q54 46 62 39 L66 43 Q58 50 54 58 L57 96 Z" fill="#7d563c" stroke="#3b281c" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M22 48 Q12 36 24 26 Q28 12 46 14 Q60 6 72 18 Q88 22 82 40 Q88 52 72 56 Q56 64 38 58 Q22 60 22 48 Z" fill="#f3b8c6" stroke="#8a4b5c" stroke-width="2"/>
        <circle cx="36" cy="30" r="14" fill="#fbd2dc"/>
        <circle cx="62" cy="28" r="13" fill="#f8c2d0"/>
        <circle cx="50" cy="42" r="12" fill="#ffe2e9"/>
        <circle cx="28" cy="42" r="9" fill="#f6bfd0"/>
        <circle cx="72" cy="40" r="9" fill="#f7c6d4"/>
        <circle cx="42" cy="22" r="2.2" fill="#fff5f7"/><circle cx="64" cy="21" r="2" fill="#fff5f7"/>
        <ellipse cx="22" cy="68" rx="3" ry="1.8" transform="rotate(-24 22 68)" fill="#f8bccb"/>
        <ellipse cx="78" cy="62" rx="2.8" ry="1.6" transform="rotate(30 78 62)" fill="#fbd0db"/>
      </svg>`;
    case "tree_oak":
      return `<svg ${a}>
        <path d="M43 96 L46 56 L54 56 L58 96 Z" fill="#825a3c" stroke="#3b281c" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M18 52 Q10 38 24 28 Q28 12 50 12 Q72 12 76 28 Q90 38 82 52 Q72 64 50 62 Q28 64 18 52 Z" fill="#5e8d58" stroke="#2f4d2c" stroke-width="2.2"/>
        <circle cx="34" cy="36" r="16" fill="#76a868"/>
        <circle cx="64" cy="36" r="15" fill="#6a9b5f"/>
        <circle cx="50" cy="24" r="15" fill="#8bc079"/>
        <circle cx="42" cy="22" r="3" fill="#a8d694"/><circle cx="62" cy="32" r="2.5" fill="#a8d694"/>
        <circle cx="31" cy="44" r="3" fill="#d96a54"/><circle cx="66" cy="42" r="2.8" fill="#d96a54"/><circle cx="52" cy="34" r="2.5" fill="#e6896c"/>
      </svg>`;
    case "tree_pine":
      return `<svg ${a}>
        <rect x="44" y="76" width="12" height="20" rx="2" fill="#765138" stroke="#3a271a" stroke-width="2"/>
        <polygon points="50,36 14,78 86,78" fill="#46705c" stroke="#263f33" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="50,22 20,60 80,60" fill="#57886e" stroke="#263f33" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="50,8 27,42 73,42" fill="#6ea183" stroke="#263f33" stroke-width="2" stroke-linejoin="round"/>
        <path d="M40 28 Q50 32 60 28" fill="none" stroke="#f2f6f0" stroke-width="3" stroke-linecap="round"/>
        <path d="M31 50 Q50 56 69 50" fill="none" stroke="#f2f6f0" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`;
    case "tree_autumn":
      return `<svg ${a}>
        <path d="M44 96 L46 58 L54 58 L57 96 Z" fill="#6f4d36" stroke="#362317" stroke-width="2.2"/>
        <path d="M18 52 Q12 36 26 26 Q32 10 52 12 Q74 10 78 28 Q90 40 80 54 Q66 64 48 62 Q28 64 18 52 Z" fill="#c75e3c" stroke="#6d2d1d" stroke-width="2.2"/>
        <circle cx="34" cy="36" r="15" fill="#de7844"/>
        <circle cx="64" cy="34" r="14" fill="#d9673c"/>
        <circle cx="50" cy="24" r="14" fill="#f0a84b"/>
        <ellipse cx="26" cy="70" rx="3.4" ry="1.8" transform="rotate(20 26 70)" fill="#e89444"/>
        <ellipse cx="75" cy="68" rx="3.2" ry="1.6" transform="rotate(-18 75 68)" fill="#d65d3c"/>
      </svg>`;
    case "bush_rose":
      return `<svg ${a}>
        <path d="M10 92 Q8 66 26 60 Q36 46 52 50 Q68 44 76 60 Q94 66 90 92 Z" fill="#5e8c57" stroke="#2d4c2a" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M18 90 Q24 64 48 66 Q72 62 82 90 Z" fill="#77a86a"/>
        ${[[28,70],[48,60],[68,72],[40,78],[60,82]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="6.5" fill="#d95866" stroke="#7c2832" stroke-width="1.6"/><circle cx="${x-1}" cy="${y-1}" r="2.6" fill="#f49aa2"/>`).join("")}
      </svg>`;
    case "flower_sunflower":
      return `<svg ${a}>
        <path d="M30 96 L32 54 M52 96 L50 38 M72 96 L70 58" stroke="#538243" stroke-width="4.5" stroke-linecap="round"/>
        <ellipse cx="24" cy="74" rx="10" ry="5" transform="rotate(-24 24 74)" fill="#6da155" stroke="#315226" stroke-width="1.6"/>
        <ellipse cx="62" cy="70" rx="10" ry="5" transform="rotate(26 62 70)" fill="#6da155" stroke="#315226" stroke-width="1.6"/>
        ${[[32,52,14],[50,36,18],[70,56,14]].map(([cx,cy,r]) => {
          let petals = "";
          for (let i = 0; i < 10; i++) {
            const ang = (i * 36) * Math.PI / 180;
            petals += `<ellipse cx="${(cx + Math.cos(ang)*(r*0.72)).toFixed(1)}" cy="${(cy + Math.sin(ang)*(r*0.72)).toFixed(1)}" rx="${(r*0.42).toFixed(1)}" ry="${(r*0.22).toFixed(1)}" transform="rotate(${i*36} ${(cx+Math.cos(ang)*(r*0.72)).toFixed(1)} ${(cy+Math.sin(ang)*(r*0.72)).toFixed(1)})" fill="#f4c242" stroke="#b57d18" stroke-width="1"/>`;
          }
          return petals + `<circle cx="${cx}" cy="${cy}" r="${(r*0.45).toFixed(1)}" fill="#6b4226" stroke="#3b2212" stroke-width="1.5"/>`;
        }).join("")}
      </svg>`;
    case "flower_lavender":
      return `<svg ${a}>
        <ellipse cx="50" cy="92" rx="34" ry="8" fill="#6b9659" opacity="0.7"/>
        ${[22,34,46,56,68,78].map((x, i) => {
          const top = 26 + (i % 3) * 8;
          return `<line x1="${x}" y1="92" x2="${x + (i%2?2:-2)}" y2="${top}" stroke="#5c8452" stroke-width="2.8" stroke-linecap="round"/>`
            + [0,7,14,21,28].map((dy, j) => `<ellipse cx="${x + (j%2?2.4:-2.4)}" cy="${top + dy}" rx="4.2" ry="3.2" fill="${j<2?"#b496e0":"#8d6bc2"}" stroke="#553c82" stroke-width="0.9"/>`).join("");
        }).join("")}
      </svg>`;
    case "flower_daisy":
      return `<svg ${a}>
        <path d="M18 94 Q28 74 50 76 Q72 74 82 94 Z" fill="#77a362" stroke="#3e6132" stroke-width="2"/>
        ${[[28,74,10],[48,64,12],[68,72,10],[40,80,8.5],[60,82,8.5]].map(([cx,cy,r]) => {
          let ps = "";
          for (let i = 0; i < 6; i++) {
            const ang = (i * 60) * Math.PI / 180;
            ps += `<circle cx="${(cx+Math.cos(ang)*r*0.58).toFixed(1)}" cy="${(cy+Math.sin(ang)*r*0.58).toFixed(1)}" r="${(r*0.42).toFixed(1)}" fill="#fffaf0" stroke="#c9bfa8" stroke-width="1"/>`;
          }
          return ps + `<circle cx="${cx}" cy="${cy}" r="${(r*0.36).toFixed(1)}" fill="#f2bd46"/>`;
        }).join("")}
      </svg>`;
    case "lamp_town":
      return `<svg ${a}>
        <circle cx="50" cy="28" r="22" fill="#ffe89c" opacity="0.34"/>
        <rect x="40" y="88" width="20" height="8" rx="3" fill="#5e544c" stroke="#2d2620" stroke-width="2"/>
        <rect x="46" y="38" width="8" height="52" fill="#4f4944" stroke="#2d2620" stroke-width="2"/>
        <polygon points="36,36 64,36 59,18 41,18" fill="#ffe599" stroke="#3b2f24" stroke-width="2.2"/>
        <polygon points="33,18 67,18 50,6" fill="#46413c" stroke="#26211c" stroke-width="2"/>
        <rect x="42" y="21" width="16" height="12" rx="2" fill="#fff7d4"/>
      </svg>`;
    case "bench_wood":
      return `<svg ${a}>
        <rect x="16" y="64" width="6" height="30" rx="2" fill="#52463d" stroke="#2a221c" stroke-width="1.8"/>
        <rect x="78" y="64" width="6" height="30" rx="2" fill="#52463d" stroke="#2a221c" stroke-width="1.8"/>
        <rect x="10" y="42" width="80" height="11" rx="3" fill="#b47e4f" stroke="#4f331d" stroke-width="2"/>
        <rect x="10" y="55" width="80" height="9" rx="3" fill="#a26d42" stroke="#4f331d" stroke-width="2"/>
        <rect x="6" y="68" width="88" height="12" rx="3" fill="#c9935f" stroke="#4f331d" stroke-width="2.2"/>
      </svg>`;
    case "arch_bridge":
      return `<svg ${a}>
        <path d="M6 88 Q50 38 94 88 L94 94 L78 94 Q50 58 22 94 L6 94 Z" fill="#b88456" stroke="#4e321b" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M10 80 Q50 30 90 80" fill="none" stroke="#8f603a" stroke-width="5" stroke-linecap="round"/>
        <path d="M14 70 Q50 22 86 70" fill="none" stroke="#d9b484" stroke-width="3.5" stroke-linecap="round"/>
        ${[22,36,50,64,78].map((x,i) => `<line x1="${x}" y1="${78-[0,15,20,15,0][i]}" x2="${x}" y2="${66-[0,15,20,15,0][i]}" stroke="#6b4428" stroke-width="3"/>`).join("")}
      </svg>`;
    case "stone_lantern":
      return `<svg ${a}>
        <rect x="30" y="88" width="40" height="8" rx="3" fill="#9a958b" stroke="#45413b" stroke-width="2"/>
        <rect x="42" y="56" width="16" height="32" fill="#b5afa4" stroke="#45413b" stroke-width="2"/>
        <rect x="34" y="34" width="32" height="22" rx="2" fill="#cbc5b8" stroke="#45413b" stroke-width="2"/>
        <rect x="42" y="39" width="16" height="12" rx="2" fill="#ffe194"/>
        <polygon points="20,34 80,34 62,16 38,16" fill="#9e9990" stroke="#45413b" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="50" cy="12" r="5" fill="#b5afa4" stroke="#45413b" stroke-width="1.8"/>
      </svg>`;
    case "signpost":
      return `<svg ${a}>
        <rect x="45" y="16" width="10" height="80" rx="2" fill="#8c613d" stroke="#3c2817" stroke-width="2.2"/>
        <polygon points="18,26 78,26 88,36 78,46 18,46" fill="#f0d9a8" stroke="#593c22" stroke-width="2"/>
        <polygon points="82,52 22,52 12,62 22,72 82,72" fill="#dce8cc" stroke="#3c5534" stroke-width="2"/>
        <line x1="28" y1="36" x2="68" y2="36" stroke="#8a6d45" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="32" y1="62" x2="72" y2="62" stroke="#5b7a52" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`;
    case "fence_wood":
      return `<svg ${a}>
        <rect x="8" y="54" width="84" height="8" rx="2" fill="#e6dac4" stroke="#6d563f" stroke-width="2"/>
        <rect x="8" y="72" width="84" height="8" rx="2" fill="#dcccb0" stroke="#6d563f" stroke-width="2"/>
        ${[16,38,60,82].map((x) => `<path d="M${x-6} 94 L${x-6} 46 L${x} 36 L${x+6} 46 L${x+6} 94 Z" fill="#f4ebda" stroke="#6d563f" stroke-width="2" stroke-linejoin="round"/>`).join("")}
      </svg>`;
    case "chalkboard":
      return `<svg ${a}>
        <rect x="8" y="16" width="84" height="58" rx="4" fill="#9c6a42" stroke="#472d18" stroke-width="2.6"/>
        <rect x="14" y="22" width="72" height="46" rx="2" fill="#355e4c"/>
        <path d="M22 36 L44 36 M22 48 L60 48 M22 58 L38 58" stroke="#e9f2ea" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>
        <circle cx="72" cy="40" r="8" fill="none" stroke="#f7dc84" stroke-width="2"/>
        <rect x="14" y="74" width="10" height="20" fill="#7c5230"/><rect x="76" y="74" width="10" height="20" fill="#7c5230"/>
      </svg>`;
    case "bookshelf":
      return `<svg ${a}>
        <rect x="14" y="12" width="72" height="82" rx="4" fill="#9a6b42" stroke="#442c17" stroke-width="2.4"/>
        <rect x="20" y="20" width="60" height="20" fill="#5e3e24"/><rect x="20" y="46" width="60" height="20" fill="#5e3e24"/><rect x="20" y="72" width="60" height="16" fill="#5e3e24"/>
        <rect x="22" y="23" width="8" height="17" fill="#d46c5c"/><rect x="31" y="25" width="7" height="15" fill="#e6ba5c"/><rect x="39" y="22" width="9" height="18" fill="#5c9882"/><rect x="52" y="24" width="8" height="16" fill="#6d92c0"/>
        <rect x="24" y="49" width="9" height="17" fill="#9882b8"/><rect x="35" y="48" width="8" height="18" fill="#d98e54"/><rect x="48" y="51" width="10" height="15" fill="#70a372"/><rect x="62" y="49" width="8" height="17" fill="#e3a6b0"/>
      </svg>`;
    case "flag_bunting":
      return `<svg ${a}>
        <path d="M4 22 Q50 54 96 22" fill="none" stroke="#5a3d28" stroke-width="2.6"/>
        <polygon points="10,27 24,35 16,52" fill="#d95f52" stroke="#6b2822" stroke-width="1.4"/>
        <polygon points="27,36 42,41 34,58" fill="#f0c354" stroke="#856314" stroke-width="1.4"/>
        <polygon points="45,41 60,40 53,58" fill="#5fa185" stroke="#265441" stroke-width="1.4"/>
        <polygon points="62,39 77,34 71,52" fill="#6b9bc4" stroke="#274c6b" stroke-width="1.4"/>
        <polygon points="79,32 92,24 89,44" fill="#e599a8" stroke="#7d3b4b" stroke-width="1.4"/>
      </svg>`;
    default:
      return "";
  }
}

// === 六大豐富多層次紙雕背景（含樹叢、花朵、建築剪影、窗景、石磚／木板地面，告別單調色塊！） ===
export function renderBackdropSceneryHtml(backdropId) {
  const id = String(backdropId || "plaza");
  const farSvg = (() => {
    if (id === "harbor") {
      return `<svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" class="tt-th-scenery-svg">
        <path d="M0 160 Q140 90 320 130 Q520 80 720 125 Q960 75 1200 135 L1200 220 L0 220 Z" fill="#6a9db5" opacity="0.58"/>
        <g transform="translate(960,55)"><rect x="0" y="34" width="38" height="106" fill="#f7eed8" stroke="#5b6d78" stroke-width="2.5"/><rect x="-3" y="66" width="44" height="20" fill="#c95b4e"/><polygon points="-4,34 42,34 19,6" fill="#c95b4e"/><circle cx="19" cy="24" r="7" fill="#ffeaa0"/></g>
        <g transform="translate(180,104)" opacity="0.88"><polygon points="0,34 84,34 72,50 12,50" fill="#8c5a3c"/><polygon points="36,32 36,0 64,26" fill="#fcf7ea" stroke="#5b6d78" stroke-width="2"/><polygon points="33,32 33,10 12,28" fill="#efe4cc"/></g>
        <path d="M0 168 Q60 156 120 168 T240 168 T360 168 T480 168 T600 168 T720 168 T840 168 T960 168 T1080 168 T1200 168 L1200 220 L0 220 Z" fill="#4f92b3" opacity="0.82"/>
        <path d="M0 186 Q75 176 150 186 T300 186 T450 186 T600 186 T750 186 T900 186 T1050 186 T1200 186 L1200 220 L0 220 Z" fill="#7ab8cf" opacity="0.65"/>
      </svg>`;
    }
    if (id === "math") {
      return `<svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" class="tt-th-scenery-svg">
        <path d="M0 190 L140 86 L290 165 L480 62 L690 155 L880 78 L1080 162 L1200 110 L1200 220 L0 220 Z" fill="#8ca38a" opacity="0.65"/>
        <g transform="translate(880,46)" opacity="0.88"><rect x="10" y="34" width="60" height="110" fill="#efe5d0" stroke="#6d5c46" stroke-width="2.5"/><polygon points="4,34 76,34 40,2" fill="#c98448"/><circle cx="40" cy="70" r="16" fill="#fffaf0" stroke="#96744c" stroke-width="3"/><line x1="40" y1="70" x2="40" y2="59" stroke="#5a432a" stroke-width="2.5"/><line x1="40" y1="70" x2="49" y2="74" stroke="#5a432a" stroke-width="2.5"/></g>
        <g transform="translate(170,110)" opacity="0.6"><polygon points="0,70 42,0 84,70" fill="#e6be6c" stroke="#7c5f28" stroke-width="2"/><polygon points="100,70 100,16 146,70" fill="#d48c6a" stroke="#6b3e28" stroke-width="2"/></g>
      </svg>`;
    }
    if (id === "eco") {
      return `<svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" class="tt-th-scenery-svg">
        <path d="M0 160 Q180 70 410 130 Q640 55 890 125 Q1060 80 1200 128 L1200 220 L0 220 Z" fill="#6b9f7a" opacity="0.68"/>
        <g transform="translate(540,68)" opacity="0.78"><path d="M0 100 Q58 0 116 100 Z" fill="#d8f0e4" stroke="#4d826c" stroke-width="3"/><path d="M26 100 Q58 24 90 100" fill="none" stroke="#4d826c" stroke-width="2"/><line x1="58" y1="48" x2="58" y2="100" stroke="#4d826c" stroke-width="2"/></g>
        <g transform="translate(160,72)" opacity="0.86"><rect x="44" y="64" width="12" height="58" fill="#efe6d4" stroke="#546b5c" stroke-width="2"/><g transform="translate(50,64)"><line x1="0" y1="0" x2="0" y2="-36" stroke="#fcf9f0" stroke-width="5" stroke-linecap="round"/><line x1="0" y1="0" x2="32" y2="18" stroke="#fcf9f0" stroke-width="5" stroke-linecap="round"/><line x1="0" y1="0" x2="-32" y2="18" stroke="#fcf9f0" stroke-width="5" stroke-linecap="round"/><circle r="5" fill="#6b9e78"/></g></g>
      </svg>`;
    }
    if (id === "night_forest") {
      return `<svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" class="tt-th-scenery-svg">
        <path d="M0 175 Q220 75 460 140 Q720 65 980 135 Q1110 95 1200 130 L1200 220 L0 220 Z" fill="#23384a" opacity="0.85"/>
        ${[90,150,230,360,490,690,820,930,1040,1115].map((x, i) => {
          const h = 76 + (i % 3) * 28;
          return `<polygon points="${x},${196-h} ${x-28},202 ${x+28},202" fill="${i%2?"#2e4e4a":"#385c54"}" opacity="0.9"/>`;
        }).join("")}
        ${[[140,86],[390,62],[610,94],[790,52],[1010,78]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff09c" opacity="0.85"/>`).join("")}
      </svg>`;
    }
    if (id === "classroom") {
      return `<svg viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" class="tt-th-scenery-svg">
        <rect x="0" y="0" width="1200" height="240" fill="#f3e5c8"/>
        <rect x="0" y="176" width="1200" height="64" fill="#d9be94" opacity="0.55"/>
        <g transform="translate(80,26)"><rect width="170" height="128" rx="6" fill="#b4d9ea" stroke="#966a42" stroke-width="8"/><line x1="85" y1="0" x2="85" y2="128" stroke="#966a42" stroke-width="6"/><line x1="0" y1="64" x2="170" y2="64" stroke="#966a42" stroke-width="6"/><circle cx="132" cy="36" r="14" fill="#ffe794"/></g>
        <g transform="translate(410,34)"><rect width="380" height="124" rx="6" fill="#9c6a42"/><rect x="12" y="12" width="356" height="100" rx="2" fill="#355e4c"/><path d="M40 46 L150 46 M40 68 L220 68 M40 90 L130 90" stroke="#e8f3eb" stroke-width="4" stroke-linecap="round" opacity="0.82"/><circle cx="300" cy="60" r="24" fill="none" stroke="#f6db82" stroke-width="3.5"/></g>
        <g transform="translate(950,26)"><rect width="170" height="128" rx="6" fill="#b4d9ea" stroke="#966a42" stroke-width="8"/><line x1="85" y1="0" x2="85" y2="128" stroke="#966a42" stroke-width="6"/><line x1="0" y1="64" x2="170" y2="64" stroke="#966a42" stroke-width="6"/></g>
      </svg>`;
    }
    // Default: plaza (主鎮廣場剪影：鐘樓、歐風小屋、遠山、飄瓣)
    return `<svg viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" class="tt-th-scenery-svg">
      <path d="M0 165 Q190 78 400 135 Q640 66 890 126 Q1060 88 1200 130 L1200 220 L0 220 Z" fill="#8fa883" opacity="0.62"/>
      <g transform="translate(150,76)" opacity="0.85"><rect x="0" y="34" width="76" height="86" fill="#f3e5cb" stroke="#7d6448" stroke-width="2.2"/><polygon points="-8,34 84,34 38,0" fill="#c46d58"/><rect x="18" y="54" width="16" height="22" fill="#ffe89c"/><rect x="44" y="54" width="16" height="22" fill="#ffe89c"/></g>
      <g transform="translate(550,26)" opacity="0.86"><rect x="8" y="40" width="54" height="128" fill="#ebe0c8" stroke="#7d6850" stroke-width="2.2"/><polygon points="0,40 70,40 35,2" fill="#4f6473"/><circle cx="35" cy="70" r="15" fill="#fffaf0" stroke="#c89a48" stroke-width="3"/><line x1="35" y1="70" x2="35" y2="60" stroke="#4a3a2c" stroke-width="2"/><line x1="35" y1="70" x2="43" y2="73" stroke="#4a3a2c" stroke-width="2"/></g>
      <g transform="translate(940,80)" opacity="0.86"><rect x="0" y="30" width="90" height="82" fill="#f2dfc0" stroke="#7d6448" stroke-width="2.2"/><polygon points="-10,30 100,30 45,0" fill="#5e8780"/><rect x="20" y="48" width="22" height="28" fill="#ffe89c"/><rect x="52" y="48" width="22" height="28" fill="#ffe89c"/></g>
    </svg>`;
  })();

  const nearSvg = (() => {
    if (id === "classroom") return "";
    const flowerPalette = id === "night_forest" ? ["#fff1a8", "#9cd8c8", "#c8b2f0"] : (id === "eco" ? ["#ffd768", "#fff8ea", "#ee9cae"] : ["#f8b8c8", "#fff7e2", "#f6cb5a"]);
    const bushCol = id === "night_forest" ? "#34574e" : (id === "eco" ? "#5f9868" : "#6ea162");
    const bushHi = id === "night_forest" ? "#4b7569" : (id === "eco" ? "#7cb87e" : "#8abf79");
    return `<svg viewBox="0 0 1200 130" preserveAspectRatio="xMidYMax slice" class="tt-th-scenery-svg">
      <path d="M0 130 L0 84 Q80 54 170 86 Q250 62 340 94 Q460 72 580 102 Q720 68 850 98 Q960 60 1060 88 Q1135 58 1200 84 L1200 130 Z" fill="${bushCol}" opacity="0.92"/>
      <path d="M0 130 L0 98 Q90 74 200 104 Q380 86 540 112 Q740 86 920 108 Q1060 80 1200 100 L1200 130 Z" fill="${bushHi}" opacity="0.82"/>
      ${[[54,96],[112,86],[194,102],[288,96],[412,106],[520,108],[680,104],[784,96],[910,102],[1025,92],[1120,88],[1165,104]].map(([x,y], i) => `
        <circle cx="${x}" cy="${y}" r="${4.8 + (i%2)*1.6}" fill="${flowerPalette[i%3]}"/>
        <circle cx="${x}" cy="${y}" r="1.8" fill="#d99a32"/>
      `).join("")}
    </svg>`;
  })();

  return { farSvg, nearSvg };
}
