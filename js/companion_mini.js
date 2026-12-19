// 輕量級伴讀夥伴懸浮元件（重用 assets/pets/ 12×4 動態圖與 2×2 精靈圖）
import { COMPANION_ROSTER } from "./town_data.js";

export function createCompanionWidget({ dockEl, initialId = "mentor_goddess", onSwitch }) {
  if (!dockEl) return null;

  let activeId = initialId;
  let pose = "idle";
  let bubbleTimer = 0;

  dockEl.innerHTML = `
    <div class="tt-comp-bubble hidden" id="ttCompBubble"></div>
    <button type="button" class="tt-comp-btn" id="ttCompBtn" title="點擊切換伴讀夥伴">
      <div class="tt-comp-stage" id="ttCompStage"></div>
      <span class="tt-comp-name" id="ttCompName"></span>
    </button>
    <div class="tt-comp-menu hidden" id="ttCompMenu"></div>
  `;

  const bubbleEl = dockEl.querySelector("#ttCompBubble");
  const btnEl = dockEl.querySelector("#ttCompBtn");
  const stageEl = dockEl.querySelector("#ttCompStage");
  const nameEl = dockEl.querySelector("#ttCompName");
  const menuEl = dockEl.querySelector("#ttCompMenu");

  const getComp = () => COMPANION_ROSTER.find((c) => c.id === activeId) || COMPANION_ROSTER[0];

  const renderSprite = () => {
    const c = getComp();
    nameEl.textContent = c.nameZh;
    if (c.type === "live") {
      stageEl.innerHTML = `<div class="pet-anim-viewport pose-${pose}"><div class="pet-anim-strip" style="background-image:url('${c.sheet}');"></div></div>`;
    } else {
      stageEl.innerHTML = `<div class="pet-sprite-sheet pose-${pose}" style="background-image:url('${c.sheet}');"></div>`;
    }
  };

  const renderMenu = () => {
    menuEl.innerHTML = COMPANION_ROSTER.map((c) => `
      <button type="button" class="tt-comp-pick ${c.id === activeId ? "active" : ""}" data-comp-id="${c.id}">
        <span>${c.emoji}</span>
        <span>${c.nameZh}</span>
      </button>
    `).join("");
    menuEl.querySelectorAll("[data-comp-id]").forEach((b) => {
      b.addEventListener("click", () => {
        activeId = b.getAttribute("data-comp-id");
        renderSprite();
        renderMenu();
        menuEl.classList.add("hidden");
        onSwitch?.(activeId);
        say(getComp().cheerZh, 2800);
      });
    });
  };

  const setPose = (nextPose = "idle") => {
    pose = nextPose;
    renderSprite();
  };

  const say = (text, ms = 3200) => {
    if (!bubbleEl) return;
    if (!text) {
      bubbleEl.classList.add("hidden");
      return;
    }
    bubbleEl.textContent = text;
    bubbleEl.classList.remove("hidden");
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubbleEl.classList.add("hidden"), ms);
  };

  btnEl.addEventListener("click", () => {
    menuEl.classList.toggle("hidden");
  });

  document.addEventListener("click", (e) => {
    if (!dockEl.contains(e.target)) menuEl.classList.add("hidden");
  });

  renderSprite();
  renderMenu();

  return {
    setCompanion: (id) => {
      if (COMPANION_ROSTER.some((c) => c.id === id)) {
        activeId = id;
        renderSprite();
        renderMenu();
      }
    },
    setPose,
    say,
    cheer: (lang = "zh") => {
      setPose("happy");
      say(lang === "en" ? getComp().cheerEn : getComp().cheerZh, 2800);
      setTimeout(() => setPose("idle"), 2600);
    },
    getCompanionMeta: () => {
      const c = getComp();
      return { id: c.id, name: c.nameZh, nameEn: c.nameEn };
    },
  };
}
