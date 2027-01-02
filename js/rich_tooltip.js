// 《紙雕小鎮：打字物語》結構化排版彈窗 Tooltip 系統
// 專為國小學生與教師示範設計：精簡版面文字，將規則／教學／詳情以「標題＋條列區塊＋重點標籤」結構化呈現，支援滑鼠點擊與觸控點擊！

const _staticRegistry = new Map();
const _dynamicRegistry = new Map();
let _popEl = null;
let _activeAnchor = null;
let _wired = false;

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function registerRichTip(id, payloadOrFn) {
  if (!id) return;
  _staticRegistry.set(String(id), payloadOrFn);
}

export function clearDynamicRichTips(prefix = "") {
  if (!prefix) {
    _dynamicRegistry.clear();
    return;
  }
  for (const k of _dynamicRegistry.keys()) {
    if (k.startsWith(prefix)) _dynamicRegistry.delete(k);
  }
}

export function setDynamicRichTip(id, payload) {
  if (!id) return "";
  _dynamicRegistry.set(String(id), payload);
  return String(id);
}

export function renderTipBtn(tipId, { label = "查看說明", text = "?", compact = false, extraClass = "" } = {}) {
  return `<button type="button" class="tt-info-btn ${compact ? "is-compact" : ""} ${extraClass}" data-tt-tip="${esc(tipId)}" aria-label="${esc(label)}" aria-expanded="false" aria-controls="richTooltipPopover" title="${esc(label)}">${esc(text)}</button>`;
}

function resolvePayload(tipId) {
  if (!tipId) return null;
  const raw = _dynamicRegistry.has(tipId) ? _dynamicRegistry.get(tipId) : _staticRegistry.get(tipId);
  if (!raw) return null;
  return typeof raw === "function" ? raw() : raw;
}

function ensurePopoverEl() {
  if (_popEl) return _popEl;
  _popEl = document.getElementById("richTooltipPopover");
  if (!_popEl) {
    _popEl = document.createElement("div");
    _popEl.id = "richTooltipPopover";
    _popEl.className = "tt-rich-tip hidden";
    _popEl.setAttribute("role", "dialog");
    _popEl.setAttribute("aria-modal", "false");
    _popEl.setAttribute("aria-label", "說明彈窗");
    document.body.appendChild(_popEl);
  }
  return _popEl;
}

export function hideRichTooltip() {
  if (_activeAnchor) {
    _activeAnchor.classList.remove("is-tip-open");
    _activeAnchor.setAttribute("aria-expanded", "false");
    _activeAnchor = null;
  }
  if (_popEl) {
    _popEl.classList.add("hidden");
  }
}

export function showRichTooltip(anchorEl, payload) {
  if (!anchorEl || !payload) return;
  const pop = ensurePopoverEl();
  if (_activeAnchor && _activeAnchor !== anchorEl) {
    _activeAnchor.classList.remove("is-tip-open");
    _activeAnchor.setAttribute("aria-expanded", "false");
  }
  _activeAnchor = anchorEl;
  anchorEl.classList.add("is-tip-open");
  anchorEl.setAttribute("aria-expanded", "true");

  const tagsHtml = Array.isArray(payload.tags) && payload.tags.length
    ? `<div class="tt-rt-tags">${payload.tags.map((t) => `<span class="tt-rt-tag ${t.tone ? `is-${esc(t.tone)}` : ""}">${esc(typeof t === "string" ? t : t.text)}</span>`).join("")}</div>`
    : "";

  const sectionsHtml = Array.isArray(payload.sections) && payload.sections.length
    ? payload.sections.map((sec) => {
        const rows = Array.isArray(sec.items) ? sec.items.filter(Boolean) : [];
        if (!rows.length && !sec.text) return "";
        return `
          <div class="tt-rt-sec ${sec.tone ? `is-${esc(sec.tone)}` : ""}">
            ${sec.label ? `<div class="tt-rt-sec-lbl">${esc(sec.label)}</div>` : ""}
            ${rows.length
              ? `<ul class="tt-rt-list">${rows.map((it) => `<li>${esc(it)}</li>`).join("")}</ul>`
              : `<div class="tt-rt-text">${esc(sec.text)}</div>`}
          </div>
        `;
      }).join("")
    : "";

  const kvHtml = Array.isArray(payload.kv) && payload.kv.length
    ? `<div class="tt-rt-kv-grid">${payload.kv.map((row) => `
        <div class="tt-rt-kv">
          <span>${esc(row.k)}</span>
          <strong>${esc(row.v)}</strong>
        </div>
      `).join("")}</div>`
    : "";

  pop.classList.toggle("is-wide", Boolean(payload.wide));
  pop.classList.add("tt-has-corner-close");
  pop.innerHTML = `
    <button type="button" class="tt-rt-close tt-corner-close is-sm" data-rt-close aria-label="關閉說明">✕</button>
    <div class="tt-rt-scroll">
      <div class="tt-rt-head">
        <div class="tt-rt-title-wrap">
          ${payload.icon ? `<span class="tt-rt-ico">${esc(payload.icon)}</span>` : ""}
          <strong class="tt-rt-title">${esc(payload.title || "小鎮說明")}</strong>
          ${payload.badge ? `<span class="tt-rt-badge">${esc(payload.badge)}</span>` : ""}
        </div>
      </div>
      ${tagsHtml}
      ${kvHtml}
      <div class="tt-rt-sections">${sectionsHtml}</div>
      ${payload.footer ? `<div class="tt-rt-foot">${esc(payload.footer)}</div>` : ""}
    </div>
  `;

  pop.classList.remove("hidden");

  // 精準定位並保證四邊絕不超出螢幕；指定 data-tt-side="right" 時優先放左右側不遮蔽連線圖
  const margin = 18;
  const gap = 10;
  const aRect = anchorEl.getBoundingClientRect();
  const pRect = pop.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const preferSide = anchorEl.getAttribute?.("data-tt-side") === "right";

  let left = 0;
  let top = 0;
  let placedAbove = false;

  const canRight = aRect.right + gap + pRect.width <= vw - margin;
  const canLeft = aRect.left - gap - pRect.width >= margin;
  const fitBelow = aRect.bottom + 8 + pRect.height <= vh - margin;
  const fitAbove = aRect.top - 8 - pRect.height >= margin;

  if ((preferSide || (!fitBelow && !fitAbove)) && (canRight || canLeft)) {
    left = canRight ? aRect.right + gap : aRect.left - gap - pRect.width;
    top = aRect.top + aRect.height / 2 - pRect.height / 2;
    top = Math.max(margin, Math.min(vh - pRect.height - margin, top));
  } else {
    left = aRect.left + aRect.width / 2 - pRect.width / 2;
    left = Math.max(margin, Math.min(vw - pRect.width - margin, left));
    top = aRect.bottom + 8;
    if (!fitBelow && fitAbove) {
      top = aRect.top - pRect.height - 8;
      placedAbove = true;
    } else {
      top = Math.max(margin, Math.min(vh - pRect.height - margin, top));
    }
  }

  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
  pop.classList.toggle("is-above", placedAbove);
}

let _hoverHideTimer = 0;
let _hoverShowTimer = 0;

function cancelHoverShow() {
  if (_hoverShowTimer) {
    clearTimeout(_hoverShowTimer);
    _hoverShowTimer = 0;
  }
}

function cancelHoverHide() {
  if (_hoverHideTimer) {
    clearTimeout(_hoverHideTimer);
    _hoverHideTimer = 0;
  }
}

function scheduleHoverHide() {
  cancelHoverShow();
  cancelHoverHide();
  _hoverHideTimer = setTimeout(() => {
    hideRichTooltip();
  }, 120);
}

export function initRichTooltip() {
  if (_wired) return;
  _wired = true;
  const pop = ensurePopoverEl();

  pop.addEventListener("mouseenter", cancelHoverHide);
  pop.addEventListener("mouseleave", scheduleHoverHide);

  const canHover = () => (typeof window !== "undefined" && (!window.matchMedia || window.matchMedia("(hover: hover)").matches));

  document.addEventListener("mouseover", (e) => {
    if (!canHover()) return;
    const trigger = e.target.closest?.("[data-tt-tip]");
    if (!trigger) return;
    if (trigger.getAttribute("data-tt-trigger") === "click") return;
    if (e.relatedTarget && trigger.contains(e.relatedTarget)) return;
    cancelHoverHide();
    cancelHoverShow();
    const delayMs = trigger.classList.contains("tt-buff-pill") ? 480 : 280;
    const tipId = trigger.getAttribute("data-tt-tip");
    _hoverShowTimer = setTimeout(() => {
      _hoverShowTimer = 0;
      const payload = resolvePayload(tipId);
      if (payload && trigger.isConnected) showRichTooltip(trigger, payload);
    }, delayMs);
  });

  document.addEventListener("mouseout", (e) => {
    if (!canHover()) return;
    const trigger = e.target.closest?.("[data-tt-tip]");
    if (!trigger) return;
    if (trigger.getAttribute("data-tt-trigger") === "click") return;
    const rel = e.relatedTarget;
    if (rel && (trigger.contains(rel) || pop.contains(rel))) return;
    cancelHoverShow();
    scheduleHoverHide();
  });

  document.addEventListener("click", (e) => {
    cancelHoverShow();
    const closeBtn = e.target.closest?.("[data-rt-close]");
    if (closeBtn) {
      e.stopPropagation();
      cancelHoverHide();
      hideRichTooltip();
      return;
    }
    const trigger = e.target.closest?.("[data-tt-tip]");
    if (trigger) {
      const isInfoBtn = trigger.classList.contains("tt-info-btn") || trigger.classList.contains("tt-buff-summary");
      const isInteractive = Boolean(trigger.matches("button, a, [role='button'], input, select, textarea"));
      // 獨立 ? 按鈕隨時可點開；非按鈕之純說明標籤／卡片僅在無 hover 裝置（觸控）點擊開啟，避免干擾桌機按鈕功能
      if (!isInfoBtn && (canHover() || isInteractive)) return;
      e.preventDefault();
      e.stopPropagation();
      cancelHoverHide();
      if (_activeAnchor === trigger && _popEl && !_popEl.classList.contains("hidden")) {
        hideRichTooltip();
        return;
      }
      const tipId = trigger.getAttribute("data-tt-tip");
      const payload = resolvePayload(tipId);
      if (payload) showRichTooltip(trigger, payload);
      return;
    }
    if (_popEl && !_popEl.classList.contains("hidden") && !e.target.closest?.("#richTooltipPopover")) {
      hideRichTooltip();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && _popEl && !_popEl.classList.contains("hidden")) {
      e.stopPropagation();
      cancelHoverHide();
      hideRichTooltip();
    }
  }, true);

  const onDocScroll = (e) => {
    if (!_popEl || _popEl.classList.contains("hidden")) return;
    if (e.target && e.target.closest?.("#richTooltipPopover")) return;
    cancelHoverHide();
    hideRichTooltip();
  };
  document.addEventListener("scroll", onDocScroll, true);
  window.addEventListener("resize", () => {
    cancelHoverHide();
    hideRichTooltip();
  });
}
