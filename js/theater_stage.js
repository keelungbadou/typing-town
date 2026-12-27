// 《紙雕小鎮：小鎮劇場》Cinetic 橫向 2.5D 紙偶戲台渲染引擎
// 支援：多層視差紙雕佈景（花草樹木／建築剪影／地板紋理）、真實運鏡（推近／拉遠／左右搖鏡／震動／追光）、
//       真實 X 座標跨台走位與進出鏡（左／右翼偷看、飛奔穿越、飛天浮起）、拋物線投擲物品與天降物品！

import {
  THEATER_PROPS,
  THEATER_ACTION_IDS,
  getTheaterActorById,
  getTheaterBackdropById,
  getTheaterRhetoricDef,
} from "./theater_data.js";
import {
  renderActorPortraitHtml,
  ensureTheaterRealCutouts,
  renderWardrobeCellHtml,
  renderScenicPropHtml,
  renderBackdropSceneryHtml,
} from "./theater_puppets.js";
import { filterCastAndPropsByProse } from "./theater_parser.js";
import { theaterAudio } from "./theater_audio.js";

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const PAPER_COLORS = ["#f4c752", "#e36c5b", "#6cb89a", "#fff6df", "#7caad6", "#e8a2b2"];
const MS_PER_SEC = 1000;

export function createTheaterStage(hostEl, {
  backdropId = "plaza",
  castIds = [],
  castFlips = {},
  stageProps = [],
  editableProps = false,
  backstageMode = false,
  onBackstageRemove = null,
  onBackstageJumpTab = null,
  onPropMove = null,
  onPropUpdate = null,
  onPropRemove = null,
  onActorUpdate = null,
  onActorRemove = null,
  onStatus = null,
} = {}) {
  if (!hostEl) return null;
  let _bgId = backdropId;
  let _baseCast = [...new Set(castIds || [])].slice(0, 4);
  let _baseCastFlips = (castFlips && typeof castFlips === "object") ? { ...castFlips } : {};
  let _renderedCast = [..._baseCast];
  let _placedProps = Array.isArray(stageProps) ? [...stageProps] : [];
  let _backstageState = null;
  let _selectedPropId = "";
  let _selectedActorId = "";
  let _tier = 1;
  let _timers = [];
  let _rafIds = new Set();
  let _playing = false;
  let _disposed = false;
  let _scriptQueue = [];
  let _scriptIdx = 0;
  let _actorPos = new Map(); // actorId -> percentage X (0..100, offscreen -16 / 116)
  let _actorFacing = new Map(); // actorId -> 1 | -1
  let _camState = { x: 0, zoom: 1, spotX: 50 };

  hostEl.innerHTML = `
    <div class="tt-th-stage-box is-tier-1" id="thStageRoot" data-bg="${esc(backdropId)}">
      <div class="tt-th-cam-world" id="thCamWorld">
        <div class="tt-th-sky" id="thSkyLayer">
          <div class="tt-th-celestial" id="thCelestial">☀️</div>
          <div class="tt-th-cloud c1">☁️</div>
          <div class="tt-th-cloud c2">☁️</div>
          <div class="tt-th-cloud c3">☁️</div>
          <div class="tt-th-stars" aria-hidden="true">✦ ✧ · ✦ · ✧</div>
        </div>
        <img class="tt-th-bg-img hidden" id="thBgImg" alt="" draggable="false" />
        <div class="tt-th-far-scenery" id="thFarScenery" aria-hidden="true"></div>
        <div class="tt-th-hills-back" id="thHillsBack"></div>
        <div class="tt-th-near-scenery" id="thNearScenery" aria-hidden="true"></div>
        <div class="tt-th-hills" id="thHillsFront"></div>
        <div class="tt-th-paper-grain" aria-hidden="true"></div>
        <div class="tt-th-props-layer" id="thPropsLayer"></div>
        <div class="tt-th-light-rig" id="thLightRig" aria-hidden="true">
          <div class="tt-th-spot main" id="thMainSpot"></div>
          <div class="tt-th-spot left"></div>
          <div class="tt-th-spot right"></div>
          <div class="tt-th-spot track" id="thTrackSpot"></div>
          <div class="tt-th-dual-warm"></div>
          <div class="tt-th-dual-cool"></div>
          <div class="tt-th-vignette"></div>
        </div>
        <div class="tt-th-actors-row" id="thActorsRow"></div>
        <div class="tt-th-proj-layer" id="thProjLayer" aria-hidden="true"></div>
        <div class="tt-th-fx-layer" id="thFxLayer" aria-hidden="true"></div>
        <div class="tt-th-floor" id="thFloorLayer">
          <div class="tt-th-floor-tex" aria-hidden="true"></div>
          <div class="tt-th-footlights" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
        </div>
      </div>
      <div class="tt-th-narrate-hud hidden" id="thNarrateHud" role="status" aria-live="polite">
        <span class="tt-th-narrate-tag">📖 旁白</span>
        <span class="tt-th-narrate-text" id="thNarrateText"></span>
      </div>
      <div class="tt-th-curtain-side left" id="thCurtainL"></div>
      <div class="tt-th-curtain-side right" id="thCurtainR"></div>
      <div class="tt-th-backstage hidden" id="thBackstageBoard" aria-label="舞台後台準備區"></div>
      <div class="tt-th-curtain-top"></div>
    </div>
  `;

  const root = hostEl.querySelector("#thStageRoot");
  const backstageEl = hostEl.querySelector("#thBackstageBoard");
  const camWorld = hostEl.querySelector("#thCamWorld");
  const skyEl = hostEl.querySelector("#thSkyLayer");
  const celEl = hostEl.querySelector("#thCelestial");
  const bgImgEl = hostEl.querySelector("#thBgImg");
  const farScenery = hostEl.querySelector("#thFarScenery");
  const nearScenery = hostEl.querySelector("#thNearScenery");
  const hillsBack = hostEl.querySelector("#thHillsBack");
  const hillsFront = hostEl.querySelector("#thHillsFront");
  const floorEl = hostEl.querySelector("#thFloorLayer");
  const propsLayer = hostEl.querySelector("#thPropsLayer");
  const actorsRow = hostEl.querySelector("#thActorsRow");
  const projLayer = hostEl.querySelector("#thProjLayer");
  const fxLayer = hostEl.querySelector("#thFxLayer");
  const narrateEl = hostEl.querySelector("#thNarrateHud");
  const narrateTextEl = hostEl.querySelector("#thNarrateText");

  function showNarration(text) {
    if (_disposed || !narrateEl || !narrateTextEl) return;
    const line = String(text || "").trim();
    if (!line) { hideNarration(); return; }
    narrateTextEl.textContent = line;
    narrateEl.classList.remove("hidden", "is-in");
    void narrateEl.offsetWidth;
    narrateEl.classList.add("is-in");
  }

  function hideNarration() {
    if (!narrateEl || !narrateTextEl) return;
    narrateEl.classList.add("hidden");
    narrateEl.classList.remove("is-in");
    narrateTextEl.textContent = "";
  }

  function avoidActorOverlap(actorId, desiredX) {
    let x = Math.max(8, Math.min(92, desiredX));
    const others = [];
    for (const [id, pos] of _actorPos.entries()) {
      if (id === actorId) continue;
      if (pos >= 0 && pos <= 100) others.push(pos);
    }
    const minSep = 16;
    const isTooClose = (cand) => others.some((p) => Math.abs(p - cand) < minSep);
    if (!isTooClose(x)) return x;
    for (const offset of [minSep, -minSep, minSep * 1.4, -minSep * 1.4, 26, -26]) {
      const cand = Math.max(8, Math.min(92, x + offset));
      if (!isTooClose(cand)) return cand;
    }
    return x;
  }

  const clearTimers = () => {
    for (const id of _timers) clearTimeout(id);
    _timers = [];
    for (const rid of _rafIds) cancelAnimationFrame(rid);
    _rafIds.clear();
  };
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      if (_disposed) return;
      fn();
    }, ms);
    _timers.push(id);
    return id;
  };

  function getDefaultSlotX(idx, total) {
    const n = Math.max(1, total);
    if (n === 1) return 50;
    if (n === 2) return idx === 0 ? 28 : 72;
    if (n === 3) return [22, 50, 78][idx] ?? 50;
    return [16, 39, 62, 84][idx] ?? 50;
  }

  function applyCamera(patch = {}) {
    if (_disposed || !camWorld) return;
    if (typeof patch.zoom === "number") _camState.zoom = Math.max(1.0, Math.min(1.36, patch.zoom));
    const maxPan = ((_camState.zoom - 1) / 2) * 100 / Math.max(1, _camState.zoom);
    if (typeof patch.x === "number") _camState.x = Math.max(-maxPan, Math.min(maxPan, patch.x));
    else _camState.x = Math.max(-maxPan, Math.min(maxPan, _camState.x));
    if (typeof patch.spotX === "number") _camState.spotX = Math.max(6, Math.min(94, patch.spotX));
    root.style.setProperty("--cam-x", `${_camState.x.toFixed(2)}%`);
    root.style.setProperty("--cam-zoom", _camState.zoom.toFixed(3));
    root.style.setProperty("--spot-x", `${_camState.spotX.toFixed(1)}%`);
  }

  function resetCamera() {
    root.classList.remove("fx-cam-shake", "fx-spot-track");
    applyCamera({ x: 0, zoom: 1, spotX: 50 });
  }

  function applyBackdrop(id) {
    if (_disposed) return;
    _bgId = id;
    const bg = getTheaterBackdropById(id);
    root.dataset.bg = bg.id;
    const hasImg = Boolean(bg.img && /^assets\/theater_backdrops\/[a-z0-9_]+\.webp$/i.test(bg.img));
    root.classList.toggle("has-bg-img", hasImg);
    skyEl.style.background = `linear-gradient(180deg, ${bg.sky[0]} 0%, ${bg.sky[1]} 100%)`;
    floorEl.style.background = bg.floor;
    root.dataset.mood = bg.mood || "day";
    if (hasImg && bgImgEl) {
      bgImgEl.src = bg.img;
      bgImgEl.classList.remove("hidden");
      hillsBack.style.background = "transparent";
      hillsFront.style.background = "transparent";
      if (farScenery) farScenery.innerHTML = "";
      if (nearScenery) nearScenery.innerHTML = "";
    } else {
      if (bgImgEl) { bgImgEl.removeAttribute("src"); bgImgEl.classList.add("hidden"); }
      hillsBack.style.background = bg.id === "classroom" ? "transparent" : `linear-gradient(180deg, ${bg.hills[0]} 0%, ${bg.hills[1]} 100%)`;
      hillsFront.style.background = bg.id === "classroom" ? "transparent" : `linear-gradient(180deg, ${bg.hills[1]} 0%, ${bg.hills[0]} 100%)`;
      celEl.textContent = bg.mood === "night" ? "🌙" : (bg.mood === "warm" ? "💡" : "☀️");
      const sc = renderBackdropSceneryHtml(bg.id);
      if (farScenery) farScenery.innerHTML = sc.farSvg;
      if (nearScenery) nearScenery.innerHTML = sc.nearSvg;
    }
    syncStatus();
  }

  function syncStatus(label = "") {
    if (_disposed) return;
    root.classList.toggle("is-tier-1", _tier <= 1);
    root.classList.toggle("is-tier-2", _tier === 2);
    root.classList.toggle("is-tier-3", _tier >= 3);
    if (label) onStatus?.({ text: label, tone: "play" });
  }

  const PROP_SCALES = [0.75, 1, 1.35];
  function normalizePropScale(v) {
    const n = Number(v ?? 1);
    return n <= 0.85 ? 0.75 : (n >= 1.2 ? 1.35 : 1);
  }
  function renderPlacedProps() {
    if (!propsLayer || _disposed) return;
    propsLayer.innerHTML = _placedProps.slice(0, 8).map((p) => {
      const xPct = Math.max(4, Math.min(96, Number(p.x ?? 50)));
      const sc = normalizePropScale(p.scale);
      const flip = p.flipX ? -1 : 1;
      const isFront = Number(p.zOrder) === 1;
      const isScene = p.cat === "scene";
      const isSel = editableProps && _selectedPropId === p.id;
      const safeImg = /^assets\/(?!.*\.\.)[a-z0-9_\/.-]+\.(?:webp|png|jpg|jpeg)$/i.test(String(p.img || "")) ? p.img : "";
      let inner = `<span class="tt-th-sprop-emo">${esc(p.icon || "🎁")}</span>`;
      if (p.atlas && p.cell != null) {
        inner = renderWardrobeCellHtml(p.atlas, p.cell, p.name || "");
      } else if (p.svg) {
        const sHtml = renderScenicPropHtml(p.svg, p.name || "");
        if (sHtml) inner = sHtml;
      } else if (safeImg) {
        inner = `<img src="${esc(safeImg)}" alt="${esc(p.name || "")}" draggable="false" />`;
      }
      const scLabel = sc < 0.9 ? "小" : (sc > 1.1 ? "大" : "中");
      return `
        <div class="tt-th-stage-prop ${isScene ? "is-scene" : ""} ${isFront ? "is-front" : "is-back"} ${editableProps ? "is-editable" : ""} ${isSel ? "is-selected" : ""}" data-sprop-id="${esc(p.id)}" style="left:${xPct}%;" aria-label="${esc(p.name || "")}">
          <div class="tt-th-sprop-inner" style="--sp-scale:${sc};--sp-flip:${flip};">${inner}</div>
          ${isSel ? `
            <div class="tt-th-sprop-bar" role="toolbar" aria-label="道具調整">
              <button type="button" data-sprop-act="size_dn" data-sprop-target="${esc(p.id)}" aria-label="縮小" ${sc <= 0.75 ? "disabled" : ""}>−</button>
              <span class="tt-th-sprop-sz">${scLabel}</span>
              <button type="button" data-sprop-act="size_up" data-sprop-target="${esc(p.id)}" aria-label="放大" ${sc >= 1.35 ? "disabled" : ""}>＋</button>
              <button type="button" data-sprop-act="flip" data-sprop-target="${esc(p.id)}" aria-label="左右翻轉">⇄</button>
              <button type="button" data-sprop-act="layer" data-sprop-target="${esc(p.id)}" aria-label="${isFront ? "移到角色後面" : "移到角色前面"}">${isFront ? "後" : "前"}</button>
              <button type="button" class="is-del" data-sprop-del="${esc(p.id)}" aria-label="移除${esc(p.name || "道具")}">×</button>
            </div>
          ` : (editableProps ? `<button type="button" class="tt-th-sprop-del" data-sprop-del="${esc(p.id)}" aria-label="移除${esc(p.name || "道具")}">×</button>` : "")}
        </div>
      `;
    }).join("");
  }

  if (propsLayer && editableProps) {
    let dragEl = null;
    let dragId = "";
    propsLayer.addEventListener("pointerdown", (e) => {
      const delBtn = e.target.closest("[data-sprop-del]");
      if (delBtn) {
        e.stopPropagation();
        const rid = delBtn.dataset.spropDel;
        _placedProps = _placedProps.filter((x) => x.id !== rid);
        if (_selectedPropId === rid) _selectedPropId = "";
        renderPlacedProps();
        onPropRemove?.(rid);
        return;
      }
      const actBtn = e.target.closest("[data-sprop-act]");
      if (actBtn) {
        e.stopPropagation();
        const act = actBtn.dataset.spropAct;
        const tid = actBtn.dataset.spropTarget;
        const hit = _placedProps.find((x) => x.id === tid);
        if (!hit) return;
        let patch = null;
        if (act === "size_dn" || act === "size_up") {
          const curIdx = PROP_SCALES.indexOf(normalizePropScale(hit.scale));
          const nextIdx = Math.max(0, Math.min(PROP_SCALES.length - 1, curIdx + (act === "size_up" ? 1 : -1)));
          hit.scale = PROP_SCALES[nextIdx];
          patch = { scale: hit.scale };
        } else if (act === "flip") {
          hit.flipX = !hit.flipX;
          patch = { flipX: hit.flipX };
        } else if (act === "layer") {
          hit.zOrder = Number(hit.zOrder) === 1 ? 0 : 1;
          patch = { zOrder: hit.zOrder };
        }
        renderPlacedProps();
        if (patch) onPropUpdate?.(hit.id, patch);
        return;
      }
      const pEl = e.target.closest("[data-sprop-id]");
      if (!pEl) return;
      e.preventDefault();
      dragId = pEl.dataset.spropId;
      if (_selectedPropId !== dragId) {
        _selectedPropId = dragId;
        if (_selectedActorId) { _selectedActorId = ""; renderPuppets(_renderedCast); }
        renderPlacedProps();
        dragEl = propsLayer.querySelector(`[data-sprop-id="${typeof CSS !== "undefined" && CSS.escape ? CSS.escape(dragId) : dragId}"]`);
      } else {
        dragEl = pEl;
      }
      if (dragEl) {
        dragEl.classList.add("is-dragging");
        try { dragEl.setPointerCapture(e.pointerId); } catch {}
      }
    });
    root.addEventListener("pointerdown", (e) => {
      if (_selectedPropId && !e.target.closest("[data-sprop-id]") && !e.target.closest(".tt-th-sprop-bar")) {
        _selectedPropId = "";
        renderPlacedProps();
      }
      if (_selectedActorId && !e.target.closest("[data-actor-id]") && !e.target.closest(".tt-th-actor-bar")) {
        _selectedActorId = "";
        renderPuppets(_renderedCast);
      }
    });
    actorsRow.addEventListener("pointerdown", (e) => {
      if (_playing) return;
      const delBtn = e.target.closest("[data-actor-del]");
      if (delBtn) {
        e.stopPropagation();
        const rid = delBtn.dataset.actorDel;
        _baseCast = _baseCast.filter((id) => id !== rid);
        delete _baseCastFlips[rid];
        if (_selectedActorId === rid) _selectedActorId = "";
        renderPuppets(_baseCast);
        onActorRemove?.(rid);
        return;
      }
      const actBtn = e.target.closest("[data-actor-act]");
      if (actBtn) {
        e.stopPropagation();
        const act = actBtn.dataset.actorAct;
        const tid = actBtn.dataset.actorTarget;
        if (act === "flip" && tid) {
          const nextFlip = !_baseCastFlips[tid];
          _baseCastFlips[tid] = nextFlip;
          const flipVal = nextFlip ? -1 : 1;
          _actorFacing.set(tid, flipVal);
          const pEl = findPuppetEl(tid);
          const ava = pEl?.querySelector(".tt-th-puppet-ava");
          if (ava) ava.style.setProperty("--aflip", String(flipVal));
          onActorUpdate?.(tid, { flipX: nextFlip });
        }
        return;
      }
      const pEl = e.target.closest("[data-actor-id]");
      if (!pEl) return;
      e.stopPropagation();
      const aid = pEl.dataset.actorId;
      if (_selectedPropId) { _selectedPropId = ""; renderPlacedProps(); }
      _selectedActorId = (_selectedActorId === aid) ? "" : aid;
      renderPuppets(_renderedCast);
    });
    propsLayer.addEventListener("pointermove", (e) => {
      if (!dragEl) return;
      const rect = propsLayer.getBoundingClientRect();
      if (!rect.width) return;
      const pct = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
      dragEl.style.left = `${pct.toFixed(1)}%`;
      const hit = _placedProps.find((x) => x.id === dragId);
      if (hit) hit.x = Math.round(pct);
    });
    const endDrag = () => {
      if (!dragEl) return;
      const hit = _placedProps.find((x) => x.id === dragId);
      dragEl.classList.remove("is-dragging");
      dragEl = null;
      if (hit) onPropMove?.(hit.id, hit.x);
      dragId = "";
    };
    propsLayer.addEventListener("pointerup", endDrag);
    propsLayer.addEventListener("pointercancel", endDrag);
  }

  function setActorFacing(el, actorId, dir) {
    if (!el || (dir !== "left" && dir !== "right" && dir !== -1 && dir !== 1)) return;
    const flip = (dir === "left" || dir === -1) ? -1 : 1;
    _actorFacing.set(actorId, flip);
    const ava = el.querySelector(".tt-th-puppet-ava");
    if (ava) ava.style.setProperty("--aflip", String(flip));
  }

  function faceActorsTowardSpeaker(speakerEl, speakerId, speakerExplicitFace = null) {
    const sx = _actorPos.get(speakerId) ?? 50;
    let nearestDist = Infinity;
    let nearestX = null;
    actorsRow.querySelectorAll(".tt-th-puppet").forEach((p) => {
      const pid = p.dataset.actorId;
      if (!pid || pid === speakerId || p.classList.contains("is-offstage")) return;
      const px = _actorPos.get(pid);
      if (typeof px !== "number" || px < 0 || px > 100) return;
      // 其他在場角色自動轉向說話者，避免背對對話
      setActorFacing(p, pid, px > sx ? "left" : "right");
      const d = Math.abs(px - sx);
      if (d < nearestDist) { nearestDist = d; nearestX = px; }
    });
    if (speakerExplicitFace) {
      setActorFacing(speakerEl, speakerId, speakerExplicitFace);
    } else if (nearestX !== null && Math.abs(nearestX - sx) > 3) {
      setActorFacing(speakerEl, speakerId, nearestX < sx ? "left" : "right");
    }
  }

  function setActorX(el, actorId, xPct, durSec = 0) {
    const prev = _actorPos.has(actorId) ? _actorPos.get(actorId) : xPct;
    _actorPos.set(actorId, xPct);
    el.style.transition = durSec > 0 ? `left ${durSec.toFixed(2)}s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease` : "none";
    el.style.left = `${xPct.toFixed(1)}%`;
    el.classList.toggle("is-edge-left", xPct < 22);
    el.classList.toggle("is-edge-right", xPct > 78);
    if (Math.abs(xPct - prev) > 1.5) {
      const flip = xPct < prev ? -1 : 1;
      _actorFacing.set(actorId, flip);
      const ava = el.querySelector(".tt-th-puppet-ava");
      if (ava) ava.style.setProperty("--aflip", String(flip));
    }
  }

  function renderPuppets(castIds) {
    _renderedCast = [...new Set(castIds || [])].slice(0, 4);
    _actorPos.clear();
    _actorFacing.clear();
    const total = _renderedCast.length;
    actorsRow.innerHTML = _renderedCast.map((cid, idx) => {
      const a = getTheaterActorById(cid);
      const x = getDefaultSlotX(idx, total);
      const initFlip = _baseCastFlips[a.id] ? -1 : 1;
      _actorPos.set(a.id, x);
      _actorFacing.set(a.id, initFlip);
      const edgeCls = x < 22 ? "is-edge-left" : (x > 78 ? "is-edge-right" : "");
      const isSel = editableProps && !_playing && _selectedActorId === a.id;
      return `
        <div class="tt-th-puppet ${edgeCls} ${editableProps ? "is-editable" : ""} ${isSel ? "is-selected" : ""}" data-actor-id="${esc(a.id)}" data-render="${esc(a.render)}" data-slot="${idx}" style="left:${x}%;">
          ${isSel ? `
            <div class="tt-th-sprop-bar tt-th-actor-bar" role="toolbar" aria-label="角色調整">
              <button type="button" data-actor-act="flip" data-actor-target="${esc(a.id)}" aria-label="水平翻轉${esc(a.name)}" title="水平翻轉">⇄</button>
              <button type="button" class="is-del" data-actor-del="${esc(a.id)}" aria-label="移除${esc(a.name)}" title="移除角色">×</button>
            </div>
          ` : ""}
          <div class="tt-th-bubble hidden" data-bubble></div>
          <div class="tt-th-emo hidden" data-emo></div>
          <div class="tt-th-prop hidden" data-prop></div>
          <div class="tt-th-puppet-ava" style="--aflip:${initFlip};">${renderActorPortraitHtml(a, { labelled: true })}</div>
          <span class="tt-th-puppet-name">${esc(a.name)}</span>
          <span class="tt-th-stick" aria-hidden="true"></span>
        </div>
      `;
    }).join("");
    ensureTheaterRealCutouts(_renderedCast, () => {
      if (_disposed || _playing) return;
      actorsRow.querySelectorAll(".tt-th-puppet").forEach((el) => {
        const a = getTheaterActorById(el.dataset.actorId);
        const ava = el.querySelector(".tt-th-puppet-ava");
        if (ava && a) ava.innerHTML = renderActorPortraitHtml(a, { labelled: true });
      });
    });
  }

  function clearPuppetActions(el) {
    for (const cls of [...el.classList]) {
      if (cls.startsWith("act-")) el.classList.remove(cls);
    }
    el.classList.remove("is-speaking", "is-offstage");
  }

  function resetEffects() {
    root.classList.remove(
      "fx-nature-alive", "fx-simile-halo", "fx-hyperbole",
      "fx-dual-light", "fx-triple-spot", "fx-turn-flip",
      "fx-cloud-dream", "fx-sensory-wave", "fx-question-zoom",
      "fx-cause-bulb", "fx-exclaim-burst", "fx-spotlight-on",
      "fx-cam-shake", "fx-spot-track"
    );
    resetCamera();
    if (projLayer) projLayer.innerHTML = "";
    fxLayer.innerHTML = "";
    hideNarration();
    actorsRow.querySelectorAll(".tt-th-puppet").forEach((el, idx) => {
      clearPuppetActions(el);
      const x = getDefaultSlotX(idx, _renderedCast.length);
      setActorX(el, el.dataset.actorId, x, 0);
      const initFlip = _baseCastFlips[el.dataset.actorId] ? -1 : 1;
      _actorFacing.set(el.dataset.actorId, initFlip);
      const ava = el.querySelector(".tt-th-puppet-ava");
      if (ava) ava.style.setProperty("--aflip", String(initFlip));
      const b = el.querySelector("[data-bubble]");
      if (b) { b.className = "tt-th-bubble hidden"; b.textContent = ""; }
      const e = el.querySelector("[data-emo]");
      if (e) { e.className = "tt-th-emo hidden"; e.textContent = ""; }
      const p = el.querySelector("[data-prop]");
      if (p) { p.className = "tt-th-prop hidden"; p.textContent = ""; }
    });
  }

  function spawnParticles(items, count = 12, cls = "") {
    const existing = fxLayer.childElementCount;
    const room = Math.max(0, 48 - existing);
    const n = Math.min(count, room);
    if (!n) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const sp = document.createElement("span");
      sp.className = `tt-th-particle ${cls}`;
      if (cls === "is-paper") {
        sp.style.background = PAPER_COLORS[i % PAPER_COLORS.length];
        sp.style.transform = `rotate(${Math.round(Math.random() * 180)}deg)`;
      } else {
        sp.textContent = items[i % items.length];
      }
      sp.style.left = `${8 + Math.random() * 84}%`;
      sp.style.animationDelay = `${(Math.random() * 0.5).toFixed(2)}s`;
      sp.style.animationDuration = `${(1.6 + Math.random() * 0.9).toFixed(2)}s`;
      frag.appendChild(sp);
    }
    fxLayer.appendChild(frag);
  }

  function spawnBurstAt(xPct, yPct, glyph = "💥", count = 5) {
    if (!fxLayer || _disposed) return;
    for (let i = 0; i < count; i++) {
      const sp = document.createElement("span");
      sp.className = "tt-th-burst";
      sp.textContent = i === 0 ? glyph : ["💨", "✨", "⭐"][i % 3];
      const ang = (i / count) * Math.PI * 2;
      sp.style.left = `${xPct}%`;
      sp.style.top = `${yPct}%`;
      sp.style.setProperty("--bx", `${Math.round(Math.cos(ang) * 38)}px`);
      sp.style.setProperty("--by", `${Math.round(Math.sin(ang) * 28 - 10)}px`);
      fxLayer.appendChild(sp);
      later(() => sp.remove(), 680);
    }
  }

  function launchProjectile({ icon = "🥐", fromX = 25, toX = 75, durMs = 680, onImpact = null }) {
    if (!projLayer || _disposed) return;
    const node = document.createElement("span");
    node.className = "tt-th-projectile";
    node.textContent = icon;
    node.style.left = `${fromX}%`;
    node.style.bottom = "32%";
    projLayer.appendChild(node);
    const startTime = performance.now();
    const arcHeight = Math.min(48, Math.max(26, Math.abs(toX - fromX) * 0.72));
    const step = (now) => {
      if (_disposed || !node.isConnected) return;
      const p = Math.min(1, (now - startTime) / Math.max(280, durMs));
      const x = fromX + (toX - fromX) * p;
      const y = 30 + Math.sin(p * Math.PI) * arcHeight;
      const rot = p * (toX >= fromX ? 540 : -540);
      const sc = 0.92 + Math.sin(p * Math.PI) * 0.35;
      node.style.left = `${x.toFixed(2)}%`;
      node.style.bottom = `${y.toFixed(2)}%`;
      node.style.transform = `translate(-50%, 50%) rotate(${rot.toFixed(0)}deg) scale(${sc.toFixed(2)})`;
      if (p < 1) {
        const rid = requestAnimationFrame(step);
        _rafIds.add(rid);
      } else {
        spawnBurstAt(toX, 62, "💫", 5);
        theaterAudio.bonk();
        node.remove();
        onImpact?.();
      }
    };
    theaterAudio.whoosh();
    const rid = requestAnimationFrame(step);
    _rafIds.add(rid);
  }

  function dropPropFromSky({ icon = "🥐", x = 50, durMs = 620, onImpact = null }) {
    if (!projLayer || _disposed) return;
    const node = document.createElement("span");
    node.className = "tt-th-projectile";
    node.textContent = icon;
    node.style.left = `${x}%`;
    node.style.bottom = "112%";
    projLayer.appendChild(node);
    const startTime = performance.now();
    const step = (now) => {
      if (_disposed || !node.isConnected) return;
      const p = Math.min(1, (now - startTime) / Math.max(300, durMs));
      // Gravity fall + quick single bounce!
      let y;
      if (p < 0.72) {
        const u = p / 0.72;
        y = 112 - u * u * 88;
      } else {
        const u = (p - 0.72) / 0.28;
        y = 24 + Math.sin(u * Math.PI) * 14;
      }
      const rot = (1 - p) * -120;
      node.style.bottom = `${y.toFixed(2)}%`;
      node.style.transform = `translate(-50%, 50%) rotate(${rot.toFixed(0)}deg) scale(${(1.12 - p * 0.1).toFixed(2)})`;
      if (p < 1) {
        const rid = requestAnimationFrame(step);
        _rafIds.add(rid);
      } else {
        spawnBurstAt(x, 76, "💨", 4);
        onImpact?.();
        later(() => node.remove(), 950);
      }
    };
    theaterAudio.drop();
    const rid = requestAnimationFrame(step);
    _rafIds.add(rid);
  }

  function triggerRhetoricFx(ids = [], fxList = []) {
    const names = ids.map((id) => getTheaterRhetoricDef(id)).filter(Boolean);
    const fxSet = new Set([...fxList, ...names.map((r) => r.fx).filter(Boolean)]);
    const sfxQueue = [];
    if (fxSet.has("fx_simile_halo")) {
      root.classList.add("fx-simile-halo");
      spawnParticles(["✨", "🌟", "💫"], 8, "is-float");
    }
    if (fxSet.has("fx_nature_alive")) {
      root.classList.add("fx-nature-alive");
      spawnParticles(["🎵", "🌸"], 7, "is-float");
    }
    if (fxSet.has("fx_hyperbole_pop")) {
      root.classList.add("fx-hyperbole");
      sfxQueue.push(() => theaterAudio.boom());
    }
    if (fxSet.has("fx_triple_spot")) {
      root.classList.add("fx-triple-spot");
      sfxQueue.push(() => theaterAudio.drumBeat());
      spawnParticles([], 10, "is-paper");
    }
    if (fxSet.has("fx_question_zoom")) {
      root.classList.add("fx-question-zoom");
      spawnParticles(["❓", "❔"], 4, "is-float");
      sfxQueue.push(() => theaterAudio.question());
    }
    if (fxSet.has("fx_exclaim_burst")) {
      root.classList.add("fx-exclaim-burst");
      spawnParticles([], 8, "is-paper");
    }
    if (fxSet.has("fx_sparkle")) {
      spawnParticles(["✨", "💫", "⭐"], _tier >= 2 ? 10 : 5, "is-float");
      sfxQueue.push(() => theaterAudio.sparkle());
    }
    if (fxSet.has("fx_dual_light")) root.classList.add("fx-dual-light");
    if (fxSet.has("fx_sensory_wave")) {
      root.classList.add("fx-sensory-wave");
      spawnParticles(["〰️", "🌸", "♪"], 8, "is-float");
    }
    if (fxSet.has("fx_cause_bulb")) {
      root.classList.add("fx-cause-bulb");
      spawnParticles(["💡"], 3, "is-float");
    }
    if (fxSet.has("fx_turn_flip")) {
      root.classList.add("fx-turn-flip");
      sfxQueue.push(() => theaterAudio.turnFlip());
    }
    if (fxSet.has("fx_cloud_dream")) {
      root.classList.add("fx-cloud-dream");
      spawnParticles(["☁️", "💭"], 4, "is-float");
    }
    if (fxSet.has("fx_multi_beat")) {
      root.classList.add("fx-triple-spot");
      spawnParticles(["🎞️", "✨"], 5, "is-float");
    }
    if (fxSet.has("fx_bubble_styled")) root.classList.add("fx-spotlight-on");
    if (fxSet.has("fx_confetti") || _tier >= 3) {
      spawnParticles([], 16, "is-paper");
      spawnParticles(["✨", "⭐"], 5, "is-confetti");
    }
    sfxQueue.slice(0, 2).forEach((fn, i) => later(fn, i * 240));
  }

  function findPuppetEl(actorId) {
    const target = String(actorId || "");
    const all = actorsRow.querySelectorAll(".tt-th-puppet");
    for (const el of all) {
      if (el.dataset.actorId === target) return el;
    }
    return null;
  }

  function runAction(act) {
    if (!act || _disposed) return;
    if (act.cmd === "narrate") {
      actorsRow.querySelectorAll(".tt-th-puppet").forEach((p) => {
        p.classList.remove("is-speaking");
        const oldB = p.querySelector("[data-bubble]");
        if (oldB) oldB.className = "tt-th-bubble hidden";
      });
      showNarration(act.text || "");
      theaterAudio.pop();
      return;
    }
    const el = findPuppetEl(act.actor);
    const curX = el ? (_actorPos.get(act.actor) ?? 50) : 50;

    // ── Camera & Lighting commands (work even without a matching puppet) ──
    if (act.cmd === "cam_zoom_in") {
      const targetX = el ? (_actorPos.get(act.actor) ?? 50) : 50;
      const pan = (50 - targetX) * 0.34;
      applyCamera({ zoom: 1.22, x: pan, spotX: targetX });
      theaterAudio.camMove();
      return;
    }
    if (act.cmd === "cam_zoom_out") {
      applyCamera({ zoom: 1.0, x: 0 });
      theaterAudio.camMove();
      return;
    }
    if (act.cmd === "cam_pan_left") {
      applyCamera({ zoom: Math.max(_camState.zoom, 1.26), x: 9.5 });
      theaterAudio.camMove();
      return;
    }
    if (act.cmd === "cam_pan_right") {
      applyCamera({ zoom: Math.max(_camState.zoom, 1.26), x: -9.5 });
      theaterAudio.camMove();
      return;
    }
    if (act.cmd === "cam_shake") {
      root.classList.remove("fx-cam-shake");
      void root.offsetWidth;
      root.classList.add("fx-cam-shake");
      theaterAudio.boom();
      return;
    }
    if (act.cmd === "spotlight_actor") {
      const sx = el ? (_actorPos.get(act.actor) ?? 50) : 50;
      applyCamera({ spotX: sx });
      root.classList.add("fx-spot-track");
      theaterAudio.spotlight();
      return;
    }

    if (!el) return;

    if (act.cmd === "say") {
      hideNarration();
      actorsRow.querySelectorAll(".tt-th-puppet").forEach((p) => {
        p.classList.remove("is-speaking");
        const oldB = p.querySelector("[data-bubble]");
        if (oldB && p !== el) oldB.className = "tt-th-bubble hidden";
      });
      faceActorsTowardSpeaker(el, act.actor, act.face || null);
      el.classList.add("is-speaking");
      const b = el.querySelector("[data-bubble]");
      if (b) {
        b.textContent = act.text || "";
        b.className = `tt-th-bubble is-${act.bubble || "round"}`;
        theaterAudio.pop();
      }
      return;
    }
    if (!THEATER_ACTION_IDS.has(act.cmd)) return;

    // ── Projectiles & Sky Drops ──
    if (act.cmd === "throw_prop") {
      const propDef = THEATER_PROPS.find((pr) => pr.id === act.propId);
      const tgtEl = act.target ? findPuppetEl(act.target) : null;
      const toX = typeof act.toX === "number"
        ? act.toX
        : (tgtEl ? (_actorPos.get(act.target) ?? (curX < 50 ? 78 : 22)) : (curX < 50 ? 80 : 20));
      setActorFacing(el, act.actor, act.face || (toX < curX ? "left" : "right"));
      clearPuppetActions(el);
      void el.offsetWidth;
      el.classList.add("act-throw");
      launchProjectile({
        icon: propDef?.icon || "🥐",
        fromX: curX,
        toX,
        durMs: (act.dur || 0.72) * 1000,
        onImpact: () => {
          if (tgtEl && !_disposed) {
            clearPuppetActions(tgtEl);
            void tgtEl.offsetWidth;
            tgtEl.classList.add("act-emo_surprise");
          }
        },
      });
      return;
    }
    if (act.cmd === "drop_prop") {
      const propDef = THEATER_PROPS.find((pr) => pr.id === act.propId);
      const dropX = typeof act.toX === "number" ? act.toX : curX;
      dropPropFromSky({
        icon: propDef?.icon || "📦",
        x: dropX,
        durMs: (act.dur || 0.65) * 1000,
        onImpact: () => {
          root.classList.remove("fx-cam-shake");
          void root.offsetWidth;
          root.classList.add("fx-cam-shake");
        },
      });
      return;
    }

    // ── True horizontal staging & wings (enter/exit/dash/peek) ──
    const slotIdx = Number(el.dataset.slot || 0);
    const homeX = getDefaultSlotX(slotIdx, _renderedCast.length);
    const dur = typeof act.dur === "number" ? act.dur : 1.1;

    clearPuppetActions(el);
    void el.offsetWidth;

    if (act.cmd === "enter_left") {
      const startX = typeof act.fromX === "number" ? act.fromX : -14;
      const destX = avoidActorOverlap(act.actor, typeof act.toX === "number" ? act.toX : Math.min(homeX, 42));
      setActorX(el, act.actor, startX, 0);
      el.style.opacity = "1";
      void el.offsetWidth;
      setActorX(el, act.actor, destX, Math.max(0.95, Math.min(1.8, dur)));
      if (act.face) setActorFacing(el, act.actor, act.face);
      el.classList.add("act-run-bounce");
      spawnBurstAt(6, 76, "💨", 3);
      theaterAudio.dash();
      return;
    }
    if (act.cmd === "enter_right") {
      const startX = typeof act.fromX === "number" ? act.fromX : 114;
      const destX = avoidActorOverlap(act.actor, typeof act.toX === "number" ? act.toX : Math.max(homeX, 58));
      setActorX(el, act.actor, startX, 0);
      el.style.opacity = "1";
      void el.offsetWidth;
      setActorX(el, act.actor, destX, Math.max(0.95, Math.min(1.8, dur)));
      if (act.face) setActorFacing(el, act.actor, act.face);
      el.classList.add("act-run-bounce");
      spawnBurstAt(94, 76, "💨", 3);
      theaterAudio.dash();
      return;
    }
    if (act.cmd === "move_to") {
      const rawDest = typeof act.toX === "number" ? act.toX : (curX < 50 ? curX + 18 : curX - 18);
      const destX = avoidActorOverlap(act.actor, rawDest);
      setActorX(el, act.actor, destX, Math.max(0.9, Math.min(1.6, dur)));
      if (act.face) setActorFacing(el, act.actor, act.face);
      el.classList.add("act-walk-bob");
      return;
    }
    if (act.cmd === "dash_across") {
      if (typeof act.fromX === "number") {
        setActorX(el, act.actor, act.fromX, 0);
        void el.offsetWidth;
      }
      const startPos = _actorPos.get(act.actor) ?? curX;
      const rawDest = typeof act.toX === "number" ? act.toX : (startPos < 50 ? 64 : 24);
      const destX = (rawDest < 0 || rawDest > 100) ? rawDest : avoidActorOverlap(act.actor, rawDest);
      setActorX(el, act.actor, Math.max(-16, Math.min(116, destX)), Math.max(1.05, Math.min(1.65, dur)));
      if (act.face) setActorFacing(el, act.actor, act.face);
      el.classList.add("act-dash");
      spawnBurstAt(Math.max(4, Math.min(96, startPos)), 78, "💨", 4);
      theaterAudio.dash();
      return;
    }
    if (act.cmd === "peek") {
      const sideRight = typeof act.fromX === "number" ? act.fromX > 50 : curX > 50;
      const offX = typeof act.fromX === "number" ? act.fromX : (sideRight ? 114 : -14);
      const peekX = typeof act.toX === "number" ? act.toX : (sideRight ? 91 : 9);
      setActorX(el, act.actor, offX, 0);
      void el.offsetWidth;
      setActorX(el, act.actor, peekX, Math.max(0.85, Math.min(1.3, dur)));
      if (act.face) setActorFacing(el, act.actor, act.face);
      el.classList.add("act-peek");
      theaterAudio.pop();
      return;
    }
    if (act.cmd === "retreat") {
      const rawDest = typeof act.toX === "number" ? act.toX : (curX < 50 ? Math.max(10, curX - 16) : Math.min(90, curX + 16));
      const destX = avoidActorOverlap(act.actor, rawDest);
      setActorX(el, act.actor, destX, Math.max(0.85, Math.min(1.3, dur)));
      if (act.face) setActorFacing(el, act.actor, act.face);
      el.classList.add("act-retreat");
      return;
    }
    if (act.cmd === "exit_left") {
      setActorX(el, act.actor, -16, Math.max(1.0, Math.min(1.5, dur)));
      el.classList.add("act-dash", "is-offstage");
      spawnBurstAt(Math.max(4, curX), 76, "💨", 3);
      theaterAudio.whoosh();
      return;
    }
    if (act.cmd === "exit") {
      const destX = typeof act.toX === "number" ? act.toX : 116;
      setActorX(el, act.actor, destX, Math.max(1.0, Math.min(1.5, dur)));
      el.classList.add("act-dash", "is-offstage");
      spawnBurstAt(Math.min(96, curX), 76, "💨", 3);
      theaterAudio.whoosh();
      return;
    }

    if (act.face === "left" || act.face === "right") setActorFacing(el, act.actor, act.face);
    el.classList.add(`act-${act.cmd}`);
    if (act.cmd === "jump") theaterAudio.jump();
    else if (act.cmd === "fly_up") { spawnBurstAt(curX, 74, "✨", 5); theaterAudio.sparkle(); }
    else if (act.cmd === "wave") theaterAudio.wave();
    else if (act.cmd === "shiver") theaterAudio.shiver();
    else if (act.cmd === "spin") theaterAudio.sparkle();
    else if (act.cmd === "emo_happy") theaterAudio.happy();
    else if (act.cmd === "emo_angry") theaterAudio.boom();
    else if (act.cmd === "emo_surprise") theaterAudio.surprise();

    const emoMap = {
      emo_happy: "✨😊",
      emo_angry: "💢😠",
      emo_sad: "💧😢",
      emo_surprise: "❗😲",
    };
    if (emoMap[act.cmd] && _tier >= 2) {
      const e = el.querySelector("[data-emo]");
      if (e) { e.textContent = emoMap[act.cmd]; e.className = "tt-th-emo"; }
    }
    if (act.cmd === "prop_spotlight") {
      const pEl = el.querySelector("[data-prop]");
      const propDef = THEATER_PROPS.find((pr) => pr.id === act.propId);
      if (pEl) {
        pEl.textContent = propDef ? propDef.icon : "🔦";
        pEl.className = "tt-th-prop";
      }
      root.classList.add("fx-spotlight-on");
      theaterAudio.pop();
    }
  }

  // 舞台純演出：謝幕拍手句子一律透過 onStatus 送到舞台外（控制列右側／底部狀態列）呈現！
  function showAudienceReaction(tier) {
    hideNarration();
    if (tier >= 3) {
      onStatus?.({ text: "👏🎉 全場起立鼓掌歡呼！太精彩了！", tone: "t3" });
    } else if (tier === 2) {
      onStatus?.({ text: "👏👏 觀眾拍手稱讚！再加點修辭就滿分啦！", tone: "t2" });
    } else {
      onStatus?.({ text: "🐾 小貓稀疏拍兩下⋯ 💤（多寫動作或細節讓舞台亮起來！）", tone: "t1" });
    }
    theaterAudio.applause(tier);
  }

  function renderBackstageBoard(state) {
    if (_disposed || !backstageEl) return;
    if (!state || !state.active) {
      root.classList.remove("is-backstage");
      backstageEl.classList.add("hidden");
      return;
    }
    _backstageState = state;
    hideNarration();
    root.classList.remove("is-curtain-open");
    root.classList.add("is-backstage");
    backstageEl.classList.remove("hidden");

    const bgDef = state.backdropId ? getTheaterBackdropById(state.backdropId) : null;
    const cast = Array.isArray(state.castIds) ? state.castIds : [];
    const props = Array.isArray(state.stageProps) ? state.stageProps : [];
    const chk = state.check || null;
    const unusedCastSet = new Set((chk?.unusedCast || []).map((x) => x.id));
    const unusedPropSet = new Set((chk?.unusedProps || []).map((x) => x.id));
    const issueCnt = (chk?.missingBackdrop ? 1 : 0)
      + (chk?.missingCast?.length || 0)
      + (chk?.missingProps?.length || 0)
      + unusedCastSet.size
      + unusedPropSet.size;
    const statusPill = !state.hasText
      ? `<span class="tt-th-bs-pill">挑好後寫故事，按「預演」拉開布幕</span>`
      : (issueCnt === 0
          ? `<span class="tt-th-bs-pill is-ok">✓ 後台與文章一致</span>`
          : `<span class="tt-th-bs-pill is-warn">⚠ 有 ${issueCnt} 項待檢查</span>`);

    const bgThumb = bgDef
      ? `<div class="tt-th-bs-card is-bg">
           <span class="tt-th-bs-bg-swatch" style="${bgDef.img ? `background-image:url('${esc(bgDef.img)}');` : `background:linear-gradient(180deg, ${bgDef.sky[0]}, ${bgDef.hills[0]});`}"></span>
           <span class="tt-th-bs-name">${esc(bgDef.icon)} ${esc(bgDef.name)}</span>
           <button type="button" class="tt-th-bs-del" data-bs-del="bg" data-bs-id="${esc(bgDef.id)}" aria-label="移除背景">×</button>
         </div>`
      : `<button type="button" class="tt-th-bs-empty is-bg" data-bs-jump="bg">＋ 選背景</button>`;

    const castHtml = cast.map((cid) => {
      const a = getTheaterActorById(cid);
      const isUnused = unusedCastSet.has(cid);
      return `<div class="tt-th-bs-card ${isUnused ? "is-unused" : ""}">
        <div class="tt-th-bs-thumb">${renderActorPortraitHtml(a, { mini: true, labelled: true })}</div>
        <span class="tt-th-bs-name">${esc(a.name)}</span>
        ${isUnused ? `<span class="tt-th-bs-flag">未寫到</span>` : ""}
        <button type="button" class="tt-th-bs-del" data-bs-del="cast" data-bs-id="${esc(cid)}" aria-label="移除${esc(a.name)}">×</button>
      </div>`;
    }).join("") + (cast.length < 4 ? `<button type="button" class="tt-th-bs-empty" data-bs-jump="cast">＋ 角色</button>` : "");

    const propsHtml = props.map((p) => {
      const isUnused = unusedPropSet.has(p.id);
      const thumb = p.atlas
        ? renderWardrobeCellHtml(p.atlas, p.cell, p.name)
        : (p.svg
            ? (renderScenicPropHtml(p.svg, p.name) || `<span class="tt-th-prop-emo">${esc(p.icon)}</span>`)
            : (p.img
                ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" draggable="false" />`
                : `<span class="tt-th-prop-emo">${esc(p.icon)}</span>`));
      return `<div class="tt-th-bs-card ${isUnused ? "is-unused" : ""}">
        <div class="tt-th-bs-thumb">${thumb}</div>
        <span class="tt-th-bs-name">${esc(p.name)}</span>
        ${isUnused ? `<span class="tt-th-bs-flag">未寫到</span>` : ""}
        <button type="button" class="tt-th-bs-del" data-bs-del="prop" data-bs-id="${esc(p.id)}" aria-label="移除${esc(p.name)}">×</button>
      </div>`;
    }).join("") + (props.length < 8 ? `<button type="button" class="tt-th-bs-empty" data-bs-jump="props">＋ 道具</button>` : "");

    backstageEl.innerHTML = `
      <div class="tt-th-bs-head">
        <strong>🎭 ${esc(state.label || "後台準備區")}</strong>
        ${statusPill}
      </div>
      <div class="tt-th-bs-zones">
        <div class="tt-th-bs-zone is-bg-zone">
          <div class="tt-th-bs-ztitle">背景</div>
          <div class="tt-th-bs-list">${bgThumb}</div>
        </div>
        <div class="tt-th-bs-zone is-cast-zone">
          <div class="tt-th-bs-ztitle">角色 ${cast.length}/4</div>
          <div class="tt-th-bs-list">${castHtml}</div>
        </div>
        <div class="tt-th-bs-zone is-prop-zone">
          <div class="tt-th-bs-ztitle">道具 ${props.length}/8</div>
          <div class="tt-th-bs-list">${propsHtml}</div>
        </div>
      </div>
    `;
  }

  backstageEl?.addEventListener("click", (ev) => {
    const delBtn = ev.target.closest("[data-bs-del]");
    if (delBtn) {
      ev.stopPropagation();
      onBackstageRemove?.(delBtn.dataset.bsDel, delBtn.dataset.bsId);
      return;
    }
    const jumpBtn = ev.target.closest("[data-bs-jump]");
    if (jumpBtn) {
      ev.stopPropagation();
      onBackstageJumpTab?.(jumpBtn.dataset.bsJump);
    }
  });

  function playScene(scene, { onComplete = null, caption = "", fromScript = false } = {}) {
    if (_disposed || !scene) { onComplete?.(); return; }
    clearTimers();
    theaterAudio.stopAll();
    if (!fromScript) { _scriptQueue = []; _scriptIdx = 0; }
    if (_selectedActorId || _selectedPropId) {
      _selectedActorId = "";
      _selectedPropId = "";
      renderPlacedProps();
      renderPuppets(_renderedCast);
    }
    root.classList.remove("is-backstage");
    backstageEl?.classList.add("hidden");
    resetEffects();
    _playing = true;
    _tier = scene.tier || scene.performanceTier || 1;

    const rawSceneBg = scene.backdropId || "";
    if (rawSceneBg && rawSceneBg !== _bgId) applyBackdrop(rawSceneBg);
    const sceneBaseCast = Array.isArray(scene.castIds) ? scene.castIds : _baseCast;
    const rawSceneProps = Array.isArray(scene.stageProps) ? scene.stageProps : _placedProps;
    if (scene.strictProse) {
      const filtered = filterCastAndPropsByProse(scene.text || "", {
        castIds: sceneBaseCast,
        stageProps: rawSceneProps,
        actions: scene.actions || [],
      });
      _placedProps = filtered.stageProps;
      renderPlacedProps();
      const mergedCast = filtered.castIds.slice(0, 4);
      if (mergedCast.join(",") !== _renderedCast.join(",")) renderPuppets(mergedCast);
    } else {
      if (Array.isArray(scene.stageProps)) {
        _placedProps = [...scene.stageProps];
        renderPlacedProps();
      }
      const extraActors = (scene.actions || []).flatMap((a) => [a.actor, a.target]).filter(Boolean);
      const mergedCast = [...new Set([...sceneBaseCast, ...extraActors])].slice(0, 4);
      if (mergedCast.join(",") !== _renderedCast.join(",")) renderPuppets(mergedCast);
    }

    // 預設朝向舞台中央（避免右側角色在未觸發移動時背對大家；AI 明確指定 face 時以 AI 為準）
    actorsRow.querySelectorAll(".tt-th-puppet").forEach((pEl) => {
      const aid = pEl.dataset.actorId;
      if (!aid || _baseCastFlips[aid]) return;
      const px = _actorPos.get(aid) ?? 50;
      if (px > 56) setActorFacing(pEl, aid, "left");
    });

    // 若本幕含進場／偷看類移動指令，先預置在幕後翼區（跳過 drop_prop／運鏡等非移動指令避免瞬移穿幫！）
    const STAGING_CMDS = new Set(["enter_left", "enter_right", "peek", "dash_across", "move_to", "exit", "exit_left", "retreat"]);
    const firstMoveByActor = new Map();
    const sortedActions = Array.isArray(scene.actions) ? [...scene.actions].sort((a, b) => (a.t || 0) - (b.t || 0)) : [];
    for (const a of sortedActions) {
      if (a.actor && STAGING_CMDS.has(a.cmd) && !firstMoveByActor.has(a.actor)) {
        firstMoveByActor.set(a.actor, a);
      }
    }
    for (const [aid, actObj] of firstMoveByActor.entries()) {
      const pEl = findPuppetEl(aid);
      if (!pEl) continue;
      if (typeof actObj.fromX === "number") setActorX(pEl, aid, actObj.fromX, 0);
      else if (actObj.cmd === "enter_left") setActorX(pEl, aid, -14, 0);
      else if (actObj.cmd === "enter_right") setActorX(pEl, aid, 114, 0);
      else if (actObj.cmd === "peek") {
        const cur = _actorPos.get(aid) ?? 50;
        setActorX(pEl, aid, cur > 50 ? 114 : -14, 0);
      }
    }

    syncStatus(caption);
    if (caption) onStatus?.({ text: caption, tone: "play" });

    root.classList.add("is-curtain-open");
    theaterAudio.bell();
    theaterAudio.curtain();

    const rhetIds = [...(scene.detectedRhetoric || []), ...(scene.detectedPatterns || [])];
    if (_tier >= 2 || rhetIds.length) {
      later(() => triggerRhetoricFx(rhetIds, scene.stageFx || []), 680);
    }

    let endActionMs = 2400;
    for (const act of sortedActions) {
      const ms = Math.round(450 + Math.max(0, Number(act.t || 0)) * MS_PER_SEC);
      let holdMs = 1400;
      if (act.cmd === "say") {
        holdMs = Math.min(5800, 2200 + String(act.text || "").length * 115);
      } else if (act.cmd === "narrate") {
        holdMs = Math.min(5600, 2100 + String(act.text || "").length * 95);
      } else if (act.cmd === "throw_prop" || act.cmd === "drop_prop") {
        holdMs = 1450;
      } else if (typeof act.dur === "number") {
        holdMs = Math.max(1300, Math.round(act.dur * 1000) + 450);
      }
      endActionMs = Math.max(endActionMs, ms + holdMs);
      later(() => runAction(act), ms);
    }

    // 擬聲詞／環境聲音自動配音：依文章出現先後順序均勻穿插於演出期間（最多 4 種、零吵雜重疊！）
    const cueSourceText = [scene.text || "", ...sortedActions.filter((a) => a.text).map((a) => a.text)].join(" ");
    const soundCues = theaterAudio.findSoundCues(cueSourceText);
    if (soundCues.length) {
      const span = Math.max(1200, endActionMs - 700);
      soundCues.forEach((cid, i) => {
        const atMs = Math.round(480 + (span * i) / Math.max(1, soundCues.length));
        later(() => theaterAudio.playSoundCue(cid), atMs);
      });
    }

    later(() => {
      applyCamera({ x: 0, zoom: 1 });
      root.classList.remove("fx-spot-track");
      showAudienceReaction(_tier);
    }, endActionMs);
    later(() => {
      _playing = false;
      onComplete?.();
    }, endActionMs + 1850);
  }

  function playScript(script, { onSceneChange = null, onComplete = null } = {}) {
    if (_disposed) return;
    if (!script?.scenes?.length) { stop(); onComplete?.(); return; }
    const validScenes = script.scenes.filter(Boolean);
    if (!validScenes.length) { stop(); onComplete?.(); return; }
    clearTimers();
    theaterAudio.stopAll();
    applyBackdrop(script.backdropId || "plaza");
    if (script.castFlips && typeof script.castFlips === "object") {
      _baseCastFlips = { ...script.castFlips };
    }
    renderPuppets(script.castIds || _baseCast);
    _scriptQueue = validScenes;
    _scriptIdx = 0;

    const step = () => {
      if (_disposed || _scriptIdx >= _scriptQueue.length) {
        _playing = false;
        onComplete?.();
        return;
      }
      const sc = _scriptQueue[_scriptIdx];
      const idxNow = _scriptIdx;
      const scBg = sc.backdropId || script.backdropId || "plaza";
      applyBackdrop(scBg);
      const scCast = Array.isArray(sc.castIds) && sc.castIds.length
        ? sc.castIds
        : (Array.isArray(script.castIds) ? script.castIds : _baseCast);
      const scProps = Array.isArray(sc.stageProps)
        ? [...sc.stageProps]
        : (Array.isArray(script.stageProps) ? [...script.stageProps] : []);
      if (script.strictProse) {
        const filtered = filterCastAndPropsByProse(sc.text || "", {
          castIds: scCast,
          stageProps: scProps,
          actions: sc.actions || [],
        });
        _placedProps = filtered.stageProps;
        renderPlacedProps();
        renderPuppets(filtered.castIds.slice(0, 4));
      } else {
        _placedProps = scProps;
        renderPlacedProps();
        renderPuppets(scCast);
      }
      onSceneChange?.(idxNow, sc);
      _scriptIdx += 1;
      playScene({ ...sc, backdropId: scBg, castIds: scCast, stageProps: scProps, strictProse: Boolean(script.strictProse) }, {
        caption: `第 ${idxNow + 1}/${_scriptQueue.length} 段`,
        fromScript: true,
        onComplete: () => {
          if (_scriptIdx < _scriptQueue.length) {
            root.classList.remove("is-curtain-open");
            later(step, 500);
          } else {
            _playing = false;
            onComplete?.();
          }
        },
      });
    };
    step();
  }

  function stop() {
    if (_disposed) return;
    clearTimers();
    theaterAudio.stopAll();
    _playing = false;
    _scriptQueue = [];
    _scriptIdx = 0;
    root.classList.remove("is-curtain-open");
    resetEffects();
    renderPuppets(_baseCast);
    syncStatus();
  }

  applyBackdrop(_bgId);
  renderPlacedProps();
  renderPuppets(_baseCast);
  if (backstageMode) {
    renderBackstageBoard({ active: true, label: "後台準備區", backdropId: _bgId, castIds: _baseCast, stageProps: _placedProps, check: null, hasText: false });
  }

  return {
    setBackdrop: (id) => applyBackdrop(id),
    setCast: (ids) => {
      if (_disposed) return;
      _baseCast = [...new Set(ids || [])].slice(0, 4);
      if (_selectedActorId && !_baseCast.includes(_selectedActorId)) _selectedActorId = "";
      renderPuppets(_baseCast);
    },
    setCastFlips: (flips) => {
      if (_disposed) return;
      _baseCastFlips = (flips && typeof flips === "object") ? { ...flips } : {};
      if (!_playing) renderPuppets(_renderedCast);
    },
    setStageProps: (props) => {
      if (_disposed) return;
      _placedProps = Array.isArray(props) ? [...props] : [];
      renderPlacedProps();
    },
    setBackstage: (state) => renderBackstageBoard(state),
    enterBackstage: () => {
      if (_disposed) return;
      clearTimers();
      theaterAudio.stopAll();
      _playing = false;
      _scriptQueue = [];
      _scriptIdx = 0;
      resetEffects();
      if (_backstageState) renderBackstageBoard({ ..._backstageState, active: true });
      else {
        root.classList.remove("is-curtain-open");
        root.classList.add("is-backstage");
        backstageEl?.classList.remove("hidden");
      }
    },
    setTierPreview: (tier, caption = "") => {
      if (_disposed || _playing) return;
      _tier = tier;
      syncStatus();
      if (caption) onStatus?.({ text: caption, tone: "" });
    },
    playScene,
    playScript,
    stop,
    isPlaying: () => _playing,
    dispose: () => {
      _disposed = true;
      clearTimers();
      theaterAudio.stopAll();
      hostEl.innerHTML = "";
    },
  };
}
