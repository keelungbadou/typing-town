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
