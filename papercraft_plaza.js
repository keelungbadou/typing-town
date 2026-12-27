/**
 * 3D 日式色鉛筆手作紙雕小鎮世界 (Japanese Colored-Pencil Papercraft Miniature Valley)
 * Built on xikhar/papercraft (paperkit-2d + paperkit-3d + paper-motion):
 * - Expansive living valley (280x240): layered distant mountains, pine forest & lumber camp,
 *   golden farmland & windmill, winding river with arched bridges & boat, countryside railway
 *   with passing multi-car paper train & station, sakura tea park, market square & clocktower
 * - Dynamic Day-Night Cycle (Morning / Day / Sunset / Starry Night) with moving paper Sun & Moon,
 *   drifting paper clouds, soaring origami birds, glowing dusk/night windows, streetlamps & train
 * - Diverse villager occupations (伐木工、農夫、攤販、漁夫、站長郵差、學者、觀星師、園丁、守衛、清潔師)
 *   scattered widely across the entire valley (including beyond initial camera bounds!)
 * - Desktop: Wheel Zoom, Middle-Click Pan, Right-Click Orbit, Left-Click Interact
 * - Mobile: 1-Finger Pan, 2-Finger Pinch Zoom + Twist Orbit, Tap Interact
 * - Slacking-off antics, Rank Summon Rally, Random Click Emotes + Speech Bubbles, Find-Me Glide!
 */
(function (global) {
  "use strict";

  let _kitPromise = null;
  function loadPapercraftKit() {
    if (!_kitPromise) {
      _kitPromise = Promise.all([
        import("three"),
        import("./vendor/papercraft/paperkit-2d.js"),
        import("./vendor/papercraft/paperkit-3d.js?v=20261223c"),
      ]).then(([THREE, P2, P3]) => ({ THREE, P2, P3 }));
    }
    return _kitPromise;
  }

  // === JAPANESE HAND-PAINTED TRANSPARENT WATERCOLOR PAPER-DOLL ATLASES (208+ PARTS + HANDS) ===
  const WC_ATLAS_URLS = {
    faces_a:       "/assets/paper_doll/faces_a.webp?v=1kclean",
    faces_b:       "/assets/paper_doll/faces_b.webp?v=1kclean",
    faces_c:       "/assets/paper_doll/faces_c.webp?v=1kclean",
    hairs_back:    "/assets/paper_doll/hairs_back.webp?v=1kclean",
    hairs_front:   "/assets/paper_doll/hairs_front.webp?v=1kclean",
    hairs:         "/assets/paper_doll/hairs.webp?v=1kclean",
    hairs_m_back:  "/assets/paper_doll/hairs_m_back.webp?v=1kclean",
    hairs_m_front: "/assets/paper_doll/hairs_m_front.webp?v=1kclean",
    hairs_m:       "/assets/paper_doll/hairs_m_back.webp?v=1kclean",
    outfits:       "/assets/paper_doll/outfits.webp?v=1kclean",
    outfits_m:     "/assets/paper_doll/outfits_m.webp?v=1kclean",
    legs:          "/assets/paper_doll/legs.webp?v=1kclean",
    legs_m:        "/assets/paper_doll/legs_m.webp?v=1kclean",
    hats:          "/assets/paper_doll/hats.webp?v=1kclean",
    hats_m:        "/assets/paper_doll/hats_m.webp?v=1kclean",
    props:         "/assets/paper_doll/props.webp?v=1kclean",
    props_m:       "/assets/paper_doll/props_m.webp?v=1kclean",
    hands:         "/assets/paper_doll/hands.webp?v=1kclean",
    neck:          "/assets/paper_doll/neck.webp?v=1kclean",
  };
  // === MULTI-POINT OPAQUE-BOUNDS & SEMANTIC SOCKET RIG (ALL 211 ITEMS, 0..256 NORMALIZED SPACE) ===
  // faces_*  (5 sockets): [w, h, cx, y0(top), y1(chin), skullW, eyeY, earY]
  // hairs*   (3 sockets): [w, h, crownY, templeW, cavCx, cavW, targetRatio, crownLift]
  // outfits* (6 sockets): [w, h, y0(neck), neckCx, shY, shW, lx, ly, rx, ry, handType, neckDepth, ds, dy]
  // legs*    (3 sockets): [w, h, y0(waist), y1(sole), waistCx, waistW, soleCx]
  // hats*    (1-3 sock.): [w, h, cx, cy, y0, y1, type(0=cap,1=eyes,2=brow,3=ears,4=frame,5=top,6=side), anchorY, wRatio, dx, dy, ds]
  // props*   (0..9: 1pt): [w, h, cx, cy, gx, gy, size]
  //          (10..15:2pt):[w, h, cx, cy, mountMode(0=shoulders,1=neckFront), mountY, spanRatio, dy, ds]
  // hands    (2 sockets): [y0(wrist), h, palmX, palmY]
  // neck     (2 sockets): [w, h, topY, botY]
  const WC_RIG = {
    faces_a: [[144,140,127.5,58,197,126.0,133.5,139.2],[144,140,127.5,58,197,126.0,133.5,139.2],[144,140,127.5,58,197,126.0,137.2,139.2],[144,141,127.5,57,197,126.0,144.4,138.8],[144,140,127.5,58,197,126.0,132.8,139.2],[144,140,127.5,58,197,126.0,133.4,139.2],[144,140,127.5,58,197,126.0,137.5,139.2],[144,141,127.5,57,197,126.0,132.5,138.8],[144,141,127.5,57,197,126.0,134.4,138.8],[144,141,127.5,57,197,126.0,140.5,138.8],[144,141,127.5,57,197,126.0,134.3,138.8],[144,141,127.5,57,197,126.0,139.8,138.8],[144,141,127.5,57,197,126.0,134.5,138.8],[144,142,127.5,57,198,126.0,133.4,139.4],[144,141,127.0,57,197,125.0,141.5,138.8],[144,141,127.5,57,197,126.0,136.5,138.8]],
    faces_b: [[144,143,127.5,56,198,118.0,131.6,138.9],[126,152,127.5,52,203,112.0,136.2,140.2],[128,152,127.5,52,203,108.0,126.5,140.2],[126,152,127.5,52,203,110.0,131.1,140.2],[124,152,127.0,52,203,105.0,130.7,140.2],[137,152,127.0,52,203,117.0,131.9,140.2],[142,152,127.5,52,203,116.0,126.5,140.2],[126,152,127.5,52,203,108.0,132.2,140.2],[144,143,127.5,56,198,118.0,132.4,138.9],[120,152,127.5,52,203,102.0,126.5,140.2],[144,136,127.5,60,195,108.0,136.6,138.9],[128,152,127.0,52,203,107.0,126.5,140.2],[122,152,127.5,52,203,106.0,128.4,140.2],[144,150,127.5,53,202,118.0,129.9,140.0],[120,152,127.5,52,203,104.0,126.5,140.2],[138,152,127.5,52,203,118.0,126.5,140.2]],
    faces_c: [[128,152,127.5,52,203,108.0,126.5,140.2],[124,152,127.5,52,203,110.0,130.8,140.2],[144,142,127.5,57,198,116.0,130.9,139.4],[118,152,127.5,52,203,104.0,132.2,140.2],[124,152,127.5,52,203,108.0,127.0,140.2],[128,152,127.5,52,203,108.0,132.6,140.2],[137,152,127.5,52,203,118.0,136.7,140.2],[144,144,127.0,56,199,99.0,134.1,139.5],[136,152,127.5,52,203,114.0,126.6,140.2],[121,152,127.0,52,203,107.0,129.2,140.2],[144,147,127.0,54,200,121.0,137.6,139.3],[132,152,127.5,52,203,114.0,130.0,140.2],[120,152,128.0,52,203,103.0,133.0,140.2],[120,152,127.5,52,203,104.0,130.9,140.2],[144,142,127.0,57,198,117.0,131.6,139.4],[122,152,127.5,52,203,104.0,126.5,140.2]],
    hairs: [[197,233,4,170,129.6,107.5,1.46,0.13],[225,212,4,209,128.0,150.5,1.50,0.18],[221,213,4,189,132.3,124.5,1.46,0.13],[212,226,4,188,127.2,101.0,1.48,0.13],[206,233,4,205,128.8,114.0,1.50,0.13],[189,233,20,149,128.3,81.5,1.38,0.08],[174,233,13,152,125.2,107.0,1.38,0.11],[226,210,4,226,128.5,162.7,1.54,0.13],[160,233,20,155,127.8,87.5,1.38,0.09],[236,228,3,192,125.2,110.0,1.48,0.13],[237,234,3,203,128.0,99.0,1.50,0.13],[226,233,4,199,128.5,117.0,1.50,0.13],[172,233,20,151,128.9,82.0,1.40,0.09],[206,233,4,171,128.8,115.5,1.44,0.12],[202,233,4,188,122.0,93.0,1.50,0.09],[224,234,3,197,130.8,112.0,1.48,0.13]],
    hairs_m: [[237,229,4,228,127.5,110.0,1.46,0.13],[215,197,4,212,128.5,111.5,1.44,0.14],[123,114,31,132,128.0,85.5,1.12,0.09],[231,192,4,226,129.0,162.7,1.50,0.17],[230,207,3,226,127.5,162.7,1.44,0.14],[231,233,4,222,126.5,159.8,1.46,0.14],[167,208,4,167,127.5,125.0,1.38,0.18],[166,150,7,168,128.0,122.5,1.34,0.13],[236,219,4,224,126.5,161.3,1.46,0.14],[165,151,4,162,127.5,103.0,1.36,0.16],[227,209,4,222,128.0,108.0,1.48,0.15],[216,210,4,212,128.0,120.5,1.44,0.11],[214,207,4,212,128.0,108.0,1.46,0.16],[199,190,3,196,128.6,121.5,1.38,0.13],[208,233,4,171,128.0,92.5,1.42,0.16],[140,102,22,146,128.0,82.0,1.18,0.12]],
    outfits: [[217,223,16,127.0,51.7,92.2,36,194,220,194,0,0.13,0,0],[192,222,17,127.0,52.5,106.6,60,114,196,114,1,0.12,0,0],[204,222,17,126.5,52.5,103.0,46,148,210,148,1,0.10,0,0],[228,222,17,127.0,52.5,97.2,32,204,224,204,0,0.14,0,0],[231,222,17,127.5,52.5,98.6,34,182,222,182,0,0.12,0,0],[234,214,17,127.5,51.2,108.0,26,212,230,212,0,0.06,0,0],[191,223,17,127.5,52.7,99.4,50,150,206,150,1,0.10,0,0],[210,223,17,127.5,52.7,95.0,36,192,220,192,0,0.06,0,0],[211,222,17,127.0,52.5,111.6,44,126,212,126,1,0.12,0,0],[232,222,17,127.5,52.5,101.5,32,212,224,212,0,0.05,0,0],[231,223,16,127.5,51.7,97.9,36,184,220,184,0,0.12,0,0],[232,222,17,128.0,52.5,107.3,30,186,226,186,0,0.10,0,0],[221,222,17,126.5,52.5,104.4,32,220,224,220,0,0.06,0,0],[220,223,17,127.5,52.7,100.1,36,192,220,192,0,0.09,0,0],[234,214,17,127.0,51.2,110.9,28,206,228,206,0,0.12,0,0],[223,223,17,127.5,52.7,97.2,38,190,218,190,0,0.06,0,0]],
    outfits_m: [[236,202,16,127.5,48.3,102.2,30,184,226,184,0,0.11,-0.07,0.0],[236,223,16,127.5,51.7,85.0,32,184,224,184,0,0.08,0.0,0.0],[236,209,16,127.5,49.4,95.8,30,190,226,190,0,0.08,-0.04,0.0],[235,207,17,127.5,50.1,109.4,32,184,224,184,0,0.07,-0.05,0.0],[236,223,16,127.5,51.7,105.8,32,184,224,184,0,0.12,0.0,0.0],[234,213,17,127.5,51.1,128.2,44,116,212,116,1,0.12,-0.03,0.0],[234,190,16,127.5,46.4,112.3,32,174,224,174,0,0.11,-0.11,0.0],[222,224,16,127.0,51.8,97.9,36,178,220,178,0,0.14,0.0,0.0],[236,203,16,127.0,48.5,102.2,30,184,226,184,0,0.08,-0.06,0.0],[227,224,16,127.0,51.8,86.4,34,186,222,186,0,0.06,0.0,0.0],[236,209,16,127.0,49.4,121.0,32,174,224,174,0,0.09,-0.04,0.0],[235,209,16,127.0,49.4,105.1,32,162,224,162,0,0.14,-0.04,0.0],[228,224,16,127.5,51.8,100.8,34,182,222,182,0,0.11,0.0,0.0],[235,224,16,127.0,51.8,108.0,34,168,222,168,0,0.12,0.0,0.0],[236,209,16,127.0,49.4,103.7,30,188,226,188,0,0.09,-0.05,0.0],[236,224,16,127.0,51.8,116.6,32,184,224,184,0,0.07,0.0,0.0]],
    legs: [[143,230,12,241,126.5,126.0,127.0],[138,229,13,241,127.0,105.0,127.5],[152,230,12,241,126.5,142.0,127.5],[141,230,12,241,127.5,118.0,127.0],[144,230,12,241,127.5,106.0,127.5],[147,229,12,240,126.5,116.0,127.0],[146,230,12,241,127.5,120.0,127.5],[118,230,12,241,127.5,104.0,127.5],[108,229,13,241,127.0,99.0,127.5],[152,229,12,240,127.5,122.0,127.0],[140,229,12,240,128.0,113.0,127.5],[138,230,12,241,127.5,114.0,127.5],[119,230,12,241,127.0,111.0,127.0],[158,230,12,241,127.5,110.0,127.5],[145,229,12,240,128.5,116.0,127.0],[117,230,12,241,128.5,104.0,127.0]],
    legs_m: [[176,230,12,241,127.5,98.0,127.5],[176,230,12,241,127.0,101.0,127.5],[178,230,12,241,127.5,102.0,127.5],[173,229,13,241,127.0,97.0,127.0],[178,230,12,241,127.5,104.0,127.5],[177,230,12,241,126.5,104.0,127.0],[176,229,12,240,127.5,102.0,127.5],[168,229,13,241,127.0,99.0,127.5],[179,230,12,241,127.5,104.0,127.0],[180,230,12,241,127.0,101.0,127.5],[180,230,12,241,128.0,105.0,127.5],[178,230,12,241,127.5,102.0,127.5],[178,230,12,241,127.0,99.0,127.5],[184,230,12,241,127.0,105.0,127.5],[168,230,12,241,127.5,100.0,127.5],[174,230,12,241,127.5,100.0,127.5]],
    hats: [[218,179,127.5,129.0,40,218,5,201.1,0.94,0.0,-0.06,0.0],[218,113,127.5,162.0,106,218,0,205.4,1.38,0.0,0.0,0.0],[220,104,127.5,167.5,116,219,0,205.4,1.82,0.0,0.0,0.0],[218,166,127.5,135.5,53,218,5,194.1,0.96,0.0,-0.32,0.0],[218,131,127.5,153.0,88,218,5,208.5,1.18,0.0,-0.17,0.0],[220,159,127.5,140.0,61,219,0,194.6,1.86,0.0,0.02,0.0],[218,130,127.5,153.5,89,218,0,200.8,1.38,0.0,0.0,0.0],[158,199,127.5,119.0,20,218,6,129.4,0.86,0.44,0.06,0.0],[220,122,127.5,158.5,98,219,2,165.1,1.28,0.0,0.10,0.0],[218,151,127.5,143.0,68,218,0,197.9,1.44,0.0,-0.01,0.0],[218,151,127.5,143.0,68,218,5,197.9,1.34,0.0,-0.10,0.0],[218,155,127.5,141.0,64,218,6,141.5,0.64,0.44,0.02,0.0],[219,138,128.0,150.5,82,219,0,197.9,1.56,0.0,-0.02,0.0],[192,198,127.5,119.5,21,218,5,207.1,0.82,0.0,-0.19,0.0],[220,159,127.5,140.0,61,219,5,197.7,1.40,0.0,-0.22,0.0],[218,109,127.5,164.0,110,218,5,208.1,1.20,0.0,-0.18,0.0]],
    hats_m: [[218,175,127.5,131.0,44,218,0,198.0,1.38,0.0,-0.12,0.0],[218,162,127.5,115.5,35,196,0,184.0,1.32,0.0,-0.10,0.0],[214,200,127.5,119.5,20,219,3,176.0,1.40,0.0,-0.09,0.0],[220,98,127.5,170.5,122,219,2,171.0,1.34,0.0,0.12,0.0],[220,88,127.5,175.5,132,219,1,174.2,1.28,0.0,0.0,0.0],[220,139,127.5,150.0,81,219,0,197.8,1.58,0.0,-0.10,0.0],[220,83,127.5,178.0,137,219,2,178.5,1.14,0.0,0.02,0.0],[216,200,127.5,119.5,20,219,4,144.0,2.08,0.0,0.02,0.0],[142,200,127.5,119.5,20,219,4,140.0,1.76,0.0,0.03,0.0],[220,110,127.5,164.5,110,219,0,204.6,1.82,0.0,-0.06,0.0],[220,175,127.5,132.0,45,219,5,202.5,1.06,0.0,-0.18,0.0],[220,196,127.5,121.5,24,219,3,180.8,1.44,0.0,-0.09,0.0],[218,140,127.5,117.5,48,187,0,163.0,1.44,0.0,-0.06,0.0],[220,171,127.5,134.0,49,219,0,199.5,1.38,0.0,-0.12,0.0],[188,200,127.5,119.5,20,219,4,132.0,1.68,0.0,0.04,0.0],[204,200,127.5,119.5,20,219,4,132.0,1.82,0.0,-0.08,0.0]],
    props: [[223,164,128.0,127.5,52,127,0.68],[204,223,127.5,127.0,152,97,1.12],[224,188,127.5,127.5,161,59,0.72],[222,189,127.5,127.0,120,52,0.74],[195,222,128.0,127.5,77,182,1.22],[193,222,127.0,127.5,97,164,0.86],[196,222,127.5,127.5,98,156,1.08],[207,223,127.0,128.0,61,168,1.06],[193,222,127.0,127.5,104,158,1.06],[222,156,127.5,127.5,56,93,0.50],[173,223,127.0,127.0,1,78.4,0.96,-0.02,0.0],[207,222,127.0,127.5,0,70.3,1.28,-0.02,0.0],[207,224,127.0,127.5,0,47.4,1.58,-0.04,0.0],[222,220,127.5,127.5,0,48.8,1.60,-0.04,0.0],[222,190,127.5,127.5,0,97.6,1.76,-0.02,0.0],[162,224,127.5,127.5,0,87.7,1.50,-0.02,0.0]],
    props_m: [[224,218,127.5,127.5,72,196,1.12],[219,223,127.0,128.0,58,206,1.32],[224,218,127.5,127.5,110,152,1.26],[222,222,127.5,127.5,94,150,0.68],[218,224,127.5,127.5,114,152,1.18],[223,199,128.0,127.0,80,150,0.76],[219,224,127.0,127.5,118,156,1.22],[204,222,127.5,127.5,114,132,1.08],[224,189,127.5,127.0,114,120,0.76],[209,223,127.0,127.0,66,188,1.28],[192,223,127.5,128.0,0,66.1,1.38,-0.04,0.0],[223,190,128.0,127.5,0,86.2,1.68,-0.04,0.0],[207,224,127.0,127.5,0,96.6,1.60,-0.02,0.0],[186,224,127.5,127.5,0,103.4,1.74,-0.04,0.0],[224,122,127.5,127.5,0,103.6,1.84,-0.02,0.0],[214,224,127.5,127.5,0,65.3,1.74,-0.06,0.0]],
    hands: [[15,123,72,102],[15,167,69,134]],
    neck: [121,206,20,225],
  };

  const TUNABLE_PARTS = ["hat", "hair", "face", "neck", "outfit", "hands", "legs", "prop", "back"];
  const DEFAULT_LAYER_ORDER = ["back", "legs", "hands", "outfit", "neck", "prop", "face", "hair", "hat"];
  function sanitizePaperDollLayerOrder(raw) {
    if (!Array.isArray(raw) || !raw.length) return null;
    const seen = new Set();
    const cleaned = [];
    raw.forEach((k) => {
      if (typeof k === "string" && DEFAULT_LAYER_ORDER.includes(k) && !seen.has(k)) {
        seen.add(k);
        cleaned.push(k);
      }
    });
    DEFAULT_LAYER_ORDER.forEach((k) => {
      if (!seen.has(k)) cleaned.push(k);
    });
    const isDefault = cleaned.every((k, i) => k === DEFAULT_LAYER_ORDER[i]);
    return isDefault ? null : cleaned;
  }
  function getEffectiveLayerOrder(customLayerOrder, isFrontBack = false) {
    const clean = sanitizePaperDollLayerOrder(customLayerOrder);
    if (clean) return clean.slice();
    if (isFrontBack) return ["legs", "hands", "outfit", "neck", "back", "prop", "face", "hair", "hat"];
    return DEFAULT_LAYER_ORDER.slice();
  }
  function getDollLayerZMap(customLayerOrder, isFrontBack = false) {
    const order = getEffectiveLayerOrder(customLayerOrder, isFrontBack);
    const zMap = {};
    order.forEach((k, idx) => {
      zMap[k] = (idx - 4) * 0.036;
    });
    const hairZ = zMap.hair ?? 0.108;
    const outfitZ = zMap.outfit ?? -0.036;
    // Back hair naturally sits behind the outfit collar, unless hair itself is ordered behind outfit or moved back
    zMap.hairs_back = Math.min(outfitZ - 0.022, hairZ - 0.022);
    return { order, zMap };
  }

  function sanitizePaperDollTuning(raw) {
    const out = {};
    if (!raw || typeof raw !== "object") return out;
    const clamp = (v, lo, hi, def) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return def;
      return Math.round(Math.max(lo, Math.min(hi, n)) * 100) / 100;
    };
    TUNABLE_PARTS.forEach((k) => {
      const src = raw[k];
      if (!src || typeof src !== "object") return;
      const dx = clamp(src.dx, -0.55, 0.55, 0);
      const dy = clamp(src.dy, -0.55, 0.55, 0);
      const sx = clamp(src.sx, 0.55, 1.55, 1);
      const sy = clamp(src.sy, 0.55, 1.55, 1);
      if (dx !== 0 || dy !== 0 || sx !== 1 || sy !== 1) {
        out[k] = { dx, dy, sx, sy };
      }
    });
    return out;
  }

  // Multi-Point Semantic Socket Layout Engine (shared 100% identically by 3D Plaza & 2D Wardrobe!).
  // Layer 1: Opaque bounds + part-specific multi-point sockets -> Layer 2: Per-item +/- style delta -> Layer 3: User tuning.
  function computeDollLayout({
    faceAtlas = "faces_b", faceCell = 0,
    hairAtlas = "hairs", hairCell = 0,
    outfitAtlas = "outfits", outfitCell = 0,
    legsAtlas = "legs", legsCell = 0,
    hatAtlas = "hats", hatCell = -1,
    propAtlas = "props", propCell = 0,
    backAtlas = "props", backCell = -1,
    tuning,
  }) {
    const faceR = (WC_RIG[faceAtlas] || WC_RIG.faces_b)[faceCell] || WC_RIG.faces_b[0];
    const hairR = (WC_RIG[hairAtlas] || WC_RIG.hairs)[hairCell] || WC_RIG.hairs[0];
    const outR  = (WC_RIG[outfitAtlas] || WC_RIG.outfits)[outfitCell] || WC_RIG.outfits[0];
    const legR  = (WC_RIG[legsAtlas] || WC_RIG.legs)[legsCell] || WC_RIG.legs[0];
    const T = (k) => (tuning && tuning[k]) ? tuning[k] : { dx: 0, dy: 0, sx: 1, sy: 1 };

    // 1. Legs (3 sockets: lWaist, rWaist, sole) — sole pinned to ground y=0.02, waist centered at x=0
    const [, legH, , legY1, legWaistCx] = legR;
    const legTileS = 1.38 / (legH / 256);
    const legX = ((128 - legWaistCx) / 256) * legTileS;
    const legCY = 0.02 + ((legY1 - 128) / 256) * legTileS;

    // 2. Outfit (6 sockets: neck, lShoulder, rShoulder, lCuff, rCuff, waist + per-item style delta [ds, dy])
    const [, outH, outY0, outNeckCx, outShY, outShW, hlx, hly, hrx, hry, htype, neckDepth, outDs, outDy] = outR;
    const outTileS = (1.44 / (outH / 256)) * (1 + (outDs || 0));
    const outX = ((128 - outNeckCx) / 256) * outTileS;
    const outNeckY = 2.40 + (outDy || 0);
    const outCY = outNeckY - ((128 - outY0) / 256) * outTileS;
    const outShoulderY = outCY + ((128 - outShY) / 256) * outTileS;
    const outShoulderW = (outShW / 256) * outTileS;

    // 3. Hands (2 sockets: wrist -> outfit cuffs, palm -> handheld prop)
    const handR = WC_RIG.hands[htype] || WC_RIG.hands[0];
    const handTileH = (htype === 0 ? 0.36 : 0.58) / (handR[1] / 256);
    const handTileW = handTileH * 0.5;
    const th = T("hands");
    const lCuffX = outX + ((hlx - 128) / 256) * outTileS - th.dx;
    const lCuffY = outCY + ((128 - hly) / 256) * outTileS + th.dy;
    const rCuffX = outX + ((hrx - 128) / 256) * outTileS + th.dx;
    const rCuffY = outCY + ((128 - hry) / 256) * outTileS + th.dy;
    const wristTopOff = ((128 - handR[0]) / 256) * handTileH;
    const lHandCY = lCuffY + 0.09 - wristTopOff;
    const rHandCY = rCuffY + 0.09 - wristTopOff;
    const palmX = rCuffX + ((handR[2] - 64) / 128) * handTileW;
    const palmY = rHandCY + ((128 - handR[3]) / 256) * handTileH;

    // 4. Handheld Prop (1 socket: grip [gx, gy] pinned directly onto Right Hand palm!)
    const propR = (WC_RIG[propAtlas] || WC_RIG.props)[propCell] || WC_RIG.props[0];
    const [pW, pH, , , pGx, pGy, pSize] = propR;
    const propTileS = pSize / (Math.max(pW, pH) / 256);
    const propCX = palmX - ((pGx - 128) / 256) * propTileS;
    const propCY = palmY + ((pGy - 128) / 256) * propTileS;

    // 5. Face (5 Master Head Sockets: top, chin, eyeY, earY, skullW -> drives Hair & ALL Hat sub-types!)
    const [, fH, fCx, fY0, fY1, fSkullW, fEyeY, fEarY] = faceR;
    const faceTileS = 0.94 / (fH / 256);
    const faceX = ((128 - fCx) / 256) * faceTileS;
    const chinY = 2.34;
    const faceCY = chinY + ((fY1 - 128) / 256) * faceTileS;
    const faceTopY = faceCY + ((128 - fY0) / 256) * faceTileS;
    const faceEyeY = faceCY + ((128 - fEyeY) / 256) * faceTileS;
    const faceEarY = faceCY + ((128 - fEarY) / 256) * faceTileS;
    const faceBrowY = faceEyeY + 0.145;
    const faceSkullW = (fSkullW / 256) * faceTileS;

    // 5b. Watercolor Neck (2 real opaque sockets from WC_RIG.neck: slender chibi neck emerging cleanly from every collar!)
    const [nOpaqueW, nOpaqueH, nY0, nY1] = WC_RIG.neck;
    const nTop = chinY + 0.09;
    const nBot = chinY - Math.max(0.11, Math.min(0.18, (neckDepth ?? 0.11) + 0.05));
    const neckOpaqueTargetW = Math.max(0.24, Math.min(0.30, faceSkullW * 0.38));
    const neckH = (nTop - nBot) / (nOpaqueH / 256);
    const neckW = neckOpaqueTargetW / (nOpaqueW / 256);
    const neckCY = nTop - ((128 - nY0) / 256) * neckH;

    // 6. Hair (3 sockets: crownY, cavL/cavR -> cavCx + templeW; null when "none"/bald so hats anchor to skull top!)
    const tHair = T("hair");
    let hair = null;
    let hairCrownY = faceTopY + 0.04;
    if (hairCell >= 0) {
      const [, , hCrownY, hTempleW, hCavCx, , hRatio, hLift] = hairR;
      const rawHairW = (faceSkullW * hRatio) / (hTempleW / 256);
      const hairTileW = Math.max(faceTileS * 0.72, Math.min(faceTileS * 1.15, rawHairW));
      const baseHairH = (0.94 / (146 / 256)) * 0.96;
      const hairTileH = Math.max(hairTileW * 0.88, Math.min(hairTileW * 1.14, baseHairH));
      const hairCX = ((128 - hCavCx) / 256) * hairTileW;
      const hairCY = (faceTopY + hLift) - ((128 - hCrownY) / 256) * hairTileH;
      hairCrownY = hairCY + ((128 - hCrownY) / 256) * hairTileH;
      hair = { x: hairCX + tHair.dx, y: hairCY + tHair.dy, w: hairTileW * tHair.sx, h: hairTileH * tHair.sy };
    }

    // 7. Hat (1..3 Semantic Sockets by sub-type + per-item style +/- delta [dx, dy, ds]!)
    //    0=cap(brow/crown blend), 1=visor(faceEyeY), 2=band(faceBrowY), 3=headset(faceEarY),
    //    4=open-helmet(faceBrowY), 5=top-crown(hairCrownY), 6=side-clip(temple)
    const tHat = T("hat");
    let hat = null;
    const hatArr = WC_RIG[hatAtlas] || WC_RIG.hats;
    if (hatCell >= 0 && hatArr[hatCell]) {
      const [hw, hh, hcx, , hy0, , hType, hAnchorY, wRatio, hDx, hDy, hDs] = hatArr[hatCell];
      const hatTileS = ((faceSkullW * wRatio) / (hw / 256)) * (1 + (hDs || 0));
      const hatCX = (hDx || 0) * faceSkullW - ((hcx - 128) / 256) * hatTileS;
      let targetY;
      if (hType === 1) {
        targetY = faceEyeY + (hDy || 0);
      } else if (hType === 2) {
        targetY = faceBrowY + 0.08 + (hDy || 0);
      } else if (hType === 3) {
        targetY = faceEarY + (hDy || 0);
      } else if (hType === 4) {
        targetY = faceBrowY + 0.06 + (hDy || 0);
      } else if (hType === 5) {
        // Hair-resting ornaments (crowns, bows, tiaras, birds, chef hat): anchor onto the solid upper-hair curve
        // (blending hairCrownY & skull top) so they nestle ONTO the hair instead of floating above stray tips!
        const hairRestY = hair ? (hairCrownY * 0.45 + (faceTopY + 0.10) * 0.55) : (faceTopY + 0.04);
        targetY = hairRestY + (hDy || 0);
      } else if (hType === 6) {
        targetY = faceTopY - 0.06 + (hDy || 0);
      } else {
        targetY = faceBrowY * 0.56 + (hairCrownY - 0.16) * 0.44 + (hDy || 0);
      }
      const hatCY = targetY + ((hAnchorY - 128) / 256) * hatTileS;
      const hwFin = hatTileS * tHat.sx, hhFin = hatTileS * tHat.sy;
      const hatTopY = hatCY + tHat.dy + ((128 - hy0) / 256) * hhFin;
      hat = { x: hatCX + tHat.dx, y: hatCY + tHat.dy, w: hwFin, h: hhFin, topY: hatTopY };
    }

    // 8. Back Accessory (2-point outfit.shoulders socket OR 1-point outfit.neck front socket + style +/- delta!)
    const tBack = T("back");
    let back = null;
    const backArr = WC_RIG[backAtlas] || WC_RIG.props;
    if (backCell >= 10 && backArr[backCell]) {
      const [bW, , bCx, , bMode, bMountY, bSpanRatio, bDy, bDs] = backArr[backCell];
      const isFront = bMode === 1;
      const refSpan = isFront
        ? Math.max(0.72, Math.min(0.96, outShoulderW * 1.15))
        : Math.max(0.96, Math.min(1.12, outShoulderW * 1.38));
      const bs = ((refSpan * bSpanRatio) / (bW / 256)) * (1 + (bDs || 0));
      const targetMountY = isFront ? (outNeckY - 0.12 + (bDy || 0)) : (outShoulderY - 0.04 + (bDy || 0));
      const backX = ((128 - bCx) / 256) * bs;
      const backY = targetMountY + ((bMountY - 128) / 256) * bs;
      back = { x: backX + tBack.dx, y: backY + tBack.dy, w: bs * tBack.sx, h: bs * tBack.sy, isFront };
    }

    const tLeg = T("legs"), tOut = T("outfit"), tProp = T("prop"), tFace = T("face"), tNeck = T("neck");
    return {
      leg:   { x: legX + tLeg.dx, y: legCY + tLeg.dy, w: legTileS * tLeg.sx, h: legTileS * tLeg.sy },
      out:   { x: outX + tOut.dx, y: outCY + tOut.dy, w: outTileS * tOut.sx, h: outTileS * tOut.sy },
      lCuff: { x: lCuffX, y: lCuffY },
      rCuff: { x: rCuffX, y: rCuffY },
      hand:  { w: handTileW * th.sx, h: handTileH * th.sy, lY: lHandCY, rY: rHandCY, type: htype },
      prop:  { x: propCX + tProp.dx, y: propCY + tProp.dy, w: propTileS * tProp.sx, h: propTileS * tProp.sy },
      face:  { x: faceX + tFace.dx, y: faceCY + tFace.dy, w: faceTileS * tFace.sx, h: faceTileS * tFace.sy },
      neck:  { x: tNeck.dx, y: neckCY + tNeck.dy, w: neckW * tNeck.sx, h: neckH * tNeck.sy },
      hair,
      hat,
      back,
      topY: Math.max(hair ? hairCrownY + tHair.dy : hairCrownY, hat ? hat.topY : hairCrownY),
    };
  }
  let _wcAtlasPromise = null;
  function loadWatercolorAtlases(onProgress = null) {
    if (!_wcAtlasPromise) {
      const entries = Object.entries(WC_ATLAS_URLS);
      const uniqueUrls = Array.from(new Set(entries.map(([, url]) => url)));
      const total = uniqueUrls.length;
      let done = 0;
      const byUrl = new Map();
      const loadOne = (url) => new Promise((resolve) => {
        const img = new Image();
        const finish = (val) => {
          done++;
          if (typeof onProgress === "function") onProgress(done, total);
          resolve(val);
        };
        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().catch(() => {}).finally(() => finish(img));
          } else {
            finish(img);
          }
        };
        img.onerror = () => finish(null);
        img.src = url;
      });
      _wcAtlasPromise = Promise.all(
        uniqueUrls.map((url) => loadOne(url).then((img) => { byUrl.set(url, img); }))
      ).then(() => {
        const out = Object.fromEntries(entries.map(([key, url]) => [key, byUrl.get(url) || null]));
        // Never permanently cache a failed atlas load
        if (Object.values(out).some((v) => !v)) _wcAtlasPromise = null;
        return out;
      });
    }
    return _wcAtlasPromise;
  }

  const GROUND_CACHE_NAME = "cap-plaza-ground-v4";
  const getGroundCacheUrl = (ppu) => `/__plaza_ground_ppu_${ppu}.webp`;

  async function restoreCachedGroundTexture(ppu) {
    if (_valleyGroundCanvasCache.has(ppu) || typeof caches === "undefined") return;
    try {
      caches.delete("cap-plaza-ground-v1").catch(() => {});
      caches.delete("cap-plaza-ground-v2").catch(() => {});
      const cache = await caches.open(GROUND_CACHE_NAME);
      const res = await cache.match(getGroundCacheUrl(ppu));
      if (!res) return;
      const blob = await res.blob();
      // Always decode to HTMLImageElement (not ImageBitmap) so WebGL UNPACK_FLIP_Y_WEBGL matches CanvasTexture identically!
      const img = new Image();
      const objUrl = URL.createObjectURL(blob);
      await new Promise((resolve) => {
        img.onload = () => {
          URL.revokeObjectURL(objUrl);
          if (typeof img.decode === "function") {
            img.decode().catch(() => {}).finally(() => { _valleyGroundCanvasCache.set(ppu, img); resolve(); });
          } else {
            _valleyGroundCanvasCache.set(ppu, img);
            resolve();
          }
        };
        img.onerror = () => { URL.revokeObjectURL(objUrl); resolve(); };
        img.src = objUrl;
      });
    } catch {}
  }

  async function preloadPapercraftPlaza(onProgress = null) {
    const safeProg = typeof onProgress === "function" ? onProgress : () => {};
    let kitDone = 0;
    const totalAtlases = new Set(Object.values(WC_ATLAS_URLS)).size;
    const totalUnits = totalAtlases + 3;
    let atlasDone = 0;
    const isMob = typeof window !== "undefined" && window.innerWidth <= 640;
    const emit = () => safeProg(Math.min(totalUnits, kitDone + atlasDone), totalUnits);
    const [kit, atlases] = await Promise.all([
      loadPapercraftKit().then((k) => { kitDone = 3; emit(); return k; }),
      loadWatercolorAtlases((d) => { atlasDone = d; emit(); }),
      restoreCachedGroundTexture(isMob ? 6 : 8),
    ]);
    emit();
    return { kit, atlases };
  }

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    const str = String(s || "cap");
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function escHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 12-Tier Gender-Neutral Competitive Hierarchy (for Summon Rally authority)
  const RANK_TIER_MAP = {
    "王者": 0, "領主": 1, "宗師": 2, "導師": 3,
    "賢者": 4, "騎士": 5, "菁英": 6, "先鋒": 7,
    "新星": 8, "旅者": 9, "學徒": 10, "平民": 11,
  };

  // === XP-INTEGRATED JAPANESE WATERCOLOR PAPER-DOLL WARDROBE (208+ REAL FLOW ASSETS!) ===
  const PAPERCRAFT_WARDROBE = {
    face: [
      // 16 Diverse Face Shapes (faces_b)
      { id: "fb_0",  atlas: "faces_b", cell: 0,  label: "蘋果圓臉", xp: 0,    price: 0 },
      { id: "fb_3",  atlas: "faces_b", cell: 3,  label: "溫柔鵝蛋", xp: 0,    price: 50 },
      { id: "fb_5",  atlas: "faces_b", cell: 5,  label: "淚痣愛心", xp: 0,    price: 50 },
      { id: "fb_8",  atlas: "faces_b", cell: 8,  label: "雀斑眨眼", xp: 0,    price: 60 },
      // 16 Cool Boy Diverse Face Shapes (faces_c)
      { id: "fc_0",  atlas: "faces_c", cell: 0,  label: "英氣方顎男", xp: 0,    price: 50 },
      { id: "fc_1",  atlas: "faces_c", cell: 1,  label: "俊秀V顎男",  xp: 0,    price: 50 },
      { id: "fc_10", atlas: "faces_c", cell: 10, label: "陽光雀斑男", xp: 0,    price: 60 },
      { id: "fc_2",  atlas: "faces_c", cell: 2,  label: "元氣大笑男", xp: 0,    price: 70 },
      { id: "fc_3",  atlas: "faces_c", cell: 3,  label: "黑框學霸男", xp: 0,    price: 90 },
      { id: "fc_4",  atlas: "faces_c", cell: 4,  label: "鼻貼熱血男", xp: 0,    price: 110 },
      { id: "fc_6",  atlas: "faces_c", cell: 6,  label: "虎牙壞笑男", xp: 0,    price: 140 },
      { id: "fc_8",  atlas: "faces_c", cell: 8,  label: "沉穩古銅男", xp: 0,    price: 160 },
      { id: "fc_9",  atlas: "faces_c", cell: 9,  label: "冷峻剛毅男", xp: 0,    price: 200 },
      { id: "fc_12", atlas: "faces_c", cell: 12, label: "圓框書生男", xp: 500,  price: 240 },
      { id: "fc_13", atlas: "faces_c", cell: 13, label: "慵懶淡定男", xp: 500,  price: 280 },
      { id: "fc_14", atlas: "faces_c", cell: 14, label: "爽朗古銅笑", xp: 1000, price: 320 },
      { id: "fc_11", atlas: "faces_c", cell: 11, label: "燃魂赤瞳男", xp: 1500, price: 380 },
      { id: "fc_5",  atlas: "faces_c", cell: 5,  label: "墨鏡酷哥臉", xp: 2000, price: 480 },
      { id: "fc_7",  atlas: "faces_c", cell: 7,  label: "高冷精靈男", xp: 3000, price: 580 },
      { id: "fc_15", atlas: "faces_c", cell: 15, label: "貴氣稜角男", xp: 4500, price: 720 },
      // Remaining faces_b
      { id: "fb_1",  atlas: "faces_b", cell: 1,  label: "冷酷狐眼", xp: 0,    price: 80 },
      { id: "fb_2",  atlas: "faces_b", cell: 2,  label: "英氣方顎", xp: 0,    price: 90 },
      { id: "fb_4",  atlas: "faces_b", cell: 4,  label: "細框書生", xp: 0,    price: 110 },
      { id: "fb_6",  atlas: "faces_b", cell: 6,  label: "蜜糖笑臉", xp: 0,    price: 130 },
      { id: "fb_7",  atlas: "faces_b", cell: 7,  label: "高冷貓眼", xp: 0,    price: 180 },
      { id: "fb_9",  atlas: "faces_b", cell: 9,  label: "成熟沉穩", xp: 0,    price: 220 },
      { id: "fb_10", atlas: "faces_b", cell: 10, label: "精靈尖耳", xp: 500,  price: 280 },
      { id: "fb_11", atlas: "faces_b", cell: 11, label: "熱血濃眉", xp: 1000, price: 320 },
      { id: "fb_12", atlas: "faces_b", cell: 12, label: "玳瑁知性", xp: 1500, price: 420 },
      { id: "fb_13", atlas: "faces_b", cell: 13, label: "驚喜圓頰", xp: 2000, price: 500 },
      { id: "fb_14", atlas: "faces_b", cell: 14, label: "立體冷峻", xp: 3500, price: 620 },
      { id: "fb_15", atlas: "faces_b", cell: 15, label: "陽光大笑", xp: 4500, price: 720 },
      // 16 Expressive Storybook Faces (faces_a)
      { id: "fa_0",  atlas: "faces_a", cell: 0,  label: "溫柔微笑", xp: 0,    price: 40 },
      { id: "fa_1",  atlas: "faces_a", cell: 1,  label: "暖陽笑顏", xp: 0,    price: 50 },
      { id: "fa_2",  atlas: "faces_a", cell: 2,  label: "俏皮眨眼", xp: 0,    price: 50 },
      { id: "fa_3",  atlas: "faces_a", cell: 3,  label: "安詳閉眼", xp: 0,    price: 60 },
      { id: "fa_4",  atlas: "faces_a", cell: 4,  label: "圓框書卷", xp: 0,    price: 90 },
      { id: "fa_5",  atlas: "faces_a", cell: 5,  label: "閃耀星眸", xp: 0,    price: 120 },
      { id: "fa_6",  atlas: "faces_a", cell: 6,  label: "羞澀臉紅", xp: 0,    price: 140 },
      { id: "fa_7",  atlas: "faces_a", cell: 7,  label: "驚訝小嘴", xp: 0,    price: 180 },
      { id: "fa_8",  atlas: "faces_a", cell: 8,  label: "自信微揚", xp: 0,    price: 220 },
      { id: "fa_9",  atlas: "faces_a", cell: 9,  label: "慵懶半瞇", xp: 500,  price: 260 },
      { id: "fa_10", atlas: "faces_a", cell: 10, label: "雀斑微笑", xp: 500,  price: 300 },
      { id: "fa_11", atlas: "faces_a", cell: 11, label: "軟萌貓嘴", xp: 1000, price: 360 },
      { id: "fa_12", atlas: "faces_a", cell: 12, label: "認真專注", xp: 1500, price: 450 },
      { id: "fa_13", atlas: "faces_a", cell: 13, label: "玳瑁圓框", xp: 2500, price: 550 },
      { id: "fa_14", atlas: "faces_a", cell: 14, label: "開心彎眼", xp: 3500, price: 680 },
      { id: "fa_15", atlas: "faces_a", cell: 15, label: "恬靜物語", xp: 5000, price: 750 },
    ],
    hair: [
      { id: "none",  label: "無髮型",       icon: "✕", xp: 0,     price: 0 },
      { id: "h_0",   atlas: "hairs",   cell: 0,  label: "灰棕層次長", xp: 0,     price: 0 },
      { id: "h_1",   atlas: "hairs",   cell: 1,  label: "栗子率性短", xp: 0,     price: 50 },
      { id: "h_2",   atlas: "hairs",   cell: 2,  label: "奶茶鮑伯頭", xp: 0,     price: 50 },
      { id: "h_15",  atlas: "hairs",   cell: 15, label: "深焙羽毛短", xp: 0,     price: 60 },
      // 16 Cool Boy Hairstyles (hairs_m)
      { id: "hm_0",  atlas: "hairs_m", cell: 0,  label: "栗棕狼尾短", xp: 0,     price: 50 },
      { id: "hm_1",  atlas: "hairs_m", cell: 1,  label: "韓系中分黑", xp: 0,     price: 60 },
      { id: "hm_2",  atlas: "hairs_m", cell: 2,  label: "俐落極短寸", xp: 0,     price: 50 },
      { id: "hm_3",  atlas: "hairs_m", cell: 3,  label: "熱血刺蝟黑", xp: 0,     price: 90 },
      { id: "hm_4",  atlas: "hairs_m", cell: 4,  label: "暖棕蓬鬆捲", xp: 0,     price: 120 },
      { id: "hm_7",  atlas: "hairs_m", cell: 7,  label: "紳士側分油", xp: 0,     price: 160 },
      { id: "hm_15", atlas: "hairs_m", cell: 15, label: "潮流飛機頭", xp: 0,     price: 200 },
      { id: "hm_13", atlas: "hairs_m", cell: 13, label: "帥氣逗號瀏", xp: 500,   price: 260 },
      { id: "hm_5",  atlas: "hairs_m", cell: 5,  label: "霧銀碎蓋短", xp: 500,   price: 320 },
      { id: "hm_10", atlas: "hairs_m", cell: 10, label: "深棕復古捲", xp: 1000,  price: 380 },
      { id: "hm_9",  atlas: "hairs_m", cell: 9,  label: "靛藍超燃刺", xp: 1500,  price: 460 },
      { id: "hm_6",  atlas: "hairs_m", cell: 6,  label: "浪人武士髻", xp: 2000,  price: 540 },
      { id: "hm_11", atlas: "hairs_m", cell: 11, label: "金陽齊短髮", xp: 3000,  price: 680 },
      { id: "hm_12", atlas: "hairs_m", cell: 12, label: "烈焰赤紅刺", xp: 4000,  price: 820 },
      { id: "hm_14", atlas: "hairs_m", cell: 14, label: "劍客半紮長", xp: 6500,  price: 1080 },
      { id: "hm_8",  atlas: "hairs_m", cell: 8,  label: "銀白星辰碎", xp: 9000,  price: 1380 },
      // Remaining hairs
      { id: "h_3",   atlas: "hairs",   cell: 3,  label: "雙丸子編髮", xp: 0,     price: 80 },
      { id: "h_4",   atlas: "hairs",   cell: 4,  label: "元氣高馬尾", xp: 0,     price: 120 },
      { id: "h_6",   atlas: "hairs",   cell: 6,  label: "霧灰書卷直", xp: 0,     price: 160 },
      { id: "h_7",   atlas: "hairs",   cell: 7,  label: "蜂蜜捲捲短", xp: 0,     price: 220 },
      { id: "h_8",   atlas: "hairs",   cell: 8,  label: "田園雙麻花", xp: 500,   price: 280 },
      { id: "h_13",  atlas: "hairs",   cell: 13, label: "氣質鎖骨髮", xp: 1000,  price: 340 },
      { id: "h_11",  atlas: "hairs",   cell: 11, label: "畫家微亂短", xp: 1500,  price: 400 },
      { id: "h_12",  atlas: "hairs",   cell: 12, label: "溫柔半紮髮", xp: 2000,  price: 520 },
      { id: "h_5",   atlas: "hairs",   cell: 5,  label: "摩卡波浪長", xp: 3000,  price: 650 },
      { id: "h_14",  atlas: "hairs",   cell: 14, label: "側邊低包頭", xp: 4000,  price: 780 },
      { id: "h_9",   atlas: "hairs",   cell: 9,  label: "櫻花粉層次", xp: 7000,  price: 1100 },
      { id: "h_10",  atlas: "hairs",   cell: 10, label: "銀月羽毛短", xp: 10000, price: 1400 },
    ],
    outfit: [
      { id: "o_0",   atlas: "outfits",   cell: 0,  label: "鼠尾草風衣", xp: 0,     price: 0 },
      { id: "o_1",   atlas: "outfits",   cell: 1,  label: "日系水手服", xp: 0,     price: 80 },
      { id: "o_2",   atlas: "outfits",   cell: 2,  label: "丹寧吊帶褲", xp: 0,     price: 80 },
      { id: "o_3",   atlas: "outfits",   cell: 3,  label: "抹茶連帽T",  xp: 0,     price: 90 },
      // 16 Cool Boy Outfits (outfits_m)
      { id: "om_0",  atlas: "outfits_m", cell: 0,  label: "學院棒球夾克", xp: 0,     price: 80 },
      { id: "om_2",  atlas: "outfits_m", cell: 2,  label: "霧藍街頭帽T",  xp: 0,     price: 80 },
      { id: "om_3",  atlas: "outfits_m", cell: 3,  label: "熱血立領學蘭", xp: 0,     price: 90 },
      { id: "om_6",  atlas: "outfits_m", cell: 6,  label: "熱血籃球球衣", xp: 0,     price: 110 },
      { id: "om_5",  atlas: "outfits_m", cell: 5,  label: "卡其戰術背心", xp: 0,     price: 160 },
      { id: "om_13", atlas: "outfits_m", cell: 13, label: "搖滾紅格襯衫", xp: 0,     price: 200 },
      { id: "om_14", atlas: "outfits_m", cell: 14, label: "軍綠飛行夾克", xp: 0,     price: 260 },
      { id: "om_4",  atlas: "outfits_m", cell: 4,  label: "棕革騎士皮衣", xp: 500,   price: 340 },
      { id: "om_1",  atlas: "outfits_m", cell: 1,  label: "暗黑機能衝鋒", xp: 1000,  price: 420 },
      { id: "om_12", atlas: "outfits_m", cell: 12, label: "經典偵探風衣", xp: 1500,  price: 520 },
      { id: "om_11", atlas: "outfits_m", cell: 11, label: "靛藍海浪羽織", xp: 2000,  price: 680 },
      { id: "om_9",  atlas: "outfits_m", cell: 9,  label: "賽博立領戰甲", xp: 3000,  price: 880 },
      { id: "om_7",  atlas: "outfits_m", cell: 7,  label: "深海海盜船長", xp: 4500,  price: 1120 },
      { id: "om_8",  atlas: "outfits_m", cell: 8,  label: "星際太空戰服", xp: 6000,  price: 1450 },
      { id: "om_10", atlas: "outfits_m", cell: 10, label: "銀藍聖騎鎧甲", xp: 8500,  price: 1850 },
      { id: "om_15", atlas: "outfits_m", cell: 15, label: "黑金霸主大衣", xp: 12000, price: 2500 },
      // Remaining outfits
      { id: "o_8",   atlas: "outfits",   cell: 8,  label: "格紋法蘭絨", xp: 0,     price: 100 },
      { id: "o_9",   atlas: "outfits",   cell: 9,  label: "芥末麻花衫", xp: 0,     price: 140 },
      { id: "o_11",  atlas: "outfits",   cell: 11, label: "森系園丁裝", xp: 0,     price: 180 },
      { id: "o_12",  atlas: "outfits",   cell: 12, label: "郵差工裝服", xp: 0,     price: 250 },
      { id: "o_14",  atlas: "outfits",   cell: 14, label: "條紋開襟衫", xp: 500,   price: 320 },
      { id: "o_5",   atlas: "outfits",   cell: 5,  label: "英倫針織背", xp: 1000,  price: 400 },
      { id: "o_6",   atlas: "outfits",   cell: 6,  label: "亞麻圍裙裝", xp: 1500,  price: 480 },
      { id: "o_13",  atlas: "outfits",   cell: 13, label: "焦糖百褶裙", xp: 2500,  price: 650 },
      { id: "o_4",   atlas: "outfits",   cell: 4,  label: "櫻花和浴衣", xp: 3500,  price: 850 },
      { id: "o_10",  atlas: "outfits",   cell: 10, label: "星夜觀星袍", xp: 5000,  price: 1100 },
      { id: "o_7",   atlas: "outfits",   cell: 7,  label: "皇家緋紅服", xp: 8000,  price: 1600 },
      { id: "o_15",  atlas: "outfits",   cell: 15, label: "王者金典袍", xp: 12000, price: 2500 },
    ],
    legs: [
      { id: "l_0",   atlas: "legs",   cell: 0,  label: "捲邊丹寧鞋", xp: 0,     price: 0 },
      { id: "l_1",   atlas: "legs",   cell: 1,  label: "白襪樂福鞋", xp: 0,     price: 50 },
      { id: "l_3",   atlas: "legs",   cell: 3,  label: "卡其抹茶鞋", xp: 0,     price: 60 },
      { id: "l_5",   atlas: "legs",   cell: 5,  label: "灰西褲牛津", xp: 0,     price: 60 },
      // 16 Cool Boy Legs & Footwear (legs_m)
      { id: "lm_0",  atlas: "legs_m", cell: 0,  label: "軍綠工裝帆布", xp: 0,     price: 50 },
      { id: "lm_1",  atlas: "legs_m", cell: 1,  label: "丹寧紅白球鞋", xp: 0,     price: 60 },
      { id: "lm_2",  atlas: "legs_m", cell: 2,  label: "黑縮口老爹鞋", xp: 0,     price: 60 },
      { id: "lm_3",  atlas: "legs_m", cell: 3,  label: "灰西褲黑皮鞋", xp: 0,     price: 80 },
      { id: "lm_6",  atlas: "legs_m", cell: 6,  label: "熱血籃球短褲", xp: 0,     price: 110 },
      { id: "lm_10", atlas: "legs_m", cell: 10, label: "捲褲棋盤格鞋", xp: 0,     price: 150 },
      { id: "lm_13", atlas: "legs_m", cell: 13, label: "探險工裝短褲", xp: 0,     price: 180 },
      { id: "lm_4",  atlas: "legs_m", cell: 4,  label: "卡其褲大黃靴", xp: 500,   price: 250 },
      { id: "lm_5",  atlas: "legs_m", cell: 5,  label: "叢林迷彩軍靴", xp: 1000,  price: 320 },
      { id: "lm_12", atlas: "legs_m", cell: 12, label: "深藍水手船鞋", xp: 1500,  price: 380 },
      { id: "lm_11", atlas: "legs_m", cell: 11, label: "酒紅龐克馬丁", xp: 2000,  price: 460 },
      { id: "lm_8",  atlas: "legs_m", cell: 8,  label: "重機皮褲扣靴", xp: 3000,  price: 580 },
      { id: "lm_7",  atlas: "legs_m", cell: 7,  label: "靛藍武士袴履", xp: 4000,  price: 760 },
      { id: "lm_14", atlas: "legs_m", cell: 14, label: "紫影忍者足袋", xp: 5500,  price: 940 },
      { id: "lm_9",  atlas: "legs_m", cell: 9,  label: "科幻光能戰靴", xp: 7500,  price: 1280 },
      { id: "lm_15", atlas: "legs_m", cell: 15, label: "黑金霸主長靴", xp: 10000, price: 1600 },
      // Remaining legs
      { id: "l_2",   atlas: "legs",   cell: 2,  label: "牛仔工作靴", xp: 0,     price: 80 },
      { id: "l_6",   atlas: "legs",   cell: 6,  label: "工裝登山靴", xp: 0,     price: 120 },
      { id: "l_7",   atlas: "legs",   cell: 7,  label: "紅瑪麗珍鞋", xp: 0,     price: 150 },
      { id: "l_8",   atlas: "legs",   cell: 8,  label: "灰襪短踝靴", xp: 0,     price: 200 },
      { id: "l_9",   atlas: "legs",   cell: 9,  label: "寬褲芥末鞋", xp: 500,   price: 260 },
      { id: "l_10",  atlas: "legs",   cell: 10, label: "丹寧黃雨靴", xp: 1000,  price: 320 },
      { id: "l_11",  atlas: "legs",   cell: 11, label: "燈芯絨皮鞋", xp: 1500,  price: 380 },
      { id: "l_13",  atlas: "legs",   cell: 13, label: "堆堆襪復古", xp: 2000,  price: 480 },
      { id: "l_14",  atlas: "legs",   cell: 14, label: "棕褲莫卡辛", xp: 3000,  price: 600 },
      { id: "l_4",   atlas: "legs",   cell: 4,  label: "足袋和木屐", xp: 4000,  price: 780 },
      { id: "l_12",  atlas: "legs",   cell: 12, label: "墨黑金扣靴", xp: 7000,  price: 1100 },
      { id: "l_15",  atlas: "legs",   cell: 15, label: "香檳金長靴", xp: 10000, price: 1600 },
    ],
    hat: [
      { id: "none",   label: "無頭飾",       icon: "✕", xp: 0,     price: 0 },
      // 16 Cool Boy Headgear (hats_m)
      { id: "htm_0",  atlas: "hats_m", cell: 0,  label: "紅黑棒球帽",   xp: 0,     price: 70 },
      { id: "htm_1",  atlas: "hats_m", cell: 1,  label: "炭黑針織毛帽", xp: 0,     price: 80 },
      { id: "htm_5",  atlas: "hats_m", cell: 5,  label: "深藍潮漁夫帽", xp: 0,     price: 120 },
      { id: "htm_13", atlas: "hats_m", cell: 13, label: "復古星章帽",   xp: 0,     price: 140 },
      { id: "htm_12", atlas: "hats_m", cell: 12, label: "極限滑板頭盔", xp: 0,     price: 180 },
      { id: "htm_2",  atlas: "hats_m", cell: 2,  label: "霓虹電競耳機", xp: 0,     price: 240 },
      { id: "htm_3",  atlas: "hats_m", cell: 3,  label: "龐克黃銅目鏡", xp: 500,   price: 300 },
      { id: "htm_6",  atlas: "hats_m", cell: 6,  label: "忍者鐵片護額", xp: 500,   price: 340 },
      { id: "htm_14", atlas: "hats_m", cell: 14, label: "格紋偵探鹿帽", xp: 1000,  price: 420 },
      { id: "htm_11", atlas: "hats_m", cell: 11, label: "綠光貓耳耳機", xp: 1500,  price: 520 },
      { id: "htm_4",  atlas: "hats_m", cell: 4,  label: "全息科幻目鏡", xp: 2000,  price: 680 },
      { id: "htm_9",  atlas: "hats_m", cell: 9,  label: "暗影海盜船帽", xp: 3500,  price: 880 },
      { id: "htm_7",  atlas: "hats_m", cell: 7,  label: "武士金角兜帽", xp: 5000,  price: 1150 },
      { id: "htm_8",  atlas: "hats_m", cell: 8,  label: "藍羽銀騎士盔", xp: 7000,  price: 1480 },
      { id: "htm_15", atlas: "hats_m", cell: 15, label: "星際機甲頭盔", xp: 9000,  price: 1850 },
      { id: "htm_10", atlas: "hats_m", cell: 10, label: "黑金暗影王冠", xp: 12000, price: 2200 },
      // Original hats
      { id: "ht_1",   atlas: "hats",   cell: 1,  label: "水手白圓帽",   xp: 0,     price: 70 },
      { id: "ht_2",   atlas: "hats",   cell: 2,  label: "田園草編帽",   xp: 0,     price: 100 },
      { id: "ht_7",   atlas: "hats",   cell: 7,  label: "祭典狐狸面",   xp: 0,     price: 140 },
      { id: "ht_12",  atlas: "hats",   cell: 12, label: "卡其漁夫帽",   xp: 0,     price: 150 },
      { id: "ht_3",   atlas: "hats",   cell: 3,  label: "櫻花蝴蝶結",   xp: 0,     price: 220 },
      { id: "ht_9",   atlas: "hats",   cell: 9,  label: "毛呢報童帽",   xp: 500,   price: 280 },
      { id: "ht_11",  atlas: "hats",   cell: 11, label: "秋楓葉髮夾",   xp: 1000,  price: 340 },
      { id: "ht_10",  atlas: "hats",   cell: 10, label: "雲朵廚師帽",   xp: 1500,  price: 420 },
      { id: "ht_4",   atlas: "hats",   cell: 4,  label: "趴趴小橘貓",   xp: 2000,  price: 550 },
      { id: "ht_6",   atlas: "hats",   cell: 6,  label: "鐵道站長帽",   xp: 3000,  price: 680 },
      { id: "ht_8",   atlas: "hats",   cell: 8,  label: "小雛菊花簇",   xp: 4000,  price: 800 },
      { id: "ht_13",  atlas: "hats",   cell: 13, label: "頭頂小文鳥",   xp: 5000,  price: 960 },
      { id: "ht_5",   atlas: "hats",   cell: 5,  label: "星夜尖頂帽",   xp: 6500,  price: 1300 },
      { id: "ht_14",  atlas: "hats",   cell: 14, label: "榮譽學士帽",   xp: 8000,  price: 1500 },
      { id: "ht_15",  atlas: "hats",   cell: 15, label: "星月金冠",     xp: 10000, price: 1800 },
      { id: "ht_0",   atlas: "hats",   cell: 0,  label: "璀璨王者冠",   xp: 12000, price: 2200 },
    ],
    prop: [
      { id: "auto",  label: "依職業自動",   icon: "✨", xp: 0,     price: 0 },
      { id: "p_0",   atlas: "props",   cell: 0, label: "手繪筆記本",   xp: 0,     price: 0 },
      // 10 Cool Boy Handheld Props (props_m) — including Plasma Blaster Gun!
      { id: "pm_3",  atlas: "props_m", cell: 3, label: "熱血籃球",     xp: 0,     price: 100 },
      { id: "pm_0",  atlas: "props_m", cell: 0, label: "⚡ 電漿雷射槍", xp: 0,     price: 280 },
      { id: "pm_5",  atlas: "props_m", cell: 5, label: "電競遊戲手把", xp: 0,     price: 140 },
      { id: "pm_4",  atlas: "props_m", cell: 4, label: "街頭塗鴉滑板", xp: 0,     price: 200 },
      { id: "pm_8",  atlas: "props_m", cell: 8, label: "戰術望遠鏡",   xp: 500,   price: 280 },
      { id: "pm_6",  atlas: "props_m", cell: 6, label: "搖滾電吉他",   xp: 1000,  price: 380 },
      { id: "pm_1",  atlas: "props_m", cell: 1, label: "星際光劍",     xp: 1500,  price: 480 },
      { id: "pm_7",  atlas: "props_m", cell: 7, label: "藍金騎士盾牌", xp: 2500,  price: 620 },
      { id: "pm_2",  atlas: "props_m", cell: 2, label: "黑金武士刀",   xp: 4500,  price: 960 },
      { id: "pm_9",  atlas: "props_m", cell: 9, label: "黑金飛龍軍旗", xp: 8000,  price: 1450 },
      // Original props
      { id: "p_1",   atlas: "props",   cell: 1, label: "魔法樹枝掃",   xp: 0,     price: 80 },
      { id: "p_2",   atlas: "props",   cell: 2, label: "園藝灑水壺",   xp: 0,     price: 120 },
      { id: "p_3",   atlas: "props",   cell: 3, label: "可頌野餐籃",   xp: 0,     price: 160 },
      { id: "p_9",   atlas: "props",   cell: 9, label: "火漆封蠟信",   xp: 500,   price: 240 },
      { id: "p_4",   atlas: "props",   cell: 4, label: "溪畔竹釣竿",   xp: 1000,  price: 340 },
      { id: "p_5",   atlas: "props",   cell: 5, label: "森林木手斧",   xp: 2000,  price: 460 },
      { id: "p_6",   atlas: "props",   cell: 6, label: "田園農耕鋤",   xp: 3500,  price: 620 },
      { id: "p_7",   atlas: "props",   cell: 7, label: "先鋒靛藍旗",   xp: 6000,  price: 950 },
      { id: "p_8",   atlas: "props",   cell: 8, label: "金星典禮杖",   xp: 10000, price: 1500 },
    ],
    back: [
      { id: "none",  label: "無背飾",       icon: "✕", xp: 0,     price: 0 },
      // 6 Cool Boy Back Accessories (props_m 10..15)
      { id: "bm_10", atlas: "props_m", cell: 10, label: "深藍戰術背包", xp: 0,     price: 180 },
      { id: "bm_12", atlas: "props_m", cell: 12, label: "背掛雙武士刀", xp: 1000,  price: 480 },
      { id: "bm_13", atlas: "props_m", cell: 13, label: "暗影連帽披風", xp: 2500,  price: 780 },
      { id: "bm_11", atlas: "props_m", cell: 11, label: "雙噴射推進器", xp: 5000,  price: 1250 },
      { id: "bm_15", atlas: "props_m", cell: 15, label: "黑金霸主披風", xp: 8000,  price: 1650 },
      { id: "bm_14", atlas: "props_m", cell: 14, label: "機械銀鋼翼",   xp: 10000, price: 2100 },
      // Original back accessories
      { id: "b_10",  atlas: "props",   cell: 10, label: "暖紅針織巾",   xp: 0,     price: 120 },
      { id: "b_11",  atlas: "props",   cell: 11, label: "復古帆布包",   xp: 500,   price: 240 },
      { id: "b_15",  atlas: "props",   cell: 15, label: "巨型色鉛筆",   xp: 1500,  price: 450 },
      { id: "b_12",  atlas: "props",   cell: 12, label: "森系旅披風",   xp: 3500,  price: 750 },
      { id: "b_13",  atlas: "props",   cell: 13, label: "皇室金披風",   xp: 7000,  price: 1450 },
      { id: "b_14",  atlas: "props",   cell: 14, label: "水彩摺紙翼",   xp: 10000, price: 2000 },
    ],
  };

  // Sort every wardrobe category by acquisition difficulty: special ("none"/"auto") -> free -> XP asc -> Coin price asc
  Object.values(PAPERCRAFT_WARDROBE).forEach((list) => {
    list.sort((a, b) => {
      const aSpec = (a.id === "none" || a.id === "auto") ? 0 : 1;
      const bSpec = (b.id === "none" || b.id === "auto") ? 0 : 1;
      if (aSpec !== bSpec) return aSpec - bSpec;
      const aXp = Number(a.xp) || 0, bXp = Number(b.xp) || 0;
      if (aXp !== bXp) return aXp - bXp;
      const aPr = Number(a.price) || 0, bPr = Number(b.price) || 0;
      return aPr - bPr;
    });
  });

  const findWardrobeItem = (catKey, id) => {
    if (!id) return null;
    return (PAPERCRAFT_WARDROBE[catKey] || []).find((x) => x.id === id) || null;
  };
  const hairAtlasSplit = (hairAtlas) => (
    hairAtlas === "hairs_m"
      ? { back: "hairs_m_back", front: "hairs_m_front" }
      : { back: "hairs_back", front: "hairs_front" }
  );

  const PROP_NAME_TO_CELL = {
    book: 0, broom: 1, watering: 2, basket: 3, rod: 4, axe: 5, hoe: 6, flag: 7, scepter: 8, letter: 9, scroll: 0,
  };

  function resolveDollAppearance(item, idx, occ, rankTier) {
    const seed = hashStr(item.fullName || item.label || String(idx));
    const isChamp = Boolean(item.isChampion);
    const ownedSet = new Set(Array.isArray(item.ownedWardrobe) ? item.ownedWardrobe : []);
    const custom = (item.paperDoll && typeof item.paperDoll === "object") ? item.paperDoll : null;

    // Filter each category strictly to items owned (free starters or purchased) by this resident!
    const unlockedOf = (catKey) => {
      const list = PAPERCRAFT_WARDROBE[catKey] || [];
      const avail = list.filter((it) => (Number(it.price) || 0) <= 0 || ownedSet.has(it.id));
      return avail.length ? avail : list.slice(0, 1);
    };
    const pickUnlocked = (catKey, prefId, shift = 0, allowNone = false) => {
      const avail = unlockedOf(catKey);
      if (prefId) {
        const hit = avail.find((it) => it.id === prefId);
        if (hit) return hit;
      }
      const pool = allowNone ? avail : avail.filter((it) => it.atlas && it.cell != null && it.cell >= 0);
      const list = pool.length ? pool : avail;
      return list[(seed >>> shift) % list.length] || avail[0];
    };

    // Preferred occupation themes (only applied if that resident has actually unlocked the item!)
    const occOutfitMap = {
      king: "o_15", lumberjack: "o_8", farmer: "o_2", vendor: "o_6", fisher: "o_0",
      postman: "o_12", scholar: "o_5", astronomer: "o_10", gardener: "o_11", guard: "o_7", sweeper: "o_3",
      teacher: "o_5", parent: "o_14",
    };
    const occLegMap = {
      king: "l_15", lumberjack: "l_6", farmer: "l_2", vendor: "l_7", fisher: "l_10",
      postman: "l_11", scholar: "l_5", astronomer: "l_12", gardener: "l_3", guard: "l_12", sweeper: "l_0",
      teacher: "l_5", parent: "l_3",
    };
    const occHatMap = {
      king: "ht_0", lumberjack: "ht_7", farmer: "ht_2", vendor: "ht_10", fisher: "ht_12",
      postman: "ht_6", scholar: "ht_1", astronomer: "ht_5", gardener: "ht_8", guard: "ht_15", sweeper: null,
      teacher: "ht_14", parent: "ht_2",
    };
    const occKey = Object.keys(OCCUPATIONS).find((k) => OCCUPATIONS[k] === occ) || "sweeper";

    const unlockedFaces = unlockedOf("face");
    const champFace = isChamp ? unlockedFaces.find((f) => f.id === "fa_5") : null;
    const defFaceIt = champFace || unlockedFaces[seed % unlockedFaces.length] || unlockedFaces[0];
    const faceIt = findWardrobeItem("face", custom?.face) || defFaceIt;
    const hairIt = custom?.hair === "none" ? null : (findWardrobeItem("hair", custom?.hair) || pickUnlocked("hair", null, 3));
    const outfitIt = findWardrobeItem("outfit", custom?.outfit) || pickUnlocked("outfit", occOutfitMap[occKey], 2);
    const legsIt = findWardrobeItem("legs", custom?.legs) || pickUnlocked("legs", occLegMap[occKey], 4);

    let hatIt = null;
    if (custom?.hat === "none") hatIt = null;
    else if (custom?.hat) hatIt = findWardrobeItem("hat", custom.hat);
    else {
      const prefHatId = occHatMap[occKey];
      const unlockedHats = unlockedOf("hat");
      const prefHit = prefHatId ? unlockedHats.find((h) => h.id === prefHatId) : null;
      if (prefHit) hatIt = prefHit;
      else {
        const realHats = unlockedHats.filter((h) => h.atlas && h.cell != null && h.cell >= 0);
        hatIt = realHats.length ? realHats[(seed >>> 5) % realHats.length] : null;
      }
    }

    const prefPropId = `p_${PROP_NAME_TO_CELL[occ.prop] ?? 0}`;
    const unlockedProps = unlockedOf("prop").filter((p) => p.atlas && p.cell != null && p.cell >= 0);
    const prefPropHit = unlockedProps.find((p) => p.id === prefPropId);
    const autoPropIt = prefPropHit || (unlockedProps.length ? unlockedProps[(seed >>> 6) % unlockedProps.length] : PAPERCRAFT_WARDROBE.prop[1]);
    let propIt = autoPropIt;
    if (custom?.prop && custom.prop !== "auto") {
      const customProp = findWardrobeItem("prop", custom.prop);
      if (customProp && customProp.atlas && customProp.cell != null) propIt = customProp;
    }

    let backIt = null;
    if (custom?.back === "none") backIt = null;
    else if (custom?.back) backIt = findWardrobeItem("back", custom.back);
    else {
      const prefBackId = isChamp ? "b_13" : (rankTier === 1 ? "b_12" : (occKey === "scholar" ? "b_11" : null));
      if (prefBackId) {
        const hitBack = unlockedOf("back").find((b) => b.id === prefBackId);
        if (hitBack) backIt = hitBack;
      }
    }

    const cleanTuning = sanitizePaperDollTuning(custom?.tuning);
    const cleanLayerOrder = sanitizePaperDollLayerOrder(custom?.layerOrder);
    const hairSplit = hairAtlasSplit(hairIt?.atlas || "hairs");
    const resolvedConfig = {
      face: faceIt?.id || "fb_0",
      hair: (hairIt && hairIt.atlas && hairIt.cell != null) ? hairIt.id : "none",
      outfit: outfitIt?.id || "o_0",
      legs: legsIt?.id || "l_0",
      hat: (hatIt && hatIt.atlas && hatIt.cell != null) ? hatIt.id : "none",
      prop: custom?.prop === "auto" ? "auto" : (propIt?.id || "p_0"),
      back: (backIt && backIt.atlas && backIt.cell != null) ? backIt.id : "none",
      ...(Object.keys(cleanTuning).length > 0 ? { tuning: cleanTuning } : {}),
      ...(cleanLayerOrder ? { layerOrder: cleanLayerOrder } : {}),
    };

    return {
      seed,
      faceAtlas: faceIt?.atlas || "faces_b",
      faceCell: faceIt?.cell ?? 0,
      hairAtlas: hairIt?.atlas || "hairs",
      hairBackAtlas: hairSplit.back,
      hairFrontAtlas: hairSplit.front,
      hairCell: (hairIt && hairIt.atlas && hairIt.cell != null) ? hairIt.cell : -1,
      outfitAtlas: outfitIt?.atlas || "outfits",
      outfitCell: outfitIt?.cell ?? 0,
      legsAtlas: legsIt?.atlas || "legs",
      legsCell: legsIt?.cell ?? 0,
      hatAtlas: hatIt?.atlas || "hats",
      hatCell: (hatIt && hatIt.atlas && hatIt.cell != null) ? hatIt.cell : -1,
      propAtlas: propIt?.atlas || "props",
      propCell: propIt?.cell ?? 0,
      autoPropAtlas: autoPropIt?.atlas || "props",
      autoPropCell: autoPropIt?.cell ?? 0,
      backAtlas: backIt?.atlas || "props",
      backCell: (backIt && backIt.atlas && backIt.cell != null) ? backIt.cell : -1,
      tuning: cleanTuning,
      layerOrder: cleanLayerOrder,
      resolvedConfig,
    };
  }

  const RANK_SUMMON_LINES = {
    "王者": "👑 眾將聽令！不管在砍樹種田還是摸魚，全部放下工作廣場集合！",
    "領主": "🏆 領主召集！全鎮夥伴先停下手邊工作，馬上過來報到！",
    "宗師": "⚔️ 宗師點將！各位鎮民先停手，過來一起開讀書會集合！",
    "導師": "📜 導師開講！賢者以下先停下手邊工作，集合交流啦！",
    "賢者": "🔭 賢者召集！下面階級先停手過來集合討論！",
    "騎士": "🛡️ 騎士集結！菁英以下先放下工具，過來報到集合！",
    "菁英": "🚩 菁英點名！先鋒以下立刻過來報到，不准摸魚！",
    "先鋒": "✉️ 先鋒傳令！新星以下先停手過來集合！",
    "新星": "🌟 新星呼叫！旅者、學徒與平民先來集合一下！",
    "旅者": "🧭 旅者號召！學徒與平民夥伴們，集合分享見聞啦！",
    "學徒": "📘 學徒號召！平民朋友們先放下工具集合！",
    "平民": "🧹 目前是起步階級，快去打字衝名次就能號令全鎮啦！",
  };

  // Rich Town Occupations played by residents across the whole valley!
  const OCCUPATIONS = {
    king: {
      name: "小鎮領主", prop: "scepter", zones: ["dais", "plaza", "bridge"],
      tasks: ["高台巡視全鎮", "揮舞金星權杖致意", "檢閱河畔與鐵道"],
      quotes: ["火車經過的聲音好療癒，今天也要拿下 A++！👑", "從山林到農田，大家都很拼呢！✨", "敢來挑戰我的王座嗎？我隨時奉陪！"],
    },
    lumberjack: {
      name: "伐木工", prop: "axe", zones: ["forest", "eastforest"],
      tasks: ["森林伐木整理原木", "堆疊松木柴火", "巡視北岸林區"],
      quotes: ["嘿咻！砍完這批松木就去刷 10 題！🪓", "森林裡芬多精滿滿，背單字超快～🌲", "火車快開過來了，先揮手打個招呼！"],
    },
    farmer: {
      name: "農夫", prop: "hoe", zones: ["farm", "windmill"],
      tasks: ["金黃農田耕作", "風車旁照料菜圃", "整理稻草堆與圍欄"],
      quotes: ["一分耕耘一分收穫，刷題跟種田一樣！🌾", "風車轉呀轉，今天收成一定超棒～", "剛剛在田邊抓到一隻紙蝴蝶！🦋"],
    },
    vendor: {
      name: "市集攤販", prop: "basket", zones: ["market", "plaza"],
      tasks: ["市集叫賣新鮮麵包", "整理花籃與水果攤", "招呼廣場往來鎮民"],
      quotes: ["剛出爐的色鉛筆可頌～買一個配複習剛剛好！🥐", "今天市集人潮滿滿，業績長紅！", "收攤後我也要衝上榜單前排！✨"],
    },
    fisher: {
      name: "河畔釣客", prop: "rod", zones: ["river", "bridge"],
      tasks: ["小河石橋旁垂釣", "觀察河面小木船", "等待大魚上鉤順便背古文"],
      quotes: ["噓～浮標動了！一邊釣魚一邊背文言文最愜意🎣", "小火車從橋上轟隆隆開過去囉～🚂", "心靜自然涼，解數學題也要這麼沉穩！"],
    },
    postman: {
      name: "鐵道站長郵差", prop: "letter", zones: ["station", "fountain", "bridge"],
      tasks: ["小鎮車站迎送火車", "紅郵筒派送快信", "巡視鐵道平交道"],
      quotes: ["叮噹叮噹～開往 A++ 的列車即將進站！🚂", "特快書信送到！順便再刷一回歷屆試題！✉️", "跑遍整個小鎮送信，體力跟腦力一起升級！"],
    },
    scholar: {
      name: "書局學者", prop: "book", zones: ["bookshop", "gazebo"],
      tasks: ["書局研讀歷屆典籍", "櫻花涼亭批閱筆記", "整理書架講義"],
      quotes: ["這題素養陷阱我一眼就看穿了！📜", "黃昏點燈後的書局最有氣氛了～", "錯題本翻完三遍，實力直接翻倍！"],
    },
    astronomer: {
      name: "星象觀察員", prop: "scroll", zones: ["tower", "gazebo"],
      tasks: ["星象塔觀測日月軌道", "繪製星圖推演難題", "許願架下寫下心願"],
      quotes: ["快看天空！太陽跟月亮會照時間移動喔！🌙", "晚上點燈後整個小鎮像繪本一樣美✨", "原理懂了比死背輕鬆一百倍！💡"],
    },
    gardener: {
      name: "櫻花園丁", prop: "watering", zones: ["gazebo", "market", "farm"],
      tasks: ["櫻花草坪細心澆花", "修剪開花灌木", "照料花市盆栽"],
      quotes: ["每天灌溉一點知識，考前就會開滿櫻花！🌸", "野餐布鋪好了，讀完書來這歇一下～", "看雲飄過山頭好放鬆喔！☁️"],
    },
    guard: {
      name: "小鎮巡守員", prop: "flag", zones: ["plaza", "bridge", "station"],
      tasks: ["舉旗巡邏各大街區", "守護石橋與廣場", "抓出正在偷懶的鎮民"],
      quotes: ["巡邏報告：全鎮平安，但好像有人在樹下偷懶👀", "今天目標再搶 200 XP 往上升階！🚩", "守護大家的學習衝刺節奏！💪"],
    },
    sweeper: {
      name: "廣場清潔師", prop: "broom", zones: ["fountain", "plaza", "market"],
      tasks: ["打掃石板廣場落花", "擦拭八角噴泉", "整理市集巷道"],
      quotes: ["掃完這片櫻花我就去刷 10 題翻身！🧹", "別小看掃地僧，逆襲劇本正要開始！🔥", "噴泉水波閃亮亮，打掃完超有成就感！"],
    },
    teacher: {
      name: "小鎮名師", prop: "book", zones: ["bookshop", "plaza", "gazebo"],
      tasks: ["書局指導考生解題", "廣場巡視關心學生", "櫻花涼亭批改考卷"],
      quotes: ["大家今天刷題都很認真喔！老師給滿分✨", "有不會的題目隨時來問老師！📘", "會考倒數一起衝，老師永遠當你們後盾💪"],
    },
    parent: {
      name: "暖心家長", prop: "basket", zones: ["market", "gazebo", "plaza"],
      tasks: ["市集挑選補腦點心", "櫻花樹下為孩子打氣", "廣場守望寶貝成長"],
      quotes: ["寶貝讀書辛苦囉～先喝口水再繼續💕", "今天有進步就很棒，爸媽以你為榮！🌟", "買了剛出爐的可頌要給寶貝當宵夜🥐"],
    },
  };

  const RESIDENT_ROLE_KEYS = [
    "lumberjack", "farmer", "vendor", "fisher", "postman",
    "scholar", "astronomer", "gardener", "guard", "sweeper",
  ];

  const SLACK_QUOTES = [
    "Zzz... 聽著火車聲差點睡著 💤",
    "偷偷啃一口剛出爐的可頌 🥐",
    "躺在草地看雲飄過山頭… ☁️",
    "希望高階沒發現我在摸魚 👀",
    "工作好累喔，先靠樹打個盹～",
    "櫻花飄下來了，先賞花再說 🌸",
  ];
  const CAUGHT_SLACKING_QUOTES = [
    "慘了偷懶被抓包！😱",
    "我沒摸魚！馬上衝過去！",
    "啊！醒了醒了！立刻報到！",
    "差點睡著！來了來了！",
  ];
  const RALLY_REPLIES = ["收到！", "來了！", "報到！✨", "馬上集合！", "遵命！", "衝啊！"];
  const RALLY_DISMISS = ["回去繼續工作！", "解散～加油！", "回崗位衝刺！", "繼續努力囉！"];
  const PARENT_CALL_LINES = [
    "💕 寶貝快過來！爸媽給你抱抱充電～",
    "🤗 乖寶貝辛苦啦！快來找爸媽撒嬌！",
    "🥐 買了點心等你喔～快跑過來抱一個！",
  ];
  const TEACHER_CALL_LINES = [
    "🎓 寶貝學生們快過來！老師發獎勵時間到～",
    "✨ 同學們集合！讓老師拍拍手誇獎一下！",
    "📘 辛苦刷題啦！快來老師身邊充電加油～",
  ];
  const WARD_RUN_LINES = ["來啦來啦～💨💕", "飛奔過去抱抱！✨", "馬上到～🥰", "耶！撒嬌時間到！💕"];
  const CHILD_CUDDLE_LINES = [
    "爸媽抱抱～我今天有乖乖刷題喔💕",
    "蹭蹭～可以買珍奶獎勵我嗎🧋🥺",
    "撒嬌充電 100%！等一下再繼續拚✨",
    "人家最愛爸媽了～誇獎我一下嘛🥰",
    "讀書好累喔～借我靠一下下嘛💕",
    "你看我今天答對率超高！求拍拍🌟",
  ];
  const STUDENT_CUDDLE_LINES = [
    "老師誇獎我一下嘛～我有超認真複習🥺💕",
    "老師好！小徒弟來討拍拍啦～✨",
    "老師你看！我錯題都訂正完囉求蓋章🌟",
    "蹭蹭老師～這題講解完我秒懂耶🥰",
    "老師最棒了！今天少出一點作業嘛🙏💕",
    "報告老師！衝刺完來找你充電囉⚡💕",
  ];
  const WARD_DISMISS_LINES = [
    "充電完成！回去衝刺 A++ 啦💪💕",
    "謝謝抱抱～我繼續努力讀書囉✨",
    "元氣滿滿！等我再刷 10 題來報喜🌟",
  ];

  function getRankTier(title) {
    return RANK_TIER_MAP[title] ?? 11;
  }

  function getOccupationFor(item, idx) {
    if (item.isChampion || idx === 0) return OCCUPATIONS.king;
    if (item.role === "teacher") return OCCUPATIONS.teacher;
    if (item.role === "parent") return OCCUPATIONS.parent;
    const h = hashStr(item.fullName || item.label || String(idx));
    const key = RESIDENT_ROLE_KEYS[(idx - 1 + (h % 3)) % RESIDENT_ROLE_KEYS.length];
    return OCCUPATIONS[key] || OCCUPATIONS.farmer;
  }

  function addPencilHatching(g, x0, y0, w, h, color, alpha = 0.22, count = 26, r = Math.random) {
    g.save();
    g.strokeStyle = color; g.globalAlpha = alpha;
    g.lineWidth = 1.25; g.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const sx = x0 + r() * w, sy = y0 + r() * h;
      const len = Math.min(w, h) * (0.14 + r() * 0.22);
      const ang = -0.58 + (r() - 0.5) * 0.16;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len); g.stroke();
    }
    g.restore();
  }

  // === VAST JAPANESE COLORED-PENCIL VALLEY GROUND (280 x 240 units!) ===
  const _valleyGroundCanvasCache = new Map();
  function createValleyGround(THREE, P2, P3, paper, isMobile = false, aniso = 8) {
    const GW = 280, GH = 240, PPU = isMobile ? 6 : 8;
    const W = Math.round(GW * PPU), H = Math.round(GH * PPU);
    let canvas = _valleyGroundCanvasCache.get(PPU);
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.width = W; canvas.height = H;
      const g = canvas.getContext("2d");
      const r = P2.rng(7719);
      const px = (x) => (x + GW / 2) * PPU;
      const pz = (z) => (z + GH / 2) * PPU;

      const LANE_POLYS = [
        { pts: [[-135, 2], [-32, 1], [0, 2], [32, 1], [135, 2]], w: 7.4 },
        { pts: [[0, -29], [0, -8], [0, 6], [0, 96]], w: 8.0 },
        { pts: [[-26, -34], [-22, -20], [-16, -6], [0, 2], [22, 14], [58, 42]], w: 6.0 },
        { pts: [[26, -34], [22, -20], [16, -6], [0, 2], [-22, 14], [-58, 42]], w: 6.0 },
      ];
      const distToSeg = (x, z, x0, z0, x1, z1) => {
        const dx = x1 - x0, dz = z1 - z0;
        const l2 = dx * dx + dz * dz;
        if (!l2) return Math.hypot(x - x0, z - z0);
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2));
        return Math.hypot(x - (x0 + t * dx), z - (z0 + t * dz));
      };
      const isOnAnyLane = (x, z, pad = 0.8) => {
        for (let li = 0; li < LANE_POLYS.length; li++) {
          const { pts, w } = LANE_POLYS[li];
          for (let s = 0; s < pts.length - 1; s++) {
            if (distToSeg(x, z, pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1]) < w * 0.5 + pad) return true;
          }
        }
        return false;
      };

      // 1. 明亮紙雕粉彩 fBM 有機草坡（對齊三座知識城鎮，告別平塗斜線與貼紙假花！）
      {
        const hexRgb = (h) => {
          const s = String(h).replace("#", "");
          return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
        };
        const lerp = (a, b, t) => a + (b - a) * t;
        const cBase = hexRgb("#cde0a8");
        const cDeep = hexRgb("#b0cb8e");
        const cMid  = hexRgb("#c2d89c");
        const cSun  = hexRgb("#d2e2b0");
        const cHi   = hexRgb("#dfebc0");
        const cDirt = hexRgb("#d8cca6");
        const cOchre = hexRgb("#e5dab6");
        const seedBase = 7719;
        const hash = (ix, iy) => {
          let n = (ix * 374761393 + iy * 668265263 + seedBase * 1442695041) | 0;
          n = (n ^ (n >>> 13)) * 1274126177;
          return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
        };
        const vNoise = (x, y) => {
          const ix = Math.floor(x), iy = Math.floor(y);
          const fx = x - ix, fy = y - iy;
          const ux = fx * fx * (3 - 2 * fx);
          const uy = fy * fy * (3 - 2 * fy);
          return lerp(
            lerp(hash(ix, iy), hash(ix + 1, iy), ux),
            lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux),
            uy
          );
        };
        const fbm = (x, y) => (
          vNoise(x, y) * 0.50 +
          vNoise(x * 2.03 + 11.7, y * 2.01 + 3.1) * 0.28 +
          vNoise(x * 4.17 + 5.3, y * 4.11 + 19.3) * 0.14 +
          vNoise(x * 8.41 + 2.9, y * 8.33 + 7.7) * 0.08
        );
        const nw = isMobile ? 350 : 520;
        const nh = isMobile ? 300 : 445;
        const off = document.createElement("canvas");
        off.width = nw; off.height = nh;
        const og = off.getContext("2d");
        const img = og.createImageData(nw, nh);
        const data = img.data;
        for (let y = 0; y < nh; y++) {
          const vy = y / nh;
          for (let x = 0; x < nw; x++) {
            const vx = x / nw;
            const macro = fbm(vx * 6.4, vy * 5.4);
            const dirtMask = Math.max(0, Math.min(1, (fbm(vx * 8.8 + 31.4, vy * 7.4 + 12.8) - 0.58) * 3.0));
            const micro = (vNoise(vx * 62 + 4.2, vy * 52 + 8.7) - 0.5) * 0.18 + (hash(x, y) - 0.5) * 0.06;
            let cr, cg, cb;
            if (macro < 0.42) {
              const t = Math.max(0, Math.min(1, macro / 0.42));
              cr = lerp(cDeep[0], cMid[0], t); cg = lerp(cDeep[1], cMid[1], t); cb = lerp(cDeep[2], cMid[2], t);
            } else if (macro < 0.66) {
              const t = (macro - 0.42) / 0.24;
              cr = lerp(cMid[0], cSun[0], t); cg = lerp(cMid[1], cSun[1], t); cb = lerp(cMid[2], cSun[2], t);
            } else {
              const t = Math.max(0, Math.min(1, (macro - 0.66) / 0.34));
              cr = lerp(cSun[0], cHi[0], t); cg = lerp(cSun[1], cHi[1], t); cb = lerp(cSun[2], cHi[2], t);
            }
            if (dirtMask > 0.01) {
              const dt = dirtMask * 0.52;
              const om = Math.max(0, Math.min(1, vNoise(vx * 18, vy * 15)));
              cr = lerp(cr, lerp(cDirt[0], cOchre[0], om), dt);
              cg = lerp(cg, lerp(cDirt[1], cOchre[1], om), dt);
              cb = lerp(cb, lerp(cDirt[2], cOchre[2], om), dt);
            }
            const gr = 1 + micro;
            const idx = (y * nw + x) * 4;
            data[idx]     = Math.max(0, Math.min(255, Math.round(lerp(cBase[0], cr, 0.88) * gr)));
            data[idx + 1] = Math.max(0, Math.min(255, Math.round(lerp(cBase[1], cg, 0.88) * gr)));
            data[idx + 2] = Math.max(0, Math.min(255, Math.round(lerp(cBase[2], cb, 0.88) * gr)));
            data[idx + 3] = 255;
          }
        }
        og.putImageData(img, 0, 0);
        g.imageSmoothingEnabled = true;
        g.drawImage(off, 0, 0, W, H);
        // 溫潤區域色韻（保持西南農田暖金與東南櫻花區淡粉微暈）
        [
          [-64, 24, 54, 42, "rgba(232, 224, 158, 0.24)"],
          [62, 26, 56, 40, "rgba(236, 208, 210, 0.22)"],
        ].forEach(([x, z, rx, rz, col]) => {
          const rg = g.createRadialGradient(px(x), pz(z), rx * PPU * 0.1, px(x), pz(z), rx * PPU);
          rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = rg;
          g.beginPath(); g.ellipse(px(x), pz(z), rx * PPU, rz * PPU, 0, 0, Math.PI * 2); g.fill();
        });
        // 極細微無方向性苔蘚／土壤微斑（取代平貼 2D 假花草）
        g.save();
        const speckN = isMobile ? 2000 : 3800;
        for (let i = 0; i < speckN; i++) {
          const sx = r() * W, sy = r() * H, rad = 0.8 + r() * 1.8;
          g.fillStyle = i % 3 === 0 ? "rgba(88, 114, 58, 0.11)" : (i % 3 === 1 ? "rgba(242, 246, 210, 0.12)" : "rgba(154, 136, 94, 0.10)");
          g.beginPath(); g.arc(sx, sy, rad, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }

    // 2. Patchwork Japanese Farmland with Pseudo-3D Soil Ridges & Crops (strictly clear of roads & buildings!)
    const drawFieldPatch = (x, z, fw, fh, baseCol, ridgeCol, cropType = "wheat", rot = 0) => {
      g.save();
      g.translate(px(x), pz(z));
      g.rotate(rot);
      const pw = fw * PPU, ph = fh * PPU;
      g.fillStyle = "rgba(88, 68, 42, 0.24)";
      g.beginPath(); g.roundRect(-pw / 2 - 4, -ph / 2 - 2, pw + 12, ph + 12, 14); g.fill();
      g.fillStyle = "#efe5cf";
      g.beginPath(); g.roundRect(-pw / 2 - 6, -ph / 2 - 6, pw + 12, ph + 12, 13); g.fill();
      g.fillStyle = baseCol;
      g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, 10); g.fill();

      const rowStep = 28;
      for (let y = -ph / 2 + 20; y < ph / 2 - 14; y += rowStep) {
        g.fillStyle = "rgba(92, 66, 36, 0.26)";
        g.fillRect(-pw / 2 + 12, y + 3, pw - 24, 7);
        g.fillStyle = ridgeCol;
        g.fillRect(-pw / 2 + 12, y - 3, pw - 24, 6.5);

        for (let cx = -pw / 2 + 24; cx < pw / 2 - 20; cx += 24) {
          if (cropType === "wheat") {
            g.fillStyle = "rgba(110, 82, 34, 0.28)";
            g.beginPath(); g.ellipse(cx + 2, y + 2, 8, 3.5, 0, 0, Math.PI * 2); g.fill();
            g.strokeStyle = "#b88832"; g.lineWidth = 2.4;
            g.beginPath();
            g.moveTo(cx - 3, y); g.lineTo(cx - 6, y - 13);
            g.moveTo(cx + 3, y); g.lineTo(cx + 5, y - 14);
            g.stroke();
            g.fillStyle = "#f2c85b";
            g.beginPath(); g.ellipse(cx - 6.5, y - 14, 3.2, 6.2, -0.25, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#fae07a";
            g.beginPath(); g.ellipse(cx + 5.2, y - 15, 3.2, 6.2, 0.2, 0, Math.PI * 2); g.fill();
          } else {
            g.fillStyle = "rgba(56, 84, 42, 0.28)";
            g.beginPath(); g.ellipse(cx + 2, y + 2, 9, 4.5, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#5c8c48";
            g.beginPath(); g.arc(cx, y - 3, 7.8, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#88be64";
            g.beginPath(); g.arc(cx - 1.5, y - 5, 5.6, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#b4de86";
            g.beginPath(); g.arc(cx - 2.8, y - 6.8, 3.0, 0, Math.PI * 2); g.fill();
          }
        }
      }
      g.restore();
    };
    drawFieldPatch(-59, 13, 13, 13, "#d6b874", "#b8954c", "wheat", 0.04);
    drawFieldPatch(-52, -9.5, 14, 9, "#b7c886", "#8ea65c", "veg", -0.04);
    drawFieldPatch(-16, 26, 13, 9, "#dfc47e", "#c09e54", "wheat", 0.03);
    drawFieldPatch(-16, 39, 13, 9, "#b2c882", "#8ca45a", "veg", -0.03);
    drawFieldPatch(48, 20, 14, 10, "#dcc07a", "#bc9a52", "wheat", 0.04);

    // 3. Light Storybook Cobblestone Lanes (drawn BEFORE railway & river so lanes terminate cleanly at both banks without cutting the river!)
    const PEBBLE_COLS = ["#b9afa2", "#cfc6b8", "#c2b8aa", "#dbd2c4", "#afa598"];
    const drawLane = (pts, widthW) => {
      g.save();
      g.lineCap = "round"; g.lineJoin = "round";
      g.strokeStyle = "#aba090"; g.lineWidth = (widthW + 1.1) * PPU;
      g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z)))); g.stroke();
      g.strokeStyle = "#f5efe2"; g.lineWidth = (widthW + 0.65) * PPU;
      g.stroke();
      g.strokeStyle = "#e3dccf"; g.lineWidth = widthW * PPU;
      g.stroke();
      // Small dense warm-taupe river pebbles
      const rows = Math.max(3, Math.round(widthW * 1.15));
      for (let s = 0; s < pts.length - 1; s++) {
        const [x0, z0] = pts[s], [x1, z1] = pts[s + 1];
        const segLen = Math.hypot(x1 - x0, z1 - z0);
        const ang = Math.atan2(z1 - z0, x1 - x0);
        const nx = -Math.sin(ang), nz = Math.cos(ang);
        const steps = Math.max(4, Math.floor(segLen / 0.85));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
          // Skip pebbles inside the river channel so bank edges stay crisp
          const rWaterZ = -21 + Math.sin(cx * 0.07) * 1.4;
          if (Math.abs(cz - rWaterZ) < 5.0) continue;
          for (let ri = 0; ri < rows; ri++) {
            const frac = (ri + 0.5) / rows - 0.5;
            const off = frac * (widthW * 0.84) + ((k + ri) % 2 ? 0.14 : -0.14);
            const jx = cx + nx * off + (r() - 0.5) * 0.18;
            const jz = cz + nz * off + (r() - 0.5) * 0.18;
            g.save();
            g.translate(px(jx), pz(jz));
            g.rotate(ang + (r() - 0.5) * 0.5);
            const rx = 3.2 + r() * 2.2, ry = 2.4 + r() * 1.6;
            g.fillStyle = PEBBLE_COLS[(k * 3 + ri * 2) % PEBBLE_COLS.length];
            g.strokeStyle = "rgba(116, 102, 86, 0.22)";
            g.lineWidth = 0.85;
            g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();
            g.restore();
          }
        }
      }
      g.restore();
    };
    LANE_POLYS.forEach((ln) => drawLane(ln.pts, ln.w));

    // 4. Countryside Railway Track Bed & Wooden Sleepers (z = -31, straight east-west across the whole valley!)
    const railZ = -31;
    g.fillStyle = "#cfc3b0"; // gravel ballast bed
    g.fillRect(0, pz(railZ - 2.1), W, 4.2 * PPU);
    g.fillStyle = "#8c6d52"; // wooden sleepers
    for (let x = -138; x <= 138; x += 1.6) {
      g.fillRect(px(x) - 2.2, pz(railZ - 1.35), 4.4, 2.7 * PPU);
    }
    g.strokeStyle = "#6c7680"; g.lineWidth = 2.6; // twin steel rails
    g.beginPath();
    g.moveTo(0, pz(railZ - 0.85)); g.lineTo(W, pz(railZ - 0.85));
    g.moveTo(0, pz(railZ + 0.85)); g.lineTo(W, pz(railZ + 0.85));
    g.stroke();

    // 5. Winding Country Stream (drawn AFTER roads so water flows continuously under the arched bridges!)
    const riverPts = [
      [-142, -20], [-104, -23], [-64, -19], [-28, -22], [0, -21], [30, -23], [68, -19], [106, -22], [142, -19],
    ];
    const strokeRiver = (col, widthW) => {
      g.save();
      g.strokeStyle = col; g.lineWidth = widthW * PPU;
      g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath();
      riverPts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z))));
      g.stroke();
      g.restore();
    };
    strokeRiver("rgba(138, 128, 96, 0.30)", 13.0);
    strokeRiver("#bcae90", 11.2);
    strokeRiver("#dcd0b8", 9.8);
    strokeRiver("#96cad8", 8.2);
    strokeRiver("#78b8cc", 6.6);
    strokeRiver("#5fa2b8", 4.0);
    g.save();
    g.strokeStyle = "rgba(255,253,248,0.75)"; g.lineWidth = 2.2; g.lineCap = "round";
    for (let x = -132; x <= 132; x += 6.0) {
      const rz = -21 + Math.sin(x * 0.07) * 1.4;
      g.beginPath(); g.moveTo(px(x - 1.8), pz(rz)); g.lineTo(px(x + 1.8), pz(rz + 0.22)); g.stroke();
    }
    // 沿岸自然鵝卵岩塊與青苔
    const mRockCols = ["#8a8376", "#a29a8c", "#787268", "#b2aa9c"];
    for (let i = 0; i < (isMobile ? 90 : 150); i++) {
      const seg = Math.floor(r() * (riverPts.length - 1));
      const t = r();
      const [x0, z0] = riverPts[seg], [x1, z1] = riverPts[seg + 1];
      const cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
      const side = i % 2 === 0 ? 1 : -1;
      const off = 5.1 + (r() - 0.3) * 2.2;
      const rxU = cx, rzU = cz + off * side;
      const radX = (0.34 + r() * 0.78) * PPU, radY = radX * (0.58 + r() * 0.3);
      g.fillStyle = "rgba(62, 58, 44, 0.24)";
      g.beginPath(); g.ellipse(px(rxU) + 1.5, pz(rzU) + 2, radX, radY, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = mRockCols[i % mRockCols.length];
      g.beginPath(); g.ellipse(px(rxU), pz(rzU), radX, radY, 0, 0, Math.PI * 2); g.fill();
    }
    g.restore();

    // Central Town Square (soft warm-linen small-brick concentric paving!)
    g.save();
    g.fillStyle = "#f4ede0";
    g.beginPath(); g.ellipse(px(0), pz(2.0), 21.8 * PPU, 15.5 * PPU, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#b8ab9a";
    g.beginPath(); g.ellipse(px(0), pz(2.0), 21.1 * PPU, 14.8 * PPU, 0, 0, Math.PI * 2); g.fill();

    // Concentric small warm-stone bricks
    const SLATE_COLS = ["#cec2b2", "#c2b5a4", "#d8cdbe", "#cabda8"];
    for (let ring = 0; ring < 14; ring++) {
      const rWorld = 4.4 + ring * 1.18;
      const rx = rWorld * PPU, rz = (rWorld * 0.7) * PPU;
      const count = Math.round(22 + ring * 6.5);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (ring % 2) * (Math.PI / count);
        const cx = px(0) + Math.cos(a) * rx, cz = pz(2.0) + Math.sin(a) * rz;
        g.save();
        g.translate(cx, cz);
        g.rotate(a + Math.PI / 2);
        g.fillStyle = SLATE_COLS[(i + ring * 2) % SLATE_COLS.length];
        g.strokeStyle = "rgba(118, 102, 86, 0.26)";
        g.lineWidth = 0.9;
        g.beginPath(); g.roundRect(-6.5, -4.5, 13, 9, 2); g.fill(); g.stroke();
        g.restore();
      }
    }
    // Crisp warm sandstone curb rings
    g.strokeStyle = "rgba(244, 236, 220, 0.55)"; g.lineWidth = 2.0;
    g.beginPath(); g.ellipse(px(0), pz(2.0), 21.1 * PPU, 14.8 * PPU, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "rgba(232, 222, 204, 0.4)"; g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(px(0), pz(2.0), 12.6 * PPU, 8.8 * PPU, 0, 0, Math.PI * 2); g.stroke();

    // SE Sakura Picnic Blanket (placed cleanly on grass next to Gazebo, off the SE road!)
    g.fillStyle = "#f4cfd4";
    g.fillRect(px(29.0), pz(9.5), 5.6 * PPU, 4.2 * PPU);
    g.strokeStyle = "#ffffff"; g.lineWidth = 2.5;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(px(29.0 + i * 1.4), pz(9.5)); g.lineTo(px(29.0 + i * 1.4), pz(13.7)); g.stroke(); }
    for (let j = 0; j <= 3; j++) { g.beginPath(); g.moveTo(px(29.0), pz(9.5 + j * 1.4)); g.lineTo(px(34.6), pz(9.5 + j * 1.4)); g.stroke(); }
    g.restore();

      // Soft drawing-paper fiber multiply
      g.save();
      g.globalCompositeOperation = "multiply";
      g.globalAlpha = 0.6;
      g.fillStyle = g.createPattern(paper.sheet, "repeat");
      g.fillRect(0, 0, W, H);
      g.restore();
      _valleyGroundCanvasCache.set(PPU, canvas);
      if (typeof caches !== "undefined" && typeof canvas.toBlob === "function") {
        setTimeout(() => {
          try {
            canvas.toBlob((blob) => {
              if (!blob) return;
              caches.open(GROUND_CACHE_NAME)
                .then((c) => c.put(getGroundCacheUrl(PPU), new Response(blob, { headers: { "Content-Type": "image/webp" } })))
                .catch(() => {});
            }, "image/webp", 0.86);
          } catch {}
        }, 1200);
      }
    }

    const map = new THREE.Texture(canvas);
    map.needsUpdate = true;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = aniso || (isMobile ? 2 : 8);

    const grp = new THREE.Group();
    const groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(GW, GH),
      P3.paperMaterial({ map, normalMap: paper.normalMap, normalScale: 0.34 })
    );
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    grp.add(groundMesh);

    // 高解析中央廣場石磚疊層（獨立 2048×1536 / 行動版 1024×768，拉近不糊且零 z-fighting！）
    {
      const pW_world = 45.2, pH_world = 32.6;
      const pW = isMobile ? 1024 : 2048;
      const pH = isMobile ? 768 : 1536;
      const pCanvas = document.createElement("canvas");
      pCanvas.width = pW;
      pCanvas.height = pH;
      const pg = pCanvas.getContext("2d");
      const pr = P2.rng(7791);
      const sx = pW / pW_world;
      const sz = pH / pH_world;
      const cx0 = pW * 0.5;
      const cz0 = pH * 0.5;

      // 柔邊暖白外緣與石縫底色
      pg.fillStyle = "rgba(244, 237, 224, 0.96)";
      pg.beginPath(); pg.ellipse(cx0, cz0, 21.8 * sx, 15.5 * sz, 0, 0, Math.PI * 2); pg.fill();
      pg.fillStyle = "#b0a290";
      pg.beginPath(); pg.ellipse(cx0, cz0, 21.1 * sx, 14.8 * sz, 0, 0, Math.PI * 2); pg.fill();

      // 14 圈高解析同心手作紙雕石磚（等弧長取樣＋依實際間距反推磚寬，內外圈零重疊！）
      const hiCols = ["#d6cab9", "#cabda9", "#ded4c5", "#cfc2ae", "#d2c5b2"];
      const brickPitch = isMobile ? 24 : 48;
      const mortarGap = isMobile ? 4.0 : 8.0;
      const radialStepPx = 1.18 * 0.7 * sz;
      const bhBase = Math.max(isMobile ? 11 : 22, Math.min(isMobile ? 14 : 28, Math.round(radialStepPx - mortarGap)));
      const rad = isMobile ? 2.8 : 5.6;

      for (let ring = 0; ring < 14; ring++) {
        const rWorld = 4.4 + ring * 1.18;
        const rx = rWorld * sx, rz = (rWorld * 0.7) * sz;
        // 建立高密度弧長查找表，確保橢圓頂/底/側每塊磚間距完全均勻
        const SAMPLES = 256;
        const cum = new Float64Array(SAMPLES + 1);
        let prevX = cx0 + rx, prevZ = cz0;
        for (let k = 1; k <= SAMPLES; k++) {
          const a = (k / SAMPLES) * Math.PI * 2;
          const x = cx0 + Math.cos(a) * rx;
          const z = cz0 + Math.sin(a) * rz;
          cum[k] = cum[k - 1] + Math.hypot(x - prevX, z - prevZ);
          prevX = x; prevZ = z;
        }
        const totalLen = cum[SAMPLES];
        const count = Math.max(16, Math.round(totalLen / brickPitch));
        const actualStep = totalLen / count;
        const bw = Math.max(isMobile ? 12 : 24, actualStep - mortarGap);
        const bh = bhBase;
        const phaseOffset = (ring % 2) * (actualStep * 0.5);

        const sampleAt = (dist) => {
          let d = ((dist % totalLen) + totalLen) % totalLen;
          let lo = 0, hi = SAMPLES;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (cum[mid] < d) lo = mid + 1;
            else hi = mid;
          }
          const idx = Math.max(1, lo);
          const span = Math.max(1e-6, cum[idx] - cum[idx - 1]);
          const f = (d - cum[idx - 1]) / span;
          const a = ((idx - 1 + f) / SAMPLES) * Math.PI * 2;
          return { x: cx0 + Math.cos(a) * rx, z: cz0 + Math.sin(a) * rz, a };
        };

        for (let i = 0; i < count; i++) {
          const sDist = i * actualStep + phaseOffset;
          const pt = sampleAt(sDist);
          const ptNext = sampleAt(sDist + 4);
          const ptPrev = sampleAt(sDist - 4);
          const tanAngle = Math.atan2(ptNext.z - ptPrev.z, ptNext.x - ptPrev.x);
          const bx = pt.x + (pr() - 0.5) * (isMobile ? 0.6 : 1.0);
          const bz = pt.z + (pr() - 0.5) * (isMobile ? 0.6 : 1.0);
          pg.save();
          pg.translate(bx, bz);
          pg.rotate(tanAngle + (pr() - 0.5) * 0.03);
          // 磚塊底側微縫陰影
          pg.fillStyle = "rgba(86, 72, 56, 0.28)";
          pg.beginPath(); pg.roundRect(-bw * 0.5 + 1.2, -bh * 0.5 + 1.6, bw, bh, rad); pg.fill();
          // 磚塊本體
          pg.fillStyle = hiCols[(i + ring * 2) % hiCols.length];
          pg.beginPath(); pg.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, rad); pg.fill();
          // 磚面左上受光微高光 + 細框
          pg.strokeStyle = "rgba(255, 250, 240, 0.42)";
          pg.lineWidth = isMobile ? 0.9 : 1.6;
          pg.beginPath();
          pg.moveTo(-bw * 0.44, bh * 0.24);
          pg.lineTo(-bw * 0.44, -bh * 0.40);
          pg.lineTo(bw * 0.36, -bh * 0.40);
          pg.stroke();
          pg.strokeStyle = "rgba(112, 96, 78, 0.30)";
          pg.lineWidth = isMobile ? 0.8 : 1.4;
          pg.beginPath(); pg.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, rad); pg.stroke();
          // 細微手繪石紋斑點
          pg.fillStyle = pr() > 0.5 ? "rgba(255,250,238,0.14)" : "rgba(104,88,68,0.11)";
          pg.beginPath();
          pg.ellipse((pr() - 0.5) * bw * 0.46, (pr() - 0.5) * bh * 0.42, bw * 0.13, bh * 0.11, 0, 0, Math.PI * 2);
          pg.fill();
          pg.restore();
        }
      }

      // 清晰暖砂岩內外緣路緣石
      pg.strokeStyle = "rgba(248, 242, 230, 0.72)";
      pg.lineWidth = isMobile ? 2.4 : 4.6;
      pg.beginPath(); pg.ellipse(cx0, cz0, 21.1 * sx, 14.8 * sz, 0, 0, Math.PI * 2); pg.stroke();
      pg.strokeStyle = "rgba(236, 226, 208, 0.55)";
      pg.lineWidth = isMobile ? 1.8 : 3.4;
      pg.beginPath(); pg.ellipse(cx0, cz0, 12.6 * sx, 8.8 * sz, 0, 0, Math.PI * 2); pg.stroke();

      // 輕疊紙纖維紋理（裁切在廣場橢圓內使用 multiply，保留石縫對比且不污染外部透明區）
      pg.save();
      pg.beginPath(); pg.ellipse(cx0, cz0, 21.8 * sx, 15.5 * sz, 0, 0, Math.PI * 2); pg.clip();
      pg.globalCompositeOperation = "multiply";
      pg.globalAlpha = 0.42;
      pg.fillStyle = pg.createPattern(paper.sheet, "repeat");
      pg.fillRect(0, 0, pW, pH);
      pg.restore();

      const plazaTex = new THREE.Texture(pCanvas);
      plazaTex.needsUpdate = true;
      plazaTex.colorSpace = THREE.SRGBColorSpace;
      plazaTex.anisotropy = aniso || (isMobile ? 2 : 8);
      plazaTex.generateMipmaps = true;
      plazaTex.minFilter = THREE.LinearMipmapLinearFilter;

      const plazaMat = P3.paperMaterial({ map: plazaTex });
      plazaMat.transparent = true;
      plazaMat.depthWrite = false;
      plazaMat.polygonOffset = true;
      plazaMat.polygonOffsetFactor = -1;
      plazaMat.polygonOffsetUnits = -1;

      const plazaMesh = new THREE.Mesh(new THREE.PlaneGeometry(pW_world, pH_world), plazaMat);
      plazaMesh.rotation.x = -Math.PI / 2;
      plazaMesh.position.set(0, 0.014, 2.0);
      plazaMesh.receiveShadow = true;
      plazaMesh.renderOrder = 1;
      plazaMesh.userData.isDecor = true;
      grp.add(plazaMesh);

      // 高解析重複貼圖石磚道路疊層（消除放大糊邊，並自動避開溪流與鐵道！）
      const rW = isMobile ? 256 : 512;
      const rH = isMobile ? 128 : 256;
      const rCanvas = document.createElement("canvas");
      rCanvas.width = rW; rCanvas.height = rH;
      const rg = rCanvas.getContext("2d");
      const rr = P2.rng(7823);

      // 兩側暖白路緣與石縫底色
      rg.fillStyle = "#afa393";
      rg.fillRect(0, 0, rW, rH);
      const curbPx = rH * 0.075;
      rg.fillStyle = "#e6dfd0";
      rg.fillRect(0, 0, rW, curbPx);
      rg.fillRect(0, rH - curbPx, rW, curbPx);
      rg.fillStyle = "#f5efe2";
      rg.fillRect(0, curbPx * 0.25, rW, curbPx * 0.55);
      rg.fillRect(0, rH - curbPx * 0.80, rW, curbPx * 0.55);

      const roadCols = ["#d6cab9", "#c8bba7", "#dfd5c6", "#cec1ae", "#cfc3b2"];
      const rRows = 5;
      const rCols = 6;
      const innerH = rH - curbPx * 2.2;
      const cellW = rW / rCols;
      const cellH = innerH / rRows;
      const gap = isMobile ? 3.5 : 7.0;
      const bwR = cellW - gap;
      const bhR = cellH - gap * 0.9;
      const radR = isMobile ? 4 : 8;
      for (let row = 0; row < rRows; row++) {
        const yC = curbPx * 1.1 + (row + 0.5) * cellH;
        const offX = (row % 2) * (cellW * 0.5);
        for (let col = -1; col <= rCols; col++) {
          const xC = (col + 0.5) * cellW + offX;
          const jx = (rr() - 0.5) * (gap * 0.22);
          const jy = (rr() - 0.5) * (gap * 0.16);
          const bx = xC + jx, bz = yC + jy;
          rg.fillStyle = "rgba(86, 72, 56, 0.26)";
          rg.beginPath(); rg.roundRect(bx - bwR * 0.5 + 1.2, bz - bhR * 0.5 + 1.4, bwR, bhR, radR); rg.fill();
          rg.fillStyle = roadCols[(col + rCols + row * 2) % roadCols.length];
          rg.beginPath(); rg.roundRect(bx - bwR * 0.5, bz - bhR * 0.5, bwR, bhR, radR); rg.fill();
          rg.strokeStyle = "rgba(255, 250, 240, 0.40)";
          rg.lineWidth = isMobile ? 0.9 : 1.6;
          rg.beginPath();
          rg.moveTo(bx - bwR * 0.44, bz + bhR * 0.24);
          rg.lineTo(bx - bwR * 0.44, bz - bhR * 0.40);
          rg.lineTo(bx + bwR * 0.36, bz - bhR * 0.40);
          rg.stroke();
          rg.strokeStyle = "rgba(112, 96, 78, 0.28)";
          rg.lineWidth = isMobile ? 0.8 : 1.3;
          rg.beginPath(); rg.roundRect(bx - bwR * 0.5, bz - bhR * 0.5, bwR, bhR, radR); rg.stroke();
        }
      }
      rg.save();
      rg.globalCompositeOperation = "multiply";
      rg.globalAlpha = 0.35;
      rg.fillStyle = rg.createPattern(paper.sheet, "repeat");
      rg.fillRect(0, 0, rW, rH);
      rg.restore();

      const roadBaseTex = new THREE.Texture(rCanvas);
      roadBaseTex.wrapS = THREE.RepeatWrapping;
      roadBaseTex.wrapT = THREE.ClampToEdgeWrapping;
      roadBaseTex.colorSpace = THREE.SRGBColorSpace;
      roadBaseTex.anisotropy = aniso || (isMobile ? 2 : 8);
      roadBaseTex.generateMipmaps = true;
      roadBaseTex.minFilter = THREE.LinearMipmapLinearFilter;

      const HI_LANES = [
        { pts: [[-135, 2], [-32, 1], [0, 2], [32, 1], [135, 2]], w: 7.4 },
        { pts: [[0, -29], [0, -8], [0, 6], [0, 96]], w: 8.0 },
        { pts: [[-26, -34], [-22, -20], [-16, -6], [0, 2], [22, 14], [58, 42]], w: 6.0 },
        { pts: [[26, -34], [22, -20], [16, -6], [0, 2], [-22, 14], [-58, 42]], w: 6.0 },
      ];
      const isBlockedRoadPt = (x, z) => {
        const rWaterZ = -21 + Math.sin(x * 0.07) * 1.4;
        if (Math.abs(z - rWaterZ) < 5.3) return true;
        if (Math.abs(z + 31) < 2.3) return true;
        return false;
      };
      const addRoadRibbon = (ax, az, bx, bz, w) => {
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 1.2) return;
        const tex = roadBaseTex.clone();
        tex.needsUpdate = true;
        tex.repeat.set(Math.max(0.5, len / 7.8), 1);
        const mat = P3.paperMaterial({ map: tex });
        mat.polygonOffset = true;
        mat.polygonOffsetFactor = -1;
        mat.polygonOffsetUnits = -1;
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, w), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.rotation.z = -Math.atan2(bz - az, bx - ax);
        mesh.position.set((ax + bx) * 0.5, 0.010, (az + bz) * 0.5);
        mesh.receiveShadow = true;
        mesh.renderOrder = 0;
        mesh.userData.isDecor = true;
        grp.add(mesh);
      };

      for (const ln of HI_LANES) {
        for (let s = 0; s < ln.pts.length - 1; s++) {
          const [x0, z0] = ln.pts[s], [x1, z1] = ln.pts[s + 1];
          const segLen = Math.hypot(x1 - x0, z1 - z0);
          const steps = Math.max(2, Math.ceil(segLen / 1.5));
          let runStart = null;
          let prevOk = null;
          for (let k = 0; k <= steps; k++) {
            const t = k / steps;
            const pxW = x0 + (x1 - x0) * t;
            const pzW = z0 + (z1 - z0) * t;
            const ok = !isBlockedRoadPt(pxW, pzW);
            if (ok) {
              if (!runStart) runStart = [pxW, pzW];
              prevOk = [pxW, pzW];
            } else if (runStart && prevOk) {
              addRoadRibbon(runStart[0], runStart[1], prevOk[0], prevOk[1], ln.w);
              runStart = null; prevOk = null;
            }
          }
          if (runStart && prevOk) addRoadRibbon(runStart[0], runStart[1], prevOk[0], prevOk[1], ln.w);
        }
      }
    }

    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(980, 980),
      P3.paperMaterial({ color: "#d7dec2", normalMap: paper.normalMap, normalScale: 0.14 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.6;
    apron.receiveShadow = true;
    grp.add(apron);

    // 主小鎮同步加入真實 3D 立體 InstancedMesh 柔草叢與野花（3 次 draw call，零平面貼紙拉伸！）
    if (THREE.InstancedMesh && THREE.BufferGeometry) {
      const LANES = [
        { pts: [[-135, 2], [-32, 1], [0, 2], [32, 1], [135, 2]], w: 7.4 },
        { pts: [[0, -29], [0, -8], [0, 6], [0, 96]], w: 8.0 },
        { pts: [[-26, -34], [-22, -20], [-16, -6], [0, 2], [22, 14], [58, 42]], w: 6.0 },
        { pts: [[26, -34], [22, -20], [16, -6], [0, 2], [-22, 14], [-58, 42]], w: 6.0 },
      ];
      const FIELDS = [
        [-59, 13, 15.5, 15.5], [-52, -9.5, 16.5, 11.5], [-16, 26, 15.5, 11.5],
        [-16, 39, 15.5, 11.5], [48, 20, 16.5, 12.5], [31.8, 11.6, 8.2, 6.8],
      ];
      const dSeg = (x, z, x0, z0, x1, z1) => {
        const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
        if (!l2) return Math.hypot(x - x0, z - z0);
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2));
        return Math.hypot(x - (x0 + t * dx), z - (z0 + t * dz));
      };
      const blocked = (x, z) => {
        // 避開中央圓形石磚廣場
        if (Math.hypot(x / 23.0, (z - 2.0) / 16.8) < 1.0) return true;
        // 避開溪流與鐵路
        if (Math.abs(z - (-21 + Math.sin(x * 0.07) * 1.4)) < 6.4) return true;
        if (Math.abs(z + 31) < 3.6) return true;
        // 避開農田與野餐墊
        for (const [fx, fz, fw, fh] of FIELDS) {
          if (Math.abs(x - fx) < fw * 0.52 && Math.abs(z - fz) < fh * 0.52) return true;
        }
        // 避開石板主道路
        for (const { pts, w } of LANES) {
          for (let s = 0; s < pts.length - 1; s++) {
            if (dSeg(x, z, pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1]) < w * 0.5 + 1.2) return true;
          }
        }
        return false;
      };
      const gRng = P2.rng(8321);
      const patchCenters = [];
      for (let i = 0; i < 48; i++) {
        const px0 = (gRng() - 0.5) * 186;
        const pz0 = (gRng() - 0.5) * 124;
        if (pz0 < -56 || pz0 > 66 || Math.abs(px0) > 96) continue;
        if (blocked(px0, pz0)) continue;
        patchCenters.push({ x: px0, z: pz0 });
      }
      const tuftTarget = isMobile ? 420 : 760;
      const positions = [];
      const flowerPositions = [];
      let tries = 0;
      while (positions.length < tuftTarget && tries < 7000) {
        tries++;
        let x, z;
        if (patchCenters.length > 0 && gRng() < 0.74) {
          const pc = patchCenters[Math.floor(gRng() * patchCenters.length)];
          const a = gRng() * Math.PI * 2;
          const dist = Math.sqrt(gRng()) * 6.4;
          x = pc.x + Math.cos(a) * dist;
          z = pc.z + Math.sin(a) * dist;
        } else {
          x = (gRng() - 0.5) * 196;
          z = (gRng() - 0.5) * 132;
        }
        if (z < -56 || z > 66 || Math.abs(x) > 98 || blocked(x, z)) continue;
        const sc = 0.72 + gRng() * 0.62;
        const yaw = gRng() * Math.PI * 2;
        positions.push({ x, z, sc, yaw });
        if (gRng() < 0.24) {
          flowerPositions.push({ x: x + (gRng() - 0.5) * 0.6, z: z + (gRng() - 0.5) * 0.6, sc: 0.7 + gRng() * 0.45, yaw: gRng() * Math.PI * 2 });
        }
      }
      if (positions.length > 0) {
        const verts = [];
        const upNormals = [];
        for (let b = 0; b < 7; b++) {
          const ang = (b / 7) * Math.PI * 2 + (b % 2) * 0.22;
          const dirX = Math.cos(ang), dirZ = Math.sin(ang);
          const tanX = -dirZ, tanZ = dirX;
          const h = 0.34 + (b % 3) * 0.11;
          const reach = 0.28 + (b % 2) * 0.14;
          const rootOff = 0.04, hwBase = 0.048, hwMid = 0.032;
          const rX = dirX * rootOff, rZ = dirZ * rootOff;
          const mX = dirX * (rootOff + reach * 0.46), mZ = dirZ * (rootOff + reach * 0.46);
          const tX = dirX * (rootOff + reach), tZ = dirZ * (rootOff + reach);
          const yMid = h * 0.58;
          verts.push(
            rX - tanX * hwBase, 0, rZ - tanZ * hwBase,
            rX + tanX * hwBase, 0, rZ + tanZ * hwBase,
            mX + tanX * hwMid, yMid, mZ + tanZ * hwMid,
            rX - tanX * hwBase, 0, rZ - tanZ * hwBase,
            mX + tanX * hwMid, yMid, mZ + tanZ * hwMid,
            mX - tanX * hwMid, yMid, mZ - tanZ * hwMid,
            mX - tanX * hwMid, yMid, mZ - tanZ * hwMid,
            mX + tanX * hwMid, yMid, mZ + tanZ * hwMid,
            tX, h, tZ
          );
        }
        for (let vi = 0; vi < verts.length; vi += 3) upNormals.push(0, 1, 0);
        const tuftGeo = new THREE.BufferGeometry();
        tuftGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
        tuftGeo.setAttribute("normal", new THREE.Float32BufferAttribute(upNormals, 3));
        const tuftMesh = new THREE.InstancedMesh(tuftGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), positions.length);
        tuftMesh.receiveShadow = true;
        const dummy = new THREE.Object3D();
        const grassPalette = ["#9ab874", "#a8c682", "#b8d290", "#8eae68", "#c2da9c"];
        positions.forEach((p, idx) => {
          dummy.position.set(p.x, 0.01, p.z);
          dummy.rotation.set(0, p.yaw, 0);
          dummy.scale.set(p.sc, p.sc * (0.86 + (idx % 3) * 0.14), p.sc);
          dummy.updateMatrix();
          tuftMesh.setMatrixAt(idx, dummy.matrix);
          tuftMesh.setColorAt(idx, new THREE.Color(grassPalette[idx % grassPalette.length]));
        });
        tuftMesh.instanceMatrix.needsUpdate = true;
        if (tuftMesh.instanceColor) tuftMesh.instanceColor.needsUpdate = true;
        grp.add(tuftMesh);
      }
      if (flowerPositions.length > 0) {
        const stemGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.42, 4);
        const stemMesh = new THREE.InstancedMesh(stemGeo, new THREE.MeshLambertMaterial({ color: "#88ab62" }), flowerPositions.length);
        const flGeo = new THREE.CylinderGeometry(0.16, 0.08, 0.06, 6);
        const flMesh = new THREE.InstancedMesh(flGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), flowerPositions.length);
        const dummy = new THREE.Object3D();
        const flPalette = ["#fff9ea", "#f6d260", "#ee9e96", "#b6d0f0", "#f4bc60"];
        flowerPositions.forEach((p, idx) => {
          const h = 0.42 * p.sc;
          dummy.position.set(p.x, h * 0.5, p.z);
          dummy.rotation.set(0, p.yaw, 0);
          dummy.scale.setScalar(p.sc);
          dummy.updateMatrix();
          stemMesh.setMatrixAt(idx, dummy.matrix);
          dummy.position.set(p.x, h + 0.02, p.z);
          dummy.rotation.set((idx % 2 ? 0.22 : -0.16), p.yaw, (idx % 3 - 1) * 0.14);
          dummy.updateMatrix();
          flMesh.setMatrixAt(idx, dummy.matrix);
          flMesh.setColorAt(idx, new THREE.Color(flPalette[idx % flPalette.length]));
        });
        stemMesh.instanceMatrix.needsUpdate = true;
        flMesh.instanceMatrix.needsUpdate = true;
        if (flMesh.instanceColor) flMesh.instanceColor.needsUpdate = true;
        grp.add(stemMesh, flMesh);
      }
    }
    return grp;
  }

  // === JAPANESE COLORED-PENCIL PAINTERS ===
  function paintPencilHouseWall(P2, { wall, trim, shutter = "#79a394", door = true, stories = 2, archDoor = false, clock = false }) {
    return (P) => {
      const { box, r } = P, w = box.w, h = box.h, x0 = box.x0, y0 = box.y0;
      P.gradient(P2.shade(wall, 0.08), P2.shade(wall, -0.07), 0.5);
      P.felt(0.75);
      P.draw((g) => addPencilHatching(g, x0, y0, w, h, P2.shade(wall, -0.32), 0.2, 22, r));
      P.layer((g) => g.fillRect(x0 - 1, y0 - 1, w + 2, h * 0.14), P2.shade(wall, -0.18), { lip: 0.7, depth: 0.65 });
      P.layer((g) => {
        g.fillRect(x0 - 1, y0 + h * 0.54, w + 2, h * 0.05);
        g.fillRect(x0 + w * 0.03, y0 + h * 0.13, w * 0.05, h * 0.85);
        g.fillRect(x0 + w * 0.92, y0 + h * 0.13, w * 0.05, h * 0.85);
      }, trim, { lip: 0.65, depth: 0.6 });

      const drawWin = (wx, wy, ww, wh) => {
        P.layer((g) => {
          g.fillRect(wx - ww * 0.52, wy, ww * 0.36, wh);
          g.fillRect(wx + ww * 0.16 + ww * 0.52, wy, ww * 0.36, wh);
        }, shutter, { lip: 0.65, depth: 0.6 });
        P.layer((g) => {
          g.beginPath();
          g.moveTo(wx - ww * 0.5, wy); g.lineTo(wx - ww * 0.5, wy + wh * 0.65);
          g.arc(wx, wy + wh * 0.65, ww * 0.5, Math.PI, 0, false);
          g.lineTo(wx + ww * 0.5, wy); g.closePath(); g.fill();
        }, "#faf4e6", { lip: 0.7, depth: 0.65 });
        P.glow((g) => { g.fillStyle = "#ffd980"; g.fillRect(wx - ww * 0.34, wy + wh * 0.1, ww * 0.68, wh * 0.72); });
        P.draw((g) => {
          g.strokeStyle = trim; g.lineWidth = Math.max(1.3, ww * 0.085);
          g.beginPath();
          g.moveTo(wx, wy + wh * 0.08); g.lineTo(wx, wy + wh * 0.92);
          g.moveTo(wx - ww * 0.38, wy + wh * 0.48); g.lineTo(wx + ww * 0.38, wy + wh * 0.48);
          g.stroke();
        });
      };

      const cols = w > 5.5 ? 3 : 2;
      if (stories >= 2) {
        for (let i = 0; i < cols; i++) drawWin(x0 + w * ((i + 0.5) / cols), y0 + h * 0.64, w * (cols === 3 ? 0.14 : 0.2), h * 0.24);
      }
      if (door) {
        const dw = w * (archDoor ? 0.28 : 0.22), dh = h * 0.44, dx = x0 + w * 0.5;
        P.layer((g) => {
          g.beginPath();
          g.moveTo(dx - dw / 2, y0); g.lineTo(dx - dw / 2, y0 + dh * 0.68);
          g.arc(dx, y0 + dh * 0.68, dw / 2, Math.PI, 0, false);
          g.lineTo(dx + dw / 2, y0); g.closePath(); g.fill();
        }, P2.shade(trim, -0.1), { lip: 0.75, depth: 0.75 });
        if (w > 4.5) {
          drawWin(x0 + w * 0.2, y0 + h * 0.22, w * 0.15, h * 0.22);
          drawWin(x0 + w * 0.8, y0 + h * 0.22, w * 0.15, h * 0.22);
        }
      } else {
        drawWin(x0 + w * 0.5, y0 + h * 0.24, w * 0.26, h * 0.24);
      }
      if (clock) {
        const cx = x0 + w * 0.5, cy = y0 + h * 0.78, cr = Math.min(w, h) * 0.18;
        P.layer((g) => { g.beginPath(); g.arc(cx, cy, cr, 0, Math.PI * 2); g.fill(); }, "#e2b85c", { lip: 0.8, depth: 0.8 });
        P.glow((g) => { g.fillStyle = "#fff8e4"; g.beginPath(); g.arc(cx, cy, cr * 0.78, 0, Math.PI * 2); g.fill(); });
        P.draw((g) => {
          g.strokeStyle = "#5a412e"; g.lineWidth = cr * 0.11; g.lineCap = "round";
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + cr * 0.52); g.moveTo(cx, cy); g.lineTo(cx + cr * 0.36, cy + cr * 0.1); g.stroke();
        });
      }
      P.innerShade(P2.shade(wall, -0.35), { alpha: 0.18, blurPx: 8 });
    };
  }

  function paintPencilRoof(P2, color, rows = 6) {
    return (P) => {
      P.gradient(P2.shade(color, 0.1), P2.shade(color, -0.1), 0.55);
      P.felt(0.75);
      P2.scallopTiles(P, P.box, { color, rows });
      P.draw((g) => addPencilHatching(g, P.box.x0, P.box.y0, P.box.w, P.box.h, P2.shade(color, -0.35), 0.18, 20, P.r));
      P.innerShade(P2.shade(color, -0.45), { alpha: 0.2, blurPx: 8 });
    };
  }

  function paintPencilTree(P2, leaf, trunk = "#8a684d", blossomDot = "#fff4eb") {
    return (P) => {
      const { box, r } = P, cx = (box.x0 + box.x1) / 2, cy0 = box.y0 + box.h * 0.32;
      const rx = box.w * 0.48, ry = (box.y1 - cy0) * 0.5, cy = cy0 + ry;
      const [acc1, acc2] = P2.accentsFor(leaf);
      P.gradient(P2.shade(leaf, 0.12), P2.shade(leaf, -0.08), 0.58);
      P.felt(0.8);
      P.draw((g) => addPencilHatching(g, box.x0, cy0, box.w, box.y1 - cy0, P2.shade(leaf, -0.28), 0.2, 22, r));
      const tw = box.w * 0.14;
      P.layer((g) => {
        P2.fillLimb(g, cx, box.y0 - 2, cx, (box.y0 + cy0) * 0.55, cx, cy0 + ry * 0.35, tw, tw * 0.48);
        for (let i = 0; i < 5; i++) {
          const a = ((i / 4) - 0.5) * 2.1;
          const ex = cx + Math.sin(a) * rx * 0.72, ey = cy0 + ry * 0.35 + Math.cos(a) * ry * 0.72;
          P2.fillLimb(g, cx, cy0 + ry * 0.3, (cx + ex) * 0.5, (cy0 + ey) * 0.55, ex, ey, tw * 0.34, tw * 0.09);
        }
      }, trunk, { lip: 0.7 });
      const Lb = box.w * 0.155;
      const tones = [P2.mix(acc1, "#fff6ea", 0.2), P2.mix(acc2, "#fff6ea", 0.15), P2.shade(leaf, -0.18)];
      P.layer((g) => {
        for (let i = 0; i < 20; i++) {
          const ang = r() * Math.PI * 2, rad = Math.sqrt(r()) * 0.82;
          g.fillStyle = tones[i % 3];
          P2.fillLeaf(g, cx + Math.cos(ang) * rx * rad, cy + Math.sin(ang) * ry * rad, Lb * (0.85 + r() * 0.3), ang + (r() - 0.5) * 1.1);
        }
      }, acc1, { lip: 0.65, depth: 0.75 });
      if (blossomDot) {
        P.layer((g) => {
          for (let i = 0; i < 7; i++) {
            const ang = r() * Math.PI * 2, rad = 0.22 + r() * 0.58;
            g.beginPath(); g.arc(cx + Math.cos(ang) * rx * rad, cy + Math.sin(ang) * ry * rad, box.w * 0.03, 0, Math.PI * 2); g.fill();
          }
        }, blossomDot, { lip: 0.75, depth: 0.6 });
      }
      P.innerShade(P2.shade(leaf, -0.45), { alpha: 0.22, blurPx: 9 });
    };
  }

  function paintPencilPine(P2, leaf = "#7fa382") {
    return (P) => {
      const { box, r } = P, cx = (box.x0 + box.x1) / 2;
      P.gradient(P2.shade(leaf, 0.1), P2.shade(leaf, -0.1), 0.5);
      P.felt(0.75);
      P.layer((g) => g.fillRect(cx - box.w * 0.07, box.y0, box.w * 0.14, box.h * 0.2), "#8c694d", { lip: 0.6 });
      for (let k = 0; k < 4; k++) {
        const y0 = box.y0 + box.h * (0.14 + k * 0.2);
        const y1 = Math.min(box.y1, y0 + box.h * 0.34);
        const hw = box.w * (0.48 - k * 0.1);
        P.layer((g) => {
          g.beginPath(); g.moveTo(cx - hw, y0); g.lineTo(cx + hw, y0); g.lineTo(cx, y1); g.closePath(); g.fill();
        }, k % 2 === 0 ? leaf : P2.mix(leaf, "#d8e2b8", 0.22), { rim: 0.85, lip: 0.7, depth: 0.85 });
      }
      P.draw((g) => addPencilHatching(g, box.x0, box.y0, box.w, box.h, P2.shade(leaf, -0.35), 0.22, 18, r));
      P.innerShade(P2.shade(leaf, -0.45), { alpha: 0.22, blurPx: 8 });
    };
  }

  function paintPencilBush(P2, leaf, petal = "#fff2e6") {
    return (P) => {
      const { box, r, U } = P, cx = (box.x0 + box.x1) / 2;
      P.gradient(P2.shade(leaf, 0.12), P2.shade(leaf, -0.1), 0.45);
      P.felt(0.8);
      const innerPts = P2.shape.mound(r, { w: box.w * 0.72, h: box.h * 0.68, lobes: 5, depth: 0.12 }).map(([x, y]) => [x + cx, y + box.y0]);
      P.layer(innerPts, P2.mix(leaf, "#f4ebd0", 0.45), { rim: 0.75, lip: 0.7 });
      P.layer((g) => {
        for (let i = 0; i < 5; i++) P2.motif.flower(g, cx + (i - 2) * box.w * 0.16, box.y0 + box.h * (0.44 + r() * 0.3), U * 0.13, petal, null);
      }, petal, { lip: 0.65, depth: 0.7 });
      P.innerShade(P2.shade(leaf, -0.42), { alpha: 0.2, blurPx: 7 });
    };
  }

  // Module-level cache of transparent side-profile PNG snapshots of the 4 real 3D papercraft trains
  const _trainSpriteCache = {};

  // === PASSING JAPANESE COUNTRYSIDE 3D PAPERCRAFT TRAIN FLEET (Town Colored-Pencil Palette!) ===
  function createPapercraftTrain(THREE, P2, P3, paper, glowMeshes) {
    const trainGroup = new THREE.Group();
    const print = { pxPerUnit: 28, effects: 1 };
    const registerCarGlow = (node) => {
      node.traverse((o) => { if (o.userData?.setGlow) glowMeshes.push(o); });
    };
    const _pMatCache = new Map();
    const pMat = (color, ns = 0.22) => {
      const k = `${String(color).toLowerCase()}|${ns}`;
      let m = _pMatCache.get(k);
      if (!m) {
        m = P3.paperMaterial({ color, normalMap: paper.normalMap, normalScale: ns });
        _pMatCache.set(k, m);
      }
      return m;
    };

    // Detailed 3D bogie frames + wheels centered on z = -1.15
    const addBogies = (parent, xOff, xs, rad = 0.4, wheelCol = "#594c44", frameCol = "#4a3f38") => {
      const wheelMat = pMat(wheelCol, 0.18);
      const rimMat = pMat("#cfc4b2", 0.15);
      const frameMat = pMat(frameCol, 0.2);
      const wGeo = new THREE.CylinderGeometry(rad, rad, 2.38, 12);
      const rGeo = new THREE.CylinderGeometry(rad * 0.52, rad * 0.52, 2.44, 10);
      xs.forEach((wx) => {
        const wh = new THREE.Mesh(wGeo, wheelMat);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(xOff + wx, rad, -1.15);
        const rim = new THREE.Mesh(rGeo, rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(xOff + wx, rad, -1.15);
        parent.add(wh, rim);
      });
      // Bogie side frames (front & back pair)
      [-2.15, -0.05].forEach((bz) => {
        [-1.5, 1.5].forEach((bx) => {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.28, 0.12), frameMat);
          beam.position.set(xOff + bx, rad + 0.08, bz);
          parent.add(beam);
        });
      });
    };

    // Accordion paper coupler bellows between cars
    const addCouplers = (parent, xMids, col = "#635952") => {
      const cMat = pMat(col, 0.28);
      xMids.forEach((xm) => {
        const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.85, 1.56), cMat);
        bellows.position.set(xm, 1.55, -1.15);
        bellows.castShadow = true;
        parent.add(bellows);
      });
    };

    // Helper: P3.boxFold has an open back (front/left/right/roof only); seal train cars with a matching painted back wall so reversing direction never looks hollow!
    const makeTrainBoxCar = (opts) => {
      const car = P3.boxFold(opts);
      const backWall = P3.makeCard(P2.shape.rect(opts.w, opts.wallH), {
        paper, thickness: 0.08, edgeWidth: 0.06, back: "kraft",
        pxPerUnit: 64, effects: 1, seed: (opts.seed || 1) + 17,
        paint: opts.paints && opts.paints.front,
      });
      backWall.position.set(0, 0, -(opts.d + 0.08));
      backWall.rotation.y = Math.PI;
      car.add(backWall);
      return car;
    };

    // Rooftop AC box with printed louvers
    const makeAcUnit = (x, y, col = "#ebe3d0") => {
      const ac = makeTrainBoxCar({
        w: 1.7, d: 1.25, wallH: 0.34, roofH: 0.08, overhang: 0.04, paper, seed: 912, print,
        paints: {
          front: (P) => {
            P.fill(col); P.felt(0.5);
            P.draw((gg) => {
              gg.strokeStyle = "#7a6c5e"; gg.lineWidth = 1.6;
              for (let k = 0.2; k < 0.85; k += 0.16) {
                gg.beginPath(); gg.moveTo(P.box.x0 + P.box.w * k, P.box.y0 + 3); gg.lineTo(P.box.x0 + P.box.w * k, P.box.y1 - 3); gg.stroke();
              }
            });
          },
          gable: (P) => { P.fill(col); },
          roof: (P) => { P.fill(P2.shade(col, -0.08)); P.felt(0.6); },
        },
      });
      ac.position.set(x, y, -0.52);
      return ac;
    };

    // Glowing headlamp housing
    const addHeadlamp = (parent, x, y, dir = 1, shellCol = "#cfa354") => {
      const grp = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.28, 12), pMat(shellCol, 0.16));
      shell.rotation.z = Math.PI / 2;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.21, 12), new THREE.MeshBasicMaterial({ color: "#fff6cc" }));
      lens.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      lens.position.x = dir * 0.15;
      grp.add(shell, lens);
      grp.position.set(x, y, -1.15);
      parent.add(grp);
    };

    const variants = [];

    // 1) Enoden Retro Matcha & Cream Tram (rooftop AC units, 3D diamond pantograph, doors, couplers!)
    {
      const g = new THREE.Group();
      const makeEnodenCar = (xOff, isLoco) => {
        const car = makeTrainBoxCar({
          w: 6.35, d: 2.3, wallH: 2.35, roofH: 0.55, overhang: 0.14, paper, seed: isLoco ? 910 : 915, print,
          paints: {
            front: (P) => {
              const { box, r } = P, w = box.w, h = box.h;
              P.fill("#f5ebd6"); P.felt(0.65);
              P.layer((gg) => gg.fillRect(box.x0, box.y0, w, h * 0.45), "#6d947c", { lip: 0.7 });
              P.layer((gg) => gg.fillRect(box.x0, box.y0 + h * 0.43, w, h * 0.08), "#dfba68", { lip: 0.6 });
              P.draw((gg) => addPencilHatching(gg, box.x0, box.y0, w, h * 0.45, "#466352", 0.16, 16, r));
              // Sliding doors at ends + 3 arched passenger windows
              [0.06, 0.83].forEach((dx) => {
                const px = box.x0 + w * dx;
                P.draw((gg) => {
                  gg.fillStyle = "#5c806a"; gg.fillRect(px, box.y0 + h * 0.08, w * 0.11, h * 0.78);
                  gg.strokeStyle = "#594335"; gg.lineWidth = 1.6; gg.strokeRect(px, box.y0 + h * 0.08, w * 0.11, h * 0.78);
                });
                P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(px + w * 0.02, box.y0 + h * 0.54, w * 0.07, h * 0.25); });
              });
              for (let i = 0; i < 3; i++) {
                const wx = box.x0 + w * (0.24 + i * 0.19);
                P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(wx, box.y0 + h * 0.53, w * 0.14, h * 0.32); });
                P.draw((gg) => { gg.strokeStyle = "#594335"; gg.lineWidth = 2; gg.strokeRect(wx, box.y0 + h * 0.53, w * 0.14, h * 0.32); });
              }
            },
            gable: (P) => {
              P.fill("#f5ebd6");
              P.layer((gg) => gg.fillRect(P.box.x0, P.box.y0, P.box.w, P.box.h * 0.45), "#6d947c", { lip: 0.7 });
              P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(P.box.x0 + P.box.w * 0.24, P.box.y0 + P.box.h * 0.54, P.box.w * 0.52, P.box.h * 0.3); });
            },
            roof: (P) => { P.fill("#7c7b75"); P.felt(0.75); },
          },
        });
        car.position.set(xOff, 0.58, 0);
        registerCarGlow(car);
        g.add(car, makeAcUnit(xOff - 1.1, 3.38));
        addBogies(g, xOff, [-2.1, -0.95, 0.95, 2.1], 0.4, "#594c44", "#4a3f38");
      };
      [7.0, 0, -7.0].forEach((x, idx) => makeEnodenCar(x, idx === 0));
      addCouplers(g, [3.5, -3.5]);
      addHeadlamp(g, 10.22, 1.35, 1, "#cfa354");
      addHeadlamp(g, -10.22, 1.35, -1, "#cfa354");
      // True 3D folded diamond pantograph on lead roof
      const pantoGrp = new THREE.Group();
      const armMat = pMat("#5c5650", 0.15);
      [[-0.35, 0.42], [0.35, -0.42]].forEach(([px, rz]) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.85), armMat);
        strut.position.set(px, 0.36, 0); strut.rotation.z = rz;
        pantoGrp.add(strut);
      });
      const collector = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 1.25), pMat("#cfa354", 0.15));
      collector.position.y = 0.72;
      pantoGrp.add(collector);
      pantoGrp.position.set(7.5, 3.4, -1.15);
      g.add(pantoGrp);
      trainGroup.add(g);
      variants.push({ id: "enoden", group: g, speedMul: 1.0, hasSteam: false, steamX: 8.2, steamY: 3.3 });
    }

    // 2) Shinkansen Streamlined Ivory & Slate-Blue Bullet Train (TRUE 3D Beveled Wedge Nose on BOTH ends!)
    {
      const g = new THREE.Group();
      const noseShape = new THREE.Shape();
      noseShape.moveTo(0, 0);
      noseShape.lineTo(3.25, 0);
      noseShape.lineTo(3.25, 0.34);
      noseShape.quadraticCurveTo(2.1, 1.15, 0, 2.02);
      noseShape.closePath();
      const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
        depth: 2.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2,
      });
      noseGeo.translate(0, 0, -1.08);
      const noseBodyMat = pMat("#fcfaf2", 0.18);
      const noseStripeMat = pMat("#5d86a4", 0.16);
      const noseAccentMat = pMat("#9ab6c8", 0.14);
      const noseRoofMat = pMat("#ebe7dc", 0.18);
      const noseWindowMat = pMat("#3c4a57", 0.12);
      const carWindowGlowMat = new THREE.MeshLambertMaterial({
        color: "#3c4a57",
        emissive: new THREE.Color("#ffc45a"),
        emissiveIntensity: 0,
      });
      const carWinMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), carWindowGlowMat);
      carWinMesh.visible = false;
      carWinMesh.userData.setGlow = (v) => { carWindowGlowMat.emissiveIntensity = Math.max(0, (v - 0.35) * 0.9); };
      glowMeshes.push(carWinMesh);
      g.add(carWinMesh);

      const noseSidePiece = P2.drawnPiece((gg, ink) => {
        gg.fillStyle = ink("#5d86a4");
        P2.draw2.poly(gg, [[-1.55, 0.16], [1.45, 0.16], [1.65, 0.34], [-1.55, 0.36]]);
        gg.fillStyle = ink("#3c4a57", "print");
        P2.draw2.poly(gg, [[-1.05, 1.15], [-0.15, 1.15], [0.5, 0.78], [-1.05, 0.78]]);
      }, { w: 3.4, h: 1.5, res: 28, name: "shinkansen_side" });
      const noseSideMat = P3.makeCard(noseSidePiece[0], { paint: noseSidePiece[1], paper, thickness: 0.06, ink: "#594335", pxPerUnit: 26, seed: 924, back: "mirror" }).material;

      const makeShinkansenCar = (xOff, noseDir = 0) => {
        const hasNose = noseDir !== 0;
        const carW = hasNose ? 5.6 : 6.45;
        const carX = hasNose ? xOff - noseDir * 0.5 : xOff;
        // True 3D pure-white Shinkansen body matching the nose cone color (#fcfaf2) seamlessly on all sides
        const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(carW, 2.08, 2.24), noseBodyMat);
        bodyMesh.position.set(carX, 0.54 + 1.04, -1.12);
        bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
        const stripeLow = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.02, 0.32, 2.28), noseStripeMat);
        stripeLow.position.set(carX, 0.54 + 0.36, -1.12);
        const stripeMid = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.02, 0.10, 2.28), noseAccentMat);
        stripeMid.position.set(carX, 0.54 + 0.62, -1.12);
        const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.06, 0.34, 2.08), noseRoofMat);
        roofMesh.position.set(carX, 0.54 + 2.08 + 0.15, -1.12);
        roofMesh.castShadow = true; roofMesh.receiveShadow = true;
        g.add(bodyMesh, stripeLow, stripeMid, roofMesh);
        for (let i = 0; i < 6; i++) {
          const wx = carX - carW * 0.40 + i * (carW * 0.16);
          [-1.13, 1.13].forEach((wzOff) => {
            const win = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.11, 0.46, 0.04), carWindowGlowMat);
            win.position.set(wx, 0.54 + 1.38, -1.12 + wzOff);
            g.add(win);
          });
        }
        if (hasNose) {
          const noseGrp = new THREE.Group();
          const wedge = new THREE.Mesh(noseGeo, noseBodyMat);
          wedge.castShadow = true; wedge.receiveShadow = true;
          const belt = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.22, 2.3), noseStripeMat);
          belt.position.set(1.35, 0.34, 0);
          const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.75), noseWindowMat);
          cabGlass.position.set(1.05, 1.25, 0); cabGlass.rotation.z = -0.54;
          noseGrp.add(wedge, belt, cabGlass);
          [-1.12, 1.12].forEach((sz) => {
            const sideDeco = P3.makeCard(noseSidePiece[0], { paper, thickness: 0.06, materials: noseSideMat });
            sideDeco.position.set(1.55, 0.2, sz);
            noseGrp.add(sideDeco);
          });
          // Twin recessed headlights on nose tip
          [-0.55, 0.55].forEach((hz) => {
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.36), new THREE.MeshBasicMaterial({ color: "#fff6cc" }));
            hl.position.set(3.05, 0.36, hz);
            noseGrp.add(hl);
          });
          noseGrp.scale.x = noseDir;
          noseGrp.position.set(xOff + noseDir * 2.28, 0.54, -1.12);
          g.add(noseGrp);
        } else {
          g.add(makeAcUnit(xOff, 2.98, "#e6dfd0"));
        }
        addBogies(g, xOff, [-2.0, -0.9, 0.9, 2.0], 0.35, "#4c4844", "#5c5752");
      };
      makeShinkansenCar(7.0, 1);
      makeShinkansenCar(0, 0);
      makeShinkansenCar(-7.0, -1);
      addCouplers(g, [3.5, -3.5], "#7a756f");
      trainGroup.add(g);
      variants.push({ id: "shinkansen", group: g, speedMul: 1.4, hasSteam: false, steamX: 8.2, steamY: 3.3 });
    }

    // 3) Vintage Charcoal, Copper & Terracotta Steam Locomotive (faceted paper boiler, brass bands, cowcatcher bars, side rods, coal pile!)
    {
      const g = new THREE.Group();
      const boilerMat = pMat("#443e3a", 0.25);
      const smokeBoxMat = pMat("#332e2b", 0.25);
      const brassMat = pMat("#cfa354", 0.18);
      const brickMat = pMat("#b85c4e", 0.22);
      // Faceted 12-sided paper-craft boiler cylinder + brass boiler rings
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 4.15, 12), boilerMat);
      boiler.rotation.z = Math.PI / 2;
      boiler.position.set(7.6, 1.68, -1.15);
      boiler.castShadow = true;
      [6.4, 7.6, 8.8].forEach((bx) => {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.14, 12), brassMat);
        ring.rotation.z = Math.PI / 2;
        ring.position.set(bx, 1.68, -1.15);
        g.add(ring);
      });
      const smokeDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.22, 12), smokeBoxMat);
      smokeDoor.rotation.z = Math.PI / 2;
      smokeDoor.position.set(9.72, 1.68, -1.15);
      // Steam dome + sand dome + stepped smokestack
      const steamDome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), brassMat);
      steamDome.position.set(7.1, 2.55, -1.15);
      const stackBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.5, 10), smokeBoxMat);
      stackBase.position.set(8.85, 2.75, -1.15);
      const stackTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.9, 10), smokeBoxMat);
      stackTop.position.set(8.85, 3.35, -1.15); stackTop.castShadow = true;
      const stackRim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.16, 10), brassMat);
      stackRim.position.set(8.85, 3.82, -1.15);
      // Slatted terracotta cowcatcher at front
      const cowPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 1.9), brickMat);
      cowPlate.position.set(9.9, 0.42, -1.15); cowPlate.rotation.z = -0.35;
      g.add(cowPlate);
      [-0.65, -0.32, 0, 0.32, 0.65].forEach((cz) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), brassMat);
        bar.position.set(9.95, 0.68, -1.15 + cz); bar.rotation.z = -0.42;
        g.add(bar);
      });
      // Running boards + side connecting rods
      [-0.1, -2.2].forEach((rz) => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.22), brickMat);
        board.position.set(7.5, 1.05, rz);
        const rod = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.1), brassMat);
        rod.position.set(7.0, 0.52, rz);
        g.add(board, rod);
      });
      const cab = makeTrainBoxCar({
        w: 2.35, d: 2.28, wallH: 2.58, roofH: 0.45, overhang: 0.2, paper, seed: 930, print,
        paints: {
          front: (P) => {
            P.fill("#443e3a"); P.felt(0.65);
            P.layer((gg) => gg.fillRect(P.box.x0, P.box.y0 + P.box.h * 0.28, P.box.w, P.box.h * 0.1), "#cfa354", { lip: 0.5 });
            P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(P.box.x0 + P.box.w * 0.24, P.box.y0 + P.box.h * 0.48, P.box.w * 0.52, P.box.h * 0.34); });
          },
          gable: (P) => { P.fill("#443e3a"); },
          roof: (P) => { P.fill("#b85c4e"); P.felt(0.7); },
        },
      });
      cab.position.set(4.9, 0.6, 0);
      registerCarGlow(cab);
      g.add(boiler, smokeDoor, steamDome, stackBase, stackTop, stackRim, cab);
      addHeadlamp(g, 9.85, 2.48, 1, "#cfa354");
      addBogies(g, 7.0, [-1.8, -0.4, 1.1, 2.3], 0.5, "#b85c4e", "#443e3a");

      // Middle Coal Tender with 3D mounded coal chunks (x = 0)
      const tender = makeTrainBoxCar({
        w: 5.4, d: 2.15, wallH: 1.55, roofH: 0.1, overhang: 0.06, paper, seed: 932, print,
        paints: {
          front: (P) => {
            P.fill("#3d3834"); P.felt(0.65);
            P.layer((gg) => gg.fillRect(P.box.x0, P.box.y0 + P.box.h * 0.65, P.box.w, P.box.h * 0.12), "#cfa354", { lip: 0.5 });
          },
          gable: (P) => { P.fill("#3d3834"); },
          roof: (P) => { P.fill("#2a2623"); P.felt(0.9); },
        },
      });
      tender.position.set(0, 0.52, 0);
      g.add(tender);
      const coalMat = pMat("#2c2826", 0.35);
      [[-1.3, 0.45], [-0.4, 0.62], [0.5, 0.58], [1.4, 0.42]].forEach(([cx, ch]) => {
        const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(ch, 0), coalMat);
        lump.position.set(cx, 2.25, -1.15 + (cx % 0.3));
        g.add(lump);
      });
      addBogies(g, 0, [-1.7, -0.6, 0.6, 1.7], 0.4, "#594c44", "#3d3834");

      // Rear Terracotta Heritage Passenger Coach (x = -7.0)
      const coach = makeTrainBoxCar({
        w: 6.35, d: 2.3, wallH: 2.35, roofH: 0.55, overhang: 0.16, paper, seed: 934, print,
        paints: {
          front: (P) => {
            const { box } = P, w = box.w, h = box.h;
            P.fill("#a85249"); P.felt(0.65);
            P.layer((gg) => gg.fillRect(box.x0, box.y0 + h * 0.42, w, h * 0.08), "#cfa354", { lip: 0.5 });
            for (let i = 0; i < 4; i++) {
              const wx = box.x0 + w * (0.1 + i * 0.215);
              P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(wx, box.y0 + h * 0.54, w * 0.15, h * 0.32); });
              P.draw((gg) => { gg.strokeStyle = "#594335"; gg.lineWidth = 2; gg.strokeRect(wx, box.y0 + h * 0.54, w * 0.15, h * 0.32); });
            }
          },
          gable: (P) => { P.fill("#a85249"); },
          roof: (P) => { P.fill("#dcd0ba"); P.felt(0.75); },
        },
      });
      coach.position.set(-7.0, 0.55, 0);
      registerCarGlow(coach);
      g.add(coach);
      // Rooftop brass ventilators
      [-8.4, -7.0, -5.6].forEach((vx) => {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 8), brassMat);
        vent.position.set(vx, 3.45, -1.15);
        g.add(vent);
      });
      addBogies(g, -7.0, [-2.1, -0.9, 0.9, 2.1], 0.42, "#594c44", "#4a3f38");
      addCouplers(g, [3.3, -3.4], "#443e3a");

      trainGroup.add(g);
      variants.push({ id: "steam", group: g, speedMul: 0.88, hasSteam: true, steamX: 8.85, steamY: 4.05 });
    }

    // 4) Warm Persimmon Freight & Sakura Panoramic Express (stepped diesel loco + timber & container flatbed + skylight scenic coach!)
    {
      const g = new THREE.Group();
      // Stepped Persimmon Diesel Loco (low nose hood + high cab!)
      const hood = makeTrainBoxCar({
        w: 3.1, d: 1.95, wallH: 1.65, roofH: 0.22, overhang: 0.05, paper, seed: 938, print,
        paints: {
          front: (P) => {
            P.fill("#d67a4e"); P.felt(0.6);
            P.layer((gg) => gg.fillRect(P.box.x0, P.box.y0 + P.box.h * 0.2, P.box.w, P.box.h * 0.16), "#dfb45c", { lip: 0.5 });
            P.draw((gg) => {
              gg.strokeStyle = "#594335"; gg.lineWidth = 1.6;
              for (let lx = 0.22; lx < 0.82; lx += 0.15) {
                gg.beginPath(); gg.moveTo(P.box.x0 + P.box.w * lx, P.box.y0 + P.box.h * 0.45); gg.lineTo(P.box.x0 + P.box.w * lx, P.box.y0 + P.box.h * 0.84); gg.stroke();
              }
            });
          },
          gable: (P) => { P.fill("#d67a4e"); P.layer((gg) => gg.fillRect(P.box.x0, P.box.y0 + P.box.h * 0.2, P.box.w, P.box.h * 0.18), "#dfb45c", { lip: 0.5 }); },
          roof: (P) => { P.fill("#68635d"); P.felt(0.7); },
        },
      });
      hood.position.set(8.2, 0.56, -0.15);
      const dieselCab = makeTrainBoxCar({
        w: 2.6, d: 2.25, wallH: 2.45, roofH: 0.4, overhang: 0.1, paper, seed: 940, print,
        paints: {
          front: (P) => {
            P.fill("#d67a4e"); P.felt(0.6);
            P.layer((gg) => gg.fillRect(P.box.x0, P.box.y0 + P.box.h * 0.18, P.box.w, P.box.h * 0.14), "#dfb45c", { lip: 0.5 });
            P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(P.box.x0 + P.box.w * 0.22, P.box.y0 + P.box.h * 0.52, P.box.w * 0.56, P.box.h * 0.3); });
          },
          gable: (P) => {
            P.fill("#d67a4e");
            P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(P.box.x0 + P.box.w * 0.24, P.box.y0 + P.box.h * 0.55, P.box.w * 0.52, P.box.h * 0.28); });
          },
          roof: (P) => { P.fill("#68635d"); },
        },
      });
      dieselCab.position.set(5.45, 0.56, 0);
      registerCarGlow(dieselCab);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.52, 8), pMat("#59534d", 0.2));
      exhaust.position.set(8.2, 2.55, -1.15);
      g.add(hood, dieselCab, exhaust);
      addHeadlamp(g, 9.8, 1.45, 1, "#dfb45c");
      addBogies(g, 7.0, [-2.0, -0.8, 0.8, 2.0], 0.42, "#594c44", "#4a3f38");

      // Flatbed + Corrugated Sage Cargo Container + Village Timber Logs (x = 0)
      const flatDeck = makeTrainBoxCar({
        w: 6.2, d: 2.25, wallH: 0.38, roofH: 0.04, overhang: 0.02, paper, seed: 942, print,
        paints: {
          front: (P) => { P.fill("#8c6d52"); P.felt(0.75); },
          gable: (P) => { P.fill("#8c6d52"); },
          roof: (P) => { P.fill("#b8956a"); P.felt(0.7); },
        },
      });
      flatDeck.position.set(0, 0.54, 0);
      const container = makeTrainBoxCar({
        w: 2.75, d: 1.95, wallH: 1.5, roofH: 0.08, overhang: 0.02, paper, seed: 943, print,
        paints: {
          front: (P) => {
            P.fill("#729b86"); P.felt(0.6);
            P.draw((gg) => {
              gg.strokeStyle = "#4d705e"; gg.lineWidth = 1.6;
              for (let rx = 0.14; rx < 0.88; rx += 0.12) {
                gg.beginPath(); gg.moveTo(P.box.x0 + P.box.w * rx, P.box.y0 + 3); gg.lineTo(P.box.x0 + P.box.w * rx, P.box.y1 - 3); gg.stroke();
              }
            });
          },
          gable: (P) => { P.fill("#668d79"); },
          roof: (P) => { P.fill("#84ab96"); P.felt(0.6); },
        },
      });
      container.position.set(-1.35, 0.94, -0.15);
      g.add(flatDeck, container);
      // Stacked village timber logs tied cleanly on right half of flatbed
      const logWoodMat = pMat("#9c724e", 0.28);
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        for (let cIdx = 0; cIdx < 3 - rIdx; cIdx++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.35, 8), logWoodMat);
          log.rotation.z = Math.PI / 2;
          log.position.set(1.5, 1.18 + rIdx * 0.42, -1.15 + (cIdx - (2 - rIdx) / 2) * 0.5);
          log.castShadow = true;
          g.add(log);
        }
      }
      addBogies(g, 0, [-2.0, -0.9, 0.9, 2.0], 0.4, "#594c44", "#4a3f38");

      // Misty Sky-Blue & Sakura Panoramic Observation Coach (with glowing skylight!)
      const scenic = makeTrainBoxCar({
        w: 6.35, d: 2.3, wallH: 2.38, roofH: 0.52, overhang: 0.12, paper, seed: 945, print,
        paints: {
          front: (P) => {
            const { box } = P, w = box.w, h = box.h;
            P.fill("#f5efe2"); P.felt(0.55);
            P.layer((gg) => gg.fillRect(box.x0, box.y0, w, h * 0.38), "#789eb3", { lip: 0.6 });
            P.layer((gg) => gg.fillRect(box.x0, box.y0 + h * 0.36, w, h * 0.08), "#e6a4b0", { lip: 0.5 });
            for (let i = 0; i < 3; i++) {
              const wx = box.x0 + w * (0.09 + i * 0.29);
              P.glow((gg) => { gg.fillStyle = "#ffeeb8"; gg.fillRect(wx, box.y0 + h * 0.5, w * 0.22, h * 0.36); });
              P.draw((gg) => { gg.strokeStyle = "#594335"; gg.lineWidth = 2; gg.strokeRect(wx, box.y0 + h * 0.5, w * 0.22, h * 0.36); });
            }
          },
          gable: (P) => { P.fill("#f5efe2"); },
          roof: (P) => {
            P.fill("#98b7c7"); P.felt(0.55);
            P.glow((gg) => { gg.fillStyle = "#fff4cc"; gg.fillRect(P.box.x0 + P.box.w * 0.18, P.box.y0 + P.box.h * 0.24, P.box.w * 0.64, P.box.h * 0.52); });
          },
        },
      });
      scenic.position.set(-7.0, 0.55, 0);
      registerCarGlow(scenic);
      g.add(scenic);
      addBogies(g, -7.0, [-2.0, -0.8, 0.8, 2.0], 0.42, "#594c44", "#4a3f38");
      addCouplers(g, [3.4, -3.4], "#594c44");

      trainGroup.add(g);
      variants.push({ id: "freight", group: g, speedMul: 0.96, hasSteam: true, steamX: 8.2, steamY: 2.9 });
    }

    let activeIdx = Math.floor(Math.random() * variants.length);
    const setVariant = (nextIdx = null) => {
      activeIdx = nextIdx === null ? (activeIdx + 1) % variants.length : ((nextIdx % variants.length) + variants.length) % variants.length;
      variants.forEach((v, i) => { v.group.visible = (i === activeIdx); });
      return variants[activeIdx];
    };
    setVariant(activeIdx);

    // Cute puffing white paper steam clouds above locomotive
    const steamPuffs = [];
    const puffMat = pMat("#faf5ea", 0.2);
    for (let i = 0; i < 5; i++) {
      const sf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), puffMat);
      sf.castShadow = false;
      sf.userData.phase = i * 0.2;
      trainGroup.add(sf);
      steamPuffs.push(sf);
    }

    return { group: trainGroup, steamPuffs, setVariant, getVariant: () => variants[activeIdx], variants };
  }

  // === JAPANESE HAND-PAINTED WATERCOLOR LAYERED 3D PAPER DOLL ===
  function createDieCutPaperDoll(THREE, P2, P3, paper, item, idx, sharedCache, wcAtlases) {
    const occ = getOccupationFor(item, idx);
    const rankTier = getRankTier(item.nobilityTitle);
    const isChamp = Boolean(item.isChampion);
    const appr = resolveDollAppearance(item, idx, occ, rankTier);
    const seed = appr.seed;

    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    let meRing = null;
    if (item.isMe) {
      meRing = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.28, 24),
        new THREE.MeshBasicMaterial({
          color: "#3d9480", side: THREE.DoubleSide, transparent: true, opacity: 0.85,
          polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
        })
      );
      meRing.rotation.x = -Math.PI / 2; meRing.position.y = 0.12;
      meRing.userData.isDecor = true;
      root.add(meRing);
    }

    // Dynamic time-of-day grounded cast shadow + soft contact shadow (shared texture & material across all dolls!)
    if (!sharedCache.dollShadowMat) {
      const sc = document.createElement("canvas");
      sc.width = 128; sc.height = 128;
      const sctx = sc.getContext("2d");
      const sg = sctx.createRadialGradient(64, 64, 14, 64, 64, 58);
      sg.addColorStop(0, "rgba(255,255,255,0.96)");
      sg.addColorStop(0.58, "rgba(255,255,255,0.72)");
      sg.addColorStop(0.84, "rgba(255,255,255,0.22)");
      sg.addColorStop(1, "rgba(255,255,255,0)");
      sctx.fillStyle = sg;
      sctx.fillRect(0, 0, 128, 128);
      const stex = new THREE.CanvasTexture(sc);
      stex.needsUpdate = true;
      sharedCache.dollShadowMat = new THREE.MeshBasicMaterial({
        map: stex,
        color: new THREE.Color("#4f382b"),
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      sharedCache.dollContactMat = new THREE.MeshBasicMaterial({
        map: stex,
        color: new THREE.Color("#3b291f"),
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
      const castGeo = new THREE.PlaneGeometry(1.55, 3.15);
      castGeo.translate(0, 1.38, 0); // local +Y -> rotated -PI/2 around X -> extends cleanly along -Z from feet!
      sharedCache.dollCastShadowGeo = castGeo;
      sharedCache.dollContactShadowGeo = new THREE.PlaneGeometry(1.48, 0.78);
    }
    const shadowPivot = new THREE.Group();
    shadowPivot.position.y = 0.08;
    const shadowMesh = new THREE.Mesh(sharedCache.dollCastShadowGeo, sharedCache.dollShadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.userData.isDecor = true;
    shadowPivot.add(shadowMesh);
    const contactShadow = new THREE.Mesh(sharedCache.dollContactShadowGeo, sharedCache.dollContactMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.01;
    contactShadow.userData.isDecor = true;
    shadowPivot.add(contactShadow);
    root.add(shadowPivot);

    // Shared GPU texture atlases (10 materials TOTAL for all 28 dolls — ZERO offscreen 2D canvases!)
    if (!sharedCache.mats) sharedCache.mats = {};
    if (!sharedCache.geos) sharedCache.geos = {};
    const getSharedAtlasMat = (atlasKey) => {
      if (sharedCache.mats[atlasKey]) return sharedCache.mats[atlasKey];
      const img = wcAtlases?.[atlasKey];
      const validImg = (img && img.naturalWidth > 0) ? img : null;
      const tex = new THREE.Texture(validImg || document.createElement("canvas"));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = sharedCache.maxAniso || 8;
      if (validImg) tex.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        alphaTest: 0.48,
        transparent: false,
        side: THREE.DoubleSide,
        toneMapped: true,
      });
      // Always apply watercolor saturation/contrast boost using pow-free math (100% safe on iPad Metal & Chromebook!).
      // Keep Three.js native #include <map_fragment> intact in direct mode; only write alpha=0.25 when PaperPost is active!
      const writePostAlpha = !sharedCache.skipPostAlphaTag;
      mat.userData.atlasKey = atlasKey;
      mat.userData.writePostAlpha = writePostAlpha;
      mat.onBeforeCompile = (shader) => {
        const mapStep = writePostAlpha
          ? `#ifdef USE_MAP
              vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.5 );
              diffuseColor *= sampledDiffuseColor;
            #endif`
          : `#include <map_fragment>`;
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          `${mapStep}
          vec3 _wc = clamp( diffuseColor.rgb, 0.0, 1.0 );
          float _wl = dot( _wc, vec3( 0.2126, 0.7152, 0.0722 ) );
          _wc = clamp( mix( vec3( _wl ), _wc, 1.28 ), 0.0, 1.0 );
          _wc = _wc * mix( vec3( 1.0 ), _wc, 0.22 ) * 0.70;
          diffuseColor.rgb = _wc;`
        );
        if (writePostAlpha) {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <dithering_fragment>",
            `#include <dithering_fragment>
            gl_FragColor.a = 0.25;`
          );
        }
      };
      mat.customProgramCacheKey = () => writePostAlpha
        ? "papercraft-doll-unlit-sharp-v6"
        : "papercraft-doll-unlit-vivid-v3";
      sharedCache.mats[atlasKey] = mat;
      return mat;
    };

    const getAtlasPlaneGeo = (atlasKey, cellIdx, w, h, half = "full") => {
      const gk = `${atlasKey}_${cellIdx}_${half}_${w.toFixed(3)}_${h.toFixed(3)}`;
      if (sharedCache.geos[gk]) return sharedCache.geos[gk];
      const cols = atlasKey === "neck" ? 1 : (atlasKey === "hands" ? 2 : 4);
      const rows = (atlasKey === "neck" || atlasKey === "hands") ? 1 : 4;
      const row = Math.floor(cellIdx / cols);
      const col = cellIdx % cols;
      const padX = 0.0018, padY = 0.0018;
      const u0 = (col + (half === "right" ? 0.5 : 0)) / cols + padX;
      const u1 = (col + (half === "left" ? 0.5 : 1)) / cols - padX;
      const v1 = 1 - row / rows - padY;
      const v0 = 1 - (row + 1) / rows + padY;
      const geo = new THREE.PlaneGeometry(w, h);
      const uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) {
        uv.setXY(k, uv.getX(k) < 0.5 ? u0 : u1, uv.getY(k) > 0.5 ? v1 : v0);
      }
      uv.needsUpdate = true;
      sharedCache.geos[gk] = geo;
      return geo;
    };

    const makeSpriteMesh = (atlasKey, cellIdx, w, h, opts = {}) => {
      const mat = getSharedAtlasMat(atlasKey);
      const geo = getAtlasPlaneGeo(atlasKey, cellIdx, w, h, opts.half || "full");
      const m = new THREE.Mesh(geo, mat);
      m.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
      if (opts.rz) m.rotation.z = opts.rz;
      // 標準／流暢檔關閉角色即時 shadow-map 投影省 draw calls；高畫質檔全開！
      m.castShadow = Boolean(sharedCache.dollCastShadow);
      m.receiveShadow = false; // prevents thin stacked hair/hat planes from casting dark self-shadow stripes onto the face!
      (opts.parent || body).add(m);
      return m;
    };

    const L = computeDollLayout(appr);
    const { zMap } = getDollLayerZMap(appr.layerOrder, Boolean(L.back?.isFront));

    // 1. Back Accessory / Cape / Wings / Backpack (or Front Scarf!)
    let capeCard = null;
    if (L.back) {
      const backZ = zMap.back;
      const isBehindOutfit = backZ < zMap.outfit;
      if (L.back.isFront || !isBehindOutfit) {
        makeSpriteMesh(appr.backAtlas, appr.backCell, L.back.w, L.back.h, { x: L.back.x, y: L.back.y, z: backZ });
      } else {
        capeCard = new THREE.Group();
        capeCard.position.set(0, 2.38, backZ - 0.04);
        capeCard.rotation.x = 0.14;
        body.add(capeCard);
        makeSpriteMesh(appr.backAtlas, appr.backCell, L.back.w, L.back.h, { x: L.back.x, y: L.back.y - 2.38, z: 0, parent: capeCard });
      }
    }

    // 2. Articulated Split Left & Right Watercolor Legs (anchored by opaque sole & waist!)
    const legHalfW = L.leg.w * 0.5;
    const hipY = 1.34;
    const leftHip = new THREE.Group();
    leftHip.position.set(L.leg.x - legHalfW * 0.5, hipY, zMap.legs);
    body.add(leftHip);
    makeSpriteMesh(appr.legsAtlas, appr.legsCell, legHalfW, L.leg.h, { half: "left", y: L.leg.y - hipY, parent: leftHip });

    const rightHip = new THREE.Group();
    rightHip.position.set(L.leg.x + legHalfW * 0.5, hipY, zMap.legs);
    body.add(rightHip);
    makeSpriteMesh(appr.legsAtlas, appr.legsCell, legHalfW, L.leg.h, { half: "right", y: L.leg.y - hipY, parent: rightHip });

    // 3. Complete Intact Watercolor Outfit + Connected Watercolor Neck
    makeSpriteMesh(appr.outfitAtlas, appr.outfitCell, L.out.w, L.out.h, { x: L.out.x, y: L.out.y, z: zMap.outfit });
    makeSpriteMesh("neck", 0, L.neck.w, L.neck.h, { x: L.neck.x, y: L.neck.y, z: zMap.neck });

    // 4. Real Watercolor Hands + Swinging Arms pivoted right inside each outfit's EXACT opaque cuffs!
    const leftArm = new THREE.Group();
    leftArm.position.set(L.lCuff.x, L.lCuff.y, zMap.hands);
    body.add(leftArm);
    makeSpriteMesh("hands", L.hand.type, L.hand.w, L.hand.h, {
      half: "left", y: L.hand.lY - L.lCuff.y, z: 0, parent: leftArm,
    });

    const rightArm = new THREE.Group();
    rightArm.position.set(L.rCuff.x, L.rCuff.y, zMap.hands);
    body.add(rightArm);
    makeSpriteMesh("hands", L.hand.type, L.hand.w, L.hand.h, {
      half: "right", y: L.hand.rY - L.rCuff.y, z: 0, parent: rightArm,
    });

    // Handheld prop's ACTUAL opaque grip pixel pinned directly onto the right hand's opaque palm!
    const jobProp = makeSpriteMesh(appr.propAtlas, appr.propCell, L.prop.w, L.prop.h, {
      x: L.prop.x - L.rCuff.x, y: L.prop.y - L.rCuff.y, z: zMap.prop - zMap.hands, parent: rightArm,
    });

    // 5. Layered Watercolor Head: world z of every head layer matches zMap identically to 2D Wardrobe Preview!
    const headZ = zMap.face;
    const headGroup = new THREE.Group();
    headGroup.position.set(0, L.face.y, headZ);
    body.add(headGroup);

    if (L.hair && appr.hairCell >= 0) {
      makeSpriteMesh(appr.hairBackAtlas, appr.hairCell, L.hair.w, L.hair.h, { x: L.hair.x, y: L.hair.y - L.face.y, z: zMap.hairs_back - headZ, parent: headGroup });
    }
    makeSpriteMesh(appr.faceAtlas, appr.faceCell, L.face.w, L.face.h, { x: L.face.x, y: 0, z: 0, parent: headGroup });
    if (L.hair && appr.hairCell >= 0) {
      makeSpriteMesh(appr.hairFrontAtlas, appr.hairCell, L.hair.w, L.hair.h, { x: L.hair.x, y: L.hair.y - L.face.y, z: zMap.hair - headZ, parent: headGroup });
    }

    if (L.hat) {
      makeSpriteMesh(appr.hatAtlas, appr.hatCell, L.hat.w, L.hat.h, { x: L.hat.x, y: L.hat.y - L.face.y, z: zMap.hat - headZ, parent: headGroup });
    }

    const dollScale = isChamp
      ? 1.15
      : (rankTier === 1 ? 1.04 : (rankTier === 2 ? 1.0 : Math.max(0.88, Math.min(0.96, 0.87 + (item.scoreRatio || 0) * 0.1))));
    root.scale.setScalar(dollScale);
    root.traverse((obj) => { if (obj.isMesh && !obj.userData.isDecor) obj.userData.dollIndex = idx; });

    return {
      root, bodyPivot: body, headGroup,
      leftArm, rightArm,
      leftHandLocalY: L.hand.lY - L.lCuff.y,
      leftFoot: leftHip, rightFoot: rightHip,
      capeMesh: capeCard, meRing, jobProp, shadowPivot, shadowMesh, contactShadow, dollScale,
      headWorldOffset: (L.topY + 0.45) * dollScale,
      item, idx, seed, occ, rankTier,
      resolvedConfig: appr.resolvedConfig,
      autoPropAtlas: appr.autoPropAtlas,
      autoPropCell: appr.autoPropCell,
      currentJobText: `${occ.name}・${occ.tasks[seed % occ.tasks.length]}`,
      isSlacking: false,
      emoteType: null,
      emoteTimer: 0,
      bubbleTimer: 0,
    };
  }

  let _activeInstance = null;

  async function mountPapercraftMiiPlaza(containerEl, items, opts = {}) {
    if (!containerEl) return null;
    if (_activeInstance) {
      _activeInstance.dispose();
      _activeInstance = null;
    }

    const myIndex = items.findIndex((it) => it.isMe);
    const isGameMode = Boolean(opts.gameMode);
    let gameMoveX = 0;
    let gameMoveZ = 0;
    let gameMoveActive = false;
    let gameCameraFollow = isGameMode;
    let gamePlayerSpeed = Number(opts.playerSpeed) > 0 ? Number(opts.playerSpeed) : 8.2;
    let gameMoveLock = false;
    const setPlayerMoveInput = (mx, mz) => {
      const lx = Number(mx) || 0;
      const lz = Number(mz) || 0;
      const len = Math.hypot(lx, lz);
      if (len > 0.01 && !gameMoveLock) {
        gameMoveX = lx / Math.max(1, len);
        gameMoveZ = lz / Math.max(1, len);
        gameMoveActive = true;
        if (activeWorldView === "plaza") gameCameraFollow = true;
      } else {
        gameMoveX = 0;
        gameMoveZ = 0;
        gameMoveActive = false;
      }
    };
    const setPlayerMoveLock = (locked) => {
      gameMoveLock = Boolean(locked);
      if (gameMoveLock) {
        gameMoveX = 0;
        gameMoveZ = 0;
        gameMoveActive = false;
      }
    };
    const myTier = myIndex >= 0 ? getRankTier(items[myIndex].nobilityTitle) : 99;
    const mySubordinates = myIndex >= 0
      ? items.filter((it) => getRankTier(it.nobilityTitle) > myTier).length
      : 0;

    const isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
    const hintText = isTouch
      ? '<span class="plaza-hud-seg">☝️ 拖曳居民換位／拖地面平移</span><span class="plaza-hud-seg">🤏 雙指縮放・點居民互動</span>'
      : '<span class="plaza-hud-seg">🖱️ 左鍵拖曳居民換位・右鍵轉向</span><span class="plaza-hud-seg">拖曳地面平移・滾輪縮放</span>';

    containerEl.innerHTML = `
      <div class="plaza-stage" aria-label="3D 日式色鉛筆手作紙雕山谷小鎮">
        <canvas class="plaza-canvas"></canvas>
        <div class="plaza-labels-layer"></div>
        <div class="plaza-editor-dock" id="plazaEditorDock" aria-label="小鎮場景編輯工具列">
          <div class="plaza-editor-sel" id="plazaEditorSel">
            <span id="plazaEditorSelText">👆 點兩下物件選取加框<br>選中後可拖曳移動／旋轉／刪除</span>
            <div class="plaza-editor-sel-actions">
              <button type="button" class="plaza-ed-btn" id="plazaEdHideDollsBtn" title="隱藏或顯示全部角色">👁️</button>
              <button type="button" class="plaza-ed-btn" id="plazaEdScaleDownBtn" style="display:none;" title="縮小物件">－</button>
              <button type="button" class="plaza-ed-btn" id="plazaEdScaleUpBtn" style="display:none;" title="放大物件">＋</button>
              <button type="button" class="plaza-ed-btn is-primary" id="plazaEdScSaveBtn" style="display:none;" title="將目前分鎮的週遭景物存為全站預設">📌 存預設</button>
              <button type="button" class="plaza-ed-btn" id="plazaEdScResetBtn" style="display:none;" title="還原這個分鎮的預設週遭景物">↺ 還原</button>
              <button type="button" class="plaza-ed-btn" id="plazaEdDistUpgradeBtn" style="display:none;" title="升星強化建築">⭐ 升星</button>
              <button type="button" class="plaza-ed-btn" id="plazaEdDistRelocateBtn" style="display:none;" title="搬遷到其他空地">🚜 搬遷</button>
              <button type="button" class="plaza-ed-btn" id="plazaEdRotateBtn" style="display:none;">↻ 旋轉</button>
              <button type="button" class="plaza-ed-btn is-danger" id="plazaEdDistDemolishBtn" style="display:none;" title="拆除並退還 50% 原料">🧱 拆除</button>
              <button type="button" class="plaza-ed-btn is-danger" id="plazaEdDeleteBtn" style="display:none;">🗑️ 刪除</button>
              <button type="button" class="plaza-ed-btn" id="plazaEdCollapseBtn" title="收合或展開物件選單">▲ 收合</button>
              <button type="button" class="plaza-ed-btn" id="plazaEdResetBtn" style="${opts.gameMode ? "display:none;" : ""}" title="還原為預設小鎮佈置">↺ 預設</button>
              <button type="button" class="plaza-ed-btn is-danger" id="plazaEdClearBtn" title="清空目前廣場所有物件">🧹 清空</button>
              <button type="button" class="plaza-ed-btn plaza-ed-close-x" id="plazaEdCloseBtn" title="關閉佈置">✕</button>
            </div>
          </div>
          <div class="plaza-ed-dist-insp" id="plazaEdDistInsp" style="display:none;"></div>
          <div class="plaza-ed-tabs" id="plazaEditorTabs"></div>
          <div class="plaza-editor-palette" id="plazaEditorPalette"></div>
          <div class="plaza-ed-dist-meta" id="plazaEdDistMeta" style="display:none;"></div>
          <div id="plazaEdTypingFb" class="plaza-ed-typing-fb" style="min-height:0;"></div>
        </div>
        <div class="plaza-hud-bar">
          <div class="plaza-hud-left">
            <span class="plaza-hud-hint">${hintText}</span>
            <button type="button" class="plaza-theater-btn" id="plazaTheaterSfxBtn" style="display:none;" title="開啟或關閉紙雕劇場音效（預設靜音）">🔇</button>
          </div>
        </div>
        <div class="plaza-loading-pill">✏️ 正在繪製日式色鉛筆紙雕山谷小鎮…</div>
      </div>
    `;

    const stageEl = containerEl.querySelector(".plaza-stage");
    const canvas = containerEl.querySelector(".plaza-canvas");
    const labelsLayer = containerEl.querySelector(".plaza-labels-layer");
    const nightCanvas = document.createElement("canvas");
    nightCanvas.className = "plaza-night-vision-canvas";
    nightCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;display:none;";
    if (labelsLayer && labelsLayer.parentNode) {
      labelsLayer.parentNode.insertBefore(nightCanvas, labelsLayer);
    } else if (stageEl) {
      stageEl.appendChild(nightCanvas);
    }
    const nightCtx = nightCanvas.getContext("2d");
    let currentNightAmt = 0;
    let playerGuideUfo = null; // { phase: "active" | "out", secLeft, t, ufoGroup, beam, ufoWrapEl, ufoMsgEl, exitX, exitZ, dir }
    let lastDarkGagAt = 0;
    const DARK_NIGHT_QUIPS = [
      "🌙 好黑喔…我現在是北宋陸佃在映月讀書嗎？",
      "🌙 沒裝燈耶！難道要學南齊江泌爬屋頂追月亮？",
      "🌙 伸手不見五指，快買街燈或吊燈架啦！",
      "🌙 連螢火蟲都迷路了…還是花錢請外星人照路吧！",
    ];
    const LAMP_LIGHT_RADII = { hangLantern: 13.5, lamp: 23.0 };
    const ctrlRoot = opts.controlsRoot || containerEl;
    const resetBtn = ctrlRoot.querySelector("[data-reset-view]") || containerEl.querySelector(".plaza-reset-btn");
    const editBtn = ctrlRoot.querySelector("[data-edit-scene]") || containerEl.querySelector(".plaza-edit-btn");
    const editorDockEl = containerEl.querySelector("#plazaEditorDock");
    const editorSelText = containerEl.querySelector("#plazaEditorSelText");
    const edHideDollsBtn = containerEl.querySelector("#plazaEdHideDollsBtn");
    const edScaleDownBtn = containerEl.querySelector("#plazaEdScaleDownBtn");
    const edScaleUpBtn = containerEl.querySelector("#plazaEdScaleUpBtn");
    const edScSaveBtn = containerEl.querySelector("#plazaEdScSaveBtn");
    const edScResetBtn = containerEl.querySelector("#plazaEdScResetBtn");
    const edDistUpgradeBtn = containerEl.querySelector("#plazaEdDistUpgradeBtn");
    const edDistRelocateBtn = containerEl.querySelector("#plazaEdDistRelocateBtn");
    const edDistDemolishBtn = containerEl.querySelector("#plazaEdDistDemolishBtn");
    const edRotateBtn = containerEl.querySelector("#plazaEdRotateBtn");
    const edDeleteBtn = containerEl.querySelector("#plazaEdDeleteBtn");
    const edCollapseBtn = containerEl.querySelector("#plazaEdCollapseBtn");
    const edResetBtn = containerEl.querySelector("#plazaEdResetBtn");
    const edClearBtn = containerEl.querySelector("#plazaEdClearBtn");
    const edCloseBtn = containerEl.querySelector("#plazaEdCloseBtn");
    const edDistMetaEl = containerEl.querySelector("#plazaEdDistMeta");
    const edDistInspEl = containerEl.querySelector("#plazaEdDistInsp");
    const edTabsEl = containerEl.querySelector("#plazaEditorTabs");
    const edPaletteEl = containerEl.querySelector("#plazaEditorPalette");
    const loadingEl = containerEl.querySelector(".plaza-loading-pill");
    const summonBtn = ctrlRoot.querySelector("[data-summon-me]");
    const wardBtn = ctrlRoot.querySelector("[data-summon-wards]");
    const findMeBtn = ctrlRoot.querySelector("[data-find-me]");
    const wardrobeBtn = ctrlRoot.querySelector("[data-open-wardrobe]");
    const timeBtn = ctrlRoot.querySelector("[data-cycle-time]");
    const theaterSfxBtn = containerEl.querySelector("#plazaTheaterSfxBtn");

    let theaterSfxEnabled = false;
    let theaterAudioCtx = null;
    const playPaperSfx = (kind = "rustle") => {
      if (!theaterSfxEnabled) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!theaterAudioCtx) theaterAudioCtx = new AC();
        if (theaterAudioCtx.state === "suspended") theaterAudioCtx.resume();
        const now = theaterAudioCtx.currentTime;
        const osc = theaterAudioCtx.createOscillator();
        const gain = theaterAudioCtx.createGain();
        osc.connect(gain); gain.connect(theaterAudioCtx.destination);
        if (kind === "whip") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.start(now); osc.stop(now + 0.16);
        } else if (kind === "siren") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(660, now);
          osc.frequency.linearRampToValueAtTime(880, now + 0.14);
          osc.frequency.linearRampToValueAtTime(620, now + 0.28);
          gain.gain.setValueAtTime(0.05, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now); osc.stop(now + 0.31);
        } else if (kind === "alert") {
          osc.type = "square";
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.setValueAtTime(587, now + 0.1);
          gain.gain.setValueAtTime(0.04, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.start(now); osc.stop(now + 0.25);
        } else if (kind === "coin") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(988, now);
          osc.frequency.setValueAtTime(1319, now + 0.08);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.start(now); osc.stop(now + 0.23);
        } else {
          osc.type = "sine";
          osc.frequency.setValueAtTime(340, now);
          osc.frequency.exponentialRampToValueAtTime(510, now + 0.09);
          gain.gain.setValueAtTime(0.035, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          osc.start(now); osc.stop(now + 0.12);
        }
      } catch {}
    };
    let theaterUserCamUntil = 0;
    const setTheaterCam = (x, y, z, dist = null) => {
      if (performance.now() < theaterUserCamUntil) return;
      targetFocus.set(x, y, z);
      if (dist !== null) targetDist = dist;
    };

    let THREE, P2, P3, wcAtlases;
    try {
      const [kit, atlases] = await Promise.all([loadPapercraftKit(), loadWatercolorAtlases()]);
      ({ THREE, P2, P3 } = kit);
      wcAtlases = atlases || {};
    } catch (err) {
      console.warn("Papercraft kit load failed, falling back:", err);
      if (typeof opts.onFallback === "function") opts.onFallback();
      return null;
    }
    if (!stageEl.isConnected) return null;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, premultipliedAlpha: false, powerPreference: "high-performance" });
    } catch (err) {
      console.warn("WebGL init failed, falling back:", err);
      if (typeof opts.onFallback === "function") opts.onFallback();
      return null;
    }

    const isMobile = window.innerWidth <= 640;
    const isDesktopViewport = window.innerWidth > 768;
    const rawDpr = window.devicePixelRatio || 1;
    const forcedPerfTier = (isGameMode && ["smooth", "standard", "high"].includes(opts.forcePerfTier)) ? opts.forcePerfTier : "";
    const AUTO_PERF_KEY = "tt_auto_perf_tier_v4";
    const AUTO_PERF_TTL_MS = 14 * 24 * 60 * 60 * 1000;
    const readAutoPerfCache = () => {
      try {
        const raw = localStorage.getItem(AUTO_PERF_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !["smooth", "standard", "high"].includes(parsed.tier)) return null;
        if (!Number.isFinite(Number(parsed.ts)) || (Date.now() - Number(parsed.ts)) > AUTO_PERF_TTL_MS) return null;
        return parsed;
      } catch {
        return null;
      }
    };
    const writeAutoPerfCache = (tier, fps, fromProbe = false, extra = null) => {
      try {
        localStorage.setItem(AUTO_PERF_KEY, JSON.stringify({
          tier,
          fps: Math.round(Number(fps) || 0),
          fromProbe: Boolean(fromProbe),
          ...(extra && typeof extra === "object" ? extra : {}),
          ts: Date.now(),
        }));
      } catch {}
    };
    // Realistic offscreen GPU benchmark (textured overdraw + HalfFloat post + UnsignedByte readPixels hard sync)
    const runMiniGpuBench = () => {
      const gl = renderer.getContext();
      if (!gl) return null;
      const isWgl2 = Boolean(renderer.capabilities?.isWebGL2);
      const bw = 960;
      const bh = 540;
      const rtScene = new THREE.WebGLRenderTarget(bw, bh, {
        type: isWgl2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: true,
        stencilBuffer: false,
      });
      const rtPost = new THREE.WebGLRenderTarget(bw, bh, {
        type: isWgl2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
      });
      const rtSync = new THREE.WebGLRenderTarget(4, 4, {
        type: THREE.UnsignedByteType,
        depthBuffer: false,
        stencilBuffer: false,
      });
      const texCanvas = document.createElement("canvas");
      texCanvas.width = 512;
      texCanvas.height = 512;
      const tctx = texCanvas.getContext("2d");
      const img = tctx.createImageData(512, 512);
      const d = img.data;
      let seed = 1337;
      for (let i = 0; i < d.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) & 255;
        d[i] = v;
        d[i + 1] = (v * 3 + 41) & 255;
        d[i + 2] = (v * 7 + 89) & 255;
        d[i + 3] = 220;
      }
      tctx.putImageData(img, 0, 0);
      const noiseTex = new THREE.CanvasTexture(texCanvas);
      noiseTex.wrapS = THREE.RepeatWrapping;
      noiseTex.wrapT = THREE.RepeatWrapping;

      const bScene = new THREE.Scene();
      const bCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
      bCam.position.z = 5;
      const geo = new THREE.PlaneGeometry(2, 2);
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        uniforms: { uTex: { value: noiseTex }, uOff: { value: 0.0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `
          varying vec2 vUv;
          uniform sampler2D uTex;
          uniform float uOff;
          void main(){
            vec4 c1 = texture2D(uTex, vUv + vec2(uOff, uOff * 0.5));
            vec4 c2 = texture2D(uTex, vUv * 1.7 - vec2(uOff * 0.3, uOff));
            vec3 rgb = mix(c1.rgb, c2.rgb, 0.5) * vec3(0.95, 0.88, 0.78);
            gl_FragColor = vec4(rgb, 0.38);
          }
        `,
      });
      for (let i = 0; i < 18; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.z = -i * 0.1;
        bScene.add(m);
      }
      const postScene = new THREE.Scene();
      const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const postMat = new THREE.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms: { uMap: { value: rtScene.texture }, uPx: { value: new THREE.Vector2(1 / bw, 1 / bh) }, uPhase: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,
        fragmentShader: `
          varying vec2 vUv;
          uniform sampler2D uMap;
          uniform vec2 uPx;
          uniform float uPhase;
          void main(){
            vec3 sum = vec3(0.0);
            for (int i = 0; i < 12; i++) {
              float a = float(i) * 0.5236 + uPhase;
              vec2 o = vec2(cos(a), sin(a)) * uPx * (2.0 + mod(float(i), 4.0) * 1.5);
              sum += texture2D(uMap, vUv + o).rgb;
            }
            gl_FragColor = vec4(sum / 12.0, 1.0);
          }
        `,
      });
      postScene.add(new THREE.Mesh(geo, postMat));

      const copyScene = new THREE.Scene();
      const copyMat = new THREE.MeshBasicMaterial({ map: rtPost.texture, depthWrite: false, depthTest: false });
      copyScene.add(new THREE.Mesh(geo, copyMat));

      const syncBuf = new Uint8Array(4);
      const prevTarget = renderer.getRenderTarget();
      const prevAutoClear = renderer.autoClear;
      try {
        renderer.autoClear = true;
        for (let w = 0; w < 2; w++) {
          renderer.setRenderTarget(rtScene);
          renderer.render(bScene, bCam);
          renderer.setRenderTarget(rtPost);
          renderer.render(postScene, postCam);
          renderer.setRenderTarget(rtSync);
          renderer.render(copyScene, postCam);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, syncBuf);
        }
        const frames = 8;
        const times = [];
        for (let f = 0; f < frames; f++) {
          const t0 = performance.now();
          mat.uniforms.uOff.value = (f + 1) * 0.031;
          postMat.uniforms.uPhase.value = (f + 1) * 0.4;
          renderer.setRenderTarget(rtScene);
          renderer.render(bScene, bCam);
          renderer.setRenderTarget(rtPost);
          renderer.render(postScene, postCam);
          renderer.setRenderTarget(rtSync);
          renderer.render(copyScene, postCam);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, syncBuf);
          times.push(performance.now() - t0);
        }
        times.sort((a, b) => a - b);
        const trimmed = times.slice(1, -1);
        const avgMs = Math.max(0.5, trimmed.reduce((a, b) => a + b, 0) / trimmed.length);
        const rawFps = 1000 / avgMs;
        const viewPx = Math.max(1, window.innerWidth * window.innerHeight * Math.min(rawDpr, 1.5) ** 2);
        const pxFactor = Math.pow(Math.max(0.5, Math.min(3.5, viewPx / (1920 * 1080))), 0.6);
        const effFps = rawFps / pxFactor;
        const tier = effFps >= 90 ? "high" : (effFps >= 24 ? "standard" : "smooth");
        console.info(`[PerfBench] ${avgMs.toFixed(2)}ms/f (~${Math.round(rawFps)} fps, eff ~${Math.round(effFps)} fps, px×${pxFactor.toFixed(2)}) -> ${tier}`);
        return { avgMs, rawFps, effFps, tier };
      } catch (err) {
        console.warn("[PerfBench] skipped:", err);
        return null;
      } finally {
        renderer.autoClear = prevAutoClear;
        renderer.setRenderTarget(prevTarget);
        noiseTex.dispose();
        geo.dispose();
        mat.dispose();
        postMat.dispose();
        copyMat.dispose();
        rtScene.dispose();
        rtPost.dispose();
        rtSync.dispose();
      }
    };
    const autoPerfCache = isGameMode ? readAutoPerfCache() : null;
    let freshBenchResult = null;
    const detectPerfTier = () => {
      if (!isGameMode) return "standard";
      if (forcedPerfTier) return forcedPerfTier;
      try {
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return isDesktopViewport ? "standard" : "smooth";
        const gl = renderer.getContext();
        const ext = gl?.getExtension?.("WEBGL_debug_renderer_info");
        const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "").toLowerCase() : "";
        // Software renderers always use smooth mode
        if (/swiftshader|llvmpipe|software/.test(gpu)) return "smooth";
        // Mobile / narrow tablets always default to smooth
        if (!isDesktopViewport) return "smooth";
        // Use measured benchmark / FPS cache instead of brittle GPU name regexes!
        if (autoPerfCache?.tier) return autoPerfCache.tier;
        // New device: run quick offscreen 3D micro-benchmark once on load (bypasses 60Hz VSync!)
        freshBenchResult = runMiniGpuBench();
        if (freshBenchResult?.tier) {
          // Mark high as fromProbe so real in-game FPS safety net double-checks it!
          writeAutoPerfCache(freshBenchResult.tier, freshBenchResult.effFps, freshBenchResult.tier === "high", {
            benchFps: Math.round(freshBenchResult.rawFps),
            benchEffFps: Math.round(freshBenchResult.effFps),
            benchMs: Number(freshBenchResult.avgMs.toFixed(2)),
            source: "bench",
          });
          return freshBenchResult.tier;
        }
      } catch {}
      // Fallback if benchmark unavailable: start safely at "standard"
      return "standard";
    };
    let perfTier = detectPerfTier(); // "smooth" | "standard" | "high"
    const cloudTierPreset = (opts.defaultPerfProfiles && typeof opts.defaultPerfProfiles === "object")
      ? (opts.defaultPerfProfiles[perfTier] || null)
      : null;
    let localAdminPerfCfg = null;
    try {
      const rawCfg = localStorage.getItem("tt_admin_perf_cfg");
      if (rawCfg) localAdminPerfCfg = JSON.parse(rawCfg);
    } catch {}
    // Priority: local admin override > cloud tier preset (shared across school) > built-in defaults
    let customPerfCfg = (cloudTierPreset || localAdminPerfCfg)
      ? { ...(cloudTierPreset || {}), ...(localAdminPerfCfg || {}) }
      : null;
    let autoSmoothMode = perfTier === "smooth";
    // Use 1-draw-call DoubleSide makeCard on BOTH smooth & standard (slashes ~2,778 calls -> ~1,100 & halves textures!)
    const initCardPerf = customPerfCfg && typeof customPerfCfg.cardPerfMode === "boolean"
      ? customPerfCfg.cardPerfMode
      : (perfTier !== "high");
    P3.setCardPerfMode?.(initCardPerf);
    let smoothProbeFrames = 0;
    let smoothProbeStartMs = 0;
    let smoothLowWindows = 0;
    let autoPerfOkWindows = 0;
    let autoPerfSamples = [];
    // Never disable FPS safety net just because a cloud preset exists (only skip when admin manually overrides locally)
    let autoPerfDone = !isGameMode || Boolean(forcedPerfTier) || Boolean(localAdminPerfCfg) || perfTier === "smooth";
    const maxW = perfTier === "high" ? 3840 : (perfTier === "smooth" ? 1180 : 9999);
    const maxDpr = perfTier === "high" ? 2.0 : 1.0;
    const gameDprCap = window.innerWidth > maxW ? (maxW / window.innerWidth) : maxDpr;
    const initDpr = (customPerfCfg && Number.isFinite(Number(customPerfCfg.dpr)))
      ? Math.max(0.4, Math.min(2.0, Number(customPerfCfg.dpr)))
      : (isGameMode ? Math.min(rawDpr, gameDprCap) : Math.min(rawDpr, isMobile ? 1.25 : 1.5));
    // 標準預設檔：關閉 PaperPost、DPR 1.0、陰影更新 240 幀、陰影貼圖 512、關閉角色 castShadow
    let customPostEnabled = customPerfCfg && typeof customPerfCfg.postEnabled === "boolean"
      ? customPerfCfg.postEnabled
      : (isGameMode && perfTier !== "high" ? false : null);
    let customExposure = (customPerfCfg && Number.isFinite(Number(customPerfCfg.exposure))) ? Math.max(0.4, Math.min(1.6, Number(customPerfCfg.exposure))) : 0.7;
    let customShadowStep = customPerfCfg && Number.isFinite(Number(customPerfCfg.shadowStep))
      ? Math.max(5, Math.min(300, Number(customPerfCfg.shadowStep)))
      : (isGameMode && perfTier !== "high" ? 240 : (perfTier === "high" ? 15 : null));
    renderer.setPixelRatio(initDpr);
    renderer.shadowMap.enabled = (customPerfCfg && typeof customPerfCfg.shadows === "boolean") ? customPerfCfg.shadows : true;
    // Use clean PCFShadowMap (no per-pixel IGN 4–8 tap stipple dots!)
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    let shadowForceDirty = true;
    let shadowFrameCounter = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#dbe8f2");
    let postRef = null;
    const applySmoothLook = () => {
      const hasPost = Boolean(postRef);
      const useDirect = !hasPost || (customPostEnabled === false) || (customPostEnabled !== true && autoSmoothMode);
      if (useDirect) {
        scene.fog = new THREE.Fog("#f2efe6", 95, 225);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = customExposure;
      } else {
        scene.fog = null;
        renderer.toneMapping = THREE.NoToneMapping;
        renderer.toneMappingExposure = 1.0;
      }
    };
    applySmoothLook();

    const camera = new THREE.PerspectiveCamera(35, 16 / 9, 6, 360);

    P3.PAPER_LIGHT.wrap.value = 0.36;
    P3.PAPER_LIGHT.leak.value.set("#a6867a");
    P3.PAPER_LIGHT.trans.value = 0.26;
    P3.PAPER_LIGHT.transTint.value.set("#ffd0a6");

    const focusPoint = new THREE.Vector3(0, 3.8, -3.5);
    const targetFocus = focusPoint.clone();

    const lights = P3.paperLights(scene, {
      key: "#ffebd0",
      keyIntensity: 2.75,
      keyDir: [-0.75, 0.95, 0.55],
      fill: "#f6eee2",
      fillIntensity: 0.95,
      fillDir: [0.45, 0.55, 1.0],
      sky: "#fff8ee",
      ground: "#c9baa2",
      skyIntensity: 0.52,
      target: focusPoint,
      shadowExtent: 64,
      mapSize: (customPerfCfg && Number.isFinite(Number(customPerfCfg.mapSize)))
        ? Math.max(256, Math.min(2048, Number(customPerfCfg.mapSize)))
        : (perfTier === "high" ? 2048 : 1024),
      distance: 115,
    });
    lights.key.castShadow = renderer.shadowMap.enabled;
    lights.key.shadow.radius = perfTier === "high" ? 3.2 : 2.6;
    lights.key.shadow.bias = -0.0005;
    lights.key.shadow.normalBias = 0.03;

    const maxHwAniso = Math.max(1, renderer.capabilities.getMaxAnisotropy() || 8);
    let customAniso = (customPerfCfg && Number.isFinite(Number(customPerfCfg.anisotropy)))
      ? Math.max(1, Math.min(maxHwAniso, Number(customPerfCfg.anisotropy)))
      : (perfTier === "high" ? Math.min(16, maxHwAniso) : (perfTier === "smooth" ? Math.min(4, maxHwAniso) : Math.min(8, maxHwAniso)));
    const paper = P3.paperTextures(renderer, { color: "#faf5ea", unitsPerTile: 6, mottle: 0.04, anisotropy: customAniso });
    const glowMeshes = [];
    const registerGlow = (node) => {
      node.traverse((o) => {
        if (o.userData?.setGlow && !glowMeshes.includes(o)) glowMeshes.push(o);
      });
      return node;
    };

    const world = new THREE.Group();
    scene.add(world);
    world.add(createValleyGround(THREE, P2, P3, paper, isMobile, customAniso));

    let district3d = null;
    let activeWorldView = "plaza";
    let districtSkyOverride = null;
    let savedPlazaPlayerPos = null;

    const hinges = [];
    const addHinged = (node, x, z, yaw = 0, delay = 0, rest = 0, size = 0.22) => {
      registerGlow(node);
      const h = P3.hinge(node, { at: new THREE.Vector3(x, 0, z), yaw, open: 1, size, rest, delay });
      h.reset(0); h.set(1, delay);
      world.add(h.group);
      hinges.push(h);
      return h;
    };

    const SCENE_EDITS_KEY = isGameMode && opts.playerUid ? `tt_plaza_scene_${opts.playerUid}` : "cap_plaza_scene_edits_v1";
    const normalizeSceneEdits = (src) => ({
      moved: src && typeof src.moved === "object" && src.moved ? src.moved : {},
      deleted: Array.isArray(src?.deleted) ? src.deleted : [],
      added: Array.isArray(src?.added) ? src.added : [],
    });
    const loadSceneEdits = () => {
      let base = null;
      if (opts.sceneEdits && typeof opts.sceneEdits === "object") {
        base = normalizeSceneEdits(opts.sceneEdits);
      } else if (!isGameMode) {
        // In gameMode never leak another account's localStorage edits into a fresh/visited town!
        try {
          const raw = localStorage.getItem(SCENE_EDITS_KEY);
          if (raw) base = normalizeSceneEdits(JSON.parse(raw));
        } catch {}
      }
      if (!base && opts.defaultSceneEdits && typeof opts.defaultSceneEdits === "object") {
        base = normalizeSceneEdits(opts.defaultSceneEdits);
      }
      if (!base) base = { moved: {}, deleted: [], added: [] };
      // Ensure admin-only default buildings (e.g. cafe & teahouse) stay present for admins
      // even when profile.sceneEdits already exists or was previously stripped/damaged.
      const defaultAdded = opts.defaultSceneEdits?.added;
      if (!opts.keepOnlyCoreBuildings && Array.isArray(defaultAdded)) {
        const existingIds = new Set(base.added.map((a) => a?.id).filter(Boolean));
        const deletedIds = new Set(base.deleted);
        for (const entry of defaultAdded) {
          if (entry?.adminOnly && entry.id && !existingIds.has(entry.id) && !deletedIds.has(entry.id)) {
            base.added.push({ ...entry });
            existingIds.add(entry.id);
          }
        }
      }
      return base;
    };
    let sceneEdits = loadSceneEdits();
    const saveSceneEdits = () => {
      if (!opts.readOnly) {
        try { localStorage.setItem(SCENE_EDITS_KEY, JSON.stringify(sceneEdits)); } catch {}
      }
      if (typeof opts.onSaveSceneEdits === "function") {
        opts.onSaveSceneEdits(sceneEdits);
      }
    };

    const editableProps = new Map();
    const propPickables = [];
    const extraPropObstacles = [];
    let obstaclesReady = false;

    const keepOnlyCore = Boolean(opts.keepOnlyCoreBuildings);
    const CORE_NPC_IDS = new Set([
      "def_townhall", "def_bookshop", "def_bakery", "def_postoffice",
      "def_windmill", "def_gazebo", "def_stall_1", "def_fountain", "def_theater",
    ]);
    const addEditableProp = (id, type, label, node, x, z, yaw = 0, delay = 0.06, rest = 0, size = 0.18, obsRadius = 0, isUserAdded = false, initScale = 1) => {
      if (!isUserAdded && sceneEdits.deleted.includes(id)) return null;
      const isCoreHidden = Boolean(keepOnlyCore && !isUserAdded && !CORE_NPC_IDS.has(id));
      const mv = sceneEdits.moved[id];
      const mx = mv && Number.isFinite(mv.x) ? mv.x : x;
      const mz = mv && Number.isFinite(mv.z) ? mv.z : z;
      const myaw = mv && Number.isFinite(mv.yaw) ? mv.yaw : yaw;
      const baseScale = node.scale.x || 1;
      const mscale = mv && Number.isFinite(mv.scale) ? mv.scale : (Number.isFinite(initScale) ? initScale : 1);
      if (mscale !== 1) node.scale.setScalar(baseScale * mscale);
      const h = addHinged(node, mx, mz, myaw, delay, rest, size);
      let obs = null;
      if (obsRadius > 0 && !isCoreHidden) {
        obs = { x: mx, z: mz, r: obsRadius * mscale };
        if (obstaclesReady) OBSTACLES.push(obs);
        else extraPropObstacles.push(obs);
      }
      if (isCoreHidden) h.group.visible = false;
      h.group.traverse((o) => {
        if (o.isMesh) {
          o.userData.propId = id;
          propPickables.push(o);
        }
      });
      const rec = { id, type, label, group: h.group, node, baseScale, scale: mscale, x: mx, z: mz, yaw: myaw, obsRadius, obstacle: obs, isUserAdded, isCoreHidden };
      editableProps.set(id, rec);
      return rec;
    };

    const printOpts = { pxPerUnit: 28, effects: 1 };

    // === 1. EXTRA-WIDE SEAMLESS PANORAMIC MOUNTAINS (FACETED PAPER RIDGES & DEPTH!) ===
    const mountainMeshes = [];
    const makeWideMountain = (pts, color, zPos, snowCap = false, seed = 100) => {
      const m = P3.makeCard(pts, {
        paper, thickness: 0.34, edgeWidth: 0.18, ink: "#56636d", pxPerUnit: 14, seed,
        back: "kraft", folds: ["bottom"],
        paint: (P) => {
          const { box, r } = P;
          P.gradient(P2.shade(color, 0.22), P2.shade(color, -0.18), 0.6);
          P.felt(0.75);
          // Faceted paper-fold ridge shadows from each mountain peak!
          P.draw((g) => {
            const xScale = box.w / 520;
            const xMid = (box.x0 + box.x1) * 0.5;
            const maxPeakY = Math.max(...pts.map((p) => p[1]), 1);
            const yScale = box.h / maxPeakY;
            for (let i = 1; i < pts.length - 1; i += 2) {
              const [px0, py0] = pts[i];
              const [pxNext] = pts[i + 1] || [px0 + 30, 0];
              const cx = xMid + px0 * xScale;
              const cy = box.y1 - py0 * yScale;
              const nx = xMid + pxNext * xScale;
              g.fillStyle = P2.shade(color, -0.22);
              g.globalAlpha = 0.22;
              g.beginPath();
              g.moveTo(cx, cy);
              g.lineTo(nx, box.y0);
              g.lineTo(cx + (nx - cx) * 0.18, box.y0);
              g.closePath();
              g.fill();
              // Crisp sunlit ridge line
              g.strokeStyle = P2.shade(color, 0.34);
              g.globalAlpha = 0.45;
              g.lineWidth = 2.0;
              g.beginPath();
              g.moveTo(cx, cy);
              g.lineTo(cx + (nx - cx) * 0.15, box.y0 + box.h * 0.12);
              g.stroke();
            }
            g.globalAlpha = 1;
            addPencilHatching(g, box.x0, box.y0, box.w, box.h, P2.shade(color, -0.32), 0.18, 56, r);
          });
          if (snowCap) {
            P.layer((g) => {
              g.fillRect(box.x0, box.y1 - box.h * 0.28, box.w, box.h * 0.28);
            }, "#fcfaf4", { lip: 0.8, depth: 0.7 });
          } else {
            // Misty valley base gradient for atmospheric perspective
            P.draw((g) => {
              const mist = g.createLinearGradient(0, box.y0, 0, box.y0 + box.h * 0.36);
              mist.addColorStop(0, "rgba(246,242,230,0.42)");
              mist.addColorStop(1, "rgba(246,242,230,0)");
              g.fillStyle = mist;
              g.fillRect(box.x0, box.y0, box.w, box.h * 0.36);
            });
          }
        },
      });
      m.position.set(0, 0, zPos);
      m.castShadow = false;
      m.receiveShadow = false;
      world.add(m);
      mountainMeshes.push({ mesh: m, zPos });
      return m;
    };

    // 3 single seamless 520-unit-wide mountain layers with richer tonal separation
    makeWideMountain(
      [[-260, 0], [-225, 20], [-185, 11], [-145, 26], [-108, 12], [-72, 24], [-36, 13], [4, 28], [46, 13], [88, 25], [128, 12], [168, 23], [212, 13], [260, 0]],
      "#8fa8b8", -98, true, 511
    );
    makeWideMountain(
      [[-248, 0], [-204, 15], [-160, 8], [-118, 19], [-78, 9], [-38, 17.5], [0, 8.5], [40, 18], [84, 9.5], [126, 19], [170, 9], [214, 16], [248, 0]],
      "#7ea696", -78, false, 622
    );
    makeWideMountain(
      [[-236, 0], [-188, 10.5], [-142, 6], [-96, 13], [-52, 6.5], [-10, 11.5], [34, 6.2], [78, 12.5], [124, 6.5], [174, 11.5], [236, 0]],
      "#82aa78", -58, false, 733
    );

    // Paper Sun & Paper Moon moving across the sky arc with real-time / selected time of day!
    const sunMesh = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 24),
      new THREE.MeshBasicMaterial({ color: "#ffe17d" })
    );
    const sunHalo = new THREE.Mesh(
      new THREE.RingGeometry(3.5, 4.8, 24),
      new THREE.MeshBasicMaterial({ color: "#fff0b3", transparent: true, opacity: 0.58, side: THREE.DoubleSide })
    );
    const sunOrb = new THREE.Group();
    sunOrb.add(sunMesh, sunHalo);
    world.add(sunOrb);

    const moonOrb = new THREE.Group();
    const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(2.7, 24), new THREE.MeshBasicMaterial({ color: "#fff7d6" }));
    const moonHalo = new THREE.Mesh(
      new THREE.RingGeometry(3.0, 4.2, 24),
      new THREE.MeshBasicMaterial({ color: "#d6e4ff", transparent: true, opacity: 0.38, side: THREE.DoubleSide })
    );
    moonOrb.add(moonDisc, moonHalo);
    world.add(moonOrb);

    // Wide Night Paper Stars (strictly behind far snow mountains at z = -114..-122!)
    const starGroup = new THREE.Group();
    starGroup.visible = false; // Hidden during daytime (saves 64 draw calls + transparent sort!)
    const starMat = new THREE.MeshBasicMaterial({ color: "#fff8d6", transparent: true, opacity: 0 });
    const sharedStarGeo = new THREE.OctahedronGeometry(0.4, 0);
    const starR = P2.rng(999);
    for (let i = 0; i < 64; i++) {
      const st = new THREE.Mesh(sharedStarGeo, starMat);
      st.position.set(-165 + starR() * 330, 19 + starR() * 19, -114 - starR() * 8);
      st.scale.setScalar(0.8 + starR() * 0.6);
      st.matrixAutoUpdate = false;
      st.updateMatrix();
      starGroup.add(st);
    }
    starGroup.matrixAutoUpdate = false;
    starGroup.updateMatrix();
    world.add(starGroup);

    // 10 Drifting Layered Cardstock Clouds across the wide panoramic sky!
    const cloudPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#fffdf8");
      P2.draw2.ell(gg, -1.6, 1.1, 1.4, 0.95);
      P2.draw2.ell(gg, 0.1, 1.65, 1.85, 1.25);
      P2.draw2.ell(gg, 1.8, 1.05, 1.35, 0.9);
      P2.draw2.rect(gg, -2.4, 0.25, 4.9, 1.0, 0.45);
    }, { w: 6.4, h: 3.4, res: 24, name: "cloud" });
    const cloudMat = P3.makeCard(cloudPiece[0], { paint: cloudPiece[1], paper, thickness: 0.12, edgeWidth: 0.06, ink: "#9e988e", pxPerUnit: 18, seed: 940, back: "mirror", folds: [] }).material;
    const clouds = [
      [-115, 22, -70, 2.1, 0.55], [-68, 25, -76, 1.9, 0.48], [-22, 21.5, -66, 2.0, 0.52],
      [24, 24.5, -74, 2.1, 0.45], [74, 22.5, -68, 1.95, 0.58], [122, 25, -78, 2.0, 0.44],
      [-88, 18.5, -48, 1.4, 0.68], [-34, 19, -46, 1.35, 0.62], [38, 18.8, -48, 1.45, 0.65], [96, 19.5, -50, 1.5, 0.58],
    ].map(([cx, cy, cz, sc, spd], i) => {
      const cm = P3.makeCard(cloudPiece[0], { paper, thickness: 0.12, materials: cloudMat });
      cm.position.set(cx, cy, cz); cm.scale.setScalar(sc); cm.castShadow = false;
      world.add(cm);
      return { mesh: cm, x: cx, y: cy, z: cz, spd, phase: i * 1.4 };
    });

    // 5 Soaring Detailed Paper-Cutout Origami Birds across the sky!
    const birds = [];
    const birdBodyPiece = P2.drawnPiece((gg, ink) => {
      // Sculpted paper-bird body with forked tail & warm beak
      gg.fillStyle = ink("#f7f1e3");
      P2.draw2.poly(gg, [[-0.58, 0.1], [-0.22, 0.26], [0.22, 0.28], [0.46, 0.16], [0.26, 0.04], [-0.25, 0.02]]);
      gg.fillStyle = ink("#5b7a8c", "print");
      P2.draw2.poly(gg, [[-0.48, 0.14], [-0.15, 0.27], [0.24, 0.24], [0.05, 0.13]]);
      gg.fillStyle = ink("#e59a46", "print");
      P2.draw2.poly(gg, [[0.42, 0.21], [0.64, 0.15], [0.42, 0.11]]);
      gg.fillStyle = ink("#3d3126", "print");
      P2.draw2.ell(gg, 0.33, 0.2, 0.045, 0.045);
    }, { w: 1.4, h: 0.45, res: 36, name: "bird_body" });
    const birdBodyMat = P3.makeCard(birdBodyPiece[0], { paint: birdBodyPiece[1], paper, thickness: 0.05, ink: "#594335", pxPerUnit: 32, seed: 942, back: "mirror", folds: [] }).material;
    const birdWingPiece = P2.drawnPiece((gg, ink) => {
      // Curved swept gull-style paper wing from shoulder (0,0) outward to feather tips (all y >= 0 for paperkit-2d!)
      gg.fillStyle = ink("#fffdf6");
      P2.draw2.poly(gg, [[0, 0.28], [0.55, 0.50], [1.18, 0.36], [1.46, 0.04], [0.92, 0.14], [0.42, 0.20], [0, 0.20]]);
      gg.fillStyle = ink("#6f8c9e", "print");
      P2.draw2.poly(gg, [[0.72, 0.40], [1.18, 0.36], [1.44, 0.06], [1.02, 0.20]]);
    }, { w: 3.2, h: 0.72, res: 36, name: "bird_wing" });
    const birdWingMat = P3.makeCard(birdWingPiece[0], { paint: birdWingPiece[1], paper, thickness: 0.04, ink: "#594335", pxPerUnit: 30, seed: 943, back: "mirror", folds: [] }).material;
    for (let i = 0; i < 5; i++) {
      const bg = new THREE.Group();
      const bodyM = P3.makeCard(birdBodyPiece[0], { paper, thickness: 0.05, materials: birdBodyMat });
      bodyM.rotation.y = -Math.PI / 2;
      bodyM.castShadow = false;
      const wL = P3.makeCard(birdWingPiece[0], { paper, thickness: 0.04, materials: birdWingMat });
      wL.rotation.x = Math.PI / 2;
      wL.scale.set(-1, 1, 1);
      wL.position.set(0, 0.16, 0.06);
      wL.castShadow = false;
      const wR = P3.makeCard(birdWingPiece[0], { paper, thickness: 0.04, materials: birdWingMat });
      wR.rotation.x = Math.PI / 2;
      wR.position.set(0, 0.16, 0.06);
      wR.castShadow = false;
      bg.add(bodyM, wL, wR);
      bg.scale.setScalar(0.95 + (i % 3) * 0.14);
      world.add(bg);
      birds.push({ g: bg, wL, wR, radX: 24 + i * 7, radZ: 14 + i * 3.5, y: 11.4 + (i % 3) * 2.1, spd: 0.2 + i * 0.035, phase: i * 1.35 });
    }

    // Quirky Mountain Monsters Comedy Easter Egg (Town Colored-Pencil Palette + 3D Paper Weapons!)
    const gm = (c) => P3.paperMaterial({ color: c, normalMap: paper.normalMap, normalScale: 0.24 });
    const makeGoofCard = (name, seed, w, h, drawFn) => {
      const piece = P2.drawnPiece(drawFn, { w, h, res: 28, name });
      const card = P3.makeCard(piece[0], { paint: piece[1], paper, thickness: 0.22, ink: "#594335", pxPerUnit: 20, seed, back: "mirror" });
      card.castShadow = false;
      return card;
    };
    const wrapGoofMonster = (bodyCard, weaponMesh, weaponPivotPos, extraMeshes = []) => {
      const root = new THREE.Group();
      root.add(bodyCard);
      extraMeshes.forEach((em) => { em.castShadow = false; root.add(em); });
      const weaponPivot = new THREE.Group();
      weaponPivot.position.copy(weaponPivotPos);
      if (weaponMesh) {
        weaponMesh.castShadow = false;
        weaponPivot.add(weaponMesh);
      }
      root.add(weaponPivot);
      root.userData.weapon = weaponPivot;
      root.scale.setScalar(1.45);
      root.visible = false;
      world.add(root);
      return root;
    };

    const leekWeapon = () => {
      const g = new THREE.Group();
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.5, 8), gm("#faf3e0"));
      stalk.position.y = 0.75;
      const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.25, 2.2, 8), gm("#8db382"));
      leaf.position.y = 2.4;
      g.add(stalk, leaf);
      return g;
    };
    const panWeapon = () => {
      const g = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.8, 0.22), gm("#7a6d62"));
      handle.position.y = 0.9;
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.95, 0.28, 14), gm("#5a544f"));
      pan.rotation.x = Math.PI / 2; pan.position.y = 2.5;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.32, 14), gm("#b8ae9e"));
      rim.rotation.x = Math.PI / 2; rim.position.y = 2.5;
      g.add(handle, pan, rim);
      return g;
    };
    const eraserWeapon = () => {
      const g = new THREE.Group();
      const pink = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.45), gm("#d48486"));
      pink.position.y = 0.7;
      const blue = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.0, 0.45), gm("#7397b0"));
      blue.position.y = 1.85;
      g.add(pink, blue);
      return g;
    };
    const slipperWeapon = () => {
      const g = new THREE.Group();
      const sole = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.4, 0.32), gm("#f5ebd8"));
      sole.position.y = 1.2;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.42), gm("#6c96a8"));
      strap.position.y = 1.5;
      g.add(sole, strap);
      return g;
    };
    const fanWeapon = () => {
      const g = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 0.16), gm("#8c6d52"));
      stick.position.y = 0.5;
      const fan = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.55, 6), gm("#d98b6c"));
      fan.rotation.z = Math.PI; fan.scale.z = 0.2; fan.position.y = 1.7;
      g.add(stick, fan);
      return g;
    };
    const redXWeapon = () => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.8, 6), gm("#8c6d52"));
      pole.position.y = 0.9;
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.22), gm("#f7eedd"));
      board.position.y = 2.2;
      const x1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 0.3), gm("#c96256"));
      x1.position.y = 2.2; x1.rotation.z = 0.78;
      const x2 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 0.3), gm("#c96256"));
      x2.position.y = 2.2; x2.rotation.z = -0.78;
      g.add(pole, board, x1, x2);
      return g;
    };

    const mLeftPool = [
      // L0: 煙燻薰衣草紫角蔥棒怪
      (() => {
        const body = makeGoofCard("m_goof_l0", 944, 4.2, 4.8, (gg, ink) => {
          gg.fillStyle = ink("#988ab4");
          P2.draw2.poly(gg, [[-1.8, 0], [1.8, 0], [1.65, 3.2], [0.95, 4.3], [-0.95, 4.3], [-1.65, 3.2]]);
          gg.fillStyle = ink("#faf3e2", "print");
          P2.draw2.ell(gg, -0.6, 2.95, 0.45, 0.48); P2.draw2.ell(gg, 0.65, 3.0, 0.38, 0.42);
          gg.fillStyle = ink("#46382e", "print");
          P2.draw2.ell(gg, -0.45, 2.95, 0.18, 0.18); P2.draw2.ell(gg, 0.55, 3.0, 0.16, 0.16);
          gg.fillStyle = ink("#e4a5ae", "print");
          P2.draw2.rect(gg, -0.75, 1.75, 1.5, 0.48, 0.18);
        });
        const hornMat = gm("#e8d08a");
        const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.25, 6), hornMat);
        h1.position.set(-1.05, 4.6, 0); h1.rotation.z = 0.35;
        const h2 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.25, 6), hornMat);
        h2.position.set(1.05, 4.6, 0); h2.rotation.z = -0.35;
        return wrapGoofMonster(body, leekWeapon(), new THREE.Vector3(1.9, 1.9, 0.25), [h1, h2]);
      })(),
      // L1: 抹茶獨眼章魚平底鍋怪
      (() => {
        const body = makeGoofCard("m_goof_l1", 947, 4.2, 4.8, (gg, ink) => {
          gg.fillStyle = ink("#7ea88e");
          P2.draw2.poly(gg, [[-1.75, 0], [1.75, 0], [1.85, 2.8], [1.1, 4.2], [-1.1, 4.2], [-1.85, 2.8]]);
          gg.fillStyle = ink("#faf3e2", "print"); P2.draw2.ell(gg, 0, 2.9, 0.92, 0.92);
          gg.fillStyle = ink("#46382e", "print"); P2.draw2.ell(gg, 0.15, 2.92, 0.36, 0.36);
          gg.fillStyle = ink("#d98b7c", "print"); P2.draw2.ell(gg, 0, 1.55, 0.52, 0.28);
        });
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.5, 0.55, 5), gm("#dfb45c"));
        crown.position.set(0, 4.45, 0);
        return wrapGoofMonster(body, panWeapon(), new THREE.Vector3(1.9, 1.8, 0.25), [crown]);
      })(),
      // L2: 焦糖吐司橡皮擦機器人
      (() => {
        const body = makeGoofCard("m_goof_l2", 948, 4.0, 4.4, (gg, ink) => {
          gg.fillStyle = ink("#c9945c");
          P2.draw2.rect(gg, -1.75, 0, 3.5, 4.0, 0.38);
          gg.fillStyle = ink("#f5e8cc", "print");
          P2.draw2.rect(gg, -1.35, 0.4, 2.7, 3.2, 0.24);
          gg.fillStyle = ink("#594335", "print");
          P2.draw2.rect(gg, -0.95, 2.5, 0.65, 0.28, 0.08);
          P2.draw2.rect(gg, 0.3, 2.5, 0.65, 0.28, 0.08);
          P2.draw2.rect(gg, -0.6, 1.45, 1.2, 0.42, 0.1);
        });
        const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.15, 6), gm("#7c756d"));
        antRod.position.set(0, 4.5, 0);
        const antBall = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), gm("#c96256"));
        antBall.position.set(0, 5.15, 0);
        return wrapGoofMonster(body, eraserWeapon(), new THREE.Vector3(1.85, 1.8, 0.25), [antRod, antBall]);
      })(),
    ];

    const mRightPool = [
      // R0: 珊瑚陶土拖鞋怪
      (() => {
        const body = makeGoofCard("m_goof_r0", 945, 4.4, 4.8, (gg, ink) => {
          gg.fillStyle = ink("#d4836c");
          P2.draw2.poly(gg, [[-1.8, 0], [1.8, 0], [1.95, 2.5], [1.15, 4.1], [0, 4.55], [-1.15, 4.1], [-1.95, 2.5]]);
          gg.fillStyle = ink("#faf3e2", "print");
          P2.draw2.ell(gg, -0.62, 2.85, 0.44, 0.44); P2.draw2.ell(gg, 0.62, 2.85, 0.44, 0.44);
          gg.fillStyle = ink("#46382e", "print");
          P2.draw2.ell(gg, -0.72, 2.85, 0.17, 0.17); P2.draw2.ell(gg, 0.52, 2.85, 0.17, 0.17);
          gg.fillStyle = ink("#faf3e2", "print");
          P2.draw2.poly(gg, [[-0.55, 1.85], [-0.3, 1.4], [-0.05, 1.85]]);
          P2.draw2.poly(gg, [[0.15, 1.85], [0.4, 1.4], [0.65, 1.85]]);
        });
        const spMat = gm("#e6c67c");
        const sp1 = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.15, 6), spMat);
        sp1.position.set(0, 4.9, 0);
        const sp2 = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 6), spMat);
        sp2.position.set(-0.9, 4.45, 0); sp2.rotation.z = 0.4;
        const sp3 = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 6), spMat);
        sp3.position.set(0.9, 4.45, 0); sp3.rotation.z = -0.4;
        return wrapGoofMonster(body, slipperWeapon(), new THREE.Vector3(-1.95, 1.8, 0.25), [sp1, sp2, sp3]);
      })(),
      // R1: 麥穗黃粉彩爆炸頭恐龍
      (() => {
        const body = makeGoofCard("m_goof_r1", 949, 3.8, 4.5, (gg, ink) => {
          gg.fillStyle = ink("#e2c06e");
          P2.draw2.poly(gg, [[-1.5, 0], [1.55, 0], [1.75, 2.4], [0.9, 4.0], [-0.85, 4.0], [-1.45, 2.3]]);
          gg.fillStyle = ink("#faf3e2", "print");
          P2.draw2.ell(gg, -0.5, 2.85, 0.38, 0.38); P2.draw2.ell(gg, 0.45, 2.85, 0.38, 0.38);
          gg.fillStyle = ink("#46382e", "print");
          P2.draw2.ell(gg, -0.58, 2.85, 0.15, 0.15); P2.draw2.ell(gg, 0.38, 2.85, 0.15, 0.15);
          gg.fillStyle = ink("#c96a5d", "print"); P2.draw2.rect(gg, -0.65, 1.75, 1.25, 0.36, 0.15);
        });
        const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), gm("#e8a8b2"));
        p1.position.set(-0.7, 4.45, 0);
        const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), gm("#8eb8a8"));
        p2.position.set(0.7, 4.45, 0);
        const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), gm("#a692b8"));
        p3.position.set(0, 4.9, 0);
        return wrapGoofMonster(body, fanWeapon(), new THREE.Vector3(-1.8, 1.8, 0.25), [p1, p2, p3]);
      })(),
      // R2: 乾燥梅紫墨鏡茄子幽靈
      (() => {
        const body = makeGoofCard("m_goof_r2", 950, 3.8, 4.6, (gg, ink) => {
          gg.fillStyle = ink("#846b8e");
          P2.draw2.ell(gg, 0, 2.15, 1.65, 2.15);
          gg.fillStyle = ink("#e6c67c", "print");
          P2.draw2.poly(gg, [[-0.55, 1.7], [0, 1.2], [0.55, 1.7]]);
        });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 0.9, 6), gm("#6d9468"));
        stem.position.set(0, 4.55, 0);
        const calyx = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.55, 5), gm("#8db382"));
        calyx.position.set(0, 4.15, 0);
        const lensMat = gm("#4a3b32");
        const glassL = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.58, 0.25), lensMat);
        glassL.position.set(-0.62, 2.75, 0.2);
        const glassR = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.58, 0.25), lensMat);
        glassR.position.set(0.62, 2.75, 0.2);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.25), lensMat);
        bridge.position.set(0, 2.82, 0.2);
        return wrapGoofMonster(body, redXWeapon(), new THREE.Vector3(-1.85, 1.7, 0.25), [stem, calyx, glassL, glassR, bridge]);
      })(),
    ];
    let mGoofL = mLeftPool[0];
    let mGoofR = mRightPool[0];
    const mBonkPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#fde047");
      P2.draw2.poly(gg, [[-1.6, 2.2], [-0.6, 1.9], [-1.2, 3.2], [0, 2.5], [1.1, 3.3], [0.6, 2.0], [1.7, 2.3], [0.7, 1.45], [1.3, 0.6], [0.2, 1.0], [-0.4, 0.2], [-0.7, 1.1], [-1.6, 0.8], [-0.8, 1.6]]);
      gg.fillStyle = ink("#ef4444", "print");
      P2.draw2.ell(gg, 0, 1.65, 0.52, 0.44);
    }, { w: 4.0, h: 3.6, res: 26, name: "m_bonk" });
    const mBonk = P3.makeCard(mBonkPiece[0], { paint: mBonkPiece[1], paper, thickness: 0.12, ink: "#991b1b", pxPerUnit: 22, seed: 946, back: "mirror" });
    mBonk.scale.setScalar(1.25);
    mBonk.visible = false;
    mBonk.castShadow = false;
    world.add(mBonk);
    const mountainGag = {
      active: false,
      t: 0,
      dur: 8.0,
      skit: 0,
      cx: -32,
      baseY: 7.4,
      nextAt: 10 + Math.random() * 10,
      lineL: "",
      lineR: "",
    };
    const MOUNTAIN_GAG_LINES = {
      0: [
        ["這句字打太快，我眼花啦！", "慢慢打準確，金幣才拿得多喔！"],
        ["誰偷吃香香麵包店的可頌！", "我才沒吃，是吉古拉偷聞的！"],
        ["我要寄一封明信片給山下同學！", "記得貼郵票還要寫清楚地址喔！"],
        ["哪班火車一次能拜訪最多家？", "當然是閃亮亮的高鐵車票啦！"],
        ["我剛剛存夠金幣買新帽子了！", "哇～快去衣櫥試穿看看嘛！"],
        ["山下農田的草莓好像快熟囉！", "別偷摘，那是柴柴農夫照顧的！"],
      ],
      1: [
        ["吉古拉又在偷偷踩地板啦！", "快叫山下的同學打字趕跑牠！"],
        ["快跑！麵包店剛烤好鮮奶吐司！", "等我一下，我先去噴水池喝口水！"],
        ["小鎮的風車轉得超快欸！", "因為大家打字都超級專心嘛！"],
        ["剛才的震動是地震嗎？", "沒有啦，是你肚子餓得咕咕叫！"],
        ["赤尾郵差剛剛飛奔過去送信了！", "不知道這次誰會收到驚喜信件！"],
      ],
      2: [
        ["一起跟著節奏練習打字暖身！", "好！噠噠噠⋯⋯哎呦按到空白鍵！"],
        ["聽說注音開著打字會更順利喔！", "沒錯，咕咕博士也是這樣教的！"],
        ["猜猜市集小龜吉今天賣什麼？", "一定是甜甜的蜂蜜蘋果汁吧！"],
        ["山下的小鎮變得越來越漂亮了！", "對啊，好多同學都擺了櫻花樹呢！"],
        ["休息一下看看櫻花涼亭超舒服！", "深呼吸一口，等等再繼續探險！"],
      ],
    };
    const makeMountainBubble = () => {
      const wrap = document.createElement("div");
      wrap.className = "plaza-label-wrap";
      wrap.style.opacity = "0";
      wrap.style.pointerEvents = "none";
      const b = document.createElement("div");
      b.className = "plaza-bubble hidden";
      wrap.appendChild(b);
      labelsLayer.appendChild(wrap);
      return { wrap, bubble: b, lastVis: false, lastX: -999, lastY: -999 };
    };
    const mGagUiL = makeMountainBubble();
    const mGagUiR = makeMountainBubble();
    const hideMountainBubbles = () => {
      [mGagUiL, mGagUiR].forEach((ui) => {
        if (ui.lastVis) {
          ui.wrap.style.opacity = "0";
          ui.bubble.classList.add("hidden");
          ui.lastVis = false;
        }
      });
    };
    const syncMountainBubble = (ui, mesh, text, show, side = -1) => {
      if (!show || !text || !mesh?.visible) {
        if (ui.lastVis) {
          ui.wrap.style.opacity = "0";
          ui.bubble.classList.add("hidden");
          ui.lastVis = false;
        }
        return;
      }
      projVec.set(mesh.position.x + side * 4.2, mesh.position.y + 2.8, mesh.position.z);
      projVec.project(camera);
      if (projVec.z > 1) {
        if (ui.lastVis) { ui.wrap.style.opacity = "0"; ui.lastVis = false; }
        return;
      }
      const rawSx = Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5;
      const sx = side < 0
        ? Math.max(156, Math.min(stageW - 16, rawSx))
        : Math.max(16, Math.min(stageW - 156, rawSx));
      const sy = Math.max(42, Math.min(stageH - 60, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
      if (ui.bubble.textContent !== text) ui.bubble.textContent = text;
      ui.bubble.classList.toggle("is-side-left", side < 0);
      ui.bubble.classList.toggle("is-side-right", side > 0);
      ui.bubble.classList.remove("hidden");
      if (!ui.lastVis) { ui.wrap.style.opacity = "1"; ui.lastVis = true; }
      if (ui.lastX !== sx || ui.lastY !== sy) {
        const txPct = side < 0 ? "-100%" : "0%";
        ui.wrap.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(${txPct}, -50%)`;
        ui.lastX = sx; ui.lastY = sy;
      }
      ui.wrap.style.zIndex = "380";
    };

    // === 2. RAILWAY STATION (BEHIND TRACK) + PASSING MULTI-CAR PAPERCRAFT TRAIN FLEET (IN FRONT!) + BRIDGES ===
    const { group: trainGroup, steamPuffs, setVariant: setTrainVariant, getVariant: getTrainVariant, variants: trainVariants } = createPapercraftTrain(THREE, P2, P3, paper, glowMeshes);
    trainGroup.position.set(-120, 0.08, -29.85);
    world.add(trainGroup);

    // Snapshot any of the 4 existing 3D papercraft train models cleanly onto a transparent PNG (cached per variant!)
    const captureTrainSprite = (variantId = "enoden") => {
      const targetV = (trainVariants || []).find((v) => v.id === variantId) || (trainVariants && trainVariants[0]);
      if (!targetV || !renderer) return "";
      if (_trainSpriteCache[targetV.id]) return _trainSpriteCache[targetV.id];
      try {
        const W = 680;
        const H = 148;
        const rt = new THREE.WebGLRenderTarget(W, H, {
          format: THREE.RGBAFormat,
          type: THREE.UnsignedByteType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
        });
        const snapScene = new THREE.Scene();
        const hemi = new THREE.HemisphereLight("#fff9ee", "#d9c8ac", 1.25);
        const key = new THREE.DirectionalLight("#fff6e4", 1.75);
        key.position.set(10, 16, 22);
        const fill = new THREE.DirectionalLight("#e4eef6", 0.65);
        fill.position.set(-14, 8, 12);
        snapScene.add(hemi, key, fill);

        const prevParent = targetV.group.parent;
        const prevVis = targetV.group.visible;
        const prevPos = targetV.group.position.clone();
        const prevRot = targetV.group.rotation.clone();
        targetV.group.visible = true;
        targetV.group.position.set(0, 0, 1.15);
        targetV.group.rotation.set(0, 0, 0);
        snapScene.add(targetV.group);

        const snapCam = new THREE.OrthographicCamera(-12.2, 12.2, 4.95, -0.35, 0.1, 60);
        snapCam.position.set(0, 3.1, 20);
        snapCam.lookAt(0, 1.75, 0);

        const prevTarget = renderer.getRenderTarget();
        const prevClearCol = new THREE.Color();
        renderer.getClearColor(prevClearCol);
        const prevClearAlpha = renderer.getClearAlpha();
        const prevTone = renderer.toneMapping;
        const prevExp = renderer.toneMappingExposure;

        renderer.toneMapping = THREE.NoToneMapping;
        renderer.toneMappingExposure = 1.0;
        renderer.setRenderTarget(rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);
        renderer.render(snapScene, snapCam);

        const buf = new Uint8Array(W * H * 4);
        renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);

        // Restore train & renderer immediately
        if (prevParent) prevParent.add(targetV.group);
        targetV.group.visible = prevVis;
        targetV.group.position.copy(prevPos);
        targetV.group.rotation.copy(prevRot);
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(prevClearCol, prevClearAlpha);
        renderer.toneMapping = prevTone;
        renderer.toneMappingExposure = prevExp;
        rt.dispose();

        // Flip Y & apply sRGB LUT for warm faithful paper colors
        const c2d = document.createElement("canvas");
        c2d.width = W;
        c2d.height = H;
        const ctx = c2d.getContext("2d");
        const img = ctx.createImageData(W, H);
        const dst = img.data;
        const lut = new Uint8Array(256);
        for (let k = 0; k < 256; k++) lut[k] = Math.min(255, Math.round(Math.pow(k / 255, 1 / 2.2) * 255));
        for (let y = 0; y < H; y++) {
          const srcRow = (H - 1 - y) * W * 4;
          const dstRow = y * W * 4;
          for (let x = 0; x < W * 4; x += 4) {
            const a = buf[srcRow + x + 3];
            dst[dstRow + x] = a > 0 ? lut[buf[srcRow + x]] : 0;
            dst[dstRow + x + 1] = a > 0 ? lut[buf[srcRow + x + 1]] : 0;
            dst[dstRow + x + 2] = a > 0 ? lut[buf[srcRow + x + 2]] : 0;
            dst[dstRow + x + 3] = a;
          }
        }
        ctx.putImageData(img, 0, 0);
        const url = c2d.toDataURL("image/png");
        _trainSpriteCache[targetV.id] = url;
        return url;
      } catch (err) {
        console.warn("captureTrainSprite failed:", err);
        return "";
      }
    };

    // Shared glowing mesh factory for station & theater marquee night lighting
    const makeGlowMesh = (geo, color, glowHex) => {
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(glowHex),
        emissiveIntensity: 0.45,
        roughness: 0.5,
      });
      const m = new THREE.Mesh(geo, mat);
      m.userData.setGlow = (v) => { if (m.material) m.material.emissiveIntensity = v; };
      return m;
    };

    // Grand Heritage Railway Station sits BEHIND the railway track (z = -36.5) so the train runs IN FRONT of it!
    // 4 GENUINELY DISTINCT architectural silhouettes that morph when the matching train approaches!
    const createThemedStation3D = () => {
      const root = new THREE.Group();
      const stMat = (c, ns = 0.22) => P3.paperMaterial({ color: c, normalMap: paper.normalMap, normalScale: ns });
      const addClockDial = (grp, x, y, z, r, rimC, faceC) => {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 16), stMat(rimC));
        rim.rotation.x = Math.PI / 2; rim.position.set(x, y, z);
        const face = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.82, 0.17, 16), stMat(faceC));
        face.rotation.x = Math.PI / 2; face.position.set(x, y, z + 0.01);
        const h1 = new THREE.Mesh(new THREE.BoxGeometry(r * 0.1, r * 0.46, 0.2), stMat("#3d3126"));
        h1.position.set(x, y + r * 0.16, z + 0.03);
        const h2 = new THREE.Mesh(new THREE.BoxGeometry(r * 0.38, r * 0.08, 0.2), stMat("#3d3126"));
        h2.position.set(x + r * 0.14, y, z + 0.042);
        grp.add(rim, face, h1, h2);
      };

      // 1) ENODEN: Countryside Heritage Timber Station (rebuilt from assets/plaza_ref/a2/prompt_3_0.jpg — cream clapboard, forest-green trim, charcoal-slate fish-scale shingles, dormer, slatted canopy, vintage hanging clock, bench & suitcases)
      const buildEnodenStation = () => {
        const grp = new THREE.Group();
        const mkStTex = (w, h, drawFn) => {
          const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
          const g = cv.getContext("2d"); drawFn(g, w, h);
          if (paper?.sheet) {
            g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.28;
            g.fillStyle = g.createPattern(paper.sheet, "repeat"); g.fillRect(0, 0, w, h); g.restore();
          }
          const t = new THREE.CanvasTexture(cv);
          t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = customAniso || 8;
          return t;
        };
        const clapTex = mkStTex(256, 256, (g, w, h) => {
          g.fillStyle = "#f2ebd8"; g.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 18) {
            g.fillStyle = y % 36 === 0 ? "rgba(232,222,198,0.45)" : "rgba(255,252,244,0.28)";
            g.fillRect(0, y, w, 16);
            g.fillStyle = "rgba(130,115,92,0.22)";
            g.fillRect(0, y + 16, w, 2);
          }
        });
        const slateTex = mkStTex(512, 256, (g, w, h) => {
          g.fillStyle = "#364048"; g.fillRect(0, 0, w, h);
          const cols = ["#4c5862", "#434f59", "#55626c", "#3e4952"];
          const rows = 7, perRow = 12, cw = w / perRow, rh = h / rows;
          for (let r = 0; r <= rows; r++) {
            const off = (r % 2) * (cw * 0.5), cy = r * rh;
            for (let c = -1; c <= perRow + 1; c++) {
              const cx = c * cw + off;
              g.fillStyle = "rgba(18,22,26,0.34)";
              g.beginPath(); g.arc(cx, cy + 3, cw * 0.52, 0, Math.PI); g.fill();
              g.fillStyle = cols[(c + perRow + r * 3) % cols.length];
              g.beginPath(); g.rect(cx - cw * 0.51, cy - rh * 0.72, cw * 1.02, rh * 0.74); g.arc(cx, cy, cw * 0.51, 0, Math.PI); g.fill();
              g.strokeStyle = "rgba(220,230,238,0.16)"; g.lineWidth = 1.1;
              g.beginPath(); g.arc(cx, cy, cw * 0.48, 0.25, Math.PI - 0.25); g.stroke();
            }
          }
        });
        const deckMat = P3.paperMaterial({ map: clapTex, color: "#e5d7bd", normalMap: paper.normalMap, normalScale: 0.34 });
        const wallMat = P3.paperMaterial({ map: clapTex, normalMap: paper.normalMap, normalScale: 0.30 });
        const greenMat = stMat("#3d6a54", 0.26);
        const woodMat = stMat("#b0865c", 0.32);
        const roofMat = P3.paperMaterial({ map: slateTex, normalMap: paper.normalMap, normalScale: 0.38 });
        const slateTexBack = slateTex.clone(); slateTexBack.needsUpdate = true; slateTexBack.center.set(0.5, 0.5); slateTexBack.rotation = Math.PI;
        const roofMatBack = P3.paperMaterial({ map: slateTexBack, normalMap: paper.normalMap, normalScale: 0.38 });
        const slateTexL = slateTex.clone(); slateTexL.needsUpdate = true; slateTexL.center.set(0.5, 0.5); slateTexL.rotation = Math.PI / 2;
        const slateTexR = slateTex.clone(); slateTexR.needsUpdate = true; slateTexR.center.set(0.5, 0.5); slateTexR.rotation = -Math.PI / 2;
        const roofMatL = P3.paperMaterial({ map: slateTexL, normalMap: paper.normalMap, normalScale: 0.38 });
        const roofMatR = P3.paperMaterial({ map: slateTexR, normalMap: paper.normalMap, normalScale: 0.38 });

        // Sandstone speckled platform base
        const deck = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.52, 4.5), deckMat);
        deck.position.set(0, 0.26, 0.15); deck.castShadow = true; deck.receiveShadow = true;
        const trimEdge = new THREE.Mesh(new THREE.BoxGeometry(13.84, 0.10, 0.18), stMat("#c4b28a"));
        trimEdge.position.set(0, 0.51, 2.34);
        grp.add(deck, trimEdge);

        // Main clapboard station hall
        const baseY = 0.52, hw = 8.4, hd = 3.2, hh = 3.15;
        const hall = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), wallMat);
        hall.position.set(-0.6, baseY + hh * 0.5, -0.35); hall.castShadow = true; hall.receiveShadow = true;
        grp.add(hall);
        // Forest-green corner trims & base band
        const baseBand = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.12, 0.18, hd + 0.12), greenMat);
        baseBand.position.set(-0.6, baseY + 0.09, -0.35);
        grp.add(baseBand);
        [-hw * 0.5, hw * 0.5].forEach((px) => [-hd * 0.5, hd * 0.5].forEach((pz) => {
          const trim = new THREE.Mesh(new THREE.BoxGeometry(0.20, hh + 0.04, 0.20), greenMat);
          trim.position.set(-0.6 + px, baseY + hh * 0.5, -0.35 + pz);
          grp.add(trim);
        }));

        // Gable triangles + pitched charcoal-slate scalloped shingle roof
        const ridgeH = 2.05, ov = 0.55;
        const gShape = new THREE.Shape();
        gShape.moveTo(-hd * 0.5, 0); gShape.lineTo(hd * 0.5, 0); gShape.lineTo(0, ridgeH); gShape.closePath();
        const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.18, bevelEnabled: false });
        gGeo.translate(0, 0, -0.09);
        [-hw * 0.5 + 0.08, hw * 0.5 - 0.08].forEach((gx) => {
          const gm = new THREE.Mesh(gGeo, wallMat);
          gm.rotation.y = Math.PI / 2;
          gm.position.set(-0.6 + gx, baseY + hh, -0.35);
          grp.add(gm);
        });
        const slopeLen = Math.hypot(hd * 0.5 + ov, ridgeH + 0.14);
        const slopeAng = Math.atan2(ridgeH, hd * 0.5);
        const rf = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.15, slopeLen), roofMat);
        rf.position.set(-0.6, baseY + hh + ridgeH * 0.5 + 0.08, -0.35 + (hd * 0.5 + ov) * 0.5);
        rf.rotation.x = slopeAng; rf.castShadow = true;
        const rb = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.15, slopeLen), roofMatBack);
        rb.position.set(-0.6 + 0.004, baseY + hh + ridgeH * 0.5 + 0.08, -0.35 - (hd * 0.5 + ov) * 0.5);
        rb.rotation.x = -slopeAng; rb.castShadow = true;
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2 + 0.06, 0.18, 0.22), stMat("#2e373e"));
        ridge.position.set(-0.6, baseY + hh + ridgeH + 0.14, -0.35);
        grp.add(rf, rb, ridge);

        // Front dormer window on slate roof
        const dorm = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 1.35), wallMat);
        dorm.position.set(1.2, baseY + hh + 0.92, 0.42); dorm.castShadow = true;
        const dRoofL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.55), roofMatL);
        dRoofL.position.set(0.80, baseY + hh + 1.58, 0.42); dRoofL.rotation.z = 0.58;
        const dRoofR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.55), roofMatR);
        dRoofR.position.set(1.60, baseY + hh + 1.58, 0.42 + 0.004); dRoofR.rotation.z = -0.58;
        const dWin = makeGlowMesh(new THREE.PlaneGeometry(0.66, 0.58), "#ffedb8", "#f0b85a");
        dWin.position.set(1.2, baseY + hh + 0.96, 1.11);
        grp.add(dorm, dRoofL, dRoofR, dWin);

        // Slatted wooden covered platform canopy & pillars with green base socks
        const canopyX = -0.6, canopyZ = 1.68, canopyW = 9.0;
        const cTop = new THREE.Mesh(new THREE.BoxGeometry(canopyW, 0.10, 1.48), stMat("#dfd5be"));
        cTop.position.set(canopyX, baseY + 2.55, canopyZ); cTop.rotation.x = 0.18; cTop.castShadow = true;
        grp.add(cTop);
        for (let sx = -4.2; sx <= 4.2; sx += 0.42) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 1.52), woodMat);
          slat.position.set(canopyX + sx, baseY + 2.54, canopyZ); slat.rotation.x = 0.18;
          grp.add(slat);
        }
        [-4.2, -1.4, 1.4, 4.2].forEach((px) => {
          const pSock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 0.24), greenMat);
          pSock.position.set(canopyX + px, baseY + 0.325, 2.22);
          const pPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.82, 0.18), woodMat);
          pPost.position.set(canopyX + px, baseY + 1.56, 2.22); pPost.castShadow = true;
          grp.add(pSock, pPost);
        });

        // Glowing ticket window + green-framed entrance door + side windows + wooden platform bench + suitcases
        const tFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.25, 0.14), greenMat);
        tFrame.position.set(-2.55, baseY + 1.42, 1.26);
        const tGlow = makeGlowMesh(new THREE.PlaneGeometry(1.16, 1.02), "#ffedb8", "#f0b85a");
        tGlow.position.set(-2.55, baseY + 1.42, 1.34);
        const tSill = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 0.28), woodMat);
        tSill.position.set(-2.55, baseY + 0.78, 1.34);
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.02, 0.14), woodMat);
        door.position.set(-0.6, baseY + 1.01, 1.26);
        const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.12, 0.10), greenMat);
        dFrame.position.set(-0.6, baseY + 1.06, 1.22);
        const rWinGlow = makeGlowMesh(new THREE.PlaneGeometry(1.56, 0.96), "#ffedb8", "#f0b85a");
        rWinGlow.position.set(1.55, baseY + 1.46, 1.34);
        const rWinFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.16, 0.14), greenMat);
        rWinFrame.position.set(1.55, baseY + 1.46, 1.26);
        grp.add(tFrame, tGlow, tSill, dFrame, door, rWinFrame, rWinGlow);

        // Waiting bench & miniature stacked leather suitcases
        const bench = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 0.56), woodMat);
        bench.position.set(1.45, baseY + 0.48, 1.72);
        const bBack = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.48, 0.08), woodMat);
        bBack.position.set(1.45, baseY + 0.76, 1.43);
        const bLegL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.46, 0.48), greenMat);
        bLegL.position.set(0.58, baseY + 0.23, 1.72);
        const bLegR = bLegL.clone(); bLegR.position.x = 2.32;
        const bag1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.36, 0.22), stMat("#8c5e3a"));
        bag1.position.set(-3.65, baseY + 0.18, 1.78); bag1.rotation.y = 0.28;
        const bag2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.30, 0.18), stMat("#a87b52"));
        bag2.position.set(-3.45, baseY + 0.15, 1.56); bag2.rotation.y = -0.18;
        grp.add(bench, bBack, bLegL, bLegR, bag1, bag2);

        // Vintage hanging round station clock on left gable wall + right-side fence rail & sign board
        const cArm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), woodMat);
        cArm.position.set(-4.8 - 0.35, baseY + 3.25, -0.35);
        grp.add(cArm);
        addClockDial(grp, -5.32, baseY + 2.86, -0.35, 0.46, "#8c6844", "#fffcf2");
        // Small wooden station signboard on right canopy
        const sBoard = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.56, 0.10), stMat("#f7f0dc"));
        sBoard.position.set(3.95, baseY + 2.02, 2.24);
        const sFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 0.08), greenMat);
        sFrame.position.set(3.95, baseY + 2.02, 2.21);
        grp.add(sFrame, sBoard);

        // Right-side heritage lamp post & side rail
        [-5.6, 5.4].forEach((lx) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 2.3, 8), greenMat);
          post.position.set(lx, baseY + 1.15, 1.95);
          const lamp = makeGlowMesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), "#ffe7a3", "#ffda75");
          lamp.position.set(lx, baseY + 2.42, 1.95);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.24, 6), stMat("#364048"));
          cap.position.set(lx, baseY + 2.70, 1.95);
          grp.add(post, lamp, cap);
        });
        registerGlow(grp);
        return grp;
      };

      // 2) SHINKANSEN (rebuilt from assets/plaza_ref/stations/prompt_0_0.jpg — white/cobalt barrel vault, skylight ribs, ticket gates, V-strut cantilevered wing canopy, asymmetrical fin clock tower & glowing departure board!)
      const buildShinkansenStation = () => {
        const grp = new THREE.Group();
        const mkSTex = (w, h, fn) => {
          const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
          const g = cv.getContext("2d"); fn(g, w, h);
          if (paper?.sheet) {
            g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.25;
            g.fillStyle = g.createPattern(paper.sheet, "repeat"); g.fillRect(0, 0, w, h); g.restore();
          }
          const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = customAniso || 8;
          return t;
        };
        const vaultTex = mkSTex(512, 256, (g, w, h) => {
          g.fillStyle = "#f4f7fb"; g.fillRect(0, 0, w, h);
          // Sky-blue translucent paper skylight grid
          const cols = 10, rows = 4, cw = w / cols, rh = h / rows;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              g.fillStyle = (c > 1 && c < cols - 2 && r > 0 && r < rows - 1) ? "#9ebcd8" : "#dce6f2";
              g.fillRect(c * cw + 3, r * rh + 3, cw - 6, rh - 6);
            }
          }
          g.strokeStyle = "#3f6ea6"; g.lineWidth = 4;
          for (let c = 0; c <= cols; c++) { g.beginPath(); g.moveTo(c * cw, 0); g.lineTo(c * cw, h); g.stroke(); }
        });
        const silverMat = stMat("#e3eaf2", 0.24);
        const whiteMat = stMat("#f7f9fc", 0.22);
        const cobaltMat = stMat("#366ca6", 0.28);
        const strutMat = stMat("#c4ced9", 0.26);
        const vaultMat = P3.paperMaterial({ map: vaultTex, normalMap: paper.normalMap, normalScale: 0.28, side: THREE.DoubleSide });

        // Multi-tier brushed-silver & cobalt-blue platform base
        const base = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.48, 4.7), silverMat);
        base.position.set(0, 0.24, 0.15); base.castShadow = true; base.receiveShadow = true;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(14.24, 0.13, 0.10), cobaltMat);
        stripe.position.set(0, 0.405, 2.48);
        grp.add(base, stripe);
        const baseY = 0.48;

        // Open bright concourse hall with back/side walls, warm interior floor, and ticket gates!
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.64, 3.05, 0.28), whiteMat);
        backWall.position.set(0.6, baseY + 1.525, -1.68); backWall.castShadow = true;
        const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.05, 3.1), whiteMat);
        sideWallL.position.set(-3.86, baseY + 1.525, -0.15);
        const sideWallR = sideWallL.clone(); sideWallR.position.x = 5.06;
        const hallGlow = makeGlowMesh(new THREE.PlaneGeometry(8.6, 2.6), "#fff4d4", "#f6cb78");
        hallGlow.position.set(0.6, baseY + 1.55, -1.52);
        grp.add(backWall, sideWallL, sideWallR, hallGlow);
        // Ticket gates row facing forward
        for (let i = 0; i < 5; i++) {
          const gate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.68), cobaltMat);
          gate.position.set(-1.0 + i * 0.78, baseY + 0.36, 0.35); gate.castShadow = true;
          grp.add(gate);
        }
        // Departure LED display board glowing overhead inside concourse (mounted on back wall brackets!)
        const board = makeGlowMesh(new THREE.BoxGeometry(3.6, 0.56, 0.14), "#163859", "#4cc3ff");
        board.position.set(0.6, baseY + 2.45, -1.05);
        [-0.85, 2.05].forEach((bx) => {
          const brk = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.62), strutMat);
          brk.position.set(bx, baseY + 2.45, -1.32); grp.add(brk);
        });
        grp.add(board);

        // Sleek arched white-and-cobalt ribbed barrel vault roof!
        const vault = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 9.6, 18, 1, true, 0, Math.PI), vaultMat);
        vault.rotation.z = Math.PI / 2;
        vault.scale.set(0.95, 1, 0.86);
        vault.position.set(0.6, baseY + 2.95, -0.15);
        vault.castShadow = true;
        grp.add(vault);
        [-4.2, -1.8, 0.6, 3.0, 5.4].forEach((rx) => {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.11, 8, 22, Math.PI), rx === -4.2 || rx === 5.4 ? cobaltMat : whiteMat);
          rib.rotation.y = Math.PI / 2;
          rib.position.set(rx, baseY + 2.95, -0.15);
          rib.scale.set(0.95, 1.06, 1);
          grp.add(rib);
        });

        // Sweeping cantilevered white-and-cobalt wing canopy on V-shaped angled struts!
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.18, 1.95), whiteMat);
        canopy.position.set(0.2, baseY + 2.55, 1.72); canopy.rotation.x = -0.10; canopy.castShadow = true;
        const cEdge = new THREE.Mesh(new THREE.BoxGeometry(12.24, 0.08, 0.16), cobaltMat);
        cEdge.position.set(0.2, baseY + 2.66, 2.66);
        grp.add(canopy, cEdge);
        [-4.4, 0.2, 4.8].forEach((px) => {
          const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.72, 0.18), strutMat);
          s1.position.set(px - 0.36, baseY + 1.28, 1.72); s1.rotation.z = 0.26; s1.castShadow = true;
          const s2 = s1.clone(); s2.position.x = px + 0.36; s2.position.z += 0.005; s2.rotation.z = -0.26;
          grp.add(s1, s2);
        });

        // Slender asymmetrical modern control fin tower on left with blue-rimmed clock dial & spire!
        const fShape = new THREE.Shape();
        fShape.moveTo(-1.1, 0); fShape.lineTo(1.1, 0); fShape.lineTo(0.85, 5.2); fShape.lineTo(-1.1, 5.95); fShape.closePath();
        const finGeo = new THREE.ExtrudeGeometry(fShape, { depth: 1.5, bevelEnabled: false });
        finGeo.translate(0, 0, -0.75);
        const finTower = new THREE.Mesh(finGeo, whiteMat);
        finTower.position.set(-5.25, baseY, 0.1); finTower.castShadow = true;
        const finTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.95, 1.58), cobaltMat);
        finTrim.position.set(-6.34, baseY + 2.98, 0.1);
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 2.1, 6), strutMat);
        spire.position.set(-6.22, baseY + 6.9, 0.1);
        grp.add(finTower, finTrim, spire);
        addClockDial(grp, -5.25, baseY + 4.25, 0.90, 0.56, "#366ca6", "#ffffff");

        // Modern platform waiting benches & tiny planter troughs
        [-2.2, 2.4].forEach((bx) => {
          const bench = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.44), stMat("#b99672"));
          bench.position.set(bx, baseY + 0.38, 1.75);
          const leg = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.24), strutMat);
          leg.position.set(bx, baseY + 0.17, 1.75);
          grp.add(bench, leg);
        });
        registerGlow(grp);
        return grp;
      };

      // 3) STEAM (rebuilt from assets/plaza_ref/stations/prompt_1_0.jpg — Victorian red-brick twin clock/bell towers, cream stone quoins, slate pyramid roofs, grand rose window, tall brick smokestack + curled paper steam!)
      const buildSteamStation = () => {
        const grp = new THREE.Group();
        const mkBTex = (w, h, fn) => {
          const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
          const g = cv.getContext("2d"); fn(g, w, h);
          if (paper?.sheet) {
            g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.28;
            g.fillStyle = g.createPattern(paper.sheet, "repeat"); g.fillRect(0, 0, w, h); g.restore();
          }
          const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = customAniso || 8;
          return t;
        };
        const brickTex = mkBTex(256, 256, (g, w, h) => {
          g.fillStyle = "#8a3a2e"; g.fillRect(0, 0, w, h);
          const pal = ["#b85846", "#a84c3c", "#c26450", "#9e4436"];
          const rows = 10, cols = 6, rw = w / cols, rh = h / rows;
          for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (rw * 0.5);
            for (let c = -1; c <= cols; c++) {
              g.fillStyle = pal[((c + cols) % pal.length + r * 2) % pal.length];
              g.beginPath(); g.roundRect(c * rw + off + 1.5, r * rh + 1.5, rw - 3, rh - 3, 2); g.fill();
            }
          }
        });
        const slateTex = mkBTex(256, 256, (g, w, h) => {
          g.fillStyle = "#343b44"; g.fillRect(0, 0, w, h);
          const pal = ["#4c5662", "#434c58", "#55606e"];
          const rows = 8, cols = 10, cw = w / cols, rh = h / rows;
          for (let r = 0; r <= rows; r++) {
            const off = (r % 2) * (cw * 0.5), cy = r * rh;
            for (let c = -1; c <= cols + 1; c++) {
              g.fillStyle = pal[(c + cols + r) % pal.length];
              g.beginPath(); g.rect(c * cw + off - cw * 0.5, cy - rh * 0.72, cw * 1.02, rh * 0.74); g.arc(c * cw + off, cy, cw * 0.51, 0, Math.PI); g.fill();
            }
          }
        });
        const slateBack = slateTex.clone(); slateBack.needsUpdate = true; slateBack.center.set(0.5, 0.5); slateBack.rotation = Math.PI;
        const brickMat = P3.paperMaterial({ map: brickTex, normalMap: paper.normalMap, normalScale: 0.38 });
        const slateMatF = P3.paperMaterial({ map: slateTex, normalMap: paper.normalMap, normalScale: 0.38 });
        const slateMatB = P3.paperMaterial({ map: slateBack, normalMap: paper.normalMap, normalScale: 0.38 });
        const creamMat = stMat("#ebdcc0", 0.24);
        const brassMat = stMat("#d6a648", 0.24);
        const woodMat = stMat("#6e482e", 0.32);

        // Sandstone platform deck
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.48, 4.7), stMat("#d8c6a6", 0.32));
        plinth.position.set(0, 0.24, 0.15); plinth.castShadow = true; plinth.receiveShadow = true;
        grp.add(plinth);
        const baseY = 0.48;

        // Twin tall square red-brick clock & bell towers with cream stone quoins & slate pyramid roofs!
        [-4.55, 4.55].forEach((tx) => {
          const tShaft = new THREE.Mesh(new THREE.BoxGeometry(2.45, 5.15, 2.55), brickMat);
          tShaft.position.set(tx, baseY + 2.575, 0.05); tShaft.castShadow = true; tShaft.receiveShadow = true;
          grp.add(tShaft);
          // Cream corner quoin trims & mid cornices
          [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
            const q = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.15, 0.24), creamMat);
            q.position.set(tx + sx * 1.18, baseY + 2.575, 0.05 + sz * 1.24); grp.add(q);
          }));
          [2.45, 5.12].forEach((cy) => {
            const band = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.22, 2.84), creamMat);
            band.position.set(tx, baseY + cy, 0.05); grp.add(band);
          });
          // Clock dial on front face + glowing lower lancet window
          addClockDial(grp, tx, baseY + 4.05, 1.38, 0.56, "#d6a648", "#fbf5e4");
          const wGlow = makeGlowMesh(new THREE.PlaneGeometry(0.66, 1.05), "#ffe8a3", "#f0b85a");
          wGlow.position.set(tx, baseY + 1.48, 1.375);
          const wFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.22, 0.10), creamMat);
          wFrame.position.set(tx, baseY + 1.48, 1.31);
          grp.add(wFrame, wGlow);
          // Open belfry piers + hanging brass bell + steep charcoal-slate pyramidal roof + golden finial!
          [-0.78, 0.78].forEach((px) => [-0.78, 0.78].forEach((pz) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.42, 0.32), brickMat);
            p.position.set(tx + px, baseY + 5.92, 0.05 + pz); grp.add(p);
          }));
          const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 0.56, 12), brassMat);
          bell.position.set(tx, baseY + 5.88, 0.05);
          const bellRod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), brassMat);
          bellRod.position.set(tx, baseY + 6.38, 0.05);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(1.98, 2.65, 4), slateMatF);
          roof.rotation.y = Math.PI / 4; roof.position.set(tx, baseY + 7.92, 0.05); roof.castShadow = true;
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), brassMat);
          orb.position.set(tx, baseY + 9.32, 0.05);
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.65, 6), brassMat);
          spire.position.set(tx, baseY + 9.68, 0.05);
          grp.add(bell, bellRod, roof, orb, spire);
        });

        // Central Victorian red-brick train hall + pitched slate roof + ridge cap + grand stained-glass rose window!
        const hall = new THREE.Mesh(new THREE.BoxGeometry(6.65, 4.45, 3.15), brickMat);
        hall.position.set(0, baseY + 2.225, -0.1); hall.castShadow = true; hall.receiveShadow = true;
        const hRoofF = new THREE.Mesh(new THREE.BoxGeometry(6.85, 0.16, 2.55), slateMatF);
        hRoofF.position.set(0, baseY + 5.20, 0.72); hRoofF.rotation.x = 0.62; hRoofF.castShadow = true;
        const hRoofB = new THREE.Mesh(new THREE.BoxGeometry(6.85, 0.16, 2.55), slateMatB);
        hRoofB.position.set(0.004, baseY + 5.20, -0.92); hRoofB.rotation.x = -0.62;
        const hRidge = new THREE.Mesh(new THREE.BoxGeometry(6.92, 0.22, 0.30), creamMat);
        hRidge.position.set(0, baseY + 5.96, -0.1);
        grp.add(hall, hRoofF, hRoofB, hRidge);
        // Grand arched stained-glass rose window + double doors & stone steps!
        const rRim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.12, 8, 22), creamMat);
        rRim.position.set(0, baseY + 3.25, 1.54);
        const rGlass = makeGlowMesh(new THREE.CircleGeometry(1.00, 22), "#ffedb8", "#f0b85a");
        rGlass.position.set(0, baseY + 3.25, 1.50);
        grp.add(rRim, rGlass);
        for (let i = 0; i < 4; i++) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.96, 0.08), stMat("#4a423e"));
          sp.position.set(0, baseY + 3.25, 1.56 + i * 0.005); sp.rotation.z = (i * Math.PI) / 4; grp.add(sp);
        }
        [-0.95, 0.95].forEach((dx) => {
          const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.88, 0.14), creamMat);
          dFrame.position.set(dx, baseY + 0.94, 1.52);
          const dPanel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.62, 0.18), woodMat);
          dPanel.position.set(dx, baseY + 0.81, 1.55);
          grp.add(dFrame, dPanel);
        });
        const steps = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 0.82), creamMat);
        steps.position.set(0, baseY + 0.12, 1.88); grp.add(steps);

        // Tall tapered red-brick smokestack + curling cream paper steam puffs!
        const stBase = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.25, 1.48), brickMat);
        stBase.position.set(6.05, baseY + 1.125, -0.55); stBase.castShadow = true;
        const stShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 5.15, 8), brickMat);
        stShaft.position.set(6.05, baseY + 4.65, -0.55); stShaft.castShadow = true;
        const stCap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.24, 1.06), creamMat);
        stCap.position.set(6.05, baseY + 7.28, -0.55);
        const steamMat = P3.paperMaterial({ color: "#f7eed6", normalMap: paper.normalMap, normalScale: 0.14, side: THREE.DoubleSide });
        const puff1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 8, 16, Math.PI * 1.45), steamMat);
        puff1.position.set(6.18, baseY + 7.88, -0.55); puff1.rotation.z = 0.6;
        const puff2 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 14, Math.PI * 1.5), steamMat);
        puff2.position.set(6.52, baseY + 8.56, -0.55); puff2.rotation.z = -2.1;
        grp.add(stBase, stShaft, stCap, puff1, puff2);

        // Brass vintage platform lanterns
        [-2.8, 2.8].forEach((lx) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.75, 8), stMat("#3a322e"));
          post.position.set(lx, baseY + 0.875, 2.15);
          const lmp = makeGlowMesh(new THREE.SphereGeometry(0.18, 8, 8), "#ffe596", "#f4b848");
          lmp.position.set(lx, baseY + 1.85, 2.15);
          grp.add(post, lmp);
        });
        registerGlow(grp);
        return grp;
      };

      // 4) FREIGHT (rebuilt from assets/plaza_ref/stations/prompt_2_0.jpg — raised wooden loading dock + ramp, cedar & olive clapboard warehouse, dark corrugated slate gable roof, sliding barn doors, jib crane, crates, sacks, barrels & warm dock lantern!)
      const buildFreightStation = () => {
        const grp = new THREE.Group();
        const mkFTex = (w, h, fn) => {
          const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
          const g = cv.getContext("2d"); fn(g, w, h);
          if (paper?.sheet) {
            g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.28;
            g.fillStyle = g.createPattern(paper.sheet, "repeat"); g.fillRect(0, 0, w, h); g.restore();
          }
          const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = customAniso || 8;
          return t;
        };
        const clapTex = mkFTex(256, 256, (g, w, h) => {
          g.fillStyle = "#8a9972"; g.fillRect(0, 0, w, h);
          g.fillStyle = "#a87e58"; g.fillRect(0, h * 0.62, w, h * 0.38);
          for (let y = 0; y < h; y += 16) {
            g.fillStyle = "rgba(48,40,28,0.26)"; g.fillRect(0, y + 14, w, 2);
          }
        });
        const corrTex = mkFTex(256, 256, (g, w, h) => {
          g.fillStyle = "#48525c"; g.fillRect(0, 0, w, h);
          for (let x = 0; x < w; x += 12) {
            g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x, 0, 5, h);
            g.fillStyle = "rgba(18,22,26,0.28)"; g.fillRect(x + 9, 0, 3, h);
          }
        });
        const deckMat = stMat("#b08d66", 0.36);
        const timberMat = stMat("#7a5838", 0.34);
        const oliveMat = stMat("#7e8e66", 0.32);
        const wallMat = P3.paperMaterial({ map: clapTex, normalMap: paper.normalMap, normalScale: 0.36 });
        const roofMat = P3.paperMaterial({ map: corrTex, normalMap: paper.normalMap, normalScale: 0.40 });

        // Raised planked wooden loading dock on timber pilings + front loading ramp!
        const dockDeck = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.24, 4.4), deckMat);
        dockDeck.position.set(0, 0.62, 0.15); dockDeck.castShadow = true; dockDeck.receiveShadow = true;
        grp.add(dockDeck);
        for (let px = -6.2; px <= 6.2; px += 2.48) {
          [-1.7, 2.0].forEach((pz) => {
            const pile = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.24), timberMat);
            pile.position.set(px, 0.28, pz); grp.add(pile);
          });
        }
        const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.16, 2.35), deckMat);
        ramp.position.set(-7.68, 0.31, 0.15); ramp.rotation.z = 0.38; ramp.receiveShadow = true;
        grp.add(ramp);
        const baseY = 0.74;

        // Weathered cedar & olive-green clapboard cargo warehouse
        const hw = 9.2, hd = 3.1, hh = 3.25;
        const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), wallMat);
        body.position.set(-0.6, baseY + hh * 0.5, -0.45); body.castShadow = true; body.receiveShadow = true;
        grp.add(body);
        const gShape = new THREE.Shape();
        gShape.moveTo(-hd * 0.5, 0); gShape.lineTo(hd * 0.5, 0); gShape.lineTo(0, 2.05); gShape.closePath();
        const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.20, bevelEnabled: false });
        gGeo.translate(0, 0, -0.10);
        [-hw * 0.5 + 0.08, hw * 0.5 - 0.08].forEach((gx) => {
          const gMesh = new THREE.Mesh(gGeo, wallMat);
          gMesh.rotation.y = Math.PI / 2; gMesh.position.set(-0.6 + gx, baseY + hh, -0.45); grp.add(gMesh);
        });
        const fSlopeAng = Math.atan2(2.05, 1.55);
        const fSlopeLen = Math.hypot(1.55 + 0.48, 2.05 + 0.635);
        const fOffZ = (1.55 + 0.48) * 0.5;
        const rf = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.9, 0.14, fSlopeLen), roofMat);
        rf.position.set(-0.6, baseY + hh + 0.75, -0.45 + fOffZ + 0.05); rf.rotation.x = fSlopeAng; rf.castShadow = true;
        const rb = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.9, 0.14, fSlopeLen), roofMat);
        rb.position.set(-0.6 + 0.004, baseY + hh + 0.75, -0.45 - fOffZ - 0.05); rb.rotation.x = -fSlopeAng;
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.96, 0.20, 0.28), stMat("#c4ae92"));
        ridge.position.set(-0.6, baseY + hh + 2.05 + 0.08, -0.45);
        grp.add(rf, rb, ridge);

        // Wide double sliding barn cargo doors on front + hanging glowing dock lantern!
        [-1.8, 1.4].forEach((dx) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.14), timberMat);
          rail.position.set(dx, baseY + 2.30, 1.16);
          const door = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.26, 0.14), oliveMat);
          door.position.set(dx, baseY + 1.13, 1.12);
          const split = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.26, 0.16), timberMat);
          split.position.set(dx, baseY + 1.13, 1.13);
          grp.add(rail, door, split);
        });
        const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.44), timberMat);
        lArm.position.set(-3.4, baseY + 2.25, 1.28);
        const dockLantern = makeGlowMesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), "#ffe596", "#f4b848");
        dockLantern.position.set(-3.4, baseY + 2.04, 1.44);
        grp.add(lArm, dockLantern);

        // Swinging overhead wooden jib crane arm w/ pulley & hook on right end!
        const cMast = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.85, 0.22), timberMat);
        cMast.position.set(4.15, baseY + 1.425, 0.25); cMast.castShadow = true;
        const cArm = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.18, 0.18), timberMat);
        cArm.position.set(5.18, baseY + 2.75, 0.25); cArm.castShadow = true;
        const cBrace = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.14), timberMat);
        cBrace.position.set(4.68, baseY + 2.25, 0.25); cBrace.rotation.z = 0.72;
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 6), stMat("#3d3632"));
        cable.position.set(6.08, baseY + 2.02, 0.25);
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 10, Math.PI * 1.4), stMat("#6e655e"));
        hook.position.set(6.08, baseY + 1.25, 0.25);
        grp.add(cMast, cArm, cBrace, cable, hook);

        // Stacked wooden shipping crates, burlap grain sacks & banded wooden barrels!
        [[4.85, 0.34, 1.35, 0.68], [5.52, 0.28, 1.35, 0.56], [-4.35, 0.32, 1.65, 0.64], [-4.35, 0.90, 1.65, 0.52]].forEach(([cx, cy, cz, cs]) => {
          const cr = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), stMat("#c69a68"));
          cr.position.set(cx, baseY + cy, cz); cr.castShadow = true; grp.add(cr);
        });
        [[2.95, 1.48], [3.48, 1.56]].forEach(([sx, sz]) => {
          const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.66, 8), stMat("#d6bc92"));
          sack.position.set(sx, baseY + 0.33, sz); sack.castShadow = true; grp.add(sack);
        });
        [[5.15, -0.35], [5.85, -0.25]].forEach(([bx, bz]) => {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.78, 10), stMat("#8c6240"));
          bar.position.set(bx, baseY + 0.39, bz); bar.castShadow = true;
          const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 10), stMat("#4a433d"));
          hoop.position.set(bx, baseY + 0.58, bz);
          grp.add(bar, hoop);
        });
        registerGlow(grp);
        return grp;
      };

      const themeGroups = {
        enoden: buildEnodenStation(),
        shinkansen: buildShinkansenStation(),
        steam: buildSteamStation(),
        freight: buildFreightStation(),
      };
      Object.values(themeGroups).forEach((g) => {
        g.visible = false;
        root.add(g);
      });

      let currentStyle = "enoden";
      const setStyle = (id) => {
        const key = themeGroups[id] ? id : "enoden";
        currentStyle = key;
        Object.entries(themeGroups).forEach(([k, g]) => { g.visible = (k === key); });
        return currentStyle;
      };
      setStyle(getTrainVariant().id);

      return { group: root, setStyle, getStyle: () => currentStyle };
    };
    const stationCtrl = createThemedStation3D();
    const stationShelter = stationCtrl.group;
    stationShelter.scale.setScalar(1.5);
    const stationHinge = addHinged(stationShelter, 10.0, -39.0, 0, 0, 0, 0.2);

    // Three Grounded Arched Wooden Bridges spanning both sandy banks + Floating Paper Sailboat!
    const makeArchedBridge = (x, z, yaw, seed) => {
      const bridgeRail = P2.drawnPiece((gg, ink) => {
        gg.fillStyle = ink("#c99f74");
        P2.draw2.poly(gg, [
          [-6.2, 0], [6.2, 0], [6.2, 1.0], [4.0, 1.55], [1.8, 2.02], [0, 2.18],
          [-1.8, 2.02], [-4.0, 1.55], [-6.2, 1.0],
        ]);
        gg.fillStyle = ink("#9e7650", "print");
        for (let k = -5.2; k <= 5.2; k += 1.3) {
          const archDrop = (k / 6.2) * (k / 6.2) * 0.95;
          P2.draw2.rect(gg, k - 0.14, 0.15, 0.28, Math.max(0.65, 1.65 - archDrop), 0.04);
        }
      }, { w: 12.8, h: 2.5, res: 38, name: "bridge" });
      const bg = new THREE.Group();
      const m1 = P3.makeCard(bridgeRail[0], { paint: bridgeRail[1], paper, thickness: 0.12, ink: "#594335", pxPerUnit: 28, seed, back: "mirror" });
      m1.position.z = 1.48;
      const m2 = P3.makeCard(bridgeRail[0], { paper, thickness: 0.12, materials: m1.material });
      m2.position.z = -1.48;
      const deckMat = P3.paperMaterial({ color: "#e3cba8", normalMap: paper.normalMap, normalScale: 0.2 });
      const postMat = P3.paperMaterial({ color: "#8c6849", normalMap: paper.normalMap, normalScale: 0.22 });
      // Continuous arched plank deck anchored cleanly onto north & south banks (y=0.05 at ends -> 0.92 crest)
      const segs = 14;
      const span = 12.2;
      const segLen = span / segs;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const tm = (t0 + t1) * 0.5;
        const x0 = -span * 0.5 + t0 * span;
        const x1 = -span * 0.5 + t1 * span;
        const y0 = 0.04 + 0.88 * Math.sin(t0 * Math.PI);
        const y1 = 0.04 + 0.88 * Math.sin(t1 * Math.PI);
        const plank = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.12, 0.16, 3.04), deckMat);
        plank.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0);
        plank.rotation.z = Math.atan2(y1 - y0, x1 - x0);
        plank.castShadow = true; plank.receiveShadow = true;
        bg.add(plank);
      }
      // Four grounded bank abutment posts anchoring both ends firmly into the soil
      [[-5.95, 1.46], [-5.95, -1.46], [5.95, 1.46], [5.95, -1.46]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.28), postMat);
        post.position.set(px, 0.52, pz);
        post.castShadow = true; post.receiveShadow = true;
        bg.add(post);
      });
      bg.add(m1, m2);
      bg.position.set(x, 0, z); bg.rotation.y = yaw;
      world.add(bg);
    };
    makeArchedBridge(-22.5, -21.8, 1.86, 150);
    makeArchedBridge(22.6, -22.3, 1.28, 155);
    makeArchedBridge(0.0, -21.0, 1.57, 158);

    const buildBoat3D = () => {
      const grp = new THREE.Group();
      const hullMat = P3.paperMaterial({ color: "#b88458", normalMap: paper.normalMap, normalScale: 0.24 });
      const deckMat = P3.paperMaterial({ color: "#dfbe96", normalMap: paper.normalMap, normalScale: 0.2 });
      const hullShape = new THREE.Shape();
      hullShape.moveTo(-1.55, 0.72);
      hullShape.lineTo(1.55, 0.72);
      hullShape.lineTo(1.05, 0.04);
      hullShape.lineTo(-1.05, 0.04);
      hullShape.closePath();
      const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
        depth: 0.95, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2,
      });
      hullGeo.translate(0, 0, -0.475);
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.castShadow = true;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.98), deckMat);
      bench.position.set(0, 0.72, 0);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.05, 8), hullMat);
      mast.position.set(-0.08, 1.55, 0); mast.castShadow = true;
      const sailShape = new THREE.Shape();
      sailShape.moveTo(0, 0);
      sailShape.lineTo(1.22, 0.25);
      sailShape.lineTo(0, 1.68);
      sailShape.closePath();
      const sailGeo = new THREE.ExtrudeGeometry(sailShape, { depth: 0.05, bevelEnabled: false });
      sailGeo.translate(0, 0, -0.025);
      const sail = new THREE.Mesh(sailGeo, P3.paperMaterial({ color: "#fcf5e6", normalMap: paper.normalMap, normalScale: 0.16 }));
      sail.position.set(-0.04, 0.88, 0); sail.rotation.y = 0.14; sail.castShadow = true;
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.06), P3.paperMaterial({ color: "#d47c6a" }));
      flag.position.set(0.14, 2.48, 0);
      grp.add(hull, bench, mast, sail, flag);
      return grp;
    };
    const boatMesh = buildBoat3D();
    boatMesh.position.set(-9.5, 0.08, -21.4);
    world.add(boatMesh);

    // === 3. SPACIOUS SCATTERED VILLAGE DISTRICTS (THEMED 3D ARCHITECTURAL LANDMARKS!) ===
    const bMat = (c, ns = 0.22) => P3.paperMaterial({ color: c, normalMap: paper.normalMap, normalScale: ns });
    const addSignPedestal = (grp, y, w = 2.6, d = 1.1) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), bMat("#7a5438"));
      base.position.set(0, y, 0); base.castShadow = true;
      grp.add(base);
    };
    const addAwning = (grp, w, y, z, colA = "#d47c6a", colB = "#fdf6e6", _seed = 180) => {
      const awGrp = new THREE.Group();
      const stripes = Math.max(5, Math.round(w / 0.48));
      const sw = w / stripes;
      for (let i = 0; i < stripes; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.98, 0.08, 1.05), bMat(i % 2 === 0 ? colA : colB));
        slat.position.set(-w / 2 + sw * (i + 0.5), 0, 0);
        slat.rotation.x = 0.34;
        slat.castShadow = true;
        awGrp.add(slat);
        const val = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.98, 0.2, 0.07), bMat(i % 2 === 0 ? colA : colB));
        val.position.set(-w / 2 + sw * (i + 0.5), -0.25, 0.49);
        awGrp.add(val);
      }
      [-w * 0.42, w * 0.42].forEach((bx) => {
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.86), bMat("#7a5438"));
        br.position.set(bx, -0.14, 0.02);
        br.rotation.x = -0.28;
        awGrp.add(br);
      });
      awGrp.position.set(0, y, z);
      grp.add(awGrp);
    };
    const addChimney = (grp, x, y, z, col = "#b85c4e") => {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.55, 0.68), bMat(col));
      ch.position.set(x, y, z); ch.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), bMat("#7a5438"));
      cap.position.set(x, y + 0.82, z);
      const puff1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), bMat("#faf5ea", 0.14));
      puff1.position.set(x, y + 1.32, z);
      const puff2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), bMat("#faf5ea", 0.14));
      puff2.position.set(x + 0.18, y + 1.72, z - 0.1);
      grp.add(ch, cap, puff1, puff2);
    };

    // === Shared Papercraft Concept Builder Kit (matte cardstock + paper fiber multiply + customAniso — NEVER touch sharedCache!) ===
    const mkPaperTex = (w, h, drawFn, repeatX = 1, repeatY = 1) => {
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      const g = cv.getContext("2d");
      drawFn(g, w, h);
      if (paper?.sheet) {
        g.save();
        g.globalCompositeOperation = "multiply";
        g.globalAlpha = 0.28;
        g.fillStyle = g.createPattern(paper.sheet, "repeat");
        g.fillRect(0, 0, w, h);
        g.restore();
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = customAniso || 8;
      if (repeatX > 1 || repeatY > 1) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
      }
      return tex;
    };
    const mkPaperMat = (opts = {}) => P3.paperMaterial({
      normalMap: paper?.normalMap || null,
      normalScale: opts.normalScale ?? 0.40,
      ...opts,
    });
    const mkWallTex = (topHex, botHex, seed = 1, w = 256, h = 256, edgeHex = "rgba(150,126,96,0.24)") => mkPaperTex(w, h, (g, cw, ch) => {
      const rng = P2.rng(seed);
      const grad = g.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, topHex); grad.addColorStop(1, botHex);
      g.fillStyle = grad; g.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 38; i++) {
        g.fillStyle = i % 2 ? "rgba(195,172,138,0.12)" : "rgba(255,252,245,0.18)";
        g.beginPath(); g.ellipse(rng() * cw, rng() * ch, 18 + rng() * 34, 12 + rng() * 24, rng(), 0, Math.PI * 2); g.fill();
      }
      g.strokeStyle = edgeHex; g.lineWidth = 4; g.strokeRect(2, 2, cw - 4, ch - 4);
    });
    const mkBrickTex = (mortarHex, palette, rows = 4, perRow = 8, w = 256, h = 128, rx = 1, ry = 1) => mkPaperTex(w, h, (g, cw, ch) => {
      g.fillStyle = mortarHex; g.fillRect(0, 0, cw, ch);
      const rw = cw / perRow, rh = ch / rows;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= perRow; c++) {
          const bx = c * rw + off + 1.8, by = r * rh + 1.8;
          g.fillStyle = palette[((c + perRow) % palette.length + r * 2) % palette.length];
          g.beginPath(); g.roundRect(bx, by, rw - 3.6, rh - 3.6, 2.5); g.fill();
          g.strokeStyle = "rgba(255,250,238,0.34)"; g.lineWidth = 1.0;
          g.beginPath(); g.moveTo(bx + 1.2, by + rh - 5); g.lineTo(bx + 1.2, by + 1.2); g.lineTo(bx + rw - 5, by + 1.2); g.stroke();
          g.strokeStyle = "rgba(74,56,42,0.28)"; g.lineWidth = 1.0;
          g.beginPath(); g.roundRect(bx, by, rw - 3.6, rh - 3.6, 2.5); g.stroke();
        }
      }
    }, rx, ry);
    const mkShingleTex = (baseHex, palette, rows = 7, perRow = 10, w = 512, h = 256, rotRad = 0) => {
      const tex = mkPaperTex(w, h, (g, cw, ch) => {
        g.fillStyle = baseHex; g.fillRect(0, 0, cw, ch);
        const sw = cw / perRow, sh = ch / rows;
        for (let r = 0; r <= rows; r++) {
          const off = (r % 2) * (sw * 0.5);
          const cy = r * sh;
          for (let c = -1; c <= perRow + 1; c++) {
            const cx = c * sw + off;
            g.fillStyle = "rgba(28,20,16,0.30)";
            g.beginPath(); g.arc(cx, cy + 3.5, sw * 0.53, 0, Math.PI); g.fill();
            g.fillStyle = palette[(c + perRow + r * 3) % palette.length];
            g.beginPath(); g.rect(cx - sw * 0.52, cy - sh * 0.72, sw * 1.04, sh * 0.74); g.arc(cx, cy, sw * 0.52, 0, Math.PI); g.fill();
            g.strokeStyle = "rgba(255,250,238,0.18)"; g.lineWidth = 1.3;
            g.beginPath(); g.arc(cx, cy, sw * 0.48, 0.25, Math.PI - 0.25); g.stroke();
            g.strokeStyle = "rgba(42,30,24,0.38)"; g.lineWidth = 1.4;
            g.beginPath(); g.arc(cx, cy, sw * 0.52, 0, Math.PI); g.stroke();
          }
        }
      });
      if (rotRad) {
        tex.center.set(0.5, 0.5);
        tex.rotation = rotRad;
      }
      return tex;
    };
    const mkShingleMatSet = (baseHex, palette, rows = 7, perRow = 10, w = 512, h = 256, normalScale = 0.38) => {
      const fTex = mkShingleTex(baseHex, palette, rows, perRow, w, h, 0);
      const cloneMat = (rad) => {
        const t = fTex.clone(); t.needsUpdate = true; t.center.set(0.5, 0.5); t.rotation = rad;
        return mkPaperMat({ map: t, normalScale });
      };
      return { f: mkPaperMat({ map: fTex, normalScale }), b: cloneMat(Math.PI), l: cloneMat(Math.PI / 2), r: cloneMat(-Math.PI / 2) };
    };
    const mkAwningTex = (colA, colB, stripes = 9, w = 512, h = 128) => mkPaperTex(w, h, (g, cw, ch) => {
      const sw = cw / stripes;
      for (let i = 0; i < stripes; i++) {
        g.fillStyle = i % 2 === 0 ? colA : colB;
        g.fillRect(i * sw, 0, sw + 0.5, ch);
        g.strokeStyle = "rgba(92,68,50,0.20)"; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(i * sw, 0); g.lineTo(i * sw, ch); g.stroke();
      }
      const shade = g.createLinearGradient(0, 0, 0, ch);
      shade.addColorStop(0, "rgba(48,32,24,0.16)");
      shade.addColorStop(0.55, "rgba(255,250,240,0)");
      shade.addColorStop(1, "rgba(48,32,24,0.12)");
      g.fillStyle = shade; g.fillRect(0, 0, cw, ch);
    });
    const addScallopedAwning = (grp, w, d, colA, colB, x, y, z, ry = 0, slope = 0.44, stripes = 7) => {
      const aw = new THREE.Group();
      const tex = mkAwningTex(colA, colB, stripes);
      const canopyMat = mkPaperMat({ map: tex, normalScale: 0.28 });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), canopyMat);
      canopy.rotation.x = slope;
      canopy.position.set(0, 0, d * 0.42);
      canopy.castShadow = true; canopy.receiveShadow = true;
      aw.add(canopy);
      const sw = w / stripes;
      const dropY = -Math.sin(slope) * (d * 0.5) - 0.01;
      const lipZ = d * 0.42 + Math.cos(slope) * (d * 0.5);
      const tabGeo = new THREE.CircleGeometry(sw * 0.50, 12, Math.PI, Math.PI);
      for (let i = 0; i < stripes; i++) {
        const tCol = i % 2 === 0 ? colA : colB;
        const tabMat = mkPaperMat({ color: tCol, normalScale: 0.22, side: THREE.DoubleSide });
        const tab = new THREE.Mesh(tabGeo, tabMat);
        tab.position.set(-w * 0.5 + sw * (i + 0.5), dropY - sw * 0.06, lipZ + 0.01);
        aw.add(tab);
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(sw * 0.99, 0.14), tabMat);
        strip.position.set(-w * 0.5 + sw * (i + 0.5), dropY + 0.01, lipZ + 0.014);
        aw.add(strip);
      }
      aw.position.set(x, y, z);
      aw.rotation.y = ry;
      grp.add(aw);
      return aw;
    };
    const addArchedWin3D = (grp, w, h, x, y, z, ry = 0, frameCol = "#8a6748", glassCol = "#ffe8a3", glowCol = "#f0b85a", sill = true) => {
      const wg = new THREE.Group();
      const fMat = mkPaperMat({ color: frameCol, normalScale: 0.24 });
      const r = w * 0.5;
      const rectH = Math.max(0.15, h - r);
      // Outer arch frame backing
      const archShape = new THREE.Shape();
      archShape.moveTo(-r - 0.07, -rectH * 0.5 - 0.04);
      archShape.lineTo(r + 0.07, -rectH * 0.5 - 0.04);
      archShape.lineTo(r + 0.07, rectH * 0.5);
      archShape.absarc(0, rectH * 0.5, r + 0.07, 0, Math.PI, false);
      archShape.closePath();
      const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape, { depth: 0.09, bevelEnabled: false }), fMat);
      frame.position.z = -0.02;
      wg.add(frame);
      // Warm glowing glass
      const gTop = makeGlowMesh(new THREE.CircleGeometry(r - 0.03, 14, 0, Math.PI), glassCol, glowCol);
      gTop.position.set(0, rectH * 0.5, 0.085);
      const gBot = makeGlowMesh(new THREE.PlaneGeometry(w - 0.06, rectH), glassCol, glowCol);
      gBot.position.set(0, 0, 0.085);
      wg.add(gTop, gBot);
      // Muntin bars
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, h - 0.08, 0.04), fMat);
      vBar.position.set(0, (h - rectH) * 0.2, 0.095);
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.055, 0.04), fMat);
      hBar.position.set(0, rectH * 0.1, 0.102);
      wg.add(vBar, hBar);
      if (sill) {
        const sMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.11, 0.22), mkPaperMat({ color: "#e8dcc4", normalScale: 0.26 }));
        sMesh.position.set(0, -rectH * 0.5 - 0.06, 0.06);
        wg.add(sMesh);
      }
      wg.position.set(x, y, z); wg.rotation.y = ry;
      grp.add(wg);
      return wg;
    };
    const addRectWin3D = (grp, w, h, x, y, z, ry = 0, frameCol = "#8a6748", glassCol = "#ffe8a3", glowCol = "#f0b85a", cols = 2, rows = 2, sill = true) => {
      const wg = new THREE.Group();
      const fMat = mkPaperMat({ color: frameCol, normalScale: 0.24 });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.10), fMat);
      wg.add(frame);
      const glass = makeGlowMesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), glassCol, glowCol);
      glass.position.z = 0.06;
      wg.add(glass);
      for (let c = 1; c < cols; c++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.04), fMat);
        b.position.set(-w * 0.5 + (w / cols) * c, 0, 0.072);
        wg.add(b);
      }
      for (let r = 1; r < rows; r++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.04), fMat);
        b.position.set(0, -h * 0.5 + (h / rows) * r, 0.079);
        wg.add(b);
      }
      if (sill) {
        const sMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.10, 0.22), mkPaperMat({ color: "#e8dcc4", normalScale: 0.24 }));
        sMesh.position.set(0, -h * 0.5 - 0.08, 0.06);
        wg.add(sMesh);
      }
      wg.position.set(x, y, z); wg.rotation.y = ry;
      grp.add(wg);
      return wg;
    };
    const addPottedPlant3D = (grp, x, y, z, sc = 1, style = "leaf", seed = 1) => {
      const pg = new THREE.Group();
      const potMat = mkPaperMat({ color: "#c27d58", normalScale: 0.28 });
      const rimMat = mkPaperMat({ color: "#d48d68", normalScale: 0.24 });
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.38, 10), potMat);
      pot.position.y = 0.19; pot.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.29, 0.09, 10), rimMat);
      rim.position.y = 0.37;
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 10), mkPaperMat({ color: "#5e4532" }));
      soil.position.y = 0.38;
      pg.add(pot, rim, soil);
      if (style === "cactus") {
        const cMat = mkPaperMat({ color: "#688c5c", normalScale: 0.30 });
        for (let i = 0; i < 4; i++) {
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.56, 8), cMat);
          rib.scale.set(0.55, 1, 1);
          rib.rotation.y = (i * Math.PI) / 4;
          rib.position.y = 0.64; rib.castShadow = true;
          pg.add(rib);
        }
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), cMat);
        top.position.y = 0.88;
        pg.add(top);
      } else if (style === "cypress") {
        const cCols = ["#5b7f52", "#6b915f", "#4f7148"];
        for (let i = 0; i < 3; i++) {
          const cone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 - i * 0.06, 0), mkPaperMat({ color: cCols[i], normalScale: 0.32 }));
          cone.scale.set(0.85, 1.45, 0.85);
          cone.position.y = 0.62 + i * 0.34;
          cone.rotation.y = i * 0.8;
          cone.castShadow = true;
          pg.add(cone);
        }
      } else {
        const rng = P2.rng(seed);
        const lCols = ["#6b8f55", "#7ea463", "#587846"];
        const count = style === "herb" ? 9 : 6;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + rng() * 0.3;
          const lf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42 + rng() * 0.18, 0.045), mkPaperMat({ color: lCols[i % 3], normalScale: 0.24 }));
          lf.position.set(Math.cos(a) * 0.10, 0.58 + rng() * 0.10, Math.sin(a) * 0.10);
          lf.rotation.set(0.32 + rng() * 0.2, a, (rng() - 0.5) * 0.25);
          lf.castShadow = true;
          pg.add(lf);
        }
      }
      pg.position.set(x, y, z);
      pg.scale.setScalar(sc);
      grp.add(pg);
      return pg;
    };
    const addGablePanel = (grp, span, h, thick, mat, x, y, z, ry = 0) => {
      const s = new THREE.Shape();
      s.moveTo(-span * 0.5, 0); s.lineTo(span * 0.5, 0); s.lineTo(0, h); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
      geo.translate(0, 0, -thick * 0.5);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.y = ry;
      m.castShadow = true; m.receiveShadow = true;
      grp.add(m);
      return m;
    };

    // 🏛️ 1) Town Hall (rebuilt from assets/plaza_ref/a1/prompt_0_0.jpg — sage-green shingle gable, golden bell cupola, pediment clock, fluted portico)
    const buildTownhall3D = () => {
      const grp = new THREE.Group();
      const plinthTex = mkBrickTex("#a8a49c", ["#cbc7bf", "#bfb9b0", "#d4d0c8", "#b5afa5"], 2, 14, 512, 64);
      const plinthMat = mkPaperMat({ map: plinthTex, normalScale: 0.36 });
      const plinthSideMat = mkPaperMat({ color: "#c2bdb4", normalScale: 0.34 });
      const wallMat = mkPaperMat({ map: mkWallTex("#fcf6e8", "#eee4cd", 101), normalScale: 0.30 });
      const trimMat = mkPaperMat({ color: "#f7eedb", normalScale: 0.24 });
      const goldMat = mkPaperMat({ color: "#d6ad58", normalScale: 0.28 });
      const woodMat = mkPaperMat({ color: "#9c6d48", normalScale: 0.34 });
      const sagePal = ["#8ea688", "#9eb596", "#80987a", "#a7bc9f"];
      const thRoof = mkShingleMatSet("#5f755a", sagePal, 6, 12, 512, 256, 0.38);
      const thCross = mkShingleMatSet("#5f755a", sagePal, 6, 8, 256, 256, 0.38);

      // Two-tier layered sandstone plinth + front steps
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.36, 7.0), plinthMat);
      p1.position.set(0, 0.18, 0.35); p1.castShadow = true; p1.receiveShadow = true;
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.34, 6.2), plinthMat);
      p2.position.set(0, 0.53, 0.22); p2.castShadow = true; p2.receiveShadow = true;
      const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.18, 0.9), plinthSideMat);
      step1.position.set(0, 0.45, 3.35);
      const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.55), plinthSideMat);
      step2.position.set(0, 0.59, 3.12);
      grp.add(p1, p2, step1, step2);

      // Main ivory civic hall + corner pilasters + cornice
      const baseY = 0.70, hw = 8.4, hd = 4.6, hh = 4.15;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), wallMat);
      hall.position.set(0, baseY + hh * 0.5, 0); hall.castShadow = true; hall.receiveShadow = true;
      grp.add(hall);
      const baseSkirt = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.16, 0.22, hd + 0.16), plinthSideMat);
      baseSkirt.position.set(0, baseY + 0.11, 0);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.28, 0.22, hd + 0.28), trimMat);
      cornice.position.set(0, baseY + hh + 0.04, 0);
      grp.add(baseSkirt, cornice);
      [-hw * 0.5, hw * 0.5].forEach((px) => [-hd * 0.5, hd * 0.5].forEach((pz) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, hh + 0.06, 0.32), trimMat);
        pil.position.set(px, baseY + hh * 0.5, pz);
        grp.add(pil);
      }));

      // Left & right gable walls + pitched sage-green scalloped roofs
      const ridgeH = 2.65, overhang = 0.42;
      const slopeLen = Math.hypot(hd * 0.5 + overhang, ridgeH + 0.14);
      const slopeAng = Math.atan2(ridgeH, hd * 0.5);
      addGablePanel(grp, hd, ridgeH, 0.22, wallMat, -hw * 0.5 + 0.1, baseY + hh, 0, Math.PI / 2);
      addGablePanel(grp, hd, ridgeH, 0.22, wallMat, hw * 0.5 - 0.1, baseY + hh, 0, Math.PI / 2);
      const rFront = new THREE.Mesh(new THREE.BoxGeometry(hw + overhang * 2, 0.16, slopeLen), thRoof.f);
      rFront.position.set(0, baseY + hh + ridgeH * 0.5 + 0.06, (hd * 0.5 + overhang) * 0.5);
      rFront.rotation.x = slopeAng; rFront.castShadow = true; rFront.receiveShadow = true;
      const rBack = new THREE.Mesh(new THREE.BoxGeometry(hw + overhang * 2, 0.16, slopeLen), thRoof.b);
      rBack.position.set(0.004, baseY + hh + ridgeH * 0.5 + 0.06, -(hd * 0.5 + overhang) * 0.5);
      rBack.rotation.x = -slopeAng; rBack.castShadow = true; rBack.receiveShadow = true;
      const ridgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, hw + overhang * 2 + 0.08, 8), mkPaperMat({ color: "#7d9677" }));
      ridgeCap.rotation.z = Math.PI / 2;
      ridgeCap.position.set(0, baseY + hh + ridgeH + 0.14, 0);
      grp.add(rFront, rBack, ridgeCap);

      // Front classical portico: 2 fluted columns + entablature + clock pediment + cross-gable sage roof
      const pZ = hd * 0.5 + 0.82;
      [-1.45, 1.45].forEach((cx) => {
        const cp = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.54), trimMat);
        cp.position.set(cx, baseY + 0.12, pZ);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.23, 3.15, 12), trimMat);
        col.position.set(cx, baseY + 1.82, pZ); col.castShadow = true;
        const cc = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.56), trimMat);
        cc.position.set(cx, baseY + 3.48, pZ);
        grp.add(cp, col, cc);
      });
      const entab = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.42, 1.15), trimMat);
      entab.position.set(0, baseY + 3.78, pZ - 0.15); entab.castShadow = true;
      grp.add(entab);
      const pedH = 1.65;
      addGablePanel(grp, 3.9, pedH, 0.32, wallMat, 0, baseY + 3.98, pZ + 0.22, 0);
      addGablePanel(grp, 4.15, pedH + 0.16, 0.12, trimMat, 0, baseY + 3.96, pZ + 0.06, 0);
      // Cross-gable roof over portico connecting cleanly into main roof
      const cSlopeLen = Math.hypot(2.25, pedH + 0.15);
      const cSlopeAng = Math.atan2(pedH, 2.05);
      const cRoofL = new THREE.Mesh(new THREE.BoxGeometry(cSlopeLen, 0.15, 2.75), thCross.l);
      cRoofL.position.set(-1.12, baseY + 3.98 + pedH * 0.5 + 0.08, pZ - 0.78);
      cRoofL.rotation.z = cSlopeAng; cRoofL.castShadow = true;
      const cRoofR = new THREE.Mesh(new THREE.BoxGeometry(cSlopeLen, 0.15, 2.75), thCross.r);
      cRoofR.position.set(1.12, baseY + 3.98 + pedH * 0.5 + 0.08, pZ - 0.78 + 0.005);
      cRoofR.rotation.z = -cSlopeAng; cRoofR.castShadow = true;
      grp.add(cRoofL, cRoofR);
      // Antique pediment clock face
      const cRim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 18), mkPaperMat({ color: "#cbbba0" }));
      cRim.rotation.x = Math.PI / 2; cRim.position.set(0, baseY + 4.62, pZ + 0.40);
      const cFace = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.14, 18), mkPaperMat({ color: "#fcf7eb" }));
      cFace.rotation.x = Math.PI / 2; cFace.position.set(0, baseY + 4.62, pZ + 0.42);
      const hand1 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.30, 0.05), mkPaperMat({ color: "#4d3c2e" }));
      hand1.position.set(-0.04, baseY + 4.72, pZ + 0.51); hand1.rotation.z = 0.25;
      const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.05), mkPaperMat({ color: "#4d3c2e" }));
      hand2.position.set(0.09, baseY + 4.66, pZ + 0.522); hand2.rotation.z = -1.1;
      grp.add(cRim, cFace, hand1, hand2);

      // Arched oak double doors + glowing arched transom
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.38, 0.14), trimMat);
      doorFrame.position.set(0, baseY + 1.19, hd * 0.5 + 0.04);
      const doorBody = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.88, 0.18), woodMat);
      doorBody.position.set(0, baseY + 0.94, hd * 0.5 + 0.06);
      const doorGap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.84, 0.20), mkPaperMat({ color: "#5e3c24" }));
      doorGap.position.set(0, baseY + 0.94, hd * 0.5 + 0.07);
      const transom = makeGlowMesh(new THREE.CircleGeometry(0.76, 16, 0, Math.PI), "#ffedb8", "#f0b85a");
      transom.position.set(0, baseY + 1.88, hd * 0.5 + 0.16);
      grp.add(doorFrame, doorBody, doorGap, transom);

      // Front wing windows (2x2 arched amber glowing)
      [-2.85, 2.85].forEach((wx) => {
        addArchedWin3D(grp, 0.90, 1.25, wx, baseY + 1.18, hd * 0.5 + 0.03, 0, "#a87a50");
        addArchedWin3D(grp, 0.90, 1.22, wx, baseY + 2.95, hd * 0.5 + 0.03, 0, "#a87a50");
      });
      // Side walls (3 cols x 2 stories arched windows)
      [-1, 1].forEach((sx) => {
        [-1.35, 0, 1.35].forEach((wz) => {
          addArchedWin3D(grp, 0.78, 1.18, sx * (hw * 0.5 + 0.03), baseY + 1.18, wz, sx * Math.PI / 2, "#a87a50");
          addArchedWin3D(grp, 0.78, 1.15, sx * (hw * 0.5 + 0.03), baseY + 2.95, wz, sx * Math.PI / 2, "#a87a50");
        });
      });

      // Central Golden Bell Cupola & Domed Spire!
      const cupBaseY = baseY + hh + ridgeH - 0.18;
      const towerBase = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.25, 2.05), goldMat);
      towerBase.position.set(0, cupBaseY + 0.62, 0); towerBase.castShadow = true;
      const towerLedge = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 2.38), goldMat);
      towerLedge.position.set(0, cupBaseY + 1.28, 0);
      grp.add(towerBase, towerLedge);
      // 4 corner piers forming arched belfry openings
      [-0.68, 0.68].forEach((px) => [-0.68, 0.68].forEach((pz) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.48, 0.32), goldMat);
        pier.position.set(px, cupBaseY + 2.08, pz); pier.castShadow = true;
        grp.add(pier);
      }));
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.62, 12), mkPaperMat({ color: "#b58b4e" }));
      bell.position.set(0, cupBaseY + 2.05, 0);
      const belfryTop = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 1.92), goldMat);
      belfryTop.position.set(0, cupBaseY + 2.86, 0);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.86, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), goldMat);
      dome.scale.set(1, 1.05, 1); dome.position.set(0, cupBaseY + 2.94, 0); dome.castShadow = true;
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.10, 0.92, 8), goldMat);
      finial.position.set(0, cupBaseY + 4.10, 0);
      grp.add(bell, belfryTop, dome, finial);

      // Potted rounded cacti flanking front steps
      addPottedPlant3D(grp, -1.78, 0.36, 3.25, 1.12, "cactus", 102);
      addPottedPlant3D(grp, 1.78, 0.36, 3.25, 1.12, "cactus", 103);
      return grp;
    };
    addEditableProp("def_townhall", "house", "🏛️ 市政廳", registerGlow(buildTownhall3D()), -38.64, -7.0, 0.24, 0, 0.01, 0.2, 5.7);

    // 🕰️ 2) Clock Tower (rebuilt from assets/plaza_ref/b/prompt_0_0.jpg — stepped plinth, stone quoins, buttresses, arched door, lancet windows, 4 antique clocks, slate-blue fish-scale onion dome!)
    const buildClocktower3D = () => {
      const grp = new THREE.Group();
      const baseMat = mkPaperMat({ color: "#cbb38f", normalScale: 0.34 });
      const wallMat = mkPaperMat({ map: mkWallTex("#ece4d2", "#ddd2bc", 109), normalScale: 0.32 });
      const quoinMat = mkPaperMat({ color: "#b8aa94", normalScale: 0.34 });
      const trimMat = mkPaperMat({ color: "#9c7e5c", normalScale: 0.28 });
      const woodMat = mkPaperMat({ color: "#7c5436", normalScale: 0.34 });
      const brassMat = mkPaperMat({ color: "#d4aa52", normalScale: 0.24 });
      const slatePal = ["#5a7486", "#668296", "#4f687a", "#6f8ba0"];
      const domeMat = mkPaperMat({ map: mkShingleTex("#3c5262", slatePal, 8, 12, 512, 256, 0), normalScale: 0.40 });

      // Stepped 3-tier square sandstone plinth
      [0, 1, 2].forEach((i) => {
        const s = 4.65 - i * 0.42;
        const p = new THREE.Mesh(new THREE.BoxGeometry(s, 0.22, s), baseMat);
        p.position.y = 0.11 + i * 0.22; p.castShadow = true; p.receiveShadow = true;
        grp.add(p);
      });
      const baseY = 0.66;

      // Tapered lower base + corner buttresses + main shaft
      const lower = new THREE.Mesh(new THREE.BoxGeometry(3.15, 2.55, 3.15), wallMat);
      lower.position.y = baseY + 1.275; lower.castShadow = true; lower.receiveShadow = true;
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.16, 3.38), quoinMat);
      ledge.position.y = baseY + 2.58;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.68, 4.35, 2.68), wallMat);
      shaft.position.y = baseY + 4.78; shaft.castShadow = true; shaft.receiveShadow = true;
      grp.add(lower, ledge, shaft);
      // Corner stone quoins & timber corner strips
      [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
        const but = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.95, 0.62), quoinMat);
        but.position.set(sx * 1.52, baseY + 0.96, sz * 1.52); but.castShadow = true;
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 6.72, 0.22), trimMat);
        strip.position.set(sx * 1.32, baseY + 3.36, sz * 1.32);
        grp.add(but, strip);
      }));

      // Arched wooden base door + tiny bench + glowing narrow lancet windows
      const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.56, 0.16), quoinMat);
      dFrame.position.set(0, baseY + 0.78, 1.56);
      const dPanel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.18, 0.20), woodMat);
      dPanel.position.set(0, baseY + 0.59, 1.58);
      const dArch = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.20, 12, 1, false, 0, Math.PI), woodMat);
      dArch.rotation.z = Math.PI / 2; dArch.rotation.y = Math.PI / 2; dArch.position.set(0, baseY + 1.18, 1.58);
      grp.add(dFrame, dPanel, dArch);
      // 4 upper lancet glowing windows + side base lancet windows
      [[0, 1.37, 0], [0, -1.37, Math.PI], [1.37, 0, Math.PI / 2], [-1.37, 0, -Math.PI / 2]].forEach(([wx, wz, ry]) => {
        addArchedWin3D(grp, 0.46, 1.12, wx, baseY + 4.35, wz, ry, "#9c7e5c", "#ffedb8", "#f0b85a", true);
      });
      [[1.60, 0, Math.PI / 2], [-1.60, 0, -Math.PI / 2]].forEach(([wx, wz, ry]) => {
        addArchedWin3D(grp, 0.44, 0.96, wx, baseY + 1.15, wz, ry, "#9c7e5c", "#ffedb8", "#f0b85a", true);
      });
      addPottedPlant3D(grp, -1.08, baseY, 1.72, 0.78, "leaf", 110);
      addPottedPlant3D(grp, 1.12, baseY, 1.72, 0.72, "herb", 111);

      // Clock box housing + molding collar + 4 giant antique cream clock dials with brass rims!
      const clkBoxY = baseY + 7.95;
      const clkLedge = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.14, 3.04), quoinMat);
      clkLedge.position.y = baseY + 6.76; clkLedge.castShadow = true; clkLedge.receiveShadow = true;
      const clkBox = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.38, 2.86), wallMat);
      clkBox.position.y = clkBoxY; clkBox.castShadow = true;
      grp.add(clkLedge, clkBox);
      [[0, 1.48, 0], [0, -1.48, Math.PI], [1.48, 0, Math.PI / 2], [-1.48, 0, -Math.PI / 2]].forEach(([cx, cz, ry]) => {
        const dg = new THREE.Group();
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.14, 20), brassMat);
        rim.rotation.x = Math.PI / 2;
        const face = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.16, 20), mkPaperMat({ color: "#fbf5e4" }));
        face.rotation.x = Math.PI / 2;
        const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.20), mkPaperMat({ color: "#3d3126" }));
        h1.position.set(-0.08, 0.18, 0.02); h1.rotation.z = 0.4;
        const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.20), mkPaperMat({ color: "#3d3126" }));
        h2.position.set(0.14, 0.12, 0.032); h2.rotation.z = 0.45;
        dg.add(rim, face, h1, h2);
        dg.position.set(cx, clkBoxY, cz); dg.rotation.y = ry;
        grp.add(dg);
      });

      // Flared slate-blue shingle skirt + onion dome cupola + golden finial spire!
      const skirtY = clkBoxY + 1.24;
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 2.38, 0.72, 8), domeMat);
      skirt.position.y = skirtY + 0.36; skirt.rotation.y = Math.PI / 8; skirt.castShadow = true;
      const onion = new THREE.Mesh(new THREE.SphereGeometry(1.62, 16, 12), domeMat);
      onion.scale.set(1, 0.92, 1); onion.position.y = skirtY + 1.62; onion.castShadow = true;
      const neck = new THREE.Mesh(new THREE.ConeGeometry(1.08, 1.85, 14), domeMat);
      neck.position.y = skirtY + 3.12; neck.castShadow = true;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), brassMat);
      orb.position.y = skirtY + 4.18;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.25, 8), brassMat);
      spire.position.y = skirtY + 4.86;
      grp.add(skirt, onion, neck, orb, spire);
      return grp;
    };
    addEditableProp("def_clocktower", "house", "🕰️ 鐘樓", registerGlow(buildClocktower3D()), -12.51, -12.53, 0.24, 0, 0, 0.18, 2.8);

    const daisBase = P3.prismFold(P2.shape.ngon(8, 3.8), {
      h: 1.0, roof: "flat", center: true, paper, seed: 120, print: printOpts,
      paints: {
        wall: (P) => { P.fill("#ebe0ca"); P.felt(0.7); P.layer((g) => g.fillRect(P.box.x0, P.box.y1 - P.box.h * 0.24, P.box.w, P.box.h * 0.24), "#e6ba5c", { lip: 0.7 }); },
        roof: (P) => { P.fill("#f3ead6"); P.felt(0.7); P.layer((g) => { g.beginPath(); g.arc((P.box.x0 + P.box.x1) / 2, (P.box.y0 + P.box.y1) / 2, P.box.w * 0.35, 0, Math.PI * 2); g.fill(); }, "#cf645c", { lip: 0.7 }); },
      },
    });
    daisBase.position.set(0, 0, -5.2);
    world.add(daisBase);

    // 📚 3) Bookshop (rebuilt from assets/plaza_ref/a1/prompt_1_0.jpg — deep teal fish-scale shingles, dormer, mustard awning, bay window of mini books, wreath door, book crate)
    const buildBookshop3D = (seed = 201) => {
      const grp = new THREE.Group();
      const baseMat = mkPaperMat({ color: "#cbb38f", normalScale: 0.34 });
      const wallMat = mkPaperMat({ map: mkWallTex("#f2dcb0", "#e3c790", seed), normalScale: 0.32 });
      const trimMat = mkPaperMat({ color: "#f5ebd4", normalScale: 0.24 });
      const woodMat = mkPaperMat({ color: "#8c613e", normalScale: 0.34 });
      const tealPal = ["#286478", "#30738a", "#215769", "#377c92"];
      const bkRoof = mkShingleMatSet("#184252", tealPal, 7, 10, 512, 256, 0.38);
      const bkDorm = mkShingleMatSet("#184252", tealPal, 4, 5, 256, 128, 0.36);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 5.4), baseMat);
      plinth.position.set(0, 0.18, 0.2); plinth.castShadow = true; plinth.receiveShadow = true;
      grp.add(plinth);
      const baseY = 0.36, hw = 6.0, hd = 4.2, hh = 3.65;
      const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), wallMat);
      body.position.set(0, baseY + hh * 0.5, -0.1); body.castShadow = true; body.receiveShadow = true;
      grp.add(body);

      // Gable walls + deep teal scalloped roof
      const ridgeH = 2.95, ov = 0.38;
      const slopeLen = Math.hypot(hd * 0.5 + ov, ridgeH + 0.16);
      const slopeAng = Math.atan2(ridgeH, hd * 0.5);
      addGablePanel(grp, hd, ridgeH, 0.22, wallMat, -hw * 0.5 + 0.1, baseY + hh, -0.1, Math.PI / 2);
      addGablePanel(grp, hd, ridgeH, 0.22, wallMat, hw * 0.5 - 0.1, baseY + hh, -0.1, Math.PI / 2);
      const rf = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.16, slopeLen), bkRoof.f);
      rf.position.set(0, baseY + hh + ridgeH * 0.5 + 0.08, -0.1 + (hd * 0.5 + ov) * 0.5);
      rf.rotation.x = slopeAng; rf.castShadow = true; rf.receiveShadow = true;
      const rb = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.16, slopeLen), bkRoof.b);
      rb.position.set(0.004, baseY + hh + ridgeH * 0.5 + 0.08, -0.1 - (hd * 0.5 + ov) * 0.5);
      rb.rotation.x = -slopeAng; rb.castShadow = true; rb.receiveShadow = true;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2 + 0.08, 0.22, 0.24), mkPaperMat({ color: "#1c4a5a" }));
      ridge.position.set(0, baseY + hh + ridgeH + 0.16, -0.1);
      grp.add(rf, rb, ridge);

      // Front dormer window poking through teal roof
      const dormY = baseY + hh + 1.12;
      const dormBody = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.32, 1.55), wallMat);
      dormBody.position.set(-0.35, dormY, 0.92); dormBody.castShadow = true;
      grp.add(dormBody);
      addGablePanel(grp, 1.45, 0.62, 0.18, wallMat, -0.35, dormY + 0.66, 1.62, 0);
      const dRL = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 1.85), bkDorm.l);
      dRL.position.set(-0.75, dormY + 0.94, 0.88); dRL.rotation.z = 0.62;
      const dRR = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 1.85), bkDorm.r);
      dRR.position.set(0.05, dormY + 0.94, 0.88 + 0.004); dRR.rotation.z = -0.62;
      grp.add(dRL, dRR);
      addRectWin3D(grp, 0.72, 0.82, -0.35, dormY + 0.08, 1.71, 0, "#9c7048", "#fff0be", "#f2b852", 2, 2, true);

      // Brick chimney back-right
      const chTex = mkBrickTex("#8f6250", ["#b86c52", "#c9795c", "#a85f47"], 5, 4, 128, 128);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.75, 0.86), mkPaperMat({ map: chTex, normalScale: 0.36 }));
      ch.position.set(1.65, baseY + hh + 2.35, -1.15); ch.castShadow = true;
      const chCap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 1.04), mkPaperMat({ color: "#b56950" }));
      chCap.position.set(1.65, baseY + hh + 3.24, -1.15);
      grp.add(ch, chCap);

      // Front left glowing bay window full of mini colorful books + mustard-cream awning!
      const bayBase = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.68, 0.88), woodMat);
      bayBase.position.set(-1.12, baseY + 0.34, 2.28); bayBase.castShadow = true;
      const bayBack = makeGlowMesh(new THREE.PlaneGeometry(2.42, 1.56), "#ffefb8", "#f0b85a");
      bayBack.position.set(-1.12, baseY + 1.48, 2.04);
      const bayFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.65), trimMat);
      bayFrameL.position.set(-2.38, baseY + 1.50, 2.30);
      const bayFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 0.65), trimMat);
      bayFrameR.position.set(0.14, baseY + 1.50, 2.30);
      const bayBar = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.12, 0.70), trimMat);
      bayBar.position.set(-1.12, baseY + 2.30, 2.30);
      grp.add(bayBase, bayBack, bayFrameL, bayFrameR, bayBar);
      const bookCols = ["#d45b52", "#4b8ea3", "#e2ad4c", "#6c9c5c", "#c87ba4", "#ebe2cc"];
      for (let row = 0; row < 2; row++) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.42), woodMat);
        shelf.position.set(-1.12, baseY + 0.72 + row * 0.62, 2.28);
        grp.add(shelf);
        for (let b = 0; b < 9; b++) {
          const bk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38 + (b % 3) * 0.07, 0.24), mkPaperMat({ color: bookCols[(b + row * 2) % bookCols.length], normalScale: 0.18 }));
          bk.position.set(-2.05 + b * 0.22, baseY + 0.96 + row * 0.62, 2.30);
          grp.add(bk);
        }
      }
      addScallopedAwning(grp, 2.95, 1.25, "#c9973e", "#f7edd2", -1.12, baseY + 2.66, 2.02, 0, 0.44, 7);

      // Front door with leafy green wreath + hanging warm lantern
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.15, 0.18), woodMat);
      door.position.set(1.25, baseY + 1.07, 2.05);
      const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.40, 2.28, 0.12), trimMat);
      dFrame.position.set(1.25, baseY + 1.14, 2.01);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mkPaperMat({ color: "#d6ab4c" }));
      knob.position.set(0.84, baseY + 1.02, 2.17);
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 8, 14), mkPaperMat({ color: "#5e854e", normalScale: 0.34 }));
      wreath.position.set(1.25, baseY + 1.52, 2.17);
      const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.42), mkPaperMat({ color: "#544032" }));
      lArm.position.set(2.12, baseY + 2.32, 2.20);
      const lantern = makeGlowMesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), "#ffe8a3", "#f6bc52");
      lantern.position.set(2.12, baseY + 2.08, 2.36);
      grp.add(dFrame, door, knob, wreath, lArm, lantern);

      // Wooden book crate sitting in front of stoop
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.62, 0.68), mkPaperMat({ color: "#a47448", normalScale: 0.32 }));
      crate.position.set(1.78, baseY + 0.31, 2.66); crate.castShadow = true;
      grp.add(crate);
      for (let b = 0; b < 5; b++) {
        const bk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.42), mkPaperMat({ color: bookCols[(b + 1) % bookCols.length] }));
        bk.position.set(1.42 + b * 0.18, baseY + 0.72, 2.66);
        grp.add(bk);
      }

      // Side gable window + right bay window with dark teal roof + climbing ivy
      addRectWin3D(grp, 0.88, 0.92, hw * 0.5 + 0.03, baseY + 4.35, -0.1, Math.PI / 2, "#9c7048", "#fff0be", "#f2b852", 2, 2, true);
      const sBay = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.85, 1.95), woodMat);
      sBay.position.set(hw * 0.5 + 0.34, baseY + 1.05, 0.25); sBay.castShadow = true;
      const sGlass = makeGlowMesh(new THREE.PlaneGeometry(1.65, 1.25), "#ffedb8", "#f0b85a");
      sGlass.position.set(hw * 0.5 + 0.73, baseY + 1.28, 0.25); sGlass.rotation.y = Math.PI / 2;
      const sRoof = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 2.22), bkDorm.r);
      sRoof.position.set(hw * 0.5 + 0.40, baseY + 2.15, 0.25); sRoof.rotation.z = -0.45;
      grp.add(sBay, sGlass, sRoof);
      // Climbing layered green ivy leaves on right wall
      const ivyMat = mkPaperMat({ color: "#5e854e", normalScale: 0.30 });
      for (let i = 0; i < 11; i++) {
        const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.20, 0), ivyMat);
        lf.scale.set(0.45, 0.95, 1.1);
        lf.position.set(hw * 0.5 + 0.08, baseY + 0.65 + i * 0.34, -0.95 - Math.sin(i * 0.8) * 0.26);
        grp.add(lf);
      }

      addPottedPlant3D(grp, -2.92, baseY, 2.38, 1.05, "leaf", 202);
      addPottedPlant3D(grp, 2.75, baseY, 2.25, 0.95, "herb", 203);
      return grp;
    };
    addEditableProp("def_bookshop", "house", "📚 書局", registerGlow(buildBookshop3D(201)), -31.5, -5.2, 0.42, 0.02, 0.02, 0.22, 4.35);

    // 🥐 4) Bakery (rebuilt from assets/plaza_ref/a1/prompt_2_0.jpg — terracotta shingles, giant croissant crest, brick chimney + paper steam curls, curved pastry bay window)
    const buildBakery3D = (seed = 215) => {
      const grp = new THREE.Group();
      const baseTex = mkBrickTex("#a89b86", ["#cbc0ac", "#bfb39f", "#d5cbb8"], 2, 10, 256, 64);
      const baseMat = mkPaperMat({ map: baseTex, normalScale: 0.34 });
      const wallMat = mkPaperMat({ map: mkWallTex("#f7ecd2", "#ebdab5", seed), normalScale: 0.30 });
      const skirtMat = mkPaperMat({ map: mkBrickTex("#968872", ["#bfb19b", "#b2a48e", "#cbc0ab"], 2, 8, 256, 64), normalScale: 0.36 });
      const terraPal = ["#d47f5d", "#df8d6a", "#c47150", "#e39574"];
      const bkSh = mkShingleMatSet("#945038", terraPal, 7, 10, 512, 256, 0.38);
      const woodMat = mkPaperMat({ color: "#9c6c42", normalScale: 0.32 });
      const crustMat = mkPaperMat({ color: "#d69c56", normalScale: 0.34 });
      const glazeMat = mkPaperMat({ color: "#e8bc78", normalScale: 0.28 });

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.22, 4.9), baseMat);
      plinth.position.set(0, 0.11, 0.15); plinth.castShadow = true; plinth.receiveShadow = true;
      grp.add(plinth);
      const baseY = 0.22, hw = 5.6, hd = 4.0, hh = 3.45;
      const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), wallMat);
      body.position.set(0, baseY + hh * 0.5, 0); body.castShadow = true; body.receiveShadow = true;
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.12, 0.65, hd + 0.12), skirtMat);
      skirt.position.set(0, baseY + 0.325, 0);
      grp.add(body, skirt);

      // Gable walls + terracotta fish-scale shingle roof
      const ridgeH = 2.65, ov = 0.38;
      const slopeLen = Math.hypot(hd * 0.5 + ov, ridgeH + 0.15);
      const slopeAng = Math.atan2(ridgeH, hd * 0.5);
      addGablePanel(grp, hd, ridgeH, 0.22, wallMat, -hw * 0.5 + 0.1, baseY + hh, 0, Math.PI / 2);
      addGablePanel(grp, hd, ridgeH, 0.22, wallMat, hw * 0.5 - 0.1, baseY + hh, 0, Math.PI / 2);
      const rf = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.15, slopeLen), bkSh.f);
      rf.position.set(0, baseY + hh + ridgeH * 0.5 + 0.08, (hd * 0.5 + ov) * 0.5);
      rf.rotation.x = slopeAng; rf.castShadow = true; rf.receiveShadow = true;
      const rb = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.15, slopeLen), bkSh.b);
      rb.position.set(0.004, baseY + hh + ridgeH * 0.5 + 0.08, -(hd * 0.5 + ov) * 0.5);
      rb.rotation.x = -slopeAng; rb.castShadow = true; rb.receiveShadow = true;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2 + 0.08, 0.20, 0.22), mkPaperMat({ color: "#b86848" }));
      ridge.position.set(0, baseY + hh + ridgeH + 0.16, 0);
      grp.add(rf, rb, ridge);

      // Tall tapered left brick chimney + curling paper steam ribbons!
      const chTex = mkBrickTex("#854632", ["#bc6848", "#cb7655", "#a95c40"], 6, 4, 128, 256);
      const chMat = mkPaperMat({ map: chTex, normalScale: 0.38 });
      const chBot = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.25, 1.38), chMat);
      chBot.position.set(-hw * 0.5 - 0.42, baseY + 1.12, -0.15); chBot.castShadow = true;
      const chTop = new THREE.Mesh(new THREE.BoxGeometry(0.86, 4.35, 0.98), chMat);
      chTop.position.set(-hw * 0.5 - 0.36, baseY + 4.35, -0.15); chTop.castShadow = true;
      const chCap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 1.18), mkPaperMat({ color: "#b56950" }));
      chCap.position.set(-hw * 0.5 - 0.36, baseY + 6.56, -0.15);
      grp.add(chBot, chTop, chCap);
      // Curling cardstock paper steam swirls
      const steamMat = mkPaperMat({ color: "#f7ecd2", normalScale: 0.14, side: THREE.DoubleSide });
      const sCurve1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 8, 18, Math.PI * 1.45), steamMat);
      sCurve1.position.set(-hw * 0.5 - 0.55, baseY + 7.22, -0.12);
      sCurve1.rotation.z = 0.7;
      const sCurve2 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.095, 8, 16, Math.PI * 1.55), steamMat);
      sCurve2.position.set(-hw * 0.5 - 0.25, baseY + 7.98, -0.18);
      sCurve2.rotation.z = -2.2;
      grp.add(sCurve1, sCurve2);

      // Giant layered papercraft croissant crest atop roof ridge!
      const crY = baseY + hh + ridgeH + 0.38;
      [-0.85, 0.85].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.12), woodMat);
        post.position.set(px, crY - 0.05, 0);
        grp.add(post);
      });
      [[-0.98, 0.18, 0.32, 0.62], [-0.52, 0.48, 0.44, 0.28], [0, 0.62, 0.54, 0], [0.52, 0.48, 0.44, -0.28], [0.98, 0.18, 0.32, -0.62]].forEach(([bx, by, rad, rz], i) => {
        const seg = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), i % 2 ? glazeMat : crustMat);
        seg.scale.set(1.12, 0.92, 0.52);
        seg.position.set(bx, crY + by, 0);
        seg.rotation.z = rz; seg.castShadow = true;
        grp.add(seg);
      });

      // Curved protruding pastry display bay window + striped caramel-cream awning
      const bayPed = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.72, 16, 1, false, -Math.PI * 0.5, Math.PI), mkPaperMat({ color: "#b68854" }));
      bayPed.position.set(-0.78, baseY + 0.36, hd * 0.5); bayPed.castShadow = true;
      const bayGlow = makeGlowMesh(new THREE.CylinderGeometry(0.96, 0.96, 1.48, 16, 1, false, -Math.PI * 0.5, Math.PI), "#ffedb8", "#f0b85a");
      bayGlow.position.set(-0.78, baseY + 1.44, hd * 0.5 - 0.08);
      const bayTop = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.14, 16, 1, false, -Math.PI * 0.5, Math.PI), woodMat);
      bayTop.position.set(-0.78, baseY + 2.20, hd * 0.5);
      grp.add(bayPed, bayGlow, bayTop);
      // Display breads & croissants on front ledge
      for (let i = 0; i < 4; i++) {
        const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 6), i % 2 ? glazeMat : crustMat);
        loaf.scale.set(1.35, 0.72, 0.85);
        loaf.position.set(-1.38 + i * 0.42, baseY + 0.85, hd * 0.5 + 0.95);
        grp.add(loaf);
      }
      addScallopedAwning(grp, 2.55, 1.18, "#a67042", "#f6ebd4", -0.78, baseY + 2.56, hd * 0.5 + 0.05, 0, 0.42, 7);

      // Arched oak front door + glowing arched window + flour sack + potted herbs
      const dFrame = new THREE.Shape();
      dFrame.moveTo(-0.68, 0); dFrame.lineTo(0.68, 0); dFrame.lineTo(0.68, 1.55);
      dFrame.absarc(0, 1.55, 0.68, 0, Math.PI, false); dFrame.closePath();
      const dfMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(dFrame, { depth: 0.14, bevelEnabled: false }), mkPaperMat({ color: "#e8dcc2" }));
      dfMesh.position.set(1.42, baseY, hd * 0.5 - 0.02);
      const dPanel = new THREE.Mesh(new THREE.BoxGeometry(1.10, 1.52, 0.18), woodMat);
      dPanel.position.set(1.42, baseY + 0.76, hd * 0.5 + 0.06);
      const dArch = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.18, 14, 1, false, 0, Math.PI), woodMat);
      dArch.rotation.z = Math.PI / 2; dArch.rotation.y = Math.PI / 2;
      dArch.position.set(1.42, baseY + 1.52, hd * 0.5 + 0.06);
      const dWin = makeGlowMesh(new THREE.CircleGeometry(0.32, 12, 0, Math.PI), "#fff0be", "#f2b852");
      dWin.position.set(1.42, baseY + 1.48, hd * 0.5 + 0.165);
      const dStep = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.55), baseMat);
      dStep.position.set(1.42, baseY + 0.09, hd * 0.5 + 0.28);
      grp.add(dfMesh, dPanel, dArch, dWin, dStep);

      // Side windows (left gable wall)
      addRectWin3D(grp, 0.86, 0.96, -hw * 0.5 - 0.04, baseY + 1.65, 1.02, -Math.PI / 2, "#8a6040");
      addRectWin3D(grp, 0.82, 0.92, -hw * 0.5 - 0.04, baseY + 3.92, 0.65, -Math.PI / 2, "#8a6040");
      // Hanging side sign bracket on right
      const sBrk = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), mkPaperMat({ color: "#5e4636" }));
      sBrk.position.set(hw * 0.5 + 0.32, baseY + 2.55, 0.85);
      const sBoard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.08), mkPaperMat({ color: "#f2dec0" }));
      sBoard.position.set(hw * 0.5 + 0.42, baseY + 2.26, 0.85);
      grp.add(sBrk, sBoard);

      // Flour sack & potted herbs
      const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.68, 10), mkPaperMat({ color: "#dbc59c", normalScale: 0.34 }));
      sack.position.set(0.42, baseY + 0.34, hd * 0.5 + 0.62); sack.castShadow = true;
      const flour = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mkPaperMat({ color: "#fcf9f2" }));
      flour.scale.set(1, 0.55, 1); flour.position.set(0.42, baseY + 0.68, hd * 0.5 + 0.62);
      grp.add(sack, flour);
      addPottedPlant3D(grp, 2.52, baseY, hd * 0.5 + 0.32, 0.98, "herb", 216);
      return grp;
    };
    addEditableProp("def_bakery", "house", "🥐 麵包坊", registerGlow(buildBakery3D(215)), -36.0, 5.2, 0.56, 0.04, -0.02, 0.22, 4.05);

    // 🏡 5) Farm Barn (rebuilt from assets/plaza_ref/b/prompt_1_0.jpg — rust-red vertical plank barn, cream X-braced doors, gambrel terracotta roof + cupola, stone silo, hay bales & wooden wheel!)
    const buildBarn3D = (seed = 230) => {
      const grp = new THREE.Group();
      const baseTex = mkPaperTex(256, 256, (g, w, h) => {
        g.fillStyle = "#b8b482"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#d4c8ae"; g.fillRect(0, h * 0.56, w, h * 0.44);
      });
      const plankTex = mkPaperTex(256, 256, (g, w, h) => {
        g.fillStyle = "#a84c3a"; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 22) {
          g.fillStyle = (x / 22) % 2 ? "rgba(255,220,200,0.08)" : "rgba(60,20,14,0.10)";
          g.fillRect(x, 0, 20, h);
          g.fillStyle = "rgba(56,18,12,0.34)"; g.fillRect(x + 20, 0, 2, h);
        }
      });
      const barnMat = mkPaperMat({ map: plankTex, normalScale: 0.36 });
      const creamMat = mkPaperMat({ color: "#f5ecd8", normalScale: 0.24 });
      const terraPal = ["#be6a52", "#ca765d", "#ad5e47", "#d48066"];
      const bnRoof = mkShingleMatSet("#824432", terraPal, 7, 11, 512, 256, 0.38);
      const siloMat = mkPaperMat({ map: mkBrickTex("#aba192", ["#d6ccb8", "#c8beaa", "#dfd6c4"], 7, 7, 256, 256), normalScale: 0.38 });
      const hayMat = mkPaperMat({ color: "#dcb052", normalScale: 0.38 });

      // Rounded gravel & grass base pad
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.22, 6.8), mkPaperMat({ map: baseTex, normalScale: 0.32 }));
      plinth.position.set(0.35, 0.11, 0.15); plinth.castShadow = true; plinth.receiveShadow = true;
      grp.add(plinth);
      const baseY = 0.22;

      // Extruded gambrel barn main shell (iconic classic silhouette!)
      const bw = 5.4, bd = 5.0;
      const gShape = new THREE.Shape();
      gShape.moveTo(-bw * 0.5, 0);
      gShape.lineTo(bw * 0.5, 0);
      gShape.lineTo(bw * 0.5, 2.95);
      gShape.lineTo(bw * 0.32, 4.75);
      gShape.lineTo(0, 5.65);
      gShape.lineTo(-bw * 0.32, 4.75);
      gShape.lineTo(-bw * 0.5, 2.95);
      gShape.closePath();
      const bGeo = new THREE.ExtrudeGeometry(gShape, { depth: bd, bevelEnabled: false });
      bGeo.translate(0, 0, -bd * 0.5);
      const body = new THREE.Mesh(bGeo, barnMat);
      body.position.set(-0.55, baseY, -0.1); body.castShadow = true; body.receiveShadow = true;
      grp.add(body);

      // Gambrel weathered-terracotta shingle roof slopes (4 sloped panels wrapping cleanly!)
      const ov = 0.42;
      const panels = [
        [-2.28, 3.88, 2.15, 1.04], [2.28, 3.88, 2.15, -1.04],
        [-0.90, 5.26, 2.02, 0.48], [0.90, 5.26, 2.02, -0.48],
      ];
      panels.forEach(([px, py, len, rz]) => {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, bd + ov * 2), rz > 0 ? bnRoof.l : bnRoof.r);
        slab.position.set(-0.55 + px, baseY + py, -0.1);
        slab.rotation.z = rz; slab.castShadow = true; slab.receiveShadow = true;
        grp.add(slab);
      });
      // Corner cream trim boards
      [-bw * 0.5, bw * 0.5].forEach((tx) => {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.95, 0.16), creamMat);
        t.position.set(-0.55 + tx, baseY + 1.475, -0.1 + bd * 0.5 + 0.04);
        grp.add(t);
      });

      // Louvered ridge cupola
      const cup = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 1.12), barnMat);
      cup.position.set(-0.55, baseY + 5.88, -0.1); cup.castShadow = true;
      const cRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.68, 4), bnRoof.f);
      cRoof.position.set(-0.55, baseY + 6.62, -0.1); cRoof.rotation.y = Math.PI / 4;
      grp.add(cup, cRoof);

      // Crisp cream X-braced double sliding barn doors + rail + hayloft window
      const dZ = -0.1 + bd * 0.5 + 0.06;
      const dRail = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 0.14), creamMat);
      dRail.position.set(-0.55, baseY + 2.38, dZ + 0.04);
      grp.add(dRail);
      [-0.76, 0.76].forEach((dx) => {
        const df = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.22, 0.12), creamMat);
        df.position.set(-0.55 + dx, baseY + 1.11, dZ);
        const dp = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.98, 0.14), barnMat);
        dp.position.set(-0.55 + dx, baseY + 1.11, dZ + 0.01);
        const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.05, 0.16), creamMat);
        x1.position.set(-0.55 + dx, baseY + 1.11, dZ + 0.02); x1.rotation.z = 0.52;
        const x2 = x1.clone(); x2.rotation.z = -0.52; x2.position.z += 0.012;
        grp.add(df, dp, x1, x2);
      });
      // Hayloft dark open window framed in cream
      const lFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.14), creamMat);
      lFrame.position.set(-0.55, baseY + 3.78, dZ);
      const lHole = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), mkPaperMat({ color: "#3d2c24" }));
      lHole.position.set(-0.55, baseY + 3.78, dZ + 0.08);
      grp.add(lFrame, lHole);

      // Cylindrical stone silo tucked on right side!
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.12, 4.35, 16), siloMat);
      silo.position.set(3.22, baseY + 2.175, -0.75); silo.castShadow = true; silo.receiveShadow = true;
      const siloCapRim = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.16, 16), mkPaperMat({ color: "#d4cbb8" }));
      siloCapRim.position.set(3.22, baseY + 4.38, -0.75);
      const siloDome = new THREE.Mesh(new THREE.SphereGeometry(1.08, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mkPaperMat({ color: "#c9c0ad" }));
      siloDome.position.set(3.22, baseY + 4.44, -0.75); siloDome.castShadow = true;
      grp.add(silo, siloCapRim, siloDome);

      // Stacked golden hay bales + wooden spoked wagon wheel!
      [[2.55, 0.28, 0.92], [3.38, 0.28, 0.92], [2.95, 0.78, 0.92]].forEach(([hx, hy, hz]) => {
        const bale = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 1.18), hayMat);
        bale.position.set(hx, baseY + hy, hz); bale.castShadow = true;
        grp.add(bale);
      });
      const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.075, 8, 16), mkPaperMat({ color: "#8c6240" }));
      wRim.position.set(3.48, baseY + 0.68, 0.18); wRim.rotation.y = 0.65;
      const wHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.10, 10), mkPaperMat({ color: "#8c6240" }));
      wHub.rotation.x = Math.PI / 2; wHub.position.copy(wRim.position); wHub.rotation.y = 0.65;
      grp.add(wHub);
      for (let s = 0; s < 5; s++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.16, 0.05), mkPaperMat({ color: "#8c6240" }));
        sp.position.set(wRim.position.x + Math.sin(0.65) * s * 0.004, wRim.position.y, wRim.position.z + Math.cos(0.65) * s * 0.004);
        sp.rotation.y = 0.65; sp.rotation.z = (s * Math.PI) / 5;
        grp.add(sp);
      }
      grp.add(wRim);
      return grp;
    };
    addEditableProp("def_barn", "house", "🏡 農舍", buildBarn3D(230), -46.5, 14.5, 0.28, 0.04, 0, 0.22, 4.75);

    // 🪵 6) Woodland Log Cabin (rebuilt from assets/plaza_ref/b/prompt_2_0.jpg — stacked round cedar logs, mossy pine-green shingle roof, cobblestone chimney, covered porch + lantern, firewood rack!)
    const buildCabin3D = (seed = 245) => {
      const grp = new THREE.Group();
      const logMatA = mkPaperMat({ color: "#a86e42", normalScale: 0.36 });
      const logMatB = mkPaperMat({ color: "#9c6238", normalScale: 0.36 });
      const logEndMat = mkPaperMat({ color: "#d8b482", normalScale: 0.24 });
      const greenPal = ["#4f7a58", "#5c8864", "#436c4c", "#64916c"];
      const cbRoof = mkShingleMatSet("#2f4e36", greenPal, 6, 10, 512, 256, 0.40);
      const cobbleMat = mkPaperMat({ map: mkBrickTex("#968e82", ["#c2bab0", "#b2aa9f", "#d2cac0", "#a69e92"], 8, 5, 128, 256), normalScale: 0.38 });
      const mossMat = mkPaperMat({ color: "#7ba152", normalScale: 0.34 });

      // Layered mossy grass contour base pad
      const base1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 5.8), mkPaperMat({ color: "#758f56" }));
      base1.position.set(0, 0.08, 0.2); base1.receiveShadow = true;
      const base2 = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.16, 5.3), mkPaperMat({ color: "#92aa6c" }));
      base2.position.set(0, 0.20, 0.2); base2.receiveShadow = true;
      grp.add(base1, base2);
      const baseY = 0.28, hw = 4.6, hd = 3.8;

      // Stacked horizontal cedar round-log walls + notched protruding corner ends!
      const wallCore = new THREE.Mesh(new THREE.BoxGeometry(hw - 0.12, 2.72, hd - 0.12), logMatB);
      wallCore.position.set(-0.2, baseY + 1.36, -0.3); wallCore.castShadow = true;
      grp.add(wallCore);
      for (let r = 0; r < 6; r++) {
        const ly = baseY + 0.24 + r * 0.44;
        const m = r % 2 ? logMatA : logMatB;
        [-hd * 0.5, hd * 0.5].forEach((lz) => {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, hw + 0.48, 8), m);
          log.rotation.z = Math.PI / 2; log.position.set(-0.2, ly, -0.3 + lz); log.castShadow = true;
          grp.add(log);
        });
        [-hw * 0.5, hw * 0.5].forEach((lx) => {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, hd + 0.48, 8), m);
          log.rotation.x = Math.PI / 2; log.position.set(-0.2 + lx, ly, -0.3); log.castShadow = true;
          grp.add(log);
        });
      }

      // Gable triangles + mossy pine-green fish-scale shingle roof
      const ridgeH = 2.35, ov = 0.48;
      addGablePanel(grp, hd, ridgeH, 0.22, logMatA, -0.2 - hw * 0.5 + 0.12, baseY + 2.72, -0.3, Math.PI / 2);
      addGablePanel(grp, hd, ridgeH, 0.22, logMatA, -0.2 + hw * 0.5 - 0.12, baseY + 2.72, -0.3, Math.PI / 2);
      const slopeLen = Math.hypot(hd * 0.5 + ov, ridgeH + 0.16);
      const slopeAng = Math.atan2(ridgeH, hd * 0.5);
      const rf = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.16, slopeLen), cbRoof.f);
      rf.position.set(-0.2, baseY + 2.72 + ridgeH * 0.5 + 0.08, -0.3 + (hd * 0.5 + ov) * 0.5);
      rf.rotation.x = slopeAng; rf.castShadow = true; rf.receiveShadow = true;
      const rb = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.16, slopeLen), cbRoof.b);
      rb.position.set(-0.2 + 0.004, baseY + 2.72 + ridgeH * 0.5 + 0.08, -0.3 - (hd * 0.5 + ov) * 0.5);
      rb.rotation.x = -slopeAng; rb.castShadow = true; rb.receiveShadow = true;
      grp.add(rf, rb);
      // Moss patches clinging to pine shingle roof
      [[-1.4, 4.4, 0.6], [0.8, 3.6, 1.3], [-0.4, 5.1, -0.3]].forEach(([mx, my, mz]) => {
        const ms = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mossMat);
        ms.scale.set(1.5, 0.35, 1.1); ms.position.set(mx, baseY + my, mz);
        grp.add(ms);
      });

      // Covered wooden front porch + railing + steps + glowing lantern!
      const pDeck = new THREE.Mesh(new THREE.BoxGeometry(hw - 0.1, 0.24, 1.48), logEndMat);
      pDeck.position.set(-0.2, baseY + 0.12, 2.25); pDeck.receiveShadow = true;
      const pStep = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 0.52), logMatA);
      pStep.position.set(-0.2, baseY + 0.09, 3.12);
      const pRoof = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.35, 0.14, 1.72), cbRoof.f);
      pRoof.position.set(-0.2, baseY + 2.52, 2.22); pRoof.rotation.x = 0.28; pRoof.castShadow = true;
      grp.add(pDeck, pStep, pRoof);
      [-2.25, -0.98, 0.58, 1.85].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 0.14), logMatB);
        post.position.set(px, baseY + 1.28, 2.86); post.castShadow = true;
        grp.add(post);
      });
      const rL = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.10, 0.10), logMatA);
      rL.position.set(-1.62, baseY + 0.85, 2.86);
      const rR = rL.clone(); rR.position.x = 1.22;
      const lantern = makeGlowMesh(new THREE.BoxGeometry(0.24, 0.32, 0.24), "#ffe8a3", "#f6bc52");
      lantern.position.set(-1.95, baseY + 1.98, 2.68);
      grp.add(rL, rR, lantern);

      // Door & warm glowing paned windows
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.92, 0.16), logMatB);
      door.position.set(-0.2, baseY + 1.18, 1.78);
      grp.add(door);
      addRectWin3D(grp, 0.82, 0.82, -1.55, baseY + 1.48, 1.83, 0, "#6e482c");
      addRectWin3D(grp, 0.82, 0.82, 1.15, baseY + 1.48, 1.83, 0, "#6e482c");
      addRectWin3D(grp, 0.78, 0.84, 2.14, baseY + 1.48, -0.3, Math.PI / 2, "#6e482c");
      addRectWin3D(grp, 0.72, 0.76, -2.52, baseY + 3.58, -0.3, -Math.PI / 2, "#6e482c");

      // Tall exterior cobblestone chimney + stacked firewood rack!
      const chBase = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.25, 1.15), cobbleMat);
      chBase.position.set(2.42, baseY + 1.12, -0.65); chBase.castShadow = true;
      const chShaft = new THREE.Mesh(new THREE.BoxGeometry(0.76, 3.85, 0.84), cobbleMat);
      chShaft.position.set(2.42, baseY + 3.85, -0.65); chShaft.castShadow = true;
      const chCap = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 1.04), mkPaperMat({ color: "#b5afa5" }));
      chCap.position.set(2.42, baseY + 5.82, -0.65);
      grp.add(chBase, chShaft, chCap);
      // Firewood rack stacked beside chimney
      const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.82, 0.62), logMatB);
      rackFrame.position.set(2.48, baseY + 0.41, 0.45);
      grp.add(rackFrame);
      for (let i = 0; i < 6; i++) {
        const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.68, 7), logEndMat);
        lg.rotation.x = Math.PI / 2;
        lg.position.set(2.26 + (i % 3) * 0.22, baseY + 0.22 + Math.floor(i / 3) * 0.24, 0.46);
        grp.add(lg);
      }
      addPottedPlant3D(grp, -2.52, baseY, 2.45, 0.85, "herb", 246);
      return grp;
    };
    addEditableProp("def_cabin", "house", "🪵 木屋", registerGlow(buildCabin3D(245)), -38.0, -38.5, 0.18, 0.04, 0, 0.22, 3.75);

    // 🔭 7) Observatory Tower (rebuilt from assets/plaza_ref/b/prompt_3_0.jpg — cylindrical cream stone tower, wrap-around timber balcony, indigo brass-ribbed dome w/ open slit, brass telescope, golden crescent-moon & star weathervane!)
    const buildObservatory3D = (seed = 301) => {
      const grp = new THREE.Group();
      const baseMat = mkPaperMat({ map: mkBrickTex("#a89a82", ["#d6c4a4", "#cab594", "#dfd0b4"], 2, 12, 512, 64), normalScale: 0.36 });
      const towerMat = mkPaperMat({ map: mkWallTex("#f7f0de", "#e6dac2", seed), normalScale: 0.32 });
      const woodMat = mkPaperMat({ color: "#9c6e44", normalScale: 0.32 });
      const indigoMat = mkPaperMat({ color: "#2d3b66", normalScale: 0.34 });
      const brassMat = mkPaperMat({ color: "#d6ad52", normalScale: 0.24 });

      // Circular sandstone plinth + curved front steps
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.46, 0.62, 18), baseMat);
      plinth.position.y = 0.31; plinth.castShadow = true; plinth.receiveShadow = true;
      const st1 = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.24, 0.85), mkPaperMat({ color: "#d8ccb2" }));
      st1.position.set(0, 0.12, 2.52);
      const st2 = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.56), mkPaperMat({ color: "#e2d8c2" }));
      st2.position.set(0, 0.36, 2.38);
      grp.add(plinth, st1, st2);
      const baseY = 0.62;

      // Cylindrical cream stone tower
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 2.15, 5.25, 20), towerMat);
      tower.position.y = baseY + 2.625; tower.castShadow = true; tower.receiveShadow = true;
      grp.add(tower);

      // Arched wooden doorway at front base
      const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.56, 0.24), mkPaperMat({ color: "#cbbba0" }));
      dFrame.position.set(0, baseY + 0.78, 2.08);
      const dPanel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.24, 0.28), woodMat);
      dPanel.position.set(0, baseY + 0.62, 2.10);
      const dArch = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.28, 12, 1, false, 0, Math.PI), woodMat);
      dArch.rotation.z = Math.PI / 2; dArch.rotation.y = Math.PI / 2; dArch.position.set(0, baseY + 1.24, 2.10);
      grp.add(dFrame, dPanel, dArch);

      // Spiral narrow glowing amber lancet windows climbing tower
      [[-0.95, 1.85, 1.98, -0.45], [2.06, 2.85, 0.36, 1.38], [0.65, 3.85, -1.92, 2.82], [-2.02, 4.35, -0.26, -1.45]].forEach(([wx, wy, wz, ry]) => {
        addArchedWin3D(grp, 0.38, 0.96, wx, baseY + wy, wz, ry, "#9c8262", "#ffedb8", "#f0b85a", true);
      });

      // Wrap-around timber observation balcony railing + brackets!
      const balY = baseY + 5.15;
      const deckRing = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.58, 0.16, 20), woodMat);
      deckRing.position.y = balY; deckRing.castShadow = true;
      const topRail = new THREE.Mesh(new THREE.TorusGeometry(2.52, 0.065, 6, 24), woodMat);
      topRail.rotation.x = Math.PI / 2; topRail.position.y = balY + 0.72;
      grp.add(deckRing, topRail);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.06), woodMat);
        bal.position.set(Math.cos(a) * 2.52, balY + 0.36, Math.sin(a) * 2.52);
        grp.add(bal);
        if (i % 2 === 0) {
          const brk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.42), woodMat);
          brk.position.set(Math.cos(a) * 2.15, balY - 0.24, Math.sin(a) * 2.15);
          brk.rotation.y = -a + Math.PI / 2;
          grp.add(brk);
        }
      }

      // Gleaming deep-indigo brass-ribbed hemispherical dome + open slit + brass telescope!
      const domeY = balY + 0.08;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.12, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), indigoMat);
      dome.position.y = domeY; dome.castShadow = true;
      const domeRing = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.18, 0.22, 20), brassMat);
      domeRing.position.y = domeY + 0.08;
      grp.add(dome, domeRing);
      // Brass meridian ribs arcing over indigo dome
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.TorusGeometry(2.13, 0.05, 6, 18, Math.PI * 0.5), brassMat);
        rib.position.y = domeY; rib.rotation.y = a;
        grp.add(rib);
      }
      // Open dark slit + brass telescope on tripod pointing skyward!
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.55, 1.65), mkPaperMat({ color: "#1d2236" }));
      slit.position.set(0, domeY + 1.05, 1.08);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 2.65, 12), brassMat);
      scope.position.set(0, domeY + 1.58, 1.58); scope.rotation.x = 0.88; scope.castShadow = true;
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 12), mkPaperMat({ color: "#88c2d8" }));
      lens.position.set(0, domeY + 2.48, 2.64); lens.rotation.x = 0.88;
      grp.add(slit, scope, lens);

      // Golden crescent-moon & star weathervane on crown!
      const vPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.22, 6), brassMat);
      vPole.position.y = domeY + 2.65;
      const vCross1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.05), brassMat);
      vCross1.position.y = domeY + 2.52;
      const vCross2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.95), brassMat);
      vCross2.position.y = domeY + 2.53;
      const moonOuter = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.095, 8, 14, Math.PI * 1.4), brassMat);
      moonOuter.position.y = domeY + 3.22; moonOuter.rotation.z = 0.8;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), brassMat);
      star.position.set(0.06, domeY + 3.26, 0);
      grp.add(vPole, vCross1, vCross2, moonOuter, star);
      return grp;
    };
    addEditableProp("def_tower", "house", "🔭 觀星塔", registerGlow(buildObservatory3D(301)), 23.5, -10.5, -0.28, 0, 0.02, 0.18, 3.05);

    // 📮 8) Post Office (rebuilt from assets/plaza_ref/a1/prompt_3_0.jpg — pale sky-blue cross-gable, crimson shingle roof, pigeon dovecote + golden weathervane, burgundy awnings, sorting envelopes, red postbox)
    const buildPostoffice3D = (seed = 318) => {
      const grp = new THREE.Group();
      const baseMat = mkPaperMat({ color: "#b6bd82", normalScale: 0.34 });
      const stoneMat = mkPaperMat({ color: "#cbb390", normalScale: 0.32 });
      const wallMat = mkPaperMat({ map: mkWallTex("#c7dce3", "#b2cdd6", seed), normalScale: 0.30 });
      const trimMat = mkPaperMat({ color: "#f5ebd4", normalScale: 0.24 });
      const woodMat = mkPaperMat({ color: "#9a704a", normalScale: 0.34 });
      const crimPal = ["#a84b4d", "#b85658", "#964042", "#c06062"];
      const poRoof = mkShingleMatSet("#6e292b", crimPal, 6, 9, 512, 256, 0.38);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.20, 5.6), baseMat);
      plinth.position.set(0, 0.10, 0.25); plinth.castShadow = true; plinth.receiveShadow = true;
      grp.add(plinth);
      const baseY = 0.20, hw = 5.2, hd = 4.4, hh = 3.75;
      const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), wallMat);
      body.position.set(0, baseY + hh * 0.5, 0); body.castShadow = true; body.receiveShadow = true;
      grp.add(body);
      [-hw * 0.5, hw * 0.5].forEach((px) => [-hd * 0.5, hd * 0.5].forEach((pz) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.28, hh + 0.04, 0.28), trimMat);
        pil.position.set(px, baseY + hh * 0.5, pz);
        grp.add(pil);
      }));

      // Cross-gable crimson shingle roof with cream lunette arches!
      const ridgeH = 2.45, ov = 0.36;
      const slopeLenX = Math.hypot(hd * 0.5 + ov, ridgeH + 0.14);
      const slopeAngX = Math.atan2(ridgeH, hd * 0.5);
      addGablePanel(grp, hd, ridgeH, 0.20, wallMat, -hw * 0.5 + 0.09, baseY + hh, 0, Math.PI / 2);
      addGablePanel(grp, hd, ridgeH, 0.20, wallMat, hw * 0.5 - 0.09, baseY + hh, 0, Math.PI / 2);
      addGablePanel(grp, hw, ridgeH, 0.20, wallMat, 0, baseY + hh, hd * 0.5 - 0.09, 0);
      addGablePanel(grp, hw, ridgeH, 0.20, wallMat, 0, baseY + hh, -hd * 0.5 + 0.09, 0);
      // Cream lunettes inside front and right gables
      const lunF = new THREE.Mesh(new THREE.CircleGeometry(0.76, 14, 0, Math.PI), trimMat);
      lunF.position.set(0, baseY + hh + 0.25, hd * 0.5 + 0.05);
      const lunR = new THREE.Mesh(new THREE.CircleGeometry(0.76, 14, 0, Math.PI), trimMat);
      lunR.rotation.y = Math.PI / 2; lunR.position.set(hw * 0.5 + 0.05, baseY + hh + 0.25, 0);
      grp.add(lunF, lunR);
      // Roof pair 1 (front-back slopes)
      const rf1 = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.14, slopeLenX), poRoof.f);
      rf1.position.set(0, baseY + hh + ridgeH * 0.5 + 0.06, (hd * 0.5 + ov) * 0.5);
      rf1.rotation.x = slopeAngX; rf1.castShadow = true;
      const rb1 = new THREE.Mesh(new THREE.BoxGeometry(hw + ov * 2, 0.14, slopeLenX), poRoof.b);
      rb1.position.set(0.004, baseY + hh + ridgeH * 0.5 + 0.06, -(hd * 0.5 + ov) * 0.5);
      rb1.rotation.x = -slopeAngX; rb1.castShadow = true;
      // Roof pair 2 (left-right cross gable slopes)
      const slopeLenZ = Math.hypot(hw * 0.5 + ov, ridgeH + 0.14);
      const slopeAngZ = Math.atan2(ridgeH, hw * 0.5);
      const rl2 = new THREE.Mesh(new THREE.BoxGeometry(slopeLenZ, 0.14, hd + ov * 2), poRoof.l);
      rl2.position.set(-(hw * 0.5 + ov) * 0.5, baseY + hh + ridgeH * 0.5 + 0.08, 0);
      rl2.rotation.z = slopeAngZ; rl2.castShadow = true;
      const rr2 = new THREE.Mesh(new THREE.BoxGeometry(slopeLenZ, 0.14, hd + ov * 2), poRoof.r);
      rr2.position.set((hw * 0.5 + ov) * 0.5, baseY + hh + ridgeH * 0.5 + 0.08, 0.004);
      rr2.rotation.z = -slopeAngZ; rr2.castShadow = true;
      grp.add(rf1, rb1, rl2, rr2);

      // Rooftop pigeon dovecote cupola + golden rooster weathervane
      const domeY = baseY + hh + ridgeH + 0.18;
      const dPost = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 0.65), trimMat);
      dPost.position.set(-0.35, domeY + 0.25, -0.35);
      const dHouse = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 1.18), trimMat);
      dHouse.position.set(-0.35, domeY + 0.95, -0.35); dHouse.castShadow = true;
      const dHole = new THREE.Mesh(new THREE.CircleGeometry(0.14, 10), mkPaperMat({ color: "#3d2c28" }));
      dHole.position.set(-0.35, domeY + 1.05, 0.255);
      const dRoofL = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.10, 1.38), mkPaperMat({ color: "#9c4446" }));
      dRoofL.position.set(-0.70, domeY + 1.56, -0.35); dRoofL.rotation.z = 0.58;
      const dRoofR = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.10, 1.38), mkPaperMat({ color: "#9c4446" }));
      dRoofR.position.set(0.0, domeY + 1.56, -0.35 + 0.004); dRoofR.rotation.z = -0.58;
      const pigeon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mkPaperMat({ color: "#727e96" }));
      pigeon.scale.set(0.85, 0.9, 1.25); pigeon.position.set(0.05, domeY + 0.68, 0.28);
      grp.add(dPost, dHouse, dHole, dRoofL, dRoofR, pigeon);
      // Golden weathervane
      const vPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.18, 6), mkPaperMat({ color: "#cfa246" }));
      vPole.position.set(-1.35, domeY + 0.45, 0.95);
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.05), mkPaperMat({ color: "#cfa246" }));
      vBar.position.set(-1.35, domeY + 0.72, 0.95);
      const vRooster = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), mkPaperMat({ color: "#dfb154" }));
      vRooster.scale.set(1.2, 0.9, 0.35); vRooster.position.set(-1.35, domeY + 1.04, 0.95);
      grp.add(vPole, vBar, vRooster);

      // Burgundy & cream scalloped awnings (front & right sorting window)
      addScallopedAwning(grp, hw + 0.18, 1.22, "#7d353c", "#f5ebd4", 0, baseY + 3.05, hd * 0.5 + 0.02, 0, 0.46, 9);
      addScallopedAwning(grp, hd + 0.18, 1.22, "#7d353c", "#f5ebd4", hw * 0.5 + 0.02, baseY + 3.05, 0, Math.PI / 2, 0.46, 9);

      // Front door, wooden steps, brass bell, and front window
      const steps = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.38, 1.02), stoneMat);
      steps.position.set(0.75, baseY + 0.19, hd * 0.5 + 0.48); steps.castShadow = true;
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.08, 0.16), woodMat);
      door.position.set(0.75, baseY + 1.22, hd * 0.5 + 0.04);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 10), mkPaperMat({ color: "#cfa246" }));
      bell.position.set(1.52, baseY + 1.88, hd * 0.5 + 0.32);
      grp.add(steps, door, bell);
      addRectWin3D(grp, 1.38, 1.35, -1.02, baseY + 1.52, hd * 0.5 + 0.03, 0, "#f5ebd4", "#ffedb8", "#f2b852", 2, 2, true);

      // Right sorting window with glowing cubbies full of letters!
      const swBack = makeGlowMesh(new THREE.PlaneGeometry(2.55, 1.58), "#ffedb8", "#f0b85a");
      swBack.rotation.y = Math.PI / 2; swBack.position.set(hw * 0.5 + 0.10, baseY + 1.62, 0);
      const swFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.72, 2.75), trimMat);
      swFrame.position.set(hw * 0.5 + 0.01, baseY + 1.62, 0);
      const swSill = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 2.95), trimMat);
      swSill.position.set(hw * 0.5 + 0.16, baseY + 0.78, 0);
      grp.add(swFrame, swBack, swSill);
      const envCols = ["#f5ebd4", "#e8c4be", "#dfc298"];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const env = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.42), mkPaperMat({ color: envCols[(r + c) % 3] }));
          env.position.set(hw * 0.5 + 0.12, baseY + 1.25 + r * 0.56, -0.72 + c * 0.72);
          env.rotation.z = -0.18;
          grp.add(env);
        }
      }

      // Iconic red cylinder postbox on corner + potted cypress & plants
      const pbBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.24, 12), mkPaperMat({ color: "#3d3c3a" }));
      pbBase.position.set(hw * 0.5 - 0.15, baseY + 0.12, hd * 0.5 + 0.72);
      const pbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 1.02, 12), mkPaperMat({ color: "#c94c44" }));
      pbBody.position.set(hw * 0.5 - 0.15, baseY + 0.75, hd * 0.5 + 0.72); pbBody.castShadow = true;
      const pbDome = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mkPaperMat({ color: "#c94c44" }));
      pbDome.position.set(hw * 0.5 - 0.15, baseY + 1.26, hd * 0.5 + 0.72);
      grp.add(pbBase, pbBody, pbDome);
      addPottedPlant3D(grp, -2.02, baseY, hd * 0.5 + 0.55, 0.92, "leaf", 319);
      addPottedPlant3D(grp, hw * 0.5 + 0.45, baseY, 1.65, 1.05, "cypress", 320);
      addPottedPlant3D(grp, hw * 0.5 + 0.45, baseY, -1.25, 0.92, "herb", 321);
      return grp;
    };
    addEditableProp("def_postoffice", "house", "📮 郵局", registerGlow(buildPostoffice3D(318)), 33.5, 1.5, -0.50, 0.04, 0.02, 0.22, 4.15);

    // ☕ 9) Cozy Cafe (extra selectable building style with giant 3D steaming coffee cup!)
    const buildCafe3D = (seed = 330) => {
      const grp = new THREE.Group();
      const cafe = P3.boxFold({
        w: 6.0, d: 4.2, wallH: 3.8, roofH: 2.2, overhang: 0.34, paper, seed, print: printOpts,
        paints: {
          front: paintPencilHouseWall(P2, { wall: "#ebd6b8", trim: "#6e4e38", shutter: "#c9857a", door: true, stories: 1 }),
          gable: paintPencilHouseWall(P2, { wall: "#dfcaa8", trim: "#6e4e38", door: false, stories: 1 }),
          roof: paintPencilRoof(P2, "#7c5d44", 5),
        },
      });
      cafe.position.set(0, 0, 2.1);
      grp.add(cafe);
      addAwning(grp, 3.4, 2.15, 2.55, "#8c6244", "#faf3e2", seed + 1);
      addSignPedestal(grp, 6.05, 2.2, 1.5);
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 0.14, 14), bMat("#fffcf2"));
      saucer.position.set(0, 6.22, 0);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.58, 1.05, 14), bMat("#7ba89b"));
      cup.position.set(0, 6.8, 0); cup.castShadow = true;
      const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.08, 12), bMat("#5c3a24"));
      coffee.position.set(0, 7.3, 0);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 8, 12, Math.PI), bMat("#7ba89b"));
      handle.rotation.z = -Math.PI / 2; handle.position.set(0.76, 6.82, 0);
      const steam1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), bMat("#faf5ea", 0.12));
      steam1.position.set(-0.15, 7.75, 0);
      const steam2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), bMat("#faf5ea", 0.12));
      steam2.position.set(0.18, 8.1, 0);
      grp.add(saucer, cup, coffee, handle, steam1, steam2);
      return grp;
    };

    // 🍵 10) Japanese Matcha Teahouse (two-tier tiled eaves, noren curtain & hanging lantern!)
    const buildTeahouse3D = (seed = 340) => {
      const grp = new THREE.Group();
      const base = P3.boxFold({
        w: 6.2, d: 4.4, wallH: 3.4, roofH: 2.3, overhang: 0.52, paper, seed, print: printOpts,
        paints: {
          front: paintPencilHouseWall(P2, { wall: "#f5efe0", trim: "#594335", shutter: "#7ba372", door: true, stories: 1 }),
          gable: paintPencilHouseWall(P2, { wall: "#ebe3d0", trim: "#594335", door: false, stories: 1 }),
          roof: paintPencilRoof(P2, "#5c686e", 5),
        },
      });
      base.position.set(0, 0, 2.2);
      grp.add(base);
      // Japanese lower pent eave (hisashi) + matcha noren curtains + glowing paper lanterns
      const hisashi = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.16, 1.35), bMat("#5c686e"));
      hisashi.position.set(0, 2.75, 2.55); hisashi.rotation.x = 0.24; hisashi.castShadow = true;
      grp.add(hisashi);
      [-2.2, 2.2].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.65, 8), bMat("#6e4e38"));
        post.position.set(px, 1.32, 2.85); post.castShadow = true;
        grp.add(post);
      });
      [-0.55, 0, 0.55].forEach((nx) => {
        const noren = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.08), bMat("#6d947c"));
        noren.position.set(nx, 1.85, 2.38);
        grp.add(noren);
      });
      [-1.6, 1.6].forEach((lx) => {
        const lant = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.42, 8), bMat("#d4665c"));
        lant.position.set(lx, 2.38, 2.78);
        grp.add(lant);
      });
      // Rooftop Japanese teapot (with spout & arched handle!)
      addSignPedestal(grp, 5.75, 2.0, 1.2);
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), bMat("#6d947c"));
      pot.scale.set(1.15, 0.85, 1.15); pot.position.set(0, 6.25, 0); pot.castShadow = true;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.22, 8), bMat("#cfa354"));
      lid.position.set(0, 6.76, 0);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.65, 8), bMat("#6d947c"));
      spout.position.set(-0.68, 6.38, 0); spout.rotation.z = 0.78;
      const tHandle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 12, Math.PI), bMat("#7c583c"));
      tHandle.rotation.z = -Math.PI / 2; tHandle.position.set(0.62, 6.28, 0);
      grp.add(pot, lid, spout, tHandle);
      return grp;
    };

    // ⛪ 11) Storybook Hillside Chapel Church (rebuilt from assets/plaza_ref/b/prompt_4_0.jpg — contour grass hillside, stone steps flanked by cypress, stone buttresses, glowing stained-glass rose window, dusty-blue slate roof & bell steeple!)
    const buildChurch3D = (seed = 345) => {
      const grp = new THREE.Group();
      const wallMat = mkPaperMat({ map: mkWallTex("#f7f2e4", "#ebe2ce", seed), normalScale: 0.30 });
      const stoneMat = mkPaperMat({ map: mkBrickTex("#a89c8a", ["#d2c7b4", "#c4b8a4", "#dcd2c0"], 6, 4, 128, 256), normalScale: 0.38 });
      const slatePal = ["#6c8396", "#7890a4", "#5e7588", "#8098ac"];
      const chRoof = mkShingleMatSet("#44586a", slatePal, 7, 10, 512, 256, 0.38);
      const woodMat = mkPaperMat({ color: "#8c6240", normalScale: 0.34 });
      const brassMat = mkPaperMat({ color: "#d4aa52", normalScale: 0.24 });

      // Layered hillside grass-and-kraft contour plinth
      [[7.2, 0.42, 8.8, "#8da268"], [6.7, 0.44, 8.2, "#9cb276"], [6.2, 0.42, 7.6, "#a8be82"]].forEach(([w, h, d, col], idx) => {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mkPaperMat({ color: col, normalScale: 0.32 }));
        tier.position.set(0, idx * 0.36 + h * 0.5, 0.15 - idx * 0.12);
        tier.castShadow = true; tier.receiveShadow = true;
        grp.add(tier);
      });
      const baseY = 1.16, hw = 4.6, hd = 6.2, hh = 3.65;

      // Pale ivory stucco nave + front stone staircase!
      const nave = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), wallMat);
      nave.position.set(0, baseY + hh * 0.5, -0.35); nave.castShadow = true; nave.receiveShadow = true;
      grp.add(nave);
      for (let s = 0; s < 5; s++) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.24, 0.46), mkPaperMat({ color: "#ddd4c2" }));
        st.position.set(0, s * 0.23 + 0.14, 2.95 + (4 - s) * 0.38);
        st.receiveShadow = true; grp.add(st);
      }
      // Stone stair cheek walls + flanking cypress trees!
      [-1.22, 1.22].forEach((sx) => {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 2.15), mkPaperMat({ color: "#cbc0ac" }));
        cheek.position.set(sx, 0.58, 3.65); cheek.rotation.x = 0.42;
        grp.add(cheek);
        addPottedPlant3D(grp, sx * 1.48, 0.92, 3.15, 1.18, "cypress", 346);
        addPottedPlant3D(grp, sx * 1.62, 0.55, 3.92, 0.92, "cypress", 347);
      });

      // Stepped stone buttresses along nave sides & front corners
      [-1, 1].forEach((sx) => {
        [-1.85, 0.0, 1.85].forEach((bz) => {
          const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.25, 0.56), stoneMat);
          b1.position.set(sx * (hw * 0.5 + 0.28), baseY + 1.12, -0.35 + bz); b1.castShadow = true;
          const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.05, 0.52), stoneMat);
          b2.position.set(sx * (hw * 0.5 + 0.16), baseY + 2.68, -0.35 + bz);
          grp.add(b1, b2);
        });
      });

      // Steep dusty-blue slate gable roof
      const ridgeH = 2.95, ov = 0.42;
      addGablePanel(grp, hw, ridgeH, 0.22, wallMat, 0, baseY + hh, -0.35 + hd * 0.5 - 0.11, 0);
      addGablePanel(grp, hw, ridgeH, 0.22, wallMat, 0, baseY + hh, -0.35 - hd * 0.5 + 0.11, 0);
      const slopeLen = Math.hypot(hw * 0.5 + ov, ridgeH + 0.15);
      const slopeAng = Math.atan2(ridgeH, hw * 0.5);
      const rL = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.15, hd + ov * 2), chRoof.l);
      rL.position.set(-(hw * 0.5 + ov) * 0.5, baseY + hh + ridgeH * 0.5 + 0.08, -0.35);
      rL.rotation.z = slopeAng; rL.castShadow = true;
      const rR = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.15, hd + ov * 2), chRoof.r);
      rR.position.set((hw * 0.5 + ov) * 0.5, baseY + hh + ridgeH * 0.5 + 0.08, -0.35 + 0.004);
      rR.rotation.z = -slopeAng; rR.castShadow = true;
      grp.add(rL, rR);

      // Arched double timber doors + intricate glowing stained-glass rose window!
      const dZ = -0.35 + hd * 0.5 + 0.05;
      const dSurr = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.22, 0.14), stoneMat);
      dSurr.position.set(0, baseY + 1.11, dZ);
      const dPanel = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.72, 0.18), woodMat);
      dPanel.position.set(0, baseY + 0.86, dZ + 0.02);
      const dArch = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.18, 14, 1, false, 0, Math.PI), woodMat);
      dArch.rotation.z = Math.PI / 2; dArch.rotation.y = Math.PI / 2; dArch.position.set(0, baseY + 1.72, dZ + 0.02);
      grp.add(dSurr, dPanel, dArch);

      // Rose window above doorway
      const rY = baseY + 3.68;
      const rRim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.10, 8, 20), mkPaperMat({ color: "#d4c8b0" }));
      rRim.position.set(0, rY, dZ + 0.08);
      const rGlass = makeGlowMesh(new THREE.CircleGeometry(0.70, 20), "#ffe9b2", "#e8b35a");
      rGlass.position.set(0, rY, dZ + 0.06);
      const rCore = new THREE.Mesh(new THREE.CircleGeometry(0.24, 12), mkPaperMat({ color: "#8cb4cc" }));
      rCore.position.set(0, rY, dZ + 0.15);
      grp.add(rRim, rGlass, rCore);
      for (let i = 0; i < 8; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.38, 0.06), mkPaperMat({ color: "#d4c8b0" }));
        spoke.position.set(0, rY, dZ + 0.11 + (i % 4) * 0.004); spoke.rotation.z = (i * Math.PI) / 4;
        grp.add(spoke);
      }
      // Side glowing lancet windows between buttresses
      [-1, 1].forEach((sx) => {
        [-0.92, 0.92].forEach((wz) => {
          addArchedWin3D(grp, 0.56, 1.55, sx * (hw * 0.5 + 0.04), baseY + 1.78, -0.35 + wz, sx * Math.PI / 2, "#b5a68e");
        });
      });

      // Slender front bell steeple + arched open belfry + hanging brass bell + tiny golden cross!
      const stY = baseY + hh + ridgeH - 0.15;
      const stCol = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.25, 1.48), wallMat);
      stCol.position.set(0, stY + 0.72, 1.85); stCol.castShadow = true;
      grp.add(stCol);
      // Corner piers around open belfry
      [-0.56, 0.56].forEach((px) => [-0.56, 0.56].forEach((pz) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.45, 0.28), wallMat);
        pier.position.set(px, stY + 2.48, 1.85 + pz);
        grp.add(pier);
      }));
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.52, 12), brassMat);
      bell.position.set(0, stY + 2.45, 1.85);
      const bRoofL = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.88), chRoof.l);
      bRoofL.position.set(-0.48, stY + 3.66, 1.85); bRoofL.rotation.z = 0.85;
      const bRoofR = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.88), chRoof.r);
      bRoofR.position.set(0.48, stY + 3.66, 1.85 + 0.004); bRoofR.rotation.z = -0.85;
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.72, 0.10), brassMat);
      crossV.position.set(0, stY + 4.48, 1.85);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.12), brassMat);
      crossH.position.set(0, stY + 4.58, 1.85);
      grp.add(bell, bRoofL, bRoofR, crossV, crossH);
      return grp;
    };
    addEditableProp("def_church", "church", "⛪ 教堂", registerGlow(buildChurch3D(345)), 38.5, -10.8, -0.35, 0.02, 0.01, 0.2, 4.4);

    // 🎭 12) Paper Puppet Theater (rebuilt from gflow-cli papercraft concept: assets/theater_ref/07dc6aed-4ff3-4628-90a3-219de6033405_1.jpg)
    const buildTheater3D = (seed = 398) => {
      const grp = new THREE.Group();
      const rng = P2.rng(seed);
      const mkPaperTex = (w, h, drawFn) => {
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        const g = cv.getContext("2d");
        drawFn(g, w, h);
        if (paper?.sheet) {
          g.save();
          g.globalCompositeOperation = "multiply";
          g.globalAlpha = 0.28;
          g.fillStyle = g.createPattern(paper.sheet, "repeat");
          g.fillRect(0, 0, w, h);
          g.restore();
        }
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = customAniso || 8;
        return tex;
      };
      const mkMat = (opts) => P3.paperMaterial({
        normalMap: paper?.normalMap || null,
        normalScale: opts.normalScale ?? 0.42,
        ...opts,
      });

      // --- Textures: (1) Hand-painted sandstone brick plinth (8:1 ratio matching plinth!) ---
      const stoneTex = mkPaperTex(512, 64, (g, w, h) => {
        g.fillStyle = "#b5a692"; g.fillRect(0, 0, w, h);
        const cols = ["#cfc2af", "#c2b39f", "#d8ccb8", "#b9ab97"];
        const rows = 3, perRow = 12, cw = w / perRow, rh = h / rows;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * (cw * 0.5);
          for (let c = -1; c <= perRow; c++) {
            const bx = c * cw + off + 2, by = r * rh + 2;
            g.fillStyle = cols[((c + perRow) % cols.length + r * 2) % cols.length];
            g.beginPath(); g.roundRect(bx, by, cw - 4, rh - 4, 2.5); g.fill();
            g.strokeStyle = "rgba(255,250,238,0.38)"; g.lineWidth = 1.0;
            g.beginPath(); g.moveTo(bx + 1.5, by + rh - 6); g.lineTo(bx + 1.5, by + 1.5); g.lineTo(bx + cw - 6, by + 1.5); g.stroke();
            g.strokeStyle = "rgba(96,80,62,0.28)"; g.lineWidth = 1.0;
            g.beginPath(); g.roundRect(bx, by, cw - 4, rh - 4, 2.5); g.stroke();
          }
        }
      });
      // --- Texture: (2) Warm ivory watercolor cardstock wall ---
      const wallTex = mkPaperTex(256, 256, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#fcf5e6"); grad.addColorStop(1, "#ede1c8");
        g.fillStyle = grad; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 42; i++) {
          g.fillStyle = i % 2 ? "rgba(218,198,166,0.14)" : "rgba(255,252,245,0.20)";
          g.beginPath(); g.ellipse(rng() * w, rng() * h, 18 + rng() * 34, 12 + rng() * 24, rng(), 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = "rgba(182,158,126,0.32)"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
      });
      // --- Texture: (3) Layered crimson fish-scale shingle roof (rotated ±90° per slope so scallops cascade downward!) ---
      const shingleTexBase = mkPaperTex(512, 256, (g, w, h) => {
        g.fillStyle = "#6e1f24"; g.fillRect(0, 0, w, h);
        const sCols = ["#9b2f36", "#8d2830", "#a6383e", "#812329"];
        const rows = 7, perRow = 11, cw = w / perRow, rh = h / rows;
        for (let r = 0; r <= rows; r++) {
          const off = (r % 2) * (cw * 0.5);
          const cy = r * rh;
          for (let c = -1; c <= perRow + 1; c++) {
            const cx = c * cw + off;
            g.fillStyle = "rgba(44,10,14,0.38)";
            g.beginPath(); g.arc(cx, cy + 4, cw * 0.54, 0, Math.PI); g.fill();
            g.fillStyle = sCols[(c + perRow + r * 3) % sCols.length];
            g.beginPath(); g.rect(cx - cw * 0.53, cy - rh * 0.72, cw * 1.06, rh * 0.74); g.arc(cx, cy, cw * 0.53, 0, Math.PI); g.fill();
            g.strokeStyle = "rgba(255,212,208,0.18)"; g.lineWidth = 1.4;
            g.beginPath(); g.arc(cx, cy, cw * 0.49, 0.25, Math.PI - 0.25); g.stroke();
            g.strokeStyle = "rgba(62,14,18,0.42)"; g.lineWidth = 1.5;
            g.beginPath(); g.arc(cx, cy, cw * 0.53, 0, Math.PI); g.stroke();
          }
        }
      });
      const shingleTexL = shingleTexBase.clone();
      shingleTexL.needsUpdate = true;
      shingleTexL.center.set(0.5, 0.5);
      shingleTexL.rotation = -Math.PI / 2;
      const shingleTexR = shingleTexBase.clone();
      shingleTexR.needsUpdate = true;
      shingleTexR.center.set(0.5, 0.5);
      shingleTexR.rotation = Math.PI / 2;

      // --- Texture: (4) Red & ivory striped marquee canopy ---
      const awningTex = mkPaperTex(512, 128, (g, w, h) => {
        const stripes = 11, sw = w / stripes;
        for (let i = 0; i < stripes; i++) {
          g.fillStyle = i % 2 === 0 ? "#a5353a" : "#f7ebd4";
          g.fillRect(i * sw, 0, sw + 0.5, h);
          g.strokeStyle = "rgba(104,70,54,0.22)"; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(i * sw, 0); g.lineTo(i * sw, h); g.stroke();
        }
        const shade = g.createLinearGradient(0, 0, 0, h);
        shade.addColorStop(0, "rgba(60,30,22,0.18)"); shade.addColorStop(0.55, "rgba(255,250,240,0)"); shade.addColorStop(1, "rgba(60,28,22,0.14)");
        g.fillStyle = shade; g.fillRect(0, 0, w, h);
      });

      const stoneMat = mkMat({ map: stoneTex, normalScale: 0.48 });
      const stoneTopMat = mkMat({ color: "#dfd3bf", normalScale: 0.34 });
      const wallMat = mkMat({ map: wallTex, normalScale: 0.32 });
      const trimMat = mkMat({ color: "#efe3cc", normalScale: 0.25 });
      const roofMatL = mkMat({ map: shingleTexL, normalScale: 0.56 });
      const roofMatR = mkMat({ map: shingleTexR, normalScale: 0.56 });
      const velvetMat = mkMat({ color: "#8c1d2c", normalScale: 0.5 });
      const velvetDblMat = mkMat({ color: "#8c1d2c", normalScale: 0.5, side: THREE.DoubleSide });
      const trimDblMat = mkMat({ color: "#efe3cc", normalScale: 0.25, side: THREE.DoubleSide });
      const velvetDarkMat = mkMat({ color: "#63121d", normalScale: 0.45 });
      const goldMat = mkMat({ color: "#dfb14a", normalScale: 0.25, emissive: "#5a3c0c", emissiveIntensity: 0.14 });
      const woodMat = mkMat({ color: "#c9aa82", normalScale: 0.35 });
      const potMat = mkMat({ color: "#b67452", normalScale: 0.36 });
      const leafMat = mkMat({ color: "#6b9362", normalScale: 0.3 });

      const addBox = (w, h, d, mat, x, y, z, shadow = true) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        m.castShadow = shadow; m.receiveShadow = true;
        grp.add(m);
        return m;
      };

      // 1) Stepped stone-brick plinth & 2-step grand front staircase
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 5.6), [stoneMat, stoneMat, stoneTopMat, stoneMat, stoneMat, stoneMat]);
      plinth.position.set(0, 0.36, 0);
      plinth.castShadow = true; plinth.receiveShadow = true;
      grp.add(plinth);
      addBox(3.5, 0.48, 0.52, stoneMat, 0, 0.24, 3.04);
      addBox(3.5, 0.06, 0.54, stoneTopMat, 0, 0.49, 3.04, false);
      addBox(3.5, 0.24, 0.52, stoneMat, 0, 0.12, 3.54);
      addBox(3.5, 0.05, 0.54, stoneTopMat, 0, 0.25, 3.54, false);

      // 2) Main ivory cardstock auditorium hall + corner paper pilasters
      addBox(5.9, 3.65, 4.5, wallMat, 0, 0.72 + 1.825, -0.1);
      [[-2.94, 2.13], [2.94, 2.13], [-2.94, -2.33], [2.94, -2.33]].forEach(([cx, cz]) => {
        addBox(0.24, 3.68, 0.24, trimMat, cx, 0.72 + 1.84, cz);
      });

      // 3) Deep arched doorway + velvet-crimson draped curtains + gold tassels + miniature diorama stage inside!
      const archX = 0, archZ = 2.17;
      const archHoleShape = new THREE.Shape();
      archHoleShape.moveTo(-1.35, 0);
      archHoleShape.lineTo(-1.35, 1.55);
      archHoleShape.quadraticCurveTo(-1.35, 2.48, 0, 2.52);
      archHoleShape.quadraticCurveTo(1.35, 2.48, 1.35, 1.55);
      archHoleShape.lineTo(1.35, 0);
      archHoleShape.closePath();

      // Inner dark wooden shadow box behind curtains
      const recess = new THREE.Mesh(new THREE.ShapeGeometry(archHoleShape), mkMat({ color: "#4e2a1e", normalScale: 0.2 }));
      recess.position.set(archX, 0.74, archZ);
      grp.add(recess);
      // Warm miniature puppet stage diorama glowing inside doorway!
      const stageFloor = addBox(2.4, 0.12, 0.18, woodMat, 0, 1.02, archZ + 0.04, false);
      const miniBack = makeGlowMesh(new THREE.PlaneGeometry(1.75, 1.25), "#fff2c6", "#f4c878");
      miniBack.position.set(0, 1.72, archZ + 0.03);
      grp.add(miniBack);
      const miniHill = new THREE.Mesh(new THREE.CircleGeometry(0.68, 14, 0, Math.PI), leafMat);
      miniHill.position.set(-0.22, 1.08, archZ + 0.05);
      const miniHill2 = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14, 0, Math.PI), mkMat({ color: "#88ab72" }));
      miniHill2.position.set(0.32, 1.08, archZ + 0.06);
      grp.add(miniHill, miniHill2);

      // Ornate layered cardstock arch frame around doorway
      const outerArch = new THREE.Shape();
      outerArch.moveTo(-1.62, 0);
      outerArch.lineTo(-1.62, 1.62);
      outerArch.quadraticCurveTo(-1.62, 2.76, 0, 2.82);
      outerArch.quadraticCurveTo(1.62, 2.76, 1.62, 1.62);
      outerArch.lineTo(1.62, 0);
      outerArch.lineTo(1.32, 0);
      outerArch.lineTo(1.32, 1.54);
      outerArch.quadraticCurveTo(1.32, 2.46, 0, 2.50);
      outerArch.quadraticCurveTo(-1.32, 2.46, -1.32, 1.54);
      outerArch.lineTo(-1.32, 0);
      outerArch.closePath();
      const archFrame = new THREE.Mesh(new THREE.ExtrudeGeometry(outerArch, { depth: 0.22, bevelEnabled: false }), trimMat);
      archFrame.position.set(archX, 0.72, archZ - 0.02);
      archFrame.castShadow = true; archFrame.receiveShadow = true;
      grp.add(archFrame);

      // Velvet-crimson draped side curtains with gold tieback tassels
      [-1, 1].forEach((side) => {
        const topCur = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 1.18, 10), velvetMat);
        topCur.position.set(side * 1.02, 2.42, archZ + 0.12);
        topCur.rotation.z = side * 0.28;
        const botCur = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 1.16, 10), velvetMat);
        botCur.position.set(side * 0.94, 1.32, archZ + 0.12);
        botCur.rotation.z = -side * 0.18;
        const foldInner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.95, 8), velvetDarkMat);
        foldInner.position.set(side * 1.15, 1.82, archZ + 0.08);
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 7, 14), goldMat);
        tie.position.set(side * 0.88, 1.82, archZ + 0.14);
        tie.rotation.x = Math.PI * 0.48;
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 8), goldMat);
        tassel.position.set(side * 0.78, 1.62, archZ + 0.22);
        grp.add(topCur, botCur, foldInner, tie, tassel);
      });
      // Top arched velvet valance swag
      const valance = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.22, 8, 18, Math.PI), velvetMat);
      valance.position.set(0, 2.26, archZ + 0.11);
      valance.scale.set(1.12, 0.72, 0.65);
      grp.add(valance);

      // 4) Side ticket booth windows (right & left walls, classical pediment + wooden ledge!)
      [-1, 1].forEach((side) => {
        const wx = side * 2.98, wz = -0.05;
        const booth = new THREE.Group();
        booth.position.set(wx, 1.95, wz);
        booth.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        const winBg = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.48), mkMat({ color: "#e6d8be" }));
        // Upper warm glowing frosted transom glass + lower dark arched ticket speak-hole (matches concept!)
        const winGlass = makeGlowMesh(new THREE.PlaneGeometry(0.76, 0.56), "#ffedb8", "#f0b85a");
        winGlass.position.set(0, 0.24, 0.03);
        const winDivH = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.08), trimMat);
        winDivH.position.set(0, -0.05, 0.05);
        const winHole = new THREE.Mesh(new THREE.CircleGeometry(0.24, 14, 0, Math.PI), mkMat({ color: "#3b231c" }));
        winHole.position.set(0, -0.34, 0.03);
        const winHoleBot = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.30), mkMat({ color: "#3b231c" }));
        winHoleBot.position.set(0, -0.49, 0.03);
        const winFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.12), trimMat); winFrameL.position.set(-0.56, 0, 0.04);
        const winFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.12), trimMat); winFrameR.position.set(0.56, 0, 0.04);
        const pedL = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.16), trimMat); pedL.position.set(-0.34, 0.86, 0.06); pedL.rotation.z = 0.44;
        const pedR = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.16), trimMat); pedR.position.set(0.34, 0.86, 0.066); pedR.rotation.z = -0.44;
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.56), woodMat); ledge.position.set(0, -0.68, 0.24);
        ledge.castShadow = true;
        booth.add(winBg, winGlass, winDivH, winHole, winHoleBot, winFrameL, winFrameR, pedL, pedR, ledge);
        grp.add(booth);
      });

      // 5) Stepped gambrel / two-tier crimson fish-scale shingle roof + true arched upper window!
      const addRoofSlope = (w, len, x, y, z, rx, rz, sideMat) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, len), sideMat);
        m.position.set(x, y, z);
        m.rotation.set(rx, 0, rz);
        m.castShadow = true; m.receiveShadow = true;
        grp.add(m);
        return m;
      };
      // Lower side eaves skirts (fish-scale shingles cascade downward!)
      addRoofSlope(1.88, 5.2, -2.58, 4.78, -0.1, 0, 0.52, roofMatL);
      addRoofSlope(1.88, 5.2,  2.58, 4.78, -0.1, 0, -0.52, roofMatR);
      // Raised center clerestory gable body
      addBox(3.65, 1.46, 4.5, wallMat, 0, 5.10, -0.1);
      // Triangular gable peak prism (matches clerestory wall ±1.825 cleanly!)
      const peakShape = new THREE.Shape();
      peakShape.moveTo(-1.825, 0); peakShape.lineTo(0, 1.32); peakShape.lineTo(1.825, 0); peakShape.closePath();
      const peakMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(peakShape, { depth: 4.52, bevelEnabled: false }), wallMat);
      peakMesh.position.set(0, 5.82, -2.36);
      peakMesh.castShadow = true; peakMesh.receiveShadow = true;
      grp.add(peakMesh);
      // Upper pitched crimson fish-scale shingle roof slopes
      const upSlopeAng = Math.atan2(1.32, 1.825);
      addRoofSlope(2.60, 5.22, -1.10, 6.46, -0.1, 0, upSlopeAng, roofMatL);
      addRoofSlope(2.60, 5.22,  1.10, 6.46, -0.1 + 0.004, 0, -upSlopeAng, roofMatR);
      // Cream cardstock ridge cap & front gable trim edges
      addBox(0.28, 0.22, 5.24, trimMat, 0, 7.20, -0.1);
      const tEdgeL = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.16, 0.14), trimMat);
      tEdgeL.position.set(-1.10, 6.44, 2.50); tEdgeL.rotation.z = upSlopeAng;
      const tEdgeR = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.16, 0.14), trimMat);
      tEdgeR.position.set(1.10, 6.44, 2.508); tEdgeR.rotation.z = -upSlopeAng;
      grp.add(tEdgeL, tEdgeR);

      // True glowing arched clerestory window on upper front gable
      const upArchS = new THREE.Shape();
      upArchS.moveTo(-0.46, -0.46); upArchS.lineTo(-0.46, 0.14); upArchS.absarc(0, 0.14, 0.46, Math.PI, 0, true); upArchS.lineTo(0.46, -0.46); upArchS.closePath();
      const upFrame = new THREE.Mesh(new THREE.ExtrudeGeometry(upArchS, { depth: 0.12, bevelEnabled: false }), trimMat);
      upFrame.position.set(0, 5.36, 2.15);
      const upGlowTop = makeGlowMesh(new THREE.CircleGeometry(0.35, 14, 0, Math.PI), "#fff3c4", "#f6bc52");
      upGlowTop.position.set(0, 5.50, 2.28);
      const upGlowBot = makeGlowMesh(new THREE.PlaneGeometry(0.70, 0.50), "#fff3c4", "#f6bc52");
      upGlowBot.position.set(0, 5.25, 2.28);
      const upBarV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.80, 0.06), woodMat); upBarV.position.set(0, 5.40, 2.30);
      const upBarH = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.06, 0.06), woodMat); upBarH.position.set(0, 5.36, 2.308);
      grp.add(upFrame, upGlowTop, upGlowBot, upBarV, upBarH);

      // 6) Scalloped red-and-cream striped marquee awning (tucked neatly inside side eaves, zero wall gap!)
      const awnMat = mkMat({ map: awningTex, normalScale: 0.28, side: THREE.DoubleSide });
      const awning = new THREE.Mesh(new THREE.PlaneGeometry(5.65, 1.54), awnMat);
      awning.position.set(0, 4.02, 2.84);
      awning.rotation.x = -Math.PI * 0.36;
      awning.castShadow = true; awning.receiveShadow = true;
      grp.add(awning);
      const tabGeo = new THREE.CircleGeometry(0.256, 12, Math.PI, Math.PI);
      for (let i = 0; i < 11; i++) {
        const tx = -2.56 + i * 0.512;
        const tabMat = i % 2 === 0 ? velvetDblMat : trimDblMat;
        const tab = new THREE.Mesh(tabGeo, tabMat);
        tab.position.set(tx, 3.69, 3.53);
        grp.add(tab);
      }

      // Draped glowing string bulbs along front awning AND both side eaves (lights up at dusk/night!)
      const addBulbGarland = (pts) => {
        const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
        const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.025, 5, false), mkMat({ color: "#3b2c22" }));
        grp.add(wire);
        for (let i = 1; i < 8; i++) {
          const p = curve.getPoint(i / 8);
          const bulb = makeGlowMesh(new THREE.SphereGeometry(0.105, 8, 8), "#fff5c8", "#ffca5c");
          bulb.position.set(p.x, p.y - 0.11, p.z);
          grp.add(bulb);
        }
      };
      addBulbGarland([[-2.72, 3.74, 3.57], [-1.36, 3.46, 3.61], [0, 3.62, 3.59], [1.36, 3.46, 3.61], [2.72, 3.74, 3.57]]);
      [-1, 1].forEach((side) => {
        const bx = side * 3.16;
        addBulbGarland([[bx, 4.22, 1.95], [bx, 3.92, 0.75], [bx, 4.18, -0.25], [bx, 3.90, -1.35], [bx, 4.20, -2.2]]);
      });

      // 7) Ornate golden die-cut theater masks & 3-star rooftop crest (in front of ridge & staggered Z!)
      const crest = new THREE.Group();
      crest.position.set(0, 7.18, 2.66);
      const maskShape = new THREE.Shape();
      maskShape.moveTo(0, 0.50);
      maskShape.bezierCurveTo(0.38, 0.50, 0.42, 0.06, 0.34, -0.22);
      maskShape.quadraticCurveTo(0.22, -0.52, 0, -0.54);
      maskShape.quadraticCurveTo(-0.22, -0.52, -0.34, -0.22);
      maskShape.bezierCurveTo(-0.42, 0.06, -0.38, 0.50, 0, 0.50);
      const maskGeo = new THREE.ExtrudeGeometry(maskShape, { depth: 0.08, bevelEnabled: false });
      const makeMask = (x, z, rotZ, happy) => {
        const mGrp = new THREE.Group();
        mGrp.position.set(x, 0, z);
        mGrp.rotation.z = rotZ;
        const face = new THREE.Mesh(maskGeo, goldMat);
        const eyeGeo = new THREE.BoxGeometry(0.18, 0.07, 0.12);
        const eyeMat = mkMat({ color: "#6b4710" });
        const eL = new THREE.Mesh(eyeGeo, eyeMat); eL.position.set(-0.15, 0.14, 0.04);
        const eR = new THREE.Mesh(eyeGeo, eyeMat); eR.position.set(0.15, 0.14, 0.04);
        const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.036, 6, 12, Math.PI), eyeMat);
        if (happy) {
          // 笑臉 ∪：旋轉 π，置於略高處
          mouth.position.set(0, -0.10, 0.09);
          mouth.rotation.z = Math.PI;
        } else {
          // 悲臉 ∩：不旋轉，置於略低處
          mouth.position.set(0, -0.26, 0.09);
          mouth.rotation.z = 0;
        }
        mGrp.add(face, eL, eR, mouth);
        return mGrp;
      };
      crest.add(makeMask(-0.40, 0.0, 0.16, true), makeMask(0.40, 0.08, -0.16, false));
      const addStar = (x, y, r) => {
        const st = makeGlowMesh(new THREE.OctahedronGeometry(r, 0), "#ffe999", "#e8b33c");
        st.scale.set(1, 1.05, 0.35);
        st.position.set(x, y, 0.02);
        crest.add(st);
      };
      addStar(0, 0.72, 0.28);
      addStar(-0.44, 0.56, 0.17);
      addStar(0.44, 0.56, 0.17);
      grp.add(crest);

      // 8) 4 cute miniature terracotta potted flowers flanking the front steps
      const addPottedFlower = (x, y, z, petalHex) => {
        const p = new THREE.Group();
        p.position.set(x, y, z);
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.38, 10), potMat);
        pot.position.y = 0.19; pot.castShadow = true;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.08, 10), potMat);
        rim.position.y = 0.37;
        p.add(pot, rim);
        const flMat = mkMat({ color: petalHex });
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + rng() * 0.4;
          const lf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), leafMat);
          lf.scale.set(0.7, 1.3, 0.4);
          lf.position.set(Math.cos(ang) * 0.14, 0.50, Math.sin(ang) * 0.14);
          const bl = new THREE.Mesh(new THREE.SphereGeometry(0.10, 7, 7), flMat);
          bl.position.set(Math.cos(ang + 0.3) * 0.13, 0.62 + rng() * 0.12, Math.sin(ang + 0.3) * 0.13);
          p.add(lf, bl);
        }
        grp.add(p);
      };
      addPottedFlower(-2.38, 0.72, 2.38, "#e88da3");
      addPottedFlower(-1.42, 0.48, 3.04, "#f2b8c6");
      addPottedFlower( 2.02, 0.0,  3.22, "#c63e4a");
      addPottedFlower( 2.42, 0.72, 2.38, "#f7e6e6");

      return grp;
    };
    addEditableProp("def_theater", "theater", "🎭 紙雕大劇場", buildTheater3D(398), -20.0, -10.5, 0.16, 0.02, 0.01, 0.2, 3.8);

    // Spinning Windmill in SW Farm (editable landmark & reusable catalog builder)
    const windmillHubs = [];
    const singleBlade = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#946e4c"); P2.draw2.rect(gg, -0.08, 0, 0.16, 3.3, 0.03);
      gg.fillStyle = ink("#fcf4e0"); P2.draw2.rect(gg, 0.06, 0.65, 0.85, 2.5, 0.06);
      gg.fillStyle = ink("#c79a6c", "print");
      for (let y = 0.9; y <= 2.9; y += 0.5) P2.draw2.rect(gg, 0.06, y, 0.85, 0.06, 0.01);
    }, { w: 2.1, h: 3.65, res: 36, name: "blade" });
    const bladeMat = P3.makeCard(singleBlade[0], { paint: singleBlade[1], paper, thickness: 0.06, ink: "#594335", pxPerUnit: 26, seed: 355, back: "mirror" }).material;
    // 🌬️ Windmill (rebuilt from assets/plaza_ref/a1/prompt_4_0.jpg — octagonal stone terrace, tapered sandstone tower, cedar shingle dome, 4 lattice linen sails, grain sacks & wheat)
    const buildWindmill = () => {
      const grp = new THREE.Group();
      const stoneMat = mkPaperMat({ map: mkBrickTex("#8a8072", ["#b8ae9e", "#aa9f8f", "#c7bdb0"], 2, 10, 512, 64), normalScale: 0.38 });
      const towerMat = mkPaperMat({ map: mkWallTex("#ead4b2", "#d8b48a", 350), normalScale: 0.34 });
      const cedarPal = ["#9e7e60", "#ad8c6d", "#8d7054", "#b59678"];
      const capMat = mkPaperMat({ map: mkShingleTex("#5e4836", cedarPal, 7, 14, 512, 256, 0), normalScale: 0.38 });
      const woodMat = mkPaperMat({ color: "#8c6240", normalScale: 0.34 });
      const linenMat = mkPaperMat({ map: mkWallTex("#f7efdc", "#ede0c4", 352, 128, 256, "rgba(156,130,96,0.22)"), normalScale: 0.26 });

      // Octagonal sandstone base terrace + front step
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 3.05, 0.56, 8), stoneMat);
      terrace.position.y = 0.28; terrace.castShadow = true; terrace.receiveShadow = true;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.32, 0.65), mkPaperMat({ color: "#bdb4a5", normalScale: 0.34 }));
      step.position.set(0, 0.16, 2.75);
      grp.add(terrace, step);

      // Tapered octagonal sandstone tower
      const baseY = 0.56;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 2.08, 5.25, 8), towerMat);
      tower.position.y = baseY + 2.625; tower.castShadow = true; tower.receiveShadow = true;
      grp.add(tower);

      // Arched wooden doorway at base facing front-left
      const doorGrp = new THREE.Group();
      const dSurr = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.48, 0.24), mkPaperMat({ color: "#bfb4a2" }));
      dSurr.position.y = 0.74;
      const dPanel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.24, 0.28), woodMat);
      dPanel.position.y = 0.62;
      const dArch = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12, 1, false, 0, Math.PI), woodMat);
      dArch.rotation.z = Math.PI / 2; dArch.rotation.y = Math.PI / 2; dArch.position.y = 1.24;
      doorGrp.add(dSurr, dPanel, dArch);
      doorGrp.position.set(0, baseY, 1.92);
      grp.add(doorGrp);

      // Glowing arched upper window
      addArchedWin3D(grp, 0.64, 0.92, 1.45, baseY + 3.62, 0.85, 0.88, "#7e5c3e", "#ffedb8", "#f0b85a", true);

      // Conical cedar shingle dome cap
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.88, 2.15, 16), capMat);
      cap.position.y = baseY + 5.25 + 0.95; cap.castShadow = true;
      const capRim = new THREE.Mesh(new THREE.CylinderGeometry(1.86, 1.88, 0.18, 16), woodMat);
      capRim.position.y = baseY + 5.20;
      grp.add(cap, capRim);

      // Spinning lattice linen sails (keep windmillHubs.push(hub)!)
      const hub = new THREE.Group();
      hub.position.set(0, baseY + 5.05, 2.22);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 1.25, 10), woodMat);
      axle.rotation.x = Math.PI / 2; axle.position.z = -0.45;
      hub.add(axle);
      for (let k = 0; k < 4; k++) {
        const arm = new THREE.Group();
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.85, 0.12), woodMat);
        spar.position.set(0, 1.95, 0.08); spar.castShadow = true;
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.88, 3.15, 0.045), linenMat);
        cloth.position.set(0.46, 2.18, 0.03); cloth.castShadow = true;
        arm.add(spar, cloth);
        // Lattice grid slats over linen paper
        for (let r = 0; r < 6; r++) {
          const hSlat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.055, 0.075), mkPaperMat({ color: "#b58d64" }));
          hSlat.position.set(0.46, 0.72 + r * 0.56, 0.06);
          arm.add(hSlat);
        }
        for (let c = 0; c < 2; c++) {
          const vSlat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.18, 0.075), mkPaperMat({ color: "#b58d64" }));
          vSlat.position.set(0.32 + c * 0.34, 2.18, 0.068);
          arm.add(vSlat);
        }
        arm.rotation.z = (k * Math.PI) / 2 + 0.38;
        hub.add(arm);
      }
      windmillHubs.push(hub);
      grp.add(hub);

      // Stacked burlap grain sacks & golden wheat sheaves
      const sackMat = mkPaperMat({ color: "#cbb084", normalScale: 0.36 });
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.68, 8), sackMat);
      s1.position.set(1.22, baseY + 0.34, 1.88); s1.castShadow = true;
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.44), sackMat);
      s2.position.set(1.78, baseY + 0.14, 1.56); s2.rotation.y = 0.4;
      const s3 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.26, 0.42), sackMat);
      s3.position.set(1.76, baseY + 0.40, 1.58); s3.rotation.y = 0.25;
      grp.add(s1, s2, s3);
      const wheatMat = mkPaperMat({ color: "#cfa552", normalScale: 0.24 });
      [[-1.85, 1.45], [2.12, 0.92], [-2.18, -0.55]].forEach(([wx, wz], idx) => {
        for (let w = 0; w < 5; w++) {
          const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72 + (w % 2) * 0.18, 0.04), wheatMat);
          stalk.position.set(wx + (w - 2) * 0.09, baseY + 0.36, wz + (idx % 2) * 0.06);
          stalk.rotation.z = (w - 2) * 0.14;
          grp.add(stalk);
        }
      });
      return grp;
    };
    addEditableProp("def_windmill", "windmill", "🌬️ 風車", buildWindmill(), -33.5, 18.2, 0.42, 0, 0, 0.2, 2.95);

    // SE Sakura Tea Gazebo (rebuilt from assets/plaza_ref/a2/prompt_0_0.jpg — hexagonal sandstone plinth, wooden steps, vermilion columns, dark-jade fish-scale upturned roof, golden gourd finial, hanging lanterns & cherry blossom vine!)
    const buildChineseGazebo3D = (scale = 1) => {
      const grp = new THREE.Group();
      const stoneMat = mkPaperMat({ map: mkWallTex("#dec49a", "#cba978", 3801), normalScale: 0.34 });
      const stoneTopMat = mkPaperMat({ color: "#ebd8b6", normalScale: 0.28 });
      const vermilionMat = mkPaperMat({ color: "#b84c3e", normalScale: 0.30 });
      const cedarMat = mkPaperMat({ color: "#9c6244", normalScale: 0.32 });
      const jadePal = ["#3f6b5c", "#4b7a6a", "#355e50", "#558574"];
      const roofMat = mkPaperMat({ map: mkShingleTex("#26443a", jadePal, 7, 12, 512, 256, 0), normalScale: 0.40 });
      const goldMat = mkPaperMat({ color: "#d9b054", normalScale: 0.28 });

      // 1) Two-tier hexagonal sandstone plinth + two wooden entry steps
      const base1 = new THREE.Mesh(new THREE.CylinderGeometry(3.22, 3.30, 0.30, 6), stoneMat);
      base1.position.y = 0.15; base1.rotation.y = Math.PI / 6; base1.castShadow = true; base1.receiveShadow = true;
      const base2 = new THREE.Mesh(new THREE.CylinderGeometry(2.74, 2.80, 0.26, 6), stoneTopMat);
      base2.position.y = 0.43; base2.rotation.y = Math.PI / 6; base2.castShadow = true; base2.receiveShadow = true;
      const st1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.65), cedarMat);
      st1.position.set(0, 0.08, 2.95);
      const st2 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.42), cedarMat);
      st2.position.set(0, 0.34, 2.72);
      grp.add(base1, base2, st1, st2);

      // 2) Six vermilion wooden columns on round stone bases
      const baseY = 0.56, pillarR = 2.28, colH = 2.86;
      const colPts = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        const cx = Math.cos(ang) * pillarR, cz = Math.sin(ang) * pillarR;
        colPts.push([cx, cz, ang]);
        const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.24, 10), stoneMat);
        sock.position.set(cx, baseY + 0.12, cz);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.135, colH, 10), vermilionMat);
        col.position.set(cx, baseY + 0.24 + colH * 0.5, cz); col.castShadow = true;
        grp.add(sock, col);
      }

      // 3) Curved railings & slatted benches on 5 sides (front entry facing +Z open!)
      for (let i = 0; i < 6; i++) {
        if (i === 1) continue; // open front entrance between cols 1 and 2
        const a0 = colPts[i][2], a1 = colPts[(i + 1) % 6][2];
        const x0 = colPts[i][0], z0 = colPts[i][1];
        const x1 = colPts[(i + 1) % 6][0], z1 = colPts[(i + 1) % 6][1];
        const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
        const sideLen = Math.hypot(x1 - x0, z1 - z0);
        const rotY = -((a0 + a1) * 0.5) + Math.PI / 2;
        const rGrp = new THREE.Group();
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(sideLen * 0.94, 0.08, 0.10), vermilionMat);
        topRail.position.y = 0.88;
        const midRail = new THREE.Mesh(new THREE.BoxGeometry(sideLen * 0.92, 0.06, 0.08), vermilionMat);
        midRail.position.y = 0.44;
        rGrp.add(topRail, midRail);
        for (let b = -3; b <= 3; b++) {
          const bal = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.72, 0.055), cedarMat);
          bal.position.set(b * (sideLen * 0.12), 0.50, 0);
          rGrp.add(bal);
        }
        const seat = new THREE.Mesh(new THREE.BoxGeometry(sideLen * 0.86, 0.09, 0.42), cedarMat);
        seat.position.set(0, 0.36, -0.22); seat.castShadow = true;
        rGrp.add(seat);
        rGrp.position.set(mx, baseY, mz); rGrp.rotation.y = rotY;
        grp.add(rGrp);
      }

      // 4) Eave ring beams + hanging glowing paper lanterns on all 6 corners!
      const beamTopY = baseY + colH + 0.16;
      const ringBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.38, 0.24, 6, 1, true), mkPaperMat({ color: "#b84c3e", normalScale: 0.30, side: THREE.DoubleSide }));
      ringBeam.position.y = beamTopY; ringBeam.rotation.y = Math.PI / 6;
      grp.add(ringBeam);
      colPts.forEach(([cx, cz, ang]) => {
        const lx = Math.cos(ang) * 3.12, lz = Math.sin(ang) * 3.12;
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), cedarMat);
        cord.position.set(lx, beamTopY - 0.14, lz);
        const body = makeGlowMesh(new THREE.SphereGeometry(0.19, 10, 8), "#ffd890", "#f4a852");
        body.scale.set(0.95, 1.25, 0.95); body.position.set(lx, beamTopY - 0.44, lz);
        const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8), vermilionMat);
        capT.position.set(lx, beamTopY - 0.22, lz);
        const capB = capT.clone(); capB.position.y = beamTopY - 0.66;
        grp.add(cord, body, capT, capB);
      });

      // 5) Graceful dark-jade fish-scale hexagonal upturned roof + curved corner ridges + golden gourd finial!
      const roofLower = new THREE.Mesh(new THREE.ConeGeometry(3.68, 1.65, 6), roofMat);
      roofLower.position.y = beamTopY + 0.72; roofLower.rotation.y = Math.PI / 6; roofLower.castShadow = true;
      const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(2.12, 1.85, 6), roofMat);
      roofUpper.position.y = beamTopY + 1.98; roofUpper.rotation.y = Math.PI / 6; roofUpper.castShadow = true;
      grp.add(roofLower, roofUpper);
      // Swept upturned corner ridge tips
      colPts.forEach(([, , ang]) => {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 4), mkPaperMat({ color: "#2d5246" }));
        tip.position.set(Math.cos(ang) * 3.38, beamTopY + 0.24, Math.sin(ang) * 3.38);
        tip.rotation.z = -Math.cos(ang) * 1.15;
        tip.rotation.x = Math.sin(ang) * 1.15;
        grp.add(tip);
      });
      // Golden gourd finial
      const gBase = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), goldMat);
      gBase.position.y = beamTopY + 2.98;
      const gTop = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), goldMat);
      gTop.position.y = beamTopY + 3.34;
      const gTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 8), goldMat);
      gTip.position.y = beamTopY + 3.60;
      grp.add(gBase, gTop, gTip);

      // 6) Delicate pink cherry blossom vine climbing front-left pillar!
      const px0 = colPts[2][0], pz0 = colPts[2][1];
      const blossomMat = mkPaperMat({ color: "#f2b2be", normalScale: 0.20 });
      const bCenterMat = mkPaperMat({ color: "#fce8ee" });
      const vineLeafMat = mkPaperMat({ color: "#688c55" });
      for (let k = 0; k < 10; k++) {
        const t = k / 9;
        const a = t * Math.PI * 2.2;
        const bx = px0 + Math.cos(a) * 0.20, by = baseY + 0.45 + t * 2.55, bz = pz0 + Math.sin(a) * 0.20;
        const bl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + (k % 2) * 0.03, 0), k % 3 === 0 ? bCenterMat : blossomMat);
        bl.position.set(bx, by, bz); grp.add(bl);
        if (k % 2 === 0) {
          const lf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), vineLeafMat);
          lf.position.set(bx + 0.10, by - 0.06, bz + 0.08); lf.rotation.z = 0.4;
          grp.add(lf);
        }
      }

      if (scale !== 1) grp.scale.setScalar(scale);
      return grp;
    };

    addEditableProp("def_gazebo", "gazebo", "⛩️ 涼亭", registerGlow(buildChineseGazebo3D(1)), 34.5, 14.2, -0.35, 0, 0, 0.18, 3.35);

    // 🎋 Ema Wishing Plaque Rack (rebuilt from assets/plaza_ref/c1/prompt_0_0.jpg — stone feet, cedar frame, shingled roof, red mizuhiki knot, hanging pentagonal plaques on red cords!)
    const buildEma3D = () => {
      const grp = new THREE.Group();
      const woodMat = mkPaperMat({ color: "#a47a52", normalScale: 0.34 });
      const darkWoodMat = mkPaperMat({ color: "#805a3a", normalScale: 0.32 });
      const stoneMat = mkPaperMat({ map: mkWallTex("#afa89b", "#968f82", 391, 128, 128), normalScale: 0.38 });
      const emaRoof = mkShingleMatSet("#7d624a", ["#a6886c", "#987a5f", "#b29476"], 4, 7, 256, 128, 0.36);
      const plaqueMat = mkPaperMat({ color: "#f6e8c8", normalScale: 0.22 });
      const cordMat = mkPaperMat({ color: "#c43f3c" });

      // Stone trapezoidal feet + vertical cedar posts
      [-1.32, 1.32].forEach((px) => {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.72), stoneMat);
        foot.position.set(px, 0.17, 0); foot.castShadow = true;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.38, 0.18), woodMat);
        post.position.set(px, 1.48, 0); post.castShadow = true;
        grp.add(foot, post);
      });
      // Crossbars & pitched wooden shingle roof cap
      [0.92, 1.72, 2.52].forEach((ry) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.10, 0.12), darkWoodMat);
        bar.position.set(0, ry, 0);
        grp.add(bar);
      });
      const rL = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.12, 0.96), emaRoof.l);
      rL.position.set(-0.82, 2.86, 0); rL.rotation.z = 0.44; rL.castShadow = true;
      const rR = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.12, 0.96), emaRoof.r);
      rR.position.set(0.82, 2.86, 0.004); rR.rotation.z = -0.44; rR.castShadow = true;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1.00), darkWoodMat);
      ridge.position.set(0, 3.28, 0);
      grp.add(rL, rR, ridge);

      // Decorative red mizuhiki knot & tiny pink blossoms under roof peak!
      [-0.18, 0.18].forEach((kx) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 6, 12), cordMat);
        ring.position.set(kx, 2.66, 0.14);
        grp.add(ring);
      });
      [[-0.36, 2.68], [0.36, 2.68]].forEach(([fx, fy]) => {
        const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), mkPaperMat({ color: "#f0b4be" }));
        fl.position.set(fx, fy, 0.14); grp.add(fl);
      });

      // Two rows of pentagonal cream wooden wishing plaques hanging on red cords!
      const pShape = new THREE.Shape();
      pShape.moveTo(-0.18, -0.22); pShape.lineTo(0.18, -0.22); pShape.lineTo(0.18, 0.08);
      pShape.lineTo(0, 0.22); pShape.lineTo(-0.18, 0.08); pShape.closePath();
      const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.055, bevelEnabled: false });
      pGeo.translate(0, 0, -0.027);
      [1.42, 0.62].forEach((py, rowIdx) => {
        [-1.0, -0.6, -0.2, 0.2, 0.6, 1.0].forEach((px, colIdx) => {
          const tile = new THREE.Mesh(pGeo, plaqueMat);
          tile.position.set(px, py, 0.09 + (colIdx % 2) * 0.02);
          tile.rotation.z = ((rowIdx + colIdx) % 2 ? 0.07 : -0.06);
          tile.rotation.y = (colIdx % 3 - 1) * 0.14;
          tile.castShadow = true;
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 5), cordMat);
          cord.position.set(px, py + 0.24, 0.08);
          grp.add(tile, cord);
        });
      });
      return grp;
    };
    addEditableProp("def_ema", "signpost", "🎋 繪馬架", buildEma3D(), 26.2, 16.5, -0.45, 0.08, 0, 0.22, 2.0);

    // === TRUE 3D PAPERCRAFT BUILDERS (Market Stall, Bench, Streetlamp, Farmland!) ===
    const _smMatCache = new Map();
    const smMat = (c, ns = 0.22) => {
      const k = `${String(c).toLowerCase()}|${ns}`;
      let m = _smMatCache.get(k);
      if (!m) {
        m = P3.paperMaterial({ color: c, normalMap: paper.normalMap, normalScale: ns });
        _smMatCache.set(k, m);
      }
      return m;
    };

    // 🚚 Market Food Cart (rebuilt from assets/plaza_ref/a2/prompt_2_0.jpg — cedar timber cart, 4 spoked wheels, scalloped striped awning, glowing string bulbs, produce crates & jam jars!)
    const buildMarketStall3D = (stripeCol = "#d96d62", seed = 401) => {
      const grp = new THREE.Group();
      const woodMat = mkPaperMat({ map: mkWallTex("#c6905c", "#b07c4a", seed), normalScale: 0.34 });
      const darkWoodMat = mkPaperMat({ color: "#8c5f38", normalScale: 0.32 });
      const crateMat = mkPaperMat({ color: "#c49a68", normalScale: 0.30 });

      // Lower cedar timber counter body + lip countertop
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.05, 1.65), woodMat);
      body.position.set(0, 1.06, 0); body.castShadow = true; body.receiveShadow = true;
      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.78, 0.12, 1.92), mkPaperMat({ color: "#d6a674", normalScale: 0.28 }));
      counterTop.position.set(0, 1.64, 0); counterTop.castShadow = true;
      grp.add(body, counterTop);

      // Push handle on right side + hanging side shelf with milk/bag crates
      [-0.45, 0.45].forEach((hz) => {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), darkWoodMat);
        hBar.position.set(1.92, 1.54, hz);
        grp.add(hBar);
      });
      const pushCross = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 6), darkWoodMat);
      pushCross.rotation.x = Math.PI / 2; pushCross.position.set(2.12, 1.54, 0);
      grp.add(pushCross);
      const sideCrate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.72), crateMat);
      sideCrate.position.set(-1.92, 1.08, 0.38); sideCrate.castShadow = true;
      grp.add(sideCrate);

      // 4 Spoked wooden cart wheels!
      [[-1.12, -0.88], [1.12, -0.88], [-1.12, 0.88], [1.12, 0.88]].forEach(([wx, wz]) => {
        const wg = new THREE.Group();
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.065, 8, 18), darkWoodMat);
        rim.castShadow = true;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), woodMat);
        hub.rotation.x = Math.PI / 2;
        wg.add(rim, hub);
        for (let s = 0; s < 5; s++) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.05), darkWoodMat);
          sp.rotation.z = (s * Math.PI) / 5;
          wg.add(sp);
        }
        wg.position.set(wx, 0.52, wz);
        grp.add(wg);
      });

      // 4 Corner support posts
      [[-1.68, -0.78], [1.68, -0.78], [-1.68, 0.78], [1.68, 0.78]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.92, 0.13), darkWoodMat);
        post.position.set(px, 2.66, pz); post.castShadow = true;
        grp.add(post);
      });

      // Double-sided pitched scalloped striped canvas awning!
      const awTex = mkAwningTex(stripeCol, "#f7edd6", 9);
      const awMat = mkPaperMat({ map: awTex, normalScale: 0.28 });
      const awF = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.09, 1.48), awMat);
      awF.position.set(0, 3.68, 0.58); awF.rotation.x = 0.42; awF.castShadow = true;
      const awB = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.09, 1.48), awMat);
      awB.position.set(0.004, 3.68, -0.58); awB.rotation.x = -0.42; awB.castShadow = true;
      grp.add(awF, awB);
      const sw = 4.15 / 9;
      const tabGeo = new THREE.CircleGeometry(sw * 0.49, 10, Math.PI, Math.PI);
      [-1, 1].forEach((sideZ) => {
        for (let i = 0; i < 9; i++) {
          const tMat = mkPaperMat({ color: i % 2 === 0 ? stripeCol : "#f7edd6", side: THREE.DoubleSide });
          const tab = new THREE.Mesh(tabGeo, tMat);
          tab.position.set(-4.15 * 0.5 + sw * (i + 0.5), 3.34, sideZ * 1.24);
          grp.add(tab);
        }
      });

      // Glowing string fairy bulbs draped under eaves!
      [-1, 1].forEach((sideZ) => {
        for (let b = 0; b < 5; b++) {
          const bx = -1.35 + b * 0.675;
          const by = 3.16 - Math.sin((b / 4) * Math.PI) * 0.16;
          const bulb = makeGlowMesh(new THREE.SphereGeometry(0.085, 8, 6), "#fff4c0", "#f4bc52");
          bulb.position.set(bx, by, sideZ * 0.84);
          grp.add(bulb);
        }
      });

      // Top counter miniature crates with apples, oranges, jam jars & bread loaves!
      const appleC = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.56), crateMat);
      appleC.position.set(-0.78, 1.84, 0.36); appleC.castShadow = true;
      grp.add(appleC);
      const appleMat = mkPaperMat({ color: "#c94c48" }), orangeMat = mkPaperMat({ color: "#e69238" });
      for (let i = 0; i < 5; i++) {
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), i < 3 ? appleMat : orangeMat);
        fr.position.set(-1.02 + i * 0.14, 2.02, 0.32 + (i % 2) * 0.12);
        grp.add(fr);
      }
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.52, 0.42), woodMat);
      shelf.position.set(0.32, 1.96, -0.35);
      grp.add(shelf);
      ["#d45a52", "#e29a48", "#c87ba4", "#6e9e64"].forEach((jc, idx) => {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 8), mkPaperMat({ color: jc }));
        jar.position.set(-0.08 + idx * 0.26, 2.34, -0.35);
        grp.add(jar);
      });
      const breadC = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.28, 0.52), crateMat);
      breadC.position.set(1.18, 1.84, 0.32);
      const loaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mkPaperMat({ color: "#d69c56" }));
      loaf1.scale.set(0.7, 1.45, 0.7); loaf1.position.set(1.06, 2.12, 0.32); loaf1.rotation.z = 0.2;
      const loaf2 = loaf1.clone(); loaf2.position.set(1.30, 2.12, 0.30); loaf2.rotation.z = -0.15;
      grp.add(breadC, loaf1, loaf2);
      return grp;
    };

    const makeMarketStall = (id, x, z, yaw, stripeCol, seed) => {
      addEditableProp(id, "foodcart", "🚚 市集餐車", registerGlow(buildMarketStall3D(stripeCol, seed)), x, z, yaw, 0.06, 0.02, 0.22, 2.4);
    };
    makeMarketStall("def_stall_0", -20.5, 7.8, 0.34, "#db7c6e", 401);
    makeMarketStall("def_stall_1", 21.5, 7.8, -0.36, "#6ea395", 409);

    // 3D Farmland Ridges & Crops sitting right on the valley farm patches!
    const originalFarmlands = [];
    const buildFarmland3D = (fw, fh, cropType = "wheat") => {
      const grp = new THREE.Group();
      const baseBedMat = smMat("#8a6842", 0.34);
      const soilMat = smMat("#a8834d", 0.32);
      const woodMat = smMat("#8c6d52", 0.24);
      const postMat = smMat("#6d523b", 0.28);
      // Solid recessed soil bed base so plot always reads cleanly as farmland
      const bedBase = new THREE.Mesh(new THREE.BoxGeometry(fw - 0.16, 0.08, fh - 0.16), baseBedMat.clone());
      bedBase.position.y = 0.04;
      bedBase.receiveShadow = true;
      grp.add(bedBase);
      // Perimeter low wooden farm borders + 4 corner fence posts
      const borderH = 0.26, borderT = 0.28;
      [
        [0, -fh * 0.5, fw, borderT], [0, fh * 0.5, fw, borderT],
        [-fw * 0.5, 0, borderT, fh], [fw * 0.5, 0, borderT, fh],
      ].forEach(([bx, bz, bw, bd]) => {
        const br = new THREE.Mesh(new THREE.BoxGeometry(bw, borderH, bd), woodMat);
        br.position.set(bx, borderH * 0.5, bz);
        br.castShadow = true; br.receiveShadow = true;
        grp.add(br);
      });
      [
        [-fw * 0.5, -fh * 0.5], [fw * 0.5, -fh * 0.5],
        [-fw * 0.5, fh * 0.5], [fw * 0.5, fh * 0.5],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.42), postMat);
        post.position.set(px, 0.31, pz);
        post.castShadow = true; post.receiveShadow = true;
        grp.add(post);
      });
      // Rounded tilled soil ridges (bare soil ridges only in game mode!)
      const rowStep = 2.3;
      const colStep = 1.9;
      const wheatMatA = smMat("#e6be58", 0.2);
      const wheatMatB = smMat("#c89e42", 0.2);
      const stemMat = smMat("#8aa358", 0.2);
      const cabOuterMat = smMat("#6a985c", 0.24);
      const cabCoreMat = smMat("#96c47e", 0.2);
      const ridgeMeshes = [];
      const spots = [];
      const cropsGroup = new THREE.Group();
      grp.add(cropsGroup);
      const ridgeCylGeo = new THREE.CylinderGeometry(0.44, 0.52, fw - 1.1, 7, 1, false);
      ridgeCylGeo.rotateZ(Math.PI / 2);
      for (let rz = -fh * 0.5 + 1.5; rz <= fh * 0.5 - 1.4; rz += rowStep) {
        const ridge = new THREE.Mesh(ridgeCylGeo, soilMat.clone());
        ridge.scale.set(1, 0.52, 1.0);
        ridge.position.set(0, 0.12, rz);
        ridge.castShadow = true;
        ridge.receiveShadow = true;
        grp.add(ridge);
        ridgeMeshes.push(ridge);
        for (let cx = -fw * 0.5 + 1.6; cx <= fw * 0.5 - 1.5; cx += colStep) {
          spots.push([cx, rz]);
          if (isGameMode) continue;
          if (cropType === "wheat") {
            const tuft = new THREE.Group();
            const baseStem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.52, 6), stemMat);
            baseStem.position.y = 0.42;
            const head1 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 5), wheatMatA);
            head1.position.set(-0.1, 0.85, 0); head1.rotation.z = 0.22;
            const head2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 5), wheatMatB);
            head2.position.set(0.1, 0.82, 0.05); head2.rotation.z = -0.24;
            tuft.add(baseStem, head1, head2);
            tuft.position.set(cx, 0.08, rz);
            tuft.castShadow = true;
            cropsGroup.add(tuft);
          } else {
            const cab = new THREE.Group();
            const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.22, 0.22, 7), cabOuterMat);
            outer.position.y = 0.24;
            const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), cabCoreMat);
            head.position.y = 0.42;
            cab.add(outer, head);
            cab.position.set(cx, 0.08, rz);
            cab.castShadow = true;
            cropsGroup.add(cab);
          }
        }
      }
      originalFarmlands.push({ grp, bedBase, ridgeMeshes, spots, cropsGroup, lastKey: "" });
      return grp;
    };
    [
      [-59, 13, 12.6, 12.6, "wheat", 0.04],
      [-52, -9.5, 13.6, 8.6, "veg", -0.04],
      [-16, 26, 12.6, 8.6, "wheat", 0.03],
      [-16, 39, 12.6, 8.6, "veg", -0.03],
      [48, 20, 13.6, 9.6, "wheat", 0.04],
    ].forEach(([fx, fz, fw, fh, cType, rot]) => {
      const f3d = buildFarmland3D(fw, fh, cType);
      f3d.position.set(fx, 0, fz);
      // 2D Canvas g.rotate(+rot) 是俯視順時針，Three.js rotation.y 正值為逆時針，需取負號才與白底框完美貼合
      f3d.rotation.y = -rot;
      world.add(f3d);
    });

    // Stacked Timber Logs in the Northern Forest Lumber Camp!
    const logMat = P3.paperMaterial({ color: "#9c724e", normalMap: paper.normalMap, normalScale: 0.25 });
    [[-30.5, -36.8], [-27.8, -37.6], [33.5, -37.2]].forEach(([lx, lz]) => {
      const lg = new THREE.Group();
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        for (let cIdx = 0; cIdx < 3 - rIdx; cIdx++) {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.4, 8), logMat);
          log.rotation.z = Math.PI / 2;
          log.position.set(0, 0.32 + rIdx * 0.56, (cIdx - (2 - rIdx) / 2) * 0.66);
          log.castShadow = true; lg.add(log);
        }
      }
      lg.position.set(lx, 0, lz); lg.rotation.y = 0.25;
      world.add(lg);
    });

    // Cute Straw Hay Bales in Farmland
    const hayMat = P3.paperMaterial({ color: "#e6c774", normalMap: paper.normalMap, normalScale: 0.3 });
    [[-41, 21], [-44, 23], [-52, 20], [-48, 26]].forEach(([hx, hz]) => {
      const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.35, 10), hayMat);
      bale.rotation.z = Math.PI / 2; bale.rotation.y = (hx % 3) * 0.4;
      bale.position.set(hx, 0.85, hz); bale.castShadow = true; bale.receiveShadow = true;
      world.add(bale);
    });

    // 📬 Vintage Red Postbox (rebuilt from assets/plaza_ref/c1/prompt_1_0.jpg — stone paving tile + yellow daisy, crimson cylinder w/ maroon collars, brass-rimmed dome, mail slot w/ peeking cream envelope!)
    const buildPostbox3D = () => {
      const grp = new THREE.Group();
      const redMat = mkPaperMat({ color: "#c2524c", normalScale: 0.32 });
      const darkRedMat = mkPaperMat({ color: "#8f3230", normalScale: 0.30 });
      const brassMat = mkPaperMat({ color: "#cfa652", normalScale: 0.22 });
      const tileMat = mkPaperMat({ map: mkWallTex("#c7c2b8", "#b3aea4", 412, 128, 128), normalScale: 0.36 });

      // Stone paving tile base + tiny yellow daisy
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.18), tileMat);
      tile.position.y = 0.07; tile.receiveShadow = true;
      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.41, 0.26, 14), darkRedMat);
      baseRing.position.y = 0.27; baseRing.castShadow = true;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 1.18, 16), redMat);
      body.position.y = 0.98; body.castShadow = true;
      const midCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.08, 16), darkRedMat);
      midCollar.position.y = 1.04;
      const topCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.38, 0.12, 16), redMat);
      topCollar.position.y = 1.56;
      const brassRim = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.032, 6, 18), brassMat);
      brassRim.rotation.x = Math.PI / 2; brassRim.position.y = 1.62;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.39, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), redMat);
      cap.scale.set(1, 0.48, 1); cap.position.y = 1.60;
      // Hooded mail slot + peeking cream envelope
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 12), darkRedMat);
      hood.rotation.x = Math.PI / 2; hood.position.set(0, 1.28, 0.28);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.12), mkPaperMat({ color: "#3d2020" }));
      slot.position.set(0, 1.28, 0.36);
      const env = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.24), mkPaperMat({ color: "#f7eed6" }));
      env.position.set(0, 1.26, 0.44); env.rotation.x = 0.22;
      // Small lower hinged door + yellow daisy on base tile
      const sDoor = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.28, 0.10), redMat);
      sDoor.position.set(0, 0.68, 0.34);
      const dLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), mkPaperMat({ color: "#688c52" }));
      dLeaf.position.set(0.36, 0.18, 0.34);
      const dStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 5), mkPaperMat({ color: "#587846" }));
      dStem.position.set(0.37, 0.24, 0.34);
      const dFlower = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 8), mkPaperMat({ color: "#f5dc6e" }));
      dFlower.position.set(0.38, 0.32, 0.34); dFlower.rotation.x = 0.4;
      grp.add(tile, baseRing, body, midCollar, topCollar, brassRim, cap, hood, slot, env, sDoor, dLeaf, dStem, dFlower);
      return grp;
    };
    addEditableProp("def_postbox", "signpost", "📬 郵筒", buildPostbox3D(), 25.2, 6.8, -0.3, 0.08, 0, 0.2, 0.95);

    // 🪵 Park Wooden Bench (rebuilt from assets/plaza_ref/c1/prompt_2_0.jpg — curved dark wrought-iron scroll armrests/legs, honey-oak slatted seat & backrest w/ brass rivets!)
    const buildBench3D = () => {
      const grp = new THREE.Group();
      const ironMat = mkPaperMat({ color: "#3e3a38", normalScale: 0.32 });
      const oakA = mkPaperMat({ color: "#c9965c", normalScale: 0.30 });
      const oakB = mkPaperMat({ color: "#bd884e", normalScale: 0.30 });
      const rivetMat = mkPaperMat({ color: "#dfb85c" });

      // Sculpted wrought-iron side frames with scroll armrest curls
      [-1.18, 1.18].forEach((ax) => {
        const legF = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.62, 0.12), ironMat);
        legF.position.set(ax, 0.31, 0.34); legF.rotation.x = -0.14; legF.castShadow = true;
        const legB = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.64, 0.12), ironMat);
        legB.position.set(ax, 0.32, -0.34); legB.rotation.x = 0.16; legB.castShadow = true;
        const seatBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.78), ironMat);
        seatBar.position.set(ax, 0.56, 0);
        const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.11), ironMat);
        backPost.position.set(ax, 0.98, -0.40); backPost.rotation.x = -0.18; backPost.castShadow = true;
        const arm = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 12, Math.PI * 1.35), ironMat);
        arm.rotation.y = Math.PI / 2; arm.rotation.x = 0.4; arm.position.set(ax, 0.86, 0.18);
        const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.56), ironMat);
        scroll.position.set(ax, 0.92, -0.12);
        grp.add(legF, legB, seatBar, backPost, arm, scroll);
      });
      // Honey-oak slatted seat (3) & backrest (3) with brass rivet dots
      [-0.22, 0.04, 0.30].forEach((sz, idx) => {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.085, 0.21), idx % 2 ? oakB : oakA);
        slat.position.set(0, 0.60, sz); slat.castShadow = true; slat.receiveShadow = true;
        grp.add(slat);
        [-1.18, 1.18].forEach((rx) => {
          const rv = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 6), rivetMat);
          rv.position.set(rx, 0.65, sz); grp.add(rv);
        });
      });
      [0.84, 1.09, 1.34].forEach((by, idx) => {
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.20, 0.08), idx % 2 ? oakA : oakB);
        back.position.set(0, by, -0.34 - idx * 0.05); back.rotation.x = -0.18; back.castShadow = true;
        grp.add(back);
        [-1.18, 1.18].forEach((rx) => {
          const rv = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 6), rivetMat);
          rv.rotation.x = Math.PI / 2 - 0.18;
          rv.position.set(rx, by, -0.29 - idx * 0.05); grp.add(rv);
        });
      });
      return grp;
    };
    [[-9.5, 9.5, 0.25], [9.5, 11.8, -0.25], [-21.5, 12.6, 0.38], [3.2, -25.4, 0.04]].forEach(([bx, bz, by], i) => {
      addEditableProp(`def_bench_${i}`, "bench", "🪵 長凳", buildBench3D(), bx, bz, by, 0.08, 0.02, 0.2, 1.45);
    });

    // ⛲ Octagonal Papercraft Fountain (rebuilt from assets/plaza_ref/a2/prompt_1_0.jpg — layered sandstone tiers, concentric aqua cut-paper ripples, lotus pedestal, curved turquoise water ribbons & lily pads!)
    const fountainGrp = new THREE.Group();
    const fStoneMat = mkPaperMat({ map: mkBrickTex("#b09a78", ["#d6be96", "#cbb084", "#dec9a4"], 3, 8, 256, 96), normalScale: 0.36 });
    const fStoneRimMat = mkPaperMat({ color: "#e5d1ad", normalScale: 0.30 });
    const fPedMat = mkPaperMat({ color: "#d6d4cc", normalScale: 0.32 });
    const fMossMat = mkPaperMat({ color: "#7ea155", normalScale: 0.36 });
    // Layered stepped octagonal basin walls (open-ended upper rings so concentric paper water ripples sit cleanly inside!)
    [0, 1, 2, 3].forEach((tier) => {
      const rOuter = 2.68 - tier * 0.04 + (tier === 3 ? 0.10 : 0);
      const isOpen = tier > 0;
      const wallMat = isOpen ? mkPaperMat({ map: mkBrickTex("#b09a78", ["#d6be96", "#cbb084", "#dec9a4"], 1, 8, 256, 40), normalScale: 0.34, side: THREE.DoubleSide }) : fStoneMat;
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(rOuter, rOuter + 0.06, 0.26, 8, 1, isOpen), tier === 3 ? mkPaperMat({ color: "#e5d1ad", normalScale: 0.30, side: THREE.DoubleSide }) : wallMat);
      wall.position.y = 0.13 + tier * 0.24;
      wall.rotation.y = Math.PI / 8; wall.castShadow = true; wall.receiveShadow = true;
      fountainGrp.add(wall);
    });
    const innerBasin = new THREE.Mesh(new THREE.CylinderGeometry(2.19, 2.19, 0.72, 8, 1, true), mkPaperMat({ color: "#b8a382", normalScale: 0.30, side: THREE.BackSide }));
    innerBasin.position.y = 0.62; innerBasin.rotation.y = Math.PI / 8;
    fountainGrp.add(innerBasin);
    // Hollow top rim collar
    const rimRing = new THREE.Mesh(new THREE.RingGeometry(2.18, 2.74, 8), fStoneRimMat);
    rimRing.rotation.x = -Math.PI / 2; rimRing.rotation.z = Math.PI / 8; rimRing.position.y = 0.99;
    fountainGrp.add(rimRing);
    // Concentric layered cut-paper aqua water ripples!
    [["#5daec0", 2.18, 0.72], ["#76c2d2", 1.92, 0.78], ["#94d4df", 1.54, 0.84], ["#b6e4ea", 1.16, 0.90]].forEach(([col, rad, y]) => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.06, 12), mkPaperMat({ color: col, normalScale: 0.18 }));
      disc.position.y = y; disc.receiveShadow = true;
      fountainGrp.add(disc);
    });
    // Central sculpted two-tier lotus water pedestal
    const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 0.78, 8), fPedMat);
    pBase.position.y = 1.24; pBase.castShadow = true;
    const pBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.60, 0.34, 8), fPedMat);
    pBowl.position.y = 1.72; pBowl.castShadow = true;
    const pWater = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.06, 8), mkPaperMat({ color: "#7cc8d6" }));
    pWater.position.y = 1.91;
    const pStem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.68, 8), fPedMat);
    pStem.position.y = 2.24;
    fountainGrp.add(pBase, pBowl, pWater, pStem);
    // Cut-paper lotus petals crowning the pedestal (radially fanned via parent Group!)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pGrp = new THREE.Group();
      pGrp.rotation.y = Math.PI / 2 - a;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.07), mkPaperMat({ color: "#e8e4db", normalScale: 0.24 }));
      petal.position.set(0, 2.58, 0.34);
      petal.rotation.x = 0.55;
      pGrp.add(petal);
      fountainGrp.add(pGrp);
    }
    // 4 Sculpted curved turquoise paper ribbon water jets arcing from lotus center into the basin!
    const jetMat = mkPaperMat({ color: "#5eb5c7", normalScale: 0.16, side: THREE.DoubleSide });
    const jetTrimMat = mkPaperMat({ color: "#e6f6f9", normalScale: 0.12, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(a) * 0.18, 2.52, Math.sin(a) * 0.18),
        new THREE.Vector3(Math.cos(a) * 1.15, 3.85, Math.sin(a) * 1.15),
        new THREE.Vector3(Math.cos(a) * 1.82, 0.78, Math.sin(a) * 1.82)
      );
      const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.09, 6, false), jetMat);
      const foam = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.045, 5, false), jetTrimMat);
      foam.position.y = 0.06;
      const splash = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.09, 8), jetTrimMat);
      splash.position.set(Math.cos(a) * 1.82, 0.84, Math.sin(a) * 1.82);
      fountainGrp.add(jet, foam, splash);
    }
    // Floating lily pads with mini pink lotus blossoms + rim moss tufts
    [[1.45, -0.85], [-1.38, 0.92], [0.25, 1.72]].forEach(([lx, lz]) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 10), mkPaperMat({ color: "#88ae68" }));
      pad.position.set(lx, 0.88, lz);
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), mkPaperMat({ color: "#f0c2cc" }));
      fl.position.set(lx + 0.06, 0.95, lz - 0.04);
      fountainGrp.add(pad, fl);
    });
    [[2.45, 0.8], [-2.42, -0.6], [0.8, 2.48], [-1.6, 2.05]].forEach(([mx, mz]) => {
      const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), fMossMat);
      moss.scale.set(1.2, 0.45, 0.9); moss.position.set(mx, 0.98, mz);
      fountainGrp.add(moss);
    });
    addEditableProp("def_fountain", "pond", "⛲ 噴水池", fountainGrp, 12.5, 7.5, 0, 0, 0, 0.2, 3.15);

    // === 4. DENSE FOREST BELT, SAKURA PARK, PINES, BUSHES & GLOWING STREETLAMPS ===
    const treeR = P2.rng(701);
    const broadPts = P2.shape.radial(treeR, { cx: 0, cy: 4.1, rx: 2.35, ry: 2.15, lobes: 7, depth: 0.16, wobble: 0.05, stalk: { w: 0.72, base: 0 } });
    const pinePts = [[-0.35, 0], [0.35, 0], [0.35, 0.6], [1.9, 0.65], [1.1, 1.95], [1.55, 1.95], [0.85, 3.2], [1.2, 3.2], [0.55, 4.35], [0, 5.5], [-0.55, 4.35], [-1.2, 3.2], [-0.85, 3.2], [-1.55, 1.95], [-1.1, 1.95], [-1.9, 0.65], [-0.35, 0.6]];

    const matMatcha = P3.makeCard(broadPts, { paint: paintPencilTree(P2, "#8db382", "#8a684d", "#fff5e4"), paper, ink: "#594335", pxPerUnit: 20, seed: 711, back: "mirror" }).material;
    const matSakura = P3.makeCard(broadPts, { paint: paintPencilTree(P2, "#f0b8c0", "#8e6a58", "#fff9f5"), paper, ink: "#594335", pxPerUnit: 20, seed: 719, back: "mirror" }).material;
    const matGinkgo = P3.makeCard(broadPts, { paint: paintPencilTree(P2, "#ebca78", "#8a684d", "#fff6d8"), paper, ink: "#594335", pxPerUnit: 20, seed: 727, back: "mirror" }).material;
    const matPine = P3.makeCard(pinePts, { paint: paintPencilPine(P2, "#7da380"), paper, ink: "#594335", pxPerUnit: 20, seed: 735, back: "mirror" }).material;

    const treeSpecs = [
      // Airy Village Accent Trees (central corridor x in [-11,+16] kept 100% open to river, train & station!)
      [-13.5, -12.8, broadPts, matSakura, 1.08, 0.25], [17.8, -12.2, broadPts, matGinkgo, 1.12, -0.3],
      [-26.5, -12.6, pinePts, matPine, 1.18, 0.35], [30.2, -9.8, broadPts, matSakura, 1.18, -0.35],
      [-39.5, -6.5, broadPts, matMatcha, 1.25, 0.4], [39.5, -5.2, pinePts, matPine, 1.22, -0.4],
      [-43.5, 6.2, broadPts, matGinkgo, 1.2, 0.3], [41.5, 6.2, broadPts, matSakura, 1.22, -0.3],
      [-28.5, 22.5, broadPts, matMatcha, 1.16, 0.35], [41.0, 17.5, broadPts, matSakura, 1.26, -0.25],
      [28.5, 22.8, broadPts, matSakura, 1.18, 0.2], [44.5, 13.5, broadPts, matSakura, 1.3, -0.3],
      // Dense Northern Mountain-Foot Pine & Autumn Forest Belt (strictly behind station z <= -40!)
      [-58, -40, pinePts, matPine, 1.55, 0.2], [-48, -43, pinePts, matPine, 1.65, -0.2],
      [-40, -42, pinePts, matPine, 1.45, 0.3], [-24, -41, pinePts, matPine, 1.5, -0.25],
      [-14, -41, broadPts, matGinkgo, 1.4, 0.2], [-4, -43, pinePts, matPine, 1.55, 0.15],
      [24, -43, broadPts, matSakura, 1.45, -0.2], [30, -43, pinePts, matPine, 1.6, 0.2],
      [38, -41, pinePts, matPine, 1.62, 0.25], [48, -39, broadPts, matMatcha, 1.5, -0.2], [58, -41, pinePts, matPine, 1.6, 0.15],
      // Outer Countryside Meadow & Farmland Edge Trees (clear of roads & fields!)
      [-50, 10, broadPts, matGinkgo, 1.32, 0.3], [-56, 26, pinePts, matPine, 1.4, -0.2],
      [48, 30, broadPts, matSakura, 1.38, -0.3], [52, -12, pinePts, matPine, 1.45, 0.25],
      [-31.5, 31.5, broadPts, matMatcha, 1.38, 0.3], [24.5, 28.2, broadPts, matSakura, 1.38, -0.3],
      // East, West & South Countryside Forest Belt (prevents bare ground when orbiting 360°!)
      [-72, -16, pinePts, matPine, 1.6, 0.2], [-76, 6, broadPts, matMatcha, 1.5, -0.3],
      [-70, 32, pinePts, matPine, 1.65, 0.1], [-58, 48, broadPts, matGinkgo, 1.55, 0.25],
      [-34, 54, pinePts, matPine, 1.6, -0.2], [-10, 58, broadPts, matSakura, 1.5, 0.15],
      [14, 56, broadPts, matMatcha, 1.55, -0.25], [38, 52, pinePts, matPine, 1.6, 0.2],
      [60, 42, broadPts, matSakura, 1.55, -0.15], [74, 20, pinePts, matPine, 1.65, 0.3],
      [76, -4, broadPts, matGinkgo, 1.55, -0.2], [72, -26, pinePts, matPine, 1.6, 0.25],
      [-86, -34, pinePts, matPine, 1.75, 0.1], [86, -34, pinePts, matPine, 1.75, -0.1],
      [-48, 44, broadPts, matMatcha, 1.42, 0.2], [49, 44, broadPts, matSakura, 1.45, -0.2],
    ];
    treeSpecs.forEach(([x, z, pts, mats, sc, yaw], i) => {
      const tr = P3.crossCard(pts, { paper, materials: mats, seed: 740 + i });
      tr.scale.setScalar(sc);
      const tType = pts === pinePts ? "pine" : "sakura";
      const tLbl = pts === pinePts ? "🌲 松樹" : "🌸 樹木";
      addEditableProp(`def_tree_${i}`, tType, tLbl, tr, x, z, yaw, 0.02 + (i % 5) * 0.02, (i % 2 ? 0.02 : -0.02), 0.22, 1.35 * sc);
    });

    const bushPts = P2.shape.mound(P2.rng(801), { w: 2.8, h: 1.85, lobes: 6, depth: 0.14 });
    const bushMatA = P3.makeCard(bushPts, { paint: paintPencilBush(P2, "#6f9b6e", "#fff4dc"), paper, ink: "#4a3528", pxPerUnit: 30, seed: 805, back: "mirror" }).material;
    const bushMatB = P3.makeCard(bushPts, { paint: paintPencilBush(P2, "#5b8a6b", "#f4b8c4"), paper, ink: "#4a3528", pxPerUnit: 30, seed: 811, back: "mirror" }).material;
    const berryBushMat = P3.makeCard(bushPts, { paint: paintPencilBush(P2, "#3f7465", "#e26a4b"), paper, ink: "#4a3528", pxPerUnit: 30, seed: 817, back: "mirror" }).material;

    const flowerPts = P2.shape.mound(P2.rng(823), { w: 2.3, h: 1.25, lobes: 5, depth: 0.12 });
    const flowerMatA = P3.makeCard(flowerPts, { paint: paintPencilBush(P2, "#7da46c", "#f7b54a"), paper, ink: "#4a3528", pxPerUnit: 32, seed: 829, back: "mirror" }).material;
    const flowerMatB = P3.makeCard(flowerPts, { paint: paintPencilBush(P2, "#87ad74", "#f28c74"), paper, ink: "#4a3528", pxPerUnit: 32, seed: 833, back: "mirror" }).material;

    const bushSpecs = [
      [-14.2, -7.8, bushMatA, 0.92], [18.2, -7.6, bushMatB, 0.92],
      [-28.8, 4.8, bushMatA, 0.95], [29.6, 4.2, berryBushMat, 0.95],
      [-39.5, 12.5, berryBushMat, 1.0], [38.5, 13.4, bushMatB, 1.0],
      [-11.2, 18.8, bushMatA, 1.08], [11.6, 18.8, bushMatB, 1.08],
      // Clean riverbank & trailside accents
      [-12.8, -16.8, flowerMatA, 0.92], [13.2, -16.8, flowerMatB, 0.92],
      [-26.2, -25.4, bushMatA, 0.94], [25.8, -25.6, berryBushMat, 0.94],
      [-32.5, -11.4, bushMatB, 0.94], [34.2, -6.4, berryBushMat, 0.92],
      [-41.5, -2.5, flowerMatA, 0.96], [40.8, 6.8, flowerMatB, 0.94],
    ];
    bushSpecs.forEach(([x, z, mats, sc], i) => {
      const pts = (mats === flowerMatA || mats === flowerMatB) ? flowerPts : bushPts;
      const b = P3.makeCard(pts, { paper, materials: mats, thickness: 0.07 });
      b.scale.setScalar(sc);
      const bType = mats === berryBushMat ? "berry" : mats === flowerMatA ? "flowerA" : mats === flowerMatB ? "flowerB" : "bushA";
      const bLbl = mats === berryBushMat ? "🍓 漿果叢" : (mats === flowerMatA || mats === flowerMatB) ? "🌼 野花叢" : "🌿 花叢";
      addEditableProp(`def_bush_${i}`, bType, bLbl, b, x, z, (i % 2 ? 0.14 : -0.14), 0.06, 0.02, 0.2, 1.25 * sc);
    });

    // Papertrails-style Mossy Rocks & Red-and-White Spotted Mushrooms
    const rockPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#94897c");
      P2.draw2.poly(gg, [[-0.95, 0], [-0.72, 0.68], [-0.15, 0.92], [0.55, 0.76], [0.92, 0.28], [0.98, 0]]);
      gg.fillStyle = ink("#aba092");
      P2.draw2.poly(gg, [[-0.65, 0.15], [-0.45, 0.64], [0.08, 0.78], [0.32, 0.35]]);
      gg.fillStyle = ink("#6f9366", "print");
      P2.draw2.ell(gg, -0.32, 0.68, 0.24, 0.1);
    }, { w: 2.1, h: 1.05, res: 36, name: "rock" });
    const rockMat = P3.makeCard(rockPiece[0], { paint: rockPiece[1], paper, thickness: 0.08, ink: "#4a3528", pxPerUnit: 30, seed: 841, back: "mirror" }).material;

    const mushPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#6f9366");
      P2.draw2.ell(gg, 0.08, 0.08, 0.44, 0.12);
      gg.fillStyle = ink("#f5ecd8");
      P2.draw2.rect(gg, -0.13, 0.05, 0.26, 0.4, 0.05);
      P2.draw2.rect(gg, 0.24, 0.05, 0.18, 0.26, 0.04);
      gg.fillStyle = ink("#d6533c", "print");
      P2.draw2.poly(gg, [[-0.48, 0.42], [-0.36, 0.78], [0, 0.9], [0.36, 0.78], [0.48, 0.42]]);
      P2.draw2.poly(gg, [[0.06, 0.28], [0.16, 0.52], [0.34, 0.58], [0.52, 0.5], [0.6, 0.28]]);
      gg.fillStyle = ink("#fffdf8", "print");
      P2.draw2.ell(gg, -0.18, 0.66, 0.08, 0.07);
      P2.draw2.ell(gg, 0.12, 0.72, 0.09, 0.07);
      P2.draw2.ell(gg, 0.34, 0.44, 0.06, 0.05);
    }, { w: 1.25, h: 1.02, res: 40, name: "mushroom" });
    const mushMat = P3.makeCard(mushPiece[0], { paint: mushPiece[1], paper, thickness: 0.05, ink: "#4a3528", pxPerUnit: 34, seed: 847, back: "mirror" }).material;

    const rockMushSpecs = [
      [-11.2, -13.5, 0.85, true], [11.8, -13.2, 0.9, false],
      [-29.2, 2.2, 0.9, false], [30.4, -1.8, 0.95, true],
      [-36.2, 16.5, 0.95, true], [36.8, 16.2, 0.9, true],
      [-14.4, -26.2, 0.9, false],
    ];
    rockMushSpecs.forEach(([x, z, sc, withMush], i) => {
      const rk = P3.makeCard(rockPiece[0], { paper, thickness: 0.08, materials: rockMat });
      rk.scale.setScalar(sc);
      addEditableProp(`def_rock_${i}`, "rock", "🪨 青苔石", rk, x, z, (i % 2 ? 0.25 : -0.22), 0.05, 0, 0.16);
      if (withMush) {
        const ms = P3.makeCard(mushPiece[0], { paper, thickness: 0.05, materials: mushMat });
        ms.scale.setScalar(0.85);
        addEditableProp(`def_mush_${i}`, "mushroom", "🍄 蘑菇", ms, x + (i % 2 ? 0.95 : -0.95), z + 0.35, 0.12, 0.07, 0, 0.14);
      }
    });

    // 🪧 Wooden Directional Signpost (rebuilt from assets/plaza_ref/c1/prompt_3_0.jpg — mossy stone tuft base, cedar post, pinecone finial, 3 angled arrow boards in sage/terracotta/cream!)
    const buildSignpost3D = () => {
      const grp = new THREE.Group();
      const postMat = mkPaperMat({ map: mkWallTex("#a6805c", "#8c6848", 855, 128, 256), normalScale: 0.36 });
      const mossMat = mkPaperMat({ color: "#7f9952", normalScale: 0.36 });
      // Layered mossy stone tuft base
      const mBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.18, 10), mossMat);
      mBase.position.y = 0.09; mBase.receiveShadow = true;
      [[-0.28, 0.16, 0.22, "#9a948a"], [0.24, 0.16, -0.18, "#c2805e"], [0.16, 0.15, 0.32, "#8f8980"]].forEach(([rx, ry, rz, rc]) => {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), mkPaperMat({ color: rc }));
        rock.scale.set(1.2, 0.7, 0.9); rock.position.set(rx, ry, rz); grp.add(rock);
      });
      // Square weathered cedar post + carved pinecone finial!
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.02, 0.24), postMat);
      post.position.y = 1.08; post.castShadow = true;
      const cone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), mkPaperMat({ color: "#805a3e", normalScale: 0.38 }));
      cone.scale.set(0.85, 1.32, 0.85); cone.position.y = 2.24;
      grp.add(mBase, post, cone);

      const makeArrowBoard = (col, dir) => {
        const s = new THREE.Shape();
        s.moveTo(-0.56, -0.16); s.lineTo(0.46, -0.16); s.lineTo(0.76, 0); s.lineTo(0.46, 0.16); s.lineTo(-0.56, 0.16); s.closePath();
        const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
        geo.translate(0, 0, -0.04);
        const m = new THREE.Mesh(geo, mkPaperMat({ color: col, normalScale: 0.28 }));
        m.scale.x = dir; m.castShadow = true;
        return m;
      };
      const b1 = makeArrowBoard("#8ca07e", 1); b1.position.set(0.10, 1.82, 0.14); b1.rotation.y = 0.16;
      const b2 = makeArrowBoard("#c2704e", -1); b2.position.set(-0.10, 1.42, -0.12); b2.rotation.y = -0.22;
      const b3 = makeArrowBoard("#efe5cf", 1); b3.position.set(0.10, 1.04, 0.14); b3.rotation.y = 0.08;
      grp.add(b1, b2, b3);
      return grp;
    };
    const signSpecs = [[-15.5, -14.8, 0.25], [15.5, -14.8, -0.25]];
    signSpecs.forEach(([x, z, yaw], i) => {
      addEditableProp(`def_sign_${i}`, "signpost", "🪧 路標", buildSignpost3D(), x, z, yaw, 0.06, 0, 0.18, 0.7);
    });

    // Papertrails-style Wooden Fences
    const fencePiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#b98758");
      P2.draw2.rect(gg, -1.35, 0.34, 2.7, 0.16, 0.03);
      P2.draw2.rect(gg, -1.35, 0.78, 2.7, 0.16, 0.03);
      gg.fillStyle = ink("#cfa06e");
      [-1.05, -0.35, 0.35, 1.05].forEach((px) => {
        P2.draw2.poly(gg, [[px - 0.14, 0], [px - 0.14, 1.02], [px, 1.18], [px + 0.14, 1.02], [px + 0.14, 0]]);
      });
    }, { w: 2.9, h: 1.25, res: 36, name: "fence" });
    const fenceMat = P3.makeCard(fencePiece[0], { paint: fencePiece[1], paper, thickness: 0.07, ink: "#4a3528", pxPerUnit: 30, seed: 869, back: "mirror" }).material;
    const fenceSpecs = [
      [-40.5, 18.8, -0.22], [-43.4, 19.4, -0.22],
      [27.5, -4.8, -0.15], [30.4, -5.2, -0.15],
    ];
    fenceSpecs.forEach(([x, z, yaw], i) => {
      addEditableProp(`def_fence_${i}`, "fence", "🚧 木柵欄", P3.makeCard(fencePiece[0], { paper, thickness: 0.07, materials: fenceMat }), x, z, yaw, 0.05, 0, 0.16);
    });

    // 🏮 Arched Wooden Hanging Lantern Stand (rebuilt from assets/plaza_ref/c1/prompt_4_0.jpg — stepped sandstone base, curved laminated cedar arch post, hexagonal glowing lattice lantern w/ red tassel!)
    const buildHangLantern3D = (seed = 873) => {
      const grp = new THREE.Group();
      const stoneMat = mkPaperMat({ map: mkWallTex("#d8c29e", "#c2a982", seed, 128, 128), normalScale: 0.34 });
      const woodMat = mkPaperMat({ color: "#724b32", normalScale: 0.34 });
      const frameMat = mkPaperMat({ color: "#5e3d26", normalScale: 0.30 });

      // Stepped sandstone base
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.72), stoneMat);
      b1.position.set(0.26, 0.11, 0); b1.castShadow = true; b1.receiveShadow = true;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.14, 0.58), stoneMat);
      b2.position.set(0.26, 0.28, 0);
      grp.add(b1, b2);

      // Curved laminated L-shaped cedar arch post
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.14, 0.32, 0),
        new THREE.Vector3(-0.14, 2.52, 0),
        new THREE.Vector3(0.76, 2.48, 0)
      );
      const archPost = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.105, 8, false), woodMat);
      archPost.scale.set(1, 1, 0.85); archPost.castShadow = true;
      grp.add(archPost);

      // Cord + hexagonal glowing paper lantern + wood lattice ribs + red tassel!
      const lantern = new THREE.Group();
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6), frameMat);
      cord.position.y = 0.46;
      const glow = makeGlowMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 6), "#ffdfa0", "#f4b448");
      const capT = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.18, 6), frameMat);
      capT.position.y = 0.31;
      const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.08, 6), frameMat);
      capB.position.y = -0.26;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.52, 0.035), frameMat);
        rib.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24);
        lantern.add(rib);
      }
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 6), mkPaperMat({ color: "#b83f3c" }));
      tassel.position.y = -0.44;
      lantern.add(cord, glow, capT, capB, tassel);
      lantern.position.set(0.76, 1.80, 0);
      registerGlow(lantern);
      grp.add(lantern);
      return grp;
    };
    [[-5.5, -15.2, 0.2], [5.5, -15.2, -0.2]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_hlantern_${i}`, "hangLantern", "🏮 吊燈架", buildHangLantern3D(873 + i * 2), x, z, yaw, 0.07, 0, 0.2, 0.7);
    });

    // 🍯 Garden Beehive Box (rebuilt from assets/plaza_ref/c2/prompt_0_0.jpg — stacked honey/cream apiary supers, copper shingle gable roof, arched bee entrance, hovering honeybees & daisy tuft!)
    const buildBeehive3D = (seed = 883) => {
      const grp = new THREE.Group();
      const legMat = mkPaperMat({ color: "#b88a56", normalScale: 0.34 });
      const superA = mkPaperMat({ color: "#e5be72", normalScale: 0.32 });
      const superB = mkPaperMat({ color: "#f2e4c4", normalScale: 0.30 });
      const bhRoof = mkShingleMatSet("#945a40", ["#c47c5a", "#d08866", "#b26e4e"], 5, 6, 256, 128, 0.38);

      // 4 short wooden legs + base tray
      [[-0.56, -0.46], [0.56, -0.46], [-0.56, 0.46], [0.56, 0.46]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.14), legMat);
        leg.position.set(lx, 0.23, lz); leg.castShadow = true;
        grp.add(leg);
      });
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 1.18), legMat);
      tray.position.y = 0.48; tray.castShadow = true;
      grp.add(tray);

      // 3 stacked honey & cream apiary supers + landing ledge & arched dark entrance!
      [0.84, 1.38, 1.84].forEach((sy, idx) => {
        const h = idx === 0 ? 0.62 : 0.46;
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.24, h, 1.04), idx === 1 ? superB : superA);
        box.position.y = sy; box.castShadow = true; box.receiveShadow = true;
        grp.add(box);
      });
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.28), legMat);
      ledge.position.set(0, 0.56, 0.62);
      const ent = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.08), mkPaperMat({ color: "#3b2c22" }));
      ent.position.set(0, 0.72, 0.53);
      const entArch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10, 1, false, 0, Math.PI), mkPaperMat({ color: "#3b2c22" }));
      entArch.rotation.z = Math.PI / 2; entArch.rotation.y = Math.PI / 2; entArch.position.set(0, 0.87, 0.53);
      grp.add(ledge, ent, entArch);

      // Gable triangle + pitched copper-terracotta shingle roof!
      addGablePanel(grp, 1.24, 0.46, 1.04, superA, 0, 2.07, 0, 0);
      const rL = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.10, 1.36), bhRoof.l);
      rL.position.set(-0.38, 2.34, 0); rL.rotation.z = 0.62; rL.castShadow = true;
      const rR = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.10, 1.36), bhRoof.r);
      rR.position.set(0.38, 2.34, 0.004); rR.rotation.z = -0.62; rR.castShadow = true;
      grp.add(rL, rR);

      // Two cute miniature paper honeybees hovering near entrance!
      [[-0.86, 1.06, 0.38], [0.42, 0.96, 0.74]].forEach(([bx, by, bz]) => {
        const bee = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mkPaperMat({ color: "#ecc048" }));
        bee.scale.set(1.3, 0.85, 0.85); bee.position.set(bx, by, bz);
        const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.09), mkPaperMat({ color: "#f9f6ee", side: THREE.DoubleSide }));
        wing.position.set(bx, by + 0.08, bz); wing.rotation.x = 0.5;
        grp.add(bee, wing);
      });
      // Small daisy flower tuft at base
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mkPaperMat({ color: "#7ba05c" }));
      tuft.scale.set(1.5, 0.6, 0.8); tuft.position.set(0.32, 0.16, 0.72);
      const fl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 8), mkPaperMat({ color: "#f7f3e4" }));
      fl1.position.set(0.18, 0.34, 0.76); fl1.rotation.x = 0.5;
      const fl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 8), mkPaperMat({ color: "#f4ce5c" }));
      fl2.position.set(0.46, 0.32, 0.74); fl2.rotation.x = 0.5;
      grp.add(tuft, fl1, fl2);
      return grp;
    };
    [[-26.0, 10.0, 0.2], [26.2, -15.2, -0.18]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_hive_${i}`, "beehive", "🍯 蜂窩", buildBeehive3D(883 + i * 2), x, z, yaw, 0.07, 0, 0.18, 1.1);
    });

    // 🛒 Flower Wheelbarrow Cart (rebuilt from assets/plaza_ref/c2/prompt_1_0.jpg — sage & cedar striped cart, spoked wheels, scroll push handles, tulips, daisies, lavender & eucalyptus!)
    const buildCart3D = () => {
      const grp = new THREE.Group();
      const sageMat = mkPaperMat({ color: "#9eb394", normalScale: 0.32 });
      const cedarMat = mkPaperMat({ color: "#bd7c52", normalScale: 0.34 });
      const eucaMat = mkPaperMat({ color: "#8ba692", normalScale: 0.26 });

      // Striped sage & cedar cart tub
      for (let r = 0; r < 3; r++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.19, 0.98), r % 2 === 0 ? sageMat : cedarMat);
        plank.position.set(-0.14, 0.56 + r * 0.20, 0); plank.castShadow = true;
        grp.add(plank);
      }
      // Corner sage posts
      [[-0.86, -0.47], [0.58, -0.47], [-0.86, 0.47], [0.58, 0.47]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.66, 0.10), sageMat);
        post.position.set(px, 0.76, pz); grp.add(post);
      });

      // Twin spoked sage-and-cedar wheels!
      [-0.56, 0.56].forEach((wz) => {
        const wg = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 16), sageMat);
        tire.castShadow = true;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 8), cedarMat);
        hub.rotation.x = Math.PI / 2;
        wg.add(tire, hub);
        for (let s = 0; s < 5; s++) {
          const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, 0.04), cedarMat);
          sp.rotation.z = (s * Math.PI) / 5; wg.add(sp);
        }
        wg.position.set(-0.18, 0.39, wz); grp.add(wg);
      });

      // Rear stand legs & curved scroll push handles
      [-0.36, 0.36].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.52, 0.09), cedarMat);
        leg.position.set(0.56, 0.26, lz); leg.rotation.z = 0.14;
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.08), cedarMat);
        handle.position.set(0.92, 0.80, lz); handle.rotation.z = 0.42;
        const curl = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.035, 6, 10, Math.PI * 1.4), cedarMat);
        curl.position.set(1.24, 0.94, lz);
        grp.add(leg, handle, curl);
      });

      // Lush eucalyptus leaves + pink tulips, yellow daisies, purple lavender!
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const lf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.18), eucaMat);
        lf.position.set(-0.14 + Math.cos(a) * 0.68, 1.06 + (i % 2) * 0.12, Math.sin(a) * 0.44);
        lf.rotation.set((i % 2 ? 0.4 : -0.3), a, 0.2);
        grp.add(lf);
      }
      const tulipMat = mkPaperMat({ color: "#de8ca2" }), daisyMat = mkPaperMat({ color: "#f6df74" }), lavMat = mkPaperMat({ color: "#907cb8" });
      [[-0.48, 1.32, 0.12, tulipMat], [-0.08, 1.38, -0.16, tulipMat], [0.24, 1.30, 0.10, tulipMat],
       [-0.28, 1.24, -0.22, daisyMat], [0.06, 1.26, 0.24, daisyMat], [0.36, 1.22, -0.14, daisyMat]].forEach(([fx, fy, fz, fm]) => {
        const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), fm);
        fl.position.set(fx, fy, fz); grp.add(fl);
      });
      [-0.58, -0.18, 0.18, 0.44].forEach((lx, i) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.46, 6), lavMat);
        sp.position.set(lx, 1.44, (i % 2 ? 0.18 : -0.20)); sp.rotation.z = (i - 1.5) * 0.14;
        grp.add(sp);
      });
      return grp;
    };
    [[-24.2, 9.2, -0.22], [28.6, 8.2, 0.22]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_cart_${i}`, "cart", "🛒 花車", buildCart3D(), x, z, yaw, 0.06, 0, 0.18, 1.15);
    });

    // Riverbank Cattail Reeds & Floating Paper Ducks
    const reedPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#5b8454");
      P2.draw2.ell(gg, 0.02, 0.08, 0.56, 0.12);
      gg.fillStyle = ink("#6f9966");
      [[-0.45, 0.95], [-0.15, 1.25], [0.22, 1.15], [0.5, 0.85]].forEach(([rx, rh]) => {
        P2.draw2.poly(gg, [[rx - 0.06, 0.04], [rx, rh], [rx + 0.06, 0.04]]);
      });
      gg.fillStyle = ink("#7b4d30", "print");
      P2.draw2.rect(gg, -0.22, 0.82, 0.12, 0.38, 0.05);
      P2.draw2.rect(gg, 0.16, 0.74, 0.12, 0.34, 0.05);
    }, { w: 1.35, h: 1.45, res: 36, name: "reed" });
    const reedMat = P3.makeCard(reedPiece[0], { paint: reedPiece[1], paper, thickness: 0.05, ink: "#4a3528", pxPerUnit: 30, seed: 893, back: "mirror" }).material;
    [[-28, -17.4], [-10.5, -17.3], [9.5, -17.2], [27.5, -17.4], [-34, -24.4], [-8.5, -24.6], [11.5, -24.5], [32, -24.4]].forEach(([x, z], i) => {
      const rd = P3.makeCard(reedPiece[0], { paper, thickness: 0.05, materials: reedMat });
      rd.scale.setScalar(0.9 + (i % 3) * 0.12);
      addHinged(rd, x, z, (i % 2 ? 0.18 : -0.18), 0.05, 0, 0.15);
    });

    const duckPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#6b9972"); P2.draw2.ell(gg, 0.24, 0.56, 0.18, 0.16);
      gg.fillStyle = ink("#c79b6b"); P2.draw2.ell(gg, -0.05, 0.3, 0.42, 0.22);
      gg.fillStyle = ink("#f0b850", "print"); P2.draw2.poly(gg, [[0.38, 0.58], [0.58, 0.54], [0.38, 0.48]]);
      gg.fillStyle = ink("#2c241e", "print"); P2.draw2.ell(gg, 0.28, 0.6, 0.03, 0.03);
    }, { w: 1.25, h: 0.85, res: 40, name: "duck" });
    const duckMat = P3.makeCard(duckPiece[0], { paint: duckPiece[1], paper, thickness: 0.05, ink: "#4a3528", pxPerUnit: 32, seed: 897, back: "mirror" }).material;
    const ducks = [[-25, -20.5], [-7.5, -21.2], [8.5, -20.8], [26.5, -21.4]].map(([x, z], i) => {
      const dm = P3.makeCard(duckPiece[0], { paper, thickness: 0.05, materials: duckMat });
      dm.scale.setScalar(0.88);
      dm.position.set(x, 0.08, z);
      world.add(dm);
      return { mesh: dm, cx: x, cz: z, phase: i * 1.7 };
    });

    // Papertrails-style Cute Paper Animals (Calico Cat, Spotted Dog, Fluffy Sheep, Forest Deer)
    const catPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#faf3e6");
      P2.draw2.ell(gg, 0, 0.34, 0.24, 0.28);
      P2.draw2.ell(gg, 0.06, 0.68, 0.2, 0.18);
      P2.draw2.poly(gg, [[-0.08, 0.8], [-0.14, 0.98], [0.02, 0.84]]);
      P2.draw2.poly(gg, [[0.14, 0.8], [0.22, 0.98], [0.26, 0.78]]);
      gg.fillStyle = ink("#d97e48", "print");
      P2.draw2.ell(gg, -0.06, 0.36, 0.12, 0.14);
      P2.draw2.ell(gg, 0.12, 0.74, 0.09, 0.08);
      gg.fillStyle = ink("#4a3528", "print");
      P2.draw2.ell(gg, 0.02, 0.7, 0.025, 0.025); P2.draw2.ell(gg, 0.14, 0.7, 0.025, 0.025);
    }, { w: 0.82, h: 1.05, res: 40, name: "cat" });
    const catMat = P3.makeCard(catPiece[0], { paint: catPiece[1], paper, thickness: 0.05, ink: "#4a3528", pxPerUnit: 34, seed: 901, back: "mirror" }).material;

    const dogPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#f7efe0");
      P2.draw2.ell(gg, -0.05, 0.38, 0.34, 0.24);
      P2.draw2.ell(gg, 0.28, 0.66, 0.2, 0.18);
      P2.draw2.rect(gg, -0.26, 0, 0.11, 0.26, 0.03);
      P2.draw2.rect(gg, 0.12, 0, 0.11, 0.26, 0.03);
      gg.fillStyle = ink("#c76b44", "print");
      P2.draw2.ell(gg, -0.1, 0.42, 0.15, 0.13);
      P2.draw2.ell(gg, 0.22, 0.64, 0.1, 0.14);
      gg.fillStyle = ink("#4a3528", "print");
      P2.draw2.ell(gg, 0.44, 0.66, 0.04, 0.035);
    }, { w: 1.05, h: 0.92, res: 40, name: "dog" });
    const dogMat = P3.makeCard(dogPiece[0], { paint: dogPiece[1], paper, thickness: 0.05, ink: "#4a3528", pxPerUnit: 34, seed: 907, back: "mirror" }).material;

    const sheepPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#4a3528");
      P2.draw2.rect(gg, -0.24, 0, 0.09, 0.24, 0.02); P2.draw2.rect(gg, 0.15, 0, 0.09, 0.24, 0.02);
      gg.fillStyle = ink("#f7f0df");
      P2.draw2.ell(gg, 0, 0.42, 0.44, 0.28);
      P2.draw2.ell(gg, -0.22, 0.48, 0.2, 0.18);
      P2.draw2.ell(gg, 0.2, 0.48, 0.2, 0.18);
      gg.fillStyle = ink("#5a4436");
      P2.draw2.ell(gg, 0.42, 0.46, 0.16, 0.14);
    }, { w: 1.25, h: 0.85, res: 38, name: "sheep" });
    const sheepMat = P3.makeCard(sheepPiece[0], { paint: sheepPiece[1], paper, thickness: 0.06, ink: "#4a3528", pxPerUnit: 32, seed: 911, back: "mirror" }).material;

    const deerPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#c78752");
      P2.draw2.rect(gg, -0.26, 0, 0.09, 0.46, 0.02); P2.draw2.rect(gg, 0.16, 0, 0.09, 0.46, 0.02);
      P2.draw2.ell(gg, 0, 0.58, 0.42, 0.22);
      P2.draw2.rect(gg, 0.24, 0.62, 0.16, 0.48, 0.06);
      P2.draw2.ell(gg, 0.36, 1.12, 0.18, 0.14);
      gg.fillStyle = ink("#fff4dc", "print");
      P2.draw2.ell(gg, -0.1, 0.62, 0.06, 0.05); P2.draw2.ell(gg, 0.08, 0.64, 0.05, 0.04);
    }, { w: 1.25, h: 1.35, res: 38, name: "deer" });
    const deerMat = P3.makeCard(deerPiece[0], { paint: deerPiece[1], paper, thickness: 0.06, ink: "#4a3528", pxPerUnit: 32, seed: 917, back: "mirror" }).material;

    // ☕ Outdoor Cafe Bistro Table (rebuilt from assets/plaza_ref/c2/prompt_2_0.jpg — scalloped honey-wood rim, cream linen top, sculpted bronze cross-pedestal, celadon teacup, croissant plate & flower bud vase!)
    const buildTable3D = () => {
      const grp = new THREE.Group();
      const bronzeMat = mkPaperMat({ color: "#5e4c3a", normalScale: 0.34 });
      const woodMat = mkPaperMat({ color: "#cfa262", normalScale: 0.30 });
      const linenMat = mkPaperMat({ color: "#f8f4ea", normalScale: 0.22 });

      // Crossed bronze pedestal base
      [0, Math.PI / 2].forEach((ry) => {
        const fh = ry > 0 ? 0.09 : 0.10;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.98, fh, 0.20), bronzeMat);
        foot.position.y = fh * 0.5; foot.rotation.y = ry; foot.castShadow = true;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.09), bronzeMat);
        fin.position.y = 0.44; fin.rotation.y = ry;
        grp.add(foot, fin);
      });
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.16, 0.80, 10), bronzeMat);
      ped.position.y = 0.44; ped.castShadow = true;
      grp.add(ped);

      // Scalloped honey-wood rim + cream linen top
      const rimBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.90, 0.09, 18), woodMat);
      rimBase.position.y = 0.88; rimBase.castShadow = true; rimBase.receiveShadow = true;
      const linenTop = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.11, 18), linenMat);
      linenTop.position.y = 0.885; linenTop.receiveShadow = true;
      grp.add(rimBase, linenTop);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.075, 8), woodMat);
        sc.position.set(Math.cos(a) * 0.88, 0.88, Math.sin(a) * 0.88);
        grp.add(sc);
      }

      // Celadon teacup & saucer + golden croissant plate + pale-blue bud vase w/ pink flower!
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.14, 0.04, 12), mkPaperMat({ color: "#b6cfb8" }));
      saucer.position.set(-0.32, 0.955, 0.18);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 10), mkPaperMat({ color: "#9ebfa2" }));
      cup.position.set(-0.32, 1.045, 0.18);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.035, 12), mkPaperMat({ color: "#cca65a" }));
      plate.position.set(0.26, 0.955, 0.22);
      const cr = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.055, 6, 10, Math.PI * 1.15), mkPaperMat({ color: "#d69850" }));
      cr.rotation.x = Math.PI / 2; cr.position.set(0.26, 1.00, 0.22);
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.24, 10), mkPaperMat({ color: "#c2d8e4" }));
      vase.position.set(0.14, 1.055, -0.32);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 5), mkPaperMat({ color: "#688c55" }));
      stem.position.set(0.14, 1.24, -0.32);
      const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.095, 0), mkPaperMat({ color: "#eb9eb2" }));
      bud.position.set(0.14, 1.38, -0.32);
      grp.add(saucer, cup, plate, cr, vase, stem, bud);
      return grp;
    };
    [[-12.8, 4.5, 0.15], [18.5, 10.6, 0.18], [-31.2, 6.8, 0.12]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_table_${i}`, "table", "☕ 咖啡桌", buildTable3D(), x, z, yaw, 0.06, 0, 0.18, 1.05);
    });

    // 📦 Stacked Wooden Market Crates (rebuilt from assets/plaza_ref/c2/prompt_3_0.jpg — bottom crate of orange carrots w/ leafy greens, angled top crate overflowing w/ red paper apples!)
    const buildCrate3D = (seed = 929) => {
      const grp = new THREE.Group();
      const pineMat = mkPaperMat({ color: "#c99f6e", normalScale: 0.34 });
      const darkPineMat = mkPaperMat({ color: "#a87e52", normalScale: 0.34 });
      const mkCrate = (w, h, d) => {
        const cg = new THREE.Group();
        const bot = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.08, d - 0.04), darkPineMat);
        bot.position.y = 0.04; cg.add(bot);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.08), darkPineMat);
          p.position.set(sx * (w * 0.5 - 0.04), h * 0.5, sz * (d * 0.5 - 0.04)); cg.add(p);
        });
        [0.16, 0.36, 0.54].forEach((sy) => {
          if (sy > h) return;
          [-1, 1].forEach((sz) => {
            const s = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, 0.14, 0.05), pineMat);
            s.position.set(0, sy, sz * (d * 0.5 - 0.01)); s.castShadow = true; cg.add(s);
          });
          [-1, 1].forEach((sx) => {
            const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, d - 0.02), pineMat);
            s.position.set(sx * (w * 0.5 - 0.01), sy, 0); s.castShadow = true; cg.add(s);
          });
        });
        return cg;
      };
      // Bottom crate w/ orange carrots & leafy green tops
      const c1 = mkCrate(1.12, 0.62, 0.92);
      c1.position.set(-0.06, 0, 0);
      grp.add(c1);
      const carMat = mkPaperMat({ color: "#e6853c" }), leafMat = mkPaperMat({ color: "#5e8f4e" });
      for (let i = 0; i < 4; i++) {
        const car = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 7), carMat);
        car.rotation.z = Math.PI / 2 + 0.12;
        car.position.set(-0.22 + (i % 2) * 0.18, 0.44 + (i % 2) * 0.06, -0.26 + i * 0.17);
        const top = new THREE.Mesh(new THREE.DodecahedronGeometry(0.10, 0), leafMat);
        top.position.set(car.position.x + 0.34, car.position.y + 0.05, car.position.z);
        grp.add(car, top);
      }
      // Angled top crate brimming w/ red paper apples & stems
      const c2 = mkCrate(0.96, 0.56, 0.80);
      c2.position.set(0.04, 0.62, -0.02); c2.rotation.y = 0.20;
      const appleMat = mkPaperMat({ color: "#bd3e3c" });
      for (let i = 0; i < 9; i++) {
        const ax = -0.26 + (i % 3) * 0.26, az = -0.22 + Math.floor(i / 3) * 0.22;
        const ap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), appleMat);
        ap.position.set(ax, 0.44 + (i % 2) * 0.05, az); ap.castShadow = true;
        const lf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.05), leafMat);
        lf.position.set(ax + 0.04, 0.59 + (i % 2) * 0.05, az);
        c2.add(ap, lf);
      }
      grp.add(c2);
      return grp;
    };
    [[-22.8, 6.6, 0.22], [23.6, 6.4, -0.25]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_crate_${i}`, "crate", "📦 木箱", buildCrate3D(929 + i * 2), x, z, yaw, 0.06, 0, 0.16, 0.85);
    });

    // 🪴 Stone Garden Planter Box (rebuilt from assets/plaza_ref/c2/prompt_4_0.jpg — carved sandstone trough w/ bevelled rim, lavender spikes, cream daisies, coral geraniums & trailing ivy!)
    const buildPlanter3D = (seed = 937) => {
      const grp = new THREE.Group();
      const stoneMat = mkPaperMat({ map: mkWallTex("#dec7a6", "#ccb08c", seed, 256, 128), normalScale: 0.34 });
      const soilMat = mkPaperMat({ color: "#4d3c2e", normalScale: 0.38 });

      const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 0.92), stoneMat);
      baseFoot.position.y = 0.07; baseFoot.receiveShadow = true;
      const trough = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 0.80), stoneMat);
      trough.position.y = 0.38; trough.castShadow = true; trough.receiveShadow = true;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 0.94), stoneMat);
      rim.position.y = 0.66; rim.castShadow = true;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 0.68), soilMat);
      soil.position.y = 0.70;
      grp.add(baseFoot, trough, rim, soil);

      // Purple lavender spikes, cream daisies, coral geraniums & trailing ivy!
      const lavMat = mkPaperMat({ color: "#8c7ab8" });
      [-0.62, -0.36, -0.14].forEach((lx, i) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 6), lavMat);
        sp.position.set(lx, 1.00, -0.12 + (i % 2) * 0.12); sp.rotation.z = (i - 1) * 0.14;
        grp.add(sp);
      });
      const daisyMat = mkPaperMat({ color: "#f6efe0" });
      [-0.46, -0.16, 0.06].forEach((dx, i) => {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 8), daisyMat);
        d.position.set(dx, 0.92, 0.14 - (i % 2) * 0.08); d.rotation.x = 0.45;
        grp.add(d);
      });
      const coralMat = mkPaperMat({ color: "#de7c68" });
      [0.24, 0.46, 0.62].forEach((cx, i) => {
        const g = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), coralMat);
        g.position.set(cx, 0.94 + (i % 2) * 0.10, (i % 2 ? -0.10 : 0.10));
        grp.add(g);
      });
      // Trailing green ivy vines draping over front edges
      const ivyMat = mkPaperMat({ color: "#688c52", normalScale: 0.30 });
      [[-0.72, 0.48], [-0.18, 0.48], [0.58, 0.48], [0.88, 0.12]].forEach(([ix, iz]) => {
        for (let k = 0; k < 3; k++) {
          const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), ivyMat);
          lf.scale.set(1.1, 0.5, 0.9);
          lf.position.set(ix + (k % 2) * 0.08, 0.70 - k * 0.16, iz);
          grp.add(lf);
        }
      });
      return grp;
    };
    [[-7.5, -0.5, 0.12], [7.5, -0.5, -0.12]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_planter_${i}`, "planter", "🪴 花槽", buildPlanter3D(937 + i * 2), x, z, yaw, 0.06, 0, 0.16, 0.9);
    });

    // Sunflowers
    const sunflowerPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#69945a");
      P2.draw2.ell(gg, 0, 0.1, 0.44, 0.14);
      P2.draw2.rect(gg, -0.26, 0.08, 0.12, 1.05, 0.03);
      P2.draw2.rect(gg, 0.14, 0.08, 0.12, 0.85, 0.03);
      gg.fillStyle = ink("#f5bd38", "print");
      P2.draw2.ell(gg, -0.2, 1.24, 0.34, 0.34);
      P2.draw2.ell(gg, 0.2, 1.02, 0.28, 0.28);
      gg.fillStyle = ink("#5e3d28", "print");
      P2.draw2.ell(gg, -0.2, 1.24, 0.16, 0.16);
      P2.draw2.ell(gg, 0.2, 1.02, 0.13, 0.13);
    }, { w: 1.15, h: 1.65, res: 38, name: "sunflower" });
    const sunflowerMat = P3.makeCard(sunflowerPiece[0], { paint: sunflowerPiece[1], paper, thickness: 0.06, ink: "#4a3528", pxPerUnit: 32, seed: 941, back: "mirror" }).material;
    [[-29.5, 12.2], [-37.5, 14.5], [25.5, -8.2]].forEach(([x, z], i) => {
      addEditableProp(`def_sunflower_${i}`, "sunflower", "🌻 向日葵", P3.makeCard(sunflowerPiece[0], { paper, thickness: 0.06, materials: sunflowerMat }), x, z, (i % 2 ? 0.18 : -0.18), 0.06, 0, 0.16);
    });

    // Extra Cute Animals: Bunnies & Little Red Foxes
    const rabbitPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#faf3e6");
      P2.draw2.ell(gg, -0.04, 0.26, 0.26, 0.22);
      P2.draw2.ell(gg, 0.16, 0.52, 0.18, 0.16);
      P2.draw2.ell(gg, 0.1, 0.8, 0.06, 0.18);
      P2.draw2.ell(gg, 0.22, 0.8, 0.06, 0.18);
      gg.fillStyle = ink("#f4b6bc", "print");
      P2.draw2.ell(gg, 0.1, 0.8, 0.03, 0.11);
      gg.fillStyle = ink("#4a3528", "print");
      P2.draw2.ell(gg, 0.24, 0.54, 0.025, 0.025);
    }, { w: 0.85, h: 1.05, res: 40, name: "rabbit" });
    const rabbitMat = P3.makeCard(rabbitPiece[0], { paint: rabbitPiece[1], paper, thickness: 0.05, ink: "#4a3528", pxPerUnit: 34, seed: 947, back: "mirror" }).material;

    const foxPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#d96b38");
      P2.draw2.ell(gg, 0, 0.34, 0.32, 0.24);
      P2.draw2.ell(gg, -0.34, 0.44, 0.22, 0.14);
      P2.draw2.ell(gg, 0.24, 0.64, 0.2, 0.17);
      P2.draw2.poly(gg, [[0.14, 0.76], [0.1, 0.96], [0.24, 0.8]]);
      P2.draw2.poly(gg, [[0.28, 0.78], [0.36, 0.96], [0.4, 0.76]]);
      gg.fillStyle = ink("#fff5e6", "print");
      P2.draw2.ell(gg, -0.46, 0.48, 0.1, 0.08);
      P2.draw2.ell(gg, 0.28, 0.56, 0.1, 0.09);
      gg.fillStyle = ink("#3a281e", "print");
      P2.draw2.ell(gg, 0.32, 0.66, 0.025, 0.025);
    }, { w: 1.15, h: 1.05, res: 40, name: "fox" });
    const foxMat = P3.makeCard(foxPiece[0], { paint: foxPiece[1], paper, thickness: 0.05, ink: "#4a3528", pxPerUnit: 34, seed: 953, back: "mirror" }).material;

    const makeAnimalCard = (piece, thickness, materials, baseScale) => {
      const m = P3.makeCard(piece[0], { paper, thickness, materials });
      m.scale.setScalar(baseScale);
      return m;
    };
    [[-12.2, 5.2, 0.2], [18.8, 9.2, -0.22]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_cat_${i}`, "cat", "🐱 三花貓", makeAnimalCard(catPiece, 0.05, catMat, 1.45), x, z, yaw, 0.08, 0, 0.14);
    });
    [[15.2, 6.2, -0.2], [-29.5, 7.6, 0.25]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_dog_${i}`, "dog", "🐶 小花狗", makeAnimalCard(dogPiece, 0.05, dogMat, 1.65), x, z, yaw, 0.08, 0, 0.14);
    });
    [[-14.5, 14.5, 0.2], [16.5, 14.2, -0.2], [6.5, -14.5, -0.18]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_rabbit_${i}`, "rabbit", "🐰 小兔子", makeAnimalCard(rabbitPiece, 0.05, rabbitMat, 1.35), x, z, yaw, 0.08, 0, 0.14);
    });
    [[-34.0, -35.8, 0.2], [34.0, -35.8, -0.2]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_fox_${i}`, "fox", "🦊 小紅狐", makeAnimalCard(foxPiece, 0.05, foxMat, 1.5), x, z, yaw, 0.08, 0, 0.15);
    });
    [[-34.5, 16.2, 0.15], [-46.5, 20.8, -0.18]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_sheep_${i}`, "sheep", "🐑 綿羊", makeAnimalCard(sheepPiece, 0.06, sheepMat, 1.85), x, z, yaw, 0.07, 0, 0.15);
    });
    [[-40.5, 21.5, -0.2], [-29.0, 17.8, 0.22]].forEach(([x, z, yaw], i) => {
      addEditableProp(`def_deer_${i}`, "deer", "🦌 小鹿", makeAnimalCard(deerPiece, 0.06, deerMat, 1.5), x, z, yaw, 0.07, 0, 0.16);
    });

    // Ambient Drifting Paper Leaves / Petals
    const leafGeo = new THREE.PlaneGeometry(0.38, 0.24);
    const leafPalette = ["#e8886f", "#f2b85b", "#f4c6cf", "#a6c47c"];
    const leafMats = leafPalette.map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    const fallingLeaves = Array.from({ length: 24 }, (_, i) => {
      const lm = new THREE.Mesh(leafGeo, leafMats[i % leafMats.length]);
      const lx = -38 + ((i * 37) % 76);
      const lz = -26 + ((i * 29) % 48);
      const ly = 3.5 + (i % 7) * 1.4;
      lm.position.set(lx, ly, lz);
      world.add(lm);
      return { mesh: lm, baseX: lx, baseZ: lz, speed: 0.45 + (i % 5) * 0.12, phase: i * 1.3 };
    });

    // Glowing 3D Papercraft Streetlamps (brighten warmly at sunset & night!)
    const buildLamp3D = (seed = 850) => {
      const grp = new THREE.Group();
      const baseStone = P3.prismFold(P2.shape.ngon(8, 0.32), {
        h: 0.45, roof: "flat", center: true, paper, seed, print: printOpts,
        paints: {
          wall: (P) => { P.fill("#dfd6c2"); P.felt(0.6); },
          roof: (P) => { P.fill("#ebe3d0"); },
        },
      });
      const ironMat = smMat("#58544e");
      const goldMat = smMat("#cfa354");
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.95, 8), ironMat);
      pole.position.y = 1.9; pole.castShadow = true;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.16, 8), goldMat);
      collar.position.y = 3.32;
      const lantern = P3.boxFold({
        w: 0.56, d: 0.56, wallH: 0.62, roofH: 0.36, overhang: 0.1, paper, seed: seed + 1, print: printOpts,
        paints: {
          front: (P) => {
            P.fill("#58544e");
            P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(P.box.x0 + 6, P.box.y0 + 6, P.box.w - 12, P.box.h - 12); });
          },
          gable: (P) => {
            P.fill("#58544e");
            P.glow((gg) => { gg.fillStyle = "#ffe59e"; gg.fillRect(P.box.x0 + 6, P.box.y0 + 6, P.box.w - 12, P.box.h - 12); });
          },
          roof: (P) => { P.fill("#4a4640"); P.felt(0.7); },
        },
      });
      lantern.position.set(0, 3.38, 0.28);
      registerGlow(lantern);
      const finial = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1, 0), goldMat);
      finial.position.y = 4.44;
      grp.add(baseStone, pole, collar, lantern, finial);
      return grp;
    };
    const lampSpecs = [[-14.2, 8.2], [7.8, 11.4], [-14.8, -15.5], [16.2, -15.5], [14.8, -33.6]];
    lampSpecs.forEach(([x, z], i) => {
      addEditableProp(`def_lamp_${i}`, "lamp", "💡 街燈", buildLamp3D(850 + i * 3), x, z, 0.35, 0.06, 0, 0.2, 0.72);
    });

    const buildMiniPond = () => {
      const grp = new THREE.Group();
      const rim = P3.prismFold(P2.shape.ngon(8, 2.05), {
        h: 0.72, roof: "none", center: true, paper, seed: 429, print: printOpts,
        paints: { wall: (P) => { P.fill("#ebe2d0"); P.felt(0.7); } },
      });
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(1.82, 1.82, 0.12, 8),
        P3.paperMaterial({ color: "#82c5d4", normalMap: paper.normalMap, normalScale: 0.16 })
      );
      disc.position.y = 0.58;
      disc.receiveShadow = true;
      const spire = P3.crossCard(
        [[-0.32, 0], [0.32, 0], [0.25, 0.95], [0.68, 1.15], [0.68, 1.38], [0.16, 1.38], [0.1, 1.9], [-0.1, 1.9], [-0.16, 1.38], [-0.68, 1.38], [-0.68, 1.15], [-0.25, 0.95]],
        { paper, seed: 431, ink: "#594335", pxPerUnit: 30, paint: (P) => { P.fill("#f2ead8"); P.felt(0.6); } }
      );
      spire.position.y = 0.62;
      grp.add(rim, disc, spire);
      return grp;
    };

    const PROP_CATALOG = {
      house:       { cat: "building", label: "🪵 木屋",   obsR: 3.6, rotMode: "full360", build: () => buildCabin3D(263) },
      bakery:      { cat: "building", hideInPalette: true, label: "🥐 麵包坊", obsR: 4.0, rotMode: "full360", build: () => buildBakery3D(217) },
      bookshop:    { cat: "building", hideInPalette: true, label: "📚 書局",   obsR: 4.3, rotMode: "full360", build: () => buildBookshop3D(203) },
      postoffice:  { cat: "building", hideInPalette: true, label: "📮 郵局",   obsR: 4.1, rotMode: "full360", build: () => buildPostoffice3D(319) },
      cafe:        { cat: "building", label: "☕ 咖啡館", obsR: 3.6, rotMode: "full360", build: () => buildCafe3D(330) },
      teahouse:    { cat: "building", label: "🍵 茶屋",   obsR: 3.7, rotMode: "full360", build: () => buildTeahouse3D(340) },
      church:      { cat: "building", label: "⛪ 教堂",   obsR: 4.4, rotMode: "full360", build: () => buildChurch3D(345) },
      observatory: { cat: "building", label: "🔭 觀星塔", obsR: 3.0, rotMode: "full360", build: () => buildObservatory3D(303) },
      pond: {
        cat: "building", hideInPalette: true, label: "⛲ 小水池", obsR: 2.3, rotMode: "full360",
        build: buildMiniPond,
      },
      windmill: {
        cat: "building", hideInPalette: true, label: "🌬️ 風車", obsR: 2.95, rotMode: "full360",
        build: buildWindmill,
      },
      gazebo: {
        cat: "building", hideInPalette: true, label: "⛩️ 涼亭", obsR: 2.8, rotMode: "full360",
        build: () => buildChineseGazebo3D(0.85),
      },
      foodcart:    { cat: "building", hideInPalette: true, label: "🚚 餐車",   obsR: 2.2,  rotMode: "full360", build: () => buildMarketStall3D("#d9725c", 961) },
      cart:        { cat: "building", label: "🛒 花車",   obsR: 1.15, rotMode: "full360", build: () => buildCart3D() },
      pine:        { cat: "plant", label: "🌲 松樹",      obsR: 1.9,  rotMode: "full360", build: () => { const t = P3.crossCard(pinePts, { paper, materials: matPine, seed: 791 }); t.scale.setScalar(1.45); return t; } },
      sakura:      { cat: "plant", label: "🌸 櫻花樹",    obsR: 1.9,  rotMode: "full360", build: () => { const t = P3.crossCard(broadPts, { paper, materials: matSakura, seed: 793 }); t.scale.setScalar(1.42); return t; } },
      bushA:       { cat: "plant", label: "🌿 花叢",      obsR: 1.2,  rotMode: "card", build: () => P3.makeCard(bushPts, { paper, materials: bushMatA, thickness: 0.07 }) },
      berry:       { cat: "plant", label: "🍓 漿果叢",    obsR: 1.2,  rotMode: "card", build: () => P3.makeCard(bushPts, { paper, materials: berryBushMat, thickness: 0.07 }) },
      flowerA:     { cat: "plant", label: "🌼 野花叢",    obsR: 1.1,  rotMode: "card", build: () => P3.makeCard(flowerPts, { paper, materials: flowerMatA, thickness: 0.07 }) },
      flowerB:     { cat: "plant", label: "🌺 粉花叢",    obsR: 1.1,  rotMode: "card", build: () => P3.makeCard(flowerPts, { paper, materials: flowerMatB, thickness: 0.07 }) },
      sunflower:   { cat: "plant", label: "🌻 向日葵",    obsR: 0,    rotMode: "card", build: () => P3.makeCard(sunflowerPiece[0], { paper, thickness: 0.06, materials: sunflowerMat }) },
      mushroom:    { cat: "plant", label: "🍄 蘑菇",      obsR: 0,    rotMode: "card", build: () => P3.makeCard(mushPiece[0], { paper, thickness: 0.05, materials: mushMat }) },
      bench:       { cat: "prop",  label: "🪵 長凳",      obsR: 1.45, rotMode: "full360", build: buildBench3D },
      table:       { cat: "prop",  label: "☕ 咖啡桌",    obsR: 1.05, rotMode: "full360", build: buildTable3D },
      crate:       { cat: "prop",  label: "📦 木箱",      obsR: 0.85, rotMode: "full360", build: () => buildCrate3D(929) },
      planter:     { cat: "prop",  label: "🪴 花槽",      obsR: 0.9,  rotMode: "full360", build: () => buildPlanter3D(937) },
      rock:        { cat: "prop",  label: "🪨 青苔石",    obsR: 0,    rotMode: "card", build: () => P3.makeCard(rockPiece[0], { paper, thickness: 0.08, materials: rockMat }) },
      signpost:    { cat: "prop",  label: "🪧 路標",      obsR: 0.7,  rotMode: "full360", build: buildSignpost3D },
      fence:       { cat: "prop",  label: "🚧 木柵欄",    obsR: 0,    rotMode: "card", build: () => P3.makeCard(fencePiece[0], { paper, thickness: 0.07, materials: fenceMat }) },
      hangLantern: { cat: "prop",  label: "🏮 吊燈架",    obsR: 0.7,  rotMode: "full360", build: () => buildHangLantern3D(873) },
      lamp:        { cat: "prop",  label: "💡 街燈",      obsR: 0.72, rotMode: "full360", build: () => buildLamp3D(859) },
      beehive:     { cat: "prop",  label: "🍯 蜂窩",      obsR: 1.1,  rotMode: "full360", build: () => buildBeehive3D(883) },
      cat:         { cat: "animal", label: "🐱 三花貓",   obsR: 0,    rotMode: "card", build: () => makeAnimalCard(catPiece, 0.05, catMat, 1.45) },
      dog:         { cat: "animal", label: "🐶 小花狗",   obsR: 0,    rotMode: "card", build: () => makeAnimalCard(dogPiece, 0.05, dogMat, 1.65) },
      rabbit:      { cat: "animal", label: "🐰 小兔子",   obsR: 0,    rotMode: "card", build: () => makeAnimalCard(rabbitPiece, 0.05, rabbitMat, 1.35) },
      fox:         { cat: "animal", label: "🦊 小紅狐",   obsR: 0,    rotMode: "card", build: () => makeAnimalCard(foxPiece, 0.05, foxMat, 1.5) },
      sheep:       { cat: "animal", label: "🐑 綿羊",     obsR: 0,    rotMode: "card", build: () => makeAnimalCard(sheepPiece, 0.06, sheepMat, 1.85) },
      deer:        { cat: "animal", label: "🦌 小鹿",     obsR: 0,    rotMode: "card", build: () => makeAnimalCard(deerPiece, 0.06, deerMat, 1.5) },
    };

    // Assemble Main-Plaza Papercraft Kit for 3D Knowledge Districts (100% identical watercolor paper craft & shared GPU materials!)
    const sharedPlazaMats = new Set();
    const collectSharedMat = (m) => {
      if (!m) return;
      if (Array.isArray(m)) m.forEach((x) => { if (x) sharedPlazaMats.add(x); });
      else sharedPlazaMats.add(m);
    };
    [
      matMatcha, matSakura, matGinkgo, matPine,
      bushMatA, bushMatB, berryBushMat, flowerMatA, flowerMatB,
      rockMat, mushMat, fenceMat, reedMat, duckMat, sunflowerMat,
      catMat, dogMat, sheepMat, deerMat, rabbitMat, foxMat,
      bladeMat,
    ].forEach(collectSharedMat);
    for (const sm of _smMatCache.values()) sharedPlazaMats.add(sm);

    const buildDistrictMountain = (pts, color, zPos, snowCap = false, seed = 100) => {
      const m = P3.makeCard(pts, {
        paper, thickness: 0.34, edgeWidth: 0.18, ink: "#56636d", pxPerUnit: 14, seed,
        back: "kraft", folds: ["bottom"],
        paint: (P) => {
          const { box, r } = P;
          P.gradient(P2.shade(color, 0.22), P2.shade(color, -0.18), 0.6);
          P.felt(0.75);
          P.draw((g) => {
            const xScale = box.w / 520;
            const xMid = (box.x0 + box.x1) * 0.5;
            const maxPeakY = Math.max(...pts.map((p) => p[1]), 1);
            const yScale = box.h / maxPeakY;
            for (let i = 1; i < pts.length - 1; i += 2) {
              const [px0, py0] = pts[i];
              const [pxNext] = pts[i + 1] || [px0 + 30, 0];
              const cx = xMid + px0 * xScale;
              const cy = box.y1 - py0 * yScale;
              const nx = xMid + pxNext * xScale;
              g.fillStyle = P2.shade(color, -0.22);
              g.globalAlpha = 0.22;
              g.beginPath();
              g.moveTo(cx, cy);
              g.lineTo(nx, box.y0);
              g.lineTo(cx + (nx - cx) * 0.18, box.y0);
              g.closePath();
              g.fill();
              g.strokeStyle = P2.shade(color, 0.34);
              g.globalAlpha = 0.45;
              g.lineWidth = 2.0;
              g.beginPath();
              g.moveTo(cx, cy);
              g.lineTo(cx + (nx - cx) * 0.15, box.y0 + box.h * 0.12);
              g.stroke();
            }
            g.globalAlpha = 1;
            addPencilHatching(g, box.x0, box.y0, box.w, box.h, P2.shade(color, -0.32), 0.18, 56, r);
          });
          if (snowCap) {
            P.layer((g) => {
              g.fillRect(box.x0, box.y1 - box.h * 0.28, box.w, box.h * 0.28);
            }, "#fcfaf4", { lip: 0.8, depth: 0.7 });
          } else {
            P.draw((g) => {
              const mist = g.createLinearGradient(0, box.y0, 0, box.y0 + box.h * 0.36);
              mist.addColorStop(0, "rgba(246,242,230,0.42)");
              mist.addColorStop(1, "rgba(246,242,230,0)");
              g.fillStyle = mist;
              g.fillRect(box.x0, box.y0, box.w, box.h * 0.36);
            });
          }
        },
      });
      m.position.set(0, 0, zPos);
      m.castShadow = false;
      m.receiveShadow = false;
      return m;
    };

    const buildDistrictBridge = (seed = 166) => {
      const bridgeRail = P2.drawnPiece((gg, ink) => {
        gg.fillStyle = ink("#c99f74");
        P2.draw2.poly(gg, [
          [-6.2, 0], [6.2, 0], [6.2, 1.0], [4.0, 1.55], [1.8, 2.02], [0, 2.18],
          [-1.8, 2.02], [-4.0, 1.55], [-6.2, 1.0],
        ]);
        gg.fillStyle = ink("#9e7650", "print");
        for (let k = -5.2; k <= 5.2; k += 1.3) {
          const archDrop = (k / 6.2) * (k / 6.2) * 0.95;
          P2.draw2.rect(gg, k - 0.14, 0.15, 0.28, Math.max(0.65, 1.65 - archDrop), 0.04);
        }
      }, { w: 12.8, h: 2.5, res: 36, name: "dbridge" });
      const bg = new THREE.Group();
      const m1 = P3.makeCard(bridgeRail[0], { paint: bridgeRail[1], paper, thickness: 0.12, ink: "#594335", pxPerUnit: 26, seed, back: "mirror" });
      m1.position.z = 1.48;
      const m2 = P3.makeCard(bridgeRail[0], { paper, thickness: 0.12, materials: m1.material });
      m2.position.z = -1.48;
      const deckMat = P3.paperMaterial({ color: "#e3cba8", normalMap: paper.normalMap, normalScale: 0.2 });
      const postMat = P3.paperMaterial({ color: "#8c6849", normalMap: paper.normalMap, normalScale: 0.22 });
      const segs = 12, span = 12.2, segLen = span / segs;
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs;
        const x0 = -span * 0.5 + t0 * span, x1 = -span * 0.5 + t1 * span;
        const y0 = 0.04 + 0.88 * Math.sin(t0 * Math.PI), y1 = 0.04 + 0.88 * Math.sin(t1 * Math.PI);
        const plank = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.12, 0.16, 3.04), deckMat);
        plank.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0);
        plank.rotation.z = Math.atan2(y1 - y0, x1 - x0);
        bg.add(plank);
      }
      [[-5.95, 1.46], [-5.95, -1.46], [5.95, 1.46], [5.95, -1.46]].forEach(([px0, pz0]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.28), postMat);
        post.position.set(px0, 0.52, pz0);
        bg.add(post);
      });
      bg.add(m1, m2);
      return bg;
    };

    const sharedPlazaTexs = new Set([
      paper?.map, paper?.normalMap, paper?.roughnessMap, paper?.albedoMap,
      bladeMat?.map,
    ].filter(Boolean));
    const unregisterSubtree = (rootObj) => {
      if (!rootObj) return;
      const deadNodes = new Set();
      rootObj.traverse((o) => { deadNodes.add(o); });
      for (let i = glowMeshes.length - 1; i >= 0; i--) {
        if (deadNodes.has(glowMeshes[i])) glowMeshes.splice(i, 1);
      }
      for (let i = windmillHubs.length - 1; i >= 0; i--) {
        if (deadNodes.has(windmillHubs[i])) windmillHubs.splice(i, 1);
      }
    };
    const registerSharedCard = (obj) => {
      if (!obj) return obj;
      obj.traverse((o) => {
        if (!o.material) return;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => {
          if (!m) return;
          sharedPlazaMats.add(m);
          if (m.map) sharedPlazaTexs.add(m.map);
          if (m.emissiveMap) sharedPlazaTexs.add(m.emissiveMap);
        });
      });
      return obj;
    };
    const isSharedMat = (m) => {
      if (!m) return false;
      if (sharedPlazaMats.has(m)) return true;
      for (const sm of _smMatCache.values()) {
        if (sm === m) return true;
      }
      return false;
    };
    const plazaKit = {
      P2,
      P3,
      addPencilHatching,
      sharedMats: sharedPlazaMats,
      sharedTexs: sharedPlazaTexs,
      isSharedMat,
      unregisterSubtree,
      makeMountain: buildDistrictMountain,
      makeBridge: buildDistrictBridge,
      makeTree: (kind, seed = 750) => {
        if (kind === "pine") return registerSharedCard(P3.crossCard(pinePts, { paper, materials: matPine, seed }));
        if (kind === "sakura") return registerSharedCard(P3.crossCard(broadPts, { paper, materials: matSakura, seed }));
        if (kind === "ginkgo") return registerSharedCard(P3.crossCard(broadPts, { paper, materials: matGinkgo, seed }));
        return registerSharedCard(P3.crossCard(broadPts, { paper, materials: matMatcha, seed }));
      },
      makeProp: (kind, seed = 900) => {
        switch (kind) {
          case "bushA": return registerSharedCard(P3.makeCard(bushPts, { paper, materials: bushMatA, thickness: 0.07 }));
          case "bushB": return registerSharedCard(P3.makeCard(bushPts, { paper, materials: bushMatB, thickness: 0.07 }));
          case "berry": return registerSharedCard(P3.makeCard(bushPts, { paper, materials: berryBushMat, thickness: 0.07 }));
          case "flowerA": return registerSharedCard(P3.makeCard(flowerPts, { paper, materials: flowerMatA, thickness: 0.07 }));
          case "flowerB": return registerSharedCard(P3.makeCard(flowerPts, { paper, materials: flowerMatB, thickness: 0.07 }));
          case "sunflower": return registerSharedCard(P3.makeCard(sunflowerPiece[0], { paper, thickness: 0.06, materials: sunflowerMat }));
          case "rock": return registerSharedCard(P3.makeCard(rockPiece[0], { paper, thickness: 0.08, materials: rockMat }));
          case "mushroom": return registerSharedCard(P3.makeCard(mushPiece[0], { paper, thickness: 0.05, materials: mushMat }));
          case "fence": return registerSharedCard(P3.makeCard(fencePiece[0], { paper, thickness: 0.07, materials: fenceMat }));
          case "reed": return registerSharedCard(P3.makeCard(reedPiece[0], { paper, thickness: 0.05, materials: reedMat }));
          case "duck": return registerSharedCard(P3.makeCard(duckPiece[0], { paper, thickness: 0.05, materials: duckMat }));
          case "cat": return registerSharedCard(makeAnimalCard(catPiece, 0.05, catMat, 1.45));
          case "dog": return registerSharedCard(makeAnimalCard(dogPiece, 0.05, dogMat, 1.65));
          case "rabbit": return registerSharedCard(makeAnimalCard(rabbitPiece, 0.05, rabbitMat, 1.35));
          case "fox": return registerSharedCard(makeAnimalCard(foxPiece, 0.05, foxMat, 1.5));
          case "sheep": return registerSharedCard(makeAnimalCard(sheepPiece, 0.06, sheepMat, 1.85));
          case "deer": return registerSharedCard(makeAnimalCard(deerPiece, 0.06, deerMat, 1.5));
          case "boat": return buildBoat3D();
          case "bench": return buildBench3D();
          case "table": return buildTable3D();
          case "crate": return buildCrate3D(seed);
          case "cart": return buildCart3D();
          case "planter": return buildPlanter3D(seed);
          case "hangLantern": return registerGlow(buildHangLantern3D(seed));
          case "lamp": return registerGlow(buildLamp3D(seed));
          case "stall": return buildMarketStall3D(seed % 2 ? "#467fa3" : "#d9725c", seed);
          case "windmill": return registerGlow(buildWindmill());
          case "cabin": return registerGlow(buildCabin3D(seed));
          case "observatory": return registerGlow(buildObservatory3D(seed));
          case "clocktower": return registerGlow(buildClocktower3D());
          case "gazebo": return buildChineseGazebo3D(0.92);
          case "miniPond": return buildMiniPond();
          default: return null;
        }
      },
    };

    const districtModelFactory = typeof global.createDistrictModelFactory === "function"
      ? global.createDistrictModelFactory({
          THREE, P2, P3, paper, printOpts,
          paintPencilHouseWall, paintPencilRoof,
          bMat, smMat, addAwning, addChimney, addSignPedestal,
          plazaKit,
        })
      : null;

    district3d = typeof global.createDistrictWorld3D === "function"
      ? global.createDistrictWorld3D({ THREE, paper, scene, getAniso: () => customAniso, isMobile, plazaKit, modelFactory: districtModelFactory })
      : null;
    if (district3d && opts.districtSceneryEdits && typeof opts.districtSceneryEdits === "object") {
      Object.entries(opts.districtSceneryEdits).forEach(([did, ed]) => {
        if (ed) district3d.setDistrictSceneryEdits?.(did, ed);
      });
    }
    if (district3d && opts.districtPersonalScenery && typeof opts.districtPersonalScenery === "object") {
      Object.entries(opts.districtPersonalScenery).forEach(([did, list]) => {
        if (Array.isArray(list)) district3d.setDistrictPersonalScenery?.(did, list);
      });
    }

    sceneEdits.added.forEach((entry) => {
      const def = PROP_CATALOG[entry?.type];
      if (!def) return;
      const isUserProp = entry.adminOnly ? false : true;
      addEditableProp(entry.id, entry.type, def.label, def.build(), entry.x || 0, entry.z || 0, entry.yaw || 0, 0.05, 0, 0.18, def.obsR, isUserProp, entry.scale || 1);
    });

    const pigeonPiece = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink("#a4aeb5"); P2.draw2.ell(gg, 0, 0.34, 0.36, 0.22); P2.draw2.ell(gg, 0.26, 0.56, 0.16, 0.16);
      P2.draw2.poly(gg, [[-0.24, 0.3], [-0.52, 0.42], [-0.46, 0.22]]);
      gg.fillStyle = ink("#e6a65c", "print"); P2.draw2.poly(gg, [[0.38, 0.58], [0.52, 0.54], [0.38, 0.5]]);
      gg.fillStyle = ink("#3a271c", "print"); P2.draw2.ell(gg, 0.3, 0.6, 0.03, 0.03);
      gg.fillStyle = ink("#c98872"); P2.draw2.rect(gg, -0.06, 0, 0.05, 0.18, 0.01); P2.draw2.rect(gg, 0.08, 0, 0.05, 0.18, 0.01);
    }, { w: 1.15, h: 0.82, res: 42, name: "pigeon" });
    const pigeonMat = P3.makeCard(pigeonPiece[0], { paint: pigeonPiece[1], paper, thickness: 0.05, ink: "#594335", pxPerUnit: 32, seed: 880, back: "mirror" }).material;
    const pigeons = [[5.2, 5.4], [6.6, 6.8], [-4.4, 8.2], [-26.2, 16.5], [16.8, 12.2]].map(([x, z], i) => {
      const m = P3.makeCard(pigeonPiece[0], { paper, thickness: 0.05, materials: pigeonMat });
      m.scale.setScalar(1.35);
      m.position.set(x, 0, z); world.add(m);
      return { mesh: m, cx: x, cz: z, phase: i * 1.9 };
    });

    const rallyWave = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.7, 36),
      new THREE.MeshBasicMaterial({
        color: "#e09f32", side: THREE.DoubleSide, transparent: true, opacity: 0,
        polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      })
    );
    rallyWave.rotation.x = -Math.PI / 2; rallyWave.position.y = 0.15;
    world.add(rallyWave);
    let rallyWaveTimer = 0;

    // Golden directional arrow disc under a doll while user holds & turns them!
    const turnGuide = new THREE.Group();
    const turnRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.52, 28),
      new THREE.MeshBasicMaterial({
        color: "#e09a32", side: THREE.DoubleSide, transparent: true, opacity: 0.85,
        polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
      })
    );
    turnRing.rotation.x = -Math.PI / 2;
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, 2.35); arrowShape.lineTo(0.55, 1.52); arrowShape.lineTo(-0.55, 1.52); arrowShape.closePath();
    const turnArrow = new THREE.Mesh(
      new THREE.ShapeGeometry(arrowShape),
      new THREE.MeshBasicMaterial({
        color: "#d96b38", side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
      })
    );
    turnArrow.rotation.x = Math.PI / 2; // +Y shape maps to +Z world forward (doll facing direction!)
    turnGuide.add(turnRing, turnArrow);
    turnGuide.visible = false;
    world.add(turnGuide);

    // Zero-extra-draw-call zone-based roaming AI for paper animals
    const ANIMAL_TYPES = new Set(["cat", "dog", "rabbit", "fox", "sheep", "deer"]);
    const roamingAnimals = [];
    const pickAnimalTarget = (a) => {
      const pickClear = (x0, x1, z0, z1) => {
        for (let k = 0; k < 14; k++) {
          const tx = x0 + Math.random() * (x1 - x0);
          const tz = z0 + Math.random() * (z1 - z0);
          if (isPointClear(tx, tz, 0.45)) return { tx, tz };
        }
        return { tx: a.rec.group.position.x, tz: a.rec.group.position.z };
      };
      if (a.type === "dog" || a.type === "cat") {
        // Dogs & cats roam playfully all around the plaza
        return pickClear(-22, 22, -13, 21);
      }
      if (a.type === "fox") {
        // Foxes patrol the north railway forest strips (safely clear of train track z = -32.15)
        const westSide = a.homeX < 0;
        return westSide ? pickClear(-46, -10, -37.8, -34.2) : pickClear(16, 46, -37.8, -34.2);
      }
      if (a.type === "sheep" || a.type === "deer") {
        // Sheep & deer stroll leisurely around the farm & windmill meadow
        return pickClear(-50, -23, 10.5, 23.2);
      }
      // Rabbits hop cheerfully around their home spot
      return pickClear(Math.max(-50, a.homeX - 5.0), Math.min(50, a.homeX + 5.0), Math.max(-37.8, a.homeZ - 3.6), Math.min(23.2, a.homeZ + 3.6));
    };
    const registerRoamingAnimal = (rec) => {
      if (!rec || rec.isCoreHidden || !ANIMAL_TYPES.has(rec.type)) return;
      const a = {
        rec,
        type: rec.type,
        homeX: rec.group.position.x,
        homeZ: rec.group.position.z,
        tx: rec.group.position.x,
        tz: rec.group.position.z,
        speed: rec.type === "dog" ? 3.8 : rec.type === "cat" ? 3.0 : rec.type === "fox" ? 2.3 : rec.type === "rabbit" ? 2.2 : rec.type === "deer" ? 1.85 : 1.35,
        hopAmp: rec.type === "rabbit" ? 0.36 : (rec.type === "dog" || rec.type === "cat") ? 0.16 : rec.type === "fox" ? 0.11 : 0.08,
        hopFreq: rec.type === "rabbit" ? 9.5 : (rec.type === "dog" || rec.type === "cat") ? 11.0 : 6.2,
        state: "idle",
        timer: 0.2 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        facing: 1,
        curFacing: 1,
        flipCooldown: 0,
        stuckTimer: 0,
      };
      roamingAnimals.push(a);
    };
    editableProps.forEach((rec) => registerRoamingAnimal(rec));

    // === 5. OBSTACLE COLLISION MAP & WIDELY SCATTERED RESIDENTS ===
    const DOLL_RADIUS = 0.85;
    const BRIDGE_XS = [-22.5, 0.0, 22.6];
    const OBSTACLES = [
      // Landmarks not managed by addEditableProp (dais, railway station, logs, hay bales)
      { x: 0, z: -5.2, r: 4.15, isDais: true },      // Champion Dais (walkable off/on by Champion player!)
      { x: 10.0, z: -39.5, r: 5.0 },   // 1.5x Grand Railway Station (cleanly behind tracks z <= -33.7!)
      { x: -30.5, z: -36.8, r: 1.9 }, { x: -27.8, z: -37.6, r: 1.9 }, { x: 33.5, z: -37.2, r: 1.9 },
      { x: -41, z: 21, r: 1.4 }, { x: -44, z: 23, r: 1.4 }, { x: -52, z: 20, r: 1.4 }, { x: -48, z: 26, r: 1.4 },
    ];
    extraPropObstacles.forEach((o) => OBSTACLES.push(o));
    obstaclesReady = true;

    const RIVER_PTS = [
      [-142, -20], [-104, -23], [-64, -19], [-28, -22], [0, -21], [30, -23], [68, -19], [106, -22], [142, -19],
    ];
    const riverCenterZ = (x) => {
      if (x <= RIVER_PTS[0][0]) return RIVER_PTS[0][1];
      for (let i = 0; i < RIVER_PTS.length - 1; i++) {
        const [x0, z0] = RIVER_PTS[i];
        const [x1, z1] = RIVER_PTS[i + 1];
        if (x <= x1) return z0 + (z1 - z0) * ((x - x0) / (x1 - x0));
      }
      return RIVER_PTS[RIVER_PTS.length - 1][1];
    };
    const RIVER_WATER_HALF_W = 4.15;
    const BRIDGE_SPECS = [
      { x: -22.5, z: -21.8, yaw: 1.86 },
      { x: 0.0,   z: -21.0, yaw: 1.57 },
      { x: 22.6,  z: -22.3, yaw: 1.28 },
    ];
    const getBridgeAt = (x, z) => {
      for (let i = 0; i < BRIDGE_SPECS.length; i++) {
        const b = BRIDGE_SPECS[i];
        const dx = x - b.x, dz = z - b.z;
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
        // Bridge deck spans along local X [-6.1..6.1], width along local Z [-1.52..1.52]
        const lx = dx * c - dz * s;
        const lz = dx * s + dz * c;
        if (Math.abs(lx) <= 6.45 && Math.abs(lz) <= 1.38) return { b, lx, lz };
      }
      return null;
    };
    const isOnBridge = (x, z) => Boolean(getBridgeAt(x, z));
    const isInRiverWater = (x, z) => {
      const rz = riverCenterZ(x);
      return Math.abs(z - rz) < RIVER_WATER_HALF_W && !isOnBridge(x, z);
    };
    const bridgeHeightAt = (x, z) => {
      const hit = getBridgeAt(x, z);
      if (!hit) return 0;
      const t = Math.max(0, Math.min(1, 1 - Math.abs(hit.lx) / 6.1));
      return 0.92 * Math.sin(t * Math.PI * 0.5);
    };
    const clampOutOfRiver = (nx, nz, px, pz) => {
      if (!isInRiverWater(nx, nz)) return { x: nx, z: nz };
      const prevBridge = getBridgeAt(px, pz);
      if (prevBridge) {
        // Project the NEW (nx, nz) onto the bridge axis so walking diagonally glides smoothly along the deck!
        const { b } = prevBridge;
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
        const dx = nx - b.x, dz = nz - b.z;
        const nlx = dx * c - dz * s;
        const nlz = dx * s + dz * c;
        if (Math.abs(nlx) <= 6.55) {
          const clampedLx = Math.max(-6.45, Math.min(6.45, nlx));
          const clampedLz = Math.max(-1.12, Math.min(1.12, nlz));
          return {
            x: b.x + clampedLx * c + clampedLz * s,
            z: b.z - clampedLx * s + clampedLz * c,
          };
        }
      }
      const rz = riverCenterZ(nx);
      return { x: nx, z: pz >= rz ? rz + (RIVER_WATER_HALF_W + 0.15) : rz - (RIVER_WATER_HALF_W + 0.15) };
    };
    const isPointClear = (x, z, pad = 0.25, skipDais = false) => {
      if (x < -58 || x > 58 || z < -44 || z > 38) return false;
      if (isInRiverWater(x, z)) return false;
      if (z > -33.4 && z < -28.6) return false; // never stand/target on active train tracks
      for (let i = 0; i < OBSTACLES.length; i++) {
        const o = OBSTACLES[i];
        if (skipDais && o.isDais) continue;
        if (Math.hypot(x - o.x, z - o.z) < o.r + DOLL_RADIUS + pad) return false;
      }
      return true;
    };

    const ZONE_BOUNDS = {
      dais:       { cx: 0, cz: -5.2, rx: 1.5, rz: 1.2 },
      plaza:      { cx: 0, cz: 4.0, rx: 12.0, rz: 7.5 },
      bookshop:   { cx: -28.0, cz: -2.0, rx: 8.0, rz: 6.5 },
      bakery:     { cx: -38.0, cz: 7.0, rx: 8.5, rz: 6.0 },
      tower:      { cx: 24.0, cz: -6.0, rx: 8.5, rz: 6.5 },
      postoffice: { cx: 38.0, cz: 3.0, rx: 9.0, rz: 6.5 },
      market:     { cx: -18.0, cz: 12.0, rx: 9.0, rz: 6.5 },
      fountain:   { cx: 14.0, cz: 12.5, rx: 9.0, rz: 6.5 },
      farm:       { cx: -43.0, cz: 18.0, rx: 7.5, rz: 6.0 },
      windmill:   { cx: -31.0, cz: 19.5, rx: 8.0, rz: 5.0 },
      gazebo:     { cx: 35.0, cz: 16.5, rx: 11.0, rz: 6.5 },
      southlane:  { cx: 0.0, cz: 20.0, rx: 22.0, rz: 4.0 },
      river:      { cx: -24.0, cz: -15.5, rx: 18.0, rz: 2.2 },
      bridge:     { cx: 24.0, cz: -15.5, rx: 18.0, rz: 2.2 },
      station:    { cx: 8.0, cz: -26.2, rx: 22.0, rz: 2.0 },
      forest:     { cx: -34.0, cz: -35.8, rx: 14.0, rz: 2.6 },
      eastforest: { cx: 34.0, cz: -35.8, rx: 14.0, rz: 2.6 },
    };
    const OUTER_DISTRICT_KEYS = [
      "farm", "eastforest", "gazebo", "forest", "windmill", "postoffice",
      "bakery", "station", "southlane", "river", "bridge", "bookshop", "tower", "market", "fountain",
    ];

    const findClearNear = (bx, bz, maxRad = 8) => {
      if (isPointClear(bx, bz, 0.2)) return new THREE.Vector3(bx, 0, bz);
      for (let rad = 1.4; rad <= maxRad; rad += 1.4) {
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          const tx = Math.max(-50, Math.min(50, bx + Math.cos(a) * rad));
          const tz = Math.max(-38.2, Math.min(24.0, bz + Math.sin(a) * rad));
          if (isPointClear(tx, tz, 0.2)) return new THREE.Vector3(tx, 0, tz);
        }
      }
      return null;
    };

    const pickWorkWaypoint = (doll, spreadSlot = -1) => {
      if (doll.item.isChampion) {
        const a = Math.random() * Math.PI * 2, rad = Math.random() * 1.5;
        return new THREE.Vector3(Math.cos(a) * rad, 1.0, -5.2 + Math.sin(a) * rad * 0.85);
      }
      if (spreadSlot >= 0) {
        // Widely scattered across the ENTIRE valley (far west farm/windmill, north forest/station, far east gazebo/post office, south meadows) so exploring requires panning!
        const valleySpots = [
          [-44.5, 19.5],  // Far west wheat farm barn
          [38.5, 16.5],   // Far east sakura tea gazebo
          [-34.0, -35.5], // Far northwest lumber pine forest
          [36.5, -35.5],  // Far northeast pine grove
          [-33.5, 10.5],  // West bakery lane
          [40.5, 4.0],    // Far east post office plaza
          [-41.0, -15.5], // Far west riverbank
          [34.0, -15.5],  // Far east river bridge bank
          [14.5, -26.2],  // North railway station platform
          [-16.0, -26.2], // North west riverside track path
          [-27.5, 20.5],  // South-west windmill hill
          [24.5, 21.0],   // South-east picnic lawn
          [-46.0, 2.0],   // Far west orchard meadow
          [45.5, -6.5],   // Far east observatory trail
          [-26.5, -3.5],  // Honey bookshop courtyard
          [27.5, -6.0],   // Guild tower promenade
          [-6.0, 21.5],   // Far south meadow path
          [11.0, 21.5],   // Far south fountain lane
          [-21.5, -35.5], // North-center pine woods
          [21.5, -35.5],  // North-east railway woods
          [-39.5, -6.0],  // West hillside meadow
          [43.5, 13.5],   // Far east blossom lawn
          [-13.5, 14.5],  // Market outer edge
          [18.5, 11.5],   // Fountain outer edge
          [-37.0, 22.0],  // Outer farm hay field
          [31.0, -26.2],  // East station trail
          [-4.5, -15.5],  // Central north riverbank
          [4.5, 14.5],    // South plaza promenade
        ];
        const s = valleySpots[spreadSlot % valleySpots.length];
        const pt = findClearNear(s[0], s[1], 10);
        if (pt) return pt;
      }
      const homeKey = doll.homeZone || OUTER_DISTRICT_KEYS[(doll.seed + doll.idx) % OUTER_DISTRICT_KEYS.length];
      const zPool = [homeKey, homeKey, ...(doll.occ.zones || []).filter((z) => z !== "plaza")];
      const zb = ZONE_BOUNDS[zPool[Math.floor(Math.random() * zPool.length)]] || ZONE_BOUNDS[homeKey] || ZONE_BOUNDS.farm;
      for (let attempt = 0; attempt < 28; attempt++) {
        const tx = Math.max(-50, Math.min(50, zb.cx + (Math.random() - 0.5) * 2 * zb.rx));
        const tz = Math.max(-38.2, Math.min(24.0, zb.cz + (Math.random() - 0.5) * 2 * zb.rz));
        if (isPointClear(tx, tz, 0.25)) return new THREE.Vector3(tx, 0, tz);
      }
      return findClearNear(zb.cx, zb.cz, 14) || new THREE.Vector3(doll.root.position.x, 0, doll.root.position.z);
    };

    const sharedCache = {
      maxAniso: customAniso,
      skipPostAlphaTag: Boolean(autoSmoothMode || customPostEnabled === false),
      dollCastShadow: perfTier === "high",
    };
    const rebuildDollMaterialsForMode = (writePostAlpha) => {
      const nextSkip = !writePostAlpha;
      if (sharedCache.skipPostAlphaTag === nextSkip && sharedCache.mats) {
        const anyMismatch = Object.values(sharedCache.mats).some((m) => Boolean(m?.userData?.writePostAlpha) !== Boolean(writePostAlpha));
        if (!anyMismatch) return;
      }
      sharedCache.skipPostAlphaTag = nextSkip;
      const mats = sharedCache.mats;
      if (!mats) return;
      Object.values(mats).forEach((mat) => {
        if (!mat || !mat.isMeshBasicMaterial) return;
        mat.userData.writePostAlpha = Boolean(writePostAlpha);
        mat.onBeforeCompile = (shader) => {
          const mapStep = writePostAlpha
            ? `#ifdef USE_MAP
                vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.5 );
                diffuseColor *= sampledDiffuseColor;
              #endif`
            : `#include <map_fragment>`;
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <map_fragment>",
            `${mapStep}
            vec3 _wc = clamp( diffuseColor.rgb, 0.0, 1.0 );
            float _wl = dot( _wc, vec3( 0.2126, 0.7152, 0.0722 ) );
            _wc = clamp( mix( vec3( _wl ), _wc, 1.28 ), 0.0, 1.0 );
            _wc = _wc * mix( vec3( 1.0 ), _wc, 0.22 ) * 0.70;
            diffuseColor.rgb = _wc;`
          );
          if (writePostAlpha) {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <dithering_fragment>",
              `#include <dithering_fragment>
              gl_FragColor.a = 0.25;`
            );
          }
        };
        mat.customProgramCacheKey = () => writePostAlpha
          ? "papercraft-doll-unlit-sharp-v6"
          : "papercraft-doll-unlit-vivid-v3";
        mat.needsUpdate = true;
      });
    };
    const maxDolls = Math.min(items.length, 28);
    const dolls = [];
    const pickables = [];

    for (let i = 0; i < maxDolls; i++) {
      const item = items[i];
      const doll = createDieCutPaperDoll(THREE, P2, P3, paper, item, i, sharedCache, wcAtlases);
      const r = P2.rng(doll.seed ^ 0x9e3779b9);

      if (item.isChampion) {
        doll.root.position.set(0, 1.0, -5.2);
        doll.target = new THREE.Vector3(0, 1.0, -5.2);
        doll.state = "work"; doll.stateTimer = 3.0;
        doll.workFacing = 0; doll.facing = 0; doll.walkSpeed = 1.5;
      } else {
        doll.homeZone = OUTER_DISTRICT_KEYS[(i - 1) % OUTER_DISTRICT_KEYS.length];
        const initPos = pickWorkWaypoint(doll, i - 1);
        doll.root.position.copy(initPos);
        doll.target = pickWorkWaypoint(doll);
        if (i >= 4 && i % 4 === 2) {
          doll.state = "slack"; doll.isSlacking = true; doll.stateTimer = 5.5 + r() * 4.5;
          if (doll.jobProp) doll.jobProp.visible = false;
        } else {
          doll.state = i % 3 === 0 ? "walk" : "work";
          doll.stateTimer = 2.6 + r() * 3.6;
        }
        doll.workFacing = (r() - 0.5) * 0.55;
        doll.facing = doll.workFacing;
        doll.walkSpeed = 2.8 + r() * 1.1;
      }
      doll.root.rotation.y = doll.facing;
      doll.walkPhase = r() * Math.PI * 2;
      doll.hopBoost = 0;
      world.add(doll.root);
      dolls.push(doll);
      doll.root.traverse((o) => { if (o.isMesh && !o.userData.isDecor) { o.userData.dollIndex = i; pickables.push(o); } });

      const wrap = document.createElement("div");
      wrap.className = `plaza-label-wrap${item.isChampion ? " is-champion" : ""}${item.isMe ? " is-me" : ""}`;
      const heartsEl = document.createElement("div");
      heartsEl.className = "plaza-cuddle-hearts";
      heartsEl.setAttribute("aria-hidden", "true");
      heartsEl.innerHTML = "<span>💕</span><span>✨</span><span>💖</span>";
      const bubble = document.createElement("div");
      bubble.className = "plaza-bubble hidden";
      const lbl = document.createElement("button");
      lbl.type = "button";
      lbl.className = `plaza-label${item.isChampion ? " is-champion" : ""}${item.isMe ? " is-me" : ""}`;
      lbl.dataset.dollIdx = String(i);
      if (item.isChampion) {
        lbl.innerHTML = `<span class="pl-crown-pill"><span class="pl-crown-ico" aria-hidden="true">👑</span><span>${escHtml(item.nobilityTitle || "王者")}</span></span><span class="pl-name">${escHtml(item.label)}</span>`;
      } else {
        lbl.innerHTML = `<span class="pl-rank-tag" style="background:${item.badgeBg}; border-color:${item.badgeBorder}; color:${item.badgeColor};">${escHtml(item.nobilityTitle || "平民")}</span><span class="pl-name">${escHtml(item.label)}</span>`;
      }
      wrap.appendChild(heartsEl); wrap.appendChild(bubble); wrap.appendChild(lbl);
      if (isGameMode && !item.isMe) {
        wrap.style.opacity = "0";
        wrap.style.pointerEvents = "none";
      }
      labelsLayer.appendChild(wrap);
      doll.wrapEl = wrap; doll.bubbleEl = bubble; doll.labelEl = lbl;
      if (isGameMode && !item.isMe) doll._lastVis = false;
    }

    const clearTheaterBubbles = (exceptDoll = null) => {
      dolls.forEach((d) => {
        if (d === exceptDoll) return;
        d.bubbleTimer = 0;
        if (d.bubbleEl) d.bubbleEl.classList.add("hidden");
      });
    };
    const showSpeechBubble = (doll, text, durationSec = 3.8, isUrgent = false, isCuddle = false) => {
      if (!doll?.bubbleEl) return;
      if (theaterEvent || godzillaEvent) {
        clearTheaterBubbles(doll);
        if (godzillaEvent?.gzWrapEl) godzillaEvent.gzWrapEl.style.display = "none";
      }
      doll.bubbleEl.textContent = text;
      doll.bubbleEl.classList.toggle("is-urgent", Boolean(isUrgent));
      doll.bubbleEl.classList.toggle("is-cuddle", Boolean(isCuddle));
      doll.bubbleEl.classList.remove("hidden");
      doll.bubbleTimer = durationSec;
    };

    // === 6. REAL-TIME DAY-NIGHT ENGINE (Defaults to user's real local clock, with manual preview modes!) ===
    const getRealHour = () => {
      const n = new Date();
      return n.getHours() + n.getMinutes() / 60 + n.getSeconds() / 3600;
    };
    const TIME_MODES = [
      { id: "realtime", label: "即時" },
      { id: "morning",  label: "清晨", hour: 7.5 },
      { id: "day",      label: "晴晝", hour: 11.2 },
      { id: "sunset",   label: "黃昏", hour: 17.6 },
      { id: "night",    label: "星夜", hour: 22.4 },
      { id: "auto",     label: "縮時日夜" },
    ];
    let timeModeIdx = 0;
    let simHour = getRealHour();

    const cSky = new THREE.Color(), cKey = new THREE.Color(), cLeak = new THREE.Color(), cHaze = new THREE.Color();
    const skyDawn = new THREE.Color("#f5d7c4");
    const skyDay = new THREE.Color("#cfe4f0");
    const skySunset = new THREE.Color("#efb493");
    const skyNight = new THREE.Color("#2c3a5e");

    const keyDawn = new THREE.Color("#ffdcb8");
    const keyDay = new THREE.Color("#ffefd6");
    const keySunset = new THREE.Color("#ffaa72");
    const keyNight = new THREE.Color("#9ab6e6");

    const leakDay = new THREE.Color("#a6867a");
    const leakSunset = new THREE.Color("#b56c52");
    const leakNight = new THREE.Color("#2b3b66");

    const hazeDay = new THREE.Color("#edf0e8");
    const hazeSunset = new THREE.Color("#f0ccb4");
    const hazeNight = new THREE.Color("#324268");

      const lightDist = 78;
      let curShadowYaw = 0.72, curShadowLen = 1.05;
      const updateDynamicSunShadows = (hVal, nightAmtVal, sunsetAmtVal) => {
        const isDay = hVal >= 6.0 && hVal < 18.0;
        let lx, ly, lz;
        if (isDay) {
          const a = ((hVal - 6.0) / 12.0) * Math.PI; // 0 = East (-X), PI/2 = Noon, PI = West (+X)
          lx = -Math.cos(a) * 0.96;
          ly = Math.max(0.32, Math.sin(a) * 1.18);
          lz = 0.42;
          curShadowLen = 0.68 + (1 - Math.max(0, Math.sin(a))) * 1.55;
        } else {
          const ma = ((hVal - 18.0) / 12.0) * Math.PI;
          lx = -Math.cos(ma) * 0.88;
          ly = Math.max(0.38, Math.sin(ma) * 1.08);
          lz = 0.46;
          curShadowLen = 0.82 + (1 - Math.max(0, Math.sin(ma))) * 1.18;
        }
        // Cast shadow extends along local -Z -> rotating by atan2(lx, lz) points world (-sin, -cos) = (-lx, -lz), AWAY from sun/moon!
        curShadowYaw = Math.atan2(lx, lz);
        // Also sweep the real 3D directional key light so building/tree shadows rotate in sync!
        const dirLen = Math.hypot(lx, ly, lz) || 1;
        lights.key.position.set(
          lights.key.target.position.x + (lx / dirLen) * lightDist,
          lights.key.target.position.y + (ly / dirLen) * lightDist,
          lights.key.target.position.z + (lz / dirLen) * lightDist
        );
        if (sharedCache.dollShadowMat) {
          const shCol = nightAmtVal > 0.5 ? "#1c2645" : (sunsetAmtVal > 0.35 ? "#633b2a" : "#4f382b");
          sharedCache.dollShadowMat.color.set(shCol);
          sharedCache.dollShadowMat.opacity = nightAmtVal > 0.5 ? 0.32 : (0.45 + sunsetAmtVal * 0.06);
          if (sharedCache.dollContactMat) {
            sharedCache.dollContactMat.color.set(nightAmtVal > 0.5 ? "#161e38" : "#3b291f");
            sharedCache.dollContactMat.opacity = nightAmtVal > 0.5 ? 0.30 : 0.42;
          }
        }
      };

    const THEATER_CATALOG = isGameMode
      ? [
          { id: "principal", label: "👩‍🏫 校長巡堂（突擊抽考！）" },
          { id: "godzilla", label: "🦖 吉古拉亂入（哥吉拉的弟弟）" },
        ]
      : [
          { id: "principal", label: "👩‍🏫 校長巡堂（突擊抽考！）" },
          { id: "godzilla", label: "🦖 吉古拉亂入（哥吉拉的弟弟）" },
          { id: "typhoon", label: "🌪️ 自然｜颱風與中央山脈" },
          { id: "pythagoras", label: "📐 數學｜畢氏輔助線對決" },
          { id: "emptycity", label: "📜 國文｜空城計退錯別字" },
          { id: "supplydemand", label: "🍔 社會｜雞排供需之亂" },
          { id: "grammar", label: "🔤 英語｜文法糾察隊臨檢" },
          { id: "earthquake", label: "🌋 自然社｜板塊造山與防震" },
        ];
    let godzillaEvent = null;
    let theaterEvent = null;
    let principalEvent = null;
    let nextTheaterIdx = Math.floor(Math.random() * THEATER_CATALOG.length);
    let nextGodzillaAt = performance.now() * 0.001 + 480 + Math.random() * 240;
    let lastCountdownSec = -1;
    const isPlazaAdmin = Boolean(opts.isAdmin || opts.isPlazaAdmin || opts.currentRole === "admin");
    const timePopoverEl = timeBtn ? document.createElement("div") : null;
    if (timePopoverEl) {
      timePopoverEl.className = `plaza-time-popover hidden${isPlazaAdmin ? " is-admin" : ""}`;
      timePopoverEl.setAttribute("role", "tooltip");
      document.body.appendChild(timePopoverEl);
    }
    const positionTimePopover = () => {
      if (!timeBtn || !timePopoverEl || timePopoverEl.classList.contains("hidden")) return;
      const rect = timeBtn.getBoundingClientRect();
      const pw = timePopoverEl.offsetWidth || 236;
      const left = Math.max(10, Math.min(window.innerWidth - pw - 10, rect.left + rect.width / 2 - pw / 2));
      const top = Math.min(window.innerHeight - 135, rect.bottom + 8);
      timePopoverEl.style.left = `${Math.round(left)}px`;
      timePopoverEl.style.top = `${Math.round(top)}px`;
    };
    function syncTimeCountdownTitle(forceRebuild = false) {
      if (theaterSfxBtn) {
        theaterSfxBtn.style.display = (godzillaEvent || theaterEvent || principalEvent) ? "" : "none";
      }
      if (!timeBtn) return;
      const base = timeBtn.dataset.baseTitle || "點擊切換日夜時段";
      if (timeBtn.hasAttribute("title")) timeBtn.removeAttribute("title");
      if (!timePopoverEl) return;
      const remSec = Math.max(0, Math.ceil(nextGodzillaAt - performance.now() * 0.001));
      const m = Math.floor(remSec / 60);
      const s = remSec % 60;
      const txt = m > 0 ? `${m} 分 ${String(s).padStart(2, "0")} 秒` : `${s} 秒`;
      // Fast-path: update countdown span in place without breaking admin button clicks
      const cdEl = !forceRebuild && timePopoverEl.querySelector(".ptp-cd");
      if (cdEl && !godzillaEvent && !theaterEvent && !principalEvent) {
        cdEl.textContent = `⏳ ${txt}`;
        return;
      }
      if (principalEvent) {
        timePopoverEl.innerHTML = `
          <div class="ptp-head">🎭 小鎮隨機劇場</div>
          <div class="ptp-show is-live">👩‍🏫 女校長巡堂・全員裝認真中！</div>
          <div class="ptp-sub">${escHtml(base)}</div>
        `;
      } else if (godzillaEvent) {
        timePopoverEl.innerHTML = `
          <div class="ptp-head">🎭 小鎮隨機劇場</div>
          <div class="ptp-show is-live">🦖 吉古拉（哥吉拉的弟弟）亂入・熱映中！</div>
          <div class="ptp-sub">${escHtml(base)}</div>
        `;
      } else if (theaterEvent) {
        const meta = THEATER_CATALOG.find((c) => c.id === theaterEvent.id);
        timePopoverEl.innerHTML = `
          <div class="ptp-head">🎭 小鎮隨機劇場</div>
          <div class="ptp-show is-live">${meta ? escHtml(meta.label) : "小鎮劇場"}・熱映中！</div>
          <div class="ptp-sub">${escHtml(base)}</div>
        `;
      } else {
        const nextMeta = THEATER_CATALOG[nextTheaterIdx] || THEATER_CATALOG[0];
        const adminRow = isPlazaAdmin
          ? `<div class="ptp-admin-row"><button type="button" class="ptp-play-btn" data-ptp-play>🎬 立即演出</button><button type="button" class="ptp-next-btn" data-ptp-next title="換一場">🔀</button></div>`
          : "";
        timePopoverEl.innerHTML = `
          <div class="ptp-head">🎭 下一場隨機劇場 <span class="ptp-cd">⏳ ${txt}</span></div>
          <div class="ptp-show">${escHtml(nextMeta.label)}</div>
          ${adminRow}
          <div class="ptp-sub">${escHtml(base)}</div>
        `;
      }
      positionTimePopover();
    }

    const applyTimeOfDay = (hourOrMode) => {
      let hour = hourOrMode;
      if (typeof hourOrMode === "string") {
        const key = hourOrMode.trim().toLowerCase();
        const foundIdx = TIME_MODES.findIndex((m) => m.id === key);
        if (foundIdx >= 0) {
          timeModeIdx = foundIdx;
          const tm = TIME_MODES[foundIdx];
          hour = tm.id === "realtime" ? getRealHour() : (tm.hour ?? simHour);
        } else {
          const parsed = Number(key);
          hour = Number.isFinite(parsed) ? parsed : simHour;
        }
        simHour = hour;
        shadowForceDirty = true;
      }
      if (!Number.isFinite(Number(hour))) return;
      const h = ((Number(hour) % 24) + 24) % 24;
      // Sun angle: rises at 6:00 (0), peaks at 12:00 (PI/2), sets at 18:00 (PI)
      const sunAng = ((h - 6) / 12) * Math.PI;
      const sunUp = Math.sin(sunAng);
      sunOrb.visible = sunUp > -0.08;
      sunOrb.position.set(-Math.cos(sunAng) * 64, Math.max(6, sunUp * 22.0 + 11.0), -110);
      sunOrb.lookAt(camera.position);

      // Moon angle: rises at 18:00, peaks at 00:00, sets at 06:00
      const moonAng = ((h - 18) / 12) * Math.PI;
      const moonUp = Math.sin(moonAng);
      moonOrb.visible = moonUp > -0.08;
      moonOrb.position.set(-Math.cos(moonAng) * 62, Math.max(6, moonUp * 21.0 + 11.0), -110);
      moonOrb.lookAt(camera.position);

      // Smoothly blend sky, key light, shadow leak, haze, stars & glowing windows!
      let nightAmt = 0, sunsetAmt = 0;
      if (h >= 5.5 && h < 8.5) {
        const t = (h - 5.5) / 3.0;
        cSky.copy(skyNight).lerp(skyDawn, Math.min(1, t * 1.6)).lerp(skyDay, Math.max(0, t * 1.4 - 0.4));
        cKey.copy(keyNight).lerp(keyDawn, Math.min(1, t * 1.5)).lerp(keyDay, Math.max(0, t - 0.4));
        cLeak.copy(leakNight).lerp(leakDay, t);
        cHaze.copy(hazeNight).lerp(hazeDay, t);
        nightAmt = Math.max(0, 1 - t * 1.35);
      } else if (h >= 8.5 && h < 16.0) {
        cSky.copy(skyDay); cKey.copy(keyDay); cLeak.copy(leakDay); cHaze.copy(hazeDay);
        nightAmt = 0;
      } else if (h >= 16.0 && h < 19.5) {
        const t = (h - 16.0) / 3.5;
        if (t < 0.52) {
          const u = t / 0.52;
          cSky.copy(skyDay).lerp(skySunset, u);
          cKey.copy(keyDay).lerp(keySunset, u);
          cLeak.copy(leakDay).lerp(leakSunset, u);
          cHaze.copy(hazeDay).lerp(hazeSunset, u);
          sunsetAmt = u; nightAmt = u * 0.25;
        } else {
          const u = (t - 0.52) / 0.48;
          cSky.copy(skySunset).lerp(skyNight, u);
          cKey.copy(keySunset).lerp(keyNight, u);
          cLeak.copy(leakSunset).lerp(leakNight, u);
          cHaze.copy(hazeSunset).lerp(hazeNight, u);
          sunsetAmt = 1 - u; nightAmt = 0.25 + u * 0.75;
        }
      } else {
        cSky.copy(skyNight); cKey.copy(keyNight); cLeak.copy(leakNight); cHaze.copy(hazeNight);
        nightAmt = 1;
      }

      if (districtSkyOverride) {
        const dSkyCol = new THREE.Color(districtSkyOverride);
        // 在知識分鎮內保留日夜色溫變化，白天顯示各鎮專屬天空色，黃昏／夜晚柔和過渡
        cSky.copy(dSkyCol).lerp(skySunset, sunsetAmt * 0.65).lerp(skyNight, nightAmt * 0.72);
      }
      scene.background.copy(cSky);
      currentNightAmt = nightAmt;
      const lightNight = nightAmt;
      lights.key.color.copy(cKey);
      lights.key.intensity = 2.75 * (1 - lightNight * 0.78) + sunsetAmt * 0.25;
      lights.fill.intensity = 0.95 * (1 - lightNight * 0.78);
      lights.sky.intensity = 0.52 * (1 - lightNight * 0.74);
      updateDynamicSunShadows(h, nightAmt, sunsetAmt);
      shadowForceDirty = true;
      P3.PAPER_LIGHT.leak.value.copy(cLeak);
      P3.PAPER_LIGHT.trans.value = 0.26 * (1 - nightAmt * 0.78);
      starMat.opacity = Math.max(0, (nightAmt - 0.35) / 0.65);
      starGroup.visible = starMat.opacity > 0.01;
      if (typeof notifyNightVisionState === "function") notifyNightVisionState();

      const windowGlow = 0.22 + nightAmt * 1.45 + sunsetAmt * 0.65;
      for (let i = 0; i < glowMeshes.length; i++) glowMeshes[i]?.userData?.setGlow?.(windowGlow);
      district3d?.setNightGlow?.(windowGlow);

      if (typeof post !== "undefined" && post) {
        post.o.haze = `#${cHaze.getHexString()}`;
        post.o.exposure = Math.max(0.45, customExposure - nightAmt * 0.16);
        post.o.edgeLineColor = nightAmt > 0.55 ? "#e9e5da" : "#fffef9";
        post.apply();
      } else if (scene.fog) {
        scene.fog.color.copy(cHaze);
      }

      if (timeBtn) {
        const hh = String(Math.floor(h)).padStart(2, "0");
        const mm = String(Math.floor((h % 1) * 60)).padStart(2, "0");
        const icon = nightAmt > 0.55 ? "🌙" : (sunsetAmt > 0.35 ? "🌇" : (h < 8.5 ? "🌅" : "☀️"));
        const curMode = TIME_MODES[timeModeIdx];
        timeBtn.textContent = curMode.id === "realtime" ? `${icon} ${hh}:${mm}` : `${icon} ${curMode.label}`;
        timeBtn.dataset.baseTitle = `目前 ${hh}:${mm}（${curMode.label}），點擊切換日夜時段`;
        if (typeof syncTimeCountdownTitle === "function") syncTimeCountdownTitle();
        else timeBtn.title = timeBtn.dataset.baseTitle;
      }
    };

    // === 7. SUMMON LOWER RANKS RALLY & MENTOR/PARENT WARD CUDDLE ===
    let activeRally = null;
    let activeWardRally = null;
    const currentRole = opts.currentRole || (myIndex >= 0 ? items[myIndex]?.role : "student") || "student";
    const isParentRole = currentRole === "parent";

    const syncExternalWardBtn = () => {
      if (!wardBtn) return;
      if (activeWardRally) {
        wardBtn.textContent = "✓ 撒嬌結束";
        wardBtn.classList.add("is-dismiss");
        wardBtn.classList.remove("hidden");
        return;
      }
      wardBtn.classList.remove("is-dismiss");
      const cnt = dolls.filter((d) => d.idx !== myIndex && d.item.isMyWard).length;
      const base = isParentRole ? "💕 找兒女" : "🎓 找學生";
      wardBtn.textContent = cnt > 0 ? `${base} (${cnt})` : base;
      wardBtn.classList.remove("hidden");
    };

    const dismissWardRally = (silent = false) => {
      if (!activeWardRally) return;
      activeWardRally = null;
      dolls.forEach((d) => {
        if (d.wrapEl) d.wrapEl.classList.remove("is-cuddling");
        if (d.state === "ward_run" || d.state === "ward_cuddle" || d.state === "ward_caller") {
          d.state = "walk"; d.isSlacking = false;
          d.bodyPivot.rotation.x = 0; d.bodyPivot.rotation.z = 0;
          d.headGroup.rotation.z = 0;
          d.target = pickWorkWaypoint(d);
          d.stateTimer = 2.8 + Math.random() * 3.0;
          d.currentJobText = `${d.occ.name}・${d.occ.tasks[Math.floor(Math.random() * d.occ.tasks.length)]}`;
          if (d.jobProp) d.jobProp.visible = true;
          if (!silent && d.item.isMyWard) {
            showSpeechBubble(d, WARD_DISMISS_LINES[(d.idx + d.seed) % WARD_DISMISS_LINES.length], 2.8, false, true);
          }
        }
      });
      syncExternalWardBtn();
      if (!silent && pinnedIdx >= 0) syncHighlight(pinnedIdx);
    };

    const syncExternalSummonBtn = () => {
      if (!summonBtn) return;
      if (activeRally) {
        summonBtn.textContent = "✓ 解散";
        summonBtn.classList.add("is-dismiss");
        summonBtn.classList.remove("hidden");
        return;
      }
      summonBtn.classList.remove("is-dismiss");
      let callerIdx = myIndex >= 0 ? myIndex : (dolls.length > 0 ? 0 : -1);
      if (pinnedIdx >= 0 && dolls[pinnedIdx]) {
        const pinLower = dolls.filter((o) => o.idx !== pinnedIdx && o.rankTier > dolls[pinnedIdx].rankTier).length;
        if (pinLower > 0) callerIdx = pinnedIdx;
      }
      if (callerIdx < 0 || !dolls[callerIdx]) {
        summonBtn.classList.add("hidden");
        return;
      }
      const cnt = dolls.filter((o) => o.idx !== callerIdx && o.rankTier > dolls[callerIdx].rankTier).length;
      summonBtn.dataset.targetIdx = String(callerIdx);
      summonBtn.textContent = cnt > 0 ? `📢 下屬集合 (${cnt})` : "📢 下屬集合";
      summonBtn.classList.remove("hidden");
    };

    const dismissRally = (silent = false) => {
      if (!activeRally) return;
      activeRally = null;
      dolls.forEach((d) => {
        if (d.state === "rally_run" || d.state === "rally_salute" || d.state === "rally_caller") {
          d.state = "walk"; d.isSlacking = false;
          d.target = pickWorkWaypoint(d);
          d.stateTimer = 2.8 + Math.random() * 3.0;
          d.currentJobText = `${d.occ.name}・${d.occ.tasks[Math.floor(Math.random() * d.occ.tasks.length)]}`;
          if (d.jobProp) d.jobProp.visible = true;
          if (!silent && Math.random() < 0.4) showSpeechBubble(d, RALLY_DISMISS[Math.floor(Math.random() * RALLY_DISMISS.length)], 2.2);
        }
      });
      syncExternalSummonBtn();
      if (!silent && pinnedIdx >= 0) syncHighlight(pinnedIdx);
    };

    const triggerWardCuddle = (callerIdx) => {
      const caller = dolls[callerIdx];
      if (!caller) return;
      dismissRally(true);
      dismissWardRally(true);

      const wardDolls = dolls.filter((d) => d.idx !== callerIdx && d.item.isMyWard);
      if (wardDolls.length === 0) {
        focusOnDoll(callerIdx);
        const emptyMsg = isParentRole
          ? "還沒綁定兒女帳號喔！快到「督導管理」綁定寶貝吧💕"
          : "還沒綁定學生帳號喔！快到「督導管理」綁定學生吧🎓";
        showSpeechBubble(caller, emptyMsg, 4.4, false, true);
        caller.emoteType = "shy_wiggle"; caller.emoteTimer = 1.6;
        return;
      }

      caller.state = "ward_caller"; caller.isSlacking = false;
      caller.emoteType = "double_wave"; caller.emoteTimer = 1.7;
      if (caller.wrapEl) caller.wrapEl.classList.add("is-cuddling");
      const callPool = isParentRole ? PARENT_CALL_LINES : TEACHER_CALL_LINES;
      showSpeechBubble(caller, callPool[Math.floor(Math.random() * callPool.length)], 5.2, false, true);

      targetFocus.set(caller.root.position.x, 1.8, caller.root.position.z + 1.5);
      targetDist = Math.min(targetDist, 50);

      rallyWave.material.color.setHex(0xe86c92);
      rallyWave.position.set(caller.root.position.x, caller.root.position.y + 0.14, caller.root.position.z);
      rallyWaveTimer = 1.25;

      const anchorX = caller.root.position.x;
      const anchorZ = caller.root.position.z;

      wardDolls.forEach((ward, wIdx) => {
        const ring = Math.floor(wIdx / 5);
        const posInRing = wIdx % 5;
        const countInRing = Math.min(5, wardDolls.length - ring * 5);
        const radius = 2.65 + ring * 2.15;
        const span = Math.min(Math.PI * 1.15, Math.max(0.75, (countInRing - 1) * 0.58));
        const baseAng = 0; // hug closely right in front/side of mentor/parent facing camera!
        const a = countInRing === 1
          ? (anchorX >= 0 ? -0.55 : 0.55)
          : (baseAng - span / 2 + (posInRing / (countInRing - 1)) * span);
        let rx = Math.max(-44, Math.min(44, anchorX + Math.sin(a) * radius));
        let rz = Math.max(-15, Math.min(20, anchorZ + Math.cos(a) * radius));
        if (!isPointClear(rx, rz, 0.1)) {
          for (let tries = 0; tries < 10; tries++) {
            const angTry = a + (tries % 2 ? 1 : -1) * Math.ceil(tries / 2) * 0.28;
            const rTry = radius + Math.floor(tries / 4) * 1.1;
            const tx = Math.max(-44, Math.min(44, anchorX + Math.sin(angTry) * rTry));
            const tz = Math.max(-15, Math.min(20, anchorZ + Math.cos(angTry) * rTry));
            if (isPointClear(tx, tz, 0.1)) { rx = tx; rz = tz; break; }
          }
        }
        ward.state = "ward_run"; ward.isSlacking = false;
        ward.wardTarget = new THREE.Vector3(rx, 0, rz);
        ward.wardCallerIdx = callerIdx;
        ward.cuddleRole = isParentRole ? "parent" : "teacher";
        ward.cuddleQuoteIdx = (wIdx + ward.seed) % (isParentRole ? CHILD_CUDDLE_LINES.length : STUDENT_CUDDLE_LINES.length);
        if (ward.jobProp) ward.jobProp.visible = false;
        ward.hopBoost = 1.0;
        showSpeechBubble(ward, WARD_RUN_LINES[(wIdx + ward.seed) % WARD_RUN_LINES.length], 2.2, false, true);
      });

      activeWardRally = { callerIdx, endTime: performance.now() + 11500 };
      pinnedIdx = callerIdx;
      hoveredIdx = callerIdx;
      syncExternalWardBtn();
      syncHighlight(callerIdx);
    };

    const triggerSummonRally = (callerIdx) => {
      if (activeWorldView !== "plaza") return;
      const caller = dolls[callerIdx];
      if (!caller) return;
      const lowerDolls = dolls.filter((d) => d.idx !== callerIdx && d.rankTier > caller.rankTier);
      if (lowerDolls.length === 0) {
        showSpeechBubble(caller, RANK_SUMMON_LINES[caller.item.nobilityTitle] || RANK_SUMMON_LINES["平民"], 3.6);
        caller.emoteType = "shy_wiggle"; caller.emoteTimer = 1.6;
        return;
      }
      dismissWardRally(true);
      dismissRally(true);

      caller.state = "rally_caller"; caller.isSlacking = false;
      caller.emoteType = "cheer_jump"; caller.emoteTimer = 2.0;
      showSpeechBubble(caller, RANK_SUMMON_LINES[caller.item.nobilityTitle] || "📢 全體放下工作集合！", 4.8, true);

      targetFocus.set(caller.root.position.x, 1.8, caller.root.position.z + 2.0);
      targetDist = Math.min(targetDist, 68);

      rallyWave.material.color.setHex(0xd8a234);
      rallyWave.position.set(caller.root.position.x, caller.root.position.y + 0.14, caller.root.position.z);
      rallyWaveTimer = 1.25;

      const anchorX = caller.item.isChampion ? 0 : caller.root.position.x;
      const anchorZ = caller.item.isChampion ? -0.6 : caller.root.position.z;

      let shownBubbles = 0;
      lowerDolls.forEach((sub, sIdx) => {
        const wasSlacking = sub.isSlacking || sub.state === "slack";
        const ring = Math.floor(sIdx / 6);
        const posInRing = sIdx % 6;
        const countInRing = Math.min(6, lowerDolls.length - ring * 6);
        const radius = (caller.item.isChampion ? 6.0 : 5.0) + ring * 2.9;
        const span = Math.min(Math.PI * 1.28, Math.max(0.7, (countInRing - 1) * 0.46));
        const baseAng = caller.item.isChampion ? 0 : Math.atan2(-anchorX, 3 - anchorZ);
        const a = countInRing === 1 ? baseAng : (baseAng - span / 2 + (posInRing / (countInRing - 1)) * span);
        let rx = Math.max(-44, Math.min(44, anchorX + Math.sin(a) * radius));
        let rz = Math.max(-15, Math.min(20, anchorZ + Math.cos(a) * radius));
        if (!isPointClear(rx, rz, 0.1)) {
          // Nudge rally formation spot cleanly outside any nearby building, stall, or fountain!
          for (let tries = 0; tries < 10; tries++) {
            const angTry = a + (tries % 2 ? 1 : -1) * Math.ceil(tries / 2) * 0.24;
            const rTry = radius + Math.floor(tries / 4) * 1.4;
            const tx = Math.max(-44, Math.min(44, anchorX + Math.sin(angTry) * rTry));
            const tz = Math.max(-15, Math.min(20, anchorZ + Math.cos(angTry) * rTry));
            if (isPointClear(tx, tz, 0.1)) { rx = tx; rz = tz; break; }
          }
        }

        sub.state = "rally_run"; sub.isSlacking = false;
        sub.rallyTarget = new THREE.Vector3(rx, 0, rz);
        sub.rallyCallerIdx = callerIdx;
        if (sub.jobProp) sub.jobProp.visible = false;
        sub.hopBoost = 1.0;

        if (wasSlacking && shownBubbles < 4) {
          showSpeechBubble(sub, CAUGHT_SLACKING_QUOTES[sIdx % CAUGHT_SLACKING_QUOTES.length], 2.5);
          shownBubbles++;
        } else if (shownBubbles < 3 && (sIdx === 0 || sIdx === Math.floor(lowerDolls.length / 2) || sIdx === lowerDolls.length - 1)) {
          showSpeechBubble(sub, RALLY_REPLIES[(sIdx + sub.seed) % RALLY_REPLIES.length], 1.8);
          shownBubbles++;
        }
      });

      activeRally = { callerIdx, endTime: performance.now() + 9500 };
      pinnedIdx = callerIdx;
      hoveredIdx = callerIdx;
      syncExternalSummonBtn();
      syncHighlight(callerIdx);
    };

    // === 8. CAMERA CONTROLS (Fixed Scenic Angle, Wheel/Pinch Zoom, Ground Drag Pan, Press & Hold Doll to Turn!) ===
    const DEFAULT_YAW = 0.0;
    const DEFAULT_PITCH = 0.38;
    const MIN_DIST = 22, MAX_DIST = 140;
    const DEFAULT_DIST = (customPerfCfg && Number.isFinite(Number(customPerfCfg.defaultDist)))
      ? Math.max(32, Math.min(96, Number(customPerfCfg.defaultDist)))
      : (isGameMode ? 50 : MAX_DIST);
    let targetDist = DEFAULT_DIST;
    let curYaw = DEFAULT_YAW, curPitch = DEFAULT_PITCH, curDist = DEFAULT_DIST;
    let tourMode = false, savedTourDist = DEFAULT_DIST;
    let dragMode = null, dragMoved = false, lastPx = 0, lastPy = 0, turningDollIdx = -1;
    const lastShadowFocus = new THREE.Vector3(999, 999, 999);

    const panFocusByScreenDelta = (dx, dy) => {
      const panScale = curDist * 0.00155;
      targetFocus.x = Math.max(-52, Math.min(52, targetFocus.x - dx * panScale));
      targetFocus.z = Math.max(-36, Math.min(26, targetFocus.z - dy * panScale));
    };

    const updateCamera = () => {
      const k = tourMode ? 0.08 : 0.14;
      curDist += (targetDist - curDist) * k;
      focusPoint.lerp(targetFocus, k);
      camera.position.set(
        focusPoint.x,
        focusPoint.y + Math.sin(curPitch) * curDist,
        focusPoint.z + Math.cos(curPitch) * curDist
      );
      camera.lookAt(focusPoint);
      // Only re-snap shadow box when focus actually moves -> ZERO shadow edge shimmering!
      if (focusPoint.distanceToSquared(lastShadowFocus) > 0.0004) {
        lastShadowFocus.copy(focusPoint);
        P3.fitShadow(lights, focusPoint);
        shadowForceDirty = true;
      }
    };

    const rect0 = stageEl.getBoundingClientRect();
    const estContainerW = document.querySelector(".container")?.clientWidth || window.innerWidth || 1024;
    let stageW = Math.max(320, Math.round(rect0.width >= 10 ? rect0.width : Math.min(1160, estContainerW - (isMobile ? 24 : 72))));
    let stageH = Math.max(380, Math.round(rect0.height >= 10 ? rect0.height : (isMobile ? 460 : 580)));
    renderer.setSize(stageW, stageH, false);
    camera.aspect = stageW / stageH;
    camera.updateProjectionMatrix();

    const isHighTier = !isGameMode || perfTier === "high";
    const post = (customPostEnabled === false || (autoSmoothMode && customPostEnabled !== true)) ? null : new P3.PaperPost(renderer, scene, camera, {
      samples: (customPerfCfg && Number.isFinite(Number(customPerfCfg.samples)))
        ? Math.max(0, Math.min(4, Number(customPerfCfg.samples)))
        : (isHighTier && !isMobile ? 4 : 0),
      focusBand: 0.72,
      ramp: 0.32,
      maxBlur: (customPerfCfg && Number.isFinite(Number(customPerfCfg.maxBlur)))
        ? Number(customPerfCfg.maxBlur)
        : (isHighTier ? (isMobile ? 1.4 : 2.2) : 0),
      nearGain: 0.85,
      farGain: 0.55,
      depthWeight: 0.65,
      falloff: isHighTier ? 0.08 : 0.04,
      falloffTint: isHighTier ? 0.04 : 0.02,
      ao: (customPerfCfg && Number.isFinite(Number(customPerfCfg.ao)))
        ? Number(customPerfCfg.ao)
        : (isHighTier && !isMobile ? 0.28 : 0),
      aoRadius: 1.05,
      aoBias: 0.09,
      aoTint: "#7c6054",
      edgeLine: (customPerfCfg && Number.isFinite(Number(customPerfCfg.edgeLine)))
        ? Number(customPerfCfg.edgeLine)
        : (isHighTier ? 0.55 : 0.42),
      edgeLineColor: "#f3e7d2",
      edgeLinePx: 1.5,
      exposure: customExposure,
      tint: [1.02, 0.995, 0.975],
      saturation: isHighTier ? 1.12 : 1.06,
      contrast: isHighTier ? 1.1 : 1.08,
      greenDesat: 0.06,
      shadowTint: "#523a32",
      shadowLift: 0.025,
      haze: "#f2efe6",
      hazeStart: 95,
      hazeEnd: 215,
      hazeAmount: isHighTier ? 0.12 : 0.08,
      vignette: isHighTier ? 0.04 : 0.025,
      vignetteColor: "#3a302a",
      grain: isHighTier ? 0.008 : 0,
      chroma: isHighTier ? 0.25 : 0,
      sharpen: (customPerfCfg && Number.isFinite(Number(customPerfCfg.sharpen)))
        ? Number(customPerfCfg.sharpen)
        : (isHighTier ? 0.32 : (isGameMode ? 0.18 : 0.22)),
      taps: (customPerfCfg && Number.isFinite(Number(customPerfCfg.taps)))
        ? Number(customPerfCfg.taps)
        : (isHighTier ? 5 : (isGameMode ? 3 : 5)),
    });
    postRef = post;
    applySmoothLook();
    if (post) post.focus.copy(focusPoint);
    // 若使用者手動關閉 PaperPost，建構完後要立即把 toneMapping 恢復成 ACES（避免變白！）
    applySmoothLook();
    applyTimeOfDay(simHour);

    let roRaf = 0;
    const resize = () => {
      if (!stageEl.isConnected || disposed) return;
      const rect = stageEl.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const nextW = Math.max(300, Math.round(rect.width));
      const nextH = Math.max(360, Math.round(rect.height));
      if (nextW === stageW && nextH === stageH) return;
      stageW = nextW;
      stageH = nextH;
      renderer.setSize(stageW, stageH, false);
      camera.aspect = stageW / stageH;
      camera.updateProjectionMatrix();
      if (post) post.setSize(stageW, stageH);
      shadowForceDirty = true;
    };
    const ro = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          if (roRaf) return;
          roRaf = requestAnimationFrame(() => {
            roRaf = 0;
            resize();
            if (typeof resumeLoop === "function") resumeLoop();
          });
        })
      : null;
    if (ro) ro.observe(stageEl);

    // === 9. INTERACTION HANDLERS ===
    const EMOTE_POOL = ["spin_joy", "double_wave", "cheer_jump", "salute_bow", "shy_wiggle", "flex_proud"];
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-99, -99);
    let hoveredIdx = -1, pinnedIdx = -1;

    const updateSelectedSummonBtn = () => { syncExternalSummonBtn(); };

    const hideHoverBubbles = (keepIdx = -1) => {
      dolls.forEach((d, idx) => {
        if (idx !== keepIdx && d.isHoverBubble) {
          d.isHoverBubble = false;
          d.bubbleTimer = 0;
          d.bubbleEl.classList.add("hidden");
        }
      });
    };

    const syncHighlight = (activeIdx, anchorRect) => {
      stageEl.classList.toggle("has-focus", activeIdx >= 0);
      dolls.forEach((d, idx) => d.wrapEl.classList.toggle("is-active", idx === activeIdx));
      hideHoverBubbles(activeIdx);
      if (activeIdx >= 0) {
        const d = dolls[activeIdx];
        // Show dialogue bubble ONLY on hover/click (clean name+rank by default!)
        if (d.bubbleTimer <= 0 || d.isHoverBubble) {
          const line = d.isSlacking
            ? SLACK_QUOTES[(d.seed + Math.floor(performance.now() / 4000)) % SLACK_QUOTES.length]
            : (d.occ.quotes || ["一起加油吧！"])[(d.seed + activeIdx) % (d.occ.quotes?.length || 1)];
          d.bubbleEl.textContent = line;
          d.bubbleEl.classList.remove("is-urgent", "hidden");
          d.bubbleTimer = 999; // stays visible while hovered, cleared immediately on leave!
          d.isHoverBubble = true;
        }
        if (typeof opts.onHoverItem === "function") {
          const statusJob = d.isSlacking ? `💤 ${d.occ.name}（正在偷懶摸魚中！）` : d.currentJobText;
          const subordinateCount = dolls.filter((o) => o.idx !== activeIdx && o.rankTier > d.rankTier).length;
          const isRallyCaller = Boolean(activeRally && activeRally.callerIdx === activeIdx);
          // Anchor to wrapEl (includes speech bubble!) so Personal Info Panel NEVER gets covered by dialogue!
          opts.onHoverItem(
            { ...d.item, dollIdx: activeIdx, liveJob: statusJob, subordinateCount, isRallyCaller, isPinned: pinnedIdx === activeIdx },
            d.wrapEl.getBoundingClientRect()
          );
        }
      } else if (typeof opts.onLeaveItem === "function") {
        opts.onLeaveItem();
      }
    };

    const triggerClickInteract = (idx, anchorRect) => {
      const d = dolls[idx];
      if (!d) return;
      pinnedIdx = idx; hoveredIdx = idx;
      d.isHoverBubble = false;
      if (d.isSlacking) {
        d.isSlacking = false; d.state = "work"; d.stateTimer = 3.5;
        if (d.jobProp) d.jobProp.visible = true;
        d.emoteType = "cheer_jump"; d.emoteTimer = 1.8;
        showSpeechBubble(d, "啊！被發現偷懶了！我馬上回去工作！💦", 3.8);
      } else {
        d.emoteType = EMOTE_POOL[Math.floor(Math.random() * EMOTE_POOL.length)];
        d.emoteTimer = 1.95;
        const qList = d.occ.quotes || ["一起加油吧！"];
        showSpeechBubble(d, qList[Math.floor(Math.random() * qList.length)], 3.8);
      }
      d.hopBoost = 1.0;
      updateSelectedSummonBtn(idx);
      syncHighlight(idx, anchorRect || d.labelEl.getBoundingClientRect());
    };

    const focusOnDoll = (idx) => {
      const d = dolls[idx];
      if (!d) return;
      if (isGameMode && idx !== myIndex) gameCameraFollow = false;
      else if (isGameMode && idx === myIndex) gameCameraFollow = true;
      targetFocus.set(d.root.position.x, 1.8, d.root.position.z);
      targetDist = 36;
      pinnedIdx = idx; hoveredIdx = idx;
      d.isHoverBubble = false;
      d.emoteType = "spin_joy"; d.emoteTimer = 2.0; d.isSlacking = false;
      if (d.jobProp) d.jobProp.visible = true;
      const xpNum = Number(d.item?.xp || 0).toLocaleString();
      const coinsNum = Number(d.item?.coins ?? 0).toLocaleString();
      const titleTxt = d.item?.nobilityTitle || "平民";
      const headLine = d.item?.isChampion
        ? `👑 王者 ${d.item.label}`
        : `✨ 我在這裡！${d.item.label}`;
      const bubbleMsg = `${headLine}\n【${titleTxt}】· ${xpNum} XP · ${coinsNum} 🪙`;
      showSpeechBubble(d, bubbleMsg, 4.0, true);
      rallyWave.position.set(d.root.position.x, d.root.position.y + 0.15, d.root.position.z);
      rallyWaveTimer = 1.1;
      updateSelectedSummonBtn(idx);
      syncHighlight(idx);
    };

    const focusDollByUid = (uid) => {
      if (!uid) return false;
      const idx = dolls.findIndex((dd) => dd.item?.uid === uid);
      if (idx < 0) return false;
      focusOnDoll(idx);
      return true;
    };

    // Live hot-swap of customized Paper-Doll wardrobe right inside the 3D Town Plaza!
    const updateDollAppearance = (idx, newPaperDoll, newOwnedIds = null) => {
      const old = dolls[idx];
      if (!old) return;
      old.item.paperDoll = newPaperDoll ? { ...newPaperDoll } : null;
      if (Array.isArray(newOwnedIds)) old.item.ownedWardrobe = [...newOwnedIds];
      const pos = old.root.position.clone();
      const rotY = old.root.rotation.y;
      const hostParent = old.root.parent || ((activeWorldView !== "plaza" && idx === myIndex && district3d) ? district3d.districtStage : world);
      // Remove old meshes from active parent scene & pickables
      hostParent.remove(old.root);
      for (let k = pickables.length - 1; k >= 0; k--) {
        if (pickables[k].userData.dollIndex === idx) pickables.splice(k, 1);
      }
      const cachedMats = new Set(Object.values(sharedCache.mats || {}));
      const cachedGeos = new Set(Object.values(sharedCache.geos || {}));
      old.root.traverse((obj) => {
        if (obj.geometry && !cachedGeos.has(obj.geometry)) obj.geometry.dispose();
        if (obj.material) {
          const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
          ms.forEach((m) => { if (!cachedMats.has(m)) m.dispose(); });
        }
      });
      const fresh = createDieCutPaperDoll(THREE, P2, P3, paper, old.item, idx, sharedCache, wcAtlases);
      fresh.root.position.copy(pos);
      fresh.root.rotation.y = rotY;
      hostParent.add(fresh.root);
      fresh.root.traverse((o) => { if (o.isMesh && !o.userData.isDecor) { o.userData.dollIndex = idx; pickables.push(o); } });
      Object.assign(old, {
        root: fresh.root, bodyPivot: fresh.bodyPivot, headGroup: fresh.headGroup,
        leftArm: fresh.leftArm, rightArm: fresh.rightArm,
        leftFoot: fresh.leftFoot, rightFoot: fresh.rightFoot,
        capeMesh: fresh.capeMesh, meRing: fresh.meRing, jobProp: fresh.jobProp,
        shadowPivot: fresh.shadowPivot, shadowMesh: fresh.shadowMesh, contactShadow: fresh.contactShadow,
        dollScale: fresh.dollScale, headWorldOffset: fresh.headWorldOffset,
        resolvedConfig: fresh.resolvedConfig, autoPropAtlas: fresh.autoPropAtlas, autoPropCell: fresh.autoPropCell,
      });
      if (activeWorldView === "plaza") focusOnDoll(idx);
      showSpeechBubble(old, "✨ 換上全新水彩紙娃娃造型啦！🎨", 4.2, true);
    };

    const propBoxHelper = new THREE.BoxHelper(new THREE.Object3D(), "#e11d48");
    propBoxHelper.visible = false;
    world.add(propBoxHelper);

    let editMode = false;
    let selectedPropId = "";
    let draggingPropId = "";

    const syncPropBoxFrame = () => {
      const sel = selectedPropId ? editableProps.get(selectedPropId) : null;
      if (sel && editMode) {
        propBoxHelper.setFromObject(sel.group);
        propBoxHelper.visible = true;
      } else {
        propBoxHelper.visible = false;
      }
    };

    const updateEditorUI = () => {
      stageEl.classList.toggle("is-editing", editMode);
      if (editBtn) {
        editBtn.classList.toggle("is-active", editMode);
        editBtn.textContent = editMode ? "✓ 完成佈置" : "🛠️ 佈置場景";
      }
      const sel = selectedPropId ? editableProps.get(selectedPropId) : null;
      if (editorSelText) {
        editorSelText.textContent = sel
          ? `已選：${sel.label}\n可直接拖曳移動、縮放或旋轉`
          : "👆 點兩下物件選取加框\n選中後可拖曳移動／旋轉／刪除";
      }
      if (edScaleDownBtn) edScaleDownBtn.style.display = sel ? "" : "none";
      if (edScaleUpBtn) edScaleUpBtn.style.display = sel ? "" : "none";
      if (edRotateBtn) edRotateBtn.style.display = sel ? "" : "none";
      if (edDeleteBtn) edDeleteBtn.style.display = sel ? "" : "none";
      syncPropBoxFrame();
    };

    const selectProp = (propId) => {
      selectedPropId = propId && editableProps.has(propId) ? propId : "";
      updateEditorUI();
    };

    const movePropTo = (propId, nx, nz, persist = false) => {
      const rec = editableProps.get(propId);
      if (!rec) return;
      const cx = Math.max(-52, Math.min(52, nx));
      const cz = Math.max(-42, Math.min(28, nz));
      rec.x = cx;
      rec.z = cz;
      rec.group.position.set(cx, 0, cz);
      if (rec.obstacle) {
        rec.obstacle.x = cx;
        rec.obstacle.z = cz;
      }
      if (selectedPropId === propId) {
        syncPropBoxFrame();
      }
      if (persist) {
        const scVal = Number((rec.scale || 1).toFixed(2));
        if (rec.isUserAdded) {
          const item = sceneEdits.added.find((a) => a.id === propId);
          if (item) { item.x = Number(cx.toFixed(2)); item.z = Number(cz.toFixed(2)); item.yaw = Number(rec.yaw.toFixed(3)); item.scale = scVal; }
        } else {
          sceneEdits.moved[propId] = { x: Number(cx.toFixed(2)), z: Number(cz.toFixed(2)), yaw: Number(rec.yaw.toFixed(3)), scale: scVal };
        }
        saveSceneEdits();
      }
    };

    const scaleSelectedProp = (delta) => {
      if (!selectedPropId) return;
      const rec = editableProps.get(selectedPropId);
      if (!rec) return;
      const nextScale = Math.max(0.5, Math.min(2.2, Number(((rec.scale || 1) + delta).toFixed(2))));
      if (nextScale === rec.scale) return;
      rec.scale = nextScale;
      rec.node.scale.setScalar((rec.baseScale || 1) * nextScale);
      if (rec.obstacle && rec.obsRadius > 0) rec.obstacle.r = rec.obsRadius * nextScale;
      syncPropBoxFrame();
      movePropTo(selectedPropId, rec.x, rec.z, true);
    };

    const rotateSelectedProp = () => {
      if (!selectedPropId) return;
      const rec = editableProps.get(selectedPropId);
      if (!rec) return;
      const def = PROP_CATALOG[rec.type];
      const mode = def?.rotMode || "card";
      if (mode === "full360") {
        rec.yaw += Math.PI / 4;
      } else {
        const steps = mode === "front" ? [-0.6, -0.3, 0, 0.3, 0.6] : [-0.42, -0.21, 0, 0.21, 0.42];
        let bestIdx = 0;
        let bestD = Infinity;
        steps.forEach((ang, idx) => {
          const d = Math.abs(rec.yaw - ang);
          if (d < bestD) { bestD = d; bestIdx = idx; }
        });
        rec.yaw = steps[(bestIdx + 1) % steps.length];
      }
      rec.group.rotation.y = rec.yaw;
      movePropTo(selectedPropId, rec.x, rec.z, true);
    };

    const deleteSelectedProp = () => {
      if (!selectedPropId) return;
      const rec = editableProps.get(selectedPropId);
      if (!rec) return;
      if (isGameMode && !isPlazaAdmin && !rec.isUserAdded) {
        if (editorSelText) editorSelText.textContent = "🛡️ 核心 NPC 建築與預設景觀不能刪除喔！";
        return;
      }
      world.remove(rec.group);
      for (let i = propPickables.length - 1; i >= 0; i--) {
        if (propPickables[i].userData.propId === selectedPropId) propPickables.splice(i, 1);
      }
      if (rec.obstacle) {
        const oi = OBSTACLES.indexOf(rec.obstacle);
        if (oi >= 0) OBSTACLES.splice(oi, 1);
      }
      editableProps.delete(selectedPropId);
      if (rec.isUserAdded) {
        sceneEdits.added = sceneEdits.added.filter((a) => a.id !== selectedPropId);
      } else {
        sceneEdits.added = sceneEdits.added.filter((a) => a.id !== selectedPropId);
        delete sceneEdits.moved[selectedPropId];
        if (!sceneEdits.deleted.includes(selectedPropId)) sceneEdits.deleted.push(selectedPropId);
      }
      saveSceneEdits();
      selectedPropId = "";
      updateEditorUI();
      if (typeof renderEditorPalette === "function") renderEditorPalette();
      if (typeof notifyNightVisionState === "function") notifyNightVisionState();
    };

    const addPropFromCatalog = (type, customPos = null) => {
      const def = PROP_CATALOG[type];
      if (!def) return null;
      const id = `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const base = customPos || focusPoint;
      const jitterX = customPos ? 0 : (Math.random() - 0.5) * 3.2;
      const jitterZ = customPos ? 0 : (Math.random() - 0.5) * 3.2;
      const nx = Math.max(-55, Math.min(55, base.x + jitterX));
      const nz = Math.max(-42, Math.min(35, base.z + jitterZ));
      const yaw = (Math.random() - 0.5) * 0.4;
      const rec = addEditableProp(id, type, def.label, def.build(), nx, nz, yaw, 0.02, 0, 0.18, def.obsR, true);
      if (!rec) return null;
      sceneEdits.added.push({ id, type, x: Number(nx.toFixed(2)), z: Number(nz.toFixed(2)), yaw: Number(yaw.toFixed(3)) });
      saveSceneEdits();
      if (editMode) selectProp(id);
      if (typeof renderEditorPalette === "function") renderEditorPalette();
      if (typeof notifyNightVisionState === "function") notifyNightVisionState();
      return rec;
    };

    const hideRentBuildings = Boolean(opts.hideRentBuildingsInEditor);
    const ED_CATS = hideRentBuildings
      ? [
          { key: "plant", label: "🌿 植栽" },
          { key: "prop", label: "🪑 道具與照明" },
          { key: "animal", label: "🐾 動物" },
        ]
      : [
          { key: "building", label: "🏘️ 建築" },
          { key: "plant", label: "🌿 植栽" },
          { key: "prop", label: "🪑 道具" },
          { key: "animal", label: "🐾 動物" },
        ];
    let activeEdCat = hideRentBuildings ? "plant" : "building";

    let previewFullDefault = false;
    const syncPreviewBtn = () => {
      if (!edResetBtn || !isGameMode) return;
      edResetBtn.textContent = previewFullDefault ? "🙈 結束預覽" : "👀 預覽";
      edResetBtn.classList.toggle("is-preview-on", previewFullDefault);
    };
    const setPreviewFullDefault = (on) => {
      previewFullDefault = Boolean(on);
      editableProps.forEach((rec) => {
        if (rec.isCoreHidden) rec.group.visible = previewFullDefault;
      });
      shadowForceDirty = true;
      wake();
      syncPreviewBtn();
      renderEditorPalette();
    };
    let distEdTab = "t1";
    let distArmedBldId = "";
    let distSelectedKey = "";
    let distRelocateFromKey = "";
    let distDraggingKey = "";
    let distSelectedScId = "";
    let distDraggingScId = "";
    const DIST_SCENERY_PALETTE = [
      { kind: "prop", type: "lamp", label: "💡 街燈" },
      { kind: "prop", type: "hangLantern", label: "🏮 吊燈架" },
      { kind: "tree", type: "pine", label: "🌲 松樹" },
      { kind: "tree", type: "sakura", label: "🌸 櫻花樹" },
      { kind: "tree", type: "ginkgo", label: "🍂 銀杏樹" },
      { kind: "tree", type: "matcha", label: "🌳 抹茶樹" },
      { kind: "prop", type: "bushA", label: "🌿 灌木" },
      { kind: "prop", type: "flowerA", label: "🌼 花叢" },
      { kind: "prop", type: "berry", label: "🍓 漿果叢" },
      { kind: "prop", type: "sunflower", label: "🌻 向日葵" },
      { kind: "prop", type: "bench", label: "🪑 長椅" },
      { kind: "prop", type: "fence", label: "🪵 木柵欄" },
      { kind: "prop", type: "planter", label: "🪴 花槽" },
      { kind: "prop", type: "rock", label: "🪨 岩石" },
      { kind: "prop", type: "windmill", label: "🌬️ 風車" },
      { kind: "prop", type: "cabin", label: "🏡 小木屋" },
      { kind: "prop", type: "gazebo", label: "⛩️ 涼亭" },
      { kind: "prop", type: "boat", label: "⛵ 帆船" },
      { kind: "prop", type: "deer", label: "🦌 小鹿" },
      { kind: "prop", type: "sheep", label: "🐑 綿羊" },
      { kind: "prop", type: "rabbit", label: "🐰 小兔" },
      { kind: "prop", type: "fox", label: "🦊 狐狸" },
      { kind: "prop", type: "cat", label: "🐱 貓咪" },
      { kind: "prop", type: "dog", label: "🐶 小狗" },
    ];
    const edTypeFbEl = containerEl.querySelector("#plazaEdTypingFb");
    const setEdFeedback = (msg, isErr = false) => {
      if (!edTypeFbEl) return;
      if (activeWorldView !== "plaza") {
        edTypeFbEl.classList.add("is-dist-status");
        if (msg) {
          edTypeFbEl.textContent = msg;
          edTypeFbEl.classList.toggle("is-err", Boolean(isErr));
        } else {
          edTypeFbEl.classList.remove("is-err");
        }
        return;
      }
      edTypeFbEl.classList.remove("is-dist-status");
      edTypeFbEl.textContent = msg || "";
      edTypeFbEl.classList.toggle("is-err", Boolean(isErr));
    };

    const getDistrictSnap = () => (district3d?.getLastSnapshot?.() || null);
    const getDistrictBldById = (snap, id) => (snap?.district?.buildings || []).find((b) => b.id === id) || null;
    const getDistFootprintSize = (defOrTier) => {
      const t = typeof defOrTier === "number" ? defOrTier : Number(defOrTier?.tier || 1);
      return t >= 3 ? 2 : 1;
    };
    const resolveDistAnchor = (dist, r, c, size = 1) => {
      const mapRows = Array.isArray(dist?.terrainMap) ? dist.terrainMap.length : 0;
      const mapCols = mapRows > 0 && Array.isArray(dist.terrainMap[0]) ? dist.terrainMap[0].length : 0;
      const rows = Math.max(1, Number(dist?.gridRows || mapRows || dist?.gridSize || 6));
      const cols = Math.max(1, Number(dist?.gridCols || mapCols || dist?.gridSize || 9));
      const s = Math.max(1, Math.floor(Number(size || 1)));
      if (s <= 1) return { r, c };
      const off = s >= 3 ? Math.floor((s - 1) / 2) : 0;
      return {
        r: Math.max(0, Math.min(Math.max(0, rows - s), r - off)),
        c: Math.max(0, Math.min(Math.max(0, cols - s), c - off)),
      };
    };
    const isDistCellOccupied = (snap, k) => {
      if (snap?.dState?.placed?.[k]?.buildingId) return true;
      return Boolean(district3d?.getAnchorKeyByTile?.(k));
    };
    const getSelectedEmptyTileInfo = (snap = getDistrictSnap()) => {
      if (activeWorldView === "plaza" || !distSelectedKey || !snap?.district || !snap?.dState) return null;
      const [sr, sc] = distSelectedKey.split(",").map(Number);
      if (!Number.isInteger(sr) || !Number.isInteger(sc)) return null;
      const isUnl = Boolean(snap.dState.unlockedCells?.[distSelectedKey]);
      const isOcc = isDistCellOccupied(snap, distSelectedKey);
      const terr = snap.district.terrainMap?.[sr]?.[sc] || "plain";
      if (!isUnl || isOcc || terr === "river") return null;
      return { r: sr, c: sc, key: distSelectedKey, terr };
    };
    const showPickEmptyTileAlert = (bldName = "") => {
      const target = bldName ? `「${bldName}」` : "建築";
      const msg = [
        `• 方式一：先點 3D 空地 → 再按${target}的「購買」鈕`,
        "• 方式二：直接拖拉建築卡片到 3D 格線上",
      ].join("\n");
      if (typeof window.ttAlert === "function") {
        window.ttAlert(msg, { title: "請先選取空地" });
      } else {
        window.alert(msg);
      }
      setEdFeedback("⚠️ 請先點選已開墾空地，或直接拖拉藍圖建造。", true);
    };

    const refreshDistrictStatusBar = (overrideMsg = "", isErr = false) => {
      if (!edTypeFbEl || activeWorldView === "plaza" || !editMode) return;
      edTypeFbEl.classList.add("is-dist-status");
      if (overrideMsg) {
        edTypeFbEl.textContent = overrideMsg;
        edTypeFbEl.classList.toggle("is-err", Boolean(isErr));
        return;
      }
      edTypeFbEl.classList.remove("is-err");
      const snap = getDistrictSnap();
      if (distRelocateFromKey) {
        edTypeFbEl.textContent = "🚜 點選場景中的綠點空地完成搬遷（或按上方「取消搬遷」）";
        return;
      }
      if (distArmedBldId) {
        const ad = getDistrictBldById(snap, distArmedBldId);
        edTypeFbEl.textContent = `🏗️ 已選「${ad?.name || distArmedBldId}」：點選綠點空地即可建造，或直接拖拉藍圖到 3D 格線`;
        return;
      }
      if (distEdTab === "fog") {
        edTypeFbEl.textContent = "🌫️ 點選場景中亮藍色的迷霧雲團即可開墾擴地";
        return;
      }
      if (distEdTab === "hint") {
        edTypeFbEl.textContent = "🧭 點選上方藍圖，將在 3D 場景點亮金色光柱推薦最佳落點";
        return;
      }
      if (distEdTab === "scenery") {
        edTypeFbEl.textContent = isPlazaAdmin
          ? "🌲 點選或拖曳週遭景物調整位置，編完按「📌 存為全站預設」"
          : "🌲 點選或拖曳外圍裝飾擺在 9×6 格線外側（刪除退 50%・上限 60 件）";
        return;
      }
      if (distSelectedKey && snap?.district && snap?.dState) {
        const [sr, sc] = distSelectedKey.split(",").map(Number);
        if (Number.isInteger(sr) && Number.isInteger(sc)) {
          const isUnl = Boolean(snap.dState.unlockedCells?.[distSelectedKey]);
          const placed = snap.dState.placed?.[distSelectedKey];
          if (!isUnl) {
            edTypeFbEl.textContent = "🌫️ 已選迷霧地塊：查看上方費用，再點一次或按「開墾此格」即可解鎖";
            return;
          }
          if (placed?.buildingId) {
            edTypeFbEl.textContent = "🏠 已選取建築：可直接拖曳搬遷，或按上方升星／旋轉／拆除";
            return;
          }
          const tKey = snap.district.terrainMap?.[sr]?.[sc] || "plain";
          const tMeta = snap.district.terrainMeta?.[tKey] || { name: "肥沃平地", icon: "🌿" };
          const bonus = tKey === "mineral" ? "（稅收+25%）" : (tKey === "coast" ? "（繁榮+20%）" : "");
          const coordTxt = snap.district.districtId === "math_geometry_v1"
            ? `${(["A", "B", "C", "D", "E", "F", "G", "H", "I"][sc] || sc + 1)}${sr + 1}`
            : `(${sr + 1},${sc + 1})`;
          edTypeFbEl.textContent = tKey === "river"
            ? `🌊 ${tMeta.name} ${coordTxt}：無法直接蓋建築，但可供鄰格水力建築使用`
            : `${tMeta.icon} ${tMeta.name}${bonus} ${coordTxt} · 點選上方藍圖立即建造於此空地（也可直接拖拉藍圖）`;
          return;
        }
      }
      edTypeFbEl.textContent = "💡 建造提示：先點空地再點藍圖，或直接把藍圖「拖拉」到 3D 格線即可建造";
    };

    const syncDistrictGuides = () => {
      if (!district3d) return;
      const inDist = activeWorldView !== "plaza";
      district3d.setEditMode(editMode && inDist);
      if (!editMode || !inDist) return;
      const snap = getDistrictSnap();
      if (!snap?.district || !snap?.dState) return;
      const guideMap = {};
      const mapRows = Array.isArray(snap.district.terrainMap) ? snap.district.terrainMap.length : 0;
      const mapCols = mapRows > 0 && Array.isArray(snap.district.terrainMap[0]) ? snap.district.terrainMap[0].length : 0;
      const gRows = Math.max(1, Number(snap.district.gridRows || mapRows || snap.district.gridSize || 6));
      const gCols = Math.max(1, Number(snap.district.gridCols || mapCols || snap.district.gridSize || 9));
      const tMap = snap.district.terrainMap || [];
      const unlocked = snap.dState.unlockedCells || {};
      const placed = snap.dState.placed || {};

      for (let r = 0; r < gRows; r++) {
        for (let c = 0; c < gCols; c++) {
          const k = `${r},${c}`;
          const isUnl = Boolean(unlocked[k]);
          if (k === distSelectedKey) {
            guideMap[k] = "selected";
            continue;
          }
          if (distEdTab === "fog" && !isUnl) {
            const canU = opts.onDistrictCanUnlockFog ? opts.onDistrictCanUnlockFog(activeWorldView, r, c) : false;
            if (canU) guideMap[k] = "fog";
            continue;
          }
          if (!isUnl) continue;
          const activePreviewId = distRelocateFromKey ? (placed[distRelocateFromKey]?.buildingId || "") : distArmedBldId;
          if (!activePreviewId) continue;
          const anchNow = district3d?.getAnchorKeyByTile?.(k) || (placed[k]?.buildingId ? k : "");
          if (anchNow && anchNow !== distRelocateFromKey) continue;
          const terr = tMap[r]?.[c] || "plain";
          if (terr === "river") { guideMap[k] = "bad"; continue; }
          if (opts.onDistrictCheckPlacement) {
            const chk = opts.onDistrictCheckPlacement(activeWorldView, r, c, activePreviewId, distRelocateFromKey || "");
            guideMap[k] = chk?.ok ? "ok" : (chk?.level === "warn" ? "warn" : "bad");
          } else {
            guideMap[k] = "ok";
          }
        }
      }
      district3d.setPlacementGuideTiles(guideMap);
      district3d.setSelectedTile(distSelectedKey);
    };

    const getDistDims = (dist) => {
      const mapRows = Array.isArray(dist?.terrainMap) ? dist.terrainMap.length : 0;
      const mapCols = mapRows > 0 && Array.isArray(dist.terrainMap[0]) ? dist.terrainMap[0].length : 0;
      const rows = Math.max(1, Number(dist?.gridRows || mapRows || dist?.gridSize || 6));
      const cols = Math.max(1, Number(dist?.gridCols || mapCols || dist?.gridSize || 9));
      return { rows, cols, total: rows * cols };
    };
    const fmtDistCoord = (dist, r, c) => {
      if (dist?.districtId === "math_geometry_v1") {
        const cols = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];
        return `${cols[c] || c + 1}${r + 1} (${r + 1},${c + 1})`;
      }
      return `(${r + 1},${c + 1})`;
    };
    const countDistPlaced = (dState, bldId) => {
      let n = 0;
      Object.values(dState?.placed || {}).forEach((cell) => {
        if (cell?.buildingId === bldId) n += 1;
      });
      return n;
    };
    const setDistTip = (id, payload) => {
      opts.richTip?.set?.(id, payload);
      return id;
    };
    const renderDistTipBtn = (tipId, label = "查看說明", extraCls = "") => {
      if (!opts.richTip?.set) return "";
      return `<button type="button" class="tt-info-btn is-compact ${extraCls}" data-tt-tip="${escHtml(tipId)}" aria-label="${escHtml(label)}" aria-expanded="false" aria-controls="richTooltipPopover" title="${escHtml(label)}">?</button>`;
    };
    const renderDistMatChips = (costObj, matDefs, inv, isAdmin, showHave = true, iconOnly = false) => {
      const entries = Object.entries(costObj || {});
      if (!entries.length) return `<span class="plaza-ed-cost-chip is-ok">無需原料</span>`;
      return entries.map(([mid, qty]) => {
        const md = matDefs[mid];
        const ico = md?.sprite ? `<img src="${escHtml(md.sprite)}" alt="" class="plaza-ed-chip-ico" />` : (md?.icon || "📦");
        const have = Number(inv[mid] || 0);
        const short = !isAdmin && have < qty;
        const txt = iconOnly
          ? (showHave ? `${have}/${qty}` : `${qty}`)
          : (showHave ? `${md?.name || mid} ${have}/${qty}` : `${md?.name || mid} ${qty}`);
        const adminNote = isAdmin ? "・管理員免扣" : "";
        return `<span class="plaza-ed-cost-chip${short ? " is-short" : " is-ok"}" title="${escHtml(md?.name || mid)}（庫存 ${have} / 需 ${qty}${adminNote}）">${ico}${escHtml(txt)}</span>`;
      }).join("");
    };

    const renderDistrictMetaBar = () => {
      if (!edDistMetaEl) return;
      edDistMetaEl.style.display = "none";
      edDistMetaEl.innerHTML = "";
    };

    const renderDistrictInspectorBar = () => {
      if (!edDistInspEl) return;
      if (!editMode || activeWorldView === "plaza") {
        edDistInspEl.style.display = "none";
        return;
      }
      const snap = getDistrictSnap();
      if (!snap?.district || !snap?.dState) {
        edDistInspEl.style.display = "none";
        return;
      }
      const dist = snap.district;
      const dState = snap.dState;
      const evalRes = snap.evalRes || {};
      const inv = snap.inventory || {};
      const matDefs = {};
      (dist.materials || []).forEach((m) => { if (m?.id) matDefs[m.id] = m; });
      const { rows, cols } = getDistDims(dist);
      const freeH = Number(snap.freeHints || 0);
      const hintFeeLabel = snap.isAdmin ? "免費" : (freeH > 0 ? `免×${freeH}` : `🪙${snap.fees?.hint ?? 10}`);
      const countValidSpots = (bldId, excludeKey = "") => {
        if (!bldId || !opts.onDistrictCheckPlacement) return 0;
        let cnt = 0;
        for (let rr = 0; rr < rows; rr++) {
          for (let cc = 0; cc < cols; cc++) {
            const kk = `${rr},${cc}`;
            if (!dState.unlockedCells?.[kk]) continue;
            if (dState.placed?.[kk]?.buildingId && kk !== excludeKey) continue;
            if ((dist.terrainMap?.[rr]?.[cc] || "plain") === "river") continue;
            const chk = opts.onDistrictCheckPlacement(activeWorldView, rr, cc, bldId, excludeKey);
            if (chk?.ok) cnt += 1;
          }
        }
        return cnt;
      };

      // Mode 1: Relocating a building
      if (distRelocateFromKey) {
        const srcCell = dState.placed?.[distRelocateFromKey];
        const srcDef = srcCell ? getDistrictBldById(snap, srcCell.buildingId) : null;
        const validCnt = srcDef ? countValidSpots(srcDef.id, distRelocateFromKey) : 0;
        edDistInspEl.className = "plaza-ed-dist-insp is-reloc";
        edDistInspEl.style.display = "flex";
        edDistInspEl.innerHTML = `
          <div class="plaza-ed-insp-main">
            <span>🚜 <b>搬遷中：${escHtml(srcDef?.name || "建築")} ★Lv.${srcCell?.level || 1}</b> · ${validCnt > 0 ? `<em class="is-ok">✨ ${validCnt} 格可運作</em>` : `<em class="is-warn">⚠️ 無立即運作格</em>`}</span>
          </div>
          <div class="plaza-ed-insp-actions">
            ${srcDef ? `<button type="button" class="plaza-ed-mini-link is-primary" data-dist-hint="${escHtml(srcDef.id)}" data-dist-exclude="${escHtml(distRelocateFromKey)}">🧭 找最佳格 (${hintFeeLabel})</button>` : ""}
            <button type="button" class="plaza-ed-mini-link" data-dist-cancel-mode="1">取消</button>
          </div>
        `;
        return;
      }

      // Mode 2: Blueprint armed for building
      if (distArmedBldId) {
        const ad = getDistrictBldById(snap, distArmedBldId);
        if (ad) {
          const validCnt = countValidSpots(ad.id, "");
          const tipId = setDistTip("d3d_armed_rule", {
            icon: "📐",
            title: `${ad.name}・建造規則`,
            badge: ad.tier === 3 ? "三階" : (ad.tier === 2 ? "二階" : "一階"),
            kv: [
              { k: "每回稅收", v: `+${ad.activeOutput?.coinsPerCycle || 0} 🪙` },
              { k: "繁榮度", v: `+${ad.activeOutput?.prosperityScore || 0}` },
            ],
            sections: [
              { label: "📌 運作條件", items: ad.rules?.length ? ad.rules.map((rl) => `${rl.icon || "•"} ${rl.failMessage}`) : ["無特殊空間限制，蓋在非溪流空地即運作"] },
              { label: "✨ 綠點與橘圈", items: ["綠點：蓋下立刻運作收稅", "橘圈：可先建造，之後再補齊相鄰建築"] },
            ],
          });
          edDistInspEl.className = "plaza-ed-dist-insp is-build";
          edDistInspEl.style.display = "flex";
          edDistInspEl.innerHTML = `
            <div class="plaza-ed-insp-main">
              ${ad.sprite ? `<img src="${escHtml(ad.sprite)}" alt="" class="plaza-ed-insp-ico" />` : ""}
              <span data-tt-tip="${escHtml(tipId)}" class="plaza-ed-hover-lbl"><b>建造：${escHtml(ad.name)}</b> · ${validCnt > 0 ? `<em class="is-ok">✨ ${validCnt} 格可運作</em>` : `<em class="is-warn">⚠️ 尚無立即運作格</em>`}</span>
              <div class="plaza-ed-insp-costs">${renderDistMatChips(ad.costMaterials || ad.buildCost, matDefs, inv, snap.isAdmin, true)}</div>
            </div>
            <div class="plaza-ed-insp-actions">
              <button type="button" class="plaza-ed-mini-link is-primary" data-dist-hint="${escHtml(ad.id)}">🧭 找最佳格 (${hintFeeLabel})</button>
              <button type="button" class="plaza-ed-mini-link" data-dist-cancel-mode="1">取消</button>
            </div>
          `;
          return;
        }
      }

      // Mode 3: Selected tile inspector (building / fog / empty)
      if (!distSelectedKey) {
        edDistInspEl.style.display = "none";
        return;
      }
      const [r, c] = distSelectedKey.split(",").map(Number);
      if (!Number.isInteger(r) || !Number.isInteger(c)) {
        edDistInspEl.style.display = "none";
        return;
      }
      const isUnl = Boolean(dState.unlockedCells?.[distSelectedKey]);
      const tKey = dist.terrainMap?.[r]?.[c] || "plain";
      const tMeta = dist.terrainMeta?.[tKey] || { name: "肥沃平地", icon: "🌿", desc: "" };
      const coordTxt = fmtDistCoord(dist, r, c);

      // 3A: Locked fog tile
      if (!isUnl) {
        const canU = opts.onDistrictCanUnlockFog ? opts.onDistrictCanUnlockFog(activeWorldView, r, c) : false;
        const fc = snap.fogCost || { coins: 0, mats: {} };
        const fogCoins = typeof fc === "object" && fc !== null ? Number(fc.coins || 0) : Number(fc || 0);
        const fogMats = typeof fc === "object" && fc !== null && fc.mats ? fc.mats : {};
        const hasCoins = snap.isAdmin || Number(snap.playerCoins || 0) >= fogCoins;
        const hasMats = snap.isAdmin || Object.entries(fogMats).every(([mid, qty]) => Number(inv[mid] || 0) >= qty);
        const canBuy = canU && hasCoins && hasMats;
        const fogTipId = setDistTip("d3d_insp_fog", {
          icon: "🌫️",
          title: `迷霧地塊 ${coordTxt}`,
          badge: tMeta.rare ? `稀有・${tMeta.name}` : "可開墾擴張",
          sections: [
            {
              label: "🗺️ 探索說明",
              items: [
                tMeta.rare ? `${tMeta.icon} ${tMeta.name}：${tMeta.desc}` : "開墾外圍迷霧有機會發現海岸（繁榮+20%）、高地、礦脈（稅收+25%）",
                "須從已開發土地的上下左右相鄰格逐步向外擴張",
              ],
            },
          ],
        });
        edDistInspEl.className = "plaza-ed-dist-insp is-fog";
        edDistInspEl.style.display = "flex";
        edDistInspEl.innerHTML = `
          <div class="plaza-ed-insp-main">
            <img src="assets/district_sprites/icon_fog.webp" alt="" class="plaza-ed-insp-ico" />
            <span data-tt-tip="${escHtml(fogTipId)}" class="plaza-ed-hover-lbl"><b>🌫️ 迷霧 ${escHtml(coordTxt)}</b> · ${tMeta.rare ? `✨ 稀有「${escHtml(tMeta.icon)}${escHtml(tMeta.name)}」` : (canU ? "相鄰可開墾" : "🔒 需先開相鄰格")}</span>
            <div class="plaza-ed-insp-costs">
              <span class="plaza-ed-cost-chip${hasCoins ? " is-ok" : " is-short"}">🪙 ${fogCoins}${snap.isAdmin ? " (免)" : ""}</span>
              ${Object.keys(fogMats).length ? renderDistMatChips(fogMats, matDefs, inv, snap.isAdmin, true) : ""}
            </div>
          </div>
          <div class="plaza-ed-insp-actions">
            ${canU
              ? `<button type="button" class="plaza-ed-mini-link is-primary" data-dist-unlock-fog="${r},${c}" ${canBuy ? "" : "disabled"}>${canBuy ? "🌫️ 開墾此格" : (!hasCoins ? "金幣不足" : "原料不足")}</button>`
              : `<span class="plaza-ed-insp-tag">🔒 深層迷霧</span>`}
          </div>
        `;
        return;
      }

      // 3B: Placed building
      const placed = dState.placed?.[distSelectedKey];
      if (placed?.buildingId) {
        const def = getDistrictBldById(snap, placed.buildingId);
        const tr = evalRes.tileResults?.[distSelectedKey];
        if (def && tr) {
          const lv = Math.max(1, Number(tr.level || placed.level || 1));
          const maxLv = Math.max(1, Number(def.maxLevel || 5));
          const stars = "★".repeat(lv) + "☆".repeat(Math.max(0, maxLv - lv));
          const terrBonusNote = tKey === "mineral" ? " · 💎礦脈×1.25" : (tKey === "coast" ? " · 🏖️海岸繁榮×1.20" : "");
          const prodDef = def.activeOutput?.producesMaterial?.id ? matDefs[def.activeOutput.producesMaterial.id] : null;
          const upInfo = snap.upgradeCosts?.[distSelectedKey] || null;
          const bldSections = [];
          if (!tr.active && tr.violations?.length) {
            bldSections.push({
              label: "⚠️ 停擺原因",
              tone: "warn",
              items: tr.violations.map((v) => `${v.icon || "•"} ${v.message}`),
            });
          }
          bldSections.push({
            label: "📌 運作規則",
            items: def.rules?.length ? def.rules.map((rl) => `${rl.icon || "•"} ${rl.failMessage}`) : ["無空間限制・非溪流空地即運作"],
          });
          const bonusLines = [];
          if (prodDef) bonusLines.push(`每回產出「${prodDef.name}」×${Math.max(1, Math.round(Number(def.activeOutput.producesMaterial.amount || 1) * (lv >= 4 ? 2 : 1)))}（Lv.4 起產量翻倍）`);
          if (def.buff) bonusLines.push(`強化效果：${def.buff.label}`);
          if (def.activeOutput?.yieldMultiplier > 1) bonusLines.push(`全鎮稅收總倍率 ×${def.activeOutput.yieldMultiplier}`);
          if (def.desc) bonusLines.push(def.desc);
          if (bonusLines.length) bldSections.push({ label: "✨ 效果與介紹", items: bonusLines });
          const bldTipId = setDistTip("d3d_insp_bld", {
            icon: "🏗️",
            title: `${def.name} ★Lv.${lv}`,
            badge: tr.active ? "運作中" : "停擺中",
            kv: [
              { k: "每回稅收", v: tr.active ? `+${tr.tileCoins} 🪙` : "0 🪙" },
              { k: "繁榮度", v: tr.active ? `+${tr.tileProsperity}` : "0" },
              { k: "星級倍率", v: `×${tr.starMult || 1}` },
              { k: "相鄰 / 地形", v: `×${tr.spatialMult || 1}${terrBonusNote}` },
            ],
            sections: bldSections,
          });
          const upHtml = upInfo
            ? `<div class="plaza-ed-insp-costs">
                <span class="plaza-ed-insp-tag">⬆ Lv.${lv}→${upInfo.nextLv} (×${tr.starMult || 1}→×${upInfo.nextMult})</span>
                <span class="plaza-ed-cost-chip${snap.isAdmin || Number(snap.playerCoins || 0) >= upInfo.coins ? " is-ok" : " is-short"}">🪙 ${upInfo.coins}</span>
                ${Object.keys(upInfo.rawMats || {}).length ? renderDistMatChips(upInfo.rawMats, matDefs, inv, snap.isAdmin, true) : ""}
              </div>`
            : `<span class="plaza-ed-insp-tag is-max">👑 已達最高星級</span>`;
          edDistInspEl.className = `plaza-ed-dist-insp ${tr.active ? "is-ok" : "is-alert"}`;
          edDistInspEl.style.display = "flex";
          edDistInspEl.innerHTML = `
            <div class="plaza-ed-insp-main">
              ${def.sprite ? `<img src="${escHtml(def.sprite)}" alt="" class="plaza-ed-insp-ico" />` : ""}
              <div class="plaza-ed-insp-text">
                <div class="plaza-ed-insp-line" data-tt-tip="${escHtml(bldTipId)}">
                  <b>${escHtml(def.name)}</b> <span class="plaza-ed-star">${stars}</span>
                  <span class="plaza-ed-insp-sub">${escHtml(coordTxt)} · ${escHtml(tMeta.icon)}${escHtml(tMeta.name)}${terrBonusNote}</span>
                </div>
                <div class="plaza-ed-insp-line">
                  ${tr.active
                    ? `<em class="is-ok">✅ +${tr.tileCoins}🪙/回 · ✨+${tr.tileProsperity}</em>${prodDef ? ` · <span class="plaza-ed-insp-tag">產${escHtml(prodDef.name)}</span>` : ""}`
                    : `<em class="is-warn">⚠️ ${escHtml(tr.violations?.[0]?.message || "停擺中")}${tr.violations?.length > 1 ? `（共 ${tr.violations.length} 項未滿足）` : ""}</em>`}
                  ${upHtml}
                </div>
              </div>
            </div>
            ${!tr.active ? `<div class="plaza-ed-insp-actions"><button type="button" class="plaza-ed-mini-link is-primary" data-dist-hint="${escHtml(def.id)}" data-dist-exclude="${escHtml(distSelectedKey)}">🧭 找落點 (${hintFeeLabel})</button></div>` : ""}
          `;
          return;
        }
      }

      // 3C: Empty unlocked tile — text moved to compact bottom status bar
      edDistInspEl.style.display = "none";
      refreshDistrictStatusBar();
    };

    const updateDistrictEditorBar = () => {
      const snap = getDistrictSnap();
      const placed = distSelectedKey ? snap?.dState?.placed?.[distSelectedKey] : null;
      const def = placed ? getDistrictBldById(snap, placed.buildingId) : null;
      const tr = distSelectedKey ? snap?.evalRes?.tileResults?.[distSelectedKey] : null;
      if (edHideDollsBtn) edHideDollsBtn.style.display = "none";
      if (edScaleDownBtn) edScaleDownBtn.style.display = "none";
      if (edScaleUpBtn) edScaleUpBtn.style.display = "none";
      if (edDeleteBtn) edDeleteBtn.style.display = "none";
      if (edClearBtn) edClearBtn.style.display = "none";
      if (edResetBtn) edResetBtn.style.display = "none";

      const relocFeeTxt = snap?.fees?.relocate ? `🪙${snap.fees.relocate}` : "免費";
      const demFeeTxt = snap?.fees?.demolish ? `🪙${snap.fees.demolish}` : "免費";
      if (distEdTab === "scenery") {
        if (edDistUpgradeBtn) edDistUpgradeBtn.style.display = "none";
        if (edDistRelocateBtn) edDistRelocateBtn.style.display = "none";
        if (edDistDemolishBtn) edDistDemolishBtn.style.display = "none";
        const hasSelSc = Boolean(distSelectedScId);
        if (edScaleDownBtn) edScaleDownBtn.style.display = hasSelSc ? "" : "none";
        if (edScaleUpBtn) edScaleUpBtn.style.display = hasSelSc ? "" : "none";
        if (edRotateBtn) edRotateBtn.style.display = hasSelSc ? "" : "none";
        if (edDeleteBtn) edDeleteBtn.style.display = hasSelSc ? "" : "none";
        if (edScSaveBtn) edScSaveBtn.style.display = isPlazaAdmin ? "" : "none";
        if (edScResetBtn) edScResetBtn.style.display = isPlazaAdmin ? "" : "none";
        if (editorSelText) {
          editorSelText.textContent = hasSelSc
            ? (isPlazaAdmin ? "🌲 已選景物" : "🌲 已選個人裝飾（刪退 50%）")
            : (isPlazaAdmin ? "🌲 週遭景物" : "🌲 外圍裝飾（限 9×6 格線外・最多 60 件）");
        }
        renderDistrictMetaBar();
        if (edDistInspEl) edDistInspEl.style.display = "none";
        syncDistrictGuides();
        return;
      }
      if (edScSaveBtn) edScSaveBtn.style.display = "none";
      if (edScResetBtn) edScResetBtn.style.display = "none";
      if (def && placed) {
        const lv = Math.max(1, Number(tr?.level || placed.level || 1));
        const maxLv = Math.max(1, Number(def.maxLevel || 5));
        const coinsPer = tr?.tileCoins ?? def.activeOutput?.coinsPerCycle ?? 0;
        const stTxt = tr?.active ? `🟢 +${coinsPer}🪙` : `⚠️ 停擺中`;
        if (editorSelText) editorSelText.textContent = `${def.name} Lv.${lv}/${maxLv} · ${stTxt}`;
        if (edDistUpgradeBtn) {
          edDistUpgradeBtn.style.display = lv < maxLv ? "" : "none";
          edDistUpgradeBtn.textContent = `⭐ 升星 Lv.${lv + 1}`;
          const upInfo = snap?.upgradeCosts?.[distSelectedKey];
          if (upInfo) {
            const cOk = snap.isAdmin || Number(snap.playerCoins || 0) >= upInfo.coins;
            const mOk = snap.isAdmin || Object.entries(upInfo.rawMats || {}).every(([mid, qty]) => Number(snap.inventory?.[mid] || 0) >= qty);
            edDistUpgradeBtn.title = cOk && mOk ? `升至 Lv.${upInfo.nextLv}（稅率 ×${upInfo.nextMult}）` : "升星金幣或原料不足（詳見下方資訊列）";
            edDistUpgradeBtn.classList.toggle("is-short-cost", !(cOk && mOk));
          } else {
            edDistUpgradeBtn.classList.remove("is-short-cost");
          }
        }
        if (edDistRelocateBtn) {
          edDistRelocateBtn.style.display = "";
          edDistRelocateBtn.textContent = distRelocateFromKey === distSelectedKey ? "✕ 取消搬遷" : "🚜 搬遷";
          edDistRelocateBtn.title = `搬遷至其他空地保留星級（${relocFeeTxt}）`;
        }
        if (edRotateBtn) edRotateBtn.style.display = "";
        if (edDistDemolishBtn) {
          edDistDemolishBtn.style.display = "";
          edDistDemolishBtn.title = `拆除並退還 50% 原料（${demFeeTxt}）`;
        }
      } else {
        if (edDistUpgradeBtn) edDistUpgradeBtn.style.display = "none";
        if (edDistRelocateBtn) edDistRelocateBtn.style.display = "none";
        if (edRotateBtn) edRotateBtn.style.display = "none";
        if (edDistDemolishBtn) edDistDemolishBtn.style.display = "none";
        if (editorSelText) {
          const { rows, cols, total } = getDistDims(snap?.district);
          const unlCnt = Object.keys(snap?.dState?.unlockedCells || {}).filter((k) => {
            const [rr, cc] = String(k).split(",").map(Number);
            return Number.isInteger(rr) && Number.isInteger(cc) && rr >= 0 && rr < rows && cc >= 0 && cc < cols;
          }).length;
          const ev = snap?.evalRes || {};
          if (distRelocateFromKey) editorSelText.textContent = "🚜 點選綠點空地完成搬遷（或按取消）";
          else if (distArmedBldId) {
            const ad = getDistrictBldById(snap, distArmedBldId);
            editorSelText.textContent = `🏗️ 放置「${ad?.name || distArmedBldId}」：點綠點空地建造`;
          } else if (distEdTab === "fog") editorSelText.textContent = "🌫️ 點選亮藍迷霧雲團即可開墾擴地";
          else {
            editorSelText.innerHTML = `<span class="plaza-ed-hdr-stats">
              <b>${escHtml(snap?.district?.districtName || "知識城鎮")}</b>
              <span class="plaza-ed-sum-pill">💰 +${Number(ev.totalCoinsPerCycle || 0)}/回</span>
              <span class="plaza-ed-sum-pill">🏘️ ${Number(ev.activeCount || 0)}棟${Number(ev.inactiveCount || 0) > 0 ? ` <em class="is-warn">${ev.inactiveCount}⚠️</em>` : ""}</span>
              <span class="plaza-ed-sum-pill">✨ ${Number(snap?.empireProsperity || 0)}</span>
              <span class="plaza-ed-sum-pill">🗺️ ${unlCnt}/${total}</span>
              ${Number(snap?.boostLeft || 0) > 0 ? `<span class="plaza-ed-sum-pill is-boost">🔥×2(${snap.boostLeft})</span>` : ""}
            </span>`;
          }
        }
      }
      renderDistrictMetaBar();
      renderDistrictInspectorBar();
      refreshDistrictStatusBar();
      syncDistrictGuides();
    };

    const handleDistrictEditTileClick = (tile) => {
      if (!tile || activeWorldView === "plaza") return;
      const snap = getDistrictSnap();
      if (!snap?.district || !snap?.dState) return;
      const k = tile.key;
      const isUnl = Boolean(snap.dState.unlockedCells?.[k]);
      const placed = snap.dState.placed?.[k];
      const hitAnchorKey = district3d?.getAnchorKeyByTile?.(k) || (placed?.buildingId ? k : "");

      // 1) 搬遷目標落點
      if (distRelocateFromKey && hitAnchorKey !== distRelocateFromKey) {
        if (!isUnl) { setEdFeedback("這格還是迷霧喔，先開墾才能搬遷過去！", true); return; }
        const [fr, fc] = distRelocateFromKey.split(",").map(Number);
        const res = opts.onDistrictRelocate?.(activeWorldView, fr, fc, tile.r, tile.c);
        if (res?.ok) {
          distRelocateFromKey = "";
          distSelectedKey = res.anchorKey || k;
          setEdFeedback(res.message || "✅ 搬遷完成！");
        } else {
          setEdFeedback(res?.error || "無法搬遷至此格", true);
        }
        renderEditorPalette();
        updateDistrictEditorBar();
        return;
      }

      // 2) 未解鎖迷霧 → 選取顯示費用與地形；若可開墾且目前在開墾分頁或點第二次則立即開墾
      if (!isUnl) {
        const shouldUnlockNow = distEdTab === "fog" || distSelectedKey === k;
        distSelectedKey = k;
        distArmedBldId = "";
        distRelocateFromKey = "";
        if (!shouldUnlockNow) {
          renderEditorPalette();
          updateDistrictEditorBar();
          setEdFeedback("已選取迷霧地塊：查看上方費用，再點一次或按「開墾此格」即可解鎖！");
          return;
        }
        const res = opts.onDistrictUnlockFog?.(activeWorldView, tile.r, tile.c);
        if (res?.ok) {
          setEdFeedback(res.message || "🌫️ 成功開墾新土地！");
          renderEditorPalette();
          updateDistrictEditorBar();
        } else {
          updateDistrictEditorBar();
          if (res?.error) setEdFeedback(res.error, true);
        }
        return;
      }

      // 3) 已有建築（含 2×2 / 3×3 子格）→ 選取整個建築錨點
      if (hitAnchorKey) {
        distArmedBldId = "";
        distRelocateFromKey = "";
        distSelectedKey = hitAnchorKey;
        renderEditorPalette();
        updateDistrictEditorBar();
        setEdFeedback("已選取建築：可直接拖曳搬遷，或按上方升星／旋轉／拆除。");
        return;
      }

      // 4) 空地且已武裝藍圖 → 立即在 3D 實景建造！
      if (distArmedBldId) {
        const res = opts.onDistrictBuild?.(activeWorldView, tile.r, tile.c, distArmedBldId);
        if (res?.ok) {
          distSelectedKey = res.anchorKey || k;
          district3d?.clearArchitectBeacon?.();
          setEdFeedback(res.message || "✅ 建造完成！");
        } else {
          setEdFeedback(res?.error || "此處無法建造該建築", true);
        }
        renderEditorPalette();
        updateDistrictEditorBar();
        return;
      }

      distSelectedKey = k;
      renderEditorPalette();
      updateDistrictEditorBar();
    };

    const setEditorDockVisible = (on, extra = null) => {
      if (on && opts.readOnly) return;
      const next = Boolean(on);
      editMode = next;
      stageEl.classList.toggle("is-editing", next);
      if (editorDockEl) editorDockEl.classList.toggle("is-open", next);
      if (!next) {
        opts.richTip?.hide?.();
        selectProp("");
        distArmedBldId = "";
        distSelectedKey = "";
        distRelocateFromKey = "";
        distDraggingKey = "";
        if (edDistMetaEl) edDistMetaEl.style.display = "none";
        if (edDistInspEl) edDistInspEl.style.display = "none";
        if (edTypeFbEl) { edTypeFbEl.classList.remove("is-dist-status", "is-err"); edTypeFbEl.textContent = ""; }
        district3d?.setEditMode?.(false);
        district3d?.clearArchitectBeacon?.();
        if (previewFullDefault) setPreviewFullDefault(false);
        if (typeof opts.onExitEditor === "function") opts.onExitEditor();
      } else {
        if (activeWorldView !== "plaza") {
          distSelectedKey = extra?.selectDistrictTileKey || "";
          distArmedBldId = extra?.armedBldId || "";
          distRelocateFromKey = "";
          if (extra?.distEdTab) {
            distEdTab = extra.distEdTab;
          } else if (distArmedBldId) {
            const ad = getDistrictBldById(getDistrictSnap(), distArmedBldId);
            const tNum = Number(ad?.tier || 1);
            distEdTab = tNum === 3 ? "t3" : (tNum === 2 ? "t2" : "t1");
          }
          if (extra?.hintKey) {
            const [hr, hc] = String(extra.hintKey).split(",").map(Number);
            if (Number.isInteger(hr) && Number.isInteger(hc)) {
              district3d?.showArchitectBeacon?.(hr, hc, 15000);
            }
          }
          if (extra?.feedback) setEdFeedback(extra.feedback);
          district3d?.setEditMode?.(true);
          renderEditorPalette();
          updateDistrictEditorBar();
        } else {
          if (edDistMetaEl) edDistMetaEl.style.display = "none";
          if (edDistInspEl) edDistInspEl.style.display = "none";
          if (edTypeFbEl) { edTypeFbEl.classList.remove("is-dist-status", "is-err"); edTypeFbEl.textContent = ""; }
          if (edHideDollsBtn) edHideDollsBtn.style.display = "";
          if (edClearBtn) edClearBtn.style.display = (isGameMode && !isPlazaAdmin) ? "none" : "";
          if (edResetBtn) edResetBtn.style.display = isGameMode ? "none" : "";
          if (edDistUpgradeBtn) edDistUpgradeBtn.style.display = "none";
          if (edDistRelocateBtn) edDistRelocateBtn.style.display = "none";
          if (edDistDemolishBtn) edDistDemolishBtn.style.display = "none";
          district3d?.setEditMode?.(false);
          updateEditorUI();
          renderEditorPalette();
        }
      }
      wake();
    };

    const renderDistrictEditorPalette = () => {
      const snap = getDistrictSnap();
      if (!snap?.district || !snap?.dState) return;
      const dist = snap.district;
      const dState = snap.dState;
      const inv = snap.inventory || {};
      const allBlds = dist.buildings || [];
      const tabs = [
        { key: "t1", label: "一階", cnt: allBlds.filter((b) => Number(b.tier || 1) === 1).length },
        { key: "t2", label: "二階", cnt: allBlds.filter((b) => Number(b.tier || 1) === 2).length },
        { key: "t3", label: "三階奇觀", cnt: allBlds.filter((b) => Number(b.tier || 1) === 3).length },
        { key: "fog", label: "🌫️ 開墾迷霧", cnt: Object.keys(dState.unlockedCells || {}).length },
        { key: "hint", label: "🧭 建築師", cnt: snap.freeHints || 0 },
      ];
      tabs.push({ key: "scenery", label: isPlazaAdmin ? "🌲 週遭景物" : "🌲 景物裝飾", cnt: 0 });
      if (edTabsEl) {
        const tabsHtml = tabs.map((t) =>
          `<button type="button" class="plaza-ed-tab${distEdTab === t.key ? " is-active" : ""}" data-dist-tab="${t.key}">${t.label}${(t.key === "fog" || t.key === "scenery") ? "" : ` <span>${t.cnt}</span>`}</button>`
        ).join("");
        const rightLinksHtml = typeof opts.onOpenTownPlanner === "function"
          ? `<div class="plaza-ed-tab-actions">
              <button type="button" class="plaza-ed-mini-link" data-open-town-planner="barter" title="缺料換料與市集">🧺 換料</button>
              <button type="button" class="plaza-ed-mini-link" data-open-town-planner="techtree" title="查看科技樹與解鎖條件">🌳 科技樹</button>
            </div>`
          : "";
        edTabsEl.innerHTML = `<div class="plaza-ed-tab-group">${tabsHtml}</div>${rightLinksHtml}`;
      }
      if (!edPaletteEl) return;
      if (distEdTab === "scenery") {
        const scPriceMap = opts.propPriceMap || {};
        const scFallbackPrice = (kind, type) => {
          if (scPriceMap[type] != null) return Number(scPriceMap[type]);
          if (kind === "tree") return 45;
          const map = { lamp: 110, hangLantern: 75, rock: 30, windmill: 180, cabin: 260, gazebo: 220, boat: 140, deer: 150, sheep: 130, rabbit: 110, fox: 140, cat: 120, dog: 120 };
          return map[type] ?? 60;
        };
        const lampTipIds = {
          lamp: setDistTip("sc_prop_lamp", {
            icon: "💡",
            title: "街燈",
            badge: "夜間大照明",
            sections: [{ label: "✨ 功能說明", text: "夜晚點亮大範圍溫暖光圈。僅限擺在主要 9×6 格子外側（每人最多 60 件，刪除退 50%）。" }],
          }),
          hangLantern: setDistTip("sc_prop_hangLantern", {
            icon: "🏮",
            title: "吊燈架",
            badge: "夜間中照明",
            sections: [{ label: "✨ 功能說明", text: "夜晚點亮中範圍柔光。僅限擺在主要 9×6 格子外側（每人最多 60 件，刪除退 50%）。" }],
          }),
        };
        edPaletteEl.innerHTML = DIST_SCENERY_PALETTE.map((it) => {
          const parts = it.label.split(" ");
          const ico = parts[0] || "";
          const name = parts.slice(1).join(" ") || it.label;
          const price = scFallbackPrice(it.kind, it.type);
          const priceHtml = isPlazaAdmin ? "" : `<span class="plaza-ed-price">🪙${price}</span>`;
          const tipAttr = lampTipIds[it.type] ? ` data-tt-tip="${escHtml(lampTipIds[it.type])}"` : "";
          return `<button type="button" class="plaza-ed-add-btn plaza-ed-uni-card" data-dist-add-sc="${escHtml(it.kind)}:${escHtml(it.type)}" data-sc-price="${price}"${tipAttr}><span class="plaza-ed-ico">${ico}</span><span class="plaza-ed-name">${escHtml(name)}</span>${priceHtml}</button>`;
        }).join("");
        syncDistrictGuides();
        return;
      }
      const matDefs = {};
      (dist.materials || []).forEach((m) => { if (m?.id) matDefs[m.id] = m; });
      if (distEdTab === "fog") {
        const fc = snap.fogCost;
        const fogCoins = typeof fc === "object" && fc !== null ? Number(fc.coins || 0) : Number(fc || 0);
        const fogMats = typeof fc === "object" && fc !== null && fc.mats ? fc.mats : {};
        const fogMatParts = Object.entries(fogMats).map(([mid, qty]) => `${matDefs[mid]?.icon || "📦"}${matDefs[mid]?.name || mid}×${qty}`);
        const nextFogFree = fogCoins <= 0 && fogMatParts.length === 0;
        const costLabel = nextFogFree ? "本次免費！" : `本次 ${fogCoins > 0 ? `🪙${fogCoins}` : ""}${fogMatParts.length ? ` ${fogMatParts.join(" ")}` : ""}`.trim();
        edPaletteEl.innerHTML = `<div class="plaza-ed-dist-note"><span>🌫️ 點擊場景中亮藍色的迷霧雲團即可開墾（或先點雲團看地形與費用）</span><strong>${costLabel}</strong></div>`;
        syncDistrictGuides();
        return;
      }
      if (distEdTab === "hint") {
        const hintOptions = allBlds.filter((b) => {
          const chk = opts.onDistrictCheckUnlocked ? opts.onDistrictCheckUnlocked(activeWorldView, b.id) : { unlocked: true };
          return chk?.unlocked;
        });
        const freeH = Number(snap.freeHints || 0);
        edPaletteEl.innerHTML = hintOptions.map((b) => {
          const img = b.sprite ? `<img src="${escHtml(b.sprite)}" alt="" class="plaza-ed-sprite" loading="lazy" />` : `<span class="plaza-ed-ico">🧭</span>`;
          const priceTxt = snap.isAdmin ? "免費" : (freeH > 0 ? `免費×${freeH}` : `🪙${snap.fees?.hint ?? 10}`);
          const hTip = setDistTip(`d3d_hint_${b.id}`, {
            icon: "🧭",
            title: `${b.name}・最佳落點`,
            badge: priceTxt,
            sections: [{ label: "✨ 功能說明", text: "點選後將在 3D 場景點亮金色光柱，標記此建築最適合放置的位置。" }],
          });
          return `<button type="button" class="plaza-ed-add-btn plaza-ed-uni-card" data-dist-hint="${escHtml(b.id)}" data-tt-tip="${escHtml(hTip)}">${img}<span class="plaza-ed-name">${escHtml(b.name)}</span><span class="plaza-ed-price">${priceTxt}</span></button>`;
        }).join("") || `<div class="plaza-ed-dist-note"><span>尚未解鎖可提示的藍圖</span></div>`;
        syncDistrictGuides();
        return;
      }
      const tierNum = distEdTab === "t3" ? 3 : (distEdTab === "t2" ? 2 : 1);
      const list = allBlds.filter((b) => Number(b.tier || 1) === tierNum);
      const fmtUnlockReason = (ulk) => {
        if (!ulk || ulk.unlocked) return "";
        if (ulk.reason) return ulk.reason;
        if (Array.isArray(ulk.missing) && ulk.missing.length) return `尚未解鎖：${ulk.missing.join("、")}`;
        return "尚未解鎖，請先到「📊 城鎮中心 → 科技樹」研究！";
      };
      const selEmpty = getSelectedEmptyTileInfo(snap);
      edPaletteEl.innerHTML = list.map((b) => {
        const ulk = opts.onDistrictCheckUnlocked ? opts.onDistrictCheckUnlocked(activeWorldView, b.id) : { unlocked: true };
        const isLocked = !ulk?.unlocked;
        const placedCnt = countDistPlaced(dState, b.id);
        const capped = Boolean(b.maxPerDistrict && placedCnt >= b.maxPerDistrict);
        const prodName = b.activeOutput?.producesMaterial?.id ? (matDefs[b.activeOutput.producesMaterial.id]?.name || "") : "";
        const costItems = Object.entries(b.costMaterials || b.buildCost || {}).map(([mid, qty]) => {
          const md = matDefs[mid];
          const have = Number(inv[mid] || 0);
          const ok = snap.isAdmin || have >= qty;
          return `${ok ? "✅" : "⚠️"} ${md?.name || mid}：庫存 ${have} / 需求 ${qty}${snap.isAdmin ? "（管理員免扣）" : ""}`;
        });
        const bpTipId = setDistTip(`d3d_bp_${b.id}`, {
          icon: b.tier === 3 ? "👑" : "📐",
          title: b.name,
          badge: b.tier === 3 ? "三階奇觀" : (b.tier === 2 ? "二階" : "一階"),
          kv: [
            { k: "每回稅收", v: `+${b.activeOutput?.coinsPerCycle || 0} 🪙` },
            { k: "繁榮度", v: `+${b.activeOutput?.prosperityScore || 0}` },
          ],
          sections: [
            ...(costItems.length ? [{ label: "🧱 建造原料（庫存／需求）", items: costItems }] : []),
            { label: "📌 運作規則", items: b.rules?.length ? b.rules.map((rl) => `${rl.icon || "•"} ${rl.failMessage}`) : ["無特殊空間限制・非溪流空地即運作"] },
            ...(isLocked && Array.isArray(ulk?.missing) && ulk.missing.length ? [{ label: "🔒 解鎖前置", tone: "warn", items: ulk.missing.map((m) => `需先運作：${m}`) }] : []),
            ...((prodName || b.buff || b.desc) ? [{
              label: "✨ 效果與介紹",
              items: [prodName ? `自動產出：${prodName}` : "", b.buff ? `強化效果：${b.buff.label}` : "", b.desc || ""].filter(Boolean),
            }] : []),
          ],
        });
        const img = b.sprite ? `<img src="${escHtml(b.sprite)}" alt="" class="plaza-ed-sprite" loading="lazy" />` : `<span class="plaza-ed-ico">🏠</span>`;
        const isArmed = distArmedBldId === b.id;
        const canBuyNow = Boolean(selEmpty && !isLocked && !capped);
        const buyLabel = isLocked ? "未解鎖" : (capped ? "已滿" : "購買");
        const fpSz = getDistFootprintSize(b);
        const fpLbl = `${fpSz}×${fpSz}`;
        const statTxt = capped
          ? `${fpLbl} · 上限 ${placedCnt}/${b.maxPerDistrict}`
          : (isLocked ? `${fpLbl} · 點看前置` : `${fpLbl} · +${b.activeOutput?.coinsPerCycle || 0}🪙 · ✨${b.activeOutput?.prosperityScore || 0}`);
        const costRowHtml = isLocked
          ? `<span class="plaza-ed-rent">🔒 未解鎖</span>`
          : renderDistMatChips(b.costMaterials || b.buildCost, matDefs, inv, snap.isAdmin, true, true);
        return `<div role="group" class="plaza-ed-add-btn plaza-ed-dist-card${isArmed ? " is-armed" : ""}${isLocked ? " is-locked" : ""}${capped ? " is-owned-cap" : ""}" data-dist-bld="${escHtml(b.id)}" data-tt-tip="${escHtml(bpTipId)}"${(isLocked || capped) ? ` aria-disabled="true"` : ""}><div class="plaza-ed-dist-left">${img}<button type="button" class="plaza-ed-buy-btn${canBuyNow ? " is-ready" : " is-disabled"}" data-dist-buy="${escHtml(b.id)}" aria-disabled="${canBuyNow ? "false" : "true"}" title="${canBuyNow ? `在已選空地建造「${escHtml(b.name)}」` : (isLocked ? "尚未解鎖藍圖" : (capped ? "已達上限" : "請先點選 3D 場景中的空地"))}">${buyLabel}</button></div><div class="plaza-ed-dist-body"><span class="plaza-ed-name">${isLocked ? "🔒 " : ""}${escHtml(b.name)}</span><span class="plaza-ed-dist-stat">${escHtml(statTxt)}</span><span class="plaza-ed-cost-row">${costRowHtml}</span></div></div>`;
      }).join("");
      syncDistrictGuides();
    };

    const renderEditorPalette = () => {
      if (activeWorldView !== "plaza") {
        renderDistrictEditorPalette();
        return;
      }
      if (edTabsEl) {
        const tabsHtml = ED_CATS.map((c) => {
          const cnt = Object.values(PROP_CATALOG).filter((d) => d.cat === c.key && !d.hideInPalette).length;
          return `<button type="button" class="plaza-ed-tab${activeEdCat === c.key ? " is-active" : ""}" data-ed-cat="${c.key}">${c.label} <span>${cnt}</span></button>`;
        }).join("");
        const plannerHintHtml = hideRentBuildings && typeof opts.onOpenTownPlanner === "function"
          ? `<button type="button" class="plaza-ed-btn" data-open-town-planner="1" title="前往知識城鎮建造學科建築">🏗️ 前往知識城鎮</button>`
          : "";
        const defaultBtnHtml = isPlazaAdmin && typeof opts.onSetDefaultScene === "function"
          ? `<button type="button" class="plaza-ed-btn plaza-ed-set-default-btn" data-set-default-scene="1" title="將目前編好的場景設為全站小鎮預設佈置">📌 設為預設場景</button>`
          : "";
        edTabsEl.innerHTML = tabsHtml + plannerHintHtml + defaultBtnHtml;
      }
      if (edPaletteEl) {
        const priceMap = opts.propPriceMap || {};
        const rentMap = opts.propRentMap || {};
        const singleSet = new Set(Array.isArray(opts.singleBuildTypes) ? opts.singleBuildTypes : []);
        const isFree = !isGameMode && Boolean(opts.isEditorFree);
        const LAMP_ORDER = { lamp: 0, hangLantern: 1 };
        const entries = Object.entries(PROP_CATALOG)
          .filter(([, def]) => def.cat === activeEdCat && !def.hideInPalette)
          .sort(([a], [b]) => (LAMP_ORDER[a] ?? 99) - (LAMP_ORDER[b] ?? 99));
        edPaletteEl.innerHTML = entries.map(([type, def]) => {
          const parts = def.label.split(" ");
          const ico = parts[0] || "";
          const name = parts.slice(1).join(" ") || def.label;
          const price = Number(priceMap[type] || 80);
          const ri = rentMap[type];
          const isSingle = Boolean(ri || singleSet.has(type));
          const ownedBiz = Boolean(isSingle && Array.isArray(sceneEdits.added) && sceneEdits.added.some((a) => a && a.type === type && !(a.adminOnly && keepOnlyCore)));
          const priceTag = ownedBiz
            ? `<span class="plaza-ed-price">已蓋 1/1</span>`
            : (isFree ? "" : `<span class="plaza-ed-price">🪙${price}</span>`);
          const rentTag = ri && !ownedBiz
            ? `<span class="plaza-ed-rent">租+${ri.rent}/${ri.steps || 3}詞</span>`
            : "";
          let tipAttr = "";
          if (type === "lamp" || type === "hangLantern") {
            const lTip = setDistTip(`plaza_lamp_${type}`, {
              icon: ico,
              title: name,
              badge: type === "lamp" ? "夜間大照明" : "夜間中照明",
              sections: [{
                label: "💡 照明效果",
                text: type === "lamp"
                  ? "夜晚提供大範圍暖黃照明，擺放後大幅提升夜間視野，不用像陸佃、江泌借月光讀書！"
                  : "夜晚提供中範圍柔和照明，適合點綴屋簷、橋邊或巷口轉角。",
              }],
            });
            tipAttr = ` data-tt-tip="${escHtml(lTip)}"`;
          }
          return `<button type="button" class="plaza-ed-add-btn plaza-ed-uni-card${ownedBiz ? " is-owned-cap" : ""}" data-add-prop="${type}"${tipAttr} title="${ownedBiz ? `${name}（營業建築限蓋 1 間）` : `新增${name}${ri ? `（打字 ${ri.steps || 3} 詞結算，首輪 +${ri.rent} 金幣、+${ri.xp} XP，限蓋 1 間）` : ""}`}"><span class="plaza-ed-ico">${ico}</span><span class="plaza-ed-name">${name}</span>${priceTag}${rentTag}</button>`;
        }).join("");
      }
    };

    const handleOpenPlannerTrigger = (e) => {
      const trigger = e.target.closest("[data-open-town-planner]");
      if (!trigger) return false;
      e.stopPropagation();
      const rawTab = trigger.getAttribute("data-open-town-planner") || "overview";
      const tab = rawTab === "1" ? "overview" : rawTab;
      opts.richTip?.hide?.();
      setEditorDockVisible(false);
      if (typeof opts.onOpenTownPlanner === "function") opts.onOpenTownPlanner(tab);
      return true;
    };

    const handleDistHintTrigger = (btn) => {
      const bId = btn.dataset.distHint;
      const excl = btn.dataset.distExclude || "";
      const res = opts.onDistrictArchitectHint?.(activeWorldView, bId, excl);
      if (res?.ok && res.hint) {
        district3d?.showArchitectBeacon?.(res.hint.r, res.hint.c, 15000, res.hint.size || 1);
        if (!excl) {
          distArmedBldId = bId;
          const tNum = Number(getDistrictBldById(getDistrictSnap(), bId)?.tier || 1);
          distEdTab = tNum === 3 ? "t3" : (tNum === 2 ? "t2" : "t1");
        }
        renderEditorPalette();
        updateDistrictEditorBar();
        const cLbl = res.hint.coordLabel || fmtDistCoord(getDistrictSnap()?.district, res.hint.r, res.hint.c);
        setEdFeedback(`🧭 金色光柱已標記建議位置（${cLbl}）！點它即可${excl ? "搬遷" : "建造"}。`);
      } else {
        setEdFeedback(res?.error || "目前找不到合適的建議空地喔！", true);
      }
    };

    if (edDistMetaEl) {
      edDistMetaEl.addEventListener("click", (e) => {
        if (e.target.closest("[data-tt-tip]")) return;
        handleOpenPlannerTrigger(e);
      });
    }
    if (edDistInspEl) {
      edDistInspEl.addEventListener("click", (e) => {
        if (e.target.closest("[data-tt-tip]")) return;
        if (handleOpenPlannerTrigger(e)) return;
        if (e.target.closest("[data-dist-cancel-mode]")) {
          e.stopPropagation();
          distArmedBldId = "";
          distRelocateFromKey = "";
          setEdFeedback("");
          renderEditorPalette();
          updateDistrictEditorBar();
          return;
        }
        const fogBtn = e.target.closest("[data-dist-unlock-fog]");
        if (fogBtn) {
          e.stopPropagation();
          const [fr, fc] = fogBtn.dataset.distUnlockFog.split(",").map(Number);
          const res = opts.onDistrictUnlockFog?.(activeWorldView, fr, fc);
          if (res?.ok) setEdFeedback(res.message || "🌫️ 成功開墾新土地！");
          else if (res?.error) setEdFeedback(res.error, true);
          renderEditorPalette();
          updateDistrictEditorBar();
          return;
        }
        const hBtn = e.target.closest("[data-dist-hint]");
        if (hBtn) {
          e.stopPropagation();
          handleDistHintTrigger(hBtn);
        }
      });
    }

    if (edTabsEl) {
      edTabsEl.addEventListener("click", async (e) => {
        if (e.target.closest("[data-tt-tip]")) return;
        if (handleOpenPlannerTrigger(e)) return;
        const pvBtn = e.target.closest("[data-toggle-preview]");
        if (pvBtn) {
          e.stopPropagation();
          setPreviewFullDefault(!previewFullDefault);
          return;
        }
        const clBtn = e.target.closest("[data-close-editor]");
        if (clBtn) {
          e.stopPropagation();
          setEditorDockVisible(false);
          return;
        }
        const defBtn = e.target.closest("[data-set-default-scene]");
        if (defBtn) {
          e.stopPropagation();
          const ok = window.ttConfirm
            ? await window.ttConfirm("確定要將目前編好的小鎮佈置設為全站預設場景嗎？", { title: "設為預設場景", okText: "確定設定", cancelText: "取消" })
            : window.confirm("確定要將目前編好的小鎮佈置設為全站預設場景嗎？");
          if (!ok) return;
          defBtn.disabled = true;
          defBtn.textContent = "⏳ 儲存中...";
          try {
            const saved = await opts.onSetDefaultScene(sceneEdits);
            opts.defaultSceneEdits = saved || normalizeSceneEdits(sceneEdits);
          } catch (err) {
            if (window.ttAlert) await window.ttAlert(err?.message || "設為預設場景失敗", { title: "儲存失敗" });
            else window.alert(err?.message || "設為預設場景失敗");
          } finally {
            defBtn.disabled = false;
            defBtn.textContent = "📌 設為預設場景";
          }
          return;
        }
        const distTab = e.target.closest("[data-dist-tab]");
        if (distTab) {
          e.stopPropagation();
          distEdTab = distTab.dataset.distTab || "t1";
          distRelocateFromKey = "";
          distSelectedScId = "";
          district3d?.selectSceneryById?.("");
          if (distEdTab === "fog" || distEdTab === "hint" || distEdTab === "scenery") distArmedBldId = "";
          renderEditorPalette();
          updateDistrictEditorBar();
          return;
        }
        const tab = e.target.closest("[data-ed-cat]");
        if (!tab) return;
        e.stopPropagation();
        activeEdCat = tab.dataset.edCat || "building";
        renderEditorPalette();
      });
    }
    if (edPaletteEl) {
      const edTypeInput = stageEl.querySelector("#plazaEdTypingInput");
      const setEdFb = setEdFeedback;
      let distBpDrag = null;
      let distBpDragJustEnded = false;
      const cleanupDistBpDrag = () => {
        if (distBpDrag?.ghostEl) {
          distBpDrag.ghostEl.remove();
        }
        document.body.style.cursor = "";
        district3d?.clearDragPreview?.();
        district3d?.clearCausalLinks?.();
        distBpDrag = null;
      };
      edPaletteEl.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || activeWorldView === "plaza") return;
        if (e.target.closest("[data-dist-buy]")) return;
        const card = e.target.closest("[data-dist-bld]");
        if (!card) return;
        const bId = card.dataset.distBld;
        const snap = getDistrictSnap();
        const bDef = getDistrictBldById(snap, bId);
        if (!bDef) return;
        distBpDrag = {
          bId,
          bDef,
          startX: e.clientX,
          startY: e.clientY,
          active: false,
          ghostEl: null,
          lastTile: null,
        };
      });
      window.addEventListener("mousemove", (e) => {
        if (!distBpDrag) return;
        if (!distBpDrag.active) {
          if (Math.hypot(e.clientX - distBpDrag.startX, e.clientY - distBpDrag.startY) < 8) return;
          const ulk = opts.onDistrictCheckUnlocked ? opts.onDistrictCheckUnlocked(activeWorldView, distBpDrag.bId) : { unlocked: true };
          if (!ulk?.unlocked) {
            const miss = Array.isArray(ulk?.missing) && ulk.missing.length ? `尚未解鎖：${ulk.missing.join("、")}` : "";
            setEdFb(ulk?.reason || miss || "尚未解鎖這棟藍圖，請先到「🌳 科技樹」研究！", true);
            cleanupDistBpDrag();
            return;
          }
          const snap0 = getDistrictSnap();
          if (distBpDrag.bDef?.maxPerDistrict && countDistPlaced(snap0?.dState, distBpDrag.bId) >= distBpDrag.bDef.maxPerDistrict) {
            setEdFb(`「${distBpDrag.bDef.name}」在每個分鎮限蓋 ${distBpDrag.bDef.maxPerDistrict} 座喔！`, true);
            cleanupDistBpDrag();
            return;
          }
          distBpDrag.active = true;
          const ghost = document.createElement("div");
          ghost.className = "plaza-drag-ghost";
          ghost.innerHTML = `${distBpDrag.bDef.sprite ? `<img src="${escHtml(distBpDrag.bDef.sprite)}" alt="" />` : "🏠"}<span>${escHtml(distBpDrag.bDef.name)}</span>`;
          document.body.appendChild(ghost);
          distBpDrag.ghostEl = ghost;
          document.body.style.cursor = "grabbing";
          opts.richTip?.hide?.();
        }
        if (distBpDrag.ghostEl) {
          distBpDrag.ghostEl.style.left = `${e.clientX}px`;
          distBpDrag.ghostEl.style.top = `${e.clientY}px`;
        }
        const overDock = Boolean(editorDockEl && editorDockEl.contains(e.target));
        if (overDock) {
          distBpDrag.lastTile = null;
          district3d?.clearDragPreview?.();
          district3d?.clearCausalLinks?.();
          refreshDistrictStatusBar(`拖曳「${distBpDrag.bDef.name}」到上方 3D 格線放開即可建造`);
          return;
        }
        const hit = raycastGround(e.clientX, e.clientY);
        const snap = getDistrictSnap();
        const t = hit ? district3d?.worldToTile(hit.x, hit.z) : null;
        if (!t || !snap?.district || !snap?.dState) {
          distBpDrag.lastTile = null;
          district3d?.clearDragPreview?.();
          district3d?.clearCausalLinks?.();
          refreshDistrictStatusBar(`拖曳「${distBpDrag.bDef.name}」至空地格放開即可建造`);
          return;
        }
        const sz = getDistFootprintSize(distBpDrag.bDef);
        const anc = resolveDistAnchor(snap.district, t.r, t.c, sz);
        distBpDrag.lastTile = { r: anc.r, c: anc.c, key: `${anc.r},${anc.c}`, size: sz };
        let fitOk = true;
        let ruleOk = true;
        let msg = "";
        if (opts.onDistrictCheckPlacement) {
          const chk = opts.onDistrictCheckPlacement(activeWorldView, anc.r, anc.c, distBpDrag.bId, "");
          fitOk = chk?.fitOk !== false;
          ruleOk = Boolean(chk?.ok);
          if (!fitOk) {
            msg = `🚫 ${chk?.violations?.[0]?.message || `無法於此放置 ${sz}×${sz} 建築`}`;
          } else {
            msg = chk?.ok
              ? `📍 放開建造「${distBpDrag.bDef.name} (${sz}×${sz})」於 (${anc.r + 1},${anc.c + 1}) · ✅ 立即運作`
              : `📍 放開建造「${distBpDrag.bDef.name} (${sz}×${sz})」於 (${anc.r + 1},${anc.c + 1}) · ⚠️ 條件未滿（可先建造）`;
          }
        } else {
          msg = `📍 放開建造「${distBpDrag.bDef.name} (${sz}×${sz})」於 (${anc.r + 1},${anc.c + 1})`;
        }
        if (hit) district3d?.setDragPreviewPos?.(hit.x, hit.z, fitOk && ruleOk, sz, anc.r, anc.c);
        district3d?.showCausalLinksFor?.(anc.r, anc.c, distBpDrag.bId);
        refreshDistrictStatusBar(msg, !fitOk);
      });
      window.addEventListener("mouseup", () => {
        if (!distBpDrag) return;
        const drag = distBpDrag;
        const wasActive = drag.active;
        const tile = drag.lastTile;
        cleanupDistBpDrag();
        if (!wasActive) return;
        distBpDragJustEnded = true;
        setTimeout(() => { distBpDragJustEnded = false; }, 80);
        if (!tile) {
          refreshDistrictStatusBar();
          return;
        }
        const res = opts.onDistrictBuild?.(activeWorldView, tile.r, tile.c, drag.bId);
        if (res?.ok) {
          distArmedBldId = "";
          distRelocateFromKey = "";
          distSelectedKey = res.anchorKey || tile.key;
          district3d?.clearArchitectBeacon?.();
          renderEditorPalette();
          updateDistrictEditorBar();
          setEdFb(res.message || `✅ 已建造「${drag.bDef.name} (${tile.size || 1}×${tile.size || 1})」！`);
        } else {
          renderEditorPalette();
          updateDistrictEditorBar();
          setEdFb(res?.error || "此處無法建造該建築", true);
        }
      });
      const cleanDefName = (def) => {
        const parts = String(def?.label || "").split(" ");
        return (parts.slice(1).join(" ") || def?.label || "").trim();
      };
      const highlightEdMatches = (q) => {
        const norm = String(q || "").trim();
        edPaletteEl.querySelectorAll("[data-add-prop]").forEach((btn) => {
          const def = PROP_CATALOG[btn.dataset.addProp];
          const nm = cleanDefName(def);
          btn.classList.toggle("is-match", Boolean(norm && nm.startsWith(norm)));
        });
      };
      renderEditorPalette();
      edPaletteEl.addEventListener("wheel", (e) => {
        if (edPaletteEl.scrollWidth <= edPaletteEl.clientWidth + 1) return;
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
          e.preventDefault();
          edPaletteEl.scrollLeft += e.deltaY * 1.1;
        }
      }, { passive: false });
      edPaletteEl.addEventListener("click", async (e) => {
        if (e.target.closest('[data-tt-trigger="click"]')) return;
        const addScBtn = e.target.closest("[data-dist-add-sc]");
        if (addScBtn && activeWorldView !== "plaza") {
          e.stopPropagation();
          const [kind, type] = String(addScBtn.dataset.distAddSc || "").split(":");
          const price = Math.max(0, Math.floor(Number(addScBtn.dataset.scPrice || 60)));
          const myDoll = myIndex >= 0 ? dolls[myIndex] : null;
          const baseX = myDoll ? myDoll.root.position.x + 4.5 : 52;
          const baseZ = myDoll ? myDoll.root.position.z : 12;
          if (!isPlazaAdmin) {
            const MAX_PERSONAL_SCENERY = 60;
            const curPersonal = district3d?.getPersonalScenery?.(activeWorldView) || [];
            if (curPersonal.length >= MAX_PERSONAL_SCENERY) {
              setEdFb(`🌲 此分鎮個人裝飾已達上限（${MAX_PERSONAL_SCENERY}/${MAX_PERSONAL_SCENERY}），可先刪除部分舊裝飾（退 50%）再購買喔！`, true);
              return;
            }
            if (typeof opts.onDistrictSceneryCharge === "function") {
              const charged = opts.onDistrictSceneryCharge(activeWorldView, { kind, type, price });
              if (!charged?.ok) {
                setEdFb(charged?.error || `金幣不足！需要 ${price} 🪙`, true);
                return;
              }
            }
            const newId = district3d?.addSceneryProp?.(kind, type, baseX, baseZ, { isPersonal: true, cost: price });
            if (newId) {
              distSelectedScId = newId;
              const pList = district3d?.getPersonalScenery?.(activeWorldView) || [];
              opts.onDistrictScenerySave?.(activeWorldView, pList);
              setEdFb(`✅ 已購買「${addScBtn.querySelector(".plaza-ed-name")?.textContent || ""}」（-${price}🪙）！可拖曳擺在主要格子外側。`);
              updateDistrictEditorBar();
              wake();
            } else {
              // 建立失敗時退還已扣金幣
              if (price > 0) opts.onDistrictScenerySave?.(activeWorldView, district3d?.getPersonalScenery?.(activeWorldView) || [], price);
              setEdFb("⚠️ 此裝飾暫時無法建立，已全額退回金幣。", true);
            }
            return;
          }
          const newId = district3d?.addSceneryProp?.(kind, type, baseX, baseZ);
          if (newId) {
            distSelectedScId = newId;
            setEdFb(`✅ 已新增「${addScBtn.querySelector(".plaza-ed-name")?.textContent || ""}」！直接拖曳移動位置，編完按「📌 存預設」。`);
            updateDistrictEditorBar();
            wake();
          }
          return;
        }
        const saveScBtn = e.target.closest("[data-dist-save-scenery]");
        if (saveScBtn && isPlazaAdmin && activeWorldView !== "plaza") {
          e.stopPropagation();
          const edits = district3d?.getSceneryEdits?.(activeWorldView);
          saveScBtn.disabled = true;
          saveScBtn.textContent = "⏳ 儲存中…";
          try {
            if (typeof opts.onSaveDistrictScenery === "function") {
              await opts.onSaveDistrictScenery(activeWorldView, edits);
            }
            setEdFb("📌 已將目前分鎮的週遭景物佈置存為全站預設！");
          } catch (err) {
            setEdFb(err?.message || "雲端儲存失敗（已暫存本機）", true);
          } finally {
            saveScBtn.disabled = false;
            saveScBtn.textContent = "📌 存為全站預設";
          }
          return;
        }
        const resetScBtn = e.target.closest("[data-dist-reset-scenery]");
        if (resetScBtn && isPlazaAdmin && activeWorldView !== "plaza") {
          e.stopPropagation();
          const ok = window.ttConfirm
            ? await window.ttConfirm("確定要還原這個分鎮的週遭景物到原始預設嗎？（需再按「存為全站預設」才會覆蓋雲端）", { title: "還原週遭景物", okText: "確定還原", cancelText: "取消", danger: true })
            : true;
          if (!ok) return;
          district3d?.resetSceneryEdits?.(activeWorldView);
          distSelectedScId = "";
          updateDistrictEditorBar();
          setEdFb("↺ 已還原原始週遭景物。");
          wake();
          return;
        }
        const distBuyBtn = e.target.closest("[data-dist-buy]");
        const distBldBtn = e.target.closest("[data-dist-bld]");
        if (distBuyBtn || distBldBtn) {
          e.stopPropagation();
          if (distBpDragJustEnded) {
            distBpDragJustEnded = false;
            return;
          }
          const bId = distBuyBtn?.dataset.distBuy || distBldBtn?.dataset.distBld;
          const snap = getDistrictSnap();
          const bDef = getDistrictBldById(snap, bId);
          const ulk = opts.onDistrictCheckUnlocked ? opts.onDistrictCheckUnlocked(activeWorldView, bId) : { unlocked: true };
          if (!ulk?.unlocked) {
            const miss = Array.isArray(ulk?.missing) && ulk.missing.length ? `尚未解鎖：${ulk.missing.join("、")}` : "";
            setEdFb(ulk?.reason || miss || "尚未解鎖這棟藍圖，請先到「🌳 科技樹」研究！", true);
            return;
          }
          if (bDef?.maxPerDistrict && countDistPlaced(snap?.dState, bId) >= bDef.maxPerDistrict) {
            setEdFb(`「${bDef.name}」在每個分鎮限蓋 ${bDef.maxPerDistrict} 座喔！`, true);
            return;
          }
          const selEmpty = getSelectedEmptyTileInfo(snap);
          if (!selEmpty) {
            showPickEmptyTileAlert(bDef?.name || "");
            return;
          }
          const res = opts.onDistrictBuild?.(activeWorldView, selEmpty.r, selEmpty.c, bId);
          if (res?.ok) {
            distArmedBldId = "";
            distRelocateFromKey = "";
            distSelectedKey = res.anchorKey || selEmpty.key;
            district3d?.clearArchitectBeacon?.();
            renderEditorPalette();
            updateDistrictEditorBar();
            setEdFb(res.message || `✅ 已建造「${bDef?.name || bId}」！`);
          } else {
            setEdFb(res?.error || "此處無法建造該建築", true);
          }
          return;
        }
        const distHintBtn = e.target.closest("[data-dist-hint]");
        if (distHintBtn) {
          e.stopPropagation();
          handleDistHintTrigger(distHintBtn);
          return;
        }
        const btn = e.target.closest("[data-add-prop]");
        if (!btn) return;
        e.stopPropagation();
        const type = btn.dataset.addProp;
        const nm = cleanDefName(PROP_CATALOG[type]);
        if (typeof opts.onRequestBuyProp === "function") {
          const res = opts.onRequestBuyProp(type, PROP_CATALOG[type]);
          const ok = typeof res === "object" && res !== null ? Boolean(res.ok) : Boolean(res);
          if (!ok) {
            setEdFb((typeof res === "object" && res?.error) ? res.error : `金幣不夠買「${nm}」喔！`, true);
            return;
          }
        }
        addPropFromCatalog(type);
        renderEditorPalette();
        setEdFb(`✅ 已擺放「${nm}」！雙擊可拖曳移動。`);
      });
      if (edTypeInput) {
        let edComposing = false;
        edTypeInput.addEventListener("paste", (e) => {
          e.preventDefault();
          setEdFb("🛡️ 請不要用貼上的喔！", true);
        });
        edTypeInput.addEventListener("compositionstart", () => { edComposing = true; });
        edTypeInput.addEventListener("compositionend", () => {
          edComposing = false;
          highlightEdMatches(edTypeInput.value);
        });
        edTypeInput.addEventListener("input", () => {
          if (!edComposing) highlightEdMatches(edTypeInput.value);
        });
        edTypeInput.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key !== "Enter" || edComposing || e.isComposing) return;
          e.preventDefault();
          const val = edTypeInput.value.trim();
          if (!val) return;
          if (val === "預覽" || val === "模擬預覽") {
            setPreviewFullDefault(!previewFullDefault);
            edTypeInput.value = "";
            setEdFb(previewFullDefault ? "👀 已開啟模擬預覽" : "🙈 已結束模擬預覽");
            return;
          }
          if (val === "離開" || val === "完成" || val === "完成離開") {
            edTypeInput.value = "";
            setEditorDockVisible(false);
            return;
          }
          if (val === "刪除" && selectedPropId) {
            edDeleteBtn?.click();
            edTypeInput.value = "";
            setEdFb("🗑️ 已刪除選取的物件");
            return;
          }
          if (val === "旋轉" && selectedPropId) {
            edRotateBtn?.click();
            edTypeInput.value = "";
            setEdFb("↻ 已旋轉選取的物件");
            return;
          }
          if (val === "放大" && selectedPropId) {
            edScaleUpBtn?.click();
            edTypeInput.value = "";
            setEdFb("＋ 已放大選取的物件");
            return;
          }
          if (val === "縮小" && selectedPropId) {
            edScaleDownBtn?.click();
            edTypeInput.value = "";
            setEdFb("－ 已縮小選取的物件");
            return;
          }
          if (val === "隱藏" || val === "顯示") {
            edHideDollsBtn?.click();
            edTypeInput.value = "";
            setEdFb("👁️ 已切換顯示／隱藏角色");
            return;
          }
          // Verb + number shortcode: 購買 1 / 擺放 1 / 1
          let hit = null;
          const numMatch = val.match(/^(?:購買|擺放|新增|買)?\s*(\d+)$/);
          if (numMatch) {
            const idx = Number(numMatch[1]) - 1;
            const catEntries = Object.entries(PROP_CATALOG).filter(([, def]) => def.cat === activeEdCat && !def.hideInPalette);
            if (idx >= 0 && idx < catEntries.length) hit = catEntries[idx];
          }
          if (!hit) {
            hit = Object.entries(PROP_CATALOG).find(([, def]) => !def.hideInPalette && cleanDefName(def) === val);
          }
          if (!hit) {
            setEdFb(`找不到「${val}」，可打「購買 1」或名稱（也可打「預覽／旋轉／放大／縮小／刪除／離開」）`, true);
            return;
          }
          const [type, def] = hit;
          const hitName = cleanDefName(def);
          if (activeEdCat !== def.cat) {
            activeEdCat = def.cat;
            renderEditorPalette();
          }
          if (typeof opts.onRequestBuyProp === "function") {
            const res = opts.onRequestBuyProp(type, def);
            const ok = typeof res === "object" && res !== null ? Boolean(res.ok) : Boolean(res);
            if (!ok) {
              setEdFb((typeof res === "object" && res?.error) ? res.error : `金幣不夠買「${hitName}」喔！`, true);
              return;
            }
          }
          addPropFromCatalog(type);
          renderEditorPalette();
          edTypeInput.value = "";
          highlightEdMatches("");
          setEdFb(`✅ 已擺放「${hitName}」！雙擊可拖曳移動。`);
        });
      }
    }
    if (edCollapseBtn && editorDockEl) {
      edCollapseBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const collapsed = editorDockEl.classList.toggle("is-collapsed");
        edCollapseBtn.textContent = collapsed ? "▼ 展開" : "▲ 收合";
      });
    }
    if (editBtn) {
      editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (opts.readOnly) return;
        editMode = !editMode;
        if (!editMode) selectedPropId = "";
        updateEditorUI();
      });
    }
    let hideDolls = false;
    if (edHideDollsBtn) {
      edHideDollsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        hideDolls = !hideDolls;
        edHideDollsBtn.classList.toggle("is-active", hideDolls);
        edHideDollsBtn.textContent = hideDolls ? "🙈" : "👁️";
        edHideDollsBtn.title = hideDolls ? "顯示全部角色" : "隱藏全部角色";
        for (let i = 0; i < dolls.length; i++) {
          dolls[i].root.visible = !hideDolls;
          if (hideDolls) {
            dolls[i].wrapEl.style.opacity = "0";
            dolls[i]._lastVis = false;
          }
        }
      });
    }
    if (edScSaveBtn) edScSaveBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!isPlazaAdmin || activeWorldView === "plaza") return;
      const edits = district3d?.getSceneryEdits?.(activeWorldView);
      edScSaveBtn.disabled = true;
      edScSaveBtn.textContent = "⏳ 儲存中…";
      try {
        if (typeof opts.onSaveDistrictScenery === "function") {
          await opts.onSaveDistrictScenery(activeWorldView, edits);
        }
        edScSaveBtn.textContent = "✅ 已儲存";
        setTimeout(() => { if (edScSaveBtn) edScSaveBtn.textContent = "📌 存預設"; }, 1400);
      } catch (err) {
        setEdFeedback(err?.message || "雲端儲存失敗（已暫存本機）", true);
        edScSaveBtn.textContent = "📌 存預設";
      } finally {
        edScSaveBtn.disabled = false;
      }
    });
    if (edScResetBtn) edScResetBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!isPlazaAdmin || activeWorldView === "plaza") return;
      const ok = window.ttConfirm
        ? await window.ttConfirm("確定要還原這個分鎮的週遭景物到原始預設嗎？（需再按「存預設」才會覆蓋雲端）", { title: "還原週遭景物", okText: "確定還原", cancelText: "取消", danger: true })
        : true;
      if (!ok) return;
      district3d?.resetSceneryEdits?.(activeWorldView);
      distSelectedScId = "";
      updateDistrictEditorBar();
      wake();
    });
    if (edScaleDownBtn) edScaleDownBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeWorldView !== "plaza" && distEdTab === "scenery" && distSelectedScId) {
        district3d?.scaleScenery?.(distSelectedScId, -0.15);
        if (!isPlazaAdmin) opts.onDistrictScenerySave?.(activeWorldView, district3d?.getPersonalScenery?.(activeWorldView) || []);
        wake();
        return;
      }
      scaleSelectedProp(-0.15);
    });
    if (edScaleUpBtn) edScaleUpBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeWorldView !== "plaza" && distEdTab === "scenery" && distSelectedScId) {
        district3d?.scaleScenery?.(distSelectedScId, 0.15);
        if (!isPlazaAdmin) opts.onDistrictScenerySave?.(activeWorldView, district3d?.getPersonalScenery?.(activeWorldView) || []);
        wake();
        return;
      }
      scaleSelectedProp(0.15);
    });
    if (edDistUpgradeBtn) edDistUpgradeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeWorldView === "plaza" || !distSelectedKey) return;
      const [r, c] = distSelectedKey.split(",").map(Number);
      const res = opts.onDistrictUpgrade?.(activeWorldView, r, c);
      if (res?.ok) setEdFeedback(res.message || "⭐ 升星成功！");
      else setEdFeedback(res?.error || "升星條件不足", true);
      renderEditorPalette();
      updateDistrictEditorBar();
    });
    if (edDistRelocateBtn) edDistRelocateBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeWorldView === "plaza" || !distSelectedKey) return;
      distRelocateFromKey = distRelocateFromKey === distSelectedKey ? "" : distSelectedKey;
      updateDistrictEditorBar();
    });
    if (edDistDemolishBtn) edDistDemolishBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (activeWorldView === "plaza" || !distSelectedKey) return;
      const [r, c] = distSelectedKey.split(",").map(Number);
      const res = await opts.onDistrictDemolish?.(activeWorldView, r, c);
      if (res?.ok) {
        distSelectedKey = "";
        distRelocateFromKey = "";
        setEdFeedback(res.message || "🧱 已拆除並退還 50% 原料！");
      } else if (res?.error) {
        setEdFeedback(res.error, true);
      }
      renderEditorPalette();
      updateDistrictEditorBar();
    });
    if (edRotateBtn) edRotateBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeWorldView !== "plaza" && distEdTab === "scenery" && distSelectedScId) {
        district3d?.rotateScenery?.(distSelectedScId, Math.PI / 8);
        if (!isPlazaAdmin) opts.onDistrictScenerySave?.(activeWorldView, district3d?.getPersonalScenery?.(activeWorldView) || []);
        setEdFeedback("↻ 已旋轉景物！");
        wake();
        return;
      }
      if (activeWorldView !== "plaza" && distSelectedKey) {
        const nextYaw = district3d?.rotateBuildingVisual?.(distSelectedKey, Math.PI / 4) ?? 0;
        opts.onDistrictRotate?.(activeWorldView, distSelectedKey, nextYaw);
        setEdFeedback("↻ 已旋轉建築朝向！");
        wake();
        return;
      }
      rotateSelectedProp();
    });
    if (edDeleteBtn) edDeleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeWorldView !== "plaza" && distEdTab === "scenery" && distSelectedScId) {
        const res = district3d?.deleteScenery?.(distSelectedScId);
        distSelectedScId = "";
        updateDistrictEditorBar();
        if (res?.isPersonal && !isPlazaAdmin) {
          const refund = Math.floor(Number(res.cost || 0) * 0.5);
          opts.onDistrictScenerySave?.(activeWorldView, district3d?.getPersonalScenery?.(activeWorldView) || [], refund);
          setEdFeedback(`🗑️ 已移除個人裝飾${refund > 0 ? `（退還 ${refund} 🪙）` : ""}。`);
        } else {
          setEdFeedback("🗑️ 已移除景物（記得按「存預設」套用全站）。");
        }
        wake();
        return;
      }
      deleteSelectedProp();
    });
    if (edResetBtn) {
      edResetBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (isGameMode) {
          setPreviewFullDefault(!previewFullDefault);
          return;
        }
        const ok = window.ttConfirm
          ? await window.ttConfirm("確定要還原小鎮為預設佈置嗎？自訂新增與移動的物件將會清除。", { title: "還原預設佈置", okText: "確定還原", cancelText: "取消", danger: true })
          : window.confirm("確定要還原小鎮為預設佈置嗎？自訂新增與移動的物件將會清除。");
        if (!ok) return;
        try { localStorage.removeItem(SCENE_EDITS_KEY); } catch {}
        sceneEdits = { moved: {}, deleted: [], added: [] };
        if (typeof opts.onSaveSceneEdits === "function") opts.onSaveSceneEdits(null);
        selectedPropId = "";
        editMode = false;
        updateEditorUI();
        mountPapercraftMiiPlaza(containerEl, items, { ...opts, sceneEdits: null });
      });
    }
    if (edCloseBtn) {
      edCloseBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setEditorDockVisible(false);
      });
    }
    if (edClearBtn) {
      if (isGameMode && !isPlazaAdmin) edClearBtn.style.display = "none";
      edClearBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (isGameMode && !isPlazaAdmin) return;
        const ok = window.ttConfirm
          ? await window.ttConfirm("確定要清空目前廣場的所有物件嗎？（之後可隨時點「預設」還原）", { title: "清空廣場物件", okText: "確定清空", cancelText: "取消", danger: true })
          : window.confirm("確定要清空目前廣場的所有物件嗎？（之後可隨時點「預設」還原）");
        if (!ok) return;
        for (const [id, rec] of editableProps.entries()) {
          world.remove(rec.group);
          if (rec.obstacle) {
            const oi = OBSTACLES.indexOf(rec.obstacle);
            if (oi >= 0) OBSTACLES.splice(oi, 1);
          }
          if (!rec.isUserAdded && !sceneEdits.deleted.includes(id)) {
            sceneEdits.deleted.push(id);
          }
        }
        propPickables.length = 0;
        editableProps.clear();
        sceneEdits.moved = {};
        sceneEdits.added = [];
        saveSceneEdits();
        selectedPropId = "";
        updateEditorUI();
      });
    }

    const pickPropAtPointer = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return "";
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(propPickables, false);
      return hits.length > 0 && hits[0].object.userData.propId ? hits[0].object.userData.propId : "";
    };

    const pickAtPointer = (clientX, clientY) => {
      if (activeWorldView !== "plaza") return -1;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return -1;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      return hits.length > 0 && hits[0].object.userData.dollIndex != null ? hits[0].object.userData.dollIndex : -1;
    };

    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const groundHit = new THREE.Vector3();
    const raycastGround = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.ray.intersectPlane(groundPlane, groundHit) ? groundHit : null;
    };

    const projectCleanDrop = (d, gx, gz) => {
      let nx = Math.max(-50, Math.min(50, gx));
      let nz = Math.max(-38.5, Math.min(24.5, gz));
      if (d.item.isChampion && !(isGameMode && d.item.isMe) && Math.hypot(nx, nz + 5.2) < 4.2) {
        const rad = Math.min(1.5, Math.hypot(nx, nz + 5.2));
        const ang = Math.atan2(nz + 5.2, nx);
        return { x: Math.cos(ang) * rad, y: 1.0, z: -5.2 + Math.sin(ang) * rad * 0.85 };
      }
      for (let pass = 0; pass < 3; pass++) {
        for (let k = 0; k < OBSTACLES.length; k++) {
          const o = OBSTACLES[k];
          const ox = nx - o.x, oz = nz - o.z;
          const od = Math.hypot(ox, oz);
          const minR = o.r + DOLL_RADIUS + 0.1;
          if (od < minR) {
            const ang = od > 0.001 ? Math.atan2(oz, ox) : 0.7;
            nx = o.x + Math.cos(ang) * minR;
            nz = o.z + Math.sin(ang) * minR;
          }
        }
        if (isInRiverWater(nx, nz)) {
          const safe = clampOutOfRiver(nx, nz, nx, nz >= riverCenterZ(nx) ? -16 : -26);
          nx = safe.x; nz = safe.z;
        }
        // Let the player be dropped onto railway tracks to trigger the traffic-safety train launch gag!
        const isPlayerDoll = Boolean(isGameMode && myIndex >= 0 && d === dolls[myIndex]);
        if (!isPlayerDoll && nz > -33.3 && nz < -28.6) nz = nz >= -31 ? -28.4 : -33.5;
      }
      nx = Math.max(-50, Math.min(50, nx));
      nz = Math.max(-38.5, Math.min(24.5, nz));
      return { x: nx, y: bridgeHeightAt(nx, nz), z: nz };
    };

    const finishDollDrag = (mode) => {
      if (turningDollIdx < 0) return;
      const d = dolls[turningDollIdx];
      turningDollIdx = -1;
      turnGuide.visible = false;
      if (!d) return;
      if (dragMoved && mode === "move_doll") {
        const drop = projectCleanDrop(d, d.root.position.x, d.root.position.z);
        d.root.position.set(drop.x, drop.y, drop.z);
        d.bodyPivot.position.y = 0;
        d.isSlacking = false;
        d.state = "work";
        d.stateTimer = 3.2 + Math.random() * 2.5;
        d.workFacing = d.facing;
        if (d.jobProp) d.jobProp.visible = true;
        d.isHoverBubble = false;
        d.emoteType = "cheer_jump"; d.emoteTimer = 0.7;
        showSpeechBubble(d, "哇～飛起來啦！降落成功！✨", 2.8);
      } else if (dragMoved && mode === "turn_doll") {
        d.state = "directed_walk";
        d.isSlacking = false;
        d.directedAngle = d.facing;
        d.directedTimer = 8.0;
        if (d.jobProp) d.jobProp.visible = true;
        d.isHoverBubble = false;
        showSpeechBubble(d, "出發！往這個方向前進！🚶✨", 2.8);
      } else {
        triggerClickInteract(d.idx);
      }
    };

    let lastHoverPickMs = 0;
    let lastTouchInteractionMs = 0;
    const onWheel = (e) => {
      if (e.target && e.target.closest && e.target.closest(".plaza-editor-dock, .plaza-top-actions")) return;
      e.preventDefault();
      if (theaterEvent || godzillaEvent) theaterUserCamUntil = performance.now() + 5000;
      targetDist = Math.max(MIN_DIST, Math.min(MAX_DIST, targetDist + e.deltaY * 0.048));
    };
    const onContextMenu = (e) => { e.preventDefault(); e.stopPropagation(); };
    const onMouseDown = (e) => {
      if (performance.now() - lastTouchInteractionMs < 500) return;
      if (e.button === 1) { e.preventDefault(); dragMode = "pan"; dragMoved = false; lastPx = e.clientX; lastPy = e.clientY; stageEl.classList.add("is-panning"); return; }
      if (e.target.closest(".plaza-top-actions, .plaza-hud-bar, .plaza-editor-dock")) return;
      if (editMode && activeWorldView !== "plaza" && distEdTab === "scenery" && e.button === 0) {
        const rect = canvas.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const sid = district3d?.pickSceneryAtRay?.(raycaster, { onlyPersonal: !isPlazaAdmin }) || "";
        if (sid) {
          distSelectedScId = sid;
          distDraggingScId = sid;
          district3d?.selectSceneryById?.(sid);
          updateDistrictEditorBar();
          dragMode = "move_dist_sc";
          dragMoved = false;
          lastPx = e.clientX; lastPy = e.clientY;
          stageEl.classList.add("is-dragging");
          return;
        }
      }
      if (editMode && activeWorldView !== "plaza" && e.button === 0 && distSelectedKey) {
        const gHit = raycastGround(e.clientX, e.clientY);
        const tile = district3d?.pickTileFromWorldPoint(gHit);
        const ak = tile ? (district3d?.getAnchorKeyByTile?.(tile.key) || tile.key) : "";
        if (tile && ak === distSelectedKey && district3d?.getBuildingGroupByKey?.(ak)) {
          distDraggingKey = ak;
          dragMode = "move_dist_bld";
          dragMoved = false;
          lastPx = e.clientX; lastPy = e.clientY;
          stageEl.classList.add("is-dragging");
          return;
        }
      }
      if (editMode && activeWorldView === "plaza" && e.button === 0 && selectedPropId) {
        const hitPropId = pickPropAtPointer(e.clientX, e.clientY);
        if (hitPropId && hitPropId === selectedPropId) {
          draggingPropId = hitPropId;
          dragMode = "move_prop";
          dragMoved = false;
          lastPx = e.clientX; lastPy = e.clientY;
          stageEl.classList.add("is-dragging");
          return;
        }
      }
      const lblBtn = e.target.closest(".plaza-label");
      const hitIdx = activeWorldView !== "plaza" ? -1 : (lblBtn ? parseInt(lblBtn.dataset.dollIdx || "-1", 10) : pickAtPointer(e.clientX, e.clientY));
      if (e.button === 2) {
        e.preventDefault();
        // Right-click hold on a resident turns them 360° in place!
        if (hitIdx >= 0 && dolls[hitIdx]) {
          dragMode = "turn_doll"; turningDollIdx = hitIdx; dragMoved = false;
          lastPx = e.clientX; lastPy = e.clientY;
          stageEl.classList.add("is-dragging");
        }
        return;
      }
      if (e.button === 0) {
        if (hitIdx >= 0 && dolls[hitIdx]) {
          dragMode = "move_doll";
          turningDollIdx = hitIdx;
          dragMoved = false;
          lastPx = e.clientX; lastPy = e.clientY;
          stageEl.classList.add("is-dragging");
        } else {
          dragMode = "pan";
          dragMoved = false;
          lastPx = e.clientX; lastPy = e.clientY;
          stageEl.classList.add("is-panning");
        }
      }
    };
    const distHoverTip = document.createElement("div");
    distHoverTip.id = "districtHoverTip";
    distHoverTip.className = "plaza-dist-hover-tip hidden";
    distHoverTip.setAttribute("role", "tooltip");
    if (stageEl) stageEl.appendChild(distHoverTip);
    let lastDistTipKey = "";
    const hideDistrictHoverTip = () => {
      if (!distHoverTip.classList.contains("hidden")) {
        distHoverTip.classList.add("hidden");
      }
      lastDistTipKey = "";
    };
    const updateDistrictHoverTip = (tile, clientX, clientY) => {
      if (!tile || activeWorldView === "plaza" || opts.isPaused?.() || dragMode) {
        hideDistrictHoverTip();
        return;
      }
      const snap = getDistrictSnap();
      if (!snap?.district || !snap?.dState) {
        hideDistrictHoverTip();
        return;
      }
      const dist = snap.district;
      const dState = snap.dState;
      const isUnl = Boolean(dState.unlockedCells?.[tile.key]);
      const placed = dState.placed?.[tile.key] || null;
      const tr = snap.evalRes?.tileResults?.[tile.key] || null;
      const contentKey = `${dist.districtId}:${tile.key}:${isUnl ? 1 : 0}:${placed?.buildingId || ""}:${tr?.active ? 1 : 0}:${tr?.level || 0}`;
      if (contentKey !== lastDistTipKey) {
        lastDistTipKey = contentKey;
        const coordTxt = fmtDistCoord(dist, tile.r, tile.c);
        if (!isUnl) {
          distHoverTip.className = "plaza-dist-hover-tip is-fog";
          distHoverTip.innerHTML = `<div class="pdht-head"><span>🌫️ <b>神祕迷霧地塊</b></span><span class="pdht-coord">${escHtml(coordTxt)}</span></div>
            <div class="pdht-badge">尚未開墾</div>
            <div class="pdht-desc">點「🏗️ 建設 → 開墾迷霧」即可揭曉地形並擴建城鎮！</div>`;
        } else {
          const tKey = dist.terrainMap?.[tile.r]?.[tile.c] || "plain";
          const tMeta = dist.terrainMeta?.[tKey] || { name: "肥沃平地", icon: "🌿", desc: "可建造地塊" };
          const bonusMap = {
            mineral: { txt: "💎 稅收 +25%", cls: "is-mineral" },
            coast: { txt: "🏖️ 繁榮度 +20%", cls: "is-coast" },
            highland: { txt: dist.subject === "science" ? "⛰️ 風電最佳選址" : "⛰️ 稀有高地加成", cls: "is-highland" },
            river: { txt: "🌊 提供水源／水力（不可蓋樓）", cls: "is-river" },
            plain: { txt: "✨ 一般可建空地", cls: "is-plain" },
          };
          const bonus = bonusMap[tKey] || bonusMap.plain;
          let bldHtml = "";
          if (placed?.buildingId) {
            const bDef = getDistrictBldById(snap, placed.buildingId);
            if (bDef) {
              const lv = Math.max(1, Number(tr?.level || placed.level || 1));
              const stHtml = tr?.active
                ? `<em class="is-ok">🟢 +${tr.tileCoins}🪙/回</em>`
                : `<em class="is-warn">⚠️ 停擺中</em>`;
              bldHtml = `<div class="pdht-bld"><span><b>${escHtml(bDef.name)}</b> ★Lv.${lv}</span>${stHtml}</div>`;
            }
          }
          distHoverTip.className = `plaza-dist-hover-tip is-terr-${escHtml(tKey)}`;
          distHoverTip.innerHTML = `<div class="pdht-head"><span>${escHtml(tMeta.icon || "🌿")} <b>${escHtml(tMeta.name)}</b></span><span class="pdht-coord">${escHtml(coordTxt)}</span></div>
            <div class="pdht-badge ${bonus.cls}">${bonus.txt}</div>
            ${tMeta.desc ? `<div class="pdht-desc">${escHtml(tMeta.desc)}</div>` : ""}
            ${bldHtml}`;
        }
      }
      distHoverTip.classList.remove("hidden");
      const sRect = stageEl.getBoundingClientRect();
      const tW = distHoverTip.offsetWidth || 210;
      const tH = distHoverTip.offsetHeight || 86;
      let lx = clientX - sRect.left + 16;
      let ly = clientY - sRect.top + 14;
      if (lx + tW + 12 > sRect.width) lx = Math.max(8, clientX - sRect.left - tW - 14);
      if (ly + tH + 12 > sRect.height) ly = Math.max(8, clientY - sRect.top - tH - 12);
      distHoverTip.style.left = `${Math.round(lx)}px`;
      distHoverTip.style.top = `${Math.round(ly)}px`;
    };
    const onStageMouseLeave = () => {
      district3d?.setHoverWorldPoint?.(null);
      hideDistrictHoverTip();
    };
    if (stageEl) stageEl.addEventListener("mouseleave", onStageMouseLeave);

    const onMouseMove = (e) => {
      if (performance.now() - lastTouchInteractionMs < 500) return;
      if (dragMode === "move_dist_sc" && distDraggingScId) {
        const dx = e.clientX - lastPx, dy = e.clientY - lastPy;
        if (Math.hypot(dx, dy) > 3) dragMoved = true;
        lastPx = e.clientX; lastPy = e.clientY;
        if (dragMoved) {
          const hit = raycastGround(e.clientX, e.clientY);
          if (hit) {
            district3d?.moveScenery?.(distDraggingScId, hit.x, hit.z, { clampOutside: !isPlazaAdmin });
            wake();
          }
        }
        return;
      }
      if (dragMode === "move_dist_bld" && distDraggingKey) {
        const dx = e.clientX - lastPx, dy = e.clientY - lastPy;
        if (Math.hypot(dx, dy) > 4) dragMoved = true;
        lastPx = e.clientX; lastPy = e.clientY;
        if (dragMoved) {
          const hit = raycastGround(e.clientX, e.clientY);
          const snap = getDistrictSnap();
          const t = hit ? district3d?.worldToTile(hit.x, hit.z) : null;
          const bId = snap?.dState?.placed?.[distDraggingKey]?.buildingId || "";
          const bDef = getDistrictBldById(snap, bId);
          const sz = getDistFootprintSize(bDef);
          const anc = t && snap?.district ? resolveDistAnchor(snap.district, t.r, t.c, sz) : null;
          let okDrop = Boolean(anc && `${anc.r},${anc.c}` !== distDraggingKey);
          if (okDrop && opts.onDistrictCheckPlacement && bId) {
            const chk = opts.onDistrictCheckPlacement(activeWorldView, anc.r, anc.c, bId, distDraggingKey);
            okDrop = Boolean(chk?.fitOk !== false && chk?.ok);
          }
          if (hit && anc) district3d?.setDragPreviewPos?.(hit.x, hit.z, okDrop, sz, anc.r, anc.c);
          else district3d?.clearDragPreview?.();
          if (anc && bId) district3d?.showCausalLinksFor?.(anc.r, anc.c, bId);
          else district3d?.clearCausalLinks?.();
        }
        return;
      }
      if (dragMode === "move_prop" && draggingPropId) {
        const dx = e.clientX - lastPx, dy = e.clientY - lastPy;
        if (Math.hypot(dx, dy) > 3) dragMoved = true;
        lastPx = e.clientX; lastPy = e.clientY;
        if (dragMoved) {
          const hit = raycastGround(e.clientX, e.clientY);
          if (hit) movePropTo(draggingPropId, hit.x, hit.z, false);
        }
        return;
      }
      if (dragMode === "move_doll" && turningDollIdx >= 0) {
        const dx = e.clientX - lastPx, dy = e.clientY - lastPy;
        if (Math.hypot(dx, dy) > 4) dragMoved = true;
        lastPx = e.clientX; lastPy = e.clientY;
        const d = dolls[turningDollIdx];
        if (d && dragMoved) {
          const hit = raycastGround(e.clientX, e.clientY);
          if (hit) {
            const nx = Math.max(-50, Math.min(50, hit.x));
            const nz = Math.max(-38.5, Math.min(24.5, hit.z));
            const mvx = nx - d.root.position.x;
            if (Math.abs(mvx) > 0.04) d.facing = Math.max(-0.55, Math.min(0.55, mvx * 0.4));
            d.root.position.x = nx;
            d.root.position.z = nz;
            d.root.position.y = bridgeHeightAt(nx, nz);
            d.root.rotation.y = d.facing;
            turnGuide.visible = true;
            turnGuide.position.set(nx, d.root.position.y + 0.16, nz);
            turnGuide.rotation.y = d.facing;
          }
        }
        return;
      }
      if (dragMode === "turn_doll" && turningDollIdx >= 0) {
        const dx = e.clientX - lastPx, dy = e.clientY - lastPy;
        if (Math.hypot(dx, dy) > 4) dragMoved = true;
        lastPx = e.clientX; lastPy = e.clientY;
        const d = dolls[turningDollIdx];
        if (d && dragMoved) {
          d.facing += dx * 0.022;
          d.root.rotation.y = d.facing;
          turnGuide.visible = true;
          turnGuide.position.set(d.root.position.x, d.root.position.y + 0.16, d.root.position.z);
          turnGuide.rotation.y = d.facing;
        }
        return;
      }
      if (dragMode === "pan") {
        const dx = e.clientX - lastPx, dy = e.clientY - lastPy;
        if (Math.hypot(dx, dy) > 3) {
          dragMoved = true;
          if (theaterEvent || godzillaEvent) theaterUserCamUntil = performance.now() + 5000;
        }
        lastPx = e.clientX; lastPy = e.clientY;
        panFocusByScreenDelta(dx, dy);
        return;
      }
      if (e.target.closest("button") || e.target.closest(".plaza-editor-dock") || !stageEl.contains(e.target) || opts.isPaused?.()) {
        district3d?.setHoverWorldPoint(null);
        district3d?.clearCausalLinks?.();
        hideDistrictHoverTip();
        return;
      }
      const nowPick = performance.now();
      if (nowPick - lastHoverPickMs < 40) return;
      lastHoverPickMs = nowPick;
      if (activeWorldView !== "plaza") {
        const gHit = raycastGround(e.clientX, e.clientY);
        const hTile = district3d?.setHoverWorldPoint(gHit);
        updateDistrictHoverTip(hTile, e.clientX, e.clientY);
        if (editMode) {
          const snap = getDistrictSnap();
          const armedId = distRelocateFromKey ? (snap?.dState?.placed?.[distRelocateFromKey]?.buildingId || "") : distArmedBldId;
          if (hTile && armedId && snap?.dState?.unlockedCells?.[hTile.key]) {
            district3d?.showCausalLinksFor?.(hTile.r, hTile.c, armedId);
          } else if (distSelectedKey) {
            const [srs, scs] = distSelectedKey.split(",");
            district3d?.showCausalLinksFor?.(parseInt(srs, 10), parseInt(scs, 10));
          } else {
            district3d?.clearCausalLinks?.();
          }
        }
        canvas.style.cursor = hTile ? "pointer" : "default";
        return;
      }
      const hitIdx = pickAtPointer(e.clientX, e.clientY);
      canvas.style.cursor = hitIdx >= 0 ? "grab" : "default";
      if (hitIdx !== hoveredIdx) { hoveredIdx = hitIdx; if (pinnedIdx < 0) syncHighlight(hoveredIdx); }
    };
    const onMouseUp = (e) => {
      if (performance.now() - lastTouchInteractionMs < 500) { dragMode = null; return; }
      if (!dragMode) return;
      hideDistrictHoverTip();
      const prevMode = dragMode; dragMode = null;
      stageEl.classList.remove("is-dragging", "is-panning");
      if (prevMode === "move_dist_sc") {
        distDraggingScId = "";
        if (dragMoved && !isPlazaAdmin && activeWorldView !== "plaza") {
          opts.onDistrictScenerySave?.(activeWorldView, district3d?.getPersonalScenery?.(activeWorldView) || []);
        }
        return;
      }
      if (prevMode === "move_dist_bld") {
        district3d?.clearDragPreview?.();
        const fromKey = distDraggingKey;
        distDraggingKey = "";
        if (fromKey && dragMoved) {
          const hit = raycastGround(e.clientX, e.clientY);
          const tile = district3d?.pickTileFromWorldPoint(hit);
          if (tile && tile.key !== fromKey) {
            const [fr, fc] = fromKey.split(",").map(Number);
            const res = opts.onDistrictRelocate?.(activeWorldView, fr, fc, tile.r, tile.c);
            if (res?.ok) {
              distSelectedKey = res.anchorKey || tile.key;
              setEdFeedback(res.message || "✅ 已拖曳搬遷完成！");
            } else {
              setEdFeedback(res?.error || "無法搬遷到該格", true);
            }
            renderEditorPalette();
            updateDistrictEditorBar();
          } else {
            district3d?.clearCausalLinks?.();
            if (distSelectedKey) {
              const [srs, scs] = distSelectedKey.split(",");
              district3d?.showCausalLinksFor?.(parseInt(srs, 10), parseInt(scs, 10));
            }
          }
        } else if (fromKey && !dragMoved) {
          const [r, c] = fromKey.split(",").map(Number);
          handleDistrictEditTileClick({ r, c, key: fromKey });
        }
        return;
      }
      if (prevMode === "move_prop") {
        if (draggingPropId && dragMoved) {
          const rec = editableProps.get(draggingPropId);
          if (rec) movePropTo(draggingPropId, rec.x, rec.z, true);
        }
        draggingPropId = "";
        return;
      }
      if (prevMode === "move_doll" || prevMode === "turn_doll") {
        finishDollDrag(prevMode);
        return;
      }
      if (prevMode === "pan" && !dragMoved && !e.target.closest("button")) {
        if (activeWorldView !== "plaza") {
          const gHit = raycastGround(e.clientX, e.clientY);
          const tile = district3d?.pickTileFromWorldPoint(gHit);
          if (tile) {
            if (editMode) handleDistrictEditTileClick(tile);
            else opts.onDistrictTileClick?.(tile, activeWorldView);
            return;
          }
        }
        if (editMode) {
          if (activeWorldView !== "plaza") { distSelectedKey = ""; renderEditorPalette(); updateDistrictEditorBar(); }
          else selectProp("");
        }
        if (pinnedIdx >= 0) { pinnedIdx = -1; hoveredIdx = -1; updateSelectedSummonBtn(-1); syncHighlight(-1); }
      }
    };

    let lastTouchTapMs = 0;
    let lastTouchTapPropId = "";
    let touchState = null;
    const onTouchStart = (e) => {
      lastTouchInteractionMs = performance.now();
      if (e.target.closest(".plaza-top-actions, .plaza-hud-bar, .plaza-editor-dock")) return;
      if (e.touches.length === 1 && editMode && activeWorldView !== "plaza" && distEdTab === "scenery") {
        const t = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        pointerNdc.x = ((t.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((t.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const sid = district3d?.pickSceneryAtRay?.(raycaster, { onlyPersonal: !isPlazaAdmin }) || "";
        if (sid) {
          distSelectedScId = sid;
          distDraggingScId = sid;
          district3d?.selectSceneryById?.(sid);
          updateDistrictEditorBar();
          touchState = { mode: "move_dist_sc", moved: false, lx: t.clientX, ly: t.clientY };
          dragMode = "move_dist_sc"; dragMoved = false;
          return;
        }
      }
      if (e.touches.length === 1 && editMode && activeWorldView !== "plaza" && distSelectedKey) {
        const t = e.touches[0];
        const gHit = raycastGround(t.clientX, t.clientY);
        const tile = district3d?.pickTileFromWorldPoint(gHit);
        const ak = tile ? (district3d?.getAnchorKeyByTile?.(tile.key) || tile.key) : "";
        if (tile && ak === distSelectedKey && district3d?.getBuildingGroupByKey?.(ak)) {
          distDraggingKey = ak;
          touchState = { mode: "move_dist_bld", moved: false, lx: t.clientX, ly: t.clientY };
          dragMode = "move_dist_bld"; dragMoved = false;
          return;
        }
      }
      if (e.touches.length === 1 && editMode && activeWorldView === "plaza") {
        const t = e.touches[0];
        const hitPropId = pickPropAtPointer(t.clientX, t.clientY);
        const nowTap = performance.now();
        if (hitPropId && hitPropId === lastTouchTapPropId && nowTap - lastTouchTapMs < 340) {
          selectProp(hitPropId);
          lastTouchTapMs = 0;
          lastTouchTapPropId = "";
        } else {
          lastTouchTapMs = hitPropId ? nowTap : 0;
          lastTouchTapPropId = hitPropId;
        }
        if (hitPropId && hitPropId === selectedPropId) {
          draggingPropId = hitPropId;
          touchState = { mode: "move_prop", moved: false, lx: t.clientX, ly: t.clientY };
          dragMode = "move_prop"; dragMoved = false;
          return;
        }
      }
      if (e.touches.length === 1) {
        const t = e.touches[0];
        const lblBtn = e.target.closest(".plaza-label");
        const hitIdx = activeWorldView !== "plaza" ? -1 : (lblBtn ? parseInt(lblBtn.dataset.dollIdx || "-1", 10) : pickAtPointer(t.clientX, t.clientY));
        if (hitIdx >= 0 && dolls[hitIdx]) {
          touchState = { mode: "move_doll", moved: false, lx: t.clientX, ly: t.clientY };
          dragMode = "move_doll"; turningDollIdx = hitIdx; dragMoved = false;
        } else {
          touchState = { mode: "pan", moved: false, lx: t.clientX, ly: t.clientY };
          dragMode = "pan";
        }
      } else if (e.touches.length >= 2) {
        if (distDraggingKey) { distDraggingKey = ""; district3d?.clearDragPreview?.(); }
        turningDollIdx = -1; turnGuide.visible = false;
        const [a, b] = [e.touches[0], e.touches[1]];
        touchState = { mode: "pinch", moved: true, dist: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY) };
        dragMode = "pinch";
      }
    };
    const onTouchMove = (e) => {
      if (!touchState) return;
      e.preventDefault();
      if (e.touches.length === 1 && touchState.mode === "move_dist_sc" && distDraggingScId) {
        const t = e.touches[0];
        const dx = t.clientX - touchState.lx, dy = t.clientY - touchState.ly;
        if (Math.hypot(dx, dy) > 4) { touchState.moved = true; dragMoved = true; }
        touchState.lx = t.clientX; touchState.ly = t.clientY;
        if (dragMoved) {
          const hit = raycastGround(t.clientX, t.clientY);
          if (hit) {
            district3d?.moveScenery?.(distDraggingScId, hit.x, hit.z, { clampOutside: !isPlazaAdmin });
            wake();
          }
        }
      } else if (e.touches.length === 1 && touchState.mode === "move_dist_bld" && distDraggingKey) {
        const t = e.touches[0];
        const dx = t.clientX - touchState.lx, dy = t.clientY - touchState.ly;
        if (Math.hypot(dx, dy) > 5) { touchState.moved = true; dragMoved = true; }
        touchState.lx = t.clientX; touchState.ly = t.clientY;
        if (dragMoved) {
          const hit = raycastGround(t.clientX, t.clientY);
          const snap = getDistrictSnap();
          const tile = hit ? district3d?.worldToTile(hit.x, hit.z) : null;
          let okDrop = Boolean(tile && tile.key !== distDraggingKey && snap?.dState?.unlockedCells?.[tile.key] && !snap?.dState?.placed?.[tile.key]?.buildingId && (snap?.district?.terrainMap?.[tile.r]?.[tile.c] !== "river"));
          const bId = snap?.dState?.placed?.[distDraggingKey]?.buildingId || "";
          if (okDrop && opts.onDistrictCheckPlacement && bId) {
            okDrop = Boolean(opts.onDistrictCheckPlacement(activeWorldView, tile.r, tile.c, bId, distDraggingKey)?.ok);
          }
          if (hit) district3d?.setDragPreviewPos?.(hit.x, hit.z, okDrop);
          if (tile && bId) district3d?.showCausalLinksFor?.(tile.r, tile.c, bId);
          else district3d?.clearCausalLinks?.();
        }
      } else if (e.touches.length === 1 && touchState.mode === "move_prop" && draggingPropId) {
        const t = e.touches[0];
        const dx = t.clientX - touchState.lx, dy = t.clientY - touchState.ly;
        if (Math.hypot(dx, dy) > 4) { touchState.moved = true; dragMoved = true; }
        touchState.lx = t.clientX; touchState.ly = t.clientY;
        if (dragMoved) {
          const hit = raycastGround(t.clientX, t.clientY);
          if (hit) movePropTo(draggingPropId, hit.x, hit.z, false);
        }
      } else if (e.touches.length === 1 && touchState.mode === "move_doll" && turningDollIdx >= 0) {
        const t = e.touches[0];
        const dx = t.clientX - touchState.lx, dy = t.clientY - touchState.ly;
        if (Math.hypot(dx, dy) > 5) { touchState.moved = true; dragMoved = true; }
        touchState.lx = t.clientX; touchState.ly = t.clientY;
        const d = dolls[turningDollIdx];
        if (d && dragMoved) {
          const hit = raycastGround(t.clientX, t.clientY);
          if (hit) {
            const nx = Math.max(-50, Math.min(50, hit.x));
            const nz = Math.max(-38.5, Math.min(24.5, hit.z));
            d.root.position.x = nx;
            d.root.position.z = nz;
            d.root.position.y = bridgeHeightAt(nx, nz);
            turnGuide.visible = true;
            turnGuide.position.set(nx, d.root.position.y + 0.16, nz);
            turnGuide.rotation.y = d.facing;
          }
        }
      } else if (e.touches.length === 1 && touchState.mode === "pan") {
        const t = e.touches[0];
        const dx = t.clientX - touchState.lx, dy = t.clientY - touchState.ly;
        if (Math.hypot(dx, dy) > 4) {
          touchState.moved = true;
          if (theaterEvent || godzillaEvent) theaterUserCamUntil = performance.now() + 5000;
        }
        touchState.lx = t.clientX; touchState.ly = t.clientY;
        panFocusByScreenDelta(dx, dy);
      } else if (e.touches.length >= 2) {
        if (theaterEvent || godzillaEvent) theaterUserCamUntil = performance.now() + 5000;
        const [a, b] = [e.touches[0], e.touches[1]];
        const curD = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
        if (touchState.mode !== "pinch") { touchState = { mode: "pinch", moved: true, dist: curD }; return; }
        targetDist = Math.max(MIN_DIST, Math.min(MAX_DIST, targetDist - (curD - touchState.dist) * 0.18));
        touchState.dist = curD;
      }
    };
    const onTouchEnd = (e) => {
      lastTouchInteractionMs = performance.now();
      if (!touchState) return;
      if (touchState.mode === "move_dist_sc") {
        distDraggingScId = "";
        if (touchState.moved && !isPlazaAdmin && activeWorldView !== "plaza") {
          opts.onDistrictScenerySave?.(activeWorldView, district3d?.getPersonalScenery?.(activeWorldView) || []);
        }
        touchState = null;
        dragMode = null;
        return;
      }
      if (touchState.mode === "move_dist_bld") {
        district3d?.clearDragPreview?.();
        const fromKey = distDraggingKey;
        distDraggingKey = "";
        if (fromKey && dragMoved && e.changedTouches.length === 1) {
          const ct = e.changedTouches[0];
          const hit = raycastGround(ct.clientX, ct.clientY);
          const tile = district3d?.pickTileFromWorldPoint(hit);
          if (tile && tile.key !== fromKey) {
            const [fr, fc] = fromKey.split(",").map(Number);
            const res = opts.onDistrictRelocate?.(activeWorldView, fr, fc, tile.r, tile.c);
            if (res?.ok) {
              distSelectedKey = res.anchorKey || tile.key;
              setEdFeedback(res.message || "✅ 已拖曳搬遷完成！");
            } else {
              setEdFeedback(res?.error || "無法搬遷到該格", true);
            }
            renderEditorPalette();
            updateDistrictEditorBar();
          } else {
            district3d?.clearCausalLinks?.();
            if (distSelectedKey) {
              const [srs, scs] = distSelectedKey.split(",");
              district3d?.showCausalLinksFor?.(parseInt(srs, 10), parseInt(scs, 10));
            }
          }
        } else if (fromKey && !dragMoved) {
          const [r, c] = fromKey.split(",").map(Number);
          handleDistrictEditTileClick({ r, c, key: fromKey });
        }
      } else if (touchState.mode === "move_prop") {
        if (draggingPropId && dragMoved) {
          const rec = editableProps.get(draggingPropId);
          if (rec) movePropTo(draggingPropId, rec.x, rec.z, true);
        }
        draggingPropId = "";
      } else if (touchState.mode === "move_doll") {
        finishDollDrag("move_doll");
      } else if (touchState.mode === "pan" && !touchState.moved && e.changedTouches.length === 1) {
        const ct = e.changedTouches[0];
        if (activeWorldView !== "plaza") {
          const gHit = raycastGround(ct.clientX, ct.clientY);
          const tile = district3d?.pickTileFromWorldPoint(gHit);
          if (tile) {
            if (editMode) handleDistrictEditTileClick(tile);
            else opts.onDistrictTileClick?.(tile, activeWorldView);
            if (e.touches.length === 0) { touchState = null; dragMode = null; }
            return;
          }
          if (editMode) {
            distSelectedKey = "";
            renderEditorPalette();
            updateDistrictEditorBar();
          }
        }
        if (pinnedIdx >= 0) { pinnedIdx = -1; hoveredIdx = -1; updateSelectedSummonBtn(-1); syncHighlight(-1); }
      }
      if (e.touches.length === 0) { touchState = null; dragMode = null; }
    };
    const onStageLeave = () => {
      district3d?.setHoverWorldPoint(null);
      if (pinnedIdx < 0 && hoveredIdx >= 0) { hoveredIdx = -1; syncHighlight(-1); }
    };

    dolls.forEach((d, idx) => {
      d.labelEl.addEventListener("mouseenter", () => { hoveredIdx = idx; if (pinnedIdx < 0) syncHighlight(idx); });
      d.labelEl.addEventListener("mouseleave", () => { if (pinnedIdx < 0) { hoveredIdx = -1; syncHighlight(-1); } });
      d.labelEl.addEventListener("click", (e) => { e.stopPropagation(); }); // click handled cleanly by turn_doll mouseup!
    });

    const onSummonBtnClick = (e) => {
      e.stopPropagation();
      if (activeRally) {
        dismissRally(false);
        return;
      }
      const tIdx = parseInt(summonBtn?.dataset.targetIdx || "-1", 10);
      if (tIdx >= 0 && dolls[tIdx]) triggerSummonRally(tIdx);
      else if (myIndex >= 0) triggerSummonRally(myIndex);
      else if (dolls.length > 0) triggerSummonRally(0);
    };
    const onFindMeClick = (e) => {
      e.stopPropagation();
      if (myIndex >= 0) {
        focusOnDoll(myIndex);
      } else {
        const meAll = Array.isArray(opts.allItems) ? opts.allItems.find((it) => it.isMe) : null;
        if (meAll) {
          summonAlienVisitor(meAll, meAll.rank || 21);
        } else if (typeof opts.onFindMeMissing === "function") {
          opts.onFindMeMissing();
        } else if (dolls.length > 0) {
          focusOnDoll(0);
        }
      }
    };
    const onWardrobeClick = (e) => {
      e.stopPropagation();
      const myDoll = myIndex >= 0 ? dolls[myIndex] : null;
      const dollMeta = {
        resolvedConfig: myDoll?.resolvedConfig || null,
        autoPropAtlas: myDoll?.autoPropAtlas || "props",
        autoPropCell: myDoll?.autoPropCell ?? 0,
      };
      if (typeof opts.onOpenWardrobe === "function") {
        opts.onOpenWardrobe(myIndex >= 0 ? items[myIndex] : null, dollMeta);
      } else {
        const targetItem = myIndex >= 0 ? items[myIndex] : items[0];
        openPaperDollWardrobe({
          xp: Number(targetItem?.xp || 0),
          currentConfig: targetItem?.paperDoll || null,
          resolvedConfig: dollMeta.resolvedConfig,
          autoPropAtlas: dollMeta.autoPropAtlas || "props",
          autoPropCell: dollMeta.autoPropCell,
          displayName: targetItem?.fullName || targetItem?.label || "小鎮居民",
          nobilityTitle: targetItem?.nobilityTitle || "平民",
          onSave: (cfg) => { if (myIndex >= 0) updateDollAppearance(myIndex, cfg); },
        });
      }
    };
    const onTimeClick = (e) => {
      e.stopPropagation();
      timeModeIdx = (timeModeIdx + 1) % TIME_MODES.length;
      const tm = TIME_MODES[timeModeIdx];
      if (tm.id === "realtime") simHour = getRealHour();
      else if (tm.hour != null) simHour = tm.hour;
      applyTimeOfDay(simHour);
    };
    const onWardBtnClick = (e) => {
      e.stopPropagation();
      if (activeWardRally) { dismissWardRally(false); return; }
      if (myIndex >= 0 && dolls[myIndex]) triggerWardCuddle(myIndex);
      else if (typeof opts.onFindMeMissing === "function") opts.onFindMeMissing();
    };
    syncExternalSummonBtn();
    syncExternalWardBtn();
    if (summonBtn) summonBtn.addEventListener("click", onSummonBtnClick);
    if (wardBtn) wardBtn.addEventListener("click", onWardBtnClick);
    if (findMeBtn) findMeBtn.addEventListener("click", onFindMeClick);
    if (wardrobeBtn) wardrobeBtn.addEventListener("click", onWardrobeClick);
    let hidePopoverTimer = 0;
    const showTimePopover = () => {
      if (!timePopoverEl) return;
      if (hidePopoverTimer) { clearTimeout(hidePopoverTimer); hidePopoverTimer = 0; }
      if (timePopoverEl.classList.contains("hidden")) {
        syncTimeCountdownTitle(true);
        timePopoverEl.classList.remove("hidden");
        positionTimePopover();
      }
    };
    const hideTimePopover = () => {
      if (!timePopoverEl) return;
      if (isPlazaAdmin) {
        if (hidePopoverTimer) clearTimeout(hidePopoverTimer);
        hidePopoverTimer = setTimeout(() => { timePopoverEl.classList.add("hidden"); }, 320);
      } else {
        timePopoverEl.classList.add("hidden");
      }
    };
    const onTimePopoverMouseDown = (e) => {
      // Prevent timeBtn blur from closing the popover before click completes
      e.preventDefault();
      e.stopPropagation();
    };
    const onTimePopoverClick = (e) => {
      e.stopPropagation();
      if (e.target.closest("[data-ptp-play]")) {
        if (hidePopoverTimer) { clearTimeout(hidePopoverTimer); hidePopoverTimer = 0; }
        timePopoverEl.classList.add("hidden");
        if (editMode) { editMode = false; selectedPropId = ""; updateEditorUI(); }
        triggerTheater();
      } else if (e.target.closest("[data-ptp-next]")) {
        nextTheaterIdx = (nextTheaterIdx + 1) % THEATER_CATALOG.length;
        syncTimeCountdownTitle(true);
      }
    };
    if (timePopoverEl && isPlazaAdmin) {
      timePopoverEl.addEventListener("mouseenter", showTimePopover);
      timePopoverEl.addEventListener("mouseleave", hideTimePopover);
      timePopoverEl.addEventListener("mousedown", onTimePopoverMouseDown);
      timePopoverEl.addEventListener("click", onTimePopoverClick);
    }
    if (timeBtn) {
      timeBtn.addEventListener("click", onTimeClick);
      timeBtn.addEventListener("mouseenter", showTimePopover);
      timeBtn.addEventListener("focus", showTimePopover);
      timeBtn.addEventListener("mouseleave", hideTimePopover);
      timeBtn.addEventListener("blur", hideTimePopover);
    }
    if (theaterSfxBtn) {
      theaterSfxBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        theaterSfxEnabled = !theaterSfxEnabled;
        theaterSfxBtn.classList.toggle("is-sfx-on", theaterSfxEnabled);
        theaterSfxBtn.textContent = theaterSfxEnabled ? "🔊" : "🔇";
        theaterSfxBtn.title = theaterSfxEnabled ? "關閉紙雕劇場音效" : "開啟紙雕劇場音效";
        if (theaterSfxEnabled) playPaperSfx("rustle");
      });
    }
    if (resetBtn) resetBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      targetDist = DEFAULT_DIST;
      targetFocus.set(0, 3.8, -3.5);
    });

    // Block ALL right-click menus across the entire plaza card block (canvas, labels, HUD & tooltip!)
    const blockRoot = containerEl.closest(".card") || containerEl;
    stageEl.addEventListener("wheel", onWheel, { passive: false });
    blockRoot.addEventListener("contextmenu", onContextMenu, true);
    stageEl.addEventListener("contextmenu", onContextMenu, true);
    stageEl.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    stageEl.addEventListener("touchstart", onTouchStart, { passive: true });
    stageEl.addEventListener("touchmove", onTouchMove, { passive: false });
    stageEl.addEventListener("touchend", onTouchEnd);
    stageEl.addEventListener("mouseleave", onStageLeave);

    const onDocClick = (e) => {
      if (e.target && e.target.closest && e.target.closest("#adminCloudTooltip")) return;
      if (pinnedIdx >= 0 && !stageEl.contains(e.target)) {
        pinnedIdx = -1; hoveredIdx = -1; updateSelectedSummonBtn(-1); syncHighlight(-1);
      }
    };
    document.addEventListener("click", onDocClick);

    const onEditorDblClick = (e) => {
      if (!editMode) return;
      if (e.target.closest(".plaza-top-actions, .plaza-hud-bar, .plaza-editor-dock")) return;
      const hitPropId = pickPropAtPointer(e.clientX, e.clientY);
      selectProp(hitPropId);
    };
    stageEl.addEventListener("dblclick", onEditorDblClick);

    const onEditorKeyDown = (e) => {
      if (!editMode) return;
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selectedPropId) {
        e.preventDefault();
        deleteSelectedProp();
      } else if (e.key === "Escape") {
        editMode = false;
        selectedPropId = "";
        updateEditorUI();
      }
    };
    window.addEventListener("keydown", onEditorKeyDown);

    // === 10. ANIMATION LOOP (Train, Clouds, Birds, Day-Night Cycle, Residents!) ===
    let isVisible = true;
    let stageInLayout = true;
    const projVec = new THREE.Vector3();
    let rafId = 0, disposed = false;
    const startMs = performance.now();
    let prevMs = startMs;
    let lastTimeUpdate = 0;
    const canRunLoop = () => !disposed && isVisible && stageInLayout && !document.hidden;
    const resumeLoop = () => {
      stageInLayout = stageEl.offsetParent !== null;
      if (!rafId && canRunLoop()) {
        prevMs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    const io = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
          isVisible = entries.some((en) => en.isIntersecting);
          stageInLayout = stageEl.offsetParent !== null;
          if (isVisible) resumeLoop();
        }, { threshold: 0.02 })
      : null;
    if (io) io.observe(stageEl);
    const onDocVisChange = () => { if (!document.hidden) resumeLoop(); };
    document.addEventListener("visibilitychange", onDocVisChange);

    // Passing Train state machine (passes every ~14s, pauses briefly at Town Station!)
    let trainState = "run"; // "run" | "station" | "wait"
    let trainX = -32;       // starts approaching town so users spot the train quickly!
    let trainDir = 1;
    let trainTimer = 0;
    let stoppedThisPass = false;
    let playerTrainLaunch = null;
    let playerTrainRescueUfo = null;
    let playerTrainMemorialEl = null;
    let playerTrainHitCooldown = 0;
    let playerRiverFall = null;
    let playerRiverFallCooldown = 0;
    let riverRiskAccum = 0;
    const disposeRiverRipple = (rf) => {
      if (rf?.rippleMesh) {
        world.remove(rf.rippleMesh);
        rf.rippleMesh.geometry?.dispose?.();
        rf.rippleMesh.material?.dispose?.();
        rf.rippleMesh = null;
      }
    };
    const createRiverRipple = (wx, wz) => {
      const geo = new THREE.RingGeometry(0.55, 0.95, 28);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(wx, 0.08, wz);
      world.add(mesh);
      return mesh;
    };
    const resolveRiverFall = (mode, paidCoins = 0) => {
      if (!playerRiverFall) return;
      const rf = playerRiverFall;
      if (mode === "self_rescue") {
        rf.phase = "self_jump";
        rf.t = 0;
        playPaperSfx("pop");
        wake();
        return;
      }
      if (mode === "ufo_rescue") {
        const fee = Math.max(0, Math.floor(Number(paidCoins) || 0));
        const lectureLine = fee > 0
          ? `收到 ${fee} 🪙 救援費！河邊濕滑，下次記得保持安全距離喔！`
          : "口袋空空這次先免費吊你上岸，下次河邊一定要小心喔！";
        spawnRescueUfo(rf.safeX, rf.safeZ, rf.dir, lectureLine);
        if (playerTrainRescueUfo) {
          playerTrainRescueUfo.phase = "river_in";
          playerTrainRescueUfo.ufoGroup.position.set(rf.waterX - rf.dir * 26, 16, rf.waterZ - 5);
          if (playerTrainRescueUfo.ufoMsgEl) {
            playerTrainRescueUfo.ufoMsgEl.textContent = fee > 0
              ? `🛸 收到 ${fee} 🪙 救援單！馬上飛去吊你上岸！`
              : "🛸 緊急免費救援出動中！";
          }
        }
        rf.paidCoins = fee;
        rf.lectureLine = lectureLine;
        rf.phase = "ufo_in";
        rf.t = 0;
        playPaperSfx("alert");
        wake();
      }
    };
    const TRAIN_SAFETY_LINES = [
      "交通安全要注意！！",
      "哎呀～不能走鐵軌，交通安全要注意！",
      "火車來了要閃遠一點，交通安全要注意！",
      "下次一定走平交道，交通安全要注意！",
    ];
    const removeMemorialCard = () => {
      if (playerTrainMemorialEl?.parentNode) playerTrainMemorialEl.parentNode.removeChild(playerTrainMemorialEl);
      playerTrainMemorialEl = null;
    };
    const showMemorialCard = () => {
      removeMemorialCard();
      const el = document.createElement("div");
      el.className = "plaza-memorial-card";
      el.textContent = "我們懷念他";
      document.body.appendChild(el);
      playerTrainMemorialEl = el;
    };
    const disposeGuideUfo = () => {
      if (!playerGuideUfo) return;
      const gu = playerGuideUfo;
      playerGuideUfo = null;
      if (gu.ufoGroup) {
        world.remove(gu.ufoGroup);
        gu.ufoGroup.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach((m) => m.dispose?.());
          }
        });
      }
      if (gu.ufoWrapEl?.parentNode) gu.ufoWrapEl.parentNode.removeChild(gu.ufoWrapEl);
      notifyNightVisionState();
    };
    function getNightVisionState() {
      let lampCount = 0;
      let lanternCount = 0;
      if (activeWorldView === "plaza") {
        editableProps.forEach((rec) => {
          if (!rec?.group?.visible) return;
          if (rec.type === "lamp") lampCount += 1;
          else if (rec.type === "hangLantern") lanternCount += 1;
        });
      } else {
        const dLights = district3d?.getNightLightSources?.() || [];
        dLights.forEach((L) => {
          if (L.type === "lamp") lampCount += 1;
          else if (L.type === "hangLantern") lanternCount += 1;
        });
      }
      const guideUfoSecLeft = (playerGuideUfo && playerGuideUfo.phase === "active")
        ? Math.max(0, Math.ceil(playerGuideUfo.secLeft))
        : 0;
      return {
        nightAmt: currentNightAmt,
        isNight: currentNightAmt >= 0.55,
        lampCount,
        lanternCount,
        totalLamps: lampCount + lanternCount,
        guideUfoSecLeft,
      };
    }
    function notifyNightVisionState() {
      if (typeof opts.onNightStateChange === "function") {
        try { opts.onNightStateChange(getNightVisionState()); } catch {}
      }
    }
    const activateAlienGuideLight = (durationSec = 90, paidCoins = null) => {
      const addSec = Math.max(20, Number(durationSec) || 90);
      const feeNote = (paidCoins !== null && paidCoins > 0) ? `成交 ${paidCoins} 🪙！` : "";
      if (playerGuideUfo && playerGuideUfo.phase === "active") {
        playerGuideUfo.secLeft += addSec;
        if (playerGuideUfo.ufoMsgEl) {
          playerGuideUfo.ufoMsgEl.textContent = `🔦 ${feeNote}已續時照明！剩 ${Math.ceil(playerGuideUfo.secLeft)} 秒`;
        }
        notifyNightVisionState();
        wake();
        return getNightVisionState();
      }
      disposeGuideUfo();
      const me = (myIndex >= 0 && dolls[myIndex]) ? dolls[myIndex] : dolls[0];
      const px = me ? me.root.position.x : 0;
      const pz = me ? me.root.position.z : 2;
      const { ufoGroup, beam, cageGroup } = buildAlienUfoAndCage(false);
      cageGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => m.dispose?.());
        }
      });
      ufoGroup.position.set(px - 18, 15, pz - 4);
      beam.visible = true;
      beam.scale.set(1.35, 1.05, 1.35);
      world.add(ufoGroup);
      const ufoWrapEl = document.createElement("div");
      ufoWrapEl.className = "plaza-ufo-wrap";
      ufoWrapEl.innerHTML = `<div class="plaza-ufo-bubble"><span class="plaza-ufo-badge">🛸 外星導引燈</span><span class="plaza-ufo-msg">🔦 ${feeNote}開燈照路囉！江泌別爬屋頂啦～</span></div>`;
      labelsLayer.appendChild(ufoWrapEl);
      playerGuideUfo = {
        phase: "active",
        secLeft: addSec,
        t: 0,
        lastMsgSec: -1,
        ufoGroup,
        beam,
        ufoWrapEl,
        ufoMsgEl: ufoWrapEl.querySelector(".plaza-ufo-msg"),
        exitX: px,
        exitZ: pz,
        dir: Math.random() < 0.5 ? 1 : -1,
      };
      playPaperSfx("pop");
      notifyNightVisionState();
      wake();
      return getNightVisionState();
    };

    const disposeRescueUfo = () => {
      if (!playerTrainRescueUfo) return;
      const ru = playerTrainRescueUfo;
      playerTrainRescueUfo = null;
      if (ru.ufoGroup) {
        world.remove(ru.ufoGroup);
        ru.ufoGroup.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach((m) => m.dispose?.());
          }
        });
      }
      if (ru.ufoWrapEl?.parentNode) ru.ufoWrapEl.parentNode.removeChild(ru.ufoWrapEl);
    };
    const spawnRescueUfo = (dropX, dropZ, dir, line) => {
      disposeRescueUfo();
      const { ufoGroup, beam, cageGroup } = buildAlienUfoAndCage(false);
      // Not a prison visit — dispose unused cage geometry/materials cleanly
      cageGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => m.dispose?.());
        }
      });
      ufoGroup.position.set(dropX - dir * 34, 17, dropZ - 4);
      beam.visible = false;
      world.add(ufoGroup);
      const ufoWrapEl = document.createElement("div");
      ufoWrapEl.className = "plaza-ufo-wrap";
      ufoWrapEl.innerHTML = `<div class="plaza-ufo-bubble"><span class="plaza-ufo-badge">🛸 外星救援隊</span><span class="plaza-ufo-msg">晃啊晃～來救人囉…</span></div>`;
      labelsLayer.appendChild(ufoWrapEl);
      playerTrainRescueUfo = {
        phase: "in", // "in" | "drop" | "lecture" | "out"
        t: 0,
        dropX,
        dropZ,
        dir,
        line,
        ufoGroup,
        beam,
        ufoWrapEl,
        ufoMsgEl: ufoWrapEl.querySelector(".plaza-ufo-msg"),
      };
    };
    const cancelPlayerTrainLaunch = (d) => {
      if (playerTrainLaunch) {
        if (Number.isFinite(playerTrainLaunch.prevDist)) targetDist = playerTrainLaunch.prevDist;
        playerTrainLaunch = null;
        if (d) {
          d.root.visible = true;
          d.bodyPivot.rotation.z = 0;
          d.bodyPivot.position.y = 0;
          d.bodyPivot.scale.set(1, 1, 1);
          d.leftFoot.rotation.x = 0;
          d.rightFoot.rotation.x = 0;
          d.leftArm.rotation.x = 0;
          d.rightArm.rotation.x = 0;
          d.leftArm.rotation.z = 0.12;
          d.rightArm.rotation.z = -0.12;
          d.bubbleEl?.classList.remove("is-train-scream");
          d.bubbleEl?.style.removeProperty("--scream-scale");
          d.bubbleEl?.style.removeProperty("opacity");
        }
      }
      removeMemorialCard();
      disposeRescueUfo();
      if (playerRiverFall) {
        disposeRiverRipple(playerRiverFall);
        if (Number.isFinite(playerRiverFall.prevDist)) targetDist = playerRiverFall.prevDist;
        playerRiverFall = null;
      }
    };

    if (loadingEl) loadingEl.classList.add("hidden");

    const turnTowards = (doll, desiredYaw, speed, dt) => {
      let diff = desiredYaw - doll.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      doll.facing += diff * Math.min(1, dt * speed);
      doll.root.rotation.y = doll.facing;
    };

    // Bulletproof obstacle + bridge + river + train + crowd collision-free movement!
    const moveDollSafely = (d, tx, tz, speed, dt) => {
      let px = d.root.position.x, pz = d.root.position.z;
      // 1. River bridge routing: if crossing north<->south across the river, steer through the nearest bridge!
      let goalX = tx, goalZ = tz;
      const crossingRiver = (pz > -17.2 && tz < -24.8) || (pz < -24.8 && tz > -17.2);
      if (crossingRiver) {
        let bestBx = BRIDGE_XS[0], bestD = Infinity;
        for (let b = 0; b < BRIDGE_XS.length; b++) {
          const bd = Math.abs(px - BRIDGE_XS[b]) + Math.abs(tx - BRIDGE_XS[b]) * 0.4;
          if (bd < bestD) { bestD = bd; bestBx = BRIDGE_XS[b]; }
        }
        if (Math.abs(px - bestBx) > 1.05) {
          goalX = bestBx;
          goalZ = pz > -21 ? -16.6 : -25.4;
        } else {
          goalX = bestBx;
          goalZ = pz > -21 ? -25.6 : -16.4;
        }
      }

      const dx = goalX - px, dz = goalZ - pz;
      const dist = Math.hypot(dx, dz) || 1;
      let vx = dx / dist, vz = dz / dist;

      // 2. Smooth tangential steering around every building, stall, fountain, bush & tree
      for (let k = 0; k < OBSTACLES.length; k++) {
        const o = OBSTACLES[k];
        const ox = px - o.x, oz = pz - o.z;
        const od = Math.hypot(ox, oz) || 0.001;
        const avoidR = o.r + DOLL_RADIUS + 1.35;
        if (od < avoidR) {
          const push = (avoidR - od) / 1.35;
          const rx = ox / od, rz = oz / od;
          // Choose tangent direction aligned with desired heading
          const t1x = -rz, t1z = rx;
          const sign = (t1x * vx + t1z * vz) >= 0 ? 1 : -1;
          vx += (rx * 1.15 + t1x * sign * 0.95) * push;
          vz += (rz * 1.15 + t1z * sign * 0.95) * push;
        }
      }

      // 3. Soft crowd separation from other residents
      for (let j = 0; j < dolls.length; j++) {
        const other = dolls[j];
        if (other === d || other.item.isChampion) continue;
        const ox = px - other.root.position.x, oz = pz - other.root.position.z;
        const od = Math.hypot(ox, oz);
        if (od > 0.001 && od < 2.25) {
          const push = (2.25 - od) * 0.9;
          vx += (ox / od) * push;
          vz += (oz / od) * push;
        }
      }

      const vLen = Math.hypot(vx, vz) || 1;
      let nx = Math.max(-51, Math.min(51, px + (vx / vLen) * speed * dt));
      let nz = Math.max(-39, Math.min(25, pz + (vz / vLen) * speed * dt));

      // 4. Two-pass hard projection: guaranteed ZERO penetration into buildings, water, train, or peers!
      for (let pass = 0; pass < 2; pass++) {
        for (let k = 0; k < OBSTACLES.length; k++) {
          const o = OBSTACLES[k];
          const ox = nx - o.x, oz = nz - o.z;
          const od = Math.hypot(ox, oz);
          const minR = o.r + DOLL_RADIUS;
          if (od < minR) {
            const ang = od > 0.001 ? Math.atan2(oz, ox) : (d.seed % 6.28);
            nx = o.x + Math.cos(ang) * minR;
            nz = o.z + Math.sin(ang) * minR;
          }
        }
        // Keep out of river water unless on a wooden bridge
        if (isInRiverWater(nx, nz)) {
          const safe = clampOutOfRiver(nx, nz, px, pz);
          nx = safe.x; nz = safe.z;
        }
        // Keep clear of the passing papercraft train!
        if (trainState !== "wait" && Math.abs(nx - trainX) < 12.5 && nz > -33.2 && nz < -27.2) {
          nz = pz >= -30.2 ? -27.1 : -33.3;
        }
        // Hard peer separation so residents never merge through one another
        for (let j = 0; j < dolls.length; j++) {
          const other = dolls[j];
          if (other === d || other.item.isChampion) continue;
          const ox = nx - other.root.position.x, oz = nz - other.root.position.z;
          const od = Math.hypot(ox, oz);
          if (od < 1.8) {
            const ang = od > 0.001 ? Math.atan2(oz, ox) : (j * 1.1);
            nx = other.root.position.x + Math.cos(ang) * 1.8;
            nz = other.root.position.z + Math.sin(ang) * 1.8;
          }
        }
      }
      // Final river & track safety guard AFTER peer separation so peers never push anyone into water!
      if (isInRiverWater(nx, nz)) {
        const safe = clampOutOfRiver(nx, nz, px, pz);
        nx = safe.x; nz = safe.z;
      }
      if (trainState !== "wait" && Math.abs(nx - trainX) < 12.5 && nz > -33.2 && nz < -27.2) {
        nz = pz >= -30.2 ? -27.1 : -33.3;
      }

      d.root.position.x = Math.max(-51, Math.min(51, nx));
      d.root.position.z = Math.max(-39, Math.min(25, nz));
      d.root.position.y = bridgeHeightAt(d.root.position.x, d.root.position.z);
      return (vx / vLen) * speed;
    };

    // === ALIEN SPACESHIP + PRISON CAGE VISITOR FOR RANK #21+ ===
    let alienVisit = null;
    const cleanupAlienVisit = () => {
      if (!alienVisit) return;
      const av = alienVisit;
      alienVisit = null;
      dolls.forEach((d) => {
        if (d.state === "alien_watch") {
          d.state = "walk";
          d.watchTarget = null;
          d.target = pickWorkWaypoint(d);
          d.stateTimer = 1.8 + Math.random() * 2.5;
          if (d.jobProp) d.jobProp.visible = true;
        }
      });
      if (av.ufoGroup) world.remove(av.ufoGroup);
      if (av.cageGroup) world.remove(av.cageGroup);
      if (av.visitorDoll?.root) world.remove(av.visitorDoll.root);
      if (av.visitorWrapEl?.parentNode) av.visitorWrapEl.parentNode.removeChild(av.visitorWrapEl);
      if (av.ufoWrapEl?.parentNode) av.ufoWrapEl.parentNode.removeChild(av.ufoWrapEl);
      const cachedMats = new Set(Object.values(sharedCache.mats || {}));
      const cachedGeos = new Set(Object.values(sharedCache.geos || {}));
      [av.ufoGroup, av.cageGroup, av.visitorDoll?.root].forEach((grp) => {
        if (!grp) return;
        grp.traverse((o) => {
          if (o.geometry && !cachedGeos.has(o.geometry)) o.geometry.dispose();
          if (o.material) {
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach((m) => { if (!cachedMats.has(m)) m.dispose(); });
          }
        });
      });
    };

    const buildAlienUfoAndCage = (missingFrontBar = false) => {
      const ufoGroup = new THREE.Group();
      const hullMat = new THREE.MeshStandardMaterial({ color: "#8fa6b5", roughness: 0.45, metalness: 0.35 });
      const rimMat = new THREE.MeshStandardMaterial({ color: "#5e7484", roughness: 0.5, metalness: 0.3 });
      const saucerTop = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.25, 0.55, 24), hullMat);
      saucerTop.castShadow = true;
      const saucerBot = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 1.95, 0.36, 24), rimMat);
      saucerBot.position.y = -0.42;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.32, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: "#b7f0ec", transparent: true, opacity: 0.48, roughness: 0.15 })
      );
      dome.position.y = 0.24;

      // Cute Green Alien Pilot inside dome
      const alienMat = new THREE.MeshStandardMaterial({ color: "#4ade80", roughness: 0.5 });
      const alienHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), alienMat);
      alienHead.position.set(0, 0.72, 0.15);
      const alienBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.45, 12), alienMat);
      alienBody.position.set(0, 0.34, 0.15);
      const eyeMat = new THREE.MeshBasicMaterial({ color: "#111827" });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
      eyeL.position.set(-0.16, 0.76, 0.5);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.16;
      const antStick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6), alienMat);
      antStick.position.set(0, 1.18, 0.15);
      const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: "#fde047" }));
      antTip.position.set(0, 1.35, 0.15);

      // Glowing rim lights
      const lightBulbMat = new THREE.MeshBasicMaterial({ color: "#fde047" });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lightBulbMat);
        bulb.position.set(Math.cos(a) * 2.85, -0.18, Math.sin(a) * 2.85);
        ufoGroup.add(bulb);
      }

      // Tractor Beam Cone
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.9, 6.4, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: "#67e8f9", transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = -3.35;
      beam.visible = false;
      ufoGroup.add(saucerTop, saucerBot, dome, alienHead, alienBody, eyeL, eyeR, antStick, antTip, beam);

      // Taller Prison Cage (囚籠柵欄, y=3.95 top ring so it NEVER covers the student's face!)
      const cageGroup = new THREE.Group();
      const barMat = new THREE.MeshStandardMaterial({ color: "#4b5563", roughness: 0.55, metalness: 0.45 });
      const ringBot = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 8, 16), barMat);
      ringBot.rotation.x = Math.PI / 2;
      ringBot.position.y = 0.08;
      const ringTop = ringBot.clone();
      ringTop.position.y = 3.92;
      cageGroup.add(ringBot, ringTop);
      // Place 8 bars starting off-center from +Z (Math.PI/2); if missingFrontBar, omit the front bar at i=2!
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const isFrontBar = Math.sin(a) > 0.85 && Math.cos(a) < 0.45 && Math.cos(a) > -0.45;
        if (missingFrontBar && isFrontBar) continue;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.85, 8), barMat);
        bar.position.set(Math.cos(a) * 1.25, 2.0, Math.sin(a) * 1.25);
        bar.castShadow = true;
        cageGroup.add(bar);
      }
      return { ufoGroup, beam, cageGroup };
    };

    const setGroupOpacity = (grp, alpha) => {
      if (!grp) return;
      grp.traverse((o) => {
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => {
            if (m._origTransparent === undefined) m._origTransparent = Boolean(m.transparent);
            if (m._origOpacity === undefined) m._origOpacity = m.opacity != null ? m.opacity : 1;
            m.transparent = alpha < 0.99 ? true : m._origTransparent;
            m.opacity = m._origOpacity * alpha;
          });
        }
      });
    };

    const ALIEN_TIME_STEAL_GAGS = [
      { id: "orbit_laps", dur: 6.4, msg: "先繞廣場觀光兩圈，看看你們有沒有在偷懶…（倒數照算喔）" },
      { id: "red_light", dur: 5.4, msg: "前面宇宙紅綠燈塞車，等一下…順便在雲後面測速照相 📸" },
      { id: "parking_fail", dur: 5.8, msg: "抱歉，剛考到飛碟駕照，這停車格有點窄…我倒車重停一下…" },
      { id: "wrong_planet", dur: 5.8, msg: "糟糕，導航設成『打字太慢補練星球』了，掉頭重飛一下！" },
      { id: "tea_break", dur: 5.4, msg: "等一下，本監察員先吸兩口珍珠奶茶再放光束…（吸溜）" },
      { id: "ufo_update", dur: 5.6, msg: "飛碟系統強制更新中 99%…卡住了，先扣你幾秒當電費！" },
      { id: "selfie_stop", dur: 5.2, msg: "等一下，這個山谷小鎮角度太美了，我先自拍打卡一下 ✌️" },
    ];
    const ALIEN_BANTER_PAIRS = [
      { q: "不是放風30秒嗎，怎麼少了這麼多？", a: "超空間飛船很耗電的，先扣幾秒當燃料費很合理吧！" },
      { q: "你剛才在天上繞圈圈也在扣我時間嗎？！", a: "那叫『高空看風景服務』，沒多收你金幣已經很客氣囉！" },
      { q: "放風還要待在籠子裡喔，這樣好擠喔！", a: "怕你趁亂跑去麵包店偷啃可頌，這叫安全護欄啦！" },
      { q: "我可以先去買個奶油可頌再回去嗎？", a: "飛船上有太空餅乾跟白開水，回去慢慢吃個夠！" },
      { q: "等一下！我剛才在農田有打對兩句喔！", a: "哇～兩句？那多賞你 0.5 秒聞聞櫻花香味，不謝！" },
      { q: "為什麼前 16 名可以在廣場自由散步？", a: "人家打字超勤勞賺 XP 呀！下次衝進前 16 名就換你走紅毯！" },
      { q: "救命呀！這個籠子裡連注音鍵盤都沒有！", a: "正好讓你動動手指練空打，回家打字一定飛快喔！" },
      { q: "外星人大大，我明天一定會認真練習打字啦！", a: "少來這套！上次你也這樣說，結果跑去逛市集換衣服！" },
      { q: "這籠子的欄杆涼涼的，好想喝一杯櫻花溫茶～", a: "心裡默念『我愛打字』三次，馬上就感覺暖呼呼的囉！" },
      { q: "可是我今天已經把一顆草莓種到 100% 了耶！", a: "種草莓很棒沒錯，但前 16 名可不會等你慢慢收成喔！" },
      { q: "能不能讓我跟廣場上的第一名打聲招呼再走？", a: "想打招呼？多去各間店聊天賺經驗值，下次自己走過來！" },
      { q: "等等！我的金幣跟魔法故事書忘了帶上飛船！", a: "放心，本監察員會幫你保管，衝進前 16 名就全部還你！" },
    ];

    const summonAlienVisitor = (item, rankNum = 17) => {
      if (!item || activeWorldView !== "plaza") return false;
      cleanupAlienVisit();
      dismissRally(true);
      dismissWardRally(true);
      const spotX = 0.0;
      const spotZ = 5.5;
      const ufoHoverY = 6.2;
      const missingFrontBar = Math.random() < 0.4;
      const { ufoGroup, beam, cageGroup } = buildAlienUfoAndCage(missingFrontBar);
      const visitorDoll = createDieCutPaperDoll(THREE, P2, P3, paper, item, Math.max(16, rankNum - 1), sharedCache, wcAtlases);
      // Clone materials on visitorDoll so fading it in/out NEVER affects shared plaza resident materials!
      visitorDoll.root.traverse((o) => {
        if (o.material) {
          if (Array.isArray(o.material)) o.material = o.material.map((m) => m.clone());
          else o.material = o.material.clone();
        }
      });

      ufoGroup.position.set(-22, 22, -8);
      cageGroup.position.set(spotX, 5.2, spotZ);
      visitorDoll.root.position.set(spotX, 5.2, spotZ);
      cageGroup.visible = false;
      visitorDoll.root.visible = false;
      setGroupOpacity(cageGroup, 0);
      setGroupOpacity(visitorDoll.root, 0);
      world.add(ufoGroup, cageGroup, visitorDoll.root);

      // All other residents (except Champion on dais) step back into an outer spectator circle!
      const spectators = dolls.filter((d) => !d.item.isChampion);
      spectators.forEach((d, idx) => {
        const ang = (idx / Math.max(1, spectators.length)) * Math.PI * 2 + 0.35;
        const rad = 9.4 + (idx % 3) * 1.45;
        const rawTx = Math.max(-46, Math.min(46, spotX + Math.cos(ang) * rad));
        const rawTz = Math.max(-15, Math.min(22, spotZ + Math.sin(ang) * rad * 0.85));
        // Always snap watchTarget to a walkable clear spot so spectators never jitter against obstacles!
        const clearPos = findClearNear(rawTx, rawTz, 10);
        d.state = "alien_watch";
        d.isSlacking = false;
        d.watchArrived = false;
        d.watchTimer = 0;
        d.watchTarget = clearPos ? clearPos.clone() : new THREE.Vector3(d.root.position.x, 0, d.root.position.z);
        if (d.jobProp) d.jobProp.visible = false;
      });

      const visitorWrapEl = document.createElement("div");
      visitorWrapEl.className = "plaza-label-wrap is-visitor";
      visitorWrapEl.style.opacity = "0";
      visitorWrapEl.innerHTML = `
        <div class="plaza-bubble hidden"></div>
        <div class="plaza-label"><span class="pl-rank-tag" style="background:rgba(245,158,11,0.18); border-color:rgba(245,158,11,0.55); color:#fde68a;">#${rankNum}</span><span class="pl-name">${escHtml(item.label || item.displayName || item.fullName || "同學")}</span></div>
      `;
      labelsLayer.appendChild(visitorWrapEl);
      const visitorBubbleEl = visitorWrapEl.querySelector(".plaza-bubble");

      const ufoWrapEl = document.createElement("div");
      ufoWrapEl.className = "plaza-ufo-wrap";
      ufoWrapEl.innerHTML = `<div class="plaza-ufo-bubble"><span class="plaza-ufo-badge">🛸 外星監察員（放風 30s）</span><span class="plaza-ufo-msg">準備空降放風…</span></div>`;
      labelsLayer.appendChild(ufoWrapEl);

      const ufoBadgeEl = ufoWrapEl.querySelector(".plaza-ufo-badge");
      const ufoMsgEl = ufoWrapEl.querySelector(".plaza-ufo-msg");

      const gag = ALIEN_TIME_STEAL_GAGS[Math.floor(Math.random() * ALIEN_TIME_STEAL_GAGS.length)];
      const banter = ALIEN_BANTER_PAIRS[Math.floor(Math.random() * ALIEN_BANTER_PAIRS.length)];

      alienVisit = {
        phase: "ufo_enter",
        t: 0,
        totalT: 0,
        landT: 0,
        dialogStep: 0,
        missingFrontBar,
        escaped: false,
        escapeTarget: new THREE.Vector3(spotX + (Math.random() > 0.5 ? 7.2 : -7.2), 0, spotZ + 4.4),
        gag,
        banter,
        spotX,
        spotZ,
        ufoHoverY,
        ufoGroup,
        beam,
        cageGroup,
        visitorDoll,
        visitorWrapEl,
        visitorBubbleEl,
        ufoWrapEl,
        ufoBadgeEl,
        ufoMsgEl,
      };

      targetFocus.set(spotX, 2.8, spotZ);
      targetDist = 66;
      if (typeof opts.onLeaveItem === "function") opts.onLeaveItem();
    };

    const _gzLastIdx = {};
    const pickGzLine = (key, arr) => {
      if (!arr || !arr.length) return "";
      if (arr.length === 1) return arr[0];
      let idx = Math.floor(Math.random() * arr.length);
      if (_gzLastIdx[key] === idx) idx = (idx + 1) % arr.length;
      _gzLastIdx[key] = idx;
      return arr[idx];
    };
    const GODZILLA_ENTER_LINES = [
      "吼吼吼──！哥哥沒空，今天由弟弟吉古拉來鬧小鎮！",
      "嘎吼──！聞到香香麵包味，我吉古拉來逛街囉！",
      "咚咚咚！這座紙雕小鎮看起來好好玩喔──！",
      "吼──！誰把我的點心藏在農田裡面啦？",
      "嘿嘿～今天輪到吉古拉當小鎮大怪獸啦！",
    ];
    const GODZILLA_ROAR_LINES = [
      "吼──！我要把你們的草莓和可頌通通找出來！",
      "嘎吼！大家跑這麼快，是不是去搭高鐵啊？",
      "嘿嘿～踩一下地板，連風車都在跟我打招呼呢！",
      "吼吼！別躲在屋子後面啦，快出來陪我玩！",
      "哇哈！小鎮廣場真寬敞，最適合跳大腳怪獸舞！",
    ];
    const GODZILLA_EVAC_RUNNER_LINES = [
      "吉古拉來了！快躲進屋子＆去車站避難！🚂",
      "救命呀～大腳丫踩過來了，大家快散開！",
      "麵包還沒打包啊！先跑去北邊火車站再說！",
      "哇～房子都在搖晃了，快找安全的地方躲好！",
      "呼叫喵喵站長，快開車門讓我們上車呀！",
    ];
    const GODZILLA_EVAC_HELPER_LINES = [
      "別傻站著發呆啦，快跟我一起跑！",
      "快快快，記得把隨身水壺也帶上！",
      "不要回頭看啦，先躲好保護自己最要緊！",
      "這邊這邊！往廣場旁邊跑比較安全喔！",
      "快站起來呀，英雄等一下就會出手幫忙！",
    ];
    const GODZILLA_CHAMP_READY_LINES = [
      "大家都安全了…該換我上場守護小鎮啦！",
      "哼！想搗蛋？先過我這個打字勇者這一關！",
      "深呼吸、放輕鬆…現在換我保護大家的家園！",
      "不准踩壞大家的作物和花朵，看我的！",
      "小鎮是我們一起蓋的，絕不讓你亂鬧！",
    ];
    const GODZILLA_SURPRISE_LINES = [
      "咦！？你怎麼突然變大了一截！？",
      "哇啊啊！這隻紙雕勇者會長高喔！？",
      "等、等等！你剛剛不是還小小一隻嗎？",
      "吼？不公平！怎麼有人偷偷變大隻啦！",
      "哎呀！氣勢這麼強，害我有點緊張了…",
    ];
    const GODZILLA_DECLARE_LINES = [
      "「守護小鎮，打字出發！」快拿紙鞭趕走牠！",
      "「雙手放好，勇敢迎戰！」紙雕勇士登場！",
      "不准偷吃農田草莓，看我的超強紙鞭！",
      "這座小鎮最不怕怪獸，因為我們都很勇敢！",
      "準備好了嗎？用最棒的打字力量守護大家！",
    ];
    const GODZILLA_SCARED_WHIP_LINES = [
      "等等…那是什麼紙鞭？不要過來啊！！",
      "哇！看起來揮起來啪啪響，好可怕喔！",
      "救命呀～哥哥沒告訴我這鎮上有勇士啊！",
      "先、先等一下，我只是想聞聞可頌而已啦！",
      "你拿著鞭子笑得這麼開心，我腳有點軟…",
    ];
    const GODZILLA_HIT_CHAMP_LINES = [
      "這次打中啦！快離開紙雕小鎮！",
      "呼～剛才是熱身，這一鞭才算數喔！",
      "小鎮的農田和花朵，由我們來守護！",
      "想留下來？除非你乖乖學會打字禮儀！",
      "再不退後，大家就要一起打字趕跑你囉！",
    ];
    const GODZILLA_HIT_GZ_LINES = [
      "哎呦喂呀！這紙鞭打得好痛喔──！",
      "嗚哇！好啦好啦，我承認你們超團結的！",
      "等一下！讓我揉揉尾巴再吵架啦！",
      "嘎嗚～這個小鎮的勇者怎麼這麼難纏！",
      "可惡，差點就被你趕回後山去了！",
    ];
    const GODZILLA_STANDOFF_LINES = [
      "哼！想趕我走？快打字證明你們很厲害啊──！",
      "嘎吼！有本事就快把下面的句子打出來吧！",
      "嘿嘿～打字夠快我才肯乖乖回家喔！",
      "別發呆啦！時間滴答滴答在走呢──！",
      "我倒要看看，這個小鎮誰的打字最強！",
      "只要你們成功打出句子，我就馬上溜走！",
    ];
    const GODZILLA_DEFEATED_LINES = [
      "別打字了～打得我都眼花了，我回家去啦…",
      "嗚哇！你們打字太快了，吉古拉認輸啦！",
      "好啦好啦，我不踩農田了，先回後山睡覺去！",
      "投降投降！下次要來我一定先買門票啦！",
      "好強的打字力量～這片鱗片送給你們當紀念！",
      "我先閃人囉，你們的小鎮真的很棒！",
    ];
    const GODZILLA_WIN_GZ_LINES = [
      "嘎吼──！哈哈我偷吃成功溜走啦！",
      "嘿嘿～這次算我小勝一場，下次再來玩！",
      "耶～順手撞到一個角落，我快溜囉！",
      "哇哈哈，時間到囉，下次打快一點啊！",
      "滿載而歸！我先回後山慢慢散步啦～",
    ];
    const GODZILLA_VICTORY_CHAMP_LINES = [
      "太棒啦！大家一起守護了紙雕小鎮！✨",
      "哇呼！吉古拉被我們的打字力量嚇跑囉！",
      "平安無事！快回各間店繼續開心探險吧！",
      "大家今天超級勇敢，給你一個大大的讚！",
      "耶！農田和房子都好好的，我們真厲害！",
    ];
    const GODZILLA_RETURN_LINES = [
      "耶！吉古拉終於回家囉，小鎮又變安靜了！",
      "還好大家打字超快，房子和花都平平安安！",
      "剛才真的好刺激喔，我們是最強小鎮團隊！",
      "太好了，可以回去繼續種草莓跟買麵包囉！",
      "吉古拉留下一片閃亮鱗片耶，真可愛！",
    ];
    const THEATER_SLANG = {
      npc: ["快逃啊！", "危險！快閃開！", "這邊有狀況！"],
      auraUp: ["⚡ 氣場全開！", "👑 勇者登場！", "🔥 全力守護！"],
      auraDown: ["😅 哎呀揮空！", "💦 差一點點！"],
      questionMark: ["咦？剛才怎麼了？", "真的假的啦？", "加油加油！"],
      tierTop: ["✨ 完美命中！", "🔥 超級精彩！", "🌟 太厲害啦！"],
      tea: ["外面風超大，我這邊歲月靜好 🍵", "颱風眼喝珍奶好爽～"],
      windCtrl: ["我卡住了啦——！", "風太大吹不回來——！"],
      iceCool: ["剛在天上看到屋頂…真冰涼", "這風吹得…真～冰～涼～"],
      sixSeven: ["這題直接當機～ 🤷", "量角器也救不了～"],
      qin: ["城裡真的沒人，麥鬧啦！", "我就在這彈琴，有種進來啊！"],
      editedLike: ["✅ 訂正完畢，直接滿分", "📝 老師點讚，超派訂正"],
      danDiao: ["🥚 蛋雕！", "錯字直接蛋雕！"],
      soldOut: ["排了半天，結果涼去…", "剛好賣完，心態直接炸裂！"],
      baoDe: ["穩的，下一鍋馬上好！", "安啦，這鍋我罩得住！"],
      fanumTax: ["順手偷吃一口，真香～", "這口先幫你試毒啦～"],
      trueLan: ["觸爛！", "太中肯了，觸爛！"],
      quakeAlert: ["剛晃那一下是誰在跺腳？！", "快找掩護！地震來啦！"],
      delulu: ["我家房子剛剛是在跳健康操嗎？", "剛晃那下是地基伸懶腰吧？"],
    };
    const pickSlang = (key) => {
      const arr = THEATER_SLANG[key] || [""];
      return arr[Math.floor(Math.random() * arr.length)];
    };
    const tvRefFlag = (ex, k) => Boolean(ex?.flags?.[k]);
    const pickTheaterHero = (_id, champIdx) => ({ hero: dolls[champIdx], heroIdx: champIdx });
    const createGodzillaMesh = () => {
      const piece = P2.drawnPiece((gg, ink) => {
        // Thick paper tail
        gg.fillStyle = ink("#2e5f58");
        P2.draw2.poly(gg, [[-1.6, 0.3], [-4.6, 0.15], [-5.2, 0.65], [-3.8, 1.45], [-1.2, 2.5]]);
        // Glowing dorsal spikes along back/tail
        gg.fillStyle = ink("#5eead4", "print");
        [[-3.6, 1.35], [-2.5, 2.1], [-1.95, 3.0], [-1.6, 4.1], [-1.3, 5.2], [-1.05, 6.2]].forEach(([sx, sy]) => {
          P2.draw2.poly(gg, [[sx, sy - 0.35], [sx - 0.85, sy + 0.15], [sx + 0.05, sy + 0.55]]);
        });
        // Heavy kaiju torso & thighs
        gg.fillStyle = ink("#366c63");
        P2.draw2.poly(gg, [[-1.7, 1.4], [-1.4, 5.2], [-0.4, 6.8], [1.2, 6.4], [1.55, 3.6], [1.35, 1.3]]);
        // Stomping legs
        gg.fillStyle = ink("#2c5a53");
        P2.draw2.poly(gg, [[-1.35, 0], [-0.2, 0], [-0.25, 2.1], [-1.45, 2.1]]);
        P2.draw2.poly(gg, [[0.3, 0], [1.65, 0], [1.4, 2.1], [0.25, 2.1]]);
        // Belly ridges
        gg.fillStyle = ink("#7aa89a", "print");
        P2.draw2.poly(gg, [[0.1, 1.6], [0.95, 1.6], [1.22, 4.4], [0.4, 4.6]]);
        // Small roaring arms
        gg.fillStyle = ink("#3f7c72");
        P2.draw2.poly(gg, [[0.9, 4.4], [2.25, 4.05], [2.35, 4.55], [1.1, 5.05]]);
        // Roaring head & jaw
        gg.fillStyle = ink("#366c63");
        P2.draw2.poly(gg, [[-0.75, 6.0], [1.65, 6.3], [2.65, 7.15], [1.85, 7.75], [0.2, 7.85], [-0.85, 7.1]]);
        // Lower jaw open roar
        gg.fillStyle = ink("#2a5750");
        P2.draw2.poly(gg, [[0.5, 6.25], [2.3, 5.85], [2.45, 6.35], [0.9, 6.65]]);
        // Crisp white teeth
        gg.fillStyle = ink("#fffdf6", "print");
        for (let tx = 1.05; tx <= 2.25; tx += 0.35) {
          P2.draw2.poly(gg, [[tx, 6.55], [tx + 0.14, 6.3], [tx + 0.28, 6.58]]);
        }
        // Fierce yellow kaiju eye
        gg.fillStyle = ink("#fde047", "print");
        P2.draw2.ell(gg, 1.15, 7.18, 0.24, 0.17);
        gg.fillStyle = ink("#182026", "print");
        P2.draw2.ell(gg, 1.22, 7.18, 0.08, 0.12);
      }, { w: 8.6, h: 8.4, res: 40, name: "godzilla" });
      const card = P3.makeCard(piece[0], { paint: piece[1], paper, thickness: 0.26, ink: "#243a36", pxPerUnit: 22, seed: 991, back: "mirror" });
      card.scale.setScalar(1.65);
      card.castShadow = true;
      return card;
    };

    const createWhipMesh = () => {
      // IMPORTANT: fromDrawing() uses x in [-w/2, +w/2] and y in [0, h] (all y must be >= 0!).
      const gripX = 4.3;
      const gripY = 2.35;
      const piece = P2.drawnPiece((gg, ink) => {
        // Tapered S-curved braided golden-brown paper whip lash from brass collar (3.55) to tip (-4.45)
        const steps = 18;
        const upper = [];
        const lower = [];
        const centerPts = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = 3.55 + (-4.45 - 3.55) * t;
          const y = gripY + Math.sin(t * Math.PI * 2.1) * (0.32 + t * 0.48) + t * 0.08;
          const halfW = 0.25 * (1 - t) + 0.068 * t;
          centerPts.push([x, y]);
          upper.push([x, y + halfW]);
          lower.push([x, y - halfW]);
        }
        // Solid outer braided leather silhouette (y strictly inside [1.0, 3.6])
        gg.fillStyle = ink("#9c5a21");
        P2.draw2.poly(gg, upper.concat(lower.reverse()));
        // Lighter golden highlight braid along the whip body (flat printed detail)
        gg.strokeStyle = ink("#e8a94d", "print");
        gg.lineWidth = 0.14;
        gg.lineCap = "round";
        gg.lineJoin = "round";
        gg.beginPath();
        centerPts.forEach(([x, y], idx) => {
          if (idx === 0) gg.moveTo(x, y);
          else gg.lineTo(x, y);
        });
        gg.stroke();
        // Crimson tassel / cracker at the whip tip (cut layer so it stays intact)
        const [tx, ty] = centerPts[centerPts.length - 1];
        gg.fillStyle = ink("#d94f30");
        P2.draw2.poly(gg, [
          [tx + 0.08, ty + 0.08],
          [tx - 0.68, ty + 0.26],
          [tx - 0.56, ty + 0.02],
          [tx - 0.72, ty - 0.22],
          [tx + 0.08, ty - 0.08],
        ]);
        // Leather grip handle at right end centered on (gripX, gripY)
        gg.fillStyle = ink("#5a3418");
        P2.draw2.rect(gg, 3.55, gripY - 0.24, 1.48, 0.48, 0.18);
        // Pommel cap at handle end
        gg.fillStyle = ink("#d4a24c");
        P2.draw2.ell(gg, 5.04, gripY, 0.24, 0.29);
        // Brass guard ring connecting handle and lash
        gg.fillStyle = ink("#e2b44e");
        P2.draw2.rect(gg, 3.42, gripY - 0.30, 0.24, 0.60, 0.09);
        // Subtle grip wrap stripes (print detail)
        gg.fillStyle = ink("#8b5a34", "print");
        for (let k = 0; k < 3; k++) {
          P2.draw2.rect(gg, 3.82 + k * 0.36, gripY - 0.22, 0.12, 0.44, 0.04);
        }
      }, { w: 11.4, h: 4.8, res: 40, name: "whip" });
      const card = P3.makeCard(piece[0], { paint: piece[1], paper, thickness: 0.13, ink: "#3a2416", pxPerUnit: 24, seed: 997, back: "mirror" });
      // Wrap card inside a pivot group centered EXACTLY at the leather grip (gripX, gripY)
      const pivot = new THREE.Group();
      card.position.set(-gripX, -gripY, 0);
      pivot.add(card);
      // Separate snap-impact starburst at whip tip (only shown during whip strike!)
      const starPiece = P2.drawnPiece((gg, ink) => {
        const pts = [];
        const spikes = 8;
        for (let i = 0; i < spikes * 2; i++) {
          const ang = (i / (spikes * 2)) * Math.PI * 2;
          const r = i % 2 === 0 ? 1.15 : 0.46;
          pts.push([Math.cos(ang) * r, 1.5 + Math.sin(ang) * r]);
        }
        gg.fillStyle = ink("#fde047");
        P2.draw2.poly(gg, pts);
        gg.fillStyle = ink("#f97316", "print");
        P2.draw2.ell(gg, 0, 1.5, 0.36, 0.36);
      }, { w: 3.0, h: 3.0, res: 36, name: "whip_star" });
      const snapStarCard = P3.makeCard(starPiece[0], { paint: starPiece[1], paper, thickness: 0.08, ink: "#b45309", pxPerUnit: 22, seed: 998, back: "mirror" });
      snapStarCard.position.set(0, -1.5, 0);
      const snapStar = new THREE.Group();
      snapStar.add(snapStarCard);
      snapStar.position.set(-8.82, 0.33, 0.14);
      snapStar.visible = false;
      pivot.add(snapStar);
      pivot.userData.card = card;
      pivot.userData.snapStar = snapStar;
      return pivot;
    };

    const whipHandWorldPos = new THREE.Vector3();
    const attachWhipToChampionHand = (gv, whipRotZ, armRotZ = -0.58, scaleX = 1.0, showStar = false, starScale = 1.0) => {
      const ch = gv?.champ;
      const whip = gv?.whipMesh;
      if (!ch || !whip) return;
      if (ch.leftArm) ch.leftArm.rotation.set(0, 0, armRotZ);
      ch.root.updateMatrixWorld(true);
      const handY = Number.isFinite(ch.leftHandLocalY) ? ch.leftHandLocalY : -0.18;
      if (ch.leftArm) {
        whipHandWorldPos.set(-0.04, handY, 0.14);
        ch.leftArm.localToWorld(whipHandWorldPos);
      } else {
        whipHandWorldPos.set(ch.root.position.x - 1.6, ch.root.position.y + 3.0, ch.root.position.z + 0.3);
      }
      whip.position.copy(whipHandWorldPos);
      whip.rotation.set(0, 0, whipRotZ);
      whip.scale.set(scaleX, 1, 1);
      const star = whip.userData?.snapStar;
      if (star) {
        star.visible = Boolean(showStar);
        if (showStar) {
          star.scale.setScalar(starScale);
          star.rotation.z += 0.25;
        }
      }
    };

    syncTimeCountdownTitle();
    const cleanupTheater = () => {
      if (!theaterEvent) return;
      const tv = theaterEvent;
      tv.meshes.forEach((m) => { if (m?.parent) m.parent.remove(m); });
      if (tv.propTags) tv.propTags.forEach((pt) => { if (pt.el?.parentNode) pt.el.parentNode.removeChild(pt.el); });
      if (tv.wrapEl?.parentNode) tv.wrapEl.parentNode.removeChild(tv.wrapEl);
      tv.dollSnapshots.forEach((snap, d) => {
        d.root.visible = true;
        d.root.scale.setScalar(snap.scale);
        d.bodyPivot.position.y = 0;
        d.bodyPivot.rotation.set(0, 0, 0);
        d.leftArm.rotation.set(0, 0, 0);
        d.rightArm.rotation.set(0, 0, 0);
        d.state = "walk";
        d.target = snap.pos.clone();
        d.stateTimer = 2.0 + Math.random() * 2.0;
      });
      if (tv.propSnapshots) {
        tv.propSnapshots.forEach((snap, rec) => {
          rec.group.position.set(snap.px, snap.py, snap.pz);
          rec.group.rotation.z = 0;
        });
      }
      if (tv.id === "earthquake") {
        mountainMeshes.forEach(({ mesh, zPos }) => { mesh.position.set(0, 0, zPos); mesh.rotation.z = 0; });
        if (trainState === "quake_stop") trainState = "run";
      }
      theaterEvent = null;
      const curIdx = THEATER_CATALOG.findIndex((c) => c.id === tv.id);
      nextTheaterIdx = curIdx >= 0
        ? (curIdx + 1) % THEATER_CATALOG.length
        : Math.floor(Math.random() * THEATER_CATALOG.length);
      nextGodzillaAt = performance.now() * 0.001 + 600 + Math.random() * 300;
      syncTimeCountdownTitle();
    };

    const PRINCIPAL_PRETEND_LINES = [
      "📖 噓！校長來了！火速掏出課本裝認真！",
      "🤓 嗯嗯這題好深奧…（其實課本拿反了）",
      "✍️ 沙沙沙～狂抄筆記！（畫的全是塗鴉）",
      "😅 漫畫快塞進抽屜！我一直都在背單字喔！",
      "📚 抬頭挺胸、眼神堅定、假裝在心算！",
      "🧠 1+1=2…快裝成很用功的樣子！",
      "🫣 別看我別看我，千萬不要點到我！",
      "📖 校長好！我正在預習下學期的課文！（心虛）",
    ];
    const PRINCIPAL_GLOAT_LINES = [
      "🤭 幸好沒抽到我！",
      "🍿 圍觀看你罰寫！",
      "😜 裝認真破功啦！",
      "😂 加油慢慢寫喔！",
      "🫣 謝謝你幫全班扛！",
      "🤣 這題我也不會！",
      "👏 寫工整一點喔！",
      "😏 下次別只裝認真！",
    ];

    const createFemalePrincipalMesh = () => {
      const root = new THREE.Group();
      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      const piece = P2.drawnPiece((gg, ink) => {
        // Neat dark loafers & stockings
        gg.fillStyle = ink("#2c2220");
        P2.draw2.poly(gg, [[-0.68, 0.0], [-0.14, 0.0], [-0.18, 0.34], [-0.64, 0.34]]);
        P2.draw2.poly(gg, [[0.14, 0.0], [0.68, 0.0], [0.64, 0.34], [0.18, 0.34]]);
        gg.fillStyle = ink("#e8cdb8");
        P2.draw2.poly(gg, [[-0.56, 0.32], [-0.20, 0.32], [-0.22, 1.38], [-0.54, 1.38]]);
        P2.draw2.poly(gg, [[0.20, 0.32], [0.56, 0.32], [0.54, 1.38], [0.22, 1.38]]);

        // Tailored navy-charcoal pencil skirt with crisp pleat line
        gg.fillStyle = ink("#28364c");
        P2.draw2.poly(gg, [[-0.96, 1.30], [0.96, 1.30], [0.84, 3.02], [-0.84, 3.02]]);
        gg.fillStyle = ink("#1d283a", "print");
        P2.draw2.poly(gg, [[-0.08, 1.34], [0.08, 1.34], [0.04, 2.95], [-0.04, 2.95]]);

        // Elegant burgundy-wine principal blazer & cream V-neck blouse
        gg.fillStyle = ink("#831f3b");
        P2.draw2.poly(gg, [[-1.12, 2.86], [1.12, 2.86], [1.02, 4.72], [0.46, 4.92], [-0.46, 4.92], [-1.02, 4.72]]);
        // Cream blouse V-insert
        gg.fillStyle = ink("#fffaf0", "print");
        P2.draw2.poly(gg, [[-0.42, 4.86], [0.42, 4.86], [0.0, 3.68]]);
        // Blazer lapels & gold principal emblem brooch
        gg.fillStyle = ink("#a32a4c", "print");
        P2.draw2.poly(gg, [[-0.46, 4.86], [-0.74, 4.32], [-0.14, 3.74], [-0.36, 4.44]]);
        P2.draw2.poly(gg, [[0.46, 4.86], [0.74, 4.32], [0.14, 3.74], [0.36, 4.44]]);
        gg.fillStyle = ink("#f5c451", "print");
        P2.draw2.ell(gg, 0.56, 4.24, 0.14, 0.14);
        // Pearl necklace
        gg.fillStyle = ink("#fffdf8", "print");
        for (let px = -0.34; px <= 0.35; px += 0.17) {
          P2.draw2.ell(gg, px, 4.66 - Math.abs(px) * 0.28, 0.065, 0.065);
        }

        // Left arm holding wooden inspection clipboard + quiz sheet
        gg.fillStyle = ink("#751a34");
        P2.draw2.poly(gg, [[-1.08, 4.62], [-1.52, 3.55], [-1.18, 3.38], [-0.82, 4.18]]);
        gg.fillStyle = ink("#b5763e");
        P2.draw2.poly(gg, [[-1.82, 3.12], [-0.94, 3.24], [-1.04, 4.28], [-1.92, 4.16]]);
        gg.fillStyle = ink("#fffdf6", "print");
        P2.draw2.poly(gg, [[-1.74, 3.24], [-1.04, 3.34], [-1.12, 4.16], [-1.82, 4.06]]);
        gg.fillStyle = ink("#c83349", "print");
        P2.draw2.poly(gg, [[-1.62, 3.84], [-1.22, 3.90], [-1.24, 3.96], [-1.64, 3.90]]);
        P2.draw2.poly(gg, [[-1.60, 3.60], [-1.28, 3.64], [-1.30, 3.70], [-1.62, 3.66]]);

        // Right sleeve shoulder (pointer arm is articulated separately)
        gg.fillStyle = ink("#751a34");
        P2.draw2.poly(gg, [[0.84, 4.66], [1.28, 3.92], [1.02, 3.74], [0.76, 4.24]]);

        // Neck & high-bun hair silhouette behind head
        gg.fillStyle = ink("#f3d2b6");
        P2.draw2.poly(gg, [[-0.22, 4.80], [0.22, 4.80], [0.20, 5.18], [-0.20, 5.18]]);
        // Classic female principal hair bun + golden hairpin
        gg.fillStyle = ink("#3a2620");
        P2.draw2.ell(gg, 0.0, 6.46, 0.44, 0.34);
        gg.fillStyle = ink("#e5b449", "print");
        P2.draw2.poly(gg, [[-0.64, 6.34], [0.68, 6.62], [0.65, 6.70], [-0.67, 6.42]]);
        P2.draw2.ell(gg, 0.68, 6.66, 0.11, 0.11);
        // Back hair around face
        gg.fillStyle = ink("#3a2620");
        P2.draw2.ell(gg, 0.0, 5.74, 0.88, 0.84);

        // Warm oval face
        gg.fillStyle = ink("#f8dcc4");
        P2.draw2.ell(gg, 0.0, 5.64, 0.68, 0.72);
        // Side-swept elegant bangs
        gg.fillStyle = ink("#3a2620");
        P2.draw2.poly(gg, [[-0.76, 5.88], [-0.36, 6.38], [0.44, 6.36], [0.76, 5.86], [0.34, 6.08], [-0.22, 5.96]]);

        // Soft rosy cheeks & composed smile
        gg.fillStyle = ink("#f0a4a4", "print");
        P2.draw2.ell(gg, -0.38, 5.44, 0.13, 0.08);
        P2.draw2.ell(gg, 0.38, 5.44, 0.13, 0.08);
        gg.fillStyle = ink("#b94b5a", "print");
        P2.draw2.poly(gg, [[-0.18, 5.24], [0.0, 5.16], [0.18, 5.24], [0.0, 5.21]]);

        // Sharp, caring eyes + arched eyebrows
        gg.fillStyle = ink("#261c19", "print");
        P2.draw2.ell(gg, -0.26, 5.66, 0.08, 0.09);
        P2.draw2.ell(gg, 0.26, 5.66, 0.08, 0.09);
        P2.draw2.poly(gg, [[-0.42, 5.86], [-0.14, 5.91], [-0.14, 5.86], [-0.42, 5.82]]);
        P2.draw2.poly(gg, [[0.14, 5.91], [0.42, 5.86], [0.42, 5.82], [0.14, 5.86]]);

        // Signature gold glasses (world-space P2.draw2 gold rim + sky lens + crisp eyes!)
        gg.fillStyle = ink("#d49228", "print");
        P2.draw2.ell(gg, -0.26, 5.64, 0.26, 0.20);
        P2.draw2.ell(gg, 0.26, 5.64, 0.26, 0.20);
        P2.draw2.poly(gg, [[-0.07, 5.61], [0.07, 5.61], [0.07, 5.68], [-0.07, 5.68]]);
        gg.fillStyle = ink("#e4f4ff", "print");
        P2.draw2.ell(gg, -0.26, 5.64, 0.19, 0.14);
        P2.draw2.ell(gg, 0.26, 5.64, 0.19, 0.14);
        gg.fillStyle = ink("#261c19", "print");
        P2.draw2.ell(gg, -0.26, 5.64, 0.075, 0.085);
        P2.draw2.ell(gg, 0.26, 5.64, 0.075, 0.085);
      }, { w: 4.4, h: 7.0, res: 46, name: "female_principal" });

      const bodyCard = P3.makeCard(piece[0], { paint: piece[1], paper, thickness: 0.18, ink: "#2d1d22", pxPerUnit: 24, seed: 731, back: "mirror" });
      bodyCard.castShadow = true;
      bodyPivot.add(bodyCard);

      // Articulated right hand + wooden teaching pointer stick
      const pointerPivot = new THREE.Group();
      pointerPivot.position.set(1.06, 3.84, 0.16);
      const stickGeo = new THREE.CylinderGeometry(0.045, 0.07, 2.35, 8);
      const stickMat = new THREE.MeshStandardMaterial({ color: "#b77938", roughness: 0.72 });
      const stickMesh = new THREE.Mesh(stickGeo, stickMat);
      stickMesh.position.set(0.85, 0.72, 0);
      stickMesh.rotation.z = -0.82;
      stickMesh.castShadow = true;
      const tipGeo = new THREE.SphereGeometry(0.085, 8, 8);
      const tipMat = new THREE.MeshStandardMaterial({ color: "#e53e3e", roughness: 0.5 });
      const tipMesh = new THREE.Mesh(tipGeo, tipMat);
      tipMesh.position.set(1.72, 1.54, 0);
      pointerPivot.add(stickMesh, tipMesh);
      bodyPivot.add(pointerPivot);

      // Soft ground shadow disc
      const shadowMesh = new THREE.Mesh(
        new THREE.CircleGeometry(1.18, 20),
        new THREE.MeshBasicMaterial({ color: "#2b1d17", transparent: true, opacity: 0.34, depthWrite: false })
      );
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.y = 0.03;
      root.add(shadowMesh);

      root.scale.setScalar(0.86);
      return { root, bodyPivot, pointerPivot };
    };

    const cleanupPrincipalPatrol = (silent = false) => {
      if (!principalEvent) return;
      const pv = principalEvent;
      if (pv.mesh?.root?.parent) pv.mesh.root.parent.remove(pv.mesh.root);
      if (pv.mesh?.root) {
        pv.mesh.root.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach((m) => m.dispose?.());
          }
        });
      }
      if (pv.wrapEl?.parentNode) pv.wrapEl.parentNode.removeChild(pv.wrapEl);
      dolls.forEach((d) => {
        d.bodyPivot.rotation.x = 0;
        d.bodyPivot.rotation.z = 0;
        d.bodyPivot.position.y = 0;
        d.leftArm.rotation.set(0, 0, 0.12);
        d.rightArm.rotation.set(0, 0, -0.12);
        if (pv.crowdSpecs?.has(d)) {
          const orig = pv.crowdSpecs.get(d).origPos;
          d.state = "walk";
          d.target = orig.clone();
          d.stateTimer = 2.2 + Math.random() * 2.0;
        }
      });
      if (!silent && !tourMode && Number.isFinite(pv.prevDist)) targetDist = pv.prevDist;
      principalEvent = null;
      nextTheaterIdx = (THEATER_CATALOG.findIndex((c) => c.id === "principal") + 1) % THEATER_CATALOG.length;
      nextGodzillaAt = performance.now() * 0.001 + 540 + Math.random() * 240;
      syncTimeCountdownTitle(true);
    };

    const triggerPrincipalPatrol = () => {
      if (activeWorldView !== "plaza" || principalEvent || godzillaEvent || theaterEvent || alienVisit || playerRiverFall || playerTrainLaunch || editMode || hideDolls || dolls.length === 0) return false;
      dismissRally(false);
      dismissWardRally(false);
      gameMoveActive = false;
      gameMoveX = 0;
      gameMoveZ = 0;

      const targetDoll = (isGameMode && myIndex >= 0 && dolls[myIndex])
        ? dolls[myIndex]
        : (dolls.find((d) => d.item?.isChampion) || dolls[0]);
      const tx = targetDoll ? targetDoll.root.position.x : 0;
      const tz = targetDoll ? targetDoll.root.position.z : 2.0;

      const side = tx > 18 ? -1 : 1;
      const rawGoalX = tx + side * 4.0;
      const rawGoalZ = tz + 1.0;
      const goalSpot = (!isInRiverWater(rawGoalX, rawGoalZ))
        ? { x: Math.max(-56, Math.min(54, rawGoalX)), z: Math.max(-38, Math.min(40, rawGoalZ)) }
        : (findClearNear(tx, tz + 2.6, 8) || { x: tx + side * 3.8, z: tz + 0.8 });
      const startX = Math.max(-62, Math.min(58, goalSpot.x + side * 15.0));
      const startZ = Math.max(-38, Math.min(40, goalSpot.z + 2.5));

      const mesh = createFemalePrincipalMesh();
      mesh.root.position.set(startX, bridgeHeightAt(startX, startZ), startZ);
      world.add(mesh.root);

      const wrapEl = document.createElement("div");
      wrapEl.className = "plaza-ufo-wrap is-principal-wrap";
      wrapEl.innerHTML = `<div class="plaza-ufo-bubble is-principal-bubble"><span class="plaza-ufo-badge is-principal-badge">👩‍🏫 女校長</span><span class="plaza-ufo-msg">各位同學早安！校長突擊巡堂囉～</span></div>`;
      labelsLayer.appendChild(wrapEl);
      const msgEl = wrapEl.querySelector(".plaza-ufo-msg");

      // Assign staggered pretend-study lines to EVERY resident!
      const pretendMeta = new Map();
      dolls.forEach((d, idx) => {
        const isMe = d === targetDoll;
        const line = isMe
          ? "📖 糟了！校長巡堂！火速掏出課本裝認真！"
          : PRINCIPAL_PRETEND_LINES[idx % PRINCIPAL_PRETEND_LINES.length];
        pretendMeta.set(d, {
          delay: isMe ? 0.15 : (0.25 + (idx % 6) * 0.22),
          shown: false,
          line,
        });
      });

      principalEvent = {
        phase: "walk_in",
        t: 0,
        mesh,
        wrapEl,
        msgEl,
        targetDoll,
        startX,
        startZ,
        goalX: goalSpot.x,
        goalZ: goalSpot.z,
        exitX: startX + side * 8.0,
        exitZ: startZ + 1.5,
        side,
        prevDist: targetDist,
        outcome: "",
        pretendMeta,
        crowdSpecs: new Map(),
        gloatTick: 0,
        quizTriggered: false,
      };
      playPaperSfx("alert");
      syncTimeCountdownTitle(true);
      wake();
      return true;
    };

    const resolvePrincipalPatrol = (outcome, customMsg = "") => {
      if (!principalEvent) return;
      const pv = principalEvent;
      if (outcome === "punish") {
        pv.phase = "punish";
        pv.t = 0;
        pv.gloatTick = 0;
        if (pv.msgEl) pv.msgEl.textContent = customMsg || "😤 答錯囉！現在立刻開始罰寫！";
        if (pv.targetDoll?.bubbleEl) {
          pv.targetDoll.bubbleEl.textContent = "😭 罰寫中…";
          pv.targetDoll.bubbleEl.classList.add("is-urgent");
          pv.targetDoll.bubbleEl.classList.remove("hidden");
          pv.targetDoll.bubbleTimer = 99;
        }
        // Place up to 5 nearby residents in a wide BACKGROUND arc strictly BEHIND the player & Principal
        // so nobody EVER stands in front (+Z) of the Female Principal or blocks her!
        const td = pv.targetDoll;
        const tx = td ? td.root.position.x : 0;
        const tz = td ? td.root.position.z : 2.0;
        const mx = (tx + pv.goalX) * 0.5;
        const backBaseZ = Math.min(tz, pv.goalZ);
        const others = dolls
          .filter((d) => d !== td)
          .sort((a, b) => Math.hypot(a.root.position.x - mx, a.root.position.z - backBaseZ) - Math.hypot(b.root.position.x - mx, b.root.position.z - backBaseZ));

        // 5 clean background-arc & wide-wing slots (all strictly negative-Z behind Principal/player!)
        const arcSlots = [
          { dx: -8.2, dz: -1.6 }, // far left wing
          { dx: 8.2, dz: -1.6 },  // far right wing
          { dx: -4.6, dz: -4.6 }, // back left
          { dx: 4.6, dz: -4.6 },  // back right
          { dx: 0.0, dz: -5.4 },  // back center
        ];
        others.slice(0, 5).forEach((d, idx) => {
          const sl = arcSlots[idx];
          let gx = Math.max(-56, Math.min(54, mx + sl.dx));
          let gz = Math.max(-36, Math.min(38, backBaseZ + sl.dz));
          if (isInRiverWater(gx, gz)) {
            // If north is river, push strictly wide to left/right flank (still never in front of Principal!)
            const flankDir = sl.dx >= 0 ? 1 : -1;
            gx = Math.max(-56, Math.min(54, mx + flankDir * (8.5 + idx * 1.4)));
            gz = Math.max(-36, Math.min(38, backBaseZ - 0.8));
          }
          if (d.bubbleEl) { d.bubbleEl.classList.add("hidden"); d.bubbleTimer = 0; }
          pv.crowdSpecs.set(d, {
            origPos: d.root.position.clone(),
            startPos: d.root.position.clone(),
            goalX: gx,
            goalZ: gz,
            delay: idx === 0 ? 0.35 : (idx === 1 ? 1.85 : 99),
            shown: false,
            lineIdx: idx % PRINCIPAL_GLOAT_LINES.length,
            isWing: idx < 2,
          });
        });

        // Also clear any OTHER stray bystander currently standing in front (+Z) of the player or Principal!
        others.slice(5).forEach((d, idx) => {
          const dx = d.root.position.x - mx;
          const dz = d.root.position.z - backBaseZ;
          if (Math.abs(dx) < 7.2 && dz > -1.2 && dz < 7.8) {
            const pushSide = dx >= 0 ? 1 : -1;
            const gx = Math.max(-56, Math.min(54, mx + pushSide * (9.5 + (idx % 3) * 1.8)));
            const gz = Math.max(-36, Math.min(38, backBaseZ - 2.2 - (idx % 2) * 1.4));
            pv.crowdSpecs.set(d, {
              origPos: d.root.position.clone(),
              startPos: d.root.position.clone(),
              goalX: gx,
              goalZ: gz,
              delay: 99,
              shown: true,
              lineIdx: idx % PRINCIPAL_GLOAT_LINES.length,
              isWing: false,
            });
          }
        });
        playPaperSfx("alert");
        wake();
        return;
      }
      pv.outcome = outcome || "pass";
      pv.phase = "outro";
      pv.t = 0;
      if (pv.msgEl) {
        if (customMsg) pv.msgEl.textContent = customMsg;
        else if (outcome === "pass") pv.msgEl.textContent = "🎉 太優秀了！答得又快又準，賞你金幣與經驗值！";
        else if (outcome === "paid") pv.msgEl.textContent = "💰 圖書基金收下了！下次巡堂還會再來考你喔！";
        else pv.msgEl.textContent = "👏 罰寫完畢！知錯能改，下次一定會進步！";
      }
      if (pv.targetDoll) {
        if (outcome === "pass") pv.targetDoll.hopBoost = 0.72;
        if (pv.targetDoll.bubbleEl) {
          pv.targetDoll.bubbleEl.classList.remove("is-urgent");
          pv.targetDoll.bubbleEl.textContent = outcome === "pass"
            ? "🥳 耶！答對校長的突擊抽考！"
            : (outcome === "paid" ? "😮‍💨 呼～破財消災，下次一定先認真複習！" : "✍️ 終於罰寫完了，這次徹底記起來了！");
          pv.targetDoll.bubbleEl.classList.remove("hidden");
          pv.targetDoll.bubbleTimer = 3.8;
        }
      }
      playPaperSfx(outcome === "pass" ? "coin" : "pop");
      wake();
    };

    const triggerTheater = (id, forceAllow = false) => {
      if (activeWorldView !== "plaza") return false;
      if (!id) id = THEATER_CATALOG[nextTheaterIdx]?.id || (isGameMode ? "principal" : "godzilla");
      if (id === "principal") return Boolean(triggerPrincipalPatrol());
      if (id === "godzilla") return Boolean(triggerGodzilla());
      if (isGameMode && !forceAllow) return false;
      if (principalEvent || godzillaEvent || theaterEvent || alienVisit || playerRiverFall || playerTrainLaunch || editMode || hideDolls || dolls.length === 0) return false;
      dismissRally(false);
      dismissWardRally(false);

      const champIdx = Math.max(0, dolls.findIndex((d) => d.item?.isChampion));
      const champ = dolls[champIdx];
      const { hero, heroIdx } = pickTheaterHero(id, champIdx);
      const othersAll = dolls.filter((_, i) => i !== heroIdx);
      const leadRes = othersAll.find((d) => d !== champ) || othersAll[0] || champ;
      const secondRes = othersAll.find((d) => d !== leadRes && d !== champ) || othersAll[1] || leadRes;
      const thirdRes = othersAll.find((d) => d !== leadRes && d !== secondRes && d !== champ) || secondRes;

      const dollSnapshots = new Map();
      dolls.forEach((d, idx) => {
        d.bubbleTimer = 0;
        if (d.bubbleEl) d.bubbleEl.classList.add("hidden");
        const ang = (idx / Math.max(1, dolls.length)) * Math.PI + 0.15;
        const needsClear = idx !== champIdx && idx !== heroIdx && id !== "supplydemand" && Math.abs(d.root.position.x) < 13.5 && d.root.position.z > -4 && d.root.position.z < 10;
        const scatterPos = needsClear ? new THREE.Vector3(Math.cos(ang) * 16.5, 0, 9.5 + Math.sin(ang) * 4.5) : null;
        dollSnapshots.set(d, { pos: d.root.position.clone(), scatterPos, scale: d.dollScale, rotY: d.root.rotation.y });
      });

      const wrapEl = document.createElement("div");
      wrapEl.className = "plaza-ufo-wrap";
      wrapEl.innerHTML = `<div class="plaza-ufo-bubble"><span class="plaza-ufo-badge"></span><span class="plaza-ufo-msg"></span></div>`;
      labelsLayer.appendChild(wrapEl);
      const badgeEl = wrapEl.querySelector(".plaza-ufo-badge");
      const msgEl = wrapEl.querySelector(".plaza-ufo-msg");
      const meshes = [];
      const propTags = [];
      const addPropTag = (getPos, isVisible, text, tone = "") => {
        const el = document.createElement("div");
        el.className = `plaza-prop-tag${tone ? " " + tone : ""}`;
        el.textContent = text;
        el.style.display = "none";
        labelsLayer.appendChild(el);
        const pt = { getPos, isVisible, el };
        propTags.push(pt);
        return pt;
      };
      let propSnapshots = null;
      const extras = {};

      if (id === "typhoon") {
        // 🌪️ Accurate Meteorology: Tropical Cyclone L + Counterclockwise Rainbands + Barometer (1013→960 hPa) + Eye Tea + Central Mountain Range weakening
        const lPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#ef4444");
          P2.draw2.ell(gg, -0.7, 1.3, 1.3, 0.9); P2.draw2.ell(gg, 0.6, 1.4, 1.2, 0.85); P2.draw2.ell(gg, 0, 1.8, 1.1, 0.9);
        }, { w: 4.4, h: 3.2, res: 36, name: "low_L" });
        const lowCloud = P3.makeCard(lPiece[0], { paint: lPiece[1], paper, thickness: 0.14, ink: "#7f1d1d", pxPerUnit: 26, seed: 970, back: "mirror" });
        lowCloud.position.set(-22, 7.6, 3.8); world.add(lowCloud);
        const baroTag = addPropTag(() => lowCloud.position.clone().add(new THREE.Vector3(0, 3.4, 0)), () => lowCloud.visible, "📉 L 低氣壓｜1013 hPa", "tone-red");
        const funnel = new THREE.Group();
        const windLeafPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#65a30d"); P2.draw2.ell(gg, 0, 0.45, 0.42, 0.22);
          gg.fillStyle = ink("#bef264", "print"); P2.draw2.rect(gg, -0.25, 0.43, 0.5, 0.05, 0.02);
        }, { w: 1.0, h: 0.9, res: 24, name: "wind_leaf" });
        const windRibbonPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#bae6fd"); P2.draw2.rect(gg, -2.2, 0.15, 4.4, 0.42, 0.2);
          gg.fillStyle = ink("#0284c7", "print"); P2.draw2.poly(gg, [[1.6, 0.05], [2.4, 0.36], [1.6, 0.68]]);
        }, { w: 5.0, h: 0.8, res: 24, name: "wind_ribbon" });
        for (let r = 0; r < 6; r++) {
          const rib = P3.makeCard(windRibbonPiece[0], { paint: windRibbonPiece[1], paper, thickness: 0.08, ink: "#0284c7", pxPerUnit: 20, seed: 960 + r, back: "mirror" });
          rib.scale.set(0.65 + r * 0.18, 0.9, 1);
          rib.position.set(Math.cos(r * 1.1) * (0.8 + r * 0.28), 0.7 + r * 1.25, Math.sin(r * 1.1) * (0.8 + r * 0.28));
          rib.rotation.y = r * 1.05;
          funnel.add(rib);
          const leaf = P3.makeCard(windLeafPiece[0], { paint: windLeafPiece[1], paper, thickness: 0.06, ink: "#365314", pxPerUnit: 22, seed: 966 + r, back: "mirror" });
          leaf.position.set(Math.cos(r * 2.1) * (2.2 + r * 0.4), 1.1 + r * 1.2, Math.sin(r * 2.1) * (2.2 + r * 0.4));
          funnel.add(leaf);
        }
        funnel.visible = false; funnel.position.set(-1.5, 0, 3.8); world.add(funnel);
        const mountPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#5e8453"); P2.draw2.poly(gg, [[-4.2, 0], [-1.2, 5.4], [1.6, 1.2], [3.2, 4.4], [5.0, 0]]);
          gg.fillStyle = ink("#91b785", "print"); P2.draw2.poly(gg, [[-2.0, 4.0], [-1.2, 5.4], [-0.4, 4.0]]);
        }, { w: 9.6, h: 5.8, res: 28, name: "ty_mount" });
        const tyMount = P3.makeCard(mountPiece[0], { paint: mountPiece[1], paper, thickness: 0.24, ink: "#2d4227", pxPerUnit: 22, seed: 968, back: "mirror" });
        // Placed cleanly inside the open east side of the circular stone plaza (clear of fountain at 12.5, 7.5 and east stall at 21.5, 7.8)
        tyMount.scale.setScalar(0.86); tyMount.position.set(7.6, 0, 3.6); tyMount.visible = false; world.add(tyMount);
        addPropTag(() => tyMount.position.clone().add(new THREE.Vector3(0.5, 5.8, 0)), () => tyMount.visible, "⛰️ 護國神山｜地形破壞減弱", "tone-green");
        const tierTag = addPropTag(() => funnel.position.clone().add(new THREE.Vector3(-1.2, 9.2, 0)), () => funnel.visible, "📊 颱風強度：夯 🔥", "tone-purple is-aura");
        const isobars = [5.0, 8.2, 11.4].map((rad) => {
          const ir = new THREE.Mesh(new THREE.RingGeometry(rad, rad + 0.24, 36), new THREE.MeshBasicMaterial({ color: "#38bdf8", side: THREE.DoubleSide, transparent: true, opacity: 0 }));
          ir.rotation.x = -Math.PI / 2; ir.position.set(-1.5, 0.22, 3.8); world.add(ir); meshes.push(ir); return ir;
        });
        meshes.push(lowCloud, funnel, tyMount);
        extras.lowCloud = lowCloud; extras.funnel = funnel; extras.tyMount = tyMount; extras.isobars = isobars;
        extras.baroTag = baroTag; extras.tierTag = tierTag;
        extras.eyeDoll = secondRes;
        extras.windDolls = othersAll.filter((d) => d !== secondRes).slice(0, 4);
        hero.root.position.set(-6.5, 0, 2.2);
        hero.facing = 0.25; hero.root.rotation.y = 0.25;
        showSpeechBubble(hero, "低氣壓「L」逼近！等壓線越密風越大！", 3.6, true);
        wrapEl.style.display = "none";
        setTheaterCam(-3, 4.0, 3.2, 82);
        playPaperSfx("alert");
      } else if (id === "pythagoras") {
        // 📐 Math: Isosceles Triangle (Base=6, Height=4) -> Protractor fail -> "six seven" vs "3-4-5" -> Vertical Cut (3,4,5)
        const monPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#7c3aed"); P2.draw2.poly(gg, [[-3.3, 0], [3.3, 0], [0, 4.4]]);
          gg.fillStyle = ink("#a78bfa", "print"); P2.draw2.poly(gg, [[-0.9, 3.2], [0, 5.1], [0.9, 3.2]]);
          gg.fillStyle = ink("#fde047", "print"); P2.draw2.ell(gg, -0.7, 2.1, 0.36, 0.36); P2.draw2.ell(gg, 0.7, 2.1, 0.36, 0.36);
          gg.fillStyle = ink("#1e1b4b", "print"); P2.draw2.ell(gg, -0.68, 2.1, 0.14, 0.14); P2.draw2.ell(gg, 0.72, 2.1, 0.14, 0.14);
          gg.fillStyle = ink("#f43f5e", "print"); P2.draw2.rect(gg, -0.75, 0.9, 1.5, 0.36, 0.12);
        }, { w: 7.2, h: 5.6, res: 36, name: "isoc_mon" });
        const mon = P3.makeCard(monPiece[0], { paint: monPiece[1], paper, thickness: 0.2, ink: "#2e1065", pxPerUnit: 24, seed: 981, back: "mirror" });
        mon.scale.setScalar(1.3); mon.position.set(-28, 0, 4.2); world.add(mon);
        const halfPieceL = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#7c3aed"); P2.draw2.poly(gg, [[-3.3, 0], [0, 0], [0, 4.4]]);
          gg.fillStyle = ink("#ef4444", "print"); P2.draw2.rect(gg, -0.45, 0, 0.45, 0.45, 0.02);
        }, { w: 3.8, h: 4.8, res: 32, name: "halfL" });
        const halfL = P3.makeCard(halfPieceL[0], { paint: halfPieceL[1], paper, thickness: 0.18, ink: "#2e1065", pxPerUnit: 24, seed: 972, back: "mirror" });
        halfL.scale.setScalar(1.3); halfL.visible = false; world.add(halfL);
        const halfPieceR = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#8b5cf6"); P2.draw2.poly(gg, [[0, 0], [3.3, 0], [0, 4.4]]);
          gg.fillStyle = ink("#ef4444", "print"); P2.draw2.rect(gg, 0, 0, 0.45, 0.45, 0.02);
        }, { w: 3.8, h: 4.8, res: 32, name: "halfR" });
        const halfR = P3.makeCard(halfPieceR[0], { paint: halfPieceR[1], paper, thickness: 0.18, ink: "#2e1065", pxPerUnit: 24, seed: 973, back: "mirror" });
        halfR.scale.setScalar(1.3); halfR.visible = false; world.add(halfR);
        const auxPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#ef4444");
          for (let d = 0; d < 6; d++) P2.draw2.rect(gg, -0.14, d * 1.1, 0.28, 0.68, 0.06);
          gg.fillStyle = ink("#dc2626", "print");
          P2.draw2.rect(gg, 0, 0, 0.9, 0.22, 0.04); P2.draw2.rect(gg, 0.68, 0, 0.22, 0.9, 0.04);
        }, { w: 1.8, h: 7.2, res: 28, name: "aux_line" });
        const auxLine = P3.makeCard(auxPiece[0], { paint: auxPiece[1], paper, thickness: 0.1, ink: "#991b1b", pxPerUnit: 22, seed: 975, back: "mirror" });
        auxLine.visible = false; world.add(auxLine);
        const protPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#bae6fd"); P2.draw2.poly(gg, [[-2.0, 0], [2.0, 0], [1.4, 1.6], [-1.4, 1.6]]);
          gg.fillStyle = ink("#0369a1", "print"); P2.draw2.rect(gg, -1.7, 0.1, 3.4, 0.18, 0.05);
        }, { w: 4.4, h: 2.0, res: 26, name: "protractor" });
        const protMesh = P3.makeCard(protPiece[0], { paint: protPiece[1], paper, thickness: 0.08, ink: "#0c4a6e", pxPerUnit: 24, seed: 985, back: "mirror" });
        protMesh.visible = false; world.add(protMesh);
        const rulerPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#fbbf24"); P2.draw2.poly(gg, [[-2.4, 0], [2.4, 0], [-2.4, 3.6]]);
          gg.fillStyle = ink("#fef3c7", "print"); P2.draw2.poly(gg, [[-1.6, 0.55], [0.7, 0.55], [-1.6, 2.3]]);
        }, { w: 5.6, h: 4.2, res: 36, name: "ruler" });
        const ruler = P3.makeCard(rulerPiece[0], { paint: rulerPiece[1], paper, thickness: 0.14, ink: "#78350f", pxPerUnit: 24, seed: 982, back: "mirror" });
        ruler.visible = false; world.add(ruler);
        const monTag = addPropTag(() => mon.position.clone().add(new THREE.Vector3(0, 7.2, 0)), () => mon.visible, "等腰魔王：底=6、高=4、θ=?", "tone-blue");
        const splitTagL = addPropTag(() => halfL.position.clone().add(new THREE.Vector3(-2.0, 5.4, 0)), () => halfL.visible, "底半 3・高 4 → 斜邊 5！", "tone-gold is-aura");
        const splitTagR = addPropTag(() => halfR.position.clone().add(new THREE.Vector3(2.0, 5.4, 0)), () => halfR.visible, "給到夯！3² + 4² = 5²", "tone-purple is-aura");
        const sixSevenTag = addPropTag(() => secondRes.root.position.clone().add(new THREE.Vector3(0, 4.6, 0)), () => tvRefFlag(extras, "show67"), "這角度怎麼量啦～ 🤷", "tone-gold");
        const tripleTierTag = addPropTag(() => {
          const eff = hero.dollScale ? (hero.root.scale.x / hero.dollScale) : 1;
          return new THREE.Vector3(hero.root.position.x, hero.root.position.y + (hero.bodyPivot.position.y + hero.headWorldOffset) * eff + 1.4, hero.root.position.z);
        }, () => tvRefFlag(extras, "showTier"), "🏆 畢氏神數榜：3-4-5 夯｜5-12-13 頂級", "tone-purple is-aura");
        meshes.push(mon, halfL, halfR, auxLine, protMesh, ruler);
        extras.mon = mon; extras.halfL = halfL; extras.halfR = halfR; extras.auxLine = auxLine;
        extras.protMesh = protMesh; extras.ruler = ruler; extras.monTag = monTag;
        extras.splitTagL = splitTagL; extras.splitTagR = splitTagR; extras.sixSevenTag = sixSevenTag; extras.tripleTierTag = tripleTierTag;
        extras.flags = {};
        if (leadRes !== hero) { leadRes.root.position.set(7.8, 0, 5.4); leadRes.facing = -0.35; leadRes.root.rotation.y = -0.35; }
        if (secondRes !== hero && secondRes !== leadRes) { secondRes.root.position.set(10.2, 0, 4.4); secondRes.facing = -0.35; secondRes.root.rotation.y = -0.35; }
        wrapEl.style.display = "none";
        showSpeechBubble(leadRes, "底 6 高 4 但沒給角度…量角器也量不出來，拉完了！", 3.6, true);
        setTheaterCam(-3, 3.6, 4.2, 82);
        playPaperSfx("rustle");
      } else if (id === "emptycity") {
        // 📜 Chinese: Open City Strategy + Guqin at hero position + Steaming General + Correct EVERY typo one by one
        const pairs = [
          { wrong: "因該", right: "應該", ch: "因", isGen: false, tx: -9.6, tz: 3.6, col: "#475569" },
          { wrong: "在見", right: "再見", ch: "在", isGen: false, tx: -6.2, tz: 4.8, col: "#0f766e" },
          { wrong: "即然", right: "既然", ch: "即", isGen: false, tx: -2.8, tz: 5.4, col: "#4338ca" },
          { wrong: "名符其實", right: "名副其實", ch: "符", isGen: false, tx: 4.6, tz: 4.8, col: "#b45309" },
          { wrong: "一無所穫", right: "一無所獲", ch: "穫", isGen: true, tx: 8.6, tz: 3.8, col: "#991b1b" },
        ];
        const soldiers = pairs.map((item, idx) => {
          const root = new THREE.Group();
          // Multi-part 3D anthropomorphic typo warrior (feet + armored typo torso + articulated head/helmet + left shield + right spear!)
          const shoeMat = P3.paperMaterial({ color: "#334155" });
          const footL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.56), shoeMat);
          footL.position.set(-0.34, 0.17, 0.06); footL.castShadow = true;
          const footR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.56), shoeMat);
          footR.position.set(0.34, 0.17, 0.06); footR.castShadow = true;

          // Torso armor card with giant chest typo plaque
          const torsoPiece = P2.drawnPiece((gg, ink) => {
            gg.fillStyle = ink(item.col);
            P2.draw2.poly(gg, [[-0.95, 0], [0.95, 0], [0.85, 1.85], [-0.85, 1.85]]);
            gg.fillStyle = ink("#fde047", "print");
            P2.draw2.rect(gg, -0.88, 0.18, 1.76, 0.18, 0.04);
            gg.fillStyle = ink("#fffbeb", "print");
            P2.draw2.rect(gg, -0.66, 0.45, 1.32, 1.22, 0.14);
            gg.save();
            gg.translate(0, 1.06);
            gg.scale(1, -1);
            gg.fillStyle = item.isGen ? "#b91c1c" : "#1e293b";
            gg.font = "900 1.0px sans-serif";
            gg.textAlign = "center";
            gg.textBaseline = "middle";
            gg.fillText(item.ch, 0, 0);
            gg.restore();
          }, { w: 2.2, h: 2.0, res: 36, name: `typo_body_${idx}` });
          const torso = P3.makeCard(torsoPiece[0], { paint: torsoPiece[1], paper, thickness: 0.22, ink: "#1e293b", pxPerUnit: 28, seed: 983 + idx, back: "mirror" });
          torso.position.y = 0.32;

          // Independent articulated head + helmet + mischievous face
          const headPiece = P2.drawnPiece((gg, ink) => {
            gg.fillStyle = ink("#fef3c7");
            P2.draw2.ell(gg, 0, 0.68, 0.72, 0.64);
            // Cheeky angry eyebrows, eyes & smirk
            gg.fillStyle = ink("#0f172a", "print");
            P2.draw2.ell(gg, -0.24, 0.72, 0.11, 0.11);
            P2.draw2.ell(gg, 0.24, 0.72, 0.11, 0.11);
            gg.fillStyle = ink("#1e293b", "print");
            P2.draw2.rect(gg, -0.44, 0.9, 0.34, 0.08, 0.03);
            P2.draw2.rect(gg, 0.1, 0.9, 0.34, 0.08, 0.03);
            gg.fillStyle = ink("#ef4444", "print");
            P2.draw2.rect(gg, -0.24, 0.36, 0.48, 0.12, 0.04);
          }, { w: 1.7, h: 1.5, res: 32, name: `typo_head_${idx}` });
          const headCard = P3.makeCard(headPiece[0], { paint: headPiece[1], paper, thickness: 0.16, ink: "#78350f", pxPerUnit: 28, seed: 993 + idx, back: "mirror" });
          const helmGrp = new THREE.Group();
          helmGrp.add(headCard);
          const helmDome = new THREE.Mesh(
            new THREE.CylinderGeometry(0.68, 0.84, 0.56, 10),
            P3.paperMaterial({ color: item.isGen ? "#b91c1c" : "#64748b" })
          );
          helmDome.position.set(0, 1.24, 0); helmDome.castShadow = true;
          helmGrp.add(helmDome);
          if (item.isGen) {
            const plume = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.95, 6), P3.paperMaterial({ color: "#facc15" }));
            plume.position.set(0, 1.85, 0);
            const cape = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 0.12), P3.paperMaterial({ color: "#7f1d1d" }));
            cape.position.set(0, 1.25, -0.28); cape.rotation.x = 0.12;
            root.add(cape);
            helmGrp.add(plume);
          }
          helmGrp.position.set(0, 2.08, 0.06);

          // Articulated Left Arm + Round Shield
          const armL = new THREE.Group();
          armL.position.set(-1.05, 1.78, 0.12);
          const handL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), P3.paperMaterial({ color: "#fef3c7" }));
          const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 12), P3.paperMaterial({ color: item.isGen ? "#facc15" : "#94a3b8" }));
          shield.rotation.x = Math.PI / 2; shield.position.set(-0.18, -0.15, 0.18);
          armL.add(handL, shield);

          // Articulated Right Arm + Spear / War Banner
          const armR = new THREE.Group();
          armR.position.set(1.05, 1.78, 0.12);
          const handR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), P3.paperMaterial({ color: "#fef3c7" }));
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), P3.paperMaterial({ color: "#78350f" }));
          shaft.position.set(0.14, 0.55, 0.08);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 4), P3.paperMaterial({ color: "#e2e8f0" }));
          tip.position.set(0.14, 2.15, 0.08);
          armR.add(handR, shaft, tip);

          root.add(footL, footR, torso, helmGrp, armL, armR);
          if (item.isGen) root.scale.setScalar(1.22);
          const dir = idx < 3 ? 1 : -1;
          const startX = item.tx - dir * 18;
          root.position.set(startX, 0, item.tz);
          world.add(root); meshes.push(root);
          const tag = addPropTag(
            () => root.position.clone().add(new THREE.Vector3(0, item.isGen ? 5.1 : 4.2, 0)),
            () => root.visible && (Boolean(extras.soldiers?.[idx]?.showTag) || (item.isGen && tvRefFlag(extras, "genSteam"))),
            item.isGen ? `將軍「${item.wrong}」` : `錯字「${item.wrong}」`,
            "tone-red"
          );
          return { mesh: root, footL, footR, armL, armR, helmGrp, startX, tx: item.tx, dir, wrong: item.wrong, right: item.right, isGen: item.isGen, tag, fixed: false, showTag: false };
        });
        const guqinPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#78350f"); P2.draw2.poly(gg, [[-1.9, 0.2], [1.9, 0.2], [1.65, 1.05], [-1.65, 1.05]]);
          gg.fillStyle = ink("#b45309", "print"); P2.draw2.rect(gg, -1.65, 0.42, 3.3, 0.42, 0.08);
          gg.fillStyle = ink("#fef3c7", "print");
          for (let st = 0; st < 4; st++) P2.draw2.rect(gg, -1.5, 0.48 + st * 0.09, 3.0, 0.03, 0.01);
        }, { w: 4.2, h: 1.4, res: 28, name: "guqin" });
        const guqin = P3.makeCard(guqinPiece[0], { paint: guqinPiece[1], paper, thickness: 0.14, ink: "#451a03", pxPerUnit: 24, seed: 978, back: "mirror" });
        guqin.visible = false; world.add(guqin);
        const penPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#dc2626"); P2.draw2.rect(gg, -0.28, 1.0, 0.56, 5.2, 0.16);
          gg.fillStyle = ink("#fef08a", "print"); P2.draw2.rect(gg, -0.32, 0.9, 0.64, 0.4, 0.06);
          gg.fillStyle = ink("#991b1b", "print"); P2.draw2.poly(gg, [[-0.25, 0.9], [0.25, 0.9], [0, 0]]);
        }, { w: 1.2, h: 6.5, res: 28, name: "red_pen" });
        const redPen = P3.makeCard(penPiece[0], { paint: penPiece[1], paper, thickness: 0.12, ink: "#7f1d1d", pxPerUnit: 24, seed: 980, back: "mirror" });
        redPen.visible = false; world.add(redPen);
        const noteTag = addPropTag(() => guqin.position.clone().add(new THREE.Vector3(0, 2.2, 0)), () => guqin.visible, "♪ ♫ 淡定彈琴中", "tone-gold");
        const steamTag = addPropTag(() => soldiers[4].mesh.position.clone().add(new THREE.Vector3(0, 6.2, 0)), () => tvRefFlag(extras, "genSteam"), "💢 氣到冒煙…到底有沒有埋伏？！", "tone-red is-aura");
        meshes.push(guqin, redPen);
        extras.soldiers = soldiers; extras.guqin = guqin; extras.redPen = redPen;
        extras.noteTag = noteTag; extras.steamTag = steamTag; extras.flags = {}; extras.fixIdx = 0;
        hero.root.position.set(0, 0, -0.6);
        hero.facing = 0; hero.root.rotation.y = 0;
        wrapEl.style.display = "none";
        showSpeechBubble(hero, pickSlang("qin"), 3.6, true);
        setTheaterCam(0, 3.2, 3.0, 80);
        playPaperSfx("rustle");
      } else if (id === "supplydemand") {
        // 🍔 Social Studies: Dynamic Food Cart lookup + Stock Supply Counter + 4-step Price Ladder (10→35→60→85) + Boss Restock + Fanum Tax + Tier Comparison
        wrapEl.style.display = "none";
        let cartX = 21.5, cartZ = 7.8;
        for (const rec of editableProps.values()) {
          if (rec.type === "foodcart" && rec.x > 0) { cartX = rec.x; cartZ = rec.z; break; }
        }
        hero.root.position.set(cartX - 2.2, 0, cartZ + 1.4);
        hero.facing = -0.35; hero.root.rotation.y = -0.35;
        const sdTag = addPropTag(
          () => new THREE.Vector3(cartX, 4.6, cartZ),
          () => !!theaterEvent && theaterEvent.phase !== "act5",
          "🔥 雞排 $10｜📦 庫存 5 vs 15 人（給到夯！）",
          "tone-red is-aura"
        );
        const fanumTag = addPropTag(
          () => leadRes.root.position.clone().add(new THREE.Vector3(0, 4.5, 0)),
          () => tvRefFlag(extras, "fanum"),
          "😋 偷吃一口，真香！",
          "tone-purple is-aura"
        );
        const sdTierTag = addPropTag(
          () => new THREE.Vector3(cartX, 6.8, cartZ),
          () => tvRefFlag(extras, "sdTier"),
          "📊 $10 搶翻｜$85 剛剛好（均衡 E）",
          "tone-green is-aura"
        );
        extras.sdTag = sdTag; extras.fanumTag = fanumTag; extras.sdTierTag = sdTierTag;
        extras.cartX = cartX; extras.cartZ = cartZ; extras.flags = {};
        showSpeechBubble(hero, "東側餐車特價 $10！快來看看超額需求！", 3.5, true);
        setTheaterCam(cartX - 3.0, 3.0, cartZ + 1.2, 68);
        playPaperSfx("coin");
      } else if (id === "grammar") {
        // 🔤 English: 3-Stop Grammar Inspection Cruiser cleanly stationed on open center plaza!
        const carPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#1e3a8a"); P2.draw2.rect(gg, -2.4, 0.4, 4.8, 1.3, 0.25);
          gg.fillStyle = ink("#f8fafc", "print"); P2.draw2.rect(gg, -1.6, 0.65, 3.2, 0.55, 0.1);
          gg.fillStyle = ink("#e0f2fe", "print"); P2.draw2.poly(gg, [[-1.4, 1.7], [1.2, 1.7], [1.7, 1.0], [-1.8, 1.0]]);
          gg.fillStyle = ink("#fef08a", "print"); P2.draw2.ell(gg, 2.25, 0.9, 0.22, 0.22);
          gg.fillStyle = ink("#0f172a", "print"); P2.draw2.ell(gg, -1.4, 0.4, 0.45, 0.45); P2.draw2.ell(gg, 1.4, 0.4, 0.45, 0.45);
        }, { w: 5.4, h: 2.4, res: 36, name: "grammar_car" });
        const car = P3.makeCard(carPiece[0], { paint: carPiece[1], paper, thickness: 0.18, ink: "#0f172a", pxPerUnit: 26, seed: 988, back: "mirror" });
        car.position.set(-34, 7.5, 4.6); car.visible = false; world.add(car);
        const sirenL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.42), new THREE.MeshBasicMaterial({ color: "#ef4444" }));
        const sirenR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.42), new THREE.MeshBasicMaterial({ color: "#3b82f6" }));
        sirenL.position.set(-0.35, 2.0, 0); sirenR.position.set(0.35, 2.0, 0);
        car.add(sirenL, sirenR);
        const ticketPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#fef08a"); P2.draw2.rect(gg, -1.6, 0, 3.2, 1.6, 0.14);
        }, { w: 3.6, h: 1.9, res: 32, name: "ticket" });
        const ticket = P3.makeCard(ticketPiece[0], { paint: ticketPiece[1], paper, thickness: 0.08, ink: "#854d0e", pxPerUnit: 26, seed: 977, back: "mirror" });
        ticket.visible = false; world.add(ticket);
        const ticketTag = addPropTag(() => ticket.position.clone().add(new THREE.Vector3(0, 2.3, 0)), () => ticket.visible, "📝 臨檢站 1：go → went", "tone-gold");
        const carAuraTag = addPropTag(() => car.position.clone().add(new THREE.Vector3(0, 3.9, 0)), () => car.visible && tvRefFlag(extras, "carTag"), "🚨 Grammar Police 臨檢中", "tone-blue is-aura");
        meshes.push(car, ticket);
        extras.car = car; extras.sirenL = sirenL; extras.sirenR = sirenR; extras.ticket = ticket;
        extras.ticketTag = ticketTag; extras.carAuraTag = carAuraTag; extras.flags = { carTag: true };
        hero.root.position.set(0, 0, 0.2); hero.facing = 0; hero.root.rotation.y = 0;
        const stopSpots = [[-6.5, 3.8], [0, 4.4], [6.5, 3.8]];
        const stList = [leadRes, secondRes, thirdRes];
        stList.forEach((st, idx) => {
          if (st && st !== hero) {
            st.root.position.set(stopSpots[idx][0], 0, stopSpots[idx][1]);
            st.facing = 0; st.root.rotation.y = 0;
          }
        });
        extras.stations = stList;
        wrapEl.style.display = "none";
        showSpeechBubble(leadRes, "Yesterday I go to school… 完蛋了啦——", 2.8, true);
        setTheaterCam(-3, 3.4, 4.0, 76);
        playPaperSfx("siren");
      } else if (id === "earthquake") {
        // 🌋 Science + Social: Two Timescales! Part 1 (Millions of Years Fast-Forward Orogeny) -> Part 2 ("Today" P-Wave Alert + Train Brake + Paper Desks + Gas Check)
        wrapEl.style.display = "none";
        propSnapshots = new Map();
        editableProps.forEach((rec) => {
          propSnapshots.set(rec, { px: rec.group.position.x, py: rec.group.position.y, pz: rec.group.position.z });
        });
        const pLeftPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#b48a64"); P2.draw2.rect(gg, -4.4, 0, 8.8, 1.35, 0.18);
          gg.fillStyle = ink("#7ba372", "print"); P2.draw2.poly(gg, [[-4.0, 1.35], [-2.5, 2.0], [-0.8, 1.35], [1.2, 1.95], [3.6, 1.35]]);
          gg.fillStyle = ink("#8c6544", "print"); P2.draw2.rect(gg, -4.0, 0.42, 8.0, 0.25, 0.08);
        }, { w: 9.2, h: 2.4, res: 28, name: "plate_eurasia" });
        const pLeft = P3.makeCard(pLeftPiece[0], { paint: pLeftPiece[1], paper, thickness: 0.35, ink: "#573d27", pxPerUnit: 22, seed: 989, back: "mirror" });
        pLeft.position.set(-18, 1.6, 4.6); world.add(pLeft);
        const pRightPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#3b827a"); P2.draw2.rect(gg, -4.4, 0, 8.8, 1.25, 0.18);
          gg.fillStyle = ink("#60a5fa", "print"); P2.draw2.rect(gg, -4.2, 1.15, 8.4, 0.38, 0.12);
          gg.fillStyle = ink("#1e4e48", "print"); P2.draw2.rect(gg, -4.0, 0.38, 8.0, 0.25, 0.08);
        }, { w: 9.2, h: 2.0, res: 28, name: "plate_philippine" });
        const pRight = P3.makeCard(pRightPiece[0], { paint: pRightPiece[1], paper, thickness: 0.35, ink: "#134e4a", pxPerUnit: 22, seed: 990, back: "mirror" });
        pRight.position.set(18, 1.6, 4.8); world.add(pRight);
        const mountPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#7ba372"); P2.draw2.poly(gg, [[-2.8, 0], [0, 3.8], [2.8, 0]]);
          gg.fillStyle = ink("#d9ead3", "print"); P2.draw2.poly(gg, [[-0.95, 2.5], [0, 3.8], [0.95, 2.5], [0.3, 2.2], [-0.3, 2.7]]);
        }, { w: 6.0, h: 4.2, res: 32, name: "mount_tri" });
        const pMount = P3.makeCard(mountPiece[0], { paint: mountPiece[1], paper, thickness: 0.22, ink: "#3e5e36", pxPerUnit: 24, seed: 979, back: "mirror" });
        pMount.position.set(0, 1.4, 5.0); pMount.scale.setScalar(0.01); pMount.visible = false; world.add(pMount);
        const deskPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#d97706"); P2.draw2.rect(gg, -1.2, 1.0, 2.4, 0.3, 0.06);
          gg.fillStyle = ink("#92400e"); P2.draw2.rect(gg, -1.0, 0, 0.22, 1.0, 0.04); P2.draw2.rect(gg, 0.78, 0, 0.22, 1.0, 0.04);
        }, { w: 2.8, h: 1.5, res: 24, name: "paper_desk" });
        const desks = [-6, -2, 2, 6].map((dx, di) => {
          const dk = P3.makeCard(deskPiece[0], { paint: deskPiece[1], paper, thickness: 0.1, ink: "#451a03", pxPerUnit: 22, seed: 992 + di, back: "mirror" });
          dk.position.set(dx, 0, 4.4 + (di % 2) * 1.6); dk.visible = false; world.add(dk); meshes.push(dk);
          return dk;
        });
        const alertPiece = P2.drawnPiece((gg, ink) => {
          gg.fillStyle = ink("#44403c"); P2.draw2.rect(gg, -0.35, 0, 0.7, 3.8, 0.1);
          gg.fillStyle = ink("#f59e0b", "print"); P2.draw2.ell(gg, 0, 4.15, 0.65, 0.65);
          gg.fillStyle = ink("#fef08a", "print"); P2.draw2.ell(gg, 0, 4.15, 0.35, 0.35);
        }, { w: 1.8, h: 5.2, res: 26, name: "alert_beacon" });
        const alertPillar = P3.makeCard(alertPiece[0], { paint: alertPiece[1], paper, thickness: 0.14, ink: "#1c1917", pxPerUnit: 24, seed: 991, back: "mirror" });
        alertPillar.position.set(-5.5, 0, -13.5); alertPillar.visible = false; world.add(alertPillar);
        const eraTag = addPropTag(() => new THREE.Vector3(0, 8.0, 4.8), () => true, "⏳ 千萬年快轉造山：-500 萬年", "tone-gold is-aura");
        addPropTag(() => pLeft.position.clone().add(new THREE.Vector3(-1.2, 2.8, 0)), () => pLeft.visible, "歐亞板塊（上方）", "tone-gold");
        addPropTag(() => pRight.position.clone().add(new THREE.Vector3(1.2, 2.6, 0)), () => pRight.visible, "菲律賓海板塊（隱沒）", "tone-blue");
        const mountTag = addPropTag(() => pMount.position.clone().add(new THREE.Vector3(0, 5.2, 0)), () => pMount.visible && pMount.scale.x > 0.35, "⛰️ 中央山脈：給到夯！", "tone-green is-aura");
        meshes.push(pLeft, pRight, pMount, alertPillar);
        extras.pLeft = pLeft; extras.pRight = pRight; extras.pMount = pMount;
        extras.alertPillar = alertPillar; extras.desks = desks; extras.eraTag = eraTag; extras.mountTag = mountTag;
        extras.hugger = secondRes; extras.delulu = thirdRes;
        hero.root.position.set(0, 0, 0.8); hero.facing = 0; hero.root.rotation.y = 0;
        showSpeechBubble(hero, "⏳ 先看千萬年慢動作：兩大板塊擠壓台灣！", 3.8, false);
        setTheaterCam(0, 3.4, 3.2, 76);
        playPaperSfx("rustle");
      }

      theaterEvent = {
        id,
        phase: "act1",
        t: 0,
        step: 0,
        meshes,
        propTags,
        wrapEl,
        badgeEl,
        msgEl,
        champ,
        champIdx,
        hero,
        heroIdx,
        leadRes,
        secondRes,
        thirdRes,
        dollSnapshots,
        propSnapshots,
        extras,
        anchorPos: new THREE.Vector3(0, 6.5, 2.0),
      };
      syncTimeCountdownTitle();
      wake();
      return true;
    };

    const cleanupGodzilla = (silent = false) => {
      if (!godzillaEvent) return;
      const gv = godzillaEvent;
      if (gv.gzMesh?.parent) gv.gzMesh.parent.remove(gv.gzMesh);
      if (gv.whipMesh?.parent) gv.whipMesh.parent.remove(gv.whipMesh);
      if (gv.scaleDrop?.parent) gv.scaleDrop.parent.remove(gv.scaleDrop);
      if (gv.propTags) gv.propTags.forEach((pt) => { if (pt.el?.parentNode) pt.el.parentNode.removeChild(pt.el); });
      if (gv.gzWrapEl?.parentNode) gv.gzWrapEl.parentNode.removeChild(gv.gzWrapEl);
      // Restore all buildings cleanly
      gv.propSnapshots.forEach((snap, rec) => {
        rec.group.position.set(snap.px, snap.py, snap.pz);
        rec.group.rotation.z = 0;
        rec.group.rotation.x = 0;
      });
      // Restore champion scale & visibility
      if (gv.champ) {
        gv.champ.root.scale.setScalar(gv.champOrigScale);
        gv.champ.bodyPivot.position.y = 0;
        gv.champ.bodyPivot.rotation.z = 0;
        if (gv.champ.leftArm) gv.champ.leftArm.rotation.set(0, 0, 0);
        if (gv.champ.rightArm) gv.champ.rightArm.rotation.set(0, 0, 0);
      }
      // Restore all residents
      gv.evacStates.forEach((st) => {
        st.doll.root.visible = true;
        st.doll.root.scale.setScalar(st.origScale);
        st.doll.bodyPivot.position.y = 0;
        st.doll.state = "walk";
        st.doll.target = st.origPos.clone();
        st.doll.stateTimer = 2.0 + Math.random() * 2.0;
      });
      godzillaEvent = null;
      nextTheaterIdx = (1 + Math.floor(Math.random() * (THEATER_CATALOG.length - 1))) % THEATER_CATALOG.length;
      nextGodzillaAt = performance.now() * 0.001 + 600 + Math.random() * 300;
      if (isGameMode && typeof opts.onGodzillaTheaterState === "function") {
        try { opts.onGodzillaTheaterState("idle"); } catch {}
      }
      syncTimeCountdownTitle();
      if (!silent && isGameMode && typeof opts.onGodzillaAttack === "function") {
        try { opts.onGodzillaAttack(); } catch {}
      }
    };

    const triggerGodzilla = () => {
      if (activeWorldView !== "plaza" || principalEvent || godzillaEvent || theaterEvent || alienVisit || playerRiverFall || playerTrainLaunch || editMode || hideDolls || dolls.length === 0) return false;
      dismissRally(false);
      dismissWardRally(false);
      const gzMesh = createGodzillaMesh();
      gzMesh.position.set(-48, 0, 3.2);
      world.add(gzMesh);

      const gzWrapEl = document.createElement("div");
      gzWrapEl.className = "plaza-ufo-wrap";
      gzWrapEl.innerHTML = `<div class="plaza-ufo-bubble"><span class="plaza-ufo-badge">🦖 吉古拉（哥吉拉的弟弟）</span><span class="plaza-ufo-msg">${pickGzLine("enter", GODZILLA_ENTER_LINES)}</span></div>`;
      labelsLayer.appendChild(gzWrapEl);
      const gzBadgeEl = gzWrapEl.querySelector(".plaza-ufo-badge");
      const gzMsgEl = gzWrapEl.querySelector(".plaza-ufo-msg");

      // Prominent hand-drawn paper whip for the Champion duel
      const whipMesh = createWhipMesh();
      whipMesh.visible = false;
      world.add(whipMesh);

      const scaleDropPiece = P2.drawnPiece((gg, ink) => {
        gg.fillStyle = ink("#5eead4"); P2.draw2.poly(gg, [[0, 0], [1.4, 0.3], [0.7, 1.5], [-0.4, 0.8]]);
      }, { w: 2.2, h: 1.8, res: 24, name: "kaiju_scale" });
      const scaleDrop = P3.makeCard(scaleDropPiece[0], { paint: scaleDropPiece[1], paper, thickness: 0.1, ink: "#134e4a", pxPerUnit: 22, seed: 993, back: "mirror" });
      scaleDrop.visible = false; world.add(scaleDrop);

      const champIdx = Math.max(0, dolls.findIndex((d) => d.item?.isChampion));
      const champ = dolls[champIdx];
      const champOrigScale = champ.dollScale;
      const champOrigPos = champ.root.position.clone();

      // Snapshot editable props & houses so shaking never corrupts saved positions
      const propSnapshots = new Map();
      const houseSpots = [];
      editableProps.forEach((rec) => {
        propSnapshots.set(rec, { px: rec.group.position.x, py: rec.group.position.y, pz: rec.group.position.z });
        if (rec.type === "house" || rec.type === "gazebo") houseSpots.push(new THREE.Vector3(rec.group.position.x, 0, rec.group.position.z + 1.2));
      });
      if (!houseSpots.length) houseSpots.push(new THREE.Vector3(-18, 0, -6), new THREE.Vector3(18, 0, -6));

      // Clear any idle chatter before theater begins
      dolls.forEach((d) => {
        d.bubbleTimer = 0;
        if (d.bubbleEl) d.bubbleEl.classList.add("hidden");
      });
      const evacStates = [];
      let nonChampCount = 0;
      let npcDoll = null;
      for (let i = 0; i < dolls.length; i++) {
        if (i === champIdx) continue;
        const d = dolls[i];
        const useTrain = (nonChampCount % 2 === 1);
        if (!npcDoll && !useTrain) npcDoll = d;
        nonChampCount++;
        const hSpot = houseSpots[i % houseSpots.length];
        evacStates.push({
          doll: d,
          useTrain,
          origScale: d.dollScale,
          origPos: d.root.position.clone(),
          evacTarget: useTrain ? new THREE.Vector3(8.5 + (i % 4) * 1.1, 0, -27.2) : hSpot.clone().add(new THREE.Vector3((i % 3 - 1) * 1.4, 0, 0.8)),
          boarded: false,
        });
      }
      const helperDoll = evacStates.find((st) => st.doll !== npcDoll && !st.useTrain)?.doll || evacStates.find((st) => st.doll !== npcDoll)?.doll || null;
      const propTags = [];
      const addGzTag = (getPos, isVisible, text, tone = "") => {
        const el = document.createElement("div");
        el.className = `plaza-prop-tag${tone ? " " + tone : ""}`;
        el.textContent = text;
        el.style.display = "none";
        labelsLayer.appendChild(el);
        const pt = { getPos, isVisible, el };
        propTags.push(pt);
        return pt;
      };
      const gzFlags = {};
      addGzTag(() => npcDoll ? npcDoll.root.position.clone().add(new THREE.Vector3(0, 4.1, 0)) : new THREE.Vector3(), () => Boolean(npcDoll && gzFlags.npc), "🔁 嚇傻定格", "tone-gold is-aura");
      const auraTag = addGzTag(() => {
        const eff = champ.dollScale ? (champ.root.scale.x / champ.dollScale) : 1;
        return new THREE.Vector3(
          champ.root.position.x + 2.2,
          champ.root.position.y + (champ.bodyPivot.position.y + champ.headWorldOffset) * eff + 1.9,
          champ.root.position.z
        );
      }, () => Boolean(gzFlags.aura), pickSlang("auraUp"), "tone-purple is-aura");
      addGzTag(() => scaleDrop.position.clone().add(new THREE.Vector3(0, 2.2, 0)), () => scaleDrop.visible, "🦖 吉古拉的閃亮鱗片！", "tone-green is-aura");

      // Wide cinematic opening shot from the West
      setTheaterCam(-18, 3.5, 3.0, 78);
      playPaperSfx("alert");

      godzillaEvent = {
        phase: "act1_enter",
        t: 0,
        duelStep: 0,
        gzMesh,
        gzWrapEl,
        gzBadgeEl,
        gzMsgEl,
        whipMesh,
        scaleDrop,
        propTags,
        auraTag,
        gzFlags,
        npcDoll,
        helperDoll,
        champ,
        champIdx,
        champOrigScale,
        champOrigPos,
        propSnapshots,
        evacStates,
        trainReady: false,
        trainDeparted: false,
      };
      if (isGameMode && typeof opts.onGodzillaTheaterState === "function") {
        try { opts.onGodzillaTheaterState("playing"); } catch {}
      }
      syncTimeCountdownTitle();
      wake();
      return true;
    };

    let lastFramePacedMs = 0;
    let renderFpsFrames = 0;
    let renderFpsLastMs = performance.now();
    let measuredRenderFps = 0;
    const TARGET_FRAME_MS = window.innerWidth <= 768 ? (1000 / 30) : (1000 / 60);
    const tick = (nowMs) => {
      if (!canRunLoop()) {
        rafId = 0;
        prevMs = nowMs;
        return;
      }
      rafId = requestAnimationFrame(tick);
      if (isGameMode && lastFramePacedMs > 0 && (nowMs - lastFramePacedMs) < (TARGET_FRAME_MS - 4.5)) {
        return;
      }
      lastFramePacedMs = nowMs;
      renderFpsFrames++;
      if (nowMs - renderFpsLastMs >= 500) {
        measuredRenderFps = Math.round((renderFpsFrames * 1000) / (nowMs - renderFpsLastMs));
        renderFpsFrames = 0;
        renderFpsLastMs = nowMs;
      }

      const dt = Math.min(0.06, Math.max(0.001, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;

      if (activeRally && nowMs >= activeRally.endTime) dismissRally(false);
      if (activeWardRally && nowMs >= activeWardRally.endTime) dismissWardRally(false);
      if (activeWorldView === "plaza" && !principalEvent && !godzillaEvent && !theaterEvent && !alienVisit && !playerRiverFall && !playerTrainLaunch && !editMode && !hideDolls && !tourMode && nowMs * 0.001 >= nextGodzillaAt && elapsed > 45) {
        if (isGameMode && typeof opts.isPaused === "function" && opts.isPaused()) {
          nextGodzillaAt = nowMs * 0.001 + 12;
        } else if (isGameMode) {
          nextGodzillaAt = nowMs * 0.001 + 540 + Math.random() * 240;
          triggerTheater();
        } else {
          triggerTheater();
        }
      }
      const curSec = Math.floor(nowMs * 0.001);
      if (curSec !== lastCountdownSec) {
        lastCountdownSec = curSec;
        syncTimeCountdownTitle();
      }

      // Real-time local clock sync (updates smoothly every 15s) OR Timelapse auto mode!
      const curModeId = TIME_MODES[timeModeIdx].id;
      if (curModeId === "realtime") {
        if (elapsed - lastTimeUpdate > 15) {
          lastTimeUpdate = elapsed;
          simHour = getRealHour();
          applyTimeOfDay(simHour);
        }
      } else if (curModeId === "auto") {
        simHour = (simHour + dt * 0.25) % 24;
        if (elapsed - lastTimeUpdate > 0.35) {
          lastTimeUpdate = elapsed;
          applyTimeOfDay(simHour);
        }
      }

      // Update 3D Left/Right Signposts & Knowledge District animations (low-cost InstancedMesh)
      district3d?.update(elapsed, curYaw);

      // Hinges & breeze (skip idle sway in smooth mode or while viewing a 3D Knowledge District!)
      if (activeWorldView === "plaza") {
      for (let i = 0; i < hinges.length; i++) {
        const hg = hinges[i];
        if (autoSmoothMode && isGameMode && !hg.pending && Math.abs((hg.spring?.v) || 0) < 0.002 && Math.abs(((hg.spring?.x) ?? hg.open) - hg.open) < 0.002) {
          continue;
        }
        const sw = P3.windSway(elapsed, hg.group.position.x, hg.group.position.z);
        hg.sway = (Number.isFinite(sw) ? sw : 0) * 0.01;
        hg.update(dt);
      }
      }

      // Passing Countryside Paper Train Fleet! (rotates between Enoden, Shinkansen, Steam SL & Freight/Scenic!)
      const activeTrain = getTrainVariant();
      if (trainState === "quake_stop") {
        // Train halts safely during earthquake drill
      } else if (trainState === "evac_in") {
        trainX += 24 * dt;
        if (stationCtrl.getStyle() !== activeTrain.id) {
          stationCtrl.setStyle(activeTrain.id);
          stationHinge.reset(0.18);
          stationHinge.set(1, 0);
          shadowForceDirty = true;
        }
        if (trainX >= 10.0) { trainX = 10.0; trainState = "evac_wait"; if (godzillaEvent) godzillaEvent.trainReady = true; }
      } else if (trainState === "evac_wait") {
        // Wait until Godzilla event triggers departure
      } else if (trainState === "evac_out") {
        trainX += 28 * dt;
        if (trainX > 128) { trainState = "wait"; trainTimer = 4.0; if (godzillaEvent) godzillaEvent.trainDeparted = true; }
      } else if (trainState === "run") {
        trainX += trainDir * 14.5 * (activeTrain.speedMul || 1) * dt;
        if (!stoppedThisPass && stationCtrl.getStyle() !== activeTrain.id) {
          stationCtrl.setStyle(activeTrain.id);
          stationHinge.reset(0.18);
          stationHinge.set(1, 0);
          shadowForceDirty = true;
        }
        if (!stoppedThisPass && Math.abs(trainX - 10.0) < 0.95) {
          trainState = "station";
          trainTimer = 2.6;
          stoppedThisPass = true;
        } else if (Math.abs(trainX) > 128) {
          trainState = "wait";
          trainTimer = 5.5 + Math.random() * 4.5;
        }
      } else if (trainState === "station") {
        trainTimer -= dt;
        if (trainTimer <= 0) trainState = "run";
      } else {
        trainTimer -= dt;
        if (trainTimer <= 0) {
          trainDir = -trainDir;
          trainX = -trainDir * 124;
          trainGroup.rotation.y = trainDir > 0 ? 0 : Math.PI;
          trainGroup.position.z = trainDir > 0 ? -29.85 : -32.15;
          setTrainVariant();
          const nextTrain = getTrainVariant();
          if (stationCtrl.getStyle() !== nextTrain.id) {
            stationCtrl.setStyle(nextTrain.id);
            stationHinge.reset(0.18);
            stationHinge.set(1, 0);
            shadowForceDirty = true;
          }
          stoppedThisPass = false;
          trainState = "run";
        }
      }
      trainGroup.position.x = trainX;
      trainGroup.position.y = 0.08 + (trainState === "run" ? Math.abs(Math.sin(elapsed * 18)) * 0.06 : 0);
      const showTrainSteam = Boolean(activeTrain.hasSteam && trainState !== "wait");
      steamPuffs.forEach((sf) => {
        const p = (elapsed * 0.9 + sf.userData.phase) % 1;
        sf.position.set(activeTrain.steamX - p * 4.2, activeTrain.steamY + p * 3.4, -1.1 + Math.sin(p * 6) * 0.25);
        const s = 0.45 + p * 1.15;
        sf.scale.setScalar(s);
        sf.visible = showTrainSteam;
      });

      // Windmill, Boat, Clouds, Flying Birds, Pigeons
      for (let i = 0; i < windmillHubs.length; i++) windmillHubs[i].rotation.z = -elapsed * 0.72;
      boatMesh.position.x = -9.5 + Math.sin(elapsed * 0.24) * 5.2;
      boatMesh.position.y = 0.08 + Math.sin(elapsed * 2.2) * 0.06;
      boatMesh.rotation.z = Math.sin(elapsed * 1.9) * 0.05;

      clouds.forEach((c) => {
        c.x += c.spd * dt;
        if (c.x > 160) c.x = -160;
        c.mesh.position.set(c.x, c.y + Math.sin(elapsed * 0.35 + c.phase) * 0.25, c.z);
      });

      birds.forEach((b) => {
        const a = elapsed * b.spd + b.phase;
        const bx = Math.cos(a) * b.radX, bz = -16 + Math.sin(a) * b.radZ;
        b.g.position.set(bx, b.y + Math.sin(a * 2) * 1.1, bz);
        b.g.rotation.y = Math.atan2(-Math.sin(a) * b.radX, Math.cos(a) * b.radZ);
        const glideCycle = Math.sin(elapsed * 0.9 + b.phase);
        const flap = glideCycle > -0.35 ? Math.sin(elapsed * 8.5 + b.phase) * 0.56 : 0.14;
        b.wL.rotation.z = flap; b.wR.rotation.z = -flap;
      });

      // Quirky Mountain Monsters Easter Egg peeking between mountains (paused during theaters or inside 3D Knowledge Districts)
      if (activeWorldView !== "plaza" || theaterEvent || godzillaEvent) {
        if (mountainGag.active) {
          mountainGag.active = false;
          mGoofL.visible = false; mGoofR.visible = false; mBonk.visible = false;
          mountainGag.nextAt = elapsed + 16 + Math.random() * 14;
        }
        hideMountainBubbles();
      } else if (!mountainGag.active) {
        hideMountainBubbles();
        if (elapsed >= mountainGag.nextAt) {
          const gaps = [[-36, 7.2], [-14, 7.6], [14, 7.2], [36, 6.8]];
          const pick = gaps[Math.floor(Math.random() * gaps.length)];
          mountainGag.active = true;
          mountainGag.t = 0;
          mountainGag.dur = 8.4;
          mountainGag.skit = (mountainGag.skit + 1) % 3;
          const pool = MOUNTAIN_GAG_LINES[mountainGag.skit] || MOUNTAIN_GAG_LINES[0];
          const pair = pool[Math.floor(Math.random() * pool.length)];
          mountainGag.lineL = pair[0];
          mountainGag.lineR = pair[1];
          mountainGag.cx = pick[0];
          mountainGag.baseY = pick[1];
          mLeftPool.forEach((c) => { c.visible = false; });
          mRightPool.forEach((c) => { c.visible = false; });
          mGoofL = mLeftPool[Math.floor(Math.random() * mLeftPool.length)];
          mGoofR = mRightPool[Math.floor(Math.random() * mRightPool.length)];
          mGoofL.visible = true; mGoofR.visible = true; mBonk.visible = false;
          mGoofL.rotation.set(0, 0, 0); mGoofR.rotation.set(0, 0, 0);
        }
      } else {
        mountainGag.t += dt;
        const gt = mountainGag.t;
        const gp = Math.min(1, gt / mountainGag.dur);
        const rise = gp < 0.16 ? gp / 0.16 : (gp > 0.84 ? (1 - gp) / 0.16 : 1);
        const easeRise = 1 - Math.pow(1 - Math.max(0, Math.min(1, rise)), 2);
        const gY = -5.5 + (mountainGag.baseY + 7.2) * easeRise;
        const gZ = -67;
        const cx = mountainGag.cx;
        if (mountainGag.skit === 0) {
          // Skit 0: Independent Weapon Slap Duel + Comic Bonk Starburst
          const duelWave = Math.sin(gt * 9.0);
          const lunge = Math.max(0, duelWave);
          mGoofL.position.set(cx - 4.4 + lunge * 1.4, gY + Math.abs(Math.sin(gt * 7)) * 0.45, gZ);
          mGoofR.position.set(cx + 4.4 - Math.max(0, -duelWave) * 1.4, gY + Math.abs(Math.cos(gt * 7)) * 0.45, gZ);
          mGoofL.rotation.z = duelWave * 0.18;
          mGoofR.rotation.z = duelWave * 0.18;
          if (mGoofL.userData.weapon) mGoofL.userData.weapon.rotation.z = -0.35 - Math.abs(duelWave) * 0.85;
          if (mGoofR.userData.weapon) mGoofR.userData.weapon.rotation.z = 0.35 + Math.abs(duelWave) * 0.85;
          mBonk.visible = gp > 0.22 && gp < 0.78 && Math.abs(duelWave) > 0.65;
          mBonk.position.set(cx, gY + 5.2 + Math.abs(duelWave) * 0.8, gZ + 1.2);
          mBonk.rotation.z = Math.sin(gt * 14) * 0.28;
        } else if (mountainGag.skit === 1) {
          // Skit 1: Goofy Ridge Chase & Mutual Wipeout Tumble
          const dash = Math.sin(gt * 2.2) * 7.5;
          const wipe = gp > 0.62 ? Math.min(1, (gp - 0.62) / 0.22) : 0;
          mGoofL.position.set(cx + dash - 2.6, gY + Math.abs(Math.sin(gt * 11)) * 0.75 - wipe * 3.2, gZ);
          mGoofR.position.set(cx + dash + 3.2, gY + Math.abs(Math.cos(gt * 11)) * 0.75 - wipe * 3.2, gZ);
          mGoofL.rotation.z = wipe * 1.45 + Math.sin(gt * 9) * 0.14;
          mGoofR.rotation.z = -wipe * 1.45 - Math.sin(gt * 9) * 0.14;
          if (mGoofL.userData.weapon) mGoofL.userData.weapon.rotation.z = Math.sin(gt * 12) * 0.45;
          if (mGoofR.userData.weapon) mGoofR.userData.weapon.rotation.z = -Math.sin(gt * 12) * 0.45;
          mBonk.visible = wipe > 0.15 && wipe < 0.95;
          mBonk.position.set(cx + dash, gY + 4.8, gZ + 1.2);
          mBonk.rotation.z += dt * 4;
        } else {
          // Skit 2: Synchronized Squatting & Accidental Headbutt Clonk
          const bump = gp > 0.35 && gp < 0.6 ? Math.sin(((gp - 0.35) / 0.25) * Math.PI) : 0;
          const dizzy = gp >= 0.6 ? Math.sin(gt * 12) * 0.26 : 0;
          mGoofL.position.set(cx - 4.4 + bump * 2.4, gY + Math.abs(Math.sin(gt * 5.2)) * 0.65, gZ);
          mGoofR.position.set(cx + 4.4 - bump * 2.4, gY + Math.abs(Math.sin(gt * 5.2)) * 0.65, gZ);
          mGoofL.rotation.z = -bump * 0.36 + dizzy;
          mGoofR.rotation.z = bump * 0.36 - dizzy;
          if (mGoofL.userData.weapon) mGoofL.userData.weapon.rotation.z = Math.sin(gt * 6) * 0.35;
          if (mGoofR.userData.weapon) mGoofR.userData.weapon.rotation.z = -Math.sin(gt * 6) * 0.35;
          mBonk.visible = bump > 0.45;
          mBonk.position.set(cx, gY + 5.5, gZ + 1.2);
        }
        if (gp >= 1) {
          mountainGag.active = false;
          mGoofL.visible = false; mGoofR.visible = false; mBonk.visible = false;
          hideMountainBubbles();
          mountainGag.nextAt = elapsed + 20 + Math.random() * 14;
        } else {
          syncMountainBubble(mGagUiL, mGoofL, mountainGag.lineL, gp >= 0.12 && gp < 0.52, -1);
          syncMountainBubble(mGagUiR, mGoofR, mountainGag.lineR, gp >= 0.52 && gp < 0.92, 1);
        }
      }

      pigeons.forEach((pg) => {
        const t = elapsed * 0.9 + pg.phase;
        pg.mesh.position.x = pg.cx + Math.cos(t) * 1.1;
        pg.mesh.position.z = pg.cz + Math.sin(t * 0.8) * 0.8;
        pg.mesh.position.y = Math.abs(Math.sin(elapsed * 7 + pg.phase)) * 0.14;
      });
      ducks.forEach((dk) => {
        const t = elapsed * 0.45 + dk.phase;
        dk.mesh.position.x = dk.cx + Math.sin(t) * 1.8;
        dk.mesh.position.z = dk.cz + Math.cos(t * 0.7) * 0.45;
        dk.mesh.position.y = 0.08 + Math.sin(elapsed * 2.2 + dk.phase) * 0.04;
      });
      if (!editMode && roamingAnimals.length > 0) {
        for (let i = 0; i < roamingAnimals.length; i++) {
          const a = roamingAnimals[i];
          const rec = a.rec;
          if (!editableProps.has(rec.id) || !rec.group?.visible) continue;
          const pos = rec.group.position;
          const node = rec.node;
          const absS = Math.abs(node.scale.y || rec.baseScale || 1);
          a.timer -= dt;
          if (a.flipCooldown > 0) a.flipCooldown -= dt;
          if (a.state === "idle") {
            // Smooth cardstock flip even while idling
            a.curFacing += (a.facing - a.curFacing) * Math.min(1, dt * 6.5);
            if (Math.abs(a.curFacing) < 0.08) node.scale.x = absS * (a.facing >= 0 ? 0.08 : -0.08);
            else node.scale.x = absS * a.curFacing;
            // Cute idle breathing / grazing tilt
            node.position.y = 0;
            if (a.type === "sheep" || a.type === "deer") {
              node.rotation.z = Math.sin(elapsed * 1.8 + a.phase) * 0.07;
            } else {
              node.rotation.z = Math.sin(elapsed * 3.0 + a.phase) * 0.03;
            }
            if (a.timer <= 0) {
              const next = pickAnimalTarget(a);
              a.tx = next.tx; a.tz = next.tz;
              a.stuckTimer = 0;
              a.state = "walk";
              a.timer = (a.type === "dog" || a.type === "cat") ? (3.5 + Math.random() * 4.0) : (4.5 + Math.random() * 4.5);
            }
          } else {
            const dx = a.tx - pos.x;
            const dz = a.tz - pos.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.45 || a.timer <= 0) {
              a.state = "idle";
              a.timer = (a.type === "dog" || a.type === "cat") ? (0.9 + Math.random() * 1.8) : (2.0 + Math.random() * 3.0);
            } else {
              const step = Math.min(dist, a.speed * dt);
              const nx = pos.x + (dx / dist) * step;
              const nz = pos.z + (dz / dist) * step;
              if (isPointClear(nx, nz, 0.35)) {
                pos.x = nx; pos.z = nz;
                a.stuckTimer = 0;
              } else {
                a.stuckTimer += dt;
                // Pause briefly on obstacle instead of flip-flopping every frame
                if (a.stuckTimer > 0.25) {
                  a.stuckTimer = 0;
                  a.state = "idle";
                  a.timer = 0.8 + Math.random() * 1.0;
                }
              }
              // Turn cooldown + horizontal deadzone prevents jittery flip-flopping
              if (a.flipCooldown <= 0 && Math.abs(dx) > 0.35 && Math.abs(dx) > Math.abs(dz) * 0.28) {
                const want = dx >= 0 ? 1 : -1;
                if (want !== a.facing) {
                  a.facing = want;
                  a.flipCooldown = 0.65;
                }
              }
              // Smooth paper-cutout horizontal turn (never pops 180° in 1 frame)
              a.curFacing += (a.facing - a.curFacing) * Math.min(1, dt * 6.5);
              if (Math.abs(a.curFacing) < 0.08) node.scale.x = absS * (a.facing >= 0 ? 0.08 : -0.08);
              else node.scale.x = absS * a.curFacing;
              node.position.y = Math.abs(Math.sin(elapsed * a.hopFreq + a.phase)) * a.hopAmp;
              node.rotation.z = Math.sin(elapsed * a.hopFreq + a.phase) * 0.045;
            }
          }
        }
      }
      fallingLeaves.forEach((lf) => {
        const fall = (elapsed * lf.speed + lf.phase) % 10.5;
        lf.mesh.position.y = 10.5 - fall;
        lf.mesh.position.x = lf.baseX + Math.sin(elapsed * 1.3 + lf.phase) * 1.6;
        lf.mesh.position.z = lf.baseZ + Math.cos(elapsed * 0.9 + lf.phase) * 1.0;
        lf.mesh.rotation.z = elapsed * 1.8 + lf.phase;
        lf.mesh.rotation.x = Math.sin(elapsed * 2.1 + lf.phase) * 0.6;
      });

      if (rallyWaveTimer > 0) {
        rallyWaveTimer = Math.max(0, rallyWaveTimer - dt);
        const prog = 1 - rallyWaveTimer / 1.25;
        const s = 1 + prog * 11.5;
        rallyWave.scale.set(s, s, 1);
        rallyWave.material.opacity = (1 - prog) * 0.72;
      } else {
        rallyWave.material.opacity = 0;
      }

      // Residents AI: Emotes, Rally, Slacking, Multi-Job Work, Roaming!
      const activeFocus = pinnedIdx >= 0 ? pinnedIdx : hoveredIdx;
      for (let i = 0; i < dolls.length; i++) {
        const d = dolls[i];
        if (d.meRing) {
          d.meRing.rotation.z = elapsed * 0.9;
          const pulse = 1 + Math.sin(elapsed * 3.4) * 0.08;
          d.meRing.scale.set(pulse, pulse, 1);
        }
        if (d.bubbleTimer > 0) {
          d.bubbleTimer -= dt;
          if (d.bubbleTimer <= 0) d.bubbleEl.classList.add("hidden");
        }
        if (d.hopBoost > 0) d.hopBoost = Math.max(0, d.hopBoost - dt * 1.8);
        if (d.capeMesh) d.capeMesh.rotation.x = 0.34 + Math.sin(elapsed * 3.2 + i) * 0.05;

        if (principalEvent) {
          // ALL residents (and player!) must frantically pretend to study diligently!
          const pv = principalEvent;
          const isMePunish = (pv.phase === "punish" && d === pv.targetDoll);
          turnTowards(d, curYaw, 10, dt);
          d.leftFoot.rotation.x = 0;
          d.rightFoot.rotation.x = 0;
          if (isMePunish) {
            // Frantic punishment writing motion
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 7.5)) * 0.05;
            d.bodyPivot.rotation.x = 0.24 + Math.sin(elapsed * 9.0) * 0.05;
            d.bodyPivot.rotation.z = Math.sin(elapsed * 12.0) * 0.04;
            d.leftArm.rotation.x = -0.78;
            d.leftArm.rotation.z = 0.22;
            d.rightArm.rotation.x = -0.88 + Math.sin(elapsed * 18.0) * 0.24;
            d.rightArm.rotation.z = -0.24 + Math.cos(elapsed * 18.0) * 0.18;
          } else if (pv.phase === "punish") {
            // Other residents gloat / schadenfreude while the player is being punished!
            const spec = pv.crowdSpecs?.get(d);
            if (spec) {
              const stepP = Math.min(1, pv.t / 1.15);
              const ease = stepP * (2 - stepP);
              const nx = spec.startPos.x + (spec.goalX - spec.startPos.x) * ease;
              const nz = spec.startPos.z + (spec.goalZ - spec.startPos.z) * ease;
              d.root.position.set(nx, bridgeHeightAt(nx, nz), nz);
            }
            const laugh = Math.sin(elapsed * 11.5 + i * 1.4);
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9.2 + i * 0.9)) * 0.22;
            d.bodyPivot.rotation.x = -0.10 + laugh * 0.08;
            d.bodyPivot.rotation.z = laugh * 0.13;
            // Pointing/teasing with one hand & laughing wildly with the other!
            const pointRight = (pv.targetDoll && pv.targetDoll.root.position.x >= d.root.position.x);
            if (pointRight) {
              d.rightArm.rotation.x = -0.55 + laugh * 0.15;
              d.rightArm.rotation.z = -1.35 + Math.sin(elapsed * 14 + i) * 0.28;
              d.leftArm.rotation.x = -0.85;
              d.leftArm.rotation.z = 0.35 + laugh * 0.18;
            } else {
              d.leftArm.rotation.x = -0.55 + laugh * 0.15;
              d.leftArm.rotation.z = 1.35 - Math.sin(elapsed * 14 + i) * 0.28;
              d.rightArm.rotation.x = -0.85;
              d.rightArm.rotation.z = -0.35 + laugh * 0.18;
            }
          } else if (pv.phase === "outro" && pv.outcome === "pass" && d === pv.targetDoll) {
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 11)) * 0.36;
            d.bodyPivot.rotation.x = 0;
            d.bodyPivot.rotation.z = Math.sin(elapsed * 11) * 0.1;
            d.leftArm.rotation.x = -0.2; d.rightArm.rotation.x = -0.2;
            d.leftArm.rotation.z = 2.4; d.rightArm.rotation.z = -2.4;
          } else {
            // Upright "holding invisible textbook & nodding intently" pose!
            const nod = Math.sin(elapsed * 4.2 + i * 1.1);
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 3.0 + i)) * 0.03;
            d.bodyPivot.rotation.x = 0.14 + nod * 0.06;
            d.bodyPivot.rotation.z = Math.sin(elapsed * 14.0 + i) * 0.022;
            d.leftArm.rotation.x = -0.84 + nod * 0.06;
            d.rightArm.rotation.x = -0.84 - nod * 0.06;
            d.leftArm.rotation.z = 0.26;
            d.rightArm.rotation.z = -0.26;
          }
          continue;
        }
        if (godzillaEvent || theaterEvent) {
          if (!theaterEvent) d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 8.5 + i)) * 0.08;
          continue;
        }
        if (isGameMode && i === myIndex && !d.isDragging) {
          if (playerTrainHitCooldown > 0) playerTrainHitCooldown = Math.max(0, playerTrainHitCooldown - dt);
          if (playerRiverFallCooldown > 0) playerRiverFallCooldown = Math.max(0, playerRiverFallCooldown - dt);
          if (playerRiverFall) {
            const rf = playerRiverFall;
            rf.t += dt;
            if (rf.rippleMesh) {
              const rp = (elapsed * 1.35) % 1;
              const rs = 0.75 + rp * 2.1;
              rf.rippleMesh.scale.set(rs, rs, 1);
              rf.rippleMesh.material.opacity = (1 - rp) * 0.72;
              rf.rippleMesh.position.set(rf.waterX, 0.08, rf.waterZ);
            }
            if (rf.phase === "splash") {
              const p = Math.min(1, rf.t / 0.55);
              const cx = rf.sx + (rf.waterX - rf.sx) * p;
              const cz = rf.sz + (rf.waterZ - rf.sz) * p;
              const cy = rf.sy * (1 - p) - 0.40 * p + Math.sin(p * Math.PI) * 1.45;
              d.root.position.set(cx, cy, cz);
              d.bodyPivot.rotation.z = Math.sin(p * Math.PI) * 0.45 * rf.dir;
              d.leftArm.rotation.z = 1.65;
              d.rightArm.rotation.z = -1.65;
              if (!tourMode) {
                targetFocus.x += (rf.waterX - targetFocus.x) * Math.min(1, dt * 4.2);
                targetFocus.y += (1.6 - targetFocus.y) * Math.min(1, dt * 4.2);
                targetFocus.z += (rf.waterZ + 3.2 - targetFocus.z) * Math.min(1, dt * 4.2);
                targetDist += (Math.min(rf.prevDist, 38) - targetDist) * Math.min(1, dt * 3.0);
              }
              if (p >= 1) {
                rf.phase = "struggle";
                rf.t = 0;
              }
            } else if (rf.phase === "struggle") {
              d.root.position.set(rf.waterX, -0.44 + Math.sin(elapsed * 7.8) * 0.13, rf.waterZ);
              d.bodyPivot.position.y = 0;
              d.bodyPivot.rotation.z = Math.sin(elapsed * 9.5) * 0.14;
              d.leftArm.rotation.x = -0.3;
              d.rightArm.rotation.x = -0.3;
              d.leftArm.rotation.z = 2.25 + Math.sin(elapsed * 14) * 0.42;
              d.rightArm.rotation.z = -2.25 - Math.sin(elapsed * 14) * 0.42;
              d.leftFoot.rotation.x = Math.sin(elapsed * 12) * 0.5;
              d.rightFoot.rotation.x = -Math.sin(elapsed * 12) * 0.5;
              if (d.bubbleEl) {
                d.bubbleEl.textContent = "🌊 救命啊！快打水域安全標語自救！";
                d.bubbleEl.classList.add("is-urgent");
                d.bubbleEl.classList.remove("hidden");
                d.bubbleTimer = 1.2;
              }
              if (!tourMode) {
                targetFocus.x += (rf.waterX - targetFocus.x) * Math.min(1, dt * 2.5);
                targetFocus.y += (1.5 - targetFocus.y) * Math.min(1, dt * 2.5);
                targetFocus.z += (rf.waterZ + 3.2 - targetFocus.z) * Math.min(1, dt * 2.5);
              }
            } else if (rf.phase === "self_jump") {
              const p = Math.min(1, rf.t / 0.85);
              const ease = p * (2 - p);
              const cx = rf.waterX + (rf.safeX - rf.waterX) * ease;
              const cz = rf.waterZ + (rf.safeZ - rf.waterZ) * ease;
              const cy = -0.40 * (1 - p) + Math.sin(p * Math.PI) * 3.2;
              d.root.position.set(cx, cy, cz);
              d.bodyPivot.rotation.z = Math.sin(p * Math.PI * 2) * 0.18;
              d.leftArm.rotation.z = 1.1;
              d.rightArm.rotation.z = -1.1;
              if (!tourMode) {
                targetFocus.x += (cx - targetFocus.x) * Math.min(1, dt * 4.5);
                targetFocus.y += (3.2 - targetFocus.y) * Math.min(1, dt * 3.5);
                targetFocus.z += (cz - 1.0 - targetFocus.z) * Math.min(1, dt * 4.5);
                if (Number.isFinite(rf.prevDist)) targetDist += (rf.prevDist - targetDist) * Math.min(1, dt * 2.4);
              }
              if (p >= 1) {
                d.root.position.set(rf.safeX, 0, rf.safeZ);
                d.bodyPivot.rotation.z = 0;
                d.bodyPivot.position.y = 0;
                d.leftArm.rotation.x = 0;
                d.rightArm.rotation.x = 0;
                d.leftArm.rotation.z = 0.12;
                d.rightArm.rotation.z = -0.12;
                d.leftFoot.rotation.x = 0;
                d.rightFoot.rotation.x = 0;
                d.hopBoost = 0.72;
                if (d.bubbleEl) {
                  d.bubbleEl.textContent = "🏊 呼～記住水域安全標語，自己游上岸了！";
                  d.bubbleEl.classList.remove("is-urgent");
                  d.bubbleEl.classList.remove("hidden");
                  d.bubbleTimer = 3.6;
                }
                if (!tourMode && Number.isFinite(rf.prevDist)) targetDist = rf.prevDist;
                disposeRiverRipple(rf);
                playerRiverFallCooldown = 45;
                playerRiverFall = null;
              }
            } else if (rf.phase === "ufo_in") {
              const p = Math.min(1, rf.t / 1.35);
              const ease = 1 - Math.pow(1 - p, 2.4);
              const wob = Math.pow(1 - p, 1.2);
              d.root.position.set(rf.waterX, -0.44 + Math.sin(elapsed * 7.8) * 0.12, rf.waterZ);
              d.leftArm.rotation.z = 2.2 + Math.sin(elapsed * 12) * 0.35;
              d.rightArm.rotation.z = -2.2 - Math.sin(elapsed * 12) * 0.35;
              if (playerTrainRescueUfo) {
                const ru = playerTrainRescueUfo;
                ru.ufoGroup.position.set(
                  rf.waterX - rf.dir * 26 * (1 - ease) + Math.sin(rf.t * 4.2) * 2.2 * wob,
                  16 - (16 - 7.4) * ease,
                  rf.waterZ - 5 * (1 - ease)
                );
                ru.ufoGroup.rotation.z = Math.sin(rf.t * 4.5) * 0.22 * wob;
                ru.ufoGroup.rotation.y += dt * 1.4;
              }
              if (p >= 1) {
                rf.phase = "ufo_lift";
                rf.t = 0;
                if (playerTrainRescueUfo) {
                  playerTrainRescueUfo.beam.visible = true;
                  playerTrainRescueUfo.ufoGroup.rotation.z = 0;
                  if (playerTrainRescueUfo.ufoMsgEl) playerTrainRescueUfo.ufoMsgEl.textContent = "🛸 啟動光束吊起中…";
                }
                playPaperSfx("rustle");
              }
            } else if (rf.phase === "ufo_lift") {
              const p = Math.min(1, rf.t / 1.05);
              const ease = p * p * (3 - 2 * p);
              const cy = -0.40 + (5.2 + 0.40) * ease;
              d.root.position.set(rf.waterX, cy, rf.waterZ);
              d.bodyPivot.rotation.z = Math.sin(rf.t * 10) * 0.08;
              d.leftArm.rotation.z = 1.4;
              d.rightArm.rotation.z = -1.4;
              if (playerTrainRescueUfo) {
                const ru = playerTrainRescueUfo;
                ru.ufoGroup.position.set(rf.waterX, 7.4 + Math.sin(rf.t * 3.5) * 0.16, rf.waterZ);
                ru.ufoGroup.rotation.y += dt * 1.4;
                ru.beam.material.opacity = 0.24 + Math.sin(rf.t * 12) * 0.06;
              }
              if (p >= 1) {
                disposeRiverRipple(rf);
                rf.phase = "ufo_carry";
                rf.t = 0;
                if (playerTrainRescueUfo?.ufoMsgEl) playerTrainRescueUfo.ufoMsgEl.textContent = "🛸 平安送回岸上草地…";
              }
            } else if (rf.phase === "ufo_carry") {
              const p = Math.min(1, rf.t / 1.15);
              const ease = p * p * (3 - 2 * p);
              const cx = rf.waterX + (rf.safeX - rf.waterX) * ease;
              const cz = rf.waterZ + (rf.safeZ - rf.waterZ) * ease;
              d.root.position.set(cx, 5.2 + Math.sin(rf.t * 6) * 0.12, cz);
              if (playerTrainRescueUfo) {
                const ru = playerTrainRescueUfo;
                ru.ufoGroup.position.set(cx, 7.4 + Math.sin(rf.t * 3.5) * 0.16, cz);
                ru.ufoGroup.rotation.y += dt * 1.3;
                ru.beam.material.opacity = 0.24 + Math.sin(rf.t * 12) * 0.06;
              }
              if (!tourMode) {
                targetFocus.x += (cx - targetFocus.x) * Math.min(1, dt * 3.5);
                targetFocus.y += (3.8 - targetFocus.y) * Math.min(1, dt * 3.0);
                targetFocus.z += (cz - 1.0 - targetFocus.z) * Math.min(1, dt * 3.5);
              }
              if (p >= 1) {
                rf.phase = "ufo_drop";
                rf.t = 0;
              }
            } else if (rf.phase === "ufo_drop") {
              const p = Math.min(1, rf.t / 1.0);
              const ease = p * p * (3 - 2 * p);
              d.root.position.set(rf.safeX, 5.2 * (1 - ease), rf.safeZ);
              if (playerTrainRescueUfo) {
                const ru = playerTrainRescueUfo;
                ru.ufoGroup.position.set(rf.safeX, 7.4 - 0.6 * ease, rf.safeZ);
                ru.ufoGroup.rotation.y += dt * 1.2;
                ru.beam.material.opacity = 0.22 * (1 - p);
              }
              if (p >= 1) {
                d.root.position.set(rf.safeX, 0, rf.safeZ);
                d.bodyPivot.rotation.z = 0;
                d.bodyPivot.position.y = 0;
                d.leftArm.rotation.x = 0;
                d.rightArm.rotation.x = 0;
                d.leftArm.rotation.z = 0.12;
                d.rightArm.rotation.z = -0.12;
                d.leftFoot.rotation.x = 0;
                d.rightFoot.rotation.x = 0;
                d.hopBoost = 0.58;
                if (d.bubbleEl) {
                  d.bubbleEl.classList.add("hidden");
                  d.bubbleEl.classList.remove("is-urgent");
                  d.bubbleTimer = 0;
                }
                if (!tourMode && Number.isFinite(rf.prevDist)) targetDist = rf.prevDist;
                if (playerTrainRescueUfo) {
                  playerTrainRescueUfo.phase = "lecture";
                  playerTrainRescueUfo.t = 0;
                  playerTrainRescueUfo.beam.visible = false;
                  if (playerTrainRescueUfo.ufoMsgEl) playerTrainRescueUfo.ufoMsgEl.textContent = rf.lectureLine;
                }
                disposeRiverRipple(rf);
                playerRiverFallCooldown = 45;
                playerRiverFall = null;
                playPaperSfx("pop");
              }
            }
            continue;
          }
          if (playerTrainLaunch) {
            const fl = playerTrainLaunch;
            fl.t += dt;
            if (fl.phase === "fly_out") {
              // Phase 1: Accelerating parabolic ballistic launch toward the distant horizon — shrinks as distance grows!
              const dur = 2.25;
              const t = Math.min(dur, fl.t);
              const p = t / dur;
              // Horizontal impulse + outward acceleration (X along train dir, -Z deeper into far sky)
              const vx0 = 18;
              const ax = 15;
              const dx = fl.dir * (vx0 * t + 0.5 * ax * t * t);
              const vx = vx0 + ax * t;
              const dz = -(10 * t + 0.5 * 14 * t * t);
              // True gravitational parabolic arc: y(t) = vy0 * t - 0.5 * g * t^2
              const vy0 = 43;
              const g = 37.5;
              const curY = Math.max(0.2, vy0 * t - 0.5 * g * t * t);
              const vy = vy0 - g * t;
              const curX = fl.sx + dx;
              const curZ = fl.sz + dz;
              // Shrink smoothly with 3D flight distance so the character becomes tiny in the distance
              const flyDist = Math.hypot(dx, curY, dz);
              const dollScale = Math.max(0.12, 1 / (1 + Math.pow(flyDist / 26, 1.45)));
              const arcTilt = Math.max(-0.42, Math.min(0.42, -fl.dir * Math.atan2(vy, vx) * 0.48));
              d.root.position.set(curX, curY, curZ);
              d.bodyPivot.scale.setScalar(dollScale);
              d.bodyPivot.rotation.z = arcTilt;
              d.bodyPivot.position.y = 0;
              d.leftArm.rotation.x = -0.35;
              d.rightArm.rotation.x = -0.35;
              d.leftArm.rotation.z = 1.25;
              d.rightArm.rotation.z = -1.25;
              d.leftFoot.rotation.x = 0.25;
              d.rightFoot.rotation.x = -0.25;
              if (d.bubbleEl) {
                const bubbleScale = Math.max(0.28, 0.25 + 0.75 * dollScale);
                const bubbleOpacity = p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 1;
                d.bubbleEl.textContent = "啊";
                d.bubbleEl.classList.add("is-urgent", "is-train-scream");
                d.bubbleEl.style.setProperty("--scream-scale", bubbleScale.toFixed(3));
                d.bubbleEl.style.opacity = bubbleOpacity.toFixed(3);
                d.bubbleEl.classList.remove("hidden");
                d.bubbleTimer = 2.8;
              }
              if (!tourMode) {
                // Frame the full sweeping parabola while staying back so the shrinking distance reads clearly!
                const camFollowX = Math.max(-46, Math.min(46, fl.sx + dx * 0.36));
                targetFocus.x += (camFollowX - targetFocus.x) * Math.min(1, dt * 2.6);
                targetFocus.y += (4.2 + curY * 0.32 - targetFocus.y) * Math.min(1, dt * 2.8);
                targetFocus.z += (fl.sz + 4.5 - targetFocus.z) * Math.min(1, dt * 2.4);
                targetDist += (Math.max(fl.prevDist, 72) - targetDist) * Math.min(1, dt * 1.8);
              }
              if (p >= 1) {
                d.root.visible = false;
                d.bodyPivot.scale.set(1, 1, 1);
                d.bodyPivot.rotation.z = 0;
                if (d.bubbleEl) {
                  d.bubbleEl.classList.add("hidden");
                  d.bubbleEl.classList.remove("is-urgent", "is-train-scream");
                  d.bubbleEl.style.removeProperty("--scream-scale");
                  d.bubbleEl.style.removeProperty("opacity");
                  d.bubbleTimer = 0;
                }
                fl.phase = "return_cam";
                fl.t = 0;
              }
            } else if (fl.phase === "return_cam") {
              // Bridge beat: smoothly return camera to center plaza BEFORE dropping "我們懷念他" card
              if (!tourMode) {
                targetFocus.x += (fl.ex - targetFocus.x) * Math.min(1, dt * 2.6);
                targetFocus.y += (3.8 - targetFocus.y) * Math.min(1, dt * 2.6);
                targetFocus.z += (fl.ez - 1.0 - targetFocus.z) * Math.min(1, dt * 2.6);
                targetDist += (Math.max(fl.prevDist, 64) - targetDist) * Math.min(1, dt * 2.2);
              }
              const camCentered =
                Math.hypot(targetFocus.x - fl.ex, targetFocus.z - (fl.ez - 1.0)) < 1.0 &&
                Math.abs(targetFocus.y - 3.8) < 0.6;
              if (tourMode || (camCentered && fl.t >= 0.85) || fl.t >= 2.2) {
                fl.phase = "memorial";
                fl.t = 0;
                showMemorialCard();
              }
            } else if (fl.phase === "memorial") {
              // Phase 2: Slow solemn drop "我們懷念他" card, generous hold, gentle fade-out + brief quiet beat
              const total = 5.60;
              if (playerTrainMemorialEl) {
                const el = playerTrainMemorialEl;
                if (fl.t < 0.85) {
                  const q = fl.t / 0.85;
                  const drop = 1 - Math.pow(1 - q, 3);
                  el.style.transform = `translate(-50%, ${(-120 + 120 * drop).toFixed(2)}vh)`;
                  el.style.opacity = String(Math.min(1, q * 1.25).toFixed(3));
                } else if (fl.t < 3.50) {
                  el.style.transform = "translate(-50%, 0)";
                  el.style.opacity = "1";
                } else if (fl.t < 4.80) {
                  const q = Math.min(1, (fl.t - 3.50) / 1.30);
                  el.style.transform = `translate(-50%, ${(q * 20).toFixed(2)}px)`;
                  el.style.opacity = String((1 - q).toFixed(3));
                } else {
                  el.style.opacity = "0";
                }
              }
              if (!tourMode) {
                targetFocus.x += (fl.ex - targetFocus.x) * Math.min(1, dt * 1.0);
                targetFocus.y += (3.8 - targetFocus.y) * Math.min(1, dt * 1.0);
                targetFocus.z += (fl.ez - 1.0 - targetFocus.z) * Math.min(1, dt * 1.0);
                targetDist += (Math.max(fl.prevDist, 64) - targetDist) * Math.min(1, dt * 1.0);
              }
              if (fl.t >= total) {
                removeMemorialCard();
                fl.phase = "ufo_in";
                fl.t = 0;
                spawnRescueUfo(fl.ex, fl.ez, fl.dir, fl.line);
              }
            } else if (fl.phase === "ufo_in") {
              // Phase 3: Alien UFO slowly flies into center plaza swaying left & right before braking to a stop!
              const dur = 4.60;
              const p = Math.min(1, fl.t / dur);
              const ease = 1 - Math.pow(1 - p, 2.4);
              const wobbleFade = Math.pow(1 - p, 1.25);
              if (playerTrainRescueUfo) {
                const ru = playerTrainRescueUfo;
                const swayX = Math.sin(fl.t * 3.6) * 3.8 * wobbleFade;
                const ux = fl.ex - fl.dir * 38 * (1 - ease) + swayX;
                const uy = 18 - (18 - 6.8) * ease + Math.sin(fl.t * 2.6) * 0.7 * wobbleFade;
                const uz = fl.ez - 4.5 * (1 - ease) + Math.cos(fl.t * 2.4) * 1.2 * wobbleFade;
                ru.ufoGroup.position.set(ux, uy, uz);
                ru.ufoGroup.rotation.z = Math.sin(fl.t * 3.8) * 0.28 * wobbleFade;
                ru.ufoGroup.rotation.x = Math.cos(fl.t * 2.9) * 0.12 * wobbleFade;
                ru.ufoGroup.rotation.y += dt * 1.2;
              }
              if (!tourMode) {
                targetFocus.x += (fl.ex - targetFocus.x) * Math.min(1, dt * 1.8);
                targetFocus.y += (4.4 - targetFocus.y) * Math.min(1, dt * 1.8);
                targetFocus.z += (fl.ez - 1.2 - targetFocus.z) * Math.min(1, dt * 1.8);
              }
              if (p >= 1) {
                fl.phase = "ufo_drop";
                fl.t = 0;
                d.root.visible = true;
                d.root.position.set(fl.ex, 6.0, fl.ez);
                d.bodyPivot.scale.set(1, 1, 1);
                d.bodyPivot.rotation.z = 0;
                d.leftArm.rotation.z = 0.65;
                d.rightArm.rotation.z = -0.65;
                d.leftArm.rotation.x = 0;
                d.rightArm.rotation.x = 0;
                d.leftFoot.rotation.x = 0;
                d.rightFoot.rotation.x = 0;
                if (playerTrainRescueUfo) {
                  playerTrainRescueUfo.ufoGroup.rotation.z = 0;
                  playerTrainRescueUfo.ufoGroup.rotation.x = 0;
                  playerTrainRescueUfo.phase = "drop";
                  playerTrainRescueUfo.beam.visible = true;
                  if (playerTrainRescueUfo.ufoMsgEl) playerTrainRescueUfo.ufoMsgEl.textContent = "平安放回廣場中…";
                }
                playPaperSfx("rustle");
              }
            } else if (fl.phase === "ufo_drop") {
              // Phase 4: Unhurried gentle lowering upright onto center plaza grass (NO lecture yet!)
              const p = Math.min(1, fl.t / 3.40);
              const dropEase = p * p * (3 - 2 * p);
              const groundY = bridgeHeightAt(fl.ex, fl.ez);
              d.root.position.set(fl.ex, groundY + (6.0 - groundY) * (1 - dropEase), fl.ez);
              d.bodyPivot.rotation.z = 0;
              d.bodyPivot.position.y = Math.sin(fl.t * 8) * 0.05;
              if (playerTrainRescueUfo) {
                const ru = playerTrainRescueUfo;
                ru.ufoGroup.position.set(fl.ex, 6.8 + Math.sin(fl.t * 3.5) * 0.22, fl.ez);
                ru.ufoGroup.rotation.z = Math.sin(fl.t * 2.4) * 0.04;
                ru.ufoGroup.rotation.y += dt * 1.1;
                ru.beam.material.opacity = 0.22 + Math.sin(fl.t * 10) * 0.06;
              }
              if (p >= 1) {
                // Phase 5: Player lands cleanly, NOW alien gives the traffic safety lecture!
                d.root.position.set(fl.ex, groundY, fl.ez);
                d.bodyPivot.position.y = 0;
                d.bodyPivot.rotation.z = 0;
                d.leftArm.rotation.z = 0.12;
                d.rightArm.rotation.z = -0.12;
                d.hopBoost = 0.65;
                if (!tourMode && Number.isFinite(fl.prevDist)) targetDist = fl.prevDist;
                playerTrainHitCooldown = 2.6;
                playerTrainLaunch = null;
                if (playerTrainRescueUfo) {
                  playerTrainRescueUfo.phase = "lecture";
                  playerTrainRescueUfo.t = 0;
                  playerTrainRescueUfo.beam.visible = false;
                  if (playerTrainRescueUfo.ufoMsgEl) playerTrainRescueUfo.ufoMsgEl.textContent = fl.line;
                }
                playPaperSfx("alert");
              }
            }
            continue;
          }
          if (d.emoteTimer <= 0) {
            if (gameMoveActive && !gameMoveLock) {
              // Move relative to current camera yaw (preserving diorama angle)
              const fwdX = -Math.sin(curYaw);
              const fwdZ = -Math.cos(curYaw);
              const rightX = Math.cos(curYaw);
              const rightZ = -Math.sin(curYaw);
              const wx = rightX * gameMoveX + fwdX * gameMoveZ;
              const wz = rightZ * gameMoveX + fwdZ * gameMoveZ;
              const step = gamePlayerSpeed * Math.min(dt, 0.05);
              const px = d.root.position.x;
              const pz = d.root.position.z;
              if (activeWorldView !== "plaza") {
                // 知識分鎮 3D 實景內：於 9×6 長方形大城鎮與周邊道路間自由漫步！
                const nx = Math.max(-56.0, Math.min(56.0, px + wx * step));
                const nz = Math.max(-34.0, Math.min(40.0, pz + wz * step));
                d.root.position.x = nx;
                d.root.position.z = nz;
                d.root.position.y = 0;
              } else {
              let nx = Math.max(-65.5, Math.min(60.5, px + wx * step));
              let nz = Math.max(-44.5, Math.min(46.0, pz + wz * step));
              const allowDais = Boolean(d.item?.isChampion) || Math.hypot(px, pz + 5.2) < 5.05;
              // Smooth iterative radial push-out + bridge-axis slide (players MAY walk onto railway tracks!)
              for (let pass = 0; pass < 3; pass++) {
                const safe = clampOutOfRiver(nx, nz, px, pz);
                nx = safe.x;
                nz = safe.z;
                for (let oi = 0; oi < OBSTACLES.length; oi++) {
                  const o = OBSTACLES[oi];
                  if (allowDais && o.isDais) continue;
                  const minR = o.r + DOLL_RADIUS - 0.05;
                  const dx = nx - o.x;
                  const dz = nz - o.z;
                  const distSq = dx * dx + dz * dz;
                  if (distSq < minR * minR) {
                    const dist = Math.sqrt(distSq);
                    if (dist > 0.001) {
                      nx = o.x + (dx / dist) * minR;
                      nz = o.z + (dz / dist) * minR;
                    } else {
                      const fLen = Math.hypot(px - o.x, pz - o.z);
                      const fx = fLen > 0.001 ? (px - o.x) / fLen : 0;
                      const fz = fLen > 0.001 ? (pz - o.z) / fLen : 1;
                      nx = o.x + fx * minR;
                      nz = o.z + fz * minR;
                    }
                  }
                }
                nx = Math.max(-65.5, Math.min(60.5, nx));
                nz = Math.max(-44.5, Math.min(46.0, nz));
              }
              if (isInRiverWater(nx, nz)) {
                const safe = clampOutOfRiver(nx, nz, px, pz);
                nx = safe.x;
                nz = safe.z;
              }
              if (!isInRiverWater(nx, nz)) {
                d.root.position.x = nx;
                d.root.position.z = nz;
              }
              const onDais = Math.hypot(d.root.position.x, d.root.position.z + 5.2) < 3.6;
              d.root.position.y = onDais ? 1.0 : bridgeHeightAt(d.root.position.x, d.root.position.z);
              }
              const moved = Math.hypot(d.root.position.x - px, d.root.position.z - pz);
              if (moved > 0.015) {
                // Clamp facing to ±45° relative to camera so flat paper-doll never turns into a thin line!
                let relAng = Math.atan2(wx, wz) - curYaw;
                while (relAng > Math.PI) relAng -= Math.PI * 2;
                while (relAng < -Math.PI) relAng += Math.PI * 2;
                const clampedRel = Math.max(-Math.PI * 0.25, Math.min(Math.PI * 0.25, relAng));
                turnTowards(d, curYaw + clampedRel, 12, dt);
                const gait = elapsed * 10.5;
                d.bodyPivot.position.y = Math.abs(Math.sin(gait)) * 0.14;
                d.bodyPivot.rotation.z = Math.sin(gait) * 0.055;
                d.leftFoot.rotation.x = Math.sin(gait) * 0.45;
                d.rightFoot.rotation.x = -Math.sin(gait) * 0.45;
                d.leftArm.rotation.x = -Math.sin(gait) * 0.36;
                d.rightArm.rotation.x = Math.sin(gait) * 0.36;
                d.leftArm.rotation.z = 0.12;
                d.rightArm.rotation.z = -0.12;
                d.state = "player_walk";
                // Random chance to slip into the river when crossing a bridge or walking right along the riverbank!
                if (
                  activeWorldView === "plaza" &&
                  !opts.readOnly &&
                  !editMode &&
                  !playerTrainLaunch &&
                  !playerRiverFall &&
                  playerRiverFallCooldown <= 0 &&
                  !godzillaEvent &&
                  !theaterEvent &&
                  typeof opts.onRiverFallStart === "function"
                ) {
                  const brHit = getBridgeAt(d.root.position.x, d.root.position.z);
                  const onBridgeMid = Boolean(brHit && Math.abs(brHit.lx) <= 4.9);
                  const rzNow = riverCenterZ(d.root.position.x);
                  const nearRiverBank = !brHit && Math.abs(d.root.position.z - rzNow) < RIVER_WATER_HALF_W + 1.2;
                  if (onBridgeMid || nearRiverBank) {
                    riverRiskAccum += dt;
                    if (riverRiskAccum >= 0.65) {
                      riverRiskAccum = 0;
                      const fallChance = onBridgeMid ? 0.14 : 0.11;
                      if (Math.random() < fallChance) {
                        const side = Math.random() < 0.5 ? 1 : -1;
                        const waterX = Math.max(-52, Math.min(52, onBridgeMid ? (brHit.b.x + side * 3.2) : d.root.position.x));
                        const waterZ = riverCenterZ(waterX);
                        const safeBaseZ = waterZ + RIVER_WATER_HALF_W + 2.4;
                        const safeSpot = findClearNear(waterX, safeBaseZ, 10) || { x: Math.max(-48, Math.min(48, waterX)), z: safeBaseZ };
                        const rippleMesh = createRiverRipple(waterX, waterZ);
                        playerRiverFall = {
                          phase: "splash",
                          t: 0,
                          sx: d.root.position.x,
                          sy: d.root.position.y,
                          sz: d.root.position.z,
                          waterX,
                          waterZ,
                          safeX: safeSpot.x,
                          safeZ: safeSpot.z,
                          dir: side,
                          rippleMesh,
                          paidCoins: 0,
                          lectureLine: "",
                          prevDist: targetDist,
                        };
                        gameMoveActive = false;
                        gameMoveX = 0;
                        gameMoveZ = 0;
                        playPaperSfx("alert");
                        opts.onRiverFallStart({ waterX, waterZ, safeX: safeSpot.x, safeZ: safeSpot.z });
                      }
                    }
                  } else {
                    riverRiskAccum = Math.max(0, riverRiskAccum - dt * 0.5);
                  }
                }
              }
              if (gameCameraFollow && !tourMode) {
                targetFocus.x = Math.max(-62, Math.min(58, d.root.position.x));
                targetFocus.y = 3.2 + d.root.position.y * 0.5;
                targetFocus.z = Math.max(-42, Math.min(43, d.root.position.z - 1.2));
              }
            } else {
              // Smoothly turn back to face straight forward toward camera when idle
              turnTowards(d, curYaw, 8, dt);
              d.bodyPivot.position.y = Math.sin(elapsed * 2.4) * 0.025;
              d.bodyPivot.rotation.z = 0;
              d.bodyPivot.rotation.x = 0;
              d.leftFoot.rotation.x *= 0.85;
              d.rightFoot.rotation.x *= 0.85;
              d.leftArm.rotation.x *= 0.85;
              d.rightArm.rotation.x *= 0.85;
              d.leftArm.rotation.z = 0.12;
              d.rightArm.rotation.z = -0.12;
              d.state = "player_idle";
            }
            // Check if a moving train bumps the player (while walking OR standing still on the tracks — Main Plaza only!)
            const trainMoving = trainState === "run" || trainState === "evac_in" || trainState === "evac_out";
            if (activeWorldView === "plaza" && trainMoving && !playerTrainLaunch && playerTrainHitCooldown <= 0) {
              const curPx = d.root.position.x;
              const curPz = d.root.position.z;
              const hitX = Math.abs(curPx - trainX) < 11.4;
              const hitZ = Math.abs(curPz - trainGroup.position.z) < 2.35;
              if (hitX && hitZ) {
                const clearLand = findClearNear(0, 1.8, 10) || { x: 0, z: 1.8 };
                const line = TRAIN_SAFETY_LINES[Math.floor(Math.random() * TRAIN_SAFETY_LINES.length)];
                playerTrainLaunch = {
                  phase: "fly_out",
                  t: 0,
                  sx: curPx,
                  sz: curPz,
                  ex: clearLand.x,
                  ez: clearLand.z,
                  dir: trainDir >= 0 ? 1 : -1,
                  line,
                  prevDist: targetDist,
                };
                if (d.bubbleEl) {
                  d.bubbleEl.textContent = "啊";
                  d.bubbleEl.classList.add("is-urgent", "is-train-scream");
                  d.bubbleEl.classList.remove("hidden");
                  d.bubbleTimer = 1.6;
                }
                playPaperSfx("alert");
                wake();
              }
            }
            continue;
          }
        }
        if (d.emoteTimer > 0) {
          d.emoteTimer -= dt;
          const et = elapsed * 10;
          d.leftArm.rotation.x = 0; d.rightArm.rotation.x = 0;
          d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          if (d.emoteType === "spin_joy") {
            d.facing += dt * 7.8; d.root.rotation.y = d.facing;
            d.bodyPivot.position.y = Math.abs(Math.sin(et * 0.7)) * 0.52;
            d.leftArm.rotation.z = -0.38; d.rightArm.rotation.z = 0.38;
          } else if (d.emoteType === "double_wave") {
            turnTowards(d, curYaw, 9, dt);
            d.bodyPivot.position.y = Math.abs(Math.sin(et * 0.6)) * 0.28;
            d.leftArm.rotation.z = -0.34 + Math.sin(et * 1.3) * 0.24;
            d.rightArm.rotation.z = 0.34 - Math.sin(et * 1.3) * 0.24;
          } else if (d.emoteType === "cheer_jump") {
            turnTowards(d, curYaw, 9, dt);
            d.bodyPivot.position.y = Math.abs(Math.sin(et * 0.85)) * 0.65;
            d.leftArm.rotation.z = -0.44; d.rightArm.rotation.z = 0.44;
          } else if (d.emoteType === "salute_bow") {
            turnTowards(d, curYaw, 9, dt);
            d.bodyPivot.rotation.x = Math.sin(Math.min(1, d.emoteTimer / 1.95) * Math.PI) * 0.24;
            d.rightArm.rotation.z = 0.42; d.leftArm.rotation.z = -0.14;
          } else if (d.emoteType === "shy_wiggle") {
            turnTowards(d, curYaw, 9, dt);
            d.bodyPivot.rotation.z = Math.sin(et * 1.1) * 0.12;
            d.leftArm.rotation.z = 0.26; d.rightArm.rotation.z = -0.26;
          } else {
            turnTowards(d, curYaw, 9, dt);
            d.bodyPivot.position.y = Math.abs(Math.sin(et * 0.5)) * 0.22;
            d.leftArm.rotation.z = -0.28; d.rightArm.rotation.z = 0.28;
          }
          if (d.emoteTimer <= 0) { d.bodyPivot.rotation.x = 0; d.bodyPivot.rotation.z = 0; }
          continue;
        }

        if (d.state === "ward_caller") {
          turnTowards(d, curYaw, 6, dt);
          d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 4.2)) * 0.16;
          d.bodyPivot.rotation.z = Math.sin(elapsed * 3.8) * 0.05;
          d.leftArm.rotation.x = -0.25; d.rightArm.rotation.x = -0.25;
          d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          d.leftArm.rotation.z = -0.34 + Math.sin(elapsed * 7.5) * 0.16;
          d.rightArm.rotation.z = 0.34 - Math.sin(elapsed * 7.5) * 0.16;
          continue;
        }
        if (d.state === "ward_run" && d.wardTarget) {
          const dx = d.wardTarget.x - d.root.position.x, dz = d.wardTarget.z - d.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.78) {
            d.state = "ward_cuddle";
            if (d.wrapEl) d.wrapEl.classList.add("is-cuddling");
            const pool = d.cuddleRole === "parent" ? CHILD_CUDDLE_LINES : STUDENT_CUDDLE_LINES;
            showSpeechBubble(d, pool[d.cuddleQuoteIdx % pool.length], 8.8, false, true);
          } else {
            const runSpd = 13.4;
            const actualVx = moveDollSafely(d, d.wardTarget.x, d.wardTarget.z, runSpd, dt);
            turnTowards(d, curYaw + Math.max(-0.48, Math.min(0.48, (actualVx / runSpd) * 0.44)), 10, dt);
            d.walkPhase += dt * 15.5;
            d.bodyPivot.position.y = Math.abs(Math.sin(d.walkPhase)) * 0.34;
            d.bodyPivot.rotation.x = 0.1;
            d.leftArm.rotation.x = -0.28 - Math.sin(d.walkPhase) * 0.24; d.rightArm.rotation.x = -0.28 + Math.sin(d.walkPhase) * 0.24;
            d.leftArm.rotation.z = 0.2 + Math.sin(d.walkPhase) * 0.36; d.rightArm.rotation.z = -0.2 + Math.sin(d.walkPhase) * 0.36;
            d.leftFoot.rotation.x = -Math.sin(d.walkPhase) * 0.3; d.rightFoot.rotation.x = Math.sin(d.walkPhase) * 0.3;
          }
          continue;
        }
        if (d.state === "ward_cuddle") {
          const caller = dolls[d.wardCallerIdx];
          let leanSide = 0;
          if (caller) {
            const toX = caller.root.position.x - d.root.position.x;
            turnTowards(d, curYaw + Math.max(-0.55, Math.min(0.55, toX * 0.14)), 9, dt);
            leanSide = Math.sign(toX) * 0.08;
          }
          // Adorable affectionate cuddle wiggle + tippy-toe bounce + reaching arms!
          d.bodyPivot.rotation.x = 0.06;
          d.bodyPivot.rotation.z = leanSide + Math.sin(elapsed * 7.8 + i) * 0.14;
          d.headGroup.rotation.z = Math.sin(elapsed * 6.4 + i) * 0.16;
          d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 6.8 + i)) * 0.26;
          d.leftArm.rotation.x = -0.45; d.rightArm.rotation.x = -0.45;
          d.leftArm.rotation.z = -0.28 + Math.sin(elapsed * 9.5 + i) * 0.18;
          d.rightArm.rotation.z = 0.28 - Math.sin(elapsed * 9.5 + i) * 0.18;
          d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          continue;
        }

        if (d.state === "rally_caller") {
          turnTowards(d, curYaw, 6, dt);
          d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 3.5)) * 0.18;
          d.leftArm.rotation.x = 0; d.rightArm.rotation.x = 0;
          d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          d.rightArm.rotation.z = 0.36 + Math.sin(elapsed * 8) * 0.2; d.leftArm.rotation.z = -0.22;
          continue;
        }
        if (d.state === "alien_watch" && d.watchTarget) {
          d.watchTimer = (d.watchTimer || 0) + dt;
          const dx = d.watchTarget.x - d.root.position.x, dz = d.watchTarget.z - d.root.position.z;
          const dist = Math.hypot(dx, dz);
          // Lock into watching once arrived OR after 3.2s timeout (prevents permanent obstacle jitter!)
          if (d.watchArrived || dist < 1.15 || d.watchTimer > 3.2) {
            d.watchArrived = true;
            const lookYaw = Math.max(-0.55, Math.min(0.55, ((alienVisit ? alienVisit.spotX : 0) - d.root.position.x) * 0.06));
            turnTowards(d, lookYaw, 6, dt);
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 3.2 + d.seed)) * 0.08;
            d.leftArm.rotation.x = 0; d.rightArm.rotation.x = 0;
            d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          } else {
            const spd = 10.5;
            const prevX = d.root.position.x, prevZ = d.root.position.z;
            const actualVx = moveDollSafely(d, d.watchTarget.x, d.watchTarget.z, spd, dt);
            const moved = Math.hypot(d.root.position.x - prevX, d.root.position.z - prevZ);
            if (moved < spd * dt * 0.12 && d.watchTimer > 0.6) {
              // Blocked: stop where we stand and watch calmly instead of vibrating
              d.watchArrived = true;
            } else {
              turnTowards(d, curYaw + Math.max(-0.48, Math.min(0.48, (actualVx / spd) * 0.44)), 8, dt);
              d.walkPhase += dt * 13;
              const s = Math.sin(d.walkPhase);
              d.leftFoot.rotation.x = s * 0.45; d.rightFoot.rotation.x = -s * 0.45;
              d.leftArm.rotation.x = -s * 0.35; d.rightArm.rotation.x = s * 0.35;
              d.bodyPivot.position.y = Math.abs(Math.cos(d.walkPhase)) * 0.14;
            }
          }
          continue;
        }
        if (d.state === "rally_run" && d.rallyTarget) {
          const dx = d.rallyTarget.x - d.root.position.x, dz = d.rallyTarget.z - d.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.7) { d.state = "rally_salute"; }
          else {
            const runSpd = 12.2;
            const actualVx = moveDollSafely(d, d.rallyTarget.x, d.rallyTarget.z, runSpd, dt);
            turnTowards(d, curYaw + Math.max(-0.48, Math.min(0.48, (actualVx / runSpd) * 0.44)), 10, dt);
            d.walkPhase += dt * 14;
            d.bodyPivot.position.y = Math.abs(Math.sin(d.walkPhase)) * 0.3;
            d.bodyPivot.rotation.x = 0.08;
            d.leftArm.rotation.x = -0.22 - Math.sin(d.walkPhase) * 0.24; d.rightArm.rotation.x = -0.22 + Math.sin(d.walkPhase) * 0.24;
            d.leftArm.rotation.z = 0.16 + Math.sin(d.walkPhase) * 0.34; d.rightArm.rotation.z = -0.16 + Math.sin(d.walkPhase) * 0.34;
            d.leftFoot.rotation.x = -Math.sin(d.walkPhase) * 0.28; d.rightFoot.rotation.x = Math.sin(d.walkPhase) * 0.28;
          }
          continue;
        }
        if (d.state === "rally_salute") {
          const caller = dolls[d.rallyCallerIdx];
          if (caller) turnTowards(d, curYaw + Math.max(-0.45, Math.min(0.45, (caller.root.position.x - d.root.position.x) * 0.06)), 8, dt);
          d.bodyPivot.rotation.x = 0; d.bodyPivot.rotation.z = 0;
          d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 5.2 + i)) * 0.2;
          d.leftArm.rotation.x = 0; d.rightArm.rotation.x = 0;
          d.rightArm.rotation.z = 0.34 + Math.sin(elapsed * 9 + i) * 0.2; d.leftArm.rotation.z = -0.34 - Math.sin(elapsed * 9 + i) * 0.2;
          d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          continue;
        }
        if (d.state === "slack") {
          d.stateTimer -= dt;
          turnTowards(d, curYaw + (d.workFacing || 0), 3, dt);
          d.bodyPivot.position.y = -0.14 + Math.sin(elapsed * 1.4 + i) * 0.04;
          d.bodyPivot.rotation.z = 0.12 + Math.sin(elapsed * 1.2 + i) * 0.06;
          d.headGroup.rotation.z = 0.14 + Math.sin(elapsed * 1.5 + i) * 0.08;
          d.leftArm.rotation.z = 0.2 + Math.sin(elapsed * 1.5 + i) * 0.1; d.rightArm.rotation.z = -0.2 - Math.sin(elapsed * 1.5 + i) * 0.1;
          d.leftArm.rotation.x = -0.06 + Math.cos(elapsed * 1.5 + i) * 0.06; d.rightArm.rotation.x = -0.06 - Math.cos(elapsed * 1.5 + i) * 0.06;
          d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          if (d.stateTimer <= 0) {
            d.isSlacking = false; d.bodyPivot.rotation.z = 0; d.headGroup.rotation.z = 0;
            if (d.jobProp) d.jobProp.visible = true;
            d.state = "walk"; d.target = pickWorkWaypoint(d);
            d.currentJobText = `${d.occ.name}・${d.occ.tasks[Math.floor(Math.random() * d.occ.tasks.length)]}`;
            d.stateTimer = 4.2 + Math.random() * 4.5;
          }
          continue;
        }
        if (i === activeFocus) {
          turnTowards(d, curYaw, 8, dt);
          d.bodyPivot.rotation.x = 0; d.bodyPivot.rotation.z = 0;
          d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 6.5)) * 0.24;
          d.leftArm.rotation.x = 0; d.rightArm.rotation.x = 0;
          d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          d.leftArm.rotation.z = -0.34 + Math.sin(elapsed * 10) * 0.22; d.rightArm.rotation.z = 0.34 - Math.sin(elapsed * 10) * 0.22;
          continue;
        }

        d.stateTimer -= dt; d.bodyPivot.rotation.x = 0; d.headGroup.rotation.z = 0;
        if (i === turningDollIdx && (dragMode === "move_doll" || dragMode === "turn_doll")) {
          if (dragMode === "move_doll" && dragMoved) {
            // Adorable picked-up dangling animation while being dragged across the town!
            d.bodyPivot.position.y = 0.72 + Math.sin(elapsed * 8) * 0.08;
            d.bodyPivot.rotation.x = 0;
            d.bodyPivot.rotation.z = Math.sin(elapsed * 12) * 0.08;
            d.leftArm.rotation.x = 0; d.rightArm.rotation.x = 0;
            d.leftArm.rotation.z = -0.32 + Math.sin(elapsed * 14) * 0.22;
            d.rightArm.rotation.z = 0.32 - Math.sin(elapsed * 14) * 0.22;
            d.leftFoot.rotation.x = Math.sin(elapsed * 16) * 0.26;
            d.rightFoot.rotation.x = -Math.sin(elapsed * 16) * 0.26;
          } else {
            // Being held & rotated in place!
            d.bodyPivot.position.y = 0.08;
            d.bodyPivot.rotation.x = 0; d.bodyPivot.rotation.z = 0;
            d.leftArm.rotation.x = 0; d.rightArm.rotation.x = 0;
            d.leftArm.rotation.z = 0.25; d.rightArm.rotation.z = -0.25;
            d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0;
          }
          continue;
        }
        if (d.state === "directed_walk") {
          // Walk smoothly in the EXACT final angle the user turned this character to!
          d.directedTimer -= dt;
          const ang = d.directedAngle || 0;
          const dirX = Math.sin(ang), dirZ = Math.cos(ang);
          const stepSpd = d.walkSpeed * 1.15;
          if (d.item.isChampion) {
            const nx = d.root.position.x + dirX * stepSpd * dt;
            const nz = d.root.position.z + dirZ * stepSpd * dt;
            if (Math.hypot(nx, nz + 5.2) < 1.65) { d.root.position.x = nx; d.root.position.z = nz; }
          } else {
            moveDollSafely(d, d.root.position.x + dirX * 6, d.root.position.z + dirZ * 6, stepSpd, dt);
          }
          d.root.rotation.y = ang;
          d.walkPhase += dt * 8.4;
          d.bodyPivot.position.y = Math.abs(Math.sin(d.walkPhase)) * 0.2;
          d.bodyPivot.rotation.z = Math.sin(d.walkPhase) * 0.04;
          // Natural continuous opposite-phase arm swing (forward arc + gentle side pendulum, zero tunic clip!)
          d.leftArm.rotation.x = -0.16 - Math.sin(d.walkPhase) * 0.2;
          d.rightArm.rotation.x = -0.16 + Math.sin(d.walkPhase) * 0.2;
          d.leftArm.rotation.z = 0.14 + Math.sin(d.walkPhase) * 0.28;
          d.rightArm.rotation.z = -0.14 + Math.sin(d.walkPhase) * 0.28;
          d.leftFoot.rotation.x = -Math.sin(d.walkPhase) * 0.24; d.rightFoot.rotation.x = Math.sin(d.walkPhase) * 0.24;
          if (d.directedTimer <= 0) {
            d.state = "work"; d.stateTimer = 3.0;
          }
          continue;
        }
        if (d.state === "walk") {
          const dx = d.target.x - d.root.position.x, dz = d.target.z - d.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.7 || d.stateTimer <= 0) {
            if (!d.item.isChampion && Math.random() < 0.25) {
              d.state = "slack"; d.isSlacking = true; d.stateTimer = 5.0 + Math.random() * 4.5;
              if (d.jobProp) d.jobProp.visible = false;
            } else {
              d.state = "work"; d.isSlacking = false;
              d.currentJobText = `${d.occ.name}・${d.occ.tasks[Math.floor(Math.random() * d.occ.tasks.length)]}`;
              d.stateTimer = 3.0 + Math.random() * 3.8;
            }
          } else {
            let actualVx = 0;
            if (d.item.isChampion) {
              const vx = (dx / dist) * d.walkSpeed, vz = (dz / dist) * d.walkSpeed;
              const nx = d.root.position.x + vx * dt, nz = d.root.position.z + vz * dt;
              if (Math.hypot(nx, nz + 5.2) < 1.65) { d.root.position.x = nx; d.root.position.z = nz; }
              actualVx = vx;
            } else {
              actualVx = moveDollSafely(d, d.target.x, d.target.z, d.walkSpeed, dt);
            }
            turnTowards(d, curYaw + Math.max(-0.48, Math.min(0.48, actualVx * 0.16)), 6, dt);
            d.walkPhase += dt * 7.6;
            d.bodyPivot.position.y = Math.abs(Math.sin(d.walkPhase)) * 0.2;
            d.bodyPivot.rotation.z = Math.sin(d.walkPhase) * 0.05;
            d.leftArm.rotation.x = -0.15 - Math.sin(d.walkPhase) * 0.18;
            d.rightArm.rotation.x = -0.15 + Math.sin(d.walkPhase) * 0.18;
            d.leftArm.rotation.z = 0.14 + Math.sin(d.walkPhase) * 0.26;
            d.rightArm.rotation.z = -0.14 + Math.sin(d.walkPhase) * 0.26;
            d.leftFoot.rotation.x = -Math.sin(d.walkPhase) * 0.24; d.rightFoot.rotation.x = Math.sin(d.walkPhase) * 0.24;
          }
        } else {
          turnTowards(d, curYaw + (d.workFacing || 0), 3.2, dt);
          d.leftFoot.rotation.x = 0; d.rightFoot.rotation.x = 0; d.bodyPivot.rotation.z *= 0.85;
          const p = d.occ.prop;
          const lSway = Math.sin(elapsed * 3.0 + i);
          if (p === "axe" || p === "hoe") {
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 4.0 + i)) * 0.07;
            d.rightArm.rotation.x = -0.58 + Math.sin(elapsed * 5.2 + i) * 0.42;
            d.rightArm.rotation.z = -0.18 + Math.cos(elapsed * 5.2 + i) * 0.1;
            d.leftArm.rotation.x = -0.22 - Math.sin(elapsed * 5.2 + i) * 0.16;
            d.leftArm.rotation.z = 0.2 + Math.sin(elapsed * 5.2 + i) * 0.14;
          } else if (p === "broom") {
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 4.2 + i)) * 0.07;
            d.rightArm.rotation.x = -0.32 + Math.cos(elapsed * 6.2 + i) * 0.08;
            d.rightArm.rotation.z = -0.26 + Math.sin(elapsed * 6.2 + i) * 0.3;
            d.leftArm.rotation.x = -0.18 - Math.cos(elapsed * 6.2 + i) * 0.08;
            d.leftArm.rotation.z = 0.22 + Math.sin(elapsed * 6.2 + i) * 0.18;
          } else if (p === "rod") {
            d.bodyPivot.position.y = Math.sin(elapsed * 1.8 + i) * 0.04;
            d.rightArm.rotation.x = -0.68 + Math.sin(elapsed * 2.2 + i) * 0.14;
            d.rightArm.rotation.z = -0.16 + Math.cos(elapsed * 2.2 + i) * 0.08;
            d.leftArm.rotation.x = -0.22 + Math.cos(elapsed * 2.2 + i) * 0.1;
            d.leftArm.rotation.z = 0.18 + lSway * 0.12;
          } else if (p === "watering") {
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 2.6 + i)) * 0.06;
            d.rightArm.rotation.x = -0.64 + Math.sin(elapsed * 3.8 + i) * 0.22;
            d.rightArm.rotation.z = -0.18 + Math.cos(elapsed * 3.8 + i) * 0.1;
            d.leftArm.rotation.x = -0.16 + Math.cos(elapsed * 3.8 + i) * 0.1;
            d.leftArm.rotation.z = 0.18 + lSway * 0.14;
          } else {
            d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 2.6 + i)) * 0.08;
            d.rightArm.rotation.x = -0.46 + Math.sin(elapsed * 3.4 + i) * 0.22;
            d.rightArm.rotation.z = -0.2 + Math.cos(elapsed * 3.4 + i) * 0.12;
            d.leftArm.rotation.x = -0.14 - Math.sin(elapsed * 3.4 + i) * 0.14;
            d.leftArm.rotation.z = 0.18 + lSway * 0.16;
          }
          if (d.stateTimer <= 0) {
            d.state = "walk"; d.target = pickWorkWaypoint(d);
            d.stateTimer = 4.2 + Math.random() * 4.5;
          }
        }
      }

      // Keep every character's cast shadow aligned with the real-time sun/moon angle regardless of facing, plus jump/lift scaling!
      for (let i = 0; i < dolls.length; i++) {
        const d = dolls[i];
        if (d.shadowPivot && d.shadowMesh) {
          d.shadowPivot.rotation.y = curShadowYaw - d.root.rotation.y;
          const lift = Math.max(0, d.bodyPivot.position.y);
          const liftF = 1 / (1 + lift * 0.42);
          d.shadowMesh.scale.set(liftF, curShadowLen * liftF, 1);
          if (d.contactShadow) d.contactShadow.scale.set(liftF, liftF, 1);
        }
      }

      updateCamera();
      shadowFrameCounter++;
      const pausedGame = isGameMode && typeof opts.isPaused === "function" && opts.isPaused();
      const shadowStep = customShadowStep || (perfTier === "high" ? 30 : 90);
      // In smooth mode, static shadows only rebuild when dirty (time-of-day / editor change); moving dolls already have live ground shadows!
      if (renderer.shadowMap.enabled && (shadowForceDirty || (!isGameMode && shadowFrameCounter % 3 === 0) || (!autoSmoothMode && isGameMode && !pausedGame && gameMoveActive && shadowFrameCounter % shadowStep === 0))) {
        renderer.shadowMap.needsUpdate = true;
        shadowForceDirty = false;
      }
      if (!pausedGame || (shadowFrameCounter % 10 === 0)) {
        const useDirectRender = (customPostEnabled === false) || (customPostEnabled !== true && autoSmoothMode) || !post;
        if (useDirectRender) {
          renderer.render(scene, camera);
        } else {
          post.focus.copy(focusPoint);
          post.render(0); // static time=0 -> ZERO 60Hz grain flicker!
        }
        // Real FPS auto-tiering (works for BOTH PaperPost and direct render; never relies on GPU name guesses!)
        if (!autoPerfDone && isGameMode && !forcedPerfTier && !localAdminPerfCfg && !pausedGame && elapsed >= 2.5) {
          if (dt > 0.25) {
            // Reset current window after tab switch or OS stall
            smoothProbeFrames = 0;
            smoothProbeStartMs = nowMs;
          } else {
            if (smoothProbeStartMs <= 0) smoothProbeStartMs = nowMs;
            smoothProbeFrames++;
            const span = nowMs - smoothProbeStartMs;
            if (span >= 1200) {
              const probeFps = (smoothProbeFrames * 1000) / span;
              smoothProbeFrames = 0;
              smoothProbeStartMs = nowMs;
              if (perfTier === "high") {
                if (probeFps < 38) {
                  smoothLowWindows++;
                  autoPerfOkWindows = 0;
                  if (smoothLowWindows >= 2) {
                    // Genuine downgrade to lightweight "standard" (turns off PaperPost, lowers DPR & doll shadows)
                    perfTier = "standard";
                    customPostEnabled = false;
                    customShadowStep = 240;
                    sharedCache.dollCastShadow = false;
                    rebuildDollMaterialsForMode(false);
                    dolls.forEach((d) => d.root.traverse((o) => { if (o.isMesh) o.castShadow = false; }));
                    renderer.setPixelRatio(Math.min(rawDpr, 1.0));
                    renderer.setSize(stageW, stageH, false);
                    applySmoothLook();
                    shadowForceDirty = true;
                    writeAutoPerfCache("standard", probeFps, false);
                    autoPerfDone = true;
                  }
                } else {
                  smoothLowWindows = 0;
                  autoPerfOkWindows++;
                  if (autoPerfOkWindows >= 2) {
                    if (autoPerfCache?.fromProbe) writeAutoPerfCache("high", probeFps, false);
                    autoPerfDone = true;
                  }
                }
                if (elapsed > 22 && !autoPerfDone) autoPerfDone = true;
              } else if (perfTier === "standard") {
                if (!autoPerfCache && !freshBenchResult) {
                  // First run on this device: collect 2 clean windows (~2.4s) to classify
                  autoPerfSamples.push(probeFps);
                  if (autoPerfSamples.length >= 2) {
                    const avgFps = autoPerfSamples.reduce((a, b) => a + b, 0) / autoPerfSamples.length;
                    if (avgFps < 24) {
                      perfTier = "smooth";
                      autoSmoothMode = true;
                      customPostEnabled = false;
                      rebuildDollMaterialsForMode(false);
                      renderer.setPixelRatio(Math.min(rawDpr, 0.85));
                      renderer.setSize(stageW, stageH, false);
                      applySmoothLook();
                      shadowForceDirty = true;
                      writeAutoPerfCache("smooth", avgFps, false);
                    } else if (avgFps >= 54) {
                      // Strong FPS headroom: flag to try "high" on next reload (no mid-game shader stall)
                      writeAutoPerfCache("high", avgFps, true);
                    } else {
                      writeAutoPerfCache("standard", avgFps, false);
                    }
                    autoPerfDone = true;
                  }
                } else {
                  // Cached "standard": only protect against severe drops in the first 25s
                  if (probeFps < 20) {
                    smoothLowWindows++;
                    if (smoothLowWindows >= 2) {
                      perfTier = "smooth";
                      autoSmoothMode = true;
                      customPostEnabled = false;
                      rebuildDollMaterialsForMode(false);
                      renderer.setPixelRatio(Math.min(rawDpr, 0.85));
                      renderer.setSize(stageW, stageH, false);
                      applySmoothLook();
                      shadowForceDirty = true;
                      writeAutoPerfCache("smooth", probeFps, false);
                      autoPerfDone = true;
                    }
                  } else {
                    smoothLowWindows = 0;
                  }
                  if (elapsed > 25 && !autoPerfDone) autoPerfDone = true;
                }
              } else {
                autoPerfDone = true;
              }
            }
          }
        }
      }

      const theaterBoxes = [];
      const reserveDollBodyBox = (d) => {
        if (!d || !d.root?.visible) return;
        const eff = d.dollScale ? (d.root.scale.x / d.dollScale) : 1;
        projVec.set(d.root.position.x, d.root.position.y + (d.bodyPivot.position.y + d.headWorldOffset) * eff, d.root.position.z);
        projVec.project(camera);
        if (projVec.z <= 1) {
          const hx = Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5;
          const hy = Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5;
          projVec.set(d.root.position.x, d.root.position.y, d.root.position.z);
          projVec.project(camera);
          const fy = Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5;
          const bodyH = Math.max(46, Math.min(200, fy - hy + 12));
          const bodyW = Math.max(54, Math.min(130, 56 * eff));
          theaterBoxes.push({ cx: hx, top: hy + 8, bottom: hy + bodyH, w: bodyW, h: Math.max(24, bodyH - 8) });
        }
      };
      const placeNearTarget = (cx, bottomY, w, h, minX = 76, maxX = stageW - 76, minTop = 28) => {
        // Horizontal and upward-only offsets so floating tags never drop down onto faces/bodies
        const offsets = [
          [0, 0], [0, -44], [-86, -10], [86, -10],
          [-132, -40], [132, -40], [0, -86], [-172, -16], [172, -16],
        ];
        let bestX = cx, bestY = bottomY, bestScore = Infinity;
        for (let k = 0; k < offsets.length; k++) {
          const [dx, dy] = offsets[k];
          const candX = Math.max(minX, Math.min(maxX, cx + dx));
          const candY = Math.max(minTop + h, Math.min(stageH - 28, bottomY + dy));
          let ovArea = 0;
          for (let j = 0; j < theaterBoxes.length; j++) {
            const b = theaterBoxes[j];
            const ox = Math.max(0, Math.min(candX + w * 0.5, b.cx + b.w * 0.5) - Math.max(candX - w * 0.5, b.cx - b.w * 0.5) + 6);
            const oy = Math.max(0, Math.min(candY, b.bottom) - Math.max(candY - h, b.top) + 6);
            if (ox > 0 && oy > 0) ovArea += ox * oy;
          }
          if (ovArea === 0) {
            theaterBoxes.push({ cx: candX, top: candY - h, bottom: candY, w, h });
            return { x: candX, y: candY };
          }
          const score = ovArea + Math.hypot(dx, dy) * 2;
          if (score < bestScore) { bestScore = score; bestX = candX; bestY = candY; }
        }
        theaterBoxes.push({ cx: bestX, top: bestY - h, bottom: bestY, w, h });
        return { x: bestX, y: bestY };
      };

      if (theaterEvent) {
        const tv = theaterEvent;
        tv.t += dt;
        const ch = tv.hero || tv.champ;
        const lr = tv.leadRes;
        const sr = tv.secondRes;
        const tr = tv.thirdRes || sr;
        const ex = tv.extras;

        if (tv.phase === "act1") {
          dolls.forEach((d, idx) => {
            const snap = tv.dollSnapshots.get(d);
            if (snap?.scatterPos) {
              d.root.position.lerp(snap.scatterPos, Math.min(1, dt * 1.2));
              if (d.root.position.distanceTo(snap.scatterPos) > 0.35) {
                d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9 + idx)) * 0.14;
              } else {
                d.bodyPivot.position.y = 0;
              }
            }
          });
        }

        if (tv.id === "typhoon") {
          ex.funnel.rotation.y += dt * 7.5;
          if (tv.phase === "act1") {
            const p = Math.min(1, tv.t / 3.4);
            ex.lowCloud.position.set(-22 + p * 20.5, 7.6, 3.8);
            const hpa = Math.round(1013 - p * 53);
            if (ex.baroTag?.el) ex.baroTag.el.textContent = p > 0.78 ? `📉 氣壓 ${hpa} hPa（超低壓！）` : `📉 L 低氣壓｜${hpa} hPa`;
            setTheaterCam(ex.lowCloud.position.x * 0.35, 3.8, 3.2, 82);
            if (p >= 1) {
              tv.phase = "act2"; tv.t = 0; tv.step = 0;
              ex.lowCloud.visible = false; ex.funnel.visible = true;
              if (ex.eyeDoll) { ex.eyeDoll.root.position.set(-1.5, 0, 3.8); showSpeechBubble(ex.eyeDoll, pickSlang("tea"), 2.2, false); }
              setTheaterCam(0, 4.0, 3.8, 78);
              playPaperSfx("rustle");
            }
          } else if (tv.phase === "act2") {
            const p = Math.min(1, tv.t / 4.6);
            if (tv.t >= 2.3 && tv.step === 0) {
              tv.step = 1;
              if (ex.windDolls[0]) showSpeechBubble(ex.windDolls[0], pickSlang("windCtrl"), 2.3, true);
            }
            ex.funnel.scale.setScalar(0.45 + p * 0.9);
            ex.isobars.forEach((ir, idx) => { ir.material.opacity = 0.52 * p; ir.scale.setScalar(1.15 - p * 0.25 * (idx + 1) * 0.2); });
            ex.windDolls.forEach((d, idx) => {
              const ang = tv.t * 3.0 + idx * 1.4;
              const rad = 4.6 + (idx % 2) * 1.8;
              d.root.position.lerp(new THREE.Vector3(-1.5 + Math.cos(ang) * rad, 0.9 + Math.sin(tv.t * 3 + idx) * 0.7 + p * 1.3, 3.8 + Math.sin(ang) * rad * 0.5), Math.min(1, dt * 3.2));
              d.root.rotation.y += dt * 6;
            });
            if (p >= 1) {
              tv.phase = "act3"; tv.t = 0; tv.step = 0;
              ex.tyMount.visible = true; ex.tyMount.position.set(7.6, 0, 3.6);
              showSpeechBubble(ch, "撞上中央山脈！地形摩擦＋切斷水氣，颱風減弱啦！", 3.6, true);
              setTheaterCam(1.5, 3.8, 3.8, 76);
              playPaperSfx("rustle");
            }
          } else if (tv.phase === "act3") {
            const p = Math.min(1, tv.t / 4.2);
            ex.funnel.position.x = -1.5 + p * 6.4;
            ex.funnel.scale.setScalar(Math.max(0.28, 1.35 - p * 1.0));
            ex.isobars.forEach((ir) => { ir.position.x = ex.funnel.position.x; ir.material.opacity = Math.max(0, 0.52 * (1 - p)); });
            if (p > 0.45 && ex.tierTag?.el) {
              ex.tierTag.el.textContent = "📉 颱風強度：拉完了 ⬇️";
              ex.tierTag.el.className = "plaza-prop-tag tone-gold is-aura";
            }
            if (p >= 1) {
              ex.funnel.visible = false; ex.tyMount.visible = false;
              tv.phase = "act4"; tv.t = 0; tv.step = 0;
              if (ex.windDolls[0]) showSpeechBubble(ex.windDolls[0], pickSlang("iceCool"), 2.2, false);
              setTheaterCam(0, 2.8, 3.0, 68);
            }
          } else if (tv.phase === "act4") {
            if (tv.t >= 2.2 && tv.step === 0) {
              tv.step = 1;
              showSpeechBubble(ch, "考點：低氣壓逆時針、等壓線越密風越大，撞山就減弱！", 2.8, false);
            }
            ex.windDolls.forEach((d) => { const snap = tv.dollSnapshots.get(d); if (snap) d.root.position.lerp(snap.pos, Math.min(1, dt * 1.15)); });
            if (tv.t >= 4.8) { tv.phase = "act5"; tv.t = 0; clearTheaterBubbles(); setTheaterCam(0, 2.0, 2.0, DEFAULT_DIST); }
          } else if (tv.phase === "act5") {
            dolls.forEach((d, idx) => {
              const s = tv.dollSnapshots.get(d);
              if (s) {
                d.root.position.lerp(s.pos, Math.min(1, dt * 1.1));
                if (d.root.position.distanceTo(s.pos) > 0.35) d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9 + idx)) * 0.12;
                else d.bodyPivot.position.y = 0;
              }
            });
            if (tv.t >= 4.2) cleanupTheater();
          }
        } else if (tv.id === "pythagoras") {
          if (tv.phase === "act1") {
            const p = Math.min(1, tv.t / 3.2);
            ex.mon.position.set(-28 + p * 24.2, Math.abs(Math.sin(tv.t * 4.2)) * 0.45, 4.2);
            ex.protMesh.visible = true; ex.protMesh.position.set(lr.root.position.x, 3.2 + Math.sin(tv.t * 6) * 0.25, lr.root.position.z + 0.5);
            ex.flags.show67 = p > 0.35;
            if (p > 0.4 && tv.step === 0) {
              tv.step = 1;
              showSpeechBubble(sr, pickSlang("sixSeven"), 2.8, false);
            }
            setTheaterCam(-6 + p * 6.5, 3.6, 4.2, 80);
            if (p >= 1) {
              ex.protMesh.visible = false;
              tv.phase = "act2"; tv.t = 0; tv.step = 0;
              ex.flags.show67 = false;
              ex.ruler.visible = true;
              showSpeechBubble(ch, "不用瞎猜角度！從頂點垂直切開製造直角！", 3.4, true);
              setTheaterCam(0.5, 3.6, 4.2, 74);
            }
          } else if (tv.phase === "act2") {
            const p = Math.min(1, tv.t / 3.2);
            const ease = 1 - Math.pow(1 - p, 2);
            ch.root.position.lerp(new THREE.Vector3(4.8, 0, 4.2), Math.min(1, dt * 2.8));
            ch.facing = -0.35; ch.root.rotation.y = -0.35;
            ch.root.scale.setScalar(tv.dollSnapshots.get(ch).scale * (1 + ease * 0.8));
            ex.ruler.position.set(ch.root.position.x - 2.6, 3.4, 4.8);
            if (p >= 1) {
              tv.phase = "act3"; tv.t = 0;
              ex.auxLine.visible = true; ex.auxLine.position.set(ex.mon.position.x, 3.4, 5.0);
              ex.mon.visible = false; ex.halfL.visible = true; ex.halfR.visible = true;
              ex.halfL.position.copy(ex.mon.position); ex.halfR.position.copy(ex.mon.position);
              showSpeechBubble(ch, "底 6 平分變 3、高 4 → 斜邊正是 5！", 4.2, true);
              setTheaterCam(0, 3.6, 4.2, 76);
              playPaperSfx("whip");
            }
          } else if (tv.phase === "act3") {
            const p = Math.min(1, tv.t / 4.4);
            ex.ruler.position.x = ch.root.position.x - 3.2 - Math.sin(tv.t * 3.5) * 1.4;
            if (p > 0.45) {
              const fly = (p - 0.45) / 0.55;
              ex.halfL.position.x = ex.mon.position.x - fly * 9.5; ex.halfL.rotation.z += dt * 3.0;
              ex.halfR.position.x = ex.mon.position.x + fly * 9.5; ex.halfR.rotation.z -= dt * 3.0;
            }
            if (p >= 1) {
              ex.halfL.visible = false; ex.halfR.visible = false; ex.auxLine.visible = false; ex.ruler.visible = false;
              ex.flags.showTier = true;
              tv.phase = "act4"; tv.t = 0;
              showSpeechBubble(lr, "3-4-5 夯！5-12-13 頂級！7-24-25 人上人！", 3.4, false);
              setTheaterCam(0.5, 3.2, 3.5, 68);
              playPaperSfx("coin");
            }
          } else if (tv.phase === "act4") {
            ch.root.scale.lerp(new THREE.Vector3(tv.dollSnapshots.get(ch).scale, tv.dollSnapshots.get(ch).scale, tv.dollSnapshots.get(ch).scale), Math.min(1, dt * 1.6));
            if (tv.t >= 3.8) { ex.flags.showTier = false; tv.phase = "act5"; tv.t = 0; clearTheaterBubbles(); setTheaterCam(0, 2.0, 2.0, DEFAULT_DIST); }
          } else if (tv.phase === "act5") {
            dolls.forEach((d, idx) => {
              const s = tv.dollSnapshots.get(d);
              if (s) {
                d.root.position.lerp(s.pos, Math.min(1, dt * 1.1));
                if (d.root.position.distanceTo(s.pos) > 0.35) d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9 + idx)) * 0.12;
                else d.bodyPivot.position.y = 0;
              }
            });
            if (tv.t >= 4.2) cleanupTheater();
          }
        } else if (tv.id === "emptycity") {
          if (tv.phase === "act1") {
            const p = Math.min(1, tv.t / 3.4);
            ex.soldiers.forEach((s, idx) => {
              s.mesh.position.x = s.startX + (s.tx - s.startX) * p;
              s.mesh.position.y = Math.abs(Math.sin(tv.t * 6 + idx)) * 0.22;
              const stride = Math.sin(tv.t * 10 + idx) * 0.48;
              s.footL.position.z = 0.06 + stride * 0.32;
              s.footR.position.z = 0.06 - stride * 0.32;
              s.armL.rotation.x = -stride;
              s.armR.rotation.x = stride;
              s.helmGrp.rotation.z = Math.sin(tv.t * 5 + idx) * 0.08;
            });
            setTheaterCam(0, 3.2, 3.0, 80);
            if (p >= 1) {
              ex.soldiers.forEach((s) => { s.armL.rotation.x = 0; s.armR.rotation.x = 0; s.footL.position.z = 0.06; s.footR.position.z = 0.06; });
              tv.phase = "act2"; tv.t = 0;
              ex.guqin.visible = true;
              ex.guqin.position.set(ch.root.position.x, 1.4, ch.root.position.z + 1.1);
              ex.flags.genSteam = true;
              showSpeechBubble(ch, "♪ 空城計開張！在古琴旁靜觀其變～", 3.6, false);
              setTheaterCam(0, 3.0, 2.2, 72);
              playPaperSfx("rustle");
            }
          } else if (tv.phase === "act2") {
            ch.leftArm.rotation.x = -0.5 + Math.sin(tv.t * 8) * 0.18;
            ch.rightArm.rotation.x = -0.5 - Math.sin(tv.t * 8) * 0.18;
            ex.soldiers[4].mesh.rotation.z = Math.sin(tv.t * 12) * 0.05;
            if (tv.t >= 3.6) {
              tv.phase = "act3"; tv.t = 0; ex.fixIdx = 0;
              ex.flags.genSteam = false;
              ex.guqin.visible = false; ex.redPen.visible = true;
              ch.leftArm.rotation.x = 0; ch.rightArm.rotation.x = 0;
              showSpeechBubble(ch, "紅筆出動！把每個錯別字全部訂正！", 2.2, true);
              setTheaterCam(0, 3.4, 3.5, 78);
            }
          } else if (tv.phase === "act3") {
            const p = Math.min(1, tv.t / 5.2);
            const curIdx = Math.min(3, Math.floor(p * 4));
            ex.soldiers.forEach((s, idx) => { s.showTag = (idx === curIdx); });
            const tgtS = ex.soldiers[curIdx];
            if (tgtS && !tgtS.fixed) {
              tgtS.fixed = true;
              tgtS.helmGrp.rotation.z = -0.25;
              tgtS.armR.rotation.x = 0.55;
              if (tgtS.tag?.el) {
                tgtS.tag.el.textContent = `✅ ${tgtS.wrong} → ${tgtS.right}`;
                tgtS.tag.el.className = "plaza-prop-tag tone-green is-aura";
              }
              playPaperSfx("coin");
            }
            if (tgtS) ex.redPen.position.set(tgtS.mesh.position.x, 4.4 + Math.abs(Math.sin(tv.t * 9)) * 0.9, tgtS.mesh.position.z + 0.6);
            if (p >= 1) {
              tv.phase = "act4"; tv.t = 0;
              const gen = ex.soldiers[4];
              ex.soldiers.forEach((s, idx) => { s.showTag = (idx === 4); });
              if (gen) {
                gen.helmGrp.rotation.z = -0.32;
                if (gen.tag?.el) {
                  gen.tag.el.textContent = `✅ 一無所穫 → 一無所獲（涼去！）`;
                  gen.tag.el.className = "plaza-prop-tag tone-purple is-aura";
                }
              }
              showSpeechBubble(ch, pickSlang("danDiao"), 3.2, true);
              playPaperSfx("whip");
            }
          } else if (tv.phase === "act4") {
            ex.soldiers.forEach((s, idx) => {
              s.mesh.position.x -= s.dir * 11 * dt;
              s.mesh.position.y = Math.abs(Math.sin(tv.t * 10 + idx)) * 0.3;
              const stride = Math.sin(tv.t * 13 + idx) * 0.55;
              s.armL.rotation.x = stride; s.armR.rotation.x = -stride;
            });
            if (tv.t >= 3.6) {
              ex.redPen.visible = false; ex.soldiers.forEach((s) => { s.mesh.visible = false; s.showTag = false; });
              tv.phase = "act5"; tv.t = 0; clearTheaterBubbles(); setTheaterCam(0, 2.0, 2.0, DEFAULT_DIST);
            }
          } else if (tv.phase === "act5") {
            dolls.forEach((d, idx) => {
              const s = tv.dollSnapshots.get(d);
              if (s) {
                d.root.position.lerp(s.pos, Math.min(1, dt * 1.1));
                if (d.root.position.distanceTo(s.pos) > 0.35) d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9 + idx)) * 0.12;
                else d.bodyPivot.position.y = 0;
              }
            });
            if (tv.t >= 4.2) cleanupTheater();
          }
        } else if (tv.id === "supplydemand") {
          const cx = ex.cartX, cz = ex.cartZ;
          if (tv.phase === "act1") {
            dolls.forEach((d, idx) => {
              if (idx === tv.heroIdx) return;
              // Queue curves in front of stall cleanly south of the fountain (cz+3.2..)
              const qx = cx - 1.5 - (idx % 5) * 1.6, qz = cz + 3.2 + Math.floor(idx / 5) * 1.9;
              d.root.position.lerp(new THREE.Vector3(qx, 0, qz), Math.min(1, dt * 2.4));
              d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 11 + idx)) * 0.16;
            });
            setTheaterCam(cx - 3.5, 3.0, cz + 1.5, 72);
            if (tv.t >= 3.2) {
              tv.phase = "act2"; tv.t = 0; tv.step = 0;
              if (ex.sdTag?.el) {
                ex.sdTag.el.textContent = "💨 庫存 0 份 vs 排隊 15 人！供不應求";
                ex.sdTag.el.className = "plaza-prop-tag tone-gold is-aura";
              }
              showSpeechBubble(sr, pickSlang("soldOut"), 2.1, true);
              setTheaterCam(cx - 3.0, 3.0, cz + 1.4, 68);
              playPaperSfx("alert");
            }
          } else if (tv.phase === "act2") {
            if (tv.t >= 2.2 && tv.step === 0) {
              tv.step = 1;
              showSpeechBubble(lr, pickSlang("baoDe"), 2.1, false);
            }
            if (tv.t >= 4.4) {
              tv.phase = "act3"; tv.t = 0; tv.step = 0;
              showSpeechBubble(ch, "不是我調的，是市場價格機能自己調的！", 3.2, true);
              setTheaterCam(cx - 3.2, 3.0, cz + 1.4, 68);
            }
          } else if (tv.phase === "act3") {
            const p = Math.min(1, tv.t / 5.6);
            const tier = p < 0.33 ? 1 : (p < 0.66 ? 2 : 3);
            if (tier === 1 && tv.step < 1) {
              tv.step = 1;
              if (ex.sdTag?.el) ex.sdTag.el.textContent = "📈 價格機能 $35｜排隊剩 10 人";
              playPaperSfx("coin");
            } else if (tier === 2 && tv.step < 2) {
              tv.step = 2;
              if (ex.sdTag?.el) ex.sdTag.el.textContent = "📈 價格機能 $60｜排隊剩 5 人";
              showSpeechBubble(lr, pickSlang("fanumTax"), 2.2, false);
              playPaperSfx("coin");
            } else if (tier === 3 && tv.step < 3) {
              tv.step = 3;
              if (ex.sdTag?.el) {
                ex.sdTag.el.textContent = "💰 均衡價格 $85（要確欸？供給＝需求）";
                ex.sdTag.el.className = "plaza-prop-tag tone-green is-aura";
              }
              showSpeechBubble(sr, "超過願付價格了，等老闆補貨…", 2.4, false);
              playPaperSfx("coin");
            }
            dolls.forEach((d, idx) => {
              if (idx <= tier * 2 + 1 || idx === tv.heroIdx) return;
              const snap = tv.dollSnapshots.get(d);
              if (snap) d.root.position.lerp(snap.pos, Math.min(1, dt * 0.95));
            });
            if (p >= 1) {
              tv.phase = "act4"; tv.t = 0;
              ex.flags.sdTier = true;
              if (ex.sdTag?.el) ex.sdTag.el.textContent = "🍗 老闆補貨＋供給增加，市場恢復均衡！";
              showSpeechBubble(ch, "真～冰～涼～供需平衡萬歲！✨", 3.2, false);
              setTheaterCam(cx - 3.0, 2.8, cz + 1.2, 68);
            }
          } else if (tv.phase === "act4") {
            if (tv.t >= 3.6) { ex.flags.sdTier = false; tv.phase = "act5"; tv.t = 0; clearTheaterBubbles(); setTheaterCam(0, 2.0, 2.0, DEFAULT_DIST); }
          } else if (tv.phase === "act5") {
            dolls.forEach((d, idx) => {
              const s = tv.dollSnapshots.get(d);
              if (s) {
                d.root.position.lerp(s.pos, Math.min(1, dt * 1.1));
                if (d.root.position.distanceTo(s.pos) > 0.35) d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9 + idx)) * 0.12;
                else d.bodyPivot.position.y = 0;
              }
            });
            if (tv.t >= 4.2) cleanupTheater();
          }
        } else if (tv.id === "grammar") {
          const flashCol = Math.sin(tv.t * 14) > 0;
          const allClear = tv.phase === "act4" || tv.phase === "act5";
          ex.sirenL.material.color.set(allClear ? "#22c55e" : (flashCol ? "#ef4444" : "#1e293b"));
          ex.sirenR.material.color.set(allClear ? "#22c55e" : (!flashCol ? "#3b82f6" : "#1e293b"));
          if (tv.phase === "act1") {
            const p = Math.min(1, tv.t / 2.8);
            ex.car.visible = true;
            const st1 = ex.stations[0];
            ex.car.position.set(-34 + p * (st1.root.position.x + 34), 7.2 - Math.sin(p * Math.PI * 0.5) * 3.0, st1.root.position.z + 1.5);
            if (p >= 1) {
              tv.phase = "act2"; tv.t = 0;
              ex.ticket.visible = true; ex.ticket.position.set(st1.root.position.x, 3.8, st1.root.position.z + 1.2);
              if (ex.ticketTag?.el) ex.ticketTag.el.textContent = "📝 站 1 (yesterday)：go → went！";
              showSpeechBubble(st1, "Yesterday I WENT to school!", 3.0, false);
              if (ex.carAuraTag?.el) ex.carAuraTag.el.textContent = "🚨 超派臨檢！下一站";
              setTheaterCam(-2, 3.2, 3.8, 68);
              playPaperSfx("coin");
            }
          } else if (tv.phase === "act2") {
            if (tv.t >= 3.2) {
              tv.phase = "act3"; tv.t = 0; tv.step = 0;
              const st2 = ex.stations[1];
              ex.car.position.set(st2.root.position.x, 4.4, st2.root.position.z + 1.5);
              ex.ticket.position.set(st2.root.position.x, 3.8, st2.root.position.z + 1.2);
              if (ex.ticketTag?.el) ex.ticketTag.el.textContent = "📝 站 2 (he/she/it)：don't → doesn't！";
              showSpeechBubble(ch, "他不知道，你也不知道 doesn't！雙重不知道！", 2.2, true);
              setTheaterCam(0, 3.2, 3.8, 68);
              playPaperSfx("siren");
            }
          } else if (tv.phase === "act3") {
            if (tv.t >= 2.2 && tv.step === 0) {
              tv.step = 1;
              showSpeechBubble(ex.stations[1], "He DOESN'T know! " + pickSlang("trueLan"), 2.3, false);
            }
            if (tv.t >= 4.6) {
              tv.phase = "act4"; tv.t = 0; tv.step = 0;
              const st3 = ex.stations[2];
              ex.car.position.set(st3.root.position.x, 4.4, st3.root.position.z + 1.5);
              ex.ticket.position.set(st3.root.position.x, 3.8, st3.root.position.z + 1.2);
              if (ex.ticketTag?.el) {
                ex.ticketTag.el.textContent = "✅ 站 3：very like → really like！";
                ex.ticketTag.el.className = "plaza-prop-tag tone-green is-aura";
              }
              if (ex.carAuraTag?.el) {
                ex.carAuraTag.el.textContent = "🟢 給到夯！ㄅ級分綠燈放行！";
                ex.carAuraTag.el.className = "plaza-prop-tag tone-green is-aura";
              }
              showSpeechBubble(st3, "I REALLY like this town! ✨", 3.2, false);
              setTheaterCam(2, 3.2, 3.8, 68);
              playPaperSfx("coin");
            }
          } else if (tv.phase === "act4") {
            const p = Math.min(1, tv.t / 3.2);
            ex.ticket.visible = false;
            ex.car.position.x += dt * 16; ex.car.position.y += dt * 3.5;
            if (p >= 1) { tv.phase = "act5"; tv.t = 0; ex.car.visible = false; clearTheaterBubbles(); setTheaterCam(0, 2.0, 2.0, DEFAULT_DIST); }
          } else if (tv.phase === "act5") {
            dolls.forEach((d, idx) => {
              const s = tv.dollSnapshots.get(d);
              if (s) {
                d.root.position.lerp(s.pos, Math.min(1, dt * 1.1));
                if (d.root.position.distanceTo(s.pos) > 0.35) d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9 + idx)) * 0.12;
                else d.bodyPivot.position.y = 0;
              }
            });
            if (tv.t >= 4.2) cleanupTheater();
          }
        } else if (tv.id === "earthquake") {
          if (tv.phase === "act1") {
            // Part 1: 千萬年快轉造山 (-500萬年 → -100萬年 → 今天)
            const p = Math.min(1, tv.t / 4.0);
            const push = Math.min(1, p / 0.65);
            const subduct = Math.max(0, (p - 0.5) / 0.5);
            ex.pLeft.position.set(-18 + push * 13.6, 1.6 + subduct * 0.85, 4.6);
            ex.pRight.position.set(18 - push * 13.8, 1.6 - subduct * 1.35, 4.8);
            ex.pRight.rotation.z = -subduct * 0.28;
            if (subduct > 0.1) {
              ex.pMount.visible = true;
              ex.pMount.scale.setScalar(0.2 + subduct * 0.95);
              ex.pMount.position.set(0, 1.4 + subduct * 2.2, 5.0);
            }
            const mya = Math.max(10, Math.round(500 * (1 - p)));
            if (ex.eraTag?.el) ex.eraTag.el.textContent = `⏳ 千萬年快轉造山：-${mya} 萬年`;
            if (p >= 1) {
              tv.phase = "act2"; tv.t = 0;
              ex.pLeft.visible = false; ex.pRight.visible = false;
              ex.pMount.position.set(0, 0.2, -44); ex.pMount.scale.setScalar(1.6);
              if (trainState === "run") trainState = "quake_stop";
              ex.alertPillar.visible = true;
              if (ex.eraTag?.el) {
                ex.eraTag.el.textContent = "⚠️ P 波警報・火車緊急煞車！";
                ex.eraTag.el.className = "plaza-prop-tag tone-red is-aura";
              }
              showSpeechBubble(lr, pickSlang("quakeAlert"), 3.2, true);
              setTheaterCam(0, 3.2, -16, 76);
              playPaperSfx("alert");
            }
          } else if (tv.phase === "act2") {
            ex.alertPillar.scale.setScalar(1 + Math.sin(tv.t * 10) * 0.08);
            mountainMeshes.forEach(({ mesh }, idx) => { mesh.position.x = Math.sin(elapsed * 26 + idx) * 0.4; });
            if (tv.t >= 3.2) {
              tv.phase = "act3"; tv.t = 0; tv.step = 0;
              ex.desks.forEach((dk) => { dk.visible = true; });
              showSpeechBubble(ch, "全員執行「趴下、掩護、穩住」！躲進桌下！", 2.2, true);
              setTheaterCam(0, 2.8, 3.6, 68);
            }
          } else if (tv.phase === "act3") {
            if (tv.t >= 2.3 && tv.step === 0) {
              tv.step = 1;
              if (ex.hugger) showSpeechBubble(ex.hugger, "被長凳卡住了啦！" + pickSlang("baoDe"), 2.3, true);
            }
            dolls.forEach((d, idx) => {
              const dk = ex.desks[idx % ex.desks.length];
              if (d !== ex.hugger && dk) {
                d.root.position.lerp(new THREE.Vector3(dk.position.x + ((idx % 2) - 0.5) * 0.6, 0, dk.position.z + 0.4), Math.min(1, dt * 1.8));
              }
              d.bodyPivot.position.y = -0.35; d.leftArm.rotation.x = -2.2; d.rightArm.rotation.x = -2.2;
            });
            tv.propSnapshots.forEach((snap, rec) => {
              rec.group.position.x = snap.px + Math.sin(elapsed * 32 + snap.px) * 0.2;
              rec.group.rotation.z = Math.sin(elapsed * 24 + snap.pz) * 0.05;
            });
            mountainMeshes.forEach(({ mesh }, idx) => {
              mesh.position.x = Math.sin(elapsed * 28 + idx * 1.4) * (1.2 - idx * 0.2);
              mesh.position.y = Math.sin(elapsed * 34 + idx) * 0.4;
            });
            if (tv.t >= 4.6) {
              tv.propSnapshots.forEach((snap, rec) => { rec.group.position.set(snap.px, snap.py, snap.pz); rec.group.rotation.z = 0; });
              mountainMeshes.forEach(({ mesh, zPos }) => { mesh.position.set(0, 0, zPos); });
              dolls.forEach((d) => { d.bodyPivot.position.y = 0; d.leftArm.rotation.x = 0; d.rightArm.rotation.x = 0; });
              tv.phase = "act4"; tv.t = 0; tv.step = 0;
              if (ex.delulu) showSpeechBubble(ex.delulu, pickSlang("delulu"), 2.2, false);
              setTheaterCam(0, 2.8, 2.0, 68);
              playPaperSfx("coin");
            }
          } else if (tv.phase === "act4") {
            if (tv.t >= 2.2 && tv.step === 0) {
              tv.step = 1;
              showSpeechBubble(ch, "檢查瓦斯、不搭電梯、小心餘震！那是板塊造山不是房子長高！", 2.8, false);
            }
            if (tv.t >= 5.0) {
              ex.desks.forEach((dk) => { dk.visible = false; });
              ex.alertPillar.visible = false; ex.pMount.visible = false;
              if (trainState === "quake_stop") trainState = "run";
              tv.phase = "act5"; tv.t = 0; clearTheaterBubbles(); setTheaterCam(0, 2.0, 2.0, DEFAULT_DIST);
            }
          } else if (tv.phase === "act5") {
            dolls.forEach((d, idx) => {
              const s = tv.dollSnapshots.get(d);
              if (s) {
                d.root.position.lerp(s.pos, Math.min(1, dt * 1.1));
                if (d.root.position.distanceTo(s.pos) > 0.35) d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9 + idx)) * 0.12;
                else d.bodyPivot.position.y = 0;
              }
            });
            if (tv.t >= 4.2) cleanupTheater();
          }
        }

        // Reserve hero body box so propTags & bubbles never cover the performer's face/torso
        reserveDollBodyBox(ch);

        if (tv.wrapEl.style.opacity !== "0" && tv.wrapEl.style.display !== "none") {
          projVec.set(tv.anchorPos.x, tv.anchorPos.y, tv.anchorPos.z);
          projVec.project(camera);
          if (projVec.z <= 1) {
            const padX = Math.min(180, stageW * 0.28);
            const tx = Math.max(padX, Math.min(stageW - padX, Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5));
            const ty = Math.max(88, Math.min(stageH - 120, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
            tv.wrapEl.style.opacity = "";
            tv.wrapEl.style.zIndex = "2000";
            tv.wrapEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -100%)`;
            theaterBoxes.push({ cx: tx, top: ty - 72, bottom: ty, w: 280, h: 72 });
          } else {
            tv.wrapEl.style.opacity = "0";
          }
        }

        if (tv.propTags) {
          tv.propTags.forEach((pt, idx) => {
            if (!pt.isVisible()) {
              pt.el.style.display = "none";
              return;
            }
            const wPos = pt.getPos();
            projVec.set(wPos.x, wPos.y, wPos.z);
            projVec.project(camera);
            if (projVec.z <= 1) {
              const rawPx = Math.max(76, Math.min(stageW - 76, Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5));
              const rawPy = Math.max(54, Math.min(stageH - 64, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
              const estW = Math.min(220, Math.max(88, (pt.el.textContent?.length || 6) * 12 + 24));
              const placed = placeNearTarget(rawPx, rawPy, estW, 34, 76, stageW - 76, 28);
              pt.el.style.display = "";
              pt.el.style.zIndex = String(1400 + idx);
              pt.el.style.transform = `translate3d(${placed.x}px, ${placed.y}px, 0) translate(-50%, -100%)`;
            } else {
              pt.el.style.display = "none";
            }
          });
        }
      }

      if (godzillaEvent) {
        const gv = godzillaEvent;
        gv.t += dt;
        const gz = gv.gzMesh;
        const ch = gv.champ;
        const shakePropNear = (cx, cz, radius, amp) => {
          gv.propSnapshots.forEach((snap, rec) => {
            const dist = Math.hypot(snap.px - cx, snap.pz - cz);
            if (dist < radius) {
              const f = 1 - dist / radius;
              rec.group.position.x = snap.px + Math.sin(elapsed * 32 + snap.px) * 0.25 * amp * f;
              rec.group.rotation.z = Math.sin(elapsed * 22 + snap.pz) * 0.09 * amp * f;
            } else {
              rec.group.position.x = snap.px;
              rec.group.rotation.z *= 0.85;
            }
          });
        };

        const setGzLine = (msg) => {
          clearTheaterBubbles();
          gv.gzMsgEl.textContent = msg;
          gv.gzWrapEl.style.display = "";
        };

        if (gv.phase === "act1_enter") {
          // Act 1: 吉古拉（哥吉拉的弟弟）進場＋搖屋 (3.2s)
          const p = Math.min(1, gv.t / 3.2);
          const ease = 1 - Math.pow(1 - p, 2);
          gz.position.x = -48 + ease * 34;
          gz.position.y = Math.abs(Math.sin(gv.t * 4.4)) * 0.65;
          gz.position.z = 3.2;
          gz.rotation.z = Math.sin(gv.t * 4.4) * 0.06;
          if (p > 0.45) shakePropNear(gz.position.x, gz.position.z, 22, 1.0);
          setTheaterCam(gz.position.x + 6, 3.5, 3.0, 76);
          if (p >= 1) {
            gv.phase = "act2_evac"; gv.t = 0; gv.duelStep = 0;
            setGzLine(pickGzLine("roar", GODZILLA_ROAR_LINES));
            trainDir = 1; trainX = -52; trainGroup.rotation.y = 0; trainGroup.position.z = -29.85; trainState = "evac_in"; stoppedThisPass = true;
            setTheaterCam(0, 2.8, -6.0, 84);
            playPaperSfx("alert");
          }
        } else if (gv.phase === "act2_evac") {
          // Act 2: 合併雙軌疏散（躲進屋後探頭＋北站火車）＋ NPC 定格梗 (5.8s)
          const p = Math.min(1, gv.t / 5.8);
          gz.position.x = -14 + Math.sin(gv.t * 1.6) * 1.4;
          gz.position.y = Math.abs(Math.sin(gv.t * 3.5)) * 0.35;
          shakePropNear(gz.position.x, gz.position.z, 20, 0.7);
          if (gv.t > 1.7 && gv.duelStep === 0) {
            gv.duelStep = 1;
            const runner = gv.evacStates.find((st) => st.useTrain)?.doll;
            if (runner) showSpeechBubble(runner, pickGzLine("runner", GODZILLA_EVAC_RUNNER_LINES), 2.0, true);
          } else if (gv.t > 3.8 && gv.duelStep === 1) {
            gv.duelStep = 2;
            if (gv.helperDoll) showSpeechBubble(gv.helperDoll, pickGzLine("helper", GODZILLA_EVAC_HELPER_LINES), 2.0, true);
          }
          gv.evacStates.forEach((st) => {
            if (st.boarded) return;
            const d = st.doll;
            if (d === gv.npcDoll && gv.t < 2.2) return; // NPC freeze gag until helper grabs them!
            const dx = st.evacTarget.x - d.root.position.x;
            const dz = st.evacTarget.z - d.root.position.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 1.0) {
              d.root.position.x += (dx / dist) * 7.5 * dt;
              d.root.position.z += (dz / dist) * 7.5 * dt;
              d.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 11)) * 0.18;
            } else if (st.useTrain) {
              if (gv.trainReady) { st.boarded = true; d.root.visible = false; }
            } else {
              // Stay visible peeking behind houses instead of vanishing!
              d.bodyPivot.position.y = -0.35;
              st.boarded = true;
            }
          });
          if (gv.trainReady && trainState === "evac_wait" && p > 0.55) trainState = "evac_out";
          if (gv.trainDeparted || p >= 1) {
            gv.evacStates.forEach((st) => { if (st.useTrain) { st.boarded = true; st.doll.root.visible = false; } });
            if (trainState === "evac_wait") trainState = "evac_out";
            gv.gzFlags.npc = false;
            gv.phase = "act3_grow"; gv.t = 0; gv.duelStep = 0;
            gv.gzFlags.aura = true;
            if (gv.auraTag?.el) gv.auraTag.el.textContent = pickSlang("auraUp");
            showSpeechBubble(ch, pickGzLine("champReady", GODZILLA_CHAMP_READY_LINES), 2.0, true);
            setTheaterCam(0, 3.6, 3.2, 70);
            playPaperSfx("coin");
          }
        } else if (gv.phase === "act3_grow") {
          // Act 3: 王者變大 (2.2x ≈ 1/2 吉古拉高度) ＆ ＋1000 aura，鞭子仍隱藏 (3.4s)
          const p = Math.min(1, gv.t / 3.4);
          const ease = 1 - Math.pow(1 - p, 3);
          ch.root.position.lerp(new THREE.Vector3(7.5, 0, 3.2), Math.min(1, dt * 2.5));
          ch.root.scale.setScalar(gv.champOrigScale * (1 + ease * 1.2));
          ch.bodyPivot.position.y = Math.sin(p * Math.PI) * 0.5;
          gz.position.x += (-10.5 - gz.position.x) * Math.min(1, dt * 3.0);
          if (p > 0.58 && gv.duelStep === 0) {
            gv.duelStep = 1;
            setGzLine(pickGzLine("surprise", GODZILLA_SURPRISE_LINES));
          }
          if (p >= 1) {
            gv.phase = "act4_declare"; gv.t = 0; gv.duelStep = 0;
            gv.whipMesh.visible = true;
            attachWhipToChampionHand(gv, -0.22, -0.62, 1.0, false);
            showSpeechBubble(ch, pickGzLine("declare", GODZILLA_DECLARE_LINES), 2.2, true);
            setTheaterCam(-1.0, 4.0, 3.2, 76);
            playPaperSfx("whip");
          }
        } else if (gv.phase === "act4_declare") {
          // Act 4: 亮鞭宣告台詞 (4.4s) — 握柄鎖在左手，鞭尖微揚朝吉古拉
          const sway = Math.sin(gv.t * 4);
          attachWhipToChampionHand(gv, -0.20 + sway * 0.08, -0.60 + sway * 0.08, 1.0, false);
          if (gv.t >= 2.3 && gv.duelStep === 0) {
            gv.duelStep = 1;
            setGzLine(pickGzLine("scaredWhip", GODZILLA_SCARED_WHIP_LINES));
          }
          if (gv.t >= 4.4) {
            gv.phase = "act5_whip"; gv.t = 0; gv.duelStep = 0;
            if (gv.auraTag?.el) {
              gv.auraTag.el.textContent = pickSlang("auraDown");
              gv.auraTag.el.className = "plaza-prop-tag tone-red is-aura";
            }
            const watcher = gv.evacStates.find((st) => !st.useTrain)?.doll;
            if (watcher) showSpeechBubble(watcher, pickSlang("questionMark"), 2.0, true);
            setTheaterCam(-1.0, 4.0, 3.2, 76);
          }
        } else if (gv.phase === "act5_whip") {
          // Act 5: 第一鞭揮空(-500 aura + 要確欸？) → 第二鞭命中(給到夯 + ㄅ級分) (5.8s)
          const p = Math.min(1, gv.t / 5.8);
          const whipWave = Math.sin(gv.t * 9.5);
          const lunge = Math.max(0, whipWave);
          if (p < 0.4) {
            // Miss & stumble! (負 rotZ = 鞭尖上揚蓄力，正 rotZ = 鞭尖下抽)
            ch.root.position.x = 7.5 - Math.sin(gv.t * 7) * 0.8;
            ch.bodyPivot.rotation.z = Math.sin(gv.t * 10) * 0.16;
            attachWhipToChampionHand(gv, -0.18 + whipWave * 0.46, -0.62 - whipWave * 0.32, 1.0 + lunge * 0.08, false);
          } else {
            if (gv.duelStep === 0) {
              gv.duelStep = 1;
              if (gv.auraTag?.el) {
                gv.auraTag.el.textContent = pickSlang("tierTop");
                gv.auraTag.el.className = "plaza-prop-tag tone-purple is-aura";
              }
              showSpeechBubble(ch, pickGzLine("hitChamp", GODZILLA_HIT_CHAMP_LINES), 2.0, true);
              playPaperSfx("whip");
            } else if (p > 0.72 && gv.duelStep === 1) {
              gv.duelStep = 2;
              setGzLine(pickGzLine("hitGz", GODZILLA_HIT_GZ_LINES));
            }
            ch.root.position.x = 7.5 - lunge * 2.0;
            ch.bodyPivot.rotation.z = lunge * 0.12;
            const hitFlash = lunge > 0.65;
            attachWhipToChampionHand(gv, -0.22 + whipWave * 0.40, -0.68 - whipWave * 0.28, 1.06 + lunge * 0.14, hitFlash, 0.85 + lunge * 0.35);
            gz.position.x = -10.5 - lunge * 1.8;
            gz.rotation.z = -lunge * 0.2 + Math.sin(gv.t * 16) * 0.06;
            gz.position.y = lunge * 0.45;
          }
          if (p >= 1) {
            if (isGameMode && typeof opts.onGodzillaStart === "function") {
              gv.phase = "act5_typing_wait"; gv.t = 0; gv.duelStep = 0;
              gv.whipMesh.visible = true;
              attachWhipToChampionHand(gv, -0.18, -0.58, 1.0, false);
              gv.gzFlags.aura = false;
              setGzLine(pickGzLine("standoff", GODZILLA_STANDOFF_LINES));
              setTheaterCam(-1.0, 3.6, 3.2, 72);
              if (typeof opts.onGodzillaTheaterState === "function") {
                try { opts.onGodzillaTheaterState("typing"); } catch {}
              }
              try { opts.onGodzillaStart(); } catch {}
            } else {
              gv.phase = "act6_retreat"; gv.t = 0; gv.duelStep = 0;
              gv.whipMesh.visible = false; gv.gzFlags.aura = false;
              if (ch.leftArm) ch.leftArm.rotation.set(0, 0, 0);
              ch.bodyPivot.rotation.z = 0;
              gv.scaleDrop.visible = true; gv.scaleDrop.position.set(-8.5, 0.2, 3.5);
              setGzLine(pickGzLine("defeated", GODZILLA_DEFEATED_LINES));
              gv.propSnapshots.forEach((snap, rec) => { rec.group.position.x = snap.px; rec.group.rotation.z = 0; });
              trainDir = -1; trainX = 68; trainGroup.rotation.y = Math.PI; trainGroup.position.z = -32.15; trainState = "run"; stoppedThisPass = false;
              gv.evacStates.forEach((st) => {
                st.doll.root.visible = true;
                st.doll.bodyPivot.position.y = 0;
                if (st.useTrain) st.doll.root.position.set(10.0, 0, -27.2);
              });
              setTheaterCam(0, 2.4, 2.0, DEFAULT_DIST);
              playPaperSfx("coin");
            }
          }
        } else if (gv.phase === "act5_typing_wait") {
          // Hold dramatic standoff while the student types to chase Godzilla away!
          gz.position.y = Math.abs(Math.sin(gv.t * 5.2)) * 0.42;
          gz.rotation.z = Math.sin(gv.t * 6.5) * 0.08;
          shakePropNear(gz.position.x, gz.position.z, 22, 0.65);
          ch.bodyPivot.position.y = Math.abs(Math.sin(gv.t * 4.0)) * 0.14;
          const waitSway = Math.sin(gv.t * 5);
          attachWhipToChampionHand(gv, -0.16 + waitSway * 0.09, -0.56 + waitSway * 0.08, 1.0, false);
        } else if (gv.phase === "act6_retreat") {
          const p = Math.min(1, gv.t / 6.4);
          if (gz.visible) {
            gz.position.x = -10.5 - Math.min(1, gv.t / 2.6) * 58;
            gz.scale.x = -1.65;
            gz.position.y = Math.abs(Math.sin(gv.t * 7.5)) * 0.55;
            if (gv.t >= 2.6) { gz.visible = false; gv.gzWrapEl.style.opacity = "0"; }
          }
          if (gv.t >= 2.4 && gv.duelStep === 0) {
            gv.duelStep = 1;
            showSpeechBubble(ch, pickGzLine("victory", GODZILLA_VICTORY_CHAMP_LINES), 2.2, false);
          } else if (gv.t >= 4.7 && gv.duelStep === 1) {
            gv.duelStep = 2;
            const welcomer = gv.evacStates[0]?.doll;
            if (welcomer) showSpeechBubble(welcomer, pickGzLine("return", GODZILLA_RETURN_LINES), 2.2, false);
          }
          const ease = 1 - Math.pow(1 - p, 2);
          ch.root.scale.setScalar(gv.champOrigScale * (2.2 - ease * 1.2));
          ch.root.position.lerp(gv.champOrigPos, Math.min(1, dt * 1.2));
          gv.evacStates.forEach((st) => {
            st.doll.root.position.lerp(st.origPos, Math.min(1, dt * 1.05));
            if (st.doll.root.position.distanceTo(st.origPos) > 0.35) st.doll.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 9)) * 0.12;
            else st.doll.bodyPivot.position.y = 0;
          });
          if (p >= 1) cleanupGodzilla();
        }

        // Reserve Champion silhouette box so auraTag/bubbles never cover Champion's face
        reserveDollBodyBox(gv.champ);

        // Project Jigura speech bubble + propTags
        if (gv.gzMesh.visible) {
          projVec.set(gv.gzMesh.position.x, gv.gzMesh.position.y + 13.8, gv.gzMesh.position.z);
          projVec.project(camera);
          if (projVec.z <= 1) {
            const padX = Math.min(180, stageW * 0.28);
            const gx = Math.max(padX, Math.min(stageW - padX, Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5));
            const gy = Math.max(88, Math.min(stageH - 120, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
            gv.gzWrapEl.style.opacity = "";
            gv.gzWrapEl.style.zIndex = "2000";
            gv.gzWrapEl.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -100%)`;
            theaterBoxes.push({ cx: gx, top: gy - 72, bottom: gy, w: 280, h: 72 });
          } else {
            gv.gzWrapEl.style.opacity = "0";
          }
        }
        if (gv.propTags) {
          gv.propTags.forEach((pt, idx) => {
            if (!pt.isVisible()) { pt.el.style.display = "none"; return; }
            const wPos = pt.getPos();
            projVec.set(wPos.x, wPos.y, wPos.z);
            projVec.project(camera);
            if (projVec.z <= 1) {
              const rawPx = Math.max(76, Math.min(stageW - 76, Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5));
              const rawPy = Math.max(54, Math.min(stageH - 64, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
              const estW = Math.min(220, Math.max(88, (pt.el.textContent?.length || 6) * 12 + 24));
              const placed = placeNearTarget(rawPx, rawPy, estW, 34, 76, stageW - 76, 28);
              pt.el.style.display = "";
              pt.el.style.zIndex = String(1450 + idx);
              pt.el.style.transform = `translate3d(${placed.x}px, ${placed.y}px, 0) translate(-50%, -100%)`;
            } else {
              pt.el.style.display = "none";
            }
          });
        }
      }

      if (principalEvent) {
        const pv = principalEvent;
        pv.t += dt;
        // Staggered pretend-study bubbles popping across town!
        pv.pretendMeta.forEach((meta, doll) => {
          if (!meta.shown && pv.t >= meta.delay && pv.phase === "walk_in") {
            meta.shown = true;
            showSpeechBubble(doll, meta.line, 4.8, doll === pv.targetDoll);
          }
        });

        const pr = pv.mesh.root;
        const bp = pv.mesh.bodyPivot;
        const pp = pv.mesh.pointerPivot;
        const td = pv.targetDoll;
        const tx = td ? td.root.position.x : 0;
        const tz = td ? td.root.position.z : 2.0;

        if (pv.phase === "walk_in") {
          const dur = 2.4;
          const p = Math.min(1, pv.t / dur);
          const ease = p * (2 - p);
          const cx = pv.startX + (pv.goalX - pv.startX) * ease;
          const cz = pv.startZ + (pv.goalZ - pv.startZ) * ease;
          pr.position.set(cx, bridgeHeightAt(cx, cz), cz);
          pr.rotation.y = curYaw;
          bp.position.y = Math.abs(Math.sin(pv.t * 9.5)) * 0.16;
          bp.rotation.z = Math.sin(pv.t * 9.5) * 0.045;
          pp.rotation.z = Math.sin(pv.t * 8.0) * 0.22;
          if (!tourMode) {
            const mx = (cx + tx) * 0.5;
            const mz = (cz + tz) * 0.5;
            targetFocus.x += (mx - targetFocus.x) * Math.min(1, dt * 3.6);
            targetFocus.y += (3.0 - targetFocus.y) * Math.min(1, dt * 3.2);
            targetFocus.z += (mz + 3.2 - targetFocus.z) * Math.min(1, dt * 3.6);
            targetDist += (Math.min(pv.prevDist, 38) - targetDist) * Math.min(1, dt * 2.8);
          }
          if (p >= 1) {
            pv.phase = "quiz";
            pv.t = 0;
            bp.position.y = 0;
            bp.rotation.z = 0;
            if (pv.msgEl) pv.msgEl.textContent = "🧐 嗯…大家都在讀書？那我來突擊抽考你一題！";
            if (!pv.quizTriggered) {
              pv.quizTriggered = true;
              if (isGameMode && !opts.readOnly && typeof opts.onPrincipalQuizStart === "function") {
                try { opts.onPrincipalQuizStart(); } catch {}
              }
            }
          }
        } else if (pv.phase === "quiz") {
          pr.rotation.y = curYaw;
          bp.position.y = Math.sin(elapsed * 2.6) * 0.04;
          bp.rotation.z = Math.sin(elapsed * 2.0) * 0.025;
          pp.rotation.z = -0.18 + Math.sin(elapsed * 5.8) * 0.26;
          if (!tourMode) {
            const mx = (pv.goalX + tx) * 0.5;
            const mz = (pv.goalZ + tz) * 0.5;
            targetFocus.x += (mx - targetFocus.x) * Math.min(1, dt * 2.8);
            targetFocus.y += (2.4 - targetFocus.y) * Math.min(1, dt * 2.8);
            targetFocus.z += (mz + 4.8 - targetFocus.z) * Math.min(1, dt * 2.8);
            targetDist += (Math.max(40, Math.min(pv.prevDist, 46)) - targetDist) * Math.min(1, dt * 2.2);
          }
          // Auto-resolve in non-game / read-only preview mode
          if ((!isGameMode || opts.readOnly || typeof opts.onPrincipalQuizStart !== "function") && pv.t >= 4.2) {
            resolvePrincipalPatrol("pass");
          }
        } else if (pv.phase === "punish") {
          pr.rotation.y = curYaw;
          bp.position.y = Math.abs(Math.sin(elapsed * 4.5)) * 0.06;
          bp.rotation.z = Math.sin(elapsed * 3.2) * 0.035;
          // Stern tapping of the wooden pointer!
          pp.rotation.z = -0.35 + Math.abs(Math.sin(elapsed * 7.5)) * 0.42;
          // Rotate 1-2 clean schadenfreude bubbles on the wing/background spectators so they NEVER overlap Principal's face!
          if (pv.crowdSpecs && pv.crowdSpecs.size > 0) {
            pv.crowdSpecs.forEach((spec, doll) => {
              if (!spec.shown && pv.t >= spec.delay) {
                spec.shown = true;
                showSpeechBubble(doll, PRINCIPAL_GLOAT_LINES[spec.lineIdx % PRINCIPAL_GLOAT_LINES.length], 3.4, false);
              }
            });
            pv.gloatTick += dt;
            if (pv.gloatTick >= 3.6) {
              pv.gloatTick = 0;
              const arr = Array.from(pv.crowdSpecs.entries()).filter(([, s]) => s.delay < 50);
              const pick = arr[Math.floor(Math.random() * arr.length)];
              if (pick) {
                const [doll, spec] = pick;
                spec.lineIdx = (spec.lineIdx + 1 + Math.floor(Math.random() * (PRINCIPAL_GLOAT_LINES.length - 1))) % PRINCIPAL_GLOAT_LINES.length;
                showSpeechBubble(doll, PRINCIPAL_GLOAT_LINES[spec.lineIdx], 3.3, false);
              }
            }
          }
          if (!tourMode) {
            const mx = (pv.goalX + tx) * 0.5;
            const mz = (pv.goalZ + tz) * 0.5;
            targetFocus.x += (mx - targetFocus.x) * Math.min(1, dt * 2.8);
            targetFocus.y += (2.4 - targetFocus.y) * Math.min(1, dt * 2.8);
            targetFocus.z += (mz + 5.2 - targetFocus.z) * Math.min(1, dt * 2.8);
            targetDist += (Math.max(42, Math.min(pv.prevDist, 48)) - targetDist) * Math.min(1, dt * 2.2);
          }
        } else if (pv.phase === "outro") {
          if (pv.t < 1.35) {
            pr.rotation.y = curYaw;
            bp.position.y = pv.outcome === "pass" ? Math.abs(Math.sin(pv.t * 8.5)) * 0.16 : Math.sin(pv.t * 3) * 0.04;
            pp.rotation.z = pv.outcome === "pass" ? (0.35 + Math.sin(pv.t * 9) * 0.25) : Math.sin(pv.t * 5) * 0.15;
          } else {
            const p = Math.min(1, (pv.t - 1.35) / 2.2);
            const ease = p * p;
            const cx = pv.goalX + (pv.exitX - pv.goalX) * ease;
            const cz = pv.goalZ + (pv.exitZ - pv.goalZ) * ease;
            pr.position.set(cx, bridgeHeightAt(cx, cz), cz);
            pr.rotation.y = curYaw;
            bp.position.y = Math.abs(Math.sin(pv.t * 10)) * 0.18;
            bp.rotation.z = Math.sin(pv.t * 10) * 0.05;
            pp.rotation.z = Math.sin(pv.t * 8) * 0.2;
            if (!tourMode && Number.isFinite(pv.prevDist)) {
              targetDist += (pv.prevDist - targetDist) * Math.min(1, dt * 2.2);
            }
            if (p >= 1) cleanupPrincipalPatrol();
          }
        }

        // Project Principal speech bubble cleanly above her head & register exclusion boxes so NO text ever overlaps!
        if (principalEvent) {
          reserveDollBodyBox(pv.targetDoll);
          // Reserve Principal's own body silhouette so no spectator bubble drops onto her face
          projVec.set(pr.position.x, pr.position.y + 5.8, pr.position.z);
          projVec.project(camera);
          if (projVec.z <= 1) {
            const bhx = Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5;
            const bhy = Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5;
            theaterBoxes.push({ cx: bhx, top: bhy, bottom: bhy + 150, w: 96, h: 150 });
          }
          projVec.set(pr.position.x, pr.position.y + 6.8, pr.position.z);
          projVec.project(camera);
          if (projVec.z <= 1) {
            const padX = Math.min(180, stageW * 0.28);
            const px2 = Math.max(padX, Math.min(stageW - padX, Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5));
            const py2 = Math.max(92, Math.min(stageH - 130, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
            pv.wrapEl.style.opacity = "";
            pv.wrapEl.style.zIndex = "2050";
            pv.wrapEl.style.transform = `translate3d(${px2}px, ${py2}px, 0) translate(-50%, calc(-100% - 10px))`;
            const pMsgLen = pv.msgEl?.textContent?.length || 14;
            const pBubW = Math.min(340, Math.max(210, pMsgLen * 14 + 56));
            theaterBoxes.push({ cx: px2, top: py2 - 86, bottom: py2 + 4, w: pBubW, h: 90 });
          } else {
            pv.wrapEl.style.opacity = "0";
          }
        }
      }

      if (alienVisit) {
        const av = alienVisit;
        av.t += dt;
        av.totalT += dt;
        const rem = Math.max(0, Math.ceil(30 - av.totalT));
        if (av.phase === "ufo_enter") {
          av.ufoBadgeEl.textContent = `🛸 外星監察員（放風 ${rem}s）`;
          const p = Math.min(1, av.t / 1.3);
          const ease = 1 - Math.pow(1 - p, 3);
          av.ufoGroup.position.set(
            -22 + (av.spotX + 22) * ease,
            22 + (av.ufoHoverY + 2.8 - 22) * ease,
            -8 + (av.spotZ + 8) * ease
          );
          if (p >= 1) {
            av.phase = "steal_time";
            av.t = 0;
            av.ufoMsgEl.textContent = av.gag.msg;
          }
        } else if (av.phase === "steal_time") {
          av.ufoBadgeEl.textContent = `🛸 外星監察員（放風 ${rem}s）`;
          const p = Math.min(1, av.t / av.gag.dur);
          const gid = av.gag.id;
          let tx = av.spotX, ty = av.ufoHoverY, tz = av.spotZ, rz = 0, ry = 0;
          if (gid === "orbit_laps") {
            const ang = p * Math.PI * 4;
            const r = 10.5 * Math.sin(p * Math.PI);
            tx = av.spotX + Math.sin(ang) * r;
            ty = av.ufoHoverY + Math.sin(p * Math.PI) * 2.2;
            tz = av.spotZ + Math.cos(ang) * r * 0.65;
            rz = Math.cos(ang) * 0.14 * Math.sin(p * Math.PI);
          } else if (gid === "parking_fail") {
            const env = Math.sin(p * Math.PI);
            const wobble = Math.sin(p * Math.PI * 5);
            tx = av.spotX + wobble * 3.6 * env;
            ty = av.ufoHoverY + 1.4 * env;
            tz = av.spotZ + Math.cos(p * Math.PI * 4) * 1.6 * env;
            rz = wobble * 0.1 * env;
          } else if (gid === "wrong_planet") {
            const detour = Math.sin(p * Math.PI);
            tx = av.spotX + detour * 15.0;
            ty = av.ufoHoverY + detour * 2.4;
            tz = av.spotZ - detour * 9.5;
            ry = p * Math.PI * 2;
          } else if (gid === "tea_break") {
            const env = Math.sin(p * Math.PI);
            ty = av.ufoHoverY + 4.2 * env + Math.sin(elapsed * 2.2) * 0.2;
            rz = Math.sin(elapsed * 1.8) * 0.06 * env;
          } else {
            const env = Math.sin(p * Math.PI);
            tx = av.spotX - 2.6 * env;
            ty = av.ufoHoverY + 2.2 * env + Math.sin(elapsed * 2.4) * 0.15;
          }
          const lerpAmt = Math.min(1, dt * 5.2);
          av.ufoGroup.position.x += (tx - av.ufoGroup.position.x) * lerpAmt;
          av.ufoGroup.position.y += (ty - av.ufoGroup.position.y) * lerpAmt;
          av.ufoGroup.position.z += (tz - av.ufoGroup.position.z) * lerpAmt;
          av.ufoGroup.rotation.z += (rz - av.ufoGroup.rotation.z) * lerpAmt;
          av.ufoGroup.rotation.y += (ry - av.ufoGroup.rotation.y) * lerpAmt;
          if (p >= 1) {
            av.phase = "beam_drop";
            av.t = 0;
            targetDist = 48;
            targetFocus.set(av.spotX, 2.2, av.spotZ);
            av.beam.visible = true;
            av.cageGroup.visible = true;
            av.visitorDoll.root.visible = true;
            av.ufoMsgEl.textContent = "這位同學還不夠努力，請加油。";
          }
        } else if (av.phase === "beam_drop") {
          av.ufoBadgeEl.textContent = `🛸 外星監察員（放風 ${rem}s）`;
          const p = Math.min(1, av.t / 1.8);
          const ease = 1 - Math.pow(1 - p, 2.5);
          const dropY = 5.2 * (1 - ease);
          av.cageGroup.position.y = dropY;
          av.visitorDoll.root.position.y = dropY;
          setGroupOpacity(av.cageGroup, ease);
          setGroupOpacity(av.visitorDoll.root, ease);
          av.ufoGroup.position.x += (av.spotX - av.ufoGroup.position.x) * Math.min(1, dt * 4.5);
          av.ufoGroup.position.z += (av.spotZ - av.ufoGroup.position.z) * Math.min(1, dt * 4.5);
          av.ufoGroup.position.y += ((av.ufoHoverY + Math.sin(elapsed * 2.5) * 0.14) - av.ufoGroup.position.y) * Math.min(1, dt * 4.5);
          av.ufoGroup.rotation.z *= 0.9;
          av.ufoGroup.rotation.y *= 0.9;
          if (p >= 1) {
            av.phase = "scold";
            av.t = 0;
            av.landT = 0;
            av.beam.visible = false;
            setGroupOpacity(av.cageGroup, 1);
            setGroupOpacity(av.visitorDoll.root, 1);
          }
        } else if (av.phase === "scold") {
          av.landT += dt;
          av.ufoBadgeEl.textContent = `🛸 外星監察員（放風 ${rem}s）`;
          av.ufoGroup.position.y += ((av.ufoHoverY + Math.sin(elapsed * 2.5) * 0.18) - av.ufoGroup.position.y) * Math.min(1, dt * 4);
          av.ufoGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.14;

          if (av.missingFrontBar) {
            if (av.dialogStep === 0 && av.landT >= 2.8) {
              av.dialogStep = 1;
              av.escaped = true;
              av.visitorBubbleEl.textContent = "欸？前面少一根柵欄…\n那我先溜啦！！🏃💨";
              av.visitorBubbleEl.classList.remove("hidden");
            } else if (av.dialogStep === 1 && av.landT >= 6.8) {
              av.dialogStep = 2;
              av.ufoMsgEl.textContent = "喂！！誰偷拆了前面那根柵欄？！\n快給我回來！！🚨";
              av.visitorBubbleEl.textContent = "自由的空氣真香～哈哈！✨";
            }
            if (av.escaped) {
              const ex = av.escapeTarget.x - av.visitorDoll.root.position.x;
              const ez = av.escapeTarget.z - av.visitorDoll.root.position.z;
              const ed = Math.hypot(ex, ez);
              if (ed > 0.35) {
                av.visitorDoll.root.position.x += (ex / ed) * Math.min(ed, dt * 5.2);
                av.visitorDoll.root.position.z += (ez / ed) * Math.min(ed, dt * 5.2);
                av.visitorDoll.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.22;
                av.visitorDoll.leftFoot.rotation.x = Math.sin(elapsed * 12) * 0.5;
                av.visitorDoll.rightFoot.rotation.x = -Math.sin(elapsed * 12) * 0.5;
              } else {
                av.visitorDoll.leftFoot.rotation.x = 0;
                av.visitorDoll.rightFoot.rotation.x = 0;
                av.visitorDoll.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 6.5)) * 0.2;
              }
            } else {
              av.visitorDoll.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 5.2)) * 0.16;
            }
          } else {
            av.visitorDoll.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 5.2)) * 0.16;
            if (av.dialogStep === 0 && av.landT >= 3.2) {
              av.dialogStep = 1;
              av.visitorBubbleEl.textContent = av.banter.q;
              av.visitorBubbleEl.classList.remove("hidden");
            } else if (av.dialogStep === 1 && av.landT >= 7.8) {
              av.dialogStep = 2;
              av.ufoMsgEl.textContent = av.banter.a;
            }
          }

          if (av.totalT >= 30.0) {
            av.phase = "depart_msg";
            av.t = 0;
            av.visitorBubbleEl.classList.add("hidden");
            av.ufoBadgeEl.textContent = "🛸 外星監察員";
            av.ufoMsgEl.textContent = av.escaped
              ? "放風時間到了！想逃？\n吃我這招牽引光束抓回來！⚡"
              : "放風時間到了！\n快跟我回去打字訓練星球練習吧！";
          }
        } else if (av.phase === "depart_msg") {
          if (av.escaped) {
            // Fly UFO smoothly over the escaped prisoner to beam them back!
            av.ufoGroup.position.x += (av.visitorDoll.root.position.x - av.ufoGroup.position.x) * Math.min(1, dt * 3.5);
            av.ufoGroup.position.z += (av.visitorDoll.root.position.z - av.ufoGroup.position.z) * Math.min(1, dt * 3.5);
          }
          av.ufoGroup.position.y += ((av.ufoHoverY + Math.sin(elapsed * 2.5) * 0.18) - av.ufoGroup.position.y) * Math.min(1, dt * 4);
          av.visitorDoll.bodyPivot.position.y = 0;
          if (av.t >= 2.8) {
            av.phase = "depart";
            av.t = 0;
            av.beam.visible = true;
          }
        } else if (av.phase === "depart") {
          const p = Math.min(1, av.t / 1.5);
          if (p < 0.45) {
            const liftP = p / 0.45;
            const liftY = liftP * 5.2;
            av.visitorDoll.root.position.y = liftY;
            setGroupOpacity(av.visitorDoll.root, 1 - liftP * 0.85);
            if (!av.escaped) {
              av.cageGroup.position.y = liftY;
              setGroupOpacity(av.cageGroup, 1 - liftP * 0.85);
            } else {
              setGroupOpacity(av.cageGroup, 1 - liftP);
            }
          } else {
            const flyP = (p - 0.45) / 0.55;
            const flyEase = flyP * flyP;
            const ux = av.ufoGroup.position.x + 26 * flyEase * dt * 2.5;
            const uy = av.ufoHoverY + 20 * flyEase;
            const uz = av.ufoGroup.position.z - 20 * flyEase * dt * 2.5;
            av.ufoGroup.position.set(ux, uy, uz);
            av.cageGroup.visible = false;
            av.visitorDoll.root.visible = false;
          }
          if (p >= 1) cleanupAlienVisit();
        }
      }

      if (alienVisit) {
        const av = alienVisit;
        if (av.visitorDoll.root.visible) {
          const anchorY = av.escaped
            ? av.visitorDoll.root.position.y + av.visitorDoll.bodyPivot.position.y + av.visitorDoll.headWorldOffset
            : av.visitorDoll.root.position.y - 0.12;
          projVec.set(av.visitorDoll.root.position.x, anchorY, av.visitorDoll.root.position.z);
          projVec.project(camera);
          if (projVec.z <= 1) {
            const vx = Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5;
            const vy = Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5;
            av.visitorWrapEl.style.opacity = "";
            av.visitorWrapEl.style.transform = av.escaped
              ? `translate3d(${vx}px, ${vy}px, 0) translate(-50%, -100%)`
              : `translate3d(${vx}px, ${vy}px, 0) translate(-50%, 10px)`;
            av.visitorWrapEl.style.zIndex = "2400";
          } else {
            av.visitorWrapEl.style.opacity = "0";
          }
        } else {
          av.visitorWrapEl.style.opacity = "0";
        }
        projVec.set(av.ufoGroup.position.x, av.ufoGroup.position.y + 2.35, av.ufoGroup.position.z);
        projVec.project(camera);
        if (projVec.z <= 1) {
          const padX = Math.min(180, stageW * 0.28);
          const ux = Math.max(padX, Math.min(stageW - padX, Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5));
          const uy = Math.max(92, Math.min(stageH - 80, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
          av.ufoWrapEl.style.opacity = "";
          av.ufoWrapEl.style.transform = `translate3d(${ux}px, ${uy}px, 0) translate(-50%, calc(-100% - 14px))`;
        } else {
          av.ufoWrapEl.style.opacity = "0";
        }
      }

      // Animate & project Alien Guide Spotlight UFO (hired at night to light the player's path!)
      if (playerGuideUfo) {
        const gu = playerGuideUfo;
        const me = (myIndex >= 0 && dolls[myIndex]) ? dolls[myIndex] : dolls[0];
        if (gu.phase === "active") {
          gu.t += dt;
          gu.secLeft -= dt;
          const tx = me ? me.root.position.x : gu.exitX;
          const tz = me ? me.root.position.z : gu.exitZ;
          gu.exitX = tx;
          gu.exitZ = tz;
          const lerpK = Math.min(1, dt * 4.2);
          gu.ufoGroup.position.x += (tx - gu.ufoGroup.position.x) * lerpK;
          gu.ufoGroup.position.z += (tz - gu.ufoGroup.position.z) * lerpK;
          gu.ufoGroup.position.y += ((7.2 + Math.sin(elapsed * 2.8) * 0.22) - gu.ufoGroup.position.y) * Math.min(1, dt * 3.5);
          gu.ufoGroup.rotation.y += dt * 1.4;
          gu.ufoGroup.rotation.z = Math.sin(elapsed * 3.2) * 0.06;
          if (gu.beam?.material) {
            gu.beam.material.opacity = currentNightAmt >= 0.4 ? (0.28 + Math.sin(elapsed * 8) * 0.05) : 0.14;
          }
          const ceilSec = Math.max(0, Math.ceil(gu.secLeft));
          if (gu.ufoMsgEl && ceilSec !== gu.lastMsgSec) {
            gu.lastMsgSec = ceilSec;
            gu.ufoMsgEl.textContent = gu.t < 4.5
              ? `🔦 導引光線開啟！不用映月讀書啦（${ceilSec} 秒）`
              : `🔦 外星照路中（剩 ${ceilSec} 秒）`;
          }
          if (gu.secLeft <= 0) {
            gu.phase = "out";
            gu.t = 0;
            if (gu.beam) gu.beam.visible = false;
            if (gu.ufoMsgEl) gu.ufoMsgEl.textContent = "🛸 時間到囉！買幾盞街燈比較省錢喔～";
            notifyNightVisionState();
          }
        } else if (gu.phase === "out") {
          gu.t += dt;
          const p = Math.min(1, gu.t / 2.6);
          const easeIn = p * p;
          gu.ufoGroup.position.set(
            gu.exitX + gu.dir * easeIn * 24 + Math.sin(gu.t * 4.8) * 1.1 * (1 - p),
            7.2 + easeIn * 26,
            gu.exitZ
          );
          gu.ufoGroup.rotation.z = -gu.dir * 0.25 * Math.min(1, p * 2.5);
          gu.ufoGroup.rotation.y += dt * 2.5;
          if (p >= 1) disposeGuideUfo();
        }
        if (playerGuideUfo) {
          if (activeWorldView !== "plaza") {
            gu.ufoWrapEl.style.opacity = "0";
          } else {
            projVec.set(gu.ufoGroup.position.x, gu.ufoGroup.position.y + 2.35, gu.ufoGroup.position.z);
            projVec.project(camera);
            if (projVec.z <= 1) {
              const padX = Math.min(180, stageW * 0.28);
              const ux = Math.max(padX, Math.min(stageW - padX, Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5));
              const uy = Math.max(92, Math.min(stageH - 80, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
              gu.ufoWrapEl.style.opacity = "";
              gu.ufoWrapEl.style.transform = `translate3d(${ux}px, ${uy}px, 0) translate(-50%, calc(-100% - 14px))`;
            } else {
              gu.ufoWrapEl.style.opacity = "0";
            }
          }
        }
      }

      // Night-vision pitch-black darkness mask + perspective-accurate light cutouts for Lamps, Lanterns & Alien Guide Light!
      if (nightCtx) {
        if (currentNightAmt < 0.08 || stageW < 10 || stageH < 10) {
          if (nightCanvas.style.display !== "none") nightCanvas.style.display = "none";
        } else {
          if (nightCanvas.style.display !== "block") nightCanvas.style.display = "block";
          const nw = Math.max(1, Math.round(stageW * 0.5));
          const nh = Math.max(1, Math.round(stageH * 0.5));
          if (nightCanvas.width !== nw || nightCanvas.height !== nh) {
            nightCanvas.width = nw;
            nightCanvas.height = nh;
          }
          const darkFactor = editMode ? 0.44 : 0.90;
          const baseAlpha = Math.min(0.92, currentNightAmt * darkFactor);
          nightCtx.globalCompositeOperation = "source-over";
          nightCtx.clearRect(0, 0, nw, nh);
          nightCtx.fillStyle = `rgba(6, 10, 24, ${baseAlpha.toFixed(3)})`;
          nightCtx.fillRect(0, 0, nw, nh);

          const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
          const edgeVec = new THREE.Vector3();
          const lightsToCut = [];
          const pushWorldLight = (wx, wy, wz, worldR, strength = 1.0, tint = "") => {
            projVec.set(wx, wy, wz).project(camera);
            if (projVec.z > 1.02) return;
            const sx = (projVec.x * 0.5 + 0.5) * nw;
            const sy = (-projVec.y * 0.5 + 0.5) * nh;
            edgeVec.set(wx + camRight.x * worldR, wy + camRight.y * worldR, wz + camRight.z * worldR).project(camera);
            const ex = (edgeVec.x * 0.5 + 0.5) * nw;
            const ey = (-edgeVec.y * 0.5 + 0.5) * nh;
            const sr = Math.max(18, Math.hypot(ex - sx, ey - sy));
            if (sx + sr < -20 || sx - sr > nw + 20 || sy + sr < -20 || sy - sr > nh + 20) return;
            lightsToCut.push({ sx, sy, sr, strength, tint });
          };

          const myDollVis = isGameMode && myIndex >= 0 ? dolls[myIndex] : null;
          let visibleLamps = 0;
          if (activeWorldView === "plaza") {
            editableProps.forEach((rec) => {
              if (!rec?.group?.visible) return;
              const rWorld = LAMP_LIGHT_RADII[rec.type];
              if (!rWorld) return;
              visibleLamps += 1;
              const sc = Math.max(0.75, Math.min(1.5, rec.scale || 1));
              const p = rec.group.position;
              const tint = rec.type === "lamp" ? "rgba(255, 224, 150, 0.14)" : "rgba(255, 178, 102, 0.16)";
              pushWorldLight(p.x, 1.8, p.z, rWorld * sc, 1.0, tint);
            });
          } else {
            const dLights = district3d?.getNightLightSources?.() || [];
            dLights.forEach((L) => {
              if (L.type === "wonder") {
                pushWorldLight(L.x, 3.2, L.z, 26.0, 0.92, "rgba(255, 215, 118, 0.16)");
                return;
              }
              const rWorld = LAMP_LIGHT_RADII[L.type];
              if (!rWorld) return;
              visibleLamps += 1;
              const tint = L.type === "lamp" ? "rgba(255, 224, 150, 0.16)" : "rgba(255, 178, 102, 0.18)";
              pushWorldLight(L.x, 1.8, L.z, rWorld * (L.sc || 1), 1.0, tint);
            });
          }

          if (playerGuideUfo && playerGuideUfo.phase === "active") {
            const gp = playerGuideUfo.ufoGroup.position;
            pushWorldLight(gp.x, 1.2, gp.z, 18.5, 1.0, "rgba(130, 255, 212, 0.15)");
          }

          // Faint personal moonlight halo around the player (tiny when unlit, just enough to see their feet!)
          if (myDollVis && myDollVis.root.visible) {
            const mp = myDollVis.root.position;
            pushWorldLight(mp.x, mp.y + 1.0, mp.z, 5.2, 0.80, "");
            // Occasional hilarious historical moonlight-reading quip if pitch black with 0 lamps & no guide UFO!
            if (
              isGameMode &&
              !opts.readOnly &&
              !editMode &&
              currentNightAmt >= 0.72 &&
              visibleLamps === 0 &&
              !playerGuideUfo &&
              !playerRiverFall &&
              !playerTrainLaunch &&
              myDollVis.bubbleTimer <= 0 &&
              elapsed - lastDarkGagAt > 18
            ) {
              lastDarkGagAt = elapsed;
              if (myDollVis.bubbleEl) {
                myDollVis.bubbleEl.textContent = DARK_NIGHT_QUIPS[Math.floor(Math.random() * DARK_NIGHT_QUIPS.length)];
                myDollVis.bubbleEl.classList.remove("is-urgent", "is-train-scream", "hidden");
                myDollVis.bubbleTimer = 4.6;
              }
            }
          }

          // Cut soft feathered light pools out of the darkness curtain
          nightCtx.globalCompositeOperation = "destination-out";
          for (let li = 0; li < lightsToCut.length; li++) {
            const L = lightsToCut[li];
            const g = nightCtx.createRadialGradient(L.sx, L.sy, L.sr * 0.12, L.sx, L.sy, L.sr);
            g.addColorStop(0, `rgba(0,0,0,${L.strength})`);
            g.addColorStop(0.55, `rgba(0,0,0,${(L.strength * 0.72).toFixed(3)})`);
            g.addColorStop(1, "rgba(0,0,0,0)");
            nightCtx.fillStyle = g;
            nightCtx.beginPath();
            nightCtx.arc(L.sx, L.sy, L.sr, 0, Math.PI * 2);
            nightCtx.fill();
          }

          // Subtle warm golden / alien-emerald glow tint inside lit pools
          nightCtx.globalCompositeOperation = "source-over";
          for (let li = 0; li < lightsToCut.length; li++) {
            const L = lightsToCut[li];
            if (!L.tint) continue;
            const g = nightCtx.createRadialGradient(L.sx, L.sy, 0, L.sx, L.sy, L.sr * 0.85);
            g.addColorStop(0, L.tint);
            g.addColorStop(1, "rgba(255,220,140,0)");
            nightCtx.fillStyle = g;
            nightCtx.beginPath();
            nightCtx.arc(L.sx, L.sy, L.sr * 0.85, 0, Math.PI * 2);
            nightCtx.fill();
          }
        }
      }

      // Animate & project Alien Rescue UFO lecturing after landing, then wobbling away to space
      if (playerTrainRescueUfo) {
        const ru = playerTrainRescueUfo;
        if (ru.phase === "lecture") {
          ru.t += dt;
          ru.ufoGroup.position.set(ru.dropX, 6.8 + Math.sin(ru.t * 3.0) * 0.24, ru.dropZ);
          ru.ufoGroup.rotation.z = Math.sin(ru.t * 2.6) * 0.06;
          ru.ufoGroup.rotation.y += dt * 1.1;
          if (ru.t >= 4.80) {
            ru.phase = "out";
            ru.t = 0;
          }
        } else if (ru.phase === "out") {
          ru.t += dt;
          const p = Math.min(1, ru.t / 2.80);
          const easeIn = p * p;
          ru.ufoGroup.position.set(
            ru.dropX + ru.dir * easeIn * 22 + Math.sin(ru.t * 5.0) * 1.2 * (1 - p),
            6.8 + easeIn * 26,
            ru.dropZ
          );
          ru.ufoGroup.rotation.z = -ru.dir * 0.24 * Math.min(1, p * 2.5) + Math.sin(ru.t * 5.4) * 0.1 * (1 - p);
          ru.ufoGroup.rotation.y += dt * 2.4;
          if (p >= 1) disposeRescueUfo();
        }
        if (playerTrainRescueUfo) {
          if (activeWorldView !== "plaza") {
            ru.ufoWrapEl.style.opacity = "0";
          } else {
            projVec.set(ru.ufoGroup.position.x, ru.ufoGroup.position.y + 2.35, ru.ufoGroup.position.z);
            projVec.project(camera);
            if (projVec.z <= 1) {
              const padX = Math.min(180, stageW * 0.28);
              const ux = Math.max(padX, Math.min(stageW - padX, Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5));
              const uy = Math.max(92, Math.min(stageH - 80, Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5));
              ru.ufoWrapEl.style.opacity = "";
              ru.ufoWrapEl.style.transform = `translate3d(${ux}px, ${uy}px, 0) translate(-50%, calc(-100% - 14px))`;
            } else {
              ru.ufoWrapEl.style.opacity = "0";
            }
          }
        }
      }

      // Project visible residents to crisp GPU-composited DOM nameplates (zero layout reflow, skip redundant style writes!)
      const inTheater = Boolean(godzillaEvent || theaterEvent || principalEvent);
      const myDollRef = isGameMode ? (dolls.find((dd) => dd.item?.isMe) || dolls[0] || null) : null;
      const peerRevealDistSq = 7.5 * 7.5;
      for (let i = 0; i < dolls.length; i++) {
        const d = dolls[i];
        if (d._lastTheater !== inTheater) {
          d.wrapEl.classList.toggle("is-theater-mode", inTheater);
          d._lastTheater = inTheater;
        }
        let nearPeer = true;
        if (isGameMode && myDollRef && d !== myDollRef && !d.item?.isMe) {
          const dx = d.root.position.x - myDollRef.root.position.x;
          const dz = d.root.position.z - myDollRef.root.position.z;
          nearPeer = (dx * dx + dz * dz) <= peerRevealDistSq || i === activeFocus || d.bubbleTimer > 0;
        }
        if (alienVisit || hideDolls || !d.root.visible || !nearPeer || (inTheater && d.bubbleTimer <= 0) || (activeWorldView !== "plaza" && i !== myIndex)) {
          if (d._lastVis !== false) { d.wrapEl.style.opacity = "0"; d.wrapEl.style.pointerEvents = "none"; d._lastVis = false; }
          continue;
        }
        const effScale = d.dollScale ? (d.root.scale.x / d.dollScale) : 1;
        projVec.set(d.root.position.x, d.root.position.y + (d.bodyPivot.position.y + d.headWorldOffset) * effScale, d.root.position.z);
        projVec.project(camera);
        if (projVec.z > 1 || projVec.x < -1.15 || projVec.x > 1.15 || projVec.y < -1.15 || projVec.y > 1.15) {
          if (d._lastVis !== false) { d.wrapEl.style.opacity = "0"; d.wrapEl.style.pointerEvents = "none"; d._lastVis = false; }
          continue;
        }
        const padX = inTheater ? Math.min(150, stageW * 0.24) : 0;
        const rawSx = Math.round((projVec.x * 0.5 + 0.5) * stageW * 2) * 0.5;
        const rawSy = Math.round((-projVec.y * 0.5 + 0.5) * stageH * 2) * 0.5;
        let sx = inTheater ? Math.max(padX, Math.min(stageW - padX, rawSx)) : rawSx;
        let sy = inTheater ? Math.max(76, Math.min(stageH - 60, rawSy)) : rawSy;
        if (inTheater) {
          const bLen = d.bubbleEl?.textContent?.length || 8;
          const bw = Math.min(230, Math.max(110, bLen * 13 + 32));
          const bh = bLen > 14 ? 64 : 46;
          const placed = placeNearTarget(sx, sy, bw, bh, Math.max(76, padX), stageW - Math.max(76, padX), 28);
          sx = placed.x; sy = placed.y;
        }
        const hasBubble = d.bubbleTimer > 0 ? 400 : 0;
        const zDepth = Math.round((1 - projVec.z) * 1000) + hasBubble + (i === activeFocus ? 500 : (i === 0 ? 220 : 0));
        if (d._lastVis !== true) { d.wrapEl.style.opacity = ""; d.wrapEl.style.pointerEvents = ""; d._lastVis = true; }
        if (d._lastSx !== sx || d._lastSy !== sy) {
          d.wrapEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
          d._lastSx = sx; d._lastSy = sy;
        }
        if (d._lastZ !== zDepth) { d.wrapEl.style.zIndex = String(zDepth); d._lastZ = zDepth; }
      }
    };

    // Pre-compile WebGL shaders and warm-render 1 crisp frame before returning so tab switches have zero compile hitch!
    updateCamera();
    try { renderer.compile(scene, camera); } catch {}
    renderer.shadowMap.needsUpdate = true;
    if (autoSmoothMode || !post) {
      renderer.render(scene, camera);
    } else {
      post.focus.copy(focusPoint);
      post.render(0);
    }
    if (canRunLoop()) rafId = requestAnimationFrame(tick);

    const wake = () => {
      isVisible = stageEl.offsetParent !== null && !document.hidden;
      resize();
      resumeLoop();
    };

    const dispose = () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      if (roRaf) { cancelAnimationFrame(roRaf); roRaf = 0; }
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      document.removeEventListener("visibilitychange", onDocVisChange);
      stageEl.removeEventListener("wheel", onWheel);
      blockRoot.removeEventListener("contextmenu", onContextMenu, true);
      stageEl.removeEventListener("contextmenu", onContextMenu, true);
      stageEl.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      if (stageEl) stageEl.removeEventListener("mouseleave", onStageMouseLeave);
      hideDistrictHoverTip();
      window.removeEventListener("mouseup", onMouseUp);
      stageEl.removeEventListener("touchstart", onTouchStart);
      stageEl.removeEventListener("touchmove", onTouchMove);
      stageEl.removeEventListener("touchend", onTouchEnd);
      stageEl.removeEventListener("mouseleave", onStageLeave);
      if (summonBtn) summonBtn.removeEventListener("click", onSummonBtnClick);
      if (wardBtn) wardBtn.removeEventListener("click", onWardBtnClick);
      if (findMeBtn) findMeBtn.removeEventListener("click", onFindMeClick);
      if (wardrobeBtn) wardrobeBtn.removeEventListener("click", onWardrobeClick);
      if (hidePopoverTimer) { clearTimeout(hidePopoverTimer); hidePopoverTimer = 0; }
      if (timePopoverEl && isPlazaAdmin) {
        timePopoverEl.removeEventListener("mouseenter", showTimePopover);
        timePopoverEl.removeEventListener("mouseleave", hideTimePopover);
        timePopoverEl.removeEventListener("mousedown", onTimePopoverMouseDown);
        timePopoverEl.removeEventListener("click", onTimePopoverClick);
      }
      if (timeBtn) {
        timeBtn.removeEventListener("click", onTimeClick);
        timeBtn.removeEventListener("mouseenter", showTimePopover);
        timeBtn.removeEventListener("focus", showTimePopover);
        timeBtn.removeEventListener("mouseleave", hideTimePopover);
        timeBtn.removeEventListener("blur", hideTimePopover);
      }
      if (timePopoverEl?.parentNode) timePopoverEl.parentNode.removeChild(timePopoverEl);
      cleanupPrincipalPatrol();
      cleanupGodzilla();
      cleanupTheater();
      disposeGuideUfo();
      if (nightCanvas?.parentNode) nightCanvas.parentNode.removeChild(nightCanvas);
      mGagUiL.wrap.remove();
      mGagUiR.wrap.remove();
      document.removeEventListener("click", onDocClick);
      window.removeEventListener("keydown", onEditorKeyDown);
      cleanupAlienVisit();
      if (district3d) {
        const myDollRef = myIndex >= 0 ? dolls[myIndex] : null;
        if (myDollRef?.root && myDollRef.root.parent === district3d.districtStage) {
          world.add(myDollRef.root);
        }
        district3d.dispose();
      }
      if (post) post.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
    };

    const getDollLiveStatus = (idx) => {
      const d = dolls[idx];
      if (!d) return null;
      if (d.state === "ward_cuddle") return d.cuddleRole === "parent" ? "💕 正在向家長撒嬌充電中！" : "💕 正在向老師撒嬌討拍拍！";
      if (d.state === "ward_run") return d.cuddleRole === "parent" ? "💨 飛奔去找爸媽撒嬌！" : "💨 飛奔去找老師報到！";
      return d.isSlacking ? `💤 ${d.occ.name}（正在偷懶摸魚中！）` : d.currentJobText;
    };

    const getPlayerPos = () => {
      const d = dolls[myIndex];
      if (!d) return null;
      return { x: d.root.position.x, y: d.root.position.y, z: d.root.position.z };
    };
    const getZoneBounds = () => ZONE_BOUNDS;
    const findNearestZone = (maxDist = 4.6) => {
      const d = dolls[myIndex];
      if (!d) return null;
      const px = d.root.position.x;
      const pz = d.root.position.z;
      let best = null;
      for (const [key, b] of Object.entries(ZONE_BOUNDS)) {
        // Skip wide lane/background zones for strict building door proximity
        if (key === "southlane" || key === "forest" || key === "eastforest" || key === "bridge") continue;
        // Distance to actual zone box edge (0 when standing directly inside the building plaza)
        const dx = Math.max(0, Math.abs(px - b.cx) - b.rx * 0.52);
        const dz = Math.max(0, Math.abs(pz - b.cz) - b.rz * 0.52);
        const effDist = Math.hypot(dx, dz);
        const dist = Math.hypot(px - b.cx, pz - b.cz);
        if (effDist <= maxDist && (!best || effDist < best.effDist || (effDist === best.effDist && dist < best.dist))) {
          best = { key, dist, effDist, bounds: b };
        }
      }
      return best;
    };
    const teleportPlayerToPos = (x, z) => {
      const d = dolls[myIndex];
      if (!d) return false;
      cancelPlayerTrainLaunch(d);
      const spot = findClearNear(x, z, 8) || new THREE.Vector3(x, 0, z);
      d.root.position.set(spot.x, bridgeHeightAt(spot.x, spot.z), spot.z);
      targetFocus.set(
        Math.max(-44, Math.min(44, spot.x)),
        3.2 + d.root.position.y * 0.5,
        Math.max(-32, Math.min(20, spot.z - 1.2))
      );
      d.hopBoost = 0.6;
      wake();
      return true;
    };
    const teleportPlayerToZone = (zoneKey) => {
      const d = dolls[myIndex];
      const b = ZONE_BOUNDS[zoneKey];
      if (!d || !b) return false;
      cancelPlayerTrainLaunch(d);
      if (zoneKey === "dais" || (d.item?.isChampion && zoneKey === "plaza")) {
        d.root.position.set(0, 1.0, -5.2);
        d.target = new THREE.Vector3(0, 1.0, -5.2);
        targetFocus.set(0, 4.0, -5.6);
        d.hopBoost = 0.6;
        wake();
        return true;
      }
      const spot = findClearNear(b.cx, b.cz, 10) || new THREE.Vector3(b.cx, 0, b.cz);
      d.root.position.set(spot.x, bridgeHeightAt(spot.x, spot.z), spot.z);
      targetFocus.set(
        Math.max(-44, Math.min(44, spot.x)),
        3.2 + d.root.position.y * 0.5,
        Math.max(-32, Math.min(20, spot.z - 1.2))
      );
      d.hopBoost = 0.6;
      wake();
      return true;
    };
    const setPlayerSpeech = (text, duration = 3.2) => {
      const d = dolls[myIndex];
      if (!d || !d.bubbleEl) return;
      d.bubbleEl.textContent = String(text || "");
      d.bubbleEl.classList.remove("hidden");
      d.bubbleTimer = duration;
    };
    const setNpcSpeechByZone = (zoneKey, text, duration = 4.2) => {
      const target = dolls.find((dd, idx) => idx !== myIndex && dd.occ?.zones?.includes(zoneKey)) || dolls.find((_, idx) => idx !== myIndex);
      if (!target || !target.bubbleEl) return false;
      target.bubbleEl.textContent = String(text || "");
      target.bubbleEl.classList.remove("hidden");
      target.bubbleTimer = duration;
      return true;
    };
    const triggerPlayerEmote = (emoteType = "cheer_jump", duration = 1.4) => {
      const d = dolls[myIndex];
      if (!d) return;
      d.emoteType = emoteType;
      d.emoteTimer = duration;
      wake();
    };
    const projectWorldToScreen = (x, y, z) => {
      const v = new THREE.Vector3(x, y, z);
      v.project(camera);
      if (v.z > 1) return { visible: false, x: -999, y: -999 };
      return {
        visible: true,
        x: (v.x * 0.5 + 0.5) * stageW,
        y: (-v.y * 0.5 + 0.5) * stageH,
      };
    };

    const removeRandomUserProp = () => {
      if (!sceneEdits || !Array.isArray(sceneEdits.added) || sceneEdits.added.length === 0) return null;
      // Never let Godzilla destroy adminOnly default buildings (cafe / teahouse)!
      const userIndices = [];
      for (let i = 0; i < sceneEdits.added.length; i++) {
        if (sceneEdits.added[i] && !sceneEdits.added[i].adminOnly) userIndices.push(i);
      }
      if (userIndices.length === 0) return null;
      const idx = userIndices[Math.floor(Math.random() * userIndices.length)];
      const item = sceneEdits.added[idx];
      const rec = editableProps.get(item.id);
      if (rec) {
        world.remove(rec.group);
        for (let i = propPickables.length - 1; i >= 0; i--) {
          if (propPickables[i].userData.propId === item.id) propPickables.splice(i, 1);
        }
        if (rec.obstacle) {
          const oi = OBSTACLES.indexOf(rec.obstacle);
          if (oi >= 0) OBSTACLES.splice(oi, 1);
        }
        editableProps.delete(item.id);
      }
      sceneEdits.added.splice(idx, 1);
      saveSceneEdits();
      return item;
    };

    // Drive the 5 REAL original papercraft farmland beds (buildFarmland3D) with TRUE 3D 4-stage crops!
    if (isGameMode) {
      const GROW_SEC_MAP = { wheat_seed: 60, corn_seed: 90, berry_seed: 120 };
      const seedGeo = new THREE.SphereGeometry(0.14, 7, 6);
      const sproutStemGeo = new THREE.CylinderGeometry(0.04, 0.055, 0.34, 6);
      const sproutLeafGeo = new THREE.SphereGeometry(0.14, 7, 5);
      const stalkGeo = new THREE.CylinderGeometry(0.055, 0.09, 0.92, 6);
      const bladeGeo = new THREE.BoxGeometry(0.12, 0.04, 0.56);
      const wheatHeadGeo = new THREE.CapsuleGeometry(0.11, 0.34, 4, 7);
      const wheatAwnsGeo = new THREE.ConeGeometry(0.07, 0.24, 5);
      const cornCobGeo = new THREE.CapsuleGeometry(0.15, 0.34, 5, 8);
      const cornHuskGeo = new THREE.ConeGeometry(0.16, 0.42, 6);
      const cornTasselGeo = new THREE.ConeGeometry(0.09, 0.28, 5);
      const berryBushGeo = new THREE.DodecahedronGeometry(0.38, 1);
      const berryFruitGeo = new THREE.ConeGeometry(0.14, 0.26, 7);
      const berryCapGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.05, 6);
      const blossomGeo = new THREE.SphereGeometry(0.075, 6, 5);

      const seedMat = smMat("#d4b483", 0.22);
      const sproutMat = smMat("#7bc75d", 0.18);
      const greenStalkMat = smMat("#55913e", 0.2);
      const cornLeafMat = smMat("#4a8a36", 0.2);
      const cornHuskMat = smMat("#9bc970", 0.18);
      const cornMat = smMat("#ffd13b", 0.14);
      const cornTasselMat = smMat("#d49c3d", 0.22);
      const wheatGreenMat = smMat("#7ca84c", 0.2);
      const wheatMatA = smMat("#f0c64f", 0.16);
      const wheatMatB = smMat("#d9a432", 0.16);
      const berryLeafMat = smMat("#3e7d3c", 0.24);
      const berryMat = smMat("#e3384c", 0.14);
      const blossomMat = smMat("#fff8ee", 0.12);

      var setFarmPlotsVisual = (plots = [], unlocked = 0) => {
        const now = Date.now();
        const unlockedArr = (unlocked && typeof unlocked === "object")
          ? Array.from({ length: 5 }, (_, idx) => Boolean(Array.isArray(unlocked) ? unlocked[idx] : (unlocked[idx] ?? unlocked[String(idx)])))
          : Array.from({ length: 5 }, (_, idx) => idx < Math.max(0, Math.min(5, Number(unlocked) || 0)));
        for (let i = 0; i < Math.min(5, originalFarmlands.length); i++) {
          const fm = originalFarmlands[i];
          const isUnlocked = Boolean(unlockedArr[i]);
          const slot = (plots && typeof plots === "object")
            ? (Array.isArray(plots) ? plots[i] : (plots[i] ?? plots[String(i)]))
            : null;
          let stage = -1; // -1 locked, 0 empty soil, 1 seed, 2 sprout, 3 growing, 4 ripe
          let cropId = "";
          if (isUnlocked) {
            if (!slot) stage = 0;
            else {
              cropId = slot.cropId || "wheat_crop";
              const bonusPct = Math.max(0, Number(slot.bonusPct || 0));
              const pct = Math.min(100, Math.round(bonusPct));
              stage = pct >= 100 ? 4 : pct >= 65 ? 3 : pct >= 30 ? 2 : 1;
            }
          }
          const key = `${stage}:${cropId}`;
          if (fm.lastKey === key) continue;
          fm.lastKey = key;
          const bedHex = isUnlocked ? 0x5c3f24 : 0x9c8b68;
          const ridgeHex = isUnlocked ? 0x734e2a : 0xb8a885;
          if (fm.bedBase?.material) fm.bedBase.material.color.setHex(bedHex);
          fm.ridgeMeshes.forEach((r) => { r.material.color.setHex(ridgeHex); });
          while (fm.cropsGroup.children.length) fm.cropsGroup.remove(fm.cropsGroup.children[0]);
          fm.spots.forEach(([cx, rz], sIdx) => {
            const jitter = ((sIdx * 37) % 100) / 100 - 0.5;
            if (stage === 1) {
              // True 3D planted seeds along the tilled ridge
              const m = new THREE.Mesh(seedGeo, seedMat);
              m.scale.set(1.15, 0.72, 0.9);
              m.position.set(cx, 0.34, rz);
              m.castShadow = true;
              fm.cropsGroup.add(m);
            } else if (stage === 2) {
              // True 3D curved two-leaf sprout
              const g = new THREE.Group();
              g.position.set(cx, 0.32, rz);
              g.rotation.y = jitter * 1.4;
              const stem = new THREE.Mesh(sproutStemGeo, sproutMat);
              stem.position.y = 0.16;
              const l1 = new THREE.Mesh(sproutLeafGeo, sproutMat);
              l1.scale.set(1.3, 0.38, 0.75); l1.position.set(-0.14, 0.32, 0); l1.rotation.z = 0.48;
              const l2 = new THREE.Mesh(sproutLeafGeo, sproutMat);
              l2.scale.set(1.3, 0.38, 0.75); l2.position.set(0.14, 0.32, 0); l2.rotation.z = -0.48;
              g.add(stem, l1, l2);
              g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
              fm.cropsGroup.add(g);
            } else if (stage === 3) {
              // True 3D crop-specific mid-growth stage!
              const g = new THREE.Group();
              g.position.set(cx, 0.28, rz);
              g.rotation.y = jitter * 1.2;
              if (cropId === "corn_crop") {
                const st = new THREE.Mesh(stalkGeo, greenStalkMat);
                st.scale.set(1.0, 0.85, 1.0); st.position.y = 0.42;
                const b1 = new THREE.Mesh(bladeGeo, cornLeafMat);
                b1.position.set(-0.14, 0.48, 0.18); b1.rotation.set(0.35, -0.5, 0.25);
                const b2 = new THREE.Mesh(bladeGeo, cornLeafMat);
                b2.position.set(0.16, 0.62, -0.16); b2.rotation.set(-0.32, 0.6, -0.25);
                g.add(st, b1, b2);
              } else if (cropId === "berry_crop") {
                const bush = new THREE.Mesh(berryBushGeo, berryLeafMat);
                bush.scale.set(1.08, 0.68, 1.08); bush.position.y = 0.28;
                const fl1 = new THREE.Mesh(blossomGeo, blossomMat);
                fl1.position.set(-0.18, 0.5, 0.12);
                const fl2 = new THREE.Mesh(blossomGeo, blossomMat);
                fl2.position.set(0.2, 0.48, -0.1);
                g.add(bush, fl1, fl2);
              } else {
                for (let k = -1; k <= 1; k++) {
                  const st = new THREE.Mesh(stalkGeo, wheatGreenMat);
                  st.scale.set(0.65, 0.78, 0.65);
                  st.position.set(k * 0.12, 0.36, Math.abs(k) * 0.05);
                  st.rotation.z = k * -0.18;
                  g.add(st);
                }
              }
              g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
              fm.cropsGroup.add(g);
            } else if (stage === 4) {
              // True 3D RIPE harvestable crops!
              const tuft = new THREE.Group();
              tuft.position.set(cx, 0.28, rz);
              tuft.rotation.y = jitter * 1.1;
              if (cropId === "corn_crop") {
                const st = new THREE.Mesh(stalkGeo, greenStalkMat);
                st.scale.set(1.25, 1.48, 1.25); st.position.y = 0.68;
                const b1 = new THREE.Mesh(bladeGeo, cornLeafMat);
                b1.scale.set(1.2, 1, 1.3); b1.position.set(-0.22, 0.56, 0.2); b1.rotation.set(0.45, -0.6, 0.3);
                const b2 = new THREE.Mesh(bladeGeo, cornLeafMat);
                b2.scale.set(1.2, 1, 1.3); b2.position.set(0.24, 0.88, -0.18); b2.rotation.set(-0.4, 0.55, -0.25);
                const cob = new THREE.Mesh(cornCobGeo, cornMat);
                cob.position.set(0.18, 0.82, 0.1); cob.rotation.z = -0.28;
                const husk = new THREE.Mesh(cornHuskGeo, cornHuskMat);
                husk.position.set(0.14, 0.64, 0.1); husk.rotation.set(Math.PI, 0, 0.28);
                const tassel = new THREE.Mesh(cornTasselGeo, cornTasselMat);
                tassel.position.y = 1.46;
                tuft.add(st, b1, b2, cob, husk, tassel);
              } else if (cropId === "berry_crop") {
                const bush = new THREE.Mesh(berryBushGeo, berryLeafMat);
                bush.scale.set(1.22, 0.78, 1.22); bush.position.y = 0.32;
                tuft.add(bush);
                [[-0.22, 0.44, 0.2], [0.24, 0.42, 0.18], [0.0, 0.52, -0.24], [-0.08, 0.56, 0.04]].forEach(([bx, by, bz], bi) => {
                  const fruit = new THREE.Mesh(berryFruitGeo, berryMat);
                  fruit.position.set(bx, by, bz);
                  fruit.rotation.set(Math.PI + (bi % 2 ? 0.25 : -0.2), 0, (bi - 1.5) * 0.18);
                  const cap = new THREE.Mesh(berryCapGeo, berryLeafMat);
                  cap.position.set(bx, by + 0.12, bz);
                  tuft.add(fruit, cap);
                });
                const fl = new THREE.Mesh(blossomGeo, blossomMat);
                fl.position.set(0.28, 0.56, -0.1);
                tuft.add(fl);
              } else {
                // Golden Wheat sheaf (3 stalks + plump golden capsules + awns)
                [[-0.18, -0.04, 0.2], [0.0, 0.04, -0.02], [0.18, -0.02, -0.22]].forEach(([wx, wz, rzAng], wi) => {
                  const st = new THREE.Mesh(stalkGeo, wheatMatB);
                  st.scale.set(0.68, 1.0, 0.68);
                  st.position.set(wx * 0.5, 0.44, wz);
                  st.rotation.z = rzAng;
                  const hd = new THREE.Mesh(wheatHeadGeo, wi === 1 ? wheatMatA : wheatMatB);
                  hd.position.set(wx * 1.15, 0.96, wz);
                  hd.rotation.z = rzAng * 1.15;
                  const tip = new THREE.Mesh(wheatAwnsGeo, wheatMatA);
                  tip.position.set(wx * 1.35, 1.24, wz);
                  tip.rotation.z = rzAng * 1.2;
                  tuft.add(st, hd, tip);
                });
              }
              tuft.traverse((o) => { if (o.isMesh) o.castShadow = true; });
              fm.cropsGroup.add(tuft);
            }
          });
        }
        shadowForceDirty = true;
        wake();
      };
      // Initialize all 5 original farm beds cleanly according to player progress!
      setFarmPlotsVisual([], 0);
    } else {
      var setFarmPlotsVisual = () => {};
    }

    const setGameCameraFollow = (follow) => { gameCameraFollow = Boolean(follow); };
    const setTourMode = (on) => {
      const next = Boolean(on);
      if (next === tourMode) return;
      if (next) {
        savedTourDist = targetDist;
        tourMode = true;
      } else {
        tourMode = false;
        targetDist = savedTourDist || DEFAULT_DIST;
        const d = dolls[myIndex];
        if (d && gameCameraFollow) {
          targetFocus.set(
            Math.max(-54, Math.min(54, d.root.position.x)),
            3.2 + d.root.position.y * 0.5,
            Math.max(-40, Math.min(34, d.root.position.z - 1.2))
          );
        }
      }
      wake();
    };
    const skipGodzillaToTyping = () => {
      if (!godzillaEvent) return;
      const gv = godzillaEvent;
      if (gv.phase === "act5_typing_wait" || gv.phase === "act6_retreat") return;
      const gz = gv.gzMesh;
      const ch = gv.champ;
      gz.visible = true;
      gz.position.set(-10.5, 0, 3.2);
      gz.rotation.z = 0;
      gz.scale.x = Math.abs(gz.scale.x || 1.65);
      ch.root.position.set(7.5, 0, 3.2);
      ch.root.scale.setScalar(gv.champOrigScale * 2.2);
      ch.bodyPivot.position.y = 0;
      ch.bodyPivot.rotation.z = 0;
      gv.whipMesh.visible = true;
      attachWhipToChampionHand(gv, -0.16, -0.56, 1.0, false);
      gv.gzFlags.npc = false;
      gv.gzFlags.aura = false;
      if (trainState === "evac_in" || trainState === "evac_wait") {
        trainDir = -1; trainX = 68; trainGroup.rotation.y = Math.PI; trainGroup.position.z = -32.15; trainState = "run"; stoppedThisPass = false;
      }
      gv.evacStates.forEach((st) => {
        if (st.useTrain) { st.boarded = true; st.doll.root.visible = false; }
        else { st.doll.root.position.copy(st.evacTarget); st.doll.bodyPivot.position.y = -0.35; st.boarded = true; }
      });
      gv.phase = "act5_typing_wait";
      gv.t = 0;
      gv.duelStep = 0;
      gv.gzMsgEl.textContent = pickGzLine("standoff", GODZILLA_STANDOFF_LINES);
      gv.gzWrapEl.style.display = "";
      gv.gzWrapEl.style.opacity = "";
      setTheaterCam(-1.0, 3.6, 3.2, 72);
      if (typeof opts.onGodzillaTheaterState === "function") {
        try { opts.onGodzillaTheaterState("typing"); } catch {}
      }
      if (isGameMode && typeof opts.onGodzillaStart === "function") {
        try { opts.onGodzillaStart(); } catch {}
      }
      wake();
    };
    const resolveGodzilla = (defeated) => {
      if (!godzillaEvent) return;
      const gv = godzillaEvent;
      const ch = gv.champ;
      gv.phase = "act6_retreat";
      gv.t = 0;
      gv.duelStep = 0;
      gv.whipMesh.visible = false;
      gv.gzFlags.aura = false;
      if (ch?.bodyPivot) ch.bodyPivot.rotation.z = 0;
      if (ch?.leftArm) ch.leftArm.rotation.set(0, 0, 0);
      gv.propSnapshots.forEach((snap, rec) => { rec.group.position.x = snap.px; rec.group.rotation.z = 0; });
      if (defeated) {
        gv.scaleDrop.visible = true;
        gv.scaleDrop.position.set(-8.5, 0.2, 3.5);
        gv.gzMsgEl.textContent = pickGzLine("defeated", GODZILLA_DEFEATED_LINES);
        playPaperSfx("coin");
      } else {
        gv.gzMsgEl.textContent = pickGzLine("winGz", GODZILLA_WIN_GZ_LINES);
        playPaperSfx("alert");
      }
      if (typeof opts.onGodzillaTheaterState === "function") {
        try { opts.onGodzillaTheaterState("retreat"); } catch {}
      }
      gv.gzWrapEl.style.display = "";
      trainDir = -1; trainX = 68; trainGroup.rotation.y = Math.PI; trainGroup.position.z = -32.15; trainState = "run"; stoppedThisPass = false;
      gv.evacStates.forEach((st) => {
        st.doll.root.visible = true;
        st.doll.bodyPivot.position.y = 0;
        if (st.useTrain) st.doll.root.position.set(10.0, 0, -27.2);
      });
      setTheaterCam(0, 2.4, 2.0, DEFAULT_DIST);
      wake();
    };
    const setTourCamera = (x, y, z, dist = null) => {
      targetFocus.set(Number(x) || 0, Number(y) || 2.8, Number(z) || 0);
      if (dist !== null) targetDist = Math.max(MIN_DIST, Math.min(MAX_DIST, Number(dist)));
      wake();
    };
    const getPropCatalogList = () => Object.entries(PROP_CATALOG).map(([type, d]) => ({ type, cat: d.cat, label: d.label }));
    const buyAndPlacePropNearPlayer = (type) => {
      const d = dolls[myIndex];
      const pos = d ? { x: d.root.position.x + (Math.random() > 0.5 ? 2.6 : -2.6), z: d.root.position.z + 2.2 } : null;
      return Boolean(addPropFromCatalog(type, pos));
    };

    const getPerfMode = () => perfTier;
    const getRenderFps = () => measuredRenderFps;
    const getRenderStats = () => ({
      calls: (post && customPostEnabled !== false && post.sceneCalls) ? post.sceneCalls : (renderer.info?.render?.calls || 0),
      tris: (post && customPostEnabled !== false && post.sceneTris) ? post.sceneTris : (renderer.info?.render?.triangles || 0),
      geos: renderer.info?.memory?.geometries || 0,
      texs: renderer.info?.memory?.textures || 0,
      dpr: Number(renderer.getPixelRatio().toFixed(2)),
    });
    const getCurrentPerfConfig = () => ({
      dpr: (customPerfCfg && Number.isFinite(Number(customPerfCfg.dpr))) ? Number(customPerfCfg.dpr) : Number(renderer.getPixelRatio().toFixed(2)),
      shadows: (customPerfCfg && typeof customPerfCfg.shadows === "boolean") ? customPerfCfg.shadows : Boolean(renderer.shadowMap.enabled),
      shadowStep: customShadowStep || (perfTier === "high" ? 30 : 90),
      postEnabled: customPostEnabled !== null ? customPostEnabled : (!autoSmoothMode && Boolean(post)),
      exposure: Number(customExposure.toFixed(2)),
      ao: (customPerfCfg && Number.isFinite(Number(customPerfCfg.ao))) ? Number(customPerfCfg.ao) : (post ? Number(post.o.ao || 0) : 0),
      maxBlur: (customPerfCfg && Number.isFinite(Number(customPerfCfg.maxBlur))) ? Number(customPerfCfg.maxBlur) : (post ? Number(post.o.maxBlur || 0) : 0),
      edgeLine: (customPerfCfg && Number.isFinite(Number(customPerfCfg.edgeLine))) ? Number(customPerfCfg.edgeLine) : (post ? Number(post.o.edgeLine || 0) : 0.42),
      sharpen: (customPerfCfg && Number.isFinite(Number(customPerfCfg.sharpen))) ? Number(customPerfCfg.sharpen) : (post ? Number(post.o.sharpen || 0) : 0.18),
      taps: (customPerfCfg && Number.isFinite(Number(customPerfCfg.taps))) ? Number(customPerfCfg.taps) : (post ? Number(post.o.taps || 3) : 3),
      anisotropy: customAniso,
      defaultDist: Math.round(targetDist || DEFAULT_DIST),
      cardPerfMode: customPerfCfg && typeof customPerfCfg.cardPerfMode === "boolean" ? customPerfCfg.cardPerfMode : (perfTier !== "high"),
      mapSize: (customPerfCfg && Number(customPerfCfg.mapSize)) || (perfTier === "high" ? 2048 : 512),
      samples: (customPerfCfg && Number.isFinite(Number(customPerfCfg.samples))) ? Number(customPerfCfg.samples) : (post ? Number(post.o.samples || 0) : 0),
    });
    const applyCustomPerfConfig = (cfg = {}) => {
      customPerfCfg = { ...(customPerfCfg || {}), ...cfg };
      let lookDirty = false;
      if (Number.isFinite(Number(cfg.dpr))) {
        const d = Math.max(0.4, Math.min(2.0, Number(cfg.dpr)));
        // Only resize framebuffer / HalfFloat render targets when DPR actually changed!
        if (Math.abs(renderer.getPixelRatio() - d) > 0.005) {
          renderer.setPixelRatio(d);
          renderer.setSize(stageW, stageH, false);
          post?.resize?.(stageW, stageH);
        }
      }
      if (typeof cfg.shadows === "boolean" && renderer.shadowMap.enabled !== cfg.shadows) {
        renderer.shadowMap.enabled = cfg.shadows;
        lights.key.castShadow = cfg.shadows;
        shadowForceDirty = true;
      }
      if (Number.isFinite(Number(cfg.shadowStep))) {
        customShadowStep = Math.max(5, Math.min(300, Number(cfg.shadowStep)));
      }
      if (typeof cfg.postEnabled === "boolean" && customPostEnabled !== cfg.postEnabled) {
        customPostEnabled = cfg.postEnabled;
        lookDirty = true;
      }
      if (Number.isFinite(Number(cfg.exposure))) {
        const nextExp = Math.max(0.4, Math.min(1.6, Number(cfg.exposure)));
        if (Math.abs(customExposure - nextExp) > 0.001) {
          customExposure = nextExp;
          lookDirty = true;
        }
      }
      if (lookDirty) {
        applySmoothLook();
        rebuildDollMaterialsForMode(Boolean(post && customPostEnabled !== false && !autoSmoothMode));
      }
      if (post && post.o) {
        let postDirty = false;
        const setOpt = (k, v) => {
          if (post.o[k] !== v) { post.o[k] = v; postDirty = true; }
        };
        if (Number.isFinite(Number(cfg.exposure))) setOpt("exposure", Math.max(0.4, Math.min(1.6, Number(cfg.exposure))));
        if (Number.isFinite(Number(cfg.ao))) setOpt("ao", Number(cfg.ao));
        if (Number.isFinite(Number(cfg.maxBlur))) setOpt("maxBlur", Number(cfg.maxBlur));
        if (Number.isFinite(Number(cfg.edgeLine))) setOpt("edgeLine", Number(cfg.edgeLine));
        if (Number.isFinite(Number(cfg.sharpen))) setOpt("sharpen", Number(cfg.sharpen));
        if (Number.isFinite(Number(cfg.taps))) setOpt("taps", Number(cfg.taps));
        if (postDirty) post.apply?.();
      }
      if (Number.isFinite(Number(cfg.defaultDist))) {
        targetDist = Math.max(32, Math.min(96, Number(cfg.defaultDist)));
      }
      if (Number.isFinite(Number(cfg.anisotropy))) {
        const nextAniso = Math.max(1, Math.min(maxHwAniso, Number(cfg.anisotropy)));
        // Only traverse scene & re-upload textures when anisotropy actually changed!
        if (nextAniso !== customAniso) {
          customAniso = nextAniso;
          sharedCache.maxAniso = customAniso;
          if (paper?.map) { paper.map.anisotropy = customAniso; paper.map.needsUpdate = true; }
          if (paper?.normalMap) { paper.normalMap.anisotropy = customAniso; paper.normalMap.needsUpdate = true; }
          const seen = new Set();
          const upd = (tex) => {
            if (tex && tex.isTexture && !seen.has(tex)) {
              seen.add(tex);
              tex.anisotropy = customAniso;
              tex.needsUpdate = true;
            }
          };
          scene.traverse((obj) => {
            const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
            for (const m of mats) {
              if (!m) continue;
              upd(m.map); upd(m.normalMap); upd(m.roughnessMap); upd(m.bumpMap); upd(m.emissiveMap);
            }
          });
        }
      }
      wake();
    };

    const setWorldView = (viewId = "plaza", snapshot = null) => {
      if (!district3d) return false;
      const nextView = viewId || "plaza";
      if (nextView !== "plaza" && !snapshot) return false;
      const prevView = activeWorldView;
      const myDoll = myIndex >= 0 ? dolls[myIndex] : null;
      if (nextView !== "plaza") {
        if (editMode) setEditorDockVisible(false);
        if (myDoll && playerTrainLaunch) cancelPlayerTrainLaunch(myDoll);
        dismissRally(true);
        dismissWardRally(true);
        cleanupAlienVisit();
        if (theaterEvent) cleanupTheater();
        if (godzillaEvent) cleanupGodzilla(true);
        if (principalEvent) cleanupPrincipalPatrol(true);
        hideMountainBubbles();
      }
      if (prevView === "plaza" && nextView !== "plaza" && myDoll) {
        savedPlazaPlayerPos = { x: myDoll.root.position.x, y: myDoll.root.position.y, z: myDoll.root.position.z };
      }
      hideDistrictHoverTip();
      activeWorldView = nextView;
      const res = district3d.setActiveView(nextView, snapshot);
      if (res.inDistrict) {
        world.visible = false;
        if (myDoll?.root && myDoll.root.parent !== district3d.districtStage) {
          district3d.districtStage.add(myDoll.root);
        }
        if (myDoll) {
          myDoll.root.position.set(0, 0, 34.5);
          myDoll.facing = 0;
          myDoll.root.rotation.y = 0;
        }
        districtSkyOverride = res.skyHex;
        targetFocus.set(0, 1.0, 2.0);
        focusPoint.set(0, 1.0, 2.0);
        targetDist = isMobile ? 114 : 92;
        gameCameraFollow = false;
      } else {
        if (myDoll?.root && myDoll.root.parent !== world) {
          world.add(myDoll.root);
        }
        if (myDoll && savedPlazaPlayerPos) {
          myDoll.root.position.set(savedPlazaPlayerPos.x, savedPlazaPlayerPos.y, savedPlazaPlayerPos.z);
        }
        world.visible = true;
        districtSkyOverride = null;
        if (myDoll) {
          targetFocus.set(myDoll.root.position.x, myDoll.root.position.y + 1.2, myDoll.root.position.z);
          focusPoint.copy(targetFocus);
        }
        targetDist = DEFAULT_DIST;
        gameCameraFollow = isGameMode;
      }
      applyTimeOfDay(simHour);
      shadowForceDirty = true;
      wake();
      return true;
    };

    const refreshDistrict3DSnapshot = (snapshot) => {
      if (!district3d || !snapshot) return;
      district3d.refreshSnapshot(snapshot);
      if (editMode && activeWorldView !== "plaza") {
        renderEditorPalette();
        updateDistrictEditorBar();
      }
      wake();
    };

    const getActiveWorldView = () => activeWorldView;
    const showDistrictArchitectBeacon = (r, c, ms = 12000) => {
      district3d?.showArchitectBeacon?.(r, c, ms);
      wake();
    };
    const clearDistrictArchitectBeacon = () => {
      district3d?.clearArchitectBeacon?.();
      wake();
    };
    const getDistrictTileAtPlayer = () => {
      if (!district3d || activeWorldView === "plaza") return null;
      const myDoll = myIndex >= 0 ? dolls[myIndex] : null;
      if (!myDoll) return null;
      return district3d.worldToTile(myDoll.root.position.x, myDoll.root.position.z);
    };

    const LANDMARK_PROP_ID_MAP = {
      townhall: "def_townhall",
      bookshop: "def_bookshop",
      bakery: "def_bakery",
      postoffice: "def_postoffice",
      market: "def_stall_1",
      gazebo: "def_gazebo",
      farm: "def_windmill",
      fountain: "def_fountain",
      theater: "def_theater",
    };
    const getLandmarkWorldPos = (key) => {
      const pid = LANDMARK_PROP_ID_MAP[key];
      if (!pid) return null;
      const rec = editableProps.get(pid);
      if (!rec) return null;
      return { x: Number(rec.x), z: Number(rec.z), scale: Number(rec.scale || 1) };
    };
    const setDistrictSceneryEdits = (districtId, edits) => {
      district3d?.setDistrictSceneryEdits?.(districtId, edits);
      wake();
    };
    const _actorSpriteCache = {};
    const captureTownActorSprite = (actorId) => {
      const id = String(actorId || "");
      if (!id || !renderer) return "";
      if (_actorSpriteCache[id]) return _actorSpriteCache[id];
      let target = null;
      let disposeClone = false;
      try {
        if (id === "jigura") {
          target = createGodzillaMesh();
          disposeClone = true;
        } else if (id === "principal") {
          const p = createFemalePrincipalMesh();
          target = p?.root || p;
          disposeClone = true;
        } else if (id === "alien") {
          const a = buildAlienUfoAndCage(false);
          if (a?.beam) a.beam.visible = false;
          target = a?.ufoGroup || null;
          disposeClone = true;
        } else if (id === "paper_train") {
          const targetV = (trainVariants || []).find((v) => v.id === (getTrainVariant()?.id || "enoden")) || (trainVariants && trainVariants[0]);
          target = targetV?.group || null;
          disposeClone = false;
        } else if (id === "goof_leek") target = mLeftPool[0];
        else if (id === "goof_pan") target = mLeftPool[1];
        else if (id === "goof_toast") target = mLeftPool[2];
        else if (id === "goof_slipper") target = mRightPool[0];
        else if (id === "goof_afro_dino") target = mRightPool[1];
        else if (id === "goof_eggplant") target = mRightPool[2];
        if (!target) return "";

        const W = id === "paper_train" ? 420 : 256;
        const H = id === "paper_train" ? 192 : 256;
        const rt = new THREE.WebGLRenderTarget(W, H, {
          format: THREE.RGBAFormat, type: THREE.UnsignedByteType,
          minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
        });
        const snapScene = new THREE.Scene();
        const hemi = new THREE.HemisphereLight("#fff9ee", "#d9c8ac", 1.35);
        const key = new THREE.DirectionalLight("#fff6e4", 1.75); key.position.set(8, 14, 18);
        const fill = new THREE.DirectionalLight("#e4eef6", 0.72); fill.position.set(-10, 6, 12);
        snapScene.add(hemi, key, fill);

        const prevParent = target.parent;
        const prevVis = target.visible;
        const prevPos = target.position.clone();
        const prevRot = target.rotation.clone();
        const prevScale = target.scale.clone();

        target.visible = true;
        target.position.set(0, 0, 0);
        target.rotation.set(0, id === "jigura" ? 0.34 : (id === "principal" ? -0.18 : (id === "paper_train" ? 0.24 : 0.14)), 0);
        target.scale.set(1, 1, 1);
        snapScene.add(target);
        target.updateMatrixWorld(true);

        // Compute tight bounding box of VISIBLE meshes only (ignores hidden tractor beam cone!)
        const box = new THREE.Box3();
        target.traverse((o) => {
          if (!o.isMesh || !o.geometry) return;
          let cur = o;
          let vis = true;
          while (cur) { if (cur.visible === false) { vis = false; break; } cur = cur.parent; }
          if (!vis) return;
          o.geometry.computeBoundingBox();
          if (o.geometry.boundingBox) box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
        });
        if (box.isEmpty()) box.setFromObject(target);
        const size = new THREE.Vector3(); box.getSize(size);
        const center = new THREE.Vector3(); box.getCenter(center);

        // OrthographicCamera left/right/top/bottom are in CAMERA-LOCAL space (centered at 0,0), NOT world coords!
        const aspect = W / H;
        let halfH = Math.max(size.y * 0.58, (size.x * 0.58) / aspect, 0.8);
        let halfW = halfH * aspect;
        let camFocusX = center.x;
        let camFocusY = center.y;
        if (id === "paper_train") {
          // Frame the iconic front locomotive + first coach closely so it pops on cards & stage!
          halfH = Math.max(size.y * 0.62, 2.2);
          halfW = halfH * aspect;
          camFocusX = box.max.x - halfW * 0.92;
          camFocusY = center.y + 0.15;
        }
        const snapCam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 120);
        snapCam.position.set(camFocusX, camFocusY + (id === "alien" ? halfH * 0.22 : halfH * 0.12), center.z + Math.max(size.z, 12) + 18);
        snapCam.lookAt(camFocusX, camFocusY, center.z);

        const prevTarget = renderer.getRenderTarget();
        const prevClearCol = new THREE.Color(); renderer.getClearColor(prevClearCol);
        const prevClearAlpha = renderer.getClearAlpha();
        const prevTone = renderer.toneMapping;
        const prevExp = renderer.toneMappingExposure;

        renderer.toneMapping = THREE.NoToneMapping;
        renderer.toneMappingExposure = 1.0;
        renderer.setRenderTarget(rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);
        renderer.render(snapScene, snapCam);

        const buf = new Uint8Array(W * H * 4);
        renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);

        if (!disposeClone && prevParent) prevParent.add(target);
        else if (disposeClone) snapScene.remove(target);
        target.visible = prevVis;
        target.position.copy(prevPos);
        target.rotation.copy(prevRot);
        target.scale.copy(prevScale);
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(prevClearCol, prevClearAlpha);
        renderer.toneMapping = prevTone;
        renderer.toneMappingExposure = prevExp;
        rt.dispose();

        // Flip Y, apply sRGB LUT, and auto-trim to visible alpha bbox so every actor fills its frame cleanly!
        const rawCanvas = document.createElement("canvas"); rawCanvas.width = W; rawCanvas.height = H;
        const rawCtx = rawCanvas.getContext("2d");
        const img = rawCtx.createImageData(W, H);
        const dst = img.data;
        const lut = new Uint8Array(256);
        for (let k = 0; k < 256; k++) lut[k] = Math.min(255, Math.round(Math.pow(k / 255, 1 / 2.2) * 255));
        let minX = W, minY = H, maxX = -1, maxY = -1;
        for (let y = 0; y < H; y++) {
          const srcRow = (H - 1 - y) * W * 4;
          const dstRow = y * W * 4;
          for (let x = 0; x < W; x++) {
            const p = x * 4;
            const a = buf[srcRow + p + 3];
            dst[dstRow + p] = a > 0 ? lut[buf[srcRow + p]] : 0;
            dst[dstRow + p + 1] = a > 0 ? lut[buf[srcRow + p + 1]] : 0;
            dst[dstRow + p + 2] = a > 0 ? lut[buf[srcRow + p + 2]] : 0;
            dst[dstRow + p + 3] = a;
            if (a > 12) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        rawCtx.putImageData(img, 0, 0);

        let url = "";
        if (maxX >= minX && maxY >= minY) {
          const bw = maxX - minX + 1;
          const bh = maxY - minY + 1;
          const outW = 256, outH = 256;
          const pad = 16;
          const scale = Math.min((outW - pad * 2) / bw, (outH - pad * 2) / bh);
          const dw = Math.round(bw * scale);
          const dh = Math.round(bh * scale);
          const outCanvas = document.createElement("canvas"); outCanvas.width = outW; outCanvas.height = outH;
          const octx = outCanvas.getContext("2d");
          octx.imageSmoothingEnabled = true;
          octx.imageSmoothingQuality = "high";
          octx.drawImage(rawCanvas, minX, minY, bw, bh, Math.round((outW - dw) * 0.5), Math.round(outH - pad * 0.65 - dh), dw, dh);
          url = outCanvas.toDataURL("image/png");
        } else {
          url = rawCanvas.toDataURL("image/png");
        }
        _actorSpriteCache[id] = url;
        return url;
      } catch (err) {
        console.warn("captureTownActorSprite failed:", id, err);
        return "";
      }
    };
    _activeInstance = {
      dispose, wake, triggerSummonRally, dismissRally, triggerWardCuddle, dismissWardRally,
      focusOnDoll, focusDollByUid, summonAlienVisitor, triggerGodzilla, triggerTheater, applyTimeOfDay,
      updateDollAppearance, getDollLiveStatus, myIndex, getPerfMode, getRenderFps, getRenderStats,
      getCurrentPerfConfig, applyCustomPerfConfig,
      // Typing Town Game Mode API
      setPlayerMoveInput, setPlayerMoveLock, setGameCameraFollow,
      getPlayerPos, getZoneBounds, findNearestZone, teleportPlayerToZone, teleportPlayerToPos, getLandmarkWorldPos,
      projectWorldToScreen, setPlayerSpeech, setNpcSpeechByZone, triggerPlayerEmote,
      getPropCatalogList, buyAndPlacePropNearPlayer, removeRandomUserProp, setFarmPlotsVisual,
      setEditorDockVisible, setPreviewFullDefault, setTourMode, setTourCamera, resolveGodzilla, skipGodzillaToTyping, resolveRiverFall,
      triggerPrincipalPatrol, resolvePrincipalPatrol,
      getNightVisionState, activateAlienGuideLight,
      captureTrainSprite, captureTownActorSprite, getActiveTrainId: () => getTrainVariant()?.id || "enoden",
      // True 3D Knowledge District World View API (no 3D signposts)
      setWorldView, refreshDistrict3DSnapshot,
      getActiveWorldView, getDistrictTileAtPlayer,
      showDistrictArchitectBeacon, clearDistrictArchitectBeacon,
      setDistrictSceneryEdits,
    };
    return _activeInstance;
  }

  // === JAPANESE HAND-PAINTED WATERCOLOR 2D PAPER-DOLL WARDROBE MODAL (112 PARTS, XP-INTEGRATED!) ===
  async function openPaperDollWardrobe({
    xp = 0,
    coins = 0,
    ownedIds = [],
    isAdmin = false,
    typingOnly = false,
    currentConfig = null,
    resolvedConfig = null,
    autoPropAtlas = "props",
    autoPropCell = 0,
    displayName = "小鎮居民",
    nobilityTitle = "平民",
    onPurchase = null,
    onSave = null,
    hostEl = null,
    onClose = null,
  } = {}) {
    const existing = document.getElementById("paperDollWardrobeOverlay");
    if (existing) {
      if (typeof existing._closeWardrobe === "function") existing._closeWardrobe();
      else existing.remove();
    }

    const userXp = Math.max(0, Number(xp) || 0);
    let liveCoins = Math.max(0, Math.floor(Number(coins) || 0));
    const ownedSet = new Set(Array.isArray(ownedIds) ? ownedIds : []);
    const hasValid = (cat, id) => Boolean(id && (PAPERCRAFT_WARDROBE[cat] || []).some((x) => x.id === id));
    const pickInit = (cat, fallback) =>
      hasValid(cat, currentConfig?.[cat]) ? currentConfig[cat]
      : hasValid(cat, resolvedConfig?.[cat]) ? resolvedConfig[cat]
      : fallback;
    const draft = {
      face:   pickInit("face", "fb_0"),
      hair:   pickInit("hair", "h_0"),
      outfit: pickInit("outfit", "o_0"),
      legs:   pickInit("legs", "l_0"),
      hat:    pickInit("hat", "none"),
      prop:   pickInit("prop", "auto"),
      back:   pickInit("back", "none"),
    };

    const CATS = [
      { key: "face",   label: "臉型表情" },
      { key: "hair",   label: "髮型" },
      { key: "outfit", label: "服裝" },
      { key: "legs",   label: "褲裙鞋" },
      { key: "hat",    label: "頭飾" },
      { key: "prop",   label: "手持道具" },
      { key: "back",   label: "背飾披風" },
    ];
    const TUNE_PART_LABELS = {
      hat: "頭飾", hair: "髮型", face: "臉型", neck: "脖子",
      outfit: "服裝", hands: "雙手", legs: "褲裙鞋", prop: "道具", back: "背飾",
    };
    let activeCat = "face";
    let editMode = false;
    let selectedPart = null;
    let scaleMode = false;
    let lockAspect = true;
    let viewZoom = 1;
    let viewPanX = 0;
    let viewPanY = 0;
    const draftTuning = sanitizePaperDollTuning(currentConfig?.tuning || resolvedConfig?.tuning);
    let draftLayerOrder = sanitizePaperDollLayerOrder(currentConfig?.layerOrder || resolvedConfig?.layerOrder);

    const getPartTune = (k) => draftTuning[k] || { dx: 0, dy: 0, sx: 1, sy: 1 };
    const setPartTune = (k, patch) => {
      const cur = { ...getPartTune(k), ...patch };
      const clean = sanitizePaperDollTuning({ [k]: cur })[k];
      if (clean) draftTuning[k] = clean;
      else delete draftTuning[k];
    };

    const allItems = CATS.flatMap((c) => PAPERCRAFT_WARDROBE[c.key]);
    const isOwnedItem = (it) => !it || isAdmin || (Number(it.price) || 0) <= 0 || ownedSet.has(it.id);
    const countOwned = () => allItems.filter((it) => isOwnedItem(it)).length;

    const overlay = document.createElement("div");
    overlay.id = "paperDollWardrobeOverlay";
    overlay.className = hostEl ? "pdw-overlay is-embedded" : "pdw-overlay";
    overlay.innerHTML = `
      <div class="pdw-modal" role="dialog" aria-modal="true" aria-label="我的衣櫥">
        <div class="pdw-head">
          <div class="pdw-head-main">
            <div class="pdw-title-row">
              <h3 class="pdw-title">🎨 我的衣櫥商店</h3>
              <button type="button" class="pdw-close-btn" data-pdw-close="1" aria-label="關閉">✕</button>
            </div>
            <p class="pdw-sub" data-pdw-sub="1"><span class="pdw-sub-row"><b class="pdw-coin-val">🪙 ${liveCoins.toLocaleString()} 金幣</b><b class="pdw-xp-val">⭐ ${userXp.toLocaleString()} XP</b></span><span class="pdw-sub-owned">已擁有 <b>${countOwned()}/${allItems.length}</b> 件${typingOnly ? "（打字試穿／購買）" : "（點擊試穿）"}</span></p>
          </div>
        </div>
        <div class="pdw-body">
          <div class="pdw-preview-col">
            <div class="pdw-stage-card">
              <div class="pdw-edit-top-left hidden" data-pdw-edit-left="1">
                <div class="pdw-edit-btn-row">
                  <button type="button" class="pdw-mini-btn" data-tune-reset-one="1" title="重置目前選取部位的位置與縮放">↺ 重置</button>
                  <button type="button" class="pdw-mini-btn" data-tune-reset-all="1" title="全部部位位置、縮放與圖層順序歸零">歸零</button>
                  <button type="button" class="pdw-mini-btn hidden" data-tune-reset-view="1" title="重置畫布縮放與平移視角">🔍 100%</button>
                </div>
                <div class="pdw-layer-row hidden" data-pdw-layer-row="1" aria-label="圖層上下順序調整">
                  <button type="button" class="pdw-mini-btn pdw-layer-btn" data-tune-layer-up="1" title="將目前選取部位往前移一層（蓋住前方圖層，快捷鍵 ]）">▲ 前移</button>
                  <button type="button" class="pdw-mini-btn pdw-layer-btn" data-tune-layer-down="1" title="將目前選取部位往後移一層（退到後方圖層後面，快捷鍵 [）">▼ 後移</button>
                  <span class="pdw-layer-badge" data-pdw-layer-badge="1">層 1/9</span>
                </div>
              </div>
              <label class="pdw-aspect-pill hidden" data-pdw-aspect-pill="1">
                <input type="checkbox" checked data-tune-lock="1" />
                <span>等比縮放</span>
              </label>
              <div class="pdw-canvas-wrap">
                <canvas class="pdw-canvas" width="348" height="360"></canvas>
              </div>
              <div class="pdw-nudge-pad hidden" data-pdw-nudge-pad="1" aria-label="方向微調鍵">
                <button type="button" class="pdw-nudge-btn is-left" data-nudge="-1,0" title="向左輕推（方向鍵 ←）" aria-label="向左輕推">◀</button>
                <button type="button" class="pdw-nudge-btn is-up" data-nudge="0,1" title="向上輕推（方向鍵 ↑）" aria-label="向上輕推">▲</button>
                <button type="button" class="pdw-nudge-btn is-down" data-nudge="0,-1" title="向下輕推（方向鍵 ↓）" aria-label="向下輕推">▼</button>
                <button type="button" class="pdw-nudge-btn is-right" data-nudge="1,0" title="向右輕推（方向鍵 →）" aria-label="向右輕推">▶</button>
                <button type="button" class="pdw-scale-toggle-btn" data-tune-scale-toggle="1" title="切換縮放框模式" aria-pressed="false">⤢ 縮放框</button>
              </div>
              <div class="pdw-drag-tip hidden" data-pdw-drag-tip="1">點選物件移動・點二下開啟縮放框</div>
              <div class="pdw-nameplate">
                <span class="pdw-rank-pill">${escHtml(nobilityTitle)}</span>
                <span class="pdw-user-name">${escHtml(displayName)}</span>
              </div>
            </div>
            <div class="pdw-tabs" role="tablist">
              ${CATS.map((c) => `<button type="button" class="pdw-tab${c.key === activeCat ? " is-active" : ""}" data-pdw-cat="${c.key}">${c.label}</button>`).join("")}
            </div>
          </div>
          <div class="pdw-picker-col">
            ${typingOnly ? `
            <div class="pdw-typing-bar">
              <input type="text" class="pdw-typing-input" data-pdw-typing="1" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="試穿 1／購買 1／套用／取消" />
              <div class="pdw-typing-fb" data-pdw-typing-fb="1"></div>
            </div>` : ""}
            <div class="pdw-grid" data-pdw-grid="1"></div>
          </div>
        </div>
        <div class="pdw-foot">
          <div class="pdw-foot-left">
            <button type="button" class="pdw-btn-ghost" data-pdw-rand="1">🎲 隨機穿搭</button>
            <button type="button" class="pdw-tuner-toggle" data-pdw-toggle-tuner="1" aria-pressed="false">✏️ 編輯</button>
            <div class="pdw-lock-notice hidden" data-pdw-lock-notice="1"></div>
          </div>
          <div class="pdw-foot-right">
            <button type="button" class="pdw-btn-ghost" data-pdw-close="1">取消</button>
            <button type="button" class="pdw-btn-primary" data-pdw-save="1">✨ 套用造型並同步廣場</button>
          </div>
        </div>
      </div>
    `;
    if (hostEl) {
      hostEl.appendChild(overlay);
    } else {
      const sbw = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      document.documentElement.style.setProperty("--pdw-sbw", `${sbw}px`);
      document.documentElement.classList.add("pdw-scroll-lock");
      document.body.classList.add("pdw-scroll-lock");
      document.body.appendChild(overlay);
    }
    overlay.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); }, true);
    overlay.addEventListener("wheel", (e) => {
      const scroller = e.target.closest(".pdw-picker-col, .pdw-grid, .pdw-body");
      if (!scroller) e.preventDefault();
    }, { passive: false });
    overlay.addEventListener("touchmove", (e) => {
      if (e.target === overlay || !e.target.closest(".pdw-modal")) e.preventDefault();
    }, { passive: false });

    const canvasWrapEl = overlay.querySelector(".pdw-canvas-wrap");
    const previewCanvas = overlay.querySelector(".pdw-canvas");
    const gridEl = overlay.querySelector("[data-pdw-grid]");
    const pdwTypingInput = overlay.querySelector("[data-pdw-typing]");
    const pdwTypingFb = overlay.querySelector("[data-pdw-typing-fb]");
    const setPdwFb = (msg, isErr = false) => {
      if (!pdwTypingFb) return;
      pdwTypingFb.textContent = msg || "";
      pdwTypingFb.classList.toggle("is-err", isErr);
    };
    const lockNoticeEl = overlay.querySelector("[data-pdw-lock-notice]");
    const saveBtn = overlay.querySelector("[data-pdw-save]");
    const tunerToggleBtn = overlay.querySelector("[data-pdw-toggle-tuner]");
    const aspectPillEl = overlay.querySelector("[data-pdw-aspect-pill]");
    const editLeftEl = overlay.querySelector("[data-pdw-edit-left]");
    const nudgePadEl = overlay.querySelector("[data-pdw-nudge-pad]");
    const scaleToggleBtn = overlay.querySelector("[data-tune-scale-toggle]");
    const dragTipEl = overlay.querySelector("[data-pdw-drag-tip]");
    const tuneLockChk = overlay.querySelector("[data-tune-lock]");
    const resetOneBtn = overlay.querySelector("[data-tune-reset-one]");
    const resetViewBtn = overlay.querySelector("[data-tune-reset-view]");
    const layerRowEl = overlay.querySelector("[data-pdw-layer-row]");
    const layerUpBtn = overlay.querySelector("[data-tune-layer-up]");
    const layerDownBtn = overlay.querySelector("[data-tune-layer-down]");
    const layerBadgeEl = overlay.querySelector("[data-pdw-layer-badge]");

    // Cache tight opaque bounds & alpha bitmaps per atlas sub-rect for pixel-accurate hit-testing & tight transform boxes!
    const alphaCache = new Map();
    const probeCanvas = document.createElement("canvas");
    const probeCtx = probeCanvas.getContext("2d", { willReadFrequently: true });
    const getSpriteAlphaInfo = (atlasKey, sx, sy, sw, sh) => {
      const cacheKey = `${atlasKey}:${sx},${sy},${sw},${sh}`;
      if (alphaCache.has(cacheKey)) return alphaCache.get(cacheKey);
      const img = wcAtlases?.[atlasKey];
      if (!img) return null;
      const pw = 64, ph = Math.max(16, Math.round(64 * (sh / Math.max(1, sw))));
      probeCanvas.width = pw;
      probeCanvas.height = ph;
      probeCtx.clearRect(0, 0, pw, ph);
      probeCtx.drawImage(img, sx, sy, sw, sh, 0, 0, pw, ph);
      const data = probeCtx.getImageData(0, 0, pw, ph).data;
      let minX = pw, maxX = -1, minY = ph, maxY = -1;
      for (let y = 0; y < ph; y++) {
        for (let x = 0; x < pw; x++) {
          if (data[(y * pw + x) * 4 + 3] > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      const info = {
        pw, ph, data,
        u0: maxX >= minX ? minX / pw : 0.1,
        v0: maxY >= minY ? minY / ph : 0.1,
        u1: maxX >= minX ? (maxX + 1) / pw : 0.9,
        v1: maxY >= minY ? (maxY + 1) / ph : 0.9,
      };
      alphaCache.set(cacheKey, info);
      return info;
    };

    const isSpriteOpaqueAt = (layer, cxPx, cyPx) => {
      if (cxPx < layer.dx || cxPx > layer.dx + layer.dw || cyPx < layer.dy || cyPx > layer.dy + layer.dh) return false;
      const info = getSpriteAlphaInfo(layer.atlas, layer.sx, layer.sy, layer.sw, layer.sh);
      if (!info) return true;
      const u = (cxPx - layer.dx) / Math.max(1, layer.dw);
      const v = (cyPx - layer.dy) / Math.max(1, layer.dh);
      const px = Math.min(info.pw - 1, Math.max(0, Math.floor(u * info.pw)));
      const py = Math.min(info.ph - 1, Math.max(0, Math.floor(v * info.ph)));
      // Check tiny 3x3 neighborhood so thin accessories are super easy to click!
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const tx = Math.min(info.pw - 1, Math.max(0, px + ox));
          const ty = Math.min(info.ph - 1, Math.max(0, py + oy));
          if (info.data[(ty * info.pw + tx) * 4 + 3] > 20) return true;
        }
      }
      return false;
    };

    const buildCleanConfig = () => {
      const clean = {};
      CATS.forEach((c) => {
        if (isItemOwned(c.key, draft[c.key])) clean[c.key] = draft[c.key];
      });
      const cleanTune = sanitizePaperDollTuning(draftTuning);
      if (Object.keys(cleanTune).length > 0) clean.tuning = cleanTune;
      const cleanOrder = sanitizePaperDollLayerOrder(draftLayerOrder);
      if (cleanOrder) clean.layerOrder = cleanOrder;
      return clean;
    };

    const isTouchDevice = () => window.innerWidth <= 680 || Boolean(window.matchMedia?.("(pointer: coarse)").matches);
    const syncViewResetBtn = () => {
      if (!resetViewBtn) return;
      const isModified = Math.abs(viewZoom - 1) > 0.02 || Math.abs(viewPanX) > 2 || Math.abs(viewPanY) > 2;
      resetViewBtn.classList.toggle("hidden", !(editMode && isModified));
      resetViewBtn.textContent = `🔍 ${Math.round(viewZoom * 100)}% ↺`;
    };
    const clampViewPan = (W, H) => {
      const maxX = Math.max(80, W * (0.45 * viewZoom + 0.15));
      const maxY = Math.max(80, H * (0.45 * viewZoom + 0.15));
      viewPanX = Math.max(-maxX, Math.min(maxX, viewPanX));
      viewPanY = Math.max(-maxY, Math.min(maxY, viewPanY));
    };
    const resetViewCamera = () => {
      viewZoom = 1;
      viewPanX = 0;
      viewPanY = 0;
      syncViewResetBtn();
    };
    const getCurrentBackIsFront = () => {
      const backIt = findItem("back", draft.back);
      if (!backIt || !backIt.atlas || backIt.cell == null) return false;
      const spec = (WC_RIG[backIt.atlas] || WC_RIG.props)[backIt.cell];
      return Boolean(spec && spec[4] === 1);
    };
    const getVisibleLayerParts = () => {
      const hairIt = findItem("hair", draft.hair);
      const hatIt = findItem("hat", draft.hat);
      const backIt = findItem("back", draft.back);
      const hasHair = Boolean(hairIt && hairIt.atlas && hairIt.cell != null);
      const hasHat = Boolean(hatIt && hatIt.atlas && hatIt.cell != null);
      const hasBack = Boolean(backIt && backIt.atlas && backIt.cell != null);
      return getEffectiveLayerOrder(draftLayerOrder, getCurrentBackIsFront()).filter((k) => {
        if (k === "hair" && !hasHair) return false;
        if (k === "hat" && !hasHat) return false;
        if (k === "back" && !hasBack) return false;
        return true;
      });
    };
    const syncLayerButtons = () => {
      if (!layerRowEl) return;
      const visible = getVisibleLayerParts();
      const pos = selectedPart ? visible.indexOf(selectedPart) : -1;
      const show = Boolean(editMode && selectedPart && pos >= 0);
      layerRowEl.classList.toggle("hidden", !show);
      if (!show) return;
      if (layerUpBtn) layerUpBtn.disabled = pos >= visible.length - 1;
      if (layerDownBtn) layerDownBtn.disabled = pos <= 0;
      if (layerBadgeEl) layerBadgeEl.textContent = `圖層 ${pos + 1}/${visible.length}`;
    };
    const moveSelectedLayer = (dir) => {
      if (!editMode || !selectedPart) return;
      const fullOrder = getEffectiveLayerOrder(draftLayerOrder, getCurrentBackIsFront());
      const visible = getVisibleLayerParts();
      const vPos = visible.indexOf(selectedPart);
      const targetVPos = vPos + dir;
      if (vPos < 0 || targetVPos < 0 || targetVPos >= visible.length) return;
      const neighborPart = visible[targetVPos];
      const idxA = fullOrder.indexOf(selectedPart);
      const idxB = fullOrder.indexOf(neighborPart);
      if (idxA < 0 || idxB < 0) return;
      // Remove selectedPart and re-insert right past neighborPart so every click moves across a real visible layer!
      fullOrder.splice(idxA, 1);
      const newIdxB = fullOrder.indexOf(neighborPart);
      fullOrder.splice(dir > 0 ? newIdxB + 1 : newIdxB, 0, selectedPart);
      draftLayerOrder = sanitizePaperDollLayerOrder(fullOrder);
      updateEditBar();
      drawPreview();
    };

    const updateEditBar = () => {
      if (!dragTipEl) return;
      if (nudgePadEl) nudgePadEl.classList.toggle("hidden", !(editMode && selectedPart));
      if (scaleToggleBtn) {
        scaleToggleBtn.classList.toggle("is-active", Boolean(scaleMode));
        scaleToggleBtn.setAttribute("aria-pressed", String(Boolean(scaleMode)));
        scaleToggleBtn.textContent = scaleMode ? "✓ 完成縮放" : "⤢ 縮放框";
      }
      syncViewResetBtn();
      syncLayerButtons();
      if (!editMode) return;
      const touchHint = isTouchDevice();
      if (selectedPart) {
        const lbl = TUNE_PART_LABELS[selectedPart] || selectedPart;
        dragTipEl.textContent = scaleMode
          ? (touchHint ? `縮放【${lbl}】・拖曳角點縮放・雙指縮放平移視角` : `縮放【${lbl}】・拖曳角點・滾輪縮放視角・中鍵平移`)
          : (touchHint ? `已選【${lbl}】・拖曳/輕推・點二下縮放・雙指縮放視角` : `已選【${lbl}】・拖曳/輕推・滾輪縮放視角・中鍵平移`);
      } else {
        dragTipEl.textContent = touchHint
          ? "點選物件移動・點二下縮放・雙指縮放平移視角"
          : "點選物件移動・點二下縮放・滾輪縮放視角・中鍵平移";
      }
      if (resetOneBtn) resetOneBtn.disabled = !selectedPart;
    };

    const nudgeSelected = (sxDir, syDir, step = 0.01) => {
      if (!editMode || !selectedPart) return;
      const cur = getPartTune(selectedPart);
      setPartTune(selectedPart, { dx: cur.dx + sxDir * step, dy: cur.dy + syDir * step });
      drawPreview();
    };

    const findItem = (catKey, id) => (PAPERCRAFT_WARDROBE[catKey] || []).find((x) => x.id === id) || null;
    const isItemOwned = (catKey, id) => isOwnedItem(findItem(catKey, id));

    const getDraftPurchaseSummary = () => {
      const xpLocked = [];
      const toBuy = [];
      const seen = new Set();
      CATS.forEach((c) => {
        const it = findItem(c.key, draft[c.key]);
        if (!it || isOwnedItem(it) || seen.has(it.id)) return;
        seen.add(it.id);
        if (userXp < (Number(it.xp) || 0)) {
          xpLocked.push(it);
        } else {
          toBuy.push(it);
        }
      });
      const totalCost = toBuy.reduce((s, it) => s + (Number(it.price) || 0), 0);
      return { xpLocked, toBuy, totalCost };
    };
    const getLockedPreviewList = () => {
      const { xpLocked, toBuy } = getDraftPurchaseSummary();
      return [...xpLocked, ...toBuy].map((it) => it.label);
    };
    const subLineEl = overlay.querySelector("[data-pdw-sub]");
    const refreshHeaderSub = () => {
      if (!subLineEl) return;
      subLineEl.innerHTML = `<span class="pdw-sub-row"><b class="pdw-coin-val">🪙 ${liveCoins.toLocaleString()} 金幣</b><b class="pdw-xp-val">⭐ ${userXp.toLocaleString()} XP</b></span><span class="pdw-sub-owned">已擁有 <b>${countOwned()}/${allItems.length}</b> 件${typingOnly ? "（打字試穿／購買）" : "（點擊試穿）"}</span>`;
    };

    let wcAtlases = null;
    let renderedLayers = []; // back-to-front visual layers for pixel-accurate hit-testing
    let partBoxes = {};      // tight visible canvas bounding boxes per tunable part
    let curPreviewScale = 72;
    const dollLayerCanvas = document.createElement("canvas");
    const whiteMaskCanvas = document.createElement("canvas");

    const syncCanvasSize = () => {
      if (!canvasWrapEl || !previewCanvas) return;
      const w = Math.max(180, Math.round(canvasWrapEl.clientWidth));
      const h = Math.max(190, Math.round(canvasWrapEl.clientHeight));
      if (previewCanvas.width !== w || previewCanvas.height !== h) {
        previewCanvas.width = w;
        previewCanvas.height = h;
      }
    };

    const getHandlesForBox = (b) => {
      const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
      return [
        { id: "nw", x: b.x0, y: b.y0, cur: "nwse-resize" },
        { id: "n",  x: mx,   y: b.y0, cur: "ns-resize" },
        { id: "ne", x: b.x1, y: b.y0, cur: "nesw-resize" },
        { id: "e",  x: b.x1, y: my,   cur: "ew-resize" },
        { id: "se", x: b.x1, y: b.y1, cur: "nwse-resize" },
        { id: "s",  x: mx,   y: b.y1, cur: "ns-resize" },
        { id: "sw", x: b.x0, y: b.y1, cur: "nesw-resize" },
        { id: "w",  x: b.x0, y: my,   cur: "ew-resize" },
      ];
    };

    const hitTestHandle = (cxPx, cyPx, isTouchInput = false) => {
      if (!editMode || !scaleMode || !selectedPart || !partBoxes[selectedPart]) return null;
      const handles = getHandlesForBox(partBoxes[selectedPart]);
      let best = null, bestD = isTouchInput ? 22 : 13;
      for (const h of handles) {
        const d = Math.hypot(cxPx - h.x, cyPx - h.y);
        if (d <= bestD) { bestD = d; best = h; }
      }
      return best;
    };

    const hitTestPart = (cxPx, cyPx) => {
      // Iterate front-to-back checking real opaque pixels first!
      for (let i = renderedLayers.length - 1; i >= 0; i--) {
        const layer = renderedLayers[i];
        if (isSpriteOpaqueAt(layer, cxPx, cyPx)) return layer.part;
      }
      // Fallback: smallest tight bounding box containing pointer (with 5px grace)
      let bestPart = null, bestArea = Infinity;
      for (const [pk, b] of Object.entries(partBoxes)) {
        if (cxPx >= b.x0 - 5 && cxPx <= b.x1 + 5 && cyPx >= b.y0 - 5 && cyPx <= b.y1 + 5) {
          const area = (b.x1 - b.x0) * (b.y1 - b.y0);
          if (area < bestArea) { bestArea = area; bestPart = pk; }
        }
      }
      return bestPart;
    };

    // Draw authentic 7-layer Japanese hand-painted watercolor paper-doll preview!
    const drawPreview = () => {
      syncCanvasSize();
      const ctx = previewCanvas.getContext("2d");
      const W = previewCanvas.width, H = previewCanvas.height;
      ctx.clearRect(0, 0, W, H);
      renderedLayers = [];
      partBoxes = {};

      // Soft watercolor cream paper backdrop + warm halo
      ctx.fillStyle = "#faf5ea";
      ctx.fillRect(0, 0, W, H);
      const grad = ctx.createRadialGradient(W / 2, H * 0.46, 16, W / 2, H * 0.5, Math.max(W, H) * 0.55);
      grad.addColorStop(0, "rgba(255, 246, 224, 0.96)");
      grad.addColorStop(1, "rgba(218, 232, 214, 0.45)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      const baseS = Math.min(H * 0.214, W * 0.245);
      const S = baseS * viewZoom;
      curPreviewScale = S;
      clampViewPan(W, H);
      const cx = W / 2 + viewPanX;
      const baseY = H / 2 + (H * 0.442) * viewZoom + viewPanY;
      // Soft floor shadow oval
      ctx.fillStyle = "rgba(114, 96, 76, 0.16)";
      ctx.beginPath(); ctx.ellipse(cx, baseY + S * 0.05, S * 0.9, S * 0.18, 0, 0, Math.PI * 2); ctx.fill();

      if (wcAtlases) {
        if (dollLayerCanvas.width !== W || dollLayerCanvas.height !== H) {
          dollLayerCanvas.width = W; dollLayerCanvas.height = H;
          whiteMaskCanvas.width = W; whiteMaskCanvas.height = H;
        }
        const dCtx = dollLayerCanvas.getContext("2d");
        dCtx.clearRect(0, 0, W, H);
        const recordLayer = (partKey, atlasKey, sx, sy, sw, sh, dx, dy, dw, dh) => {
          const layer = { part: partKey, atlas: atlasKey, sx, sy, sw, sh, dx, dy, dw, dh };
          renderedLayers.push(layer);
          const info = getSpriteAlphaInfo(atlasKey, sx, sy, sw, sh);
          const bx0 = dx + (info ? info.u0 : 0.1) * dw;
          const by0 = dy + (info ? info.v0 : 0.1) * dh;
          const bx1 = dx + (info ? info.u1 : 0.9) * dw;
          const by1 = dy + (info ? info.v1 : 0.9) * dh;
          if (!partBoxes[partKey]) {
            partBoxes[partKey] = { x0: bx0, y0: by0, x1: bx1, y1: by1 };
          } else {
            const pb = partBoxes[partKey];
            pb.x0 = Math.min(pb.x0, bx0); pb.y0 = Math.min(pb.y0, by0);
            pb.x1 = Math.max(pb.x1, bx1); pb.y1 = Math.max(pb.y1, by1);
          }
        };
        const drawCell = (partKey, atlasKey, cellIdx, midX, midY, dw, dh) => {
          const img = wcAtlases[atlasKey];
          if (!img || cellIdx == null || cellIdx < 0) return;
          const cellW = Math.round((img.naturalWidth || img.width || 1024) / 4);
          const cellH = Math.round((img.naturalHeight || img.height || 1024) / 4);
          const row = Math.floor(cellIdx / 4);
          const col = cellIdx % 4;
          const sx = col * cellW, sy = row * cellH, dx = midX - dw / 2, dy = midY - dh / 2;
          dCtx.imageSmoothingEnabled = true;
          dCtx.imageSmoothingQuality = "high";
          dCtx.drawImage(img, sx, sy, cellW, cellH, dx, dy, dw, dh);
          recordLayer(partKey, atlasKey, sx, sy, cellW, cellH, dx, dy, dw, dh);
        };

        const faceIt   = findItem("face", draft.face)     || PAPERCRAFT_WARDROBE.face[0];
        const hairIt   = draft.hair === "none" ? null : (findItem("hair", draft.hair) || findItem("hair", "h_0"));
        const outfitIt = findItem("outfit", draft.outfit) || PAPERCRAFT_WARDROBE.outfit[0];
        const legsIt   = findItem("legs", draft.legs)     || PAPERCRAFT_WARDROBE.legs[0];
        const hatIt    = findItem("hat", draft.hat);
        const propIt   = findItem("prop", draft.prop);
        const backIt   = findItem("back", draft.back);

        const hairAtlas = (hairIt && hairIt.atlas && hairIt.cell != null) ? hairIt.atlas : "hairs";
        const hairCell  = (hairIt && hairIt.atlas && hairIt.cell != null) ? hairIt.cell : -1;
        const propAtlas = (propIt && propIt.atlas && propIt.cell != null) ? propIt.atlas : (autoPropAtlas || "props");
        const propCell = (propIt && propIt.atlas && propIt.cell != null) ? propIt.cell : (Number.isFinite(Number(autoPropCell)) ? Number(autoPropCell) : 0);
        const hatAtlas = (hatIt && hatIt.atlas && hatIt.cell != null) ? hatIt.atlas : "hats";
        const hatCell  = (hatIt && hatIt.atlas && hatIt.cell != null) ? hatIt.cell : -1;
        const backAtlas = (backIt && backIt.atlas && backIt.cell != null) ? backIt.atlas : "props";
        const backCell = (backIt && backIt.atlas && backIt.cell != null) ? backIt.cell : -1;
        const hairSplit = hairAtlasSplit(hairAtlas);
        const L = computeDollLayout({
          faceAtlas: faceIt.atlas, faceCell: faceIt.cell,
          hairAtlas, hairCell,
          outfitAtlas: outfitIt.atlas || "outfits", outfitCell: outfitIt.cell,
          legsAtlas: legsIt.atlas || "legs", legsCell: legsIt.cell,
          hatAtlas, hatCell, propAtlas, propCell, backAtlas, backCell, tuning: draftTuning,
        });

        // Build draw queue sorted strictly by the SAME zMap used in 3D Town Plaza (100% 2D ↔ 3D parity!)
        const { zMap } = getDollLayerZMap(draftLayerOrder, Boolean(L.back?.isFront));
        const drawOps = [];
        if (L.hair && hairCell >= 0) {
          drawOps.push({
            z: zMap.hairs_back,
            draw: () => drawCell("hair", hairSplit.back, hairCell, cx + L.hair.x * S, baseY - L.hair.y * S, L.hair.w * S, L.hair.h * S),
          });
        }
        if (L.back) {
          drawOps.push({
            z: zMap.back,
            draw: () => drawCell("back", backAtlas, backCell, cx + L.back.x * S, baseY - L.back.y * S, L.back.w * S, L.back.h * S),
          });
        }
        drawOps.push({
          z: zMap.legs,
          draw: () => drawCell("legs", legsIt.atlas || "legs", legsIt.cell, cx + L.leg.x * S, baseY - L.leg.y * S, L.leg.w * S, L.leg.h * S),
        });
        drawOps.push({
          z: zMap.hands,
          draw: () => {
            const handsImg = wcAtlases.hands;
            if (!handsImg) return;
            const hCellW = Math.round((handsImg.naturalWidth || handsImg.width || 512) / 2);
            const hHalfW = Math.round(hCellW / 2);
            const hCellH = Math.round(handsImg.naturalHeight || handsImg.height || 256);
            const hw = L.hand.w * S, hh = L.hand.h * S;
            const ldx = cx + L.lCuff.x * S - hw / 2, ldy = baseY - L.hand.lY * S - hh / 2;
            const rdx = cx + L.rCuff.x * S - hw / 2, rdy = baseY - L.hand.rY * S - hh / 2;
            dCtx.drawImage(handsImg, L.hand.type * hCellW, 0, hHalfW, hCellH, ldx, ldy, hw, hh);
            dCtx.drawImage(handsImg, L.hand.type * hCellW + hHalfW, 0, hHalfW, hCellH, rdx, rdy, hw, hh);
            recordLayer("hands", "hands", L.hand.type * hCellW, 0, hHalfW, hCellH, ldx, ldy, hw, hh);
            recordLayer("hands", "hands", L.hand.type * hCellW + hHalfW, 0, hHalfW, hCellH, rdx, rdy, hw, hh);
          },
        });
        drawOps.push({
          z: zMap.outfit,
          draw: () => drawCell("outfit", outfitIt.atlas || "outfits", outfitIt.cell, cx + L.out.x * S, baseY - L.out.y * S, L.out.w * S, L.out.h * S),
        });
        drawOps.push({
          z: zMap.neck,
          draw: () => {
            if (!wcAtlases.neck) return;
            const nw = L.neck.w * S, nh = L.neck.h * S;
            const ndx = cx + L.neck.x * S - nw / 2, ndy = baseY - L.neck.y * S - nh / 2;
            dCtx.drawImage(wcAtlases.neck, ndx, ndy, nw, nh);
            recordLayer("neck", "neck", 0, 0, wcAtlases.neck.width, wcAtlases.neck.height, ndx, ndy, nw, nh);
          },
        });
        drawOps.push({
          z: zMap.prop,
          draw: () => drawCell("prop", propAtlas, propCell, cx + L.prop.x * S, baseY - L.prop.y * S, L.prop.w * S, L.prop.h * S),
        });
        drawOps.push({
          z: zMap.face,
          draw: () => drawCell("face", faceIt.atlas, faceIt.cell, cx + L.face.x * S, baseY - L.face.y * S, L.face.w * S, L.face.h * S),
        });
        if (L.hair && hairCell >= 0) {
          drawOps.push({
            z: zMap.hair,
            draw: () => drawCell("hair", hairSplit.front, hairCell, cx + L.hair.x * S, baseY - L.hair.y * S, L.hair.w * S, L.hair.h * S),
          });
        }
        if (L.hat) {
          drawOps.push({
            z: zMap.hat,
            draw: () => drawCell("hat", hatAtlas, hatCell, cx + L.hat.x * S, baseY - L.hat.y * S, L.hat.w * S, L.hat.h * S),
          });
        }
        drawOps.sort((a, b) => a.z - b.z);
        drawOps.forEach((op) => op.draw());

        // Draw assembled character cleanly without white border + soft lifted paper drop shadow!
        ctx.save();
        ctx.shadowColor = "rgba(74, 56, 40, 0.20)";
        ctx.shadowBlur = 6; ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 3;
        ctx.drawImage(dollLayerCanvas, 0, 0);
        ctx.restore();

        // Normalize partBoxes with center & dimensions (preserve true zoomed geometry so scale handles stay exact!)
        for (const pb of Object.values(partBoxes)) {
          pb.x0 = pb.x0 - 2;
          pb.y0 = pb.y0 - 2;
          pb.x1 = Math.max(pb.x0 + 14, pb.x1 + 2);
          pb.y1 = Math.max(pb.y0 + 14, pb.y1 + 2);
          pb.w = pb.x1 - pb.x0;
          pb.h = pb.y1 - pb.y0;
          pb.cx = (pb.x0 + pb.x1) / 2;
          pb.cy = (pb.y0 + pb.y1) / 2;
        }

        // Direct-canvas Selection Box & Double-Click 8-Handle Transform Box!
        if (editMode && selectedPart && partBoxes[selectedPart]) {
          const b = partBoxes[selectedPart];
          const cur = getPartTune(selectedPart);
          ctx.save();
          if (scaleMode) {
            ctx.strokeStyle = "#2d7a69";
            ctx.lineWidth = 1.6;
            ctx.fillStyle = "rgba(76, 150, 132, 0.08)";
            ctx.fillRect(b.x0, b.y0, b.w, b.h);
            ctx.strokeRect(b.x0, b.y0, b.w, b.h);
            // Draw 8 resize handles
            const handles = getHandlesForBox(b);
            for (const h of handles) {
              ctx.fillStyle = "#ffffff";
              ctx.strokeStyle = "#2d7a69";
              ctx.lineWidth = 1.8;
              ctx.fillRect(h.x - 4.5, h.y - 4.5, 9, 9);
              ctx.strokeRect(h.x - 4.5, h.y - 4.5, 9, 9);
            }
          } else {
            ctx.strokeStyle = "rgba(45, 122, 105, 0.88)";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 3]);
            ctx.strokeRect(b.x0, b.y0, b.w, b.h);
            ctx.setLineDash([]);
          }
          // Compact part pill label at top-left of selection box
          const lbl = TUNE_PART_LABELS[selectedPart] || selectedPart;
          const badgeTxt = scaleMode
            ? (Math.abs(cur.sx - cur.sy) < 0.01 ? `${lbl} ${Math.round(cur.sx * 100)}%` : `${lbl} ${Math.round(cur.sx * 100)}×${Math.round(cur.sy * 100)}%`)
            : lbl;
          ctx.font = "700 10px 'Noto Sans TC', sans-serif";
          const tw = ctx.measureText(badgeTxt).width + 10;
          const bx = Math.max(4, Math.min(W - tw - 4, b.x0));
          const by = Math.max(4, Math.min(H - 20, b.y0 >= 22 ? b.y0 - 18 : b.y1 + 4));
          ctx.fillStyle = scaleMode ? "#2d7a69" : "rgba(45, 122, 105, 0.9)";
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, 16, 4);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(badgeTxt, bx + 5, by + 8.5);
          ctx.restore();
        }
      } else {
        ctx.fillStyle = "#8a7a68";
        ctx.font = "600 13px 'Noto Sans TC', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("正在載入水彩紙娃娃圖層…", W / 2, H / 2);
      }

      const { xpLocked, toBuy, totalCost } = getDraftPurchaseSummary();
      if (xpLocked.length > 0) {
        const reqTxt = xpLocked.map((it) => `${it.label}(${it.xp.toLocaleString()} XP)`).join("、");
        const msg = `🔒 需 XP：${reqTxt}`;
        lockNoticeEl.className = "pdw-lock-notice";
        lockNoticeEl.textContent = msg;
        lockNoticeEl.title = msg;
        saveBtn.disabled = true;
        saveBtn.textContent = "🔒 未達 XP 門檻";
      } else if (toBuy.length > 0) {
        const buyNames = toBuy.map((it) => `${it.label} 🪙${it.price}`).join("、");
        const canAfford = liveCoins >= totalCost;
        const msg = canAfford
          ? `🛍️ 未購：${buyNames}`
          : `🪙 差 ${(totalCost - liveCoins).toLocaleString()} 幣：${buyNames}`;
        lockNoticeEl.className = `pdw-lock-notice ${canAfford ? "is-shop" : ""}`;
        lockNoticeEl.textContent = msg;
        lockNoticeEl.title = msg;
        saveBtn.disabled = !canAfford;
        saveBtn.textContent = canAfford
          ? `🛒 購買並套用（🪙 ${totalCost.toLocaleString()}）`
          : `🪙 星幣不足（差 ${(totalCost - liveCoins).toLocaleString()}）`;
      } else {
        lockNoticeEl.className = "pdw-lock-notice hidden";
        lockNoticeEl.title = "";
        saveBtn.disabled = false;
        saveBtn.textContent = "✨ 套用造型並同步廣場";
      }
    };

    const renderGrid = () => {
      const list = PAPERCRAFT_WARDROBE[activeCat] || [];
      gridEl.innerHTML = list.map((it, idx) => {
        const owned = isOwnedItem(it);
        const xpReady = isAdmin || userXp >= (Number(it.xp) || 0);
        const selected = draft[activeCat] === it.id;
        let visHtml;
        if (it.atlas && it.cell != null && WC_ATLAS_URLS[it.atlas]) {
          const row = Math.floor(it.cell / 4);
          const col = it.cell % 4;
          const bx = (col / 3) * 100;
          const by = (row / 3) * 100;
          visHtml = `<span class="pdw-thumb" style="background-image:url('${WC_ATLAS_URLS[it.atlas]}');background-position:${bx.toFixed(2)}% ${by.toFixed(2)}%;"></span>`;
        } else {
          visHtml = `<span class="pdw-ico">${it.icon || "✨"}</span>`;
        }
        const statusCls = owned ? "" : (xpReady ? " is-shop" : " is-locked");
        const reqHtml = owned
          ? ((Number(it.price) || 0) <= 0 ? "預設免費" : "✓ 已擁有")
          : xpReady
          ? `🪙 ${it.price.toLocaleString()}`
          : `🔒 ${it.xp.toLocaleString()} XP · 🪙${it.price}`;
        const numBadge = typingOnly ? `<span class="tt-num-badge">${idx + 1}</span>` : "";
        return `
          <button type="button" class="pdw-item${selected ? " is-selected" : ""}${statusCls}" data-pdw-id="${escHtml(it.id)}" data-pdw-num="${idx + 1}">
            ${numBadge}
            <span class="pdw-item-vis">${visHtml}</span>
            <span class="pdw-item-label">${escHtml(it.label)}</span>
            <span class="pdw-item-req">${reqHtml}</span>
          </button>
        `;
      }).join("");
      gridEl.querySelectorAll("[data-pdw-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (typingOnly) {
            const num = btn.dataset.pdwNum || "1";
            const lbl = btn.querySelector(".pdw-item-label")?.textContent?.trim() || "";
            setPdwFb(`✍️ 打「試穿 ${num}」試穿「${lbl}」，或打「購買 ${num}」！`);
            pdwTypingInput?.focus();
            return;
          }
          draft[activeCat] = btn.dataset.pdwId;
          renderGrid();
          syncLayerButtons();
          drawPreview();
        });
      });
      // On mobile horizontal carousel, scroll selected item smoothly into view!
      if (window.innerWidth <= 680) {
        const selBtn = gridEl.querySelector(".pdw-item.is-selected");
        if (selBtn && typeof selBtn.scrollIntoView === "function") {
          requestAnimationFrame(() => selBtn.scrollIntoView({ behavior: "instant", inline: "center", block: "nearest" }));
        }
      }
    };

    overlay.querySelectorAll("[data-pdw-cat]").forEach((tab) => {
      tab.addEventListener("click", () => {
        activeCat = tab.dataset.pdwCat;
        overlay.querySelectorAll("[data-pdw-cat]").forEach((t) => t.classList.toggle("is-active", t === tab));
        if (editMode && TUNABLE_PARTS.includes(activeCat)) {
          selectedPart = activeCat;
          scaleMode = false;
          updateEditBar();
          drawPreview();
        }
        renderGrid();
      });
    });

    // Direct-Canvas Character Editor Toggle: 「✏️ 編輯角色」 <-> 「💾 儲存角色」
    const setEditMode = (next) => {
      editMode = Boolean(next);
      if (tunerToggleBtn) {
        tunerToggleBtn.textContent = editMode ? "💾 儲存" : "✏️ 編輯";
        tunerToggleBtn.classList.toggle("is-active", editMode);
        tunerToggleBtn.setAttribute("aria-pressed", String(editMode));
      }
      aspectPillEl?.classList.toggle("hidden", !editMode);
      editLeftEl?.classList.toggle("hidden", !editMode);
      dragTipEl?.classList.toggle("hidden", !editMode);
      previewCanvas.classList.toggle("is-tunable", editMode);
      if (!editMode) {
        selectedPart = null;
        scaleMode = false;
        resetViewCamera();
        previewCanvas.style.cursor = "";
      }
      updateEditBar();
      drawPreview();
    };

    tunerToggleBtn?.addEventListener("click", () => {
      if (!editMode) {
        setEditMode(true);
      } else {
        setEditMode(false);
        // Save immediately to the user's own character if unlocked!
        if (getLockedPreviewList().length === 0) {
          if (typeof onSave === "function") onSave(buildCleanConfig());
        } else {
          lockNoticeEl.textContent = "💾 已暫存微調，換回已擁有配件即可儲存";
          lockNoticeEl.title = lockNoticeEl.textContent;
          lockNoticeEl.classList.remove("hidden");
        }
      }
    });

    tuneLockChk?.addEventListener("change", () => {
      lockAspect = Boolean(tuneLockChk.checked);
      if (lockAspect && selectedPart) {
        const cur = getPartTune(selectedPart);
        setPartTune(selectedPart, { sy: cur.sx });
        drawPreview();
      }
    });

    resetOneBtn?.addEventListener("click", () => {
      if (!selectedPart) return;
      delete draftTuning[selectedPart];
      drawPreview();
    });

    overlay.querySelector("[data-tune-reset-all]")?.addEventListener("click", () => {
      TUNABLE_PARTS.forEach((k) => delete draftTuning[k]);
      draftLayerOrder = null;
      updateEditBar();
      drawPreview();
    });

    layerUpBtn?.addEventListener("click", () => moveSelectedLayer(1));
    layerDownBtn?.addEventListener("click", () => moveSelectedLayer(-1));

    resetViewBtn?.addEventListener("click", () => {
      resetViewCamera();
      drawPreview();
    });

    // Direct-canvas click-to-select, drag-to-move, double-click for 8-handle scale box!
    const clientToCanvas = (clientX, clientY) => {
      const rect = previewCanvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * previewCanvas.width,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * previewCanvas.height,
        scaleX: previewCanvas.width / Math.max(1, rect.width),
      };
    };

    let cvDrag = null;
    let cvPinch = null;
    let lastTapTime = 0, lastTapPart = null, lastTouchMs = 0;

    const toggleScaleBoxForPart = (partKey) => {
      if (!editMode || !partKey) return;
      selectedPart = partKey;
      scaleMode = !scaleMode;
      const cur = getPartTune(selectedPart);
      if (scaleMode && tuneLockChk) {
        lockAspect = Math.abs(cur.sx - cur.sy) < 0.01;
        tuneLockChk.checked = lockAspect;
      }
      cvDrag = null;
      updateEditBar();
      drawPreview();
    };

    const toggleScaleBoxAt = (clientX, clientY) => {
      if (!editMode) return;
      const pt = clientToCanvas(clientX, clientY);
      const hitPart = hitTestPart(pt.x, pt.y) || (selectedPart && partBoxes[selectedPart] ? selectedPart : null);
      if (!hitPart) return;
      toggleScaleBoxForPart(hitPart);
    };

    scaleToggleBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (editMode && selectedPart) toggleScaleBoxForPart(selectedPart);
    });

    const handleCanvasPointerDown = (clientX, clientY, isTouchInput = false) => {
      if (!editMode) return;
      const pt = clientToCanvas(clientX, clientY);
      // 1. Check scale-box handles first when in scaleMode (generous 22px hit radius on touch!)
      const handle = hitTestHandle(pt.x, pt.y, isTouchInput);
      if (handle && selectedPart && partBoxes[selectedPart]) {
        const b = partBoxes[selectedPart];
        const cur = getPartTune(selectedPart);
        cvDrag = {
          mode: "scale",
          part: selectedPart,
          handleId: handle.id,
          cx: b.cx, cy: b.cy,
          halfW0: Math.max(8, b.w / 2),
          halfH0: Math.max(8, b.h / 2),
          dist0: Math.max(10, Math.hypot(pt.x - b.cx, pt.y - b.cy)),
          sx0: cur.sx, sy0: cur.sy,
        };
        return;
      }
      // 2. Hit-test character parts (front-to-back opaque pixels, plus padded selected box on touch double-tap!)
      let hitPart = hitTestPart(pt.x, pt.y);
      if (isTouchInput && selectedPart && partBoxes[selectedPart]) {
        const sb = partBoxes[selectedPart];
        const inSelPad = pt.x >= sb.x0 - 14 && pt.x <= sb.x1 + 14 && pt.y >= sb.y0 - 14 && pt.y <= sb.y1 + 14;
        if (inSelPad && (!hitPart || (lastTapPart === selectedPart && performance.now() - lastTapTime < 520))) {
          hitPart = selectedPart;
        }
      }
      if (hitPart) {
        if (isTouchInput) {
          const now = performance.now();
          if (hitPart === lastTapPart && now - lastTapTime < 520) {
            lastTapTime = 0; lastTapPart = null;
            toggleScaleBoxForPart(hitPart);
            return;
          }
          lastTapTime = now; lastTapPart = hitPart;
        }
        if (hitPart !== selectedPart) {
          selectedPart = hitPart;
          scaleMode = false;
        }
        const cur = getPartTune(selectedPart);
        cvDrag = { mode: "move", part: selectedPart, x0: pt.x, y0: pt.y, dx0: cur.dx, dy0: cur.dy, moved: false };
        updateEditBar();
        drawPreview();
      } else {
        // Clicked empty backdrop -> clear selection / exit scale box
        lastTapPart = null;
        selectedPart = null;
        scaleMode = false;
        cvDrag = null;
        updateEditBar();
        drawPreview();
      }
    };

    const handleCanvasPointerMove = (clientX, clientY) => {
      if (!editMode) return;
      const pt = clientToCanvas(clientX, clientY);
      if (!cvDrag) {
        const h = hitTestHandle(pt.x, pt.y);
        if (h) { previewCanvas.style.cursor = h.cur; return; }
        const overPart = hitTestPart(pt.x, pt.y);
        previewCanvas.style.cursor = overPart ? (overPart === selectedPart ? "move" : "pointer") : "default";
        return;
      }
      if (cvDrag.mode === "pan_view") {
        viewPanX = cvDrag.panX0 + (pt.x - cvDrag.x0);
        viewPanY = cvDrag.panY0 + (pt.y - cvDrag.y0);
        clampViewPan(previewCanvas.width, previewCanvas.height);
        syncViewResetBtn();
        drawPreview();
        return;
      }
      if (cvDrag.mode === "move") {
        if (!cvDrag.moved && Math.hypot(pt.x - cvDrag.x0, pt.y - cvDrag.y0) < 3) return;
        cvDrag.moved = true;
        const unitDiv = Math.max(30, curPreviewScale);
        const ndx = cvDrag.dx0 + (pt.x - cvDrag.x0) / unitDiv;
        const ndy = cvDrag.dy0 - (pt.y - cvDrag.y0) / unitDiv;
        setPartTune(cvDrag.part, { dx: ndx, dy: ndy });
        drawPreview();
      } else if (cvDrag.mode === "scale") {
        const hid = cvDrag.handleId;
        const rx = Math.max(0.25, Math.abs(pt.x - cvDrag.cx) / cvDrag.halfW0);
        const ry = Math.max(0.25, Math.abs(pt.y - cvDrag.cy) / cvDrag.halfH0);
        if (lockAspect) {
          let ratio;
          if (hid === "e" || hid === "w") ratio = rx;
          else if (hid === "n" || hid === "s") ratio = ry;
          else ratio = Math.max(0.25, Math.hypot(pt.x - cvDrag.cx, pt.y - cvDrag.cy) / cvDrag.dist0);
          const ns = cvDrag.sx0 * ratio;
          setPartTune(cvDrag.part, { sx: ns, sy: ns });
        } else {
          const patch = {};
          if (hid.includes("e") || hid.includes("w")) patch.sx = cvDrag.sx0 * rx;
          if (hid.includes("n") || hid.includes("s")) patch.sy = cvDrag.sy0 * ry;
          setPartTune(cvDrag.part, patch);
        }
        drawPreview();
      }
    };

    const handleCanvasPointerUp = () => {
      if (cvDrag?.mode === "pan_view") previewCanvas.style.cursor = "";
      cvDrag = null;
      cvPinch = null;
    };

    previewCanvas.addEventListener("auxclick", (e) => {
      if (e.button === 1 && editMode) e.preventDefault();
    });
    previewCanvas.addEventListener("mousedown", (e) => {
      if (!editMode) return;
      if (performance.now() - lastTouchMs < 480) return; // ignore synthetic mouse event after touch
      if (e.button === 1) {
        // Middle mouse drag -> smooth canvas pan!
        e.preventDefault();
        const pt = clientToCanvas(e.clientX, e.clientY);
        cvDrag = { mode: "pan_view", x0: pt.x, y0: pt.y, panX0: viewPanX, panY0: viewPanY };
        previewCanvas.style.cursor = "grabbing";
        return;
      }
      if (e.button !== 0) return;
      e.preventDefault();
      handleCanvasPointerDown(e.clientX, e.clientY, false);
    });
    previewCanvas.addEventListener("dblclick", (e) => {
      if (!editMode) return;
      if (performance.now() - lastTouchMs < 480) return;
      e.preventDefault();
      toggleScaleBoxAt(e.clientX, e.clientY);
    });
    const onWinCvMove = (e) => handleCanvasPointerMove(e.clientX, e.clientY);
    window.addEventListener("mousemove", onWinCvMove);
    window.addEventListener("mouseup", handleCanvasPointerUp);
    previewCanvas.addEventListener("touchstart", (e) => {
      if (!editMode) return;
      lastTouchMs = performance.now();
      e.preventDefault(); // prevents mobile browser double-tap zoom & duplicate synthetic mousedown!
      if (e.touches.length === 2) {
        // 2-finger pinch-to-zoom + 2-finger simultaneous view pan (Procreate / Figma mobile gesture!)
        cvDrag = null;
        const p0 = clientToCanvas(e.touches[0].clientX, e.touches[0].clientY);
        const p1 = clientToCanvas(e.touches[1].clientX, e.touches[1].clientY);
        cvPinch = {
          mode: "view",
          dist0: Math.max(16, Math.hypot(p1.x - p0.x, p1.y - p0.y)),
          midX0: (p0.x + p1.x) / 2,
          midY0: (p0.y + p1.y) / 2,
          zoom0: viewZoom,
          panX0: viewPanX,
          panY0: viewPanY,
        };
        return;
      }
      if (e.touches.length === 1) {
        cvPinch = null;
        handleCanvasPointerDown(e.touches[0].clientX, e.touches[0].clientY, true);
      }
    }, { passive: false });
    previewCanvas.addEventListener("touchmove", (e) => {
      if (!editMode) return;
      if (cvPinch && e.touches.length === 2) {
        e.preventDefault();
        const p0 = clientToCanvas(e.touches[0].clientX, e.touches[0].clientY);
        const p1 = clientToCanvas(e.touches[1].clientX, e.touches[1].clientY);
        const dist = Math.max(16, Math.hypot(p1.x - p0.x, p1.y - p0.y));
        const midX = (p0.x + p1.x) / 2;
        const midY = (p0.y + p1.y) / 2;
        const nextZoom = Math.max(0.75, Math.min(3.6, cvPinch.zoom0 * (dist / cvPinch.dist0)));
        const ratio = nextZoom / cvPinch.zoom0;
        const W = previewCanvas.width, H = previewCanvas.height;
        viewPanX = (midX - W / 2) - ((cvPinch.midX0 - W / 2) - cvPinch.panX0) * ratio;
        viewPanY = (midY - H / 2) - ((cvPinch.midY0 - H / 2) - cvPinch.panY0) * ratio;
        viewZoom = nextZoom;
        clampViewPan(W, H);
        syncViewResetBtn();
        drawPreview();
        return;
      }
      if (cvDrag && e.touches.length === 1) {
        e.preventDefault();
        handleCanvasPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: false });
    previewCanvas.addEventListener("touchend", (e) => {
      lastTouchMs = performance.now();
      if (e.touches.length === 0) handleCanvasPointerUp();
      else if (e.touches.length === 1) cvPinch = null;
    });
    previewCanvas.addEventListener("wheel", (e) => {
      if (!editMode) return;
      e.preventDefault();
      e.stopPropagation();
      const pt = clientToCanvas(e.clientX, e.clientY);
      const W = previewCanvas.width, H = previewCanvas.height;
      const factor = e.deltaY < 0 ? 1.14 : (1 / 1.14);
      const nextZoom = Math.max(0.75, Math.min(3.6, viewZoom * factor));
      const ratio = nextZoom / viewZoom;
      viewPanX = (pt.x - W / 2) - ((pt.x - W / 2) - viewPanX) * ratio;
      viewPanY = (pt.y - H / 2) - ((pt.y - H / 2) - viewPanY) * ratio;
      viewZoom = nextZoom;
      clampViewPan(W, H);
      syncViewResetBtn();
      drawPreview();
    }, { passive: false });

    overlay.querySelector("[data-pdw-rand]")?.addEventListener("click", () => {
      CATS.forEach((c) => {
        const pool = PAPERCRAFT_WARDROBE[c.key].filter((it) => isOwnedItem(it) && !(c.key === "hair" && it.id === "none"));
        if (pool.length) draft[c.key] = pool[Math.floor(Math.random() * pool.length)].id;
      });
      // Clear stale manual offsets/layer overrides from previous outfit so every randomized piece lands at its calibrated home anchor!
      TUNABLE_PARTS.forEach((k) => delete draftTuning[k]);
      draftLayerOrder = null;
      updateEditBar();
      renderGrid();
      drawPreview();
    });

    // Keyboard arrow-key nudge (↑↓←→ fine 0.01, Shift+arrow 0.05) + on-canvas micro D-pad hold-to-repeat!
    const onWinKeyDown = (e) => {
      if (!editMode || !selectedPart) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" && e.target.type !== "checkbox") return;
      if (tag === "TEXTAREA" || tag === "SELECT") return;
      const step = e.shiftKey ? 0.05 : 0.01;
      if (e.key === "ArrowLeft") { e.preventDefault(); nudgeSelected(-1, 0, step); }
      else if (e.key === "ArrowRight") { e.preventDefault(); nudgeSelected(1, 0, step); }
      else if (e.key === "ArrowUp") { e.preventDefault(); nudgeSelected(0, 1, step); }
      else if (e.key === "ArrowDown") { e.preventDefault(); nudgeSelected(0, -1, step); }
      else if (e.key === "]") { e.preventDefault(); moveSelectedLayer(1); }
      else if (e.key === "[") { e.preventDefault(); moveSelectedLayer(-1); }
      else if (e.key === "Escape") {
        e.preventDefault();
        if (scaleMode) scaleMode = false;
        else selectedPart = null;
        updateEditBar();
        drawPreview();
      }
    };
    window.addEventListener("keydown", onWinKeyDown);

    let nudgeHoldDelay = null, nudgeHoldTick = null;
    const stopNudgeHold = () => {
      clearTimeout(nudgeHoldDelay); nudgeHoldDelay = null;
      clearInterval(nudgeHoldTick); nudgeHoldTick = null;
    };
    overlay.querySelectorAll("[data-nudge]").forEach((btn) => {
      const [nx, ny] = (btn.dataset.nudge || "0,0").split(",").map(Number);
      const startHold = (e) => {
        e.preventDefault();
        e.stopPropagation();
        stopNudgeHold();
        nudgeSelected(nx, ny, e.shiftKey ? 0.05 : 0.01);
        nudgeHoldDelay = setTimeout(() => {
          nudgeHoldTick = setInterval(() => nudgeSelected(nx, ny, 0.01), 70);
        }, 260);
      };
      btn.addEventListener("mousedown", startHold);
      btn.addEventListener("touchstart", startHold, { passive: false });
      btn.addEventListener("mouseleave", stopNudgeHold);
    });
    window.addEventListener("mouseup", stopNudgeHold);
    window.addEventListener("touchend", stopNudgeHold);

    const canvasRO = typeof ResizeObserver !== "undefined" && canvasWrapEl
      ? new ResizeObserver(() => { if (overlay.isConnected) drawPreview(); })
      : null;
    if (canvasRO) canvasRO.observe(canvasWrapEl);

    const closeModal = () => {
      stopNudgeHold();
      if (canvasRO) canvasRO.disconnect();
      window.removeEventListener("mousemove", onWinCvMove);
      window.removeEventListener("mouseup", handleCanvasPointerUp);
      window.removeEventListener("mouseup", stopNudgeHold);
      window.removeEventListener("touchend", stopNudgeHold);
      window.removeEventListener("keydown", onWinKeyDown);
      if (!hostEl) {
        document.documentElement.classList.remove("pdw-scroll-lock");
        document.body.classList.remove("pdw-scroll-lock");
        document.documentElement.style.removeProperty("--pdw-sbw");
      }
      overlay.remove();
      onClose?.();
    };
    overlay._closeWardrobe = closeModal;
    overlay.querySelectorAll("[data-pdw-close]").forEach((b) => b.addEventListener("click", closeModal));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });

    const executeWardrobeSave = () => {
      if (editMode) setEditMode(false);
      const { xpLocked, toBuy, totalCost } = getDraftPurchaseSummary();
      if (xpLocked.length > 0) {
        setPdwFb("有尚未解鎖的等級造型，請先換掉喔！", true);
        return false;
      }
      if (toBuy.length > 0) {
        if (liveCoins < totalCost) {
          setPdwFb(`金幣不夠喔！還差 ${totalCost - liveCoins} 🪙`, true);
          return false;
        }
        if (typeof onPurchase === "function") {
          const res = onPurchase(toBuy, totalCost);
          if (!res || !res.ok) return false;
          liveCoins = Math.max(0, Math.floor(Number(res.coins) || 0));
          (res.ownedIds || []).forEach((id) => ownedSet.add(id));
        } else {
          liveCoins = Math.max(0, liveCoins - totalCost);
          toBuy.forEach((it) => ownedSet.add(it.id));
        }
        refreshHeaderSub();
        renderGrid();
      }
      if (typeof onSave === "function") onSave(buildCleanConfig());
      closeModal();
      return true;
    };

    saveBtn?.addEventListener("click", () => {
      if (typingOnly) {
        setPdwFb("✍️ 請在上方打字「套用」或「購買」並按 Enter 儲存造型！");
        pdwTypingInput?.focus();
        return;
      }
      executeWardrobeSave();
    });

    if (pdwTypingInput) {
      let pdwComposing = false;
      const highlightPdwMatches = (q) => {
        const norm = String(q || "").trim();
        gridEl.querySelectorAll("[data-pdw-id]").forEach((btn) => {
          const lbl = btn.querySelector(".pdw-item-label")?.textContent?.trim() || "";
          btn.classList.toggle("is-match", Boolean(norm && lbl.startsWith(norm)));
        });
      };
      pdwTypingInput.addEventListener("paste", (e) => {
        e.preventDefault();
        setPdwFb("🛡️ 請不要用貼上的喔！", true);
      });
      pdwTypingInput.addEventListener("compositionstart", () => { pdwComposing = true; });
      pdwTypingInput.addEventListener("compositionend", () => {
        pdwComposing = false;
        highlightPdwMatches(pdwTypingInput.value);
      });
      pdwTypingInput.addEventListener("input", () => {
        if (!pdwComposing) highlightPdwMatches(pdwTypingInput.value);
      });
      pdwTypingInput.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key !== "Enter" || pdwComposing || e.isComposing) return;
        e.preventDefault();
        const val = pdwTypingInput.value.trim();
        if (!val) return;
        if (val === "套用" || val === "儲存" || val === "穿這套" || val === "購買" || val === "確定") {
          executeWardrobeSave();
          return;
        }
        if (val === "取消" || val === "離開" || val === "關閉") {
          closeModal();
          return;
        }
        if (val === "隨機") {
          overlay.querySelector("[data-pdw-rand]")?.click();
          pdwTypingInput.value = "";
          setPdwFb("🎲 已隨機換上一套造型！");
          return;
        }
        // Verb + number shortcode: 試穿 1 / 購買 1 / 1
        let hitCat = activeCat;
        let hitItem = null;
        let autoBuy = false;
        const numMatch = val.match(/^(試穿|穿|購買|買)?\s*(\d+)$/);
        if (numMatch) {
          const idx = Number(numMatch[2]) - 1;
          const list = PAPERCRAFT_WARDROBE[activeCat] || [];
          if (idx >= 0 && idx < list.length) {
            hitItem = list[idx];
            if (numMatch[1] === "購買" || numMatch[1] === "買") autoBuy = true;
          }
        }
        if (!hitItem) {
          hitItem = (PAPERCRAFT_WARDROBE[activeCat] || []).find((it) => it.label === val);
        }
        if (!hitItem) {
          for (const c of CATS) {
            const f = (PAPERCRAFT_WARDROBE[c.key] || []).find((it) => it.label === val);
            if (f) { hitCat = c.key; hitItem = f; break; }
          }
        }
        if (!hitItem) {
          setPdwFb(`找不到「${val}」，請打「試穿 1」／「購買 1」或名稱（套用／隨機／取消）`, true);
          return;
        }
        if (hitCat !== activeCat) {
          activeCat = hitCat;
          overlay.querySelectorAll("[data-pdw-cat]").forEach((t) => t.classList.toggle("is-active", t.dataset.pdwCat === activeCat));
        }
        draft[activeCat] = hitItem.id;
        renderGrid();
        syncLayerButtons();
        drawPreview();
        pdwTypingInput.value = "";
        highlightPdwMatches("");
        if (autoBuy) {
          executeWardrobeSave();
          return;
        }
        const owned = isOwnedItem(hitItem);
        const costTxt = owned ? "（已擁有）" : `（套用需 ${hitItem.price} 🪙）`;
        setPdwFb(`✨ 已試穿「${hitItem.label}」${costTxt}，打「套用」儲存！`);
      });
      setTimeout(() => pdwTypingInput.focus(), 60);
    }

    renderGrid();
    drawPreview();
    wcAtlases = await loadWatercolorAtlases();
    if (overlay.isConnected) drawPreview();
  }

  async function renderPaperDollToCanvas(ctx, config, { cx = 140, baseY = 300, scale = 56 } = {}) {
    if (!ctx) return false;
    try {
      const atlases = await loadWatercolorAtlases();
      if (!atlases || typeof atlases !== "object") return false;
      const isImgReady = (im) => Boolean(im && (im.naturalWidth || im.width) > 0 && (im.naturalHeight || im.height) > 0);
      const cfg = (config && typeof config === "object") ? config : {};
      const findItem = (cat, id) => {
        const list = PAPERCRAFT_WARDROBE?.[cat];
        if (!Array.isArray(list)) return null;
        return list.find((x) => x.id === id) || null;
      };
      const faceIt   = findItem("face", cfg.face)     || PAPERCRAFT_WARDROBE.face[0];
      const hairIt   = cfg.hair === "none" ? null : (findItem("hair", cfg.hair) || findItem("hair", "h_0"));
      const outfitIt = findItem("outfit", cfg.outfit) || PAPERCRAFT_WARDROBE.outfit[0];
      const legsIt   = findItem("legs", cfg.legs)     || PAPERCRAFT_WARDROBE.legs[0];
      const hatIt    = findItem("hat", cfg.hat);
      const propIt   = findItem("prop", cfg.prop);
      const backIt   = findItem("back", cfg.back);

      // 確認核心部位圖集皆已真實載入，否則回傳 false 觸發名片優雅降級繪製（絕不畫出空白或殘缺角色）
      if (
        !faceIt || !outfitIt || !legsIt ||
        !isImgReady(atlases[faceIt.atlas]) ||
        !isImgReady(atlases[outfitIt.atlas || "outfits"]) ||
        !isImgReady(atlases[legsIt.atlas || "legs"])
      ) {
        return false;
      }

      const hairAtlas = (hairIt && hairIt.atlas && hairIt.cell != null) ? hairIt.atlas : "hairs";
      const hairCell  = (hairIt && hairIt.atlas && hairIt.cell != null) ? hairIt.cell : -1;
      const propAtlas = (propIt && propIt.atlas && propIt.cell != null) ? propIt.atlas : "props";
      const propCell  = (propIt && propIt.atlas && propIt.cell != null) ? propIt.cell : 0;
      const hatAtlas  = (hatIt && hatIt.atlas && hatIt.cell != null) ? hatIt.atlas : "hats";
      const hatCell   = (hatIt && hatIt.atlas && hatIt.cell != null) ? hatIt.cell : -1;
      const backAtlas = (backIt && backIt.atlas && backIt.cell != null) ? backIt.atlas : "props";
      const backCell  = (backIt && backIt.atlas && backIt.cell != null) ? backIt.cell : -1;
      const hairSplit = hairAtlasSplit(hairAtlas);
      const safeTuning = cfg.tuning && typeof sanitizePaperDollTuning === "function"
        ? sanitizePaperDollTuning(cfg.tuning)
        : null;
      const L = computeDollLayout({
        faceAtlas: faceIt.atlas, faceCell: faceIt.cell,
        hairAtlas, hairCell,
        outfitAtlas: outfitIt.atlas || "outfits", outfitCell: outfitIt.cell,
        legsAtlas: legsIt.atlas || "legs", legsCell: legsIt.cell,
        hatAtlas, hatCell, propAtlas, propCell, backAtlas, backCell,
        tuning: safeTuning,
      });
      const { zMap } = getDollLayerZMap(cfg.layerOrder || null, Boolean(L.back?.isFront));
      const S = Number(scale) || 56;
      const drawCell = (atlasKey, cellIdx, midX, midY, dw, dh) => {
        const img = atlases[atlasKey];
        if (!isImgReady(img) || cellIdx == null || cellIdx < 0) return;
        const cellW = Math.round((img.naturalWidth || img.width || 1024) / 4);
        const cellH = Math.round((img.naturalHeight || img.height || 1024) / 4);
        const row = Math.floor(cellIdx / 4);
        const col = cellIdx % 4;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, col * cellW, row * cellH, cellW, cellH, midX - dw / 2, midY - dh / 2, dw, dh);
      };
      const ops = [];
      if (L.hair && hairCell >= 0) ops.push({ z: zMap.hairs_back, draw: () => drawCell(hairSplit.back, hairCell, cx + L.hair.x * S, baseY - L.hair.y * S, L.hair.w * S, L.hair.h * S) });
      if (L.back) ops.push({ z: zMap.back, draw: () => drawCell(backAtlas, backCell, cx + L.back.x * S, baseY - L.back.y * S, L.back.w * S, L.back.h * S) });
      ops.push({ z: zMap.legs, draw: () => drawCell(legsIt.atlas || "legs", legsIt.cell, cx + L.leg.x * S, baseY - L.leg.y * S, L.leg.w * S, L.leg.h * S) });
      ops.push({
        z: zMap.hands,
        draw: () => {
          const hImg = atlases.hands;
          if (!isImgReady(hImg)) return;
          const hCellW = Math.round((hImg.naturalWidth || hImg.width || 512) / 2);
          const hHalfW = Math.round(hCellW / 2);
          const hCellH = Math.round(hImg.naturalHeight || hImg.height || 256);
          const hw = L.hand.w * S, hh = L.hand.h * S;
          ctx.drawImage(hImg, L.hand.type * hCellW, 0, hHalfW, hCellH, cx + L.lCuff.x * S - hw / 2, baseY - L.hand.lY * S - hh / 2, hw, hh);
          ctx.drawImage(hImg, L.hand.type * hCellW + hHalfW, 0, hHalfW, hCellH, cx + L.rCuff.x * S - hw / 2, baseY - L.hand.rY * S - hh / 2, hw, hh);
        },
      });
      ops.push({ z: zMap.outfit, draw: () => drawCell(outfitIt.atlas || "outfits", outfitIt.cell, cx + L.out.x * S, baseY - L.out.y * S, L.out.w * S, L.out.h * S) });
      ops.push({
        z: zMap.neck,
        draw: () => {
          if (!isImgReady(atlases.neck)) return;
          const nw = L.neck.w * S, nh = L.neck.h * S;
          ctx.drawImage(atlases.neck, cx + L.neck.x * S - nw / 2, baseY - L.neck.y * S - nh / 2, nw, nh);
        },
      });
      ops.push({ z: zMap.prop, draw: () => drawCell(propAtlas, propCell, cx + L.prop.x * S, baseY - L.prop.y * S, L.prop.w * S, L.prop.h * S) });
      ops.push({ z: zMap.face, draw: () => drawCell(faceIt.atlas, faceIt.cell, cx + L.face.x * S, baseY - L.face.y * S, L.face.w * S, L.face.h * S) });
      if (L.hair && hairCell >= 0) ops.push({ z: zMap.hair, draw: () => drawCell(hairSplit.front, hairCell, cx + L.hair.x * S, baseY - L.hair.y * S, L.hair.w * S, L.hair.h * S) });
      if (L.hat) ops.push({ z: zMap.hat, draw: () => drawCell(hatAtlas, hatCell, cx + L.hat.x * S, baseY - L.hat.y * S, L.hat.w * S, L.hat.h * S) });
      ops.sort((a, b) => a.z - b.z);
      ctx.save();
      ops.forEach((op) => op.draw());
      ctx.restore();
      return true;
    } catch {
      return false;
    }
  }

  global.PAPERCRAFT_WARDROBE = PAPERCRAFT_WARDROBE;
  global.openPaperDollWardrobe = openPaperDollWardrobe;
  global.renderPaperDollToCanvas = renderPaperDollToCanvas;
  global.PAPERCRAFT_RANK_META = OCCUPATIONS;
  global.preloadPapercraftPlaza = preloadPapercraftPlaza;
  global.mountPapercraftMiiPlaza = mountPapercraftMiiPlaza;
  global.getActivePapercraftPlaza = () => _activeInstance;
})(window);
