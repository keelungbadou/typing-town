// 《紙雕小鎮：小鎮劇場》Phase 2 橫向 2.5D 紙偶戲台渲染與時間軸播放引擎（經 Aesthetic/Game/Debug 審查精修）

import {
  THEATER_PROPS,
  THEATER_ACTION_IDS,
  getTheaterActorById,
  getTheaterBackdropById,
  getTheaterRhetoricDef,
} from "./theater_data.js";
import { renderActorPortraitHtml } from "./theater_puppets.js";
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
const MS_PER_SEC = 900;

export function createTheaterStage(hostEl, { backdropId = "plaza", castIds = ["npc_bunny", "jigura"] } = {}) {
  if (!hostEl) return null;
  let _bgId = backdropId;
  let _baseCast = [...new Set(castIds)].slice(0, 4);
  let _renderedCast = [..._baseCast];
  let _tier = 1;
  let _timers = [];
  let _playing = false;
  let _disposed = false;
  let _scriptQueue = [];
  let _scriptIdx = 0;

  hostEl.innerHTML = `
    <div class="tt-th-stage-box is-tier-1" id="thStageRoot">
      <div class="tt-th-sky" id="thSkyLayer">
        <div class="tt-th-celestial" id="thCelestial">☀️</div>
        <div class="tt-th-cloud c1">☁️</div>
        <div class="tt-th-cloud c2">☁️</div>
        <div class="tt-th-stars" aria-hidden="true">✦ ✧ · ✦ · ✧</div>
      </div>
      <div class="tt-th-hills-back" id="thHillsBack"></div>
      <div class="tt-th-hills" id="thHillsFront"></div>
      <div class="tt-th-light-rig" id="thLightRig" aria-hidden="true">
        <div class="tt-th-spot main"></div>
        <div class="tt-th-spot left"></div>
        <div class="tt-th-spot right"></div>
        <div class="tt-th-dual-warm"></div>
        <div class="tt-th-dual-cool"></div>
        <div class="tt-th-vignette"></div>
      </div>
      <div class="tt-th-fx-layer" id="thFxLayer" aria-hidden="true"></div>
      <div class="tt-th-actors-row" id="thActorsRow"></div>
      <div class="tt-th-floor" id="thFloorLayer">
        <div class="tt-th-footlights" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
        <span class="tt-th-floor-cap" id="thFloorCaption">寫下動作或修辭，按下「預演」看紅幕拉開！</span>
        <div class="tt-th-narrate hidden" id="thNarrateBar"></div>
      </div>
      <div class="tt-th-audience hidden" id="thAudienceBar" aria-hidden="true"></div>
      <div class="tt-th-curtain-side left" id="thCurtainL"></div>
      <div class="tt-th-curtain-side right" id="thCurtainR"></div>
      <div class="tt-th-curtain-top"></div>
      <div class="tt-th-hud-top">
        <div class="tt-th-rhet-badge-row" id="thRhetBadgeRow" aria-hidden="true"></div>
        <div class="tt-th-stage-status" id="thStageStatus">🥉 初稿彩排</div>
      </div>
    </div>
  `;

  const root = hostEl.querySelector("#thStageRoot");
  const skyEl = hostEl.querySelector("#thSkyLayer");
  const celEl = hostEl.querySelector("#thCelestial");
  const hillsBack = hostEl.querySelector("#thHillsBack");
  const hillsFront = hostEl.querySelector("#thHillsFront");
  const floorEl = hostEl.querySelector("#thFloorLayer");
  const actorsRow = hostEl.querySelector("#thActorsRow");
  const fxLayer = hostEl.querySelector("#thFxLayer");
  const narrateEl = hostEl.querySelector("#thNarrateBar");
  const badgeRow = hostEl.querySelector("#thRhetBadgeRow");
  const audBar = hostEl.querySelector("#thAudienceBar");
  const statusEl = hostEl.querySelector("#thStageStatus");
  const capEl = hostEl.querySelector("#thFloorCaption");

  const clearTimers = () => {
    for (const id of _timers) clearTimeout(id);
    _timers = [];
  };
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      if (_disposed) return;
      fn();
    }, ms);
    _timers.push(id);
    return id;
  };

  function applyBackdrop(id) {
    if (_disposed) return;
    _bgId = id;
    const bg = getTheaterBackdropById(id);
    skyEl.style.background = `linear-gradient(180deg, ${bg.sky[0]} 0%, ${bg.sky[1]} 100%)`;
    hillsBack.style.background = `linear-gradient(180deg, ${bg.hills[0]} 0%, ${bg.hills[1]} 100%)`;
    hillsFront.style.background = `linear-gradient(180deg, ${bg.hills[1]} 0%, ${bg.hills[0]} 100%)`;
    floorEl.style.background = bg.floor;
    root.dataset.mood = bg.mood || "day";
    celEl.textContent = bg.mood === "night" ? "🌙" : (bg.mood === "warm" ? "💡" : "☀️");
    syncStatus();
  }

  function syncStatus(label = "") {
    if (_disposed) return;
    const bg = getTheaterBackdropById(_bgId);
    const tierTxt = _tier >= 3 ? "🥇 大師聚光" : (_tier === 2 ? "🥈 生動演出" : "🥉 初稿彩排");
    statusEl.textContent = label ? `${tierTxt} · ${label}` : `${tierTxt} · ${bg.name}`;
    root.classList.toggle("is-tier-1", _tier <= 1);
    root.classList.toggle("is-tier-2", _tier === 2);
    root.classList.toggle("is-tier-3", _tier >= 3);
  }

  function renderPuppets(castIds) {
    _renderedCast = [...new Set(castIds || [])].slice(0, 4);
    const lastSlot = Math.max(0, _renderedCast.length - 1);
    actorsRow.innerHTML = _renderedCast.map((cid, idx) => {
      const a = getTheaterActorById(cid);
      const edgeCls = idx === 0 ? "is-slot-first" : (idx === lastSlot ? "is-slot-last" : "");
      return `
        <div class="tt-th-puppet ${edgeCls}" data-actor-id="${esc(a.id)}" data-render="${esc(a.render)}" data-slot="${idx}">
          <div class="tt-th-bubble hidden" data-bubble></div>
          <div class="tt-th-emo hidden" data-emo></div>
          <div class="tt-th-prop hidden" data-prop></div>
          <div class="tt-th-puppet-ava">${renderActorPortraitHtml(a, { labelled: true })}</div>
          <span class="tt-th-puppet-name">${esc(a.name)}</span>
          <span class="tt-th-stick" aria-hidden="true"></span>
        </div>
      `;
    }).join("");
  }

  function clearPuppetActions(el) {
    for (const cls of [...el.classList]) {
      if (cls.startsWith("act-")) el.classList.remove(cls);
    }
    el.classList.remove("is-speaking");
  }

  function resetEffects() {
    root.classList.remove(
      "fx-nature-alive", "fx-simile-halo", "fx-hyperbole",
      "fx-dual-light", "fx-triple-spot", "fx-turn-flip",
      "fx-cloud-dream", "fx-sensory-wave", "fx-question-zoom",
      "fx-cause-bulb", "fx-exclaim-burst", "fx-spotlight-on"
    );
    fxLayer.innerHTML = "";
    narrateEl.classList.add("hidden");
    narrateEl.textContent = "";
    capEl.classList.remove("hidden");
    badgeRow.innerHTML = "";
    audBar.classList.add("hidden");
    audBar.innerHTML = "";
    actorsRow.querySelectorAll(".tt-th-puppet").forEach((el) => {
      clearPuppetActions(el);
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
    const room = Math.max(0, 42 - existing);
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
      sp.style.animationDelay = `${(Math.random() * 0.6).toFixed(2)}s`;
      sp.style.animationDuration = `${(1.7 + Math.random() * 1.0).toFixed(2)}s`;
      frag.appendChild(sp);
    }
    fxLayer.appendChild(frag);
  }

  function triggerRhetoricFx(ids = [], fxList = []) {
    const names = ids.map((id) => getTheaterRhetoricDef(id)).filter(Boolean);
    if (names.length) {
      badgeRow.innerHTML = names.slice(0, 4).map((r) =>
        `<span class="tt-th-rhet-badge">${esc(r.icon)} ${esc(r.name)}</span>`
      ).join("");
    }
    const fxSet = new Set([...fxList, ...names.map((r) => r.fx).filter(Boolean)]);
    const sfxQueue = [];
    if (fxSet.has("fx_simile_halo")) {
      root.classList.add("fx-simile-halo");
      spawnParticles(["✨", "🌟", "💫"], 8, "is-float");
    }
    if (fxSet.has("fx_nature_alive")) {
      root.classList.add("fx-nature-alive");
      spawnParticles(["🎵", "🌸"], 6, "is-float");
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
      spawnParticles(["〰️", "🌸", "♪"], 7, "is-float");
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
    // 錯開修辭音效（最多 2 種主音效），絕不與開演鐘聲同時撞在一起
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
      narrateEl.textContent = act.text || "";
      narrateEl.classList.remove("hidden");
      capEl.classList.add("hidden");
      theaterAudio.pop();
      return;
    }
    const el = findPuppetEl(act.actor);
    if (!el) return;

    if (act.cmd === "say") {
      actorsRow.querySelectorAll(".tt-th-puppet").forEach((p) => {
        p.classList.remove("is-speaking");
        const oldB = p.querySelector("[data-bubble]");
        if (oldB && p !== el) { oldB.className = "tt-th-bubble hidden"; }
      });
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

    // 清除前一個動作，防止多重 act-* 互相覆蓋或 exit 殘留隱形
    clearPuppetActions(el);
    void el.offsetWidth;
    el.classList.add(`act-${act.cmd}`);

    if (act.cmd === "jump") theaterAudio.jump();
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

  function showAudienceReaction(tier, isOriginal) {
    audBar.classList.remove("hidden");
    if (tier >= 3) {
      audBar.innerHTML = `${isOriginal ? `<span class="tt-th-orig-star">✨ 原創靈感星</span>` : ""}<span>👏🎉 全場起立鼓掌歡呼！太精彩了！</span>`;
    } else if (tier === 2) {
      audBar.innerHTML = `${isOriginal ? `<span class="tt-th-orig-star">✨ 原創靈感星</span>` : ""}<span>👏👏 觀眾拍手稱讚！再加點修辭就滿分啦！</span>`;
    } else {
      audBar.innerHTML = `<span>🐾 小貓稀疏拍兩下⋯ 💤（加動作或形容詞，讓舞台亮起來！）</span>`;
    }
    theaterAudio.applause(tier);
  }

  function playScene(scene, { onComplete = null, caption = "", fromScript = false } = {}) {
    if (_disposed || !scene) { onComplete?.(); return; }
    clearTimers();
    theaterAudio.stopAll();
    if (!fromScript) { _scriptQueue = []; _scriptIdx = 0; }
    resetEffects();
    _playing = true;
    _tier = scene.tier || scene.performanceTier || 1;

    // 優先保留本幕實際出現的角色，不永久污染 _baseCast
    const extraActors = (scene.actions || []).map((a) => a.actor).filter(Boolean);
    const mergedCast = [...new Set([...extraActors, ..._baseCast])].slice(0, 4);
    if (mergedCast.join(",") !== _renderedCast.join(",")) renderPuppets(mergedCast);

    syncStatus(caption);
    capEl.textContent = caption || (scene.text ? `「${scene.text.slice(0, 46)}${scene.text.length > 46 ? "…" : ""}」` : "");

    root.classList.add("is-curtain-open");
    theaterAudio.bell();
    theaterAudio.curtain();

    const rhetIds = [...(scene.detectedRhetoric || []), ...(scene.detectedPatterns || [])];
    if (_tier >= 2 || rhetIds.length) {
      // 等開演鐘聲與幕簾拉開後再觸發修辭特效音效（避免 280ms 音效撞車）
      later(() => triggerRhetoricFx(rhetIds, scene.stageFx || []), 680);
    }

    const actions = Array.isArray(scene.actions) ? [...scene.actions].sort((a, b) => (a.t || 0) - (b.t || 0)) : [];
    let endActionMs = 2000;
    for (const act of actions) {
      const ms = Math.round(450 + Math.max(0, Number(act.t || 0)) * MS_PER_SEC);
      let holdMs = 1400;
      if (act.cmd === "say" || act.cmd === "narrate") {
        // 依字數動態延長停留，讓國小 1–3 年級能輕鬆讀完台詞！
        holdMs = Math.min(5500, 1800 + String(act.text || "").length * 120);
      }
      endActionMs = Math.max(endActionMs, ms + holdMs);
      later(() => runAction(act), ms);
    }

    const isOriginal = typeof scene.originalEligible === "boolean"
      ? scene.originalEligible
      : (_tier >= 2 && !scene.usedSample);
    later(() => showAudienceReaction(_tier, isOriginal), endActionMs);
    later(() => {
      _playing = false;
      onComplete?.();
    }, endActionMs + 1900);
  }

  function playScript(script, { onSceneChange = null, onComplete = null } = {}) {
    if (_disposed) return;
    if (!script?.scenes?.length) {
      stop();
      onComplete?.();
      return;
    }
    const validScenes = script.scenes.filter(Boolean);
    if (!validScenes.length) { stop(); onComplete?.(); return; }
    clearTimers();
    theaterAudio.stopAll();
    applyBackdrop(script.backdropId || "plaza");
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
      onSceneChange?.(idxNow, sc);
      _scriptIdx += 1;
      const startThisScene = () => {
        playScene(sc, {
          caption: `第 ${idxNow + 1}/${_scriptQueue.length} 幕`,
          fromScript: true,
          onComplete: () => {
            if (_scriptIdx < _scriptQueue.length) {
              // 切幕先拉合紅幕再開啟下一幕！
              root.classList.remove("is-curtain-open");
              later(step, 520);
            } else {
              _playing = false;
              onComplete?.();
            }
          },
        });
      };
      if (idxNow === 0) startThisScene();
      else startThisScene();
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
  renderPuppets(_baseCast);

  return {
    setBackdrop: (id) => applyBackdrop(id),
    setCast: (ids) => {
      if (_disposed) return;
      _baseCast = [...new Set(ids || [])].slice(0, 4);
      renderPuppets(_baseCast);
    },
    setTierPreview: (tier, caption = "") => {
      if (_disposed || _playing) return;
      _tier = tier;
      syncStatus();
      if (caption) capEl.textContent = caption;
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
