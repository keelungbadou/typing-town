// 《紙雕小鎮：打字物語》比照主廣場工藝之三座真 3D 紙雕知識城鎮引擎
// 設計原則：
// 1) 完全比照主小鎮廣場（createValleyGround + P3 折紙山巒 + 真實水彩樹木／花叢／燈柱／帆船／觀星塔／風車／小動物）
// 2) 所有 37 棟知識建築與自然地形（丘陵／晶礦／海灣／迷霧雲）皆採真 3D y=0 接地折紙模型，徹底告別 2D 浮空貼紙與畫在草地的圓圈！
// 3) 正常漫步無棋盤格線；僅於「🏠 佈置」編輯模式浮現柔和地塊光環、建築師金光柱與拖曳搬遷吸附提示。

(function (global) {
  "use strict";

  const GRID_SIZE = 7;
  const TILE_SIZE = 6.6; // 擴大重劃區尺度：每格間距 +57%，建築間留出寬敞石板巷道，角色可自由穿梭！
  const BOARD_SPAN = GRID_SIZE * TILE_SIZE; // 46.2 units
  const HALF_BOARD = BOARD_SPAN / 2; // 23.1 units
  const OVERLAY_SPAN = 56; // 覆蓋 46.2 單位城鎮核心 ＋ 柔和羽化邊緣
  const VALLEY_W = 260;
  const VALLEY_H = 220;

  const DISTRICT_THEMES = {
    science_ecosystem_v1: {
      skyHex: "#d3e8df",
      sceneryStyle: "forest",
      mountainCols: ["#8fa8b8", "#7ba695", "#81ab77"],
      groundBase: "#cde0a8",
      padCol: "rgba(235, 226, 204, 0.88)",
      padEdge: "rgba(130, 114, 86, 0.32)",
      subtitleColor: "#256649",
    },
    english_harbor_v1: {
      skyHex: "#cae1f1",
      sceneryStyle: "harbor",
      mountainCols: ["#8ea7bd", "#739cb3", "#6a91a4"],
      groundBase: "#7cb7cc",
      padCol: "rgba(238, 229, 212, 0.90)",
      padEdge: "rgba(116, 98, 76, 0.34)",
      subtitleColor: "#245c82",
    },
    math_geometry_v1: {
      skyHex: "#ece2cb",
      sceneryStyle: "geometry",
      mountainCols: ["#a2a4b6", "#b6a98a", "#a4b37e"],
      groundBase: "#d6dfa9",
      padCol: "rgba(246, 237, 214, 0.92)",
      padEdge: "rgba(154, 116, 56, 0.38)",
      subtitleColor: "#8a5a14",
    },
  };

  const SKIN_FRAME_ACCENTS = {
    skin_spring_sakura: { petal: "#f4b6c4", accent: "#e88da3", ring: "#fff5f7" },
    skin_summer_ocean:  { petal: "#76c4d8", accent: "#2d7d96", ring: "#eaf8fc" },
    skin_autumn_maple:  { petal: "#e5894b", accent: "#b84e22", ring: "#fff2e4" },
    skin_winter_snow:   { petal: "#cfe2f5", accent: "#5a82aa", ring: "#f4f9ff" },
  };

  function getTheme(districtId) {
    return DISTRICT_THEMES[districtId] || DISTRICT_THEMES.science_ecosystem_v1;
  }

  function tileToWorld(r, c) {
    return {
      x: (c - (GRID_SIZE - 1) / 2) * TILE_SIZE,
      z: (r - (GRID_SIZE - 1) / 2) * TILE_SIZE,
    };
  }

  function worldToTile(wx, wz) {
    const c = Math.floor((wx + HALF_BOARD) / TILE_SIZE);
    const r = Math.floor((wz + HALF_BOARD) / TILE_SIZE);
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    return { r, c, key: `${r},${c}` };
  }

  function drawRoundedRectPath(ctx, x, y, w, h, rad) {
    const r = Math.min(rad, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function makeSimpleRng(seed = 1234) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // =========================================================================
  // 繪製比照主廣場的高解析故事書手繪谷底（每個分鎮僅繪製快取一次，零效能負擔！）
  // =========================================================================
  function createDistrictValleyCanvas(districtId, plazaKit, isMobile = false) {
    const theme = getTheme(districtId);
    const PPU = isMobile ? 6 : 8;
    const W = Math.round(VALLEY_W * PPU);
    const H = Math.round(VALLEY_H * PPU);
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const g = cv.getContext("2d");
    const r = plazaKit?.P2?.rng ? plazaKit.P2.rng(districtId === "english_harbor_v1" ? 8821 : (districtId === "math_geometry_v1" ? 9931 : 7741)) : makeSimpleRng(7741);
    const px = (x) => (x + VALLEY_W / 2) * PPU;
    const pz = (z) => (z + VALLEY_H / 2) * PPU;

    const PEBBLE_COLS = ["#b9afa2", "#cfc6b8", "#c2b8aa", "#dbd2c4", "#afa598"];
    const drawPebbleLane = (pts, widthW, skipFn = null) => {
      g.save();
      g.lineCap = "round";
      g.lineJoin = "round";
      g.strokeStyle = "#aba090";
      g.lineWidth = (widthW + 1.05) * PPU;
      g.beginPath();
      pts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z))));
      g.stroke();
      g.strokeStyle = "#f5efe2";
      g.lineWidth = (widthW + 0.6) * PPU;
      g.stroke();
      g.strokeStyle = "#e3dccf";
      g.lineWidth = widthW * PPU;
      g.stroke();

      const rows = Math.max(3, Math.round(widthW * 1.1));
      for (let s = 0; s < pts.length - 1; s++) {
        const [x0, z0] = pts[s], [x1, z1] = pts[s + 1];
        const segLen = Math.hypot(x1 - x0, z1 - z0);
        const ang = Math.atan2(z1 - z0, x1 - x0);
        const nx = -Math.sin(ang), nz = Math.cos(ang);
        const steps = Math.max(4, Math.floor(segLen / 0.92));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const cx = x0 + (x1 - x0) * t, cz = z0 + (z1 - z0) * t;
          if (skipFn && skipFn(cx, cz)) continue;
          for (let ri = 0; ri < rows; ri++) {
            const frac = (ri + 0.5) / rows - 0.5;
            const off = frac * (widthW * 0.82) + ((k + ri) % 2 ? 0.13 : -0.13);
            const jx = cx + nx * off + (r() - 0.5) * 0.18;
            const jz = cz + nz * off + (r() - 0.5) * 0.18;
            g.save();
            g.translate(px(jx), pz(jz));
            g.rotate(ang + (r() - 0.5) * 0.5);
            const rx = 2.9 + r() * 2.0, ry = 2.1 + r() * 1.4;
            g.fillStyle = PEBBLE_COLS[(k * 3 + ri * 2) % PEBBLE_COLS.length];
            g.strokeStyle = "rgba(116, 102, 86, 0.22)";
            g.lineWidth = 0.8;
            g.beginPath();
            g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
          }
        }
      }
      g.restore();
    };

    const scatterGrassAndFlowers = (count, excludeFn) => {
      g.save();
      for (let i = 0; i < count; i++) {
        const gx = (r() - 0.5) * (VALLEY_W - 14);
        const gz = (r() - 0.5) * (VALLEY_H - 14);
        if (excludeFn && excludeFn(gx, gz)) continue;
        const sx = px(gx), sz = pz(gz);
        g.strokeStyle = i % 3 === 0 ? "#5a7f42" : (i % 2 === 0 ? "#6e9452" : "#80a662");
        g.lineWidth = 1.55;
        g.lineCap = "round";
        const h1 = 4.2 + r() * 4.2;
        const tilt = (r() - 0.5) * 3.2;
        g.beginPath();
        g.moveTo(sx, sz);
        g.lineTo(sx + tilt, sz - h1);
        if (i % 2 === 0) {
          g.moveTo(sx + 3.0, sz + 0.5);
          g.lineTo(sx + 3.0 + tilt + 1.2, sz - h1 * 0.78);
        }
        g.stroke();
        if (i % 14 === 0) {
          const fx = sx + 5.5, fy = sz - 2;
          const pCol = i % 28 === 0 ? "#e56b52" : (i % 42 === 0 ? "#f4c254" : "#fffcf2");
          g.fillStyle = "rgba(62, 88, 44, 0.2)";
          g.beginPath();
          g.ellipse(fx + 1, fy + 1.4, 3.8, 2.0, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = pCol;
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            g.beginPath();
            g.arc(fx + Math.cos(pa) * 2.2, fy + Math.sin(pa) * 1.8, 1.65, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = pCol === "#fffcf2" ? "#f2b84b" : "#fff7d6";
          g.beginPath();
          g.arc(fx, fy, 1.2, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.restore();
    };

    if (theme.sceneryStyle === "harbor") {
      // === ⚓ 英語商業港：蔚藍水彩港灣海面 ＋ 石板港島半島 ＋ 木質碼頭棧橋 ===
      g.fillStyle = "#7cb7cc";
      g.fillRect(0, 0, W, H);
      [
        [-58, -36, 62, 34, "#67a4bd", 0.65],
        [56, -34, 62, 34, "#6aa8c0", 0.65],
        [0, -64, 96, 30, "#5e9ab3", 0.62],
        [-48, 36, 52, 32, "#8fc5d6", 0.58],
        [48, 34, 52, 32, "#8ec4d6", 0.58],
        [0, 6, 46, 34, "#a6d7e4", 0.55], // 淺灣柔光
      ].forEach(([x, z, rx, rz, col, a]) => {
        g.save();
        g.globalAlpha = a;
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(px(x), pz(z), rx * PPU, rz * PPU, (r() - 0.5) * 0.2, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });

      // 手繪海浪波光線
      g.save();
      g.strokeStyle = "rgba(255, 253, 248, 0.55)";
      g.lineWidth = 2.1;
      g.lineCap = "round";
      for (let i = 0; i < (isMobile ? 160 : 240); i++) {
        const wx = (r() - 0.5) * (VALLEY_W - 18);
        const wz = (r() - 0.5) * (VALLEY_H - 18);
        if (Math.hypot(wx * 0.72, (wz - 3) * 0.92) < 25) continue;
        const x0 = px(wx), y0 = pz(wz);
        g.beginPath();
        g.moveTo(x0 - 12, y0);
        g.quadraticCurveTo(x0, y0 - 4, x0 + 12, y0);
        g.stroke();
      }
      g.restore();

      // 港島半島底盤（沙灘淺緣 → 暖石海堤 → 歐式海港石板廣場，擴大容納 46.2×46.2 寬敞街區！）
      const drawIslandPath = (pad) => {
        drawRoundedRectPath(
          g,
          px(-35 - pad),
          pz(-27.5 - pad),
          (70 + pad * 2) * PPU,
          (58 + pad * 2) * PPU,
          (14 + pad) * PPU
        );
      };
      // 淺海沙岸泡浪
      g.fillStyle = "rgba(244, 236, 214, 0.55)";
      drawIslandPath(4.0);
      g.fill();
      g.fillStyle = "#d9c7a4";
      drawIslandPath(2.0);
      g.fill();
      g.fillStyle = "#b8ab9a";
      drawIslandPath(0.7);
      g.fill();
      g.fillStyle = "#ebe3d2";
      drawIslandPath(0);
      g.fill();

      // 港島鋪滿溫潤暖灰石板磚（比照主廣場圓磚手感！）
      g.save();
      drawIslandPath(-0.4);
      g.clip();
      const STONE_COLS = ["#e2d9c8", "#d7cdbb", "#ece4d4", "#cfc4b2"];
      const stepU = 2.4;
      for (let gz = -27; gz <= 31; gz += stepU) {
        const rowOff = (Math.round(gz) % 2) * 1.1;
        for (let gx = -35; gx <= 35; gx += stepU) {
          const sx = px(gx + rowOff), sy = pz(gz);
          g.fillStyle = STONE_COLS[Math.abs(Math.round(gx * 3 + gz * 5)) % STONE_COLS.length];
          g.strokeStyle = "rgba(128, 110, 88, 0.18)";
          g.lineWidth = 0.85;
          drawRoundedRectPath(g, sx - 6.5, sy - 5.5, 13, 11, 2.5);
          g.fill();
          g.stroke();
        }
      }
      // 東西兩側港邊草坪花帶
      g.fillStyle = "rgba(186, 210, 146, 0.65)";
      g.beginPath(); g.ellipse(px(-31.5), pz(-16), 6 * PPU, 9 * PPU, 0.2, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(px(31.5), pz(-16), 6 * PPU, 9 * PPU, -0.2, 0, Math.PI * 2); g.fill();
      g.restore();

      // 木頭碼頭棧橋（北、西、東三座伸入海灣！）
      const drawWoodenPier = (x, z, pw, ph, horiz) => {
        g.save();
        g.fillStyle = "rgba(52, 86, 102, 0.28)";
        g.fillRect(px(x) + 4, pz(z) + 5, pw * PPU, ph * PPU);
        g.fillStyle = "#b88a5b";
        g.fillRect(px(x), pz(z), pw * PPU, ph * PPU);
        g.strokeStyle = "#6e4d2e";
        g.lineWidth = 2.2;
        g.strokeRect(px(x), pz(z), pw * PPU, ph * PPU);
        g.strokeStyle = "rgba(92, 62, 36, 0.45)";
        g.lineWidth = 1.4;
        if (horiz) {
          for (let dx = 1; dx < pw; dx += 1.05) {
            g.beginPath(); g.moveTo(px(x + dx), pz(z)); g.lineTo(px(x + dx), pz(z + ph)); g.stroke();
          }
        } else {
          for (let dz = 1; dz < ph; dz += 1.05) {
            g.beginPath(); g.moveTo(px(x), pz(z + dz)); g.lineTo(px(x + pw), pz(z + dz)); g.stroke();
          }
        }
        g.restore();
      };
      drawWoodenPier(-3.4, -39.5, 6.8, 13.0, false); // 北方海港棧橋
      drawWoodenPier(-47.0, -3.2, 13.0, 6.4, true);  // 西方貿易碼頭
      drawWoodenPier(34.0, -3.2, 13.0, 6.4, true);   // 東方商船碼頭

      // 東西石板港街與南方港口入口大道
      drawPebbleLane([[-35, 0], [-28, 26.8], [0, 27.2], [28, 26.8], [35, 0]], 4.4);
      drawPebbleLane([[0, 27.2], [0, 34.5]], 5.2);
    } else if (theme.sceneryStyle === "geometry") {
      // === 📐 數學幾何城：暖金歐風學院山谷 ＋ 八角暖石天文廣場 ＋ 精緻星盤鑲嵌 ===
      g.fillStyle = "#d5dfa8";
      g.fillRect(0, 0, W, H);
      [
        [-64, -42, 62, 34, "#c2d296", 0.65],
        [64, -40, 62, 34, "#c8d59a", 0.65],
        [-58, 26, 54, 38, "#ebe0ac", 0.56],
        [58, 26, 54, 38, "#efe2b8", 0.56],
        [0, -68, 108, 34, "#bccaa0", 0.62],
        [0, 38, 60, 30, "#dfe2b0", 0.52],
      ].forEach(([x, z, rx, rz, col, a]) => {
        g.save();
        g.globalAlpha = a;
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(px(x), pz(z), rx * PPU, rz * PPU, (r() - 0.5) * 0.22, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });
      if (plazaKit?.addPencilHatching) {
        plazaKit.addPencilHatching(g, 0, 0, W, H, "#8f9a62", 0.16, isMobile ? 280 : 420, r);
      }

      // 外圍草葉與小金花
      scatterGrassAndFlowers(isMobile ? 950 : 1450, (gx, gz) => (
        Math.abs(gx) < 30 && Math.abs(gz - 1) < 28
      ));

      // 石板林蔭大道（環繞 46.2×46.2 寬敞學院廣場，保留 A–G 座標圓石銘牌空間）
      drawPebbleLane([[-120, 4.2], [-30.5, 4.2], [-27.5, 28.0], [27.5, 28.0], [30.5, 4.2], [120, 4.2]], 5.0);
      drawPebbleLane([[0, -56], [0, 96]], 5.6);

      // 中央歐式學院暖石大廣場（圓角大石坪＋淡黃銅星盤紋，絕非格子！）
      g.save();
      drawRoundedRectPath(g, px(-28.6), pz(-27.2), 57.2 * PPU, 55.6 * PPU, 9.5 * PPU);
      g.fillStyle = "#c9ba9c";
      g.fill();
      drawRoundedRectPath(g, px(-27.6), pz(-26.2), 55.2 * PPU, 53.6 * PPU, 8.8 * PPU);
      g.fillStyle = "#f4ecda";
      g.fill();
      drawRoundedRectPath(g, px(-26.6), pz(-25.2), 53.2 * PPU, 51.6 * PPU, 8.2 * PPU);
      g.fillStyle = "#eae0c9";
      g.fill();

      // 精緻同心暖金星盤鑲嵌線（僅做優雅地面裝飾）
      g.strokeStyle = "rgba(182, 138, 64, 0.28)";
      g.lineWidth = 2.0;
      g.beginPath(); g.arc(px(0), pz(0), 23.5 * PPU, 0, Math.PI * 2); g.stroke();
      g.setLineDash([10, 7]);
      g.beginPath(); g.arc(px(0), pz(0), 16.0 * PPU, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.strokeStyle = "rgba(182, 138, 64, 0.16)";
      g.lineWidth = 1.4;
      for (let a = 0; a < 8; a++) {
        const rad = (a / 8) * Math.PI * 2;
        g.beginPath();
        g.moveTo(px(Math.cos(rad) * 5.2), pz(Math.sin(rad) * 5.2));
        g.lineTo(px(Math.cos(rad) * 23.5), pz(Math.sin(rad) * 23.5));
        g.stroke();
      }
      g.restore();
    } else {
      // === 🌿 翡翠生態鎮：100% 比照主廣場之陽光水彩森谷 ＋ 蜿蜒溪流 ＋ 石板林間小徑 ===
      g.fillStyle = "#cde0a8";
      g.fillRect(0, 0, W, H);
      [
        [-64, -44, 62, 34, "#b4cf94", 0.65],
        [64, -44, 62, 34, "#bcd49a", 0.65],
        [-58, 22, 50, 38, "#e1dc9e", 0.45],
        [58, 24, 52, 38, "#ebd1d0", 0.44],
        [0, -68, 108, 34, "#a8c2a4", 0.68],
        [-22, 40, 48, 28, "#bbd598", 0.52],
        [24, 38, 46, 28, "#c0d89e", 0.5],
      ].forEach(([x, z, rx, rz, col, a]) => {
        g.save();
        g.globalAlpha = a;
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(px(x), pz(z), rx * PPU, rz * PPU, (r() - 0.5) * 0.25, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });
      if (plazaKit?.addPencilHatching) {
        plazaKit.addPencilHatching(g, 0, 0, W, H, "#7c9e64", 0.19, isMobile ? 300 : 460, r);
      }

      const isNearRiver = (cx, cz) => Math.abs(cz - (-32.5 + Math.sin(cx * 0.055) * 1.4)) < 5.6;

      // 滿滿手繪草葉與五瓣小花（跟主廣場一模一樣！）
      scatterGrassAndFlowers(isMobile ? 1200 : 1850, (gx, gz) => (
        isNearRiver(gx, gz) ||
        (Math.abs(gx) < 3.8 && gz > 23) ||
        (Math.abs(gz - 27.0) < 3.6 && Math.abs(gx) < 32)
      ));

      // 石板村莊環城大道（寬敞環繞 46.2×46.2 生態聚落，連接北岸拱橋與南入口！）
      drawPebbleLane([[-120, 4.2], [-31.5, 4.2], [-27.5, 26.8], [0, 27.2], [27.5, 26.8], [31.5, 4.2], [120, 4.2]], 5.4, isNearRiver);
      drawPebbleLane([[0, -56], [0, -24.5]], 5.6, isNearRiver);
      drawPebbleLane([[0, 27.2], [0, 96]], 6.0, isNearRiver);

      // 村莊北側蜿蜒水彩溪流（與主廣場完全同款五層畫法！）
      const riverPts = [
        [-128, -31.5], [-88, -34.0], [-48, -31.0], [-18, -33.0], [0, -32.5], [22, -34.0], [58, -31.0], [92, -33.5], [128, -31.0],
      ];
      const strokeRiver = (col, widthW) => {
        g.save();
        g.strokeStyle = col;
        g.lineWidth = widthW * PPU;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.beginPath();
        riverPts.forEach(([x, z], i) => (i ? g.lineTo(px(x), pz(z)) : g.moveTo(px(x), pz(z))));
        g.stroke();
        g.restore();
      };
      strokeRiver("#c5b190", 9.6);
      strokeRiver("#efe6d2", 8.4);
      strokeRiver("#7ec0d1", 7.0);
      strokeRiver("#a9dce8", 3.6);
      g.save();
      g.strokeStyle = "rgba(255,253,248,0.82)";
      g.lineWidth = 2.2;
      g.lineCap = "round";
      for (let x = -118; x <= 118; x += 6.2) {
        const rz = -32.5 + Math.sin(x * 0.055) * 1.4;
        g.beginPath();
        g.moveTo(px(x - 1.7), pz(rz));
        g.lineTo(px(x + 1.7), pz(rz + 0.2));
        g.stroke();
      }
      g.restore();
    }

    // 柔和水彩紙纖維疊紋（柔和不刺眼）
    g.save();
    g.globalAlpha = 0.045;
    g.fillStyle = "#8a7254";
    for (let i = 0; i < 480; i++) {
      g.fillRect(r() * W, r() * H, 2 + r() * 5, 1.2);
    }
    g.restore();

    return cv;
  }

  // =========================================================================
  // 繪製「去格子化」城鎮核心動態地景覆蓋層（38×38 單位 / 1024×1024px 超高銳度）
  //   - 連貫自然溪流、柔和山丘、海灣沙灘、晶礦岩堆、建築暖石庭院基座
  //   - 完全沒有棋盤方格框線！空地自然融入主谷草地／海港石板／學院廣場！
  // =========================================================================
  function paintDistrictTownOverlay(canvas, snapshot) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!snapshot?.district || !snapshot?.dState) return;

    const dist = snapshot.district;
    const dState = snapshot.dState;
    const evalRes = snapshot.evalRes;
    const theme = getTheme(dist.districtId);
    const skin = SKIN_FRAME_ACCENTS[snapshot.skinId] || null;
    const ppu = W / OVERLAY_SPAN;
    const toPx = (u) => (u + OVERLAY_SPAN / 2) * ppu;
    const tMap = dist.terrainMap || [];
    const rng = makeSimpleRng(4117);

    const isUnlocked = (r, c) => Boolean(dState.unlockedCells?.[`${r},${c}`]);
    const terrAt = (r, c) => (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE && tMap[r]?.[c]) || "plain";

    // 1) 完整 7×7 格線石板道路網（全 8 條橫線＋8 條直線皆為溫潤紙雕小鎮道路，建築前不再額外畫突兀小路！）
    const drawGridRoad = (x1, y1, x2, y2, wU = 1.18, alpha = 0.90) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(176, 156, 126, 0.88)";
      ctx.lineWidth = (wU + 0.36) * ppu;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = "rgba(248, 241, 226, 0.94)";
      ctx.lineWidth = (wU + 0.14) * ppu;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = theme.sceneryStyle === "harbor" ? "#ded3be" : (theme.sceneryStyle === "geometry" ? "#f0e5cc" : "#e9dec6");
      ctx.lineWidth = wU * ppu;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.restore();
    };
    const roadStartPx = toPx(-HALF_BOARD);
    const roadEndPx = toPx(HALF_BOARD);
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pU = -HALF_BOARD + i * TILE_SIZE;
      const pPx = toPx(pU);
      const isOuter = i === 0 || i === GRID_SIZE;
      const wU = isOuter ? 1.38 : 1.08;
      drawGridRoad(roadStartPx, pPx, roadEndPx, pPx, wU, 0.92);
      drawGridRoad(pPx, roadStartPx, pPx, roadEndPx, wU, 0.92);
    }
    // 路面手繪小圓石點綴（使用固定種子避免建造時石頭跳動）
    {
      const pebbleRng = makeSimpleRng(9127);
      ctx.save();
      for (let i = 0; i <= GRID_SIZE; i++) {
        const pU = -HALF_BOARD + i * TILE_SIZE;
        const pPx = toPx(pU);
        for (let u = -HALF_BOARD + 1.0; u <= HALF_BOARD - 1.0; u += 2.2) {
          const j1 = (pebbleRng() - 0.5) * 0.28;
          ctx.fillStyle = pebbleRng() > 0.45 ? "rgba(255, 250, 238, 0.58)" : "rgba(190, 172, 142, 0.46)";
          ctx.beginPath();
          ctx.ellipse(toPx(u), pPx + j1 * ppu, 0.34 * ppu, 0.24 * ppu, (pebbleRng() - 0.5) * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(pPx + j1 * ppu, toPx(u), 0.24 * ppu, 0.34 * ppu, (pebbleRng() - 0.5) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 十字路口柔和圓角石坪
      for (let r = 0; r <= GRID_SIZE; r++) {
        for (let c = 0; c <= GRID_SIZE; c++) {
          const ix = toPx(-HALF_BOARD + c * TILE_SIZE);
          const iy = toPx(-HALF_BOARD + r * TILE_SIZE);
          ctx.fillStyle = theme.sceneryStyle === "harbor" ? "#d9ceba" : (theme.sceneryStyle === "geometry" ? "#ece0c5" : "#e5d9bf");
          ctx.beginPath();
          ctx.arc(ix, iy, 0.88 * ppu, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 1.5) 連貫自然溪流（繪於路網上層保留完整自然水路，並在橫向格線交界處補上可愛小木橋！）
    const riverNodes = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (isUnlocked(r, c) && terrAt(r, c) === "river") {
          riverNodes.push({ r, c, ...tileToWorld(r, c) });
        }
      }
    }
    if (riverNodes.length > 0) {
      const drawRiverLayer = (col, widthU) => {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = widthU * ppu;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const n of riverNodes) {
          const x0 = toPx(n.x), y0 = toPx(n.z);
          ctx.beginPath();
          ctx.arc(x0, y0, (widthU * 0.5) * ppu, 0, Math.PI * 2);
          ctx.fill();
          if (isUnlocked(n.r, n.c + 1) && terrAt(n.r, n.c + 1) === "river") {
            const p2 = tileToWorld(n.r, n.c + 1);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(toPx(p2.x), toPx(p2.z)); ctx.stroke();
          }
          if (isUnlocked(n.r + 1, n.c) && terrAt(n.r + 1, n.c) === "river") {
            const p2 = tileToWorld(n.r + 1, n.c);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(toPx(p2.x), toPx(p2.z)); ctx.stroke();
          }
        }
        ctx.restore();
      };
      drawRiverLayer("rgba(197, 177, 144, 0.92)", 3.9);
      drawRiverLayer("rgba(239, 230, 210, 0.94)", 3.45);
      drawRiverLayer("#79bed0", 2.9);
      drawRiverLayer("#a7dce8", 1.5);
      // 水面柔和波光短線
      ctx.save();
      ctx.strokeStyle = "rgba(255, 253, 248, 0.85)";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      for (const n of riverNodes) {
        const cx = toPx(n.x), cy = toPx(n.z);
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 10); ctx.lineTo(cx + 12, cy - 10);
        ctx.moveTo(cx - 8, cy + 12); ctx.lineTo(cx + 24, cy + 12);
        ctx.stroke();
      }
      ctx.restore();
      // 若兩格縱向／橫向溪流相接，於跨越格線道路處繪製精緻木板小橋
      const drawPlankBridge = (cx, cy, horizontal) => {
        ctx.save();
        ctx.translate(cx, cy);
        if (!horizontal) ctx.rotate(Math.PI / 2);
        const bw = 4.2 * ppu, bh = 1.46 * ppu;
        ctx.fillStyle = "rgba(62, 74, 82, 0.24)";
        ctx.fillRect(-bw / 2, -bh / 2 + 4, bw, bh);
        ctx.fillStyle = "#c89d6c";
        ctx.strokeStyle = "#6e4e2e";
        ctx.lineWidth = 2.0;
        ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
        ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);
        ctx.strokeStyle = "rgba(110, 78, 46, 0.45)";
        ctx.lineWidth = 1.2;
        for (let px0 = -bw / 2 + 10; px0 < bw / 2 - 4; px0 += 9) {
          ctx.beginPath(); ctx.moveTo(px0, -bh / 2); ctx.lineTo(px0, bh / 2); ctx.stroke();
        }
        ctx.fillStyle = "#8a5f38";
        ctx.fillRect(-bw / 2, -bh / 2 - 2, bw, 4);
        ctx.fillRect(-bw / 2, bh / 2 - 2, bw, 4);
        ctx.restore();
      };
      for (const n of riverNodes) {
        if (isUnlocked(n.r + 1, n.c) && terrAt(n.r + 1, n.c) === "river") {
          const midZ = n.z + TILE_SIZE * 0.5;
          drawPlankBridge(toPx(n.x), toPx(midZ), true);
        }
        if (isUnlocked(n.r, n.c + 1) && terrAt(n.r, n.c + 1) === "river") {
          const midX = n.x + TILE_SIZE * 0.5;
          drawPlankBridge(toPx(midX), toPx(n.z), false);
        }
      }
    }

    // 2) 已建建築暖石庭院基座（自然地形改採真 3D 丘陵／晶礦／海灣木樁，迷霧改採 3D 立體雲團！）
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isUnlocked(r, c)) continue;
        const k = `${r},${c}`;
        const placed = dState.placed?.[k];
        if (!placed?.buildingId) continue;
        const center = tileToWorld(r, c);
        const cx = toPx(center.x);
        const cy = toPx(center.z);
        const tr = evalRes?.tileResults?.[k];

        ctx.save();
        if (tr && !tr.active) {
          const wg = ctx.createRadialGradient(cx, cy, 0.8 * ppu, cx, cy, 2.9 * ppu);
          wg.addColorStop(0, "rgba(222, 90, 44, 0.36)");
          wg.addColorStop(0.72, "rgba(222, 90, 44, 0.14)");
          wg.addColorStop(1, "rgba(222, 90, 44, 0)");
          ctx.fillStyle = wg;
          ctx.beginPath(); ctx.arc(cx, cy, 2.9 * ppu, 0, Math.PI * 2); ctx.fill();
        } else {
          const sg = ctx.createRadialGradient(cx, cy, 0.7 * ppu, cx, cy, 2.8 * ppu);
          sg.addColorStop(0, "rgba(74, 88, 62, 0.22)");
          sg.addColorStop(0.66, theme.padCol);
          sg.addColorStop(1, "rgba(235, 226, 204, 0)");
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.ellipse(cx, cy + 2, 2.65 * ppu, 2.35 * ppu, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    // 3) 若啟用季節皮膚：於城鎮外緣灑上細緻季節花瓣／雪花／楓葉點綴（不畫方框！）
    if (skin) {
      ctx.save();
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const rad = (24.0 + (i % 3) * 1.1) * ppu;
        const px0 = W / 2 + Math.cos(a) * rad;
        const py0 = H / 2 + Math.sin(a) * rad;
        ctx.fillStyle = i % 2 === 0 ? skin.petal : skin.ring;
        ctx.beginPath();
        ctx.ellipse(px0, py0, 7, 4.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4) 數學幾何城：於暖石廣場邊緣清晰鑲嵌大型圓石座標銘牌（A–G / 1–7）
    if (theme.sceneryStyle === "geometry") {
      ctx.save();
      const cols = ["A", "B", "C", "D", "E", "F", "G"];
      ctx.font = '900 22px "Outfit", "Noto Sans TC", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const drawPlaque = (txt, x, y) => {
        ctx.fillStyle = "rgba(92, 59, 18, 0.16)";
        ctx.beginPath(); ctx.arc(x, y + 2, 19, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fffaf0";
        ctx.strokeStyle = "#a8782c";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#4d2f0c";
        ctx.fillText(txt, x, y + 1);
      };
      const southY = toPx(HALF_BOARD + 1.45);
      const westX = toPx(-HALF_BOARD - 1.65);
      for (let i = 0; i < GRID_SIZE; i++) {
        const pt = tileToWorld(0, i);
        drawPlaque(cols[i], toPx(pt.x), southY);
        const pr = tileToWorld(i, 0);
        drawPlaque(String(i + 1), westX, toPx(pr.z));
      }
      ctx.restore();
    }

    // 5) 英語商業港：於石板港島南緣鑲嵌優雅黃銅語序引導（S 主詞 → V 動詞 → O 受詞）
    if (theme.sceneryStyle === "harbor") {
      ctx.save();
      const ribbonY = toPx(HALF_BOARD + 1.25);
      const xS = toPx(-13.2);
      const xV = toPx(0);
      const xO = toPx(13.2);

      ctx.strokeStyle = "rgba(44, 96, 130, 0.42)";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(xS + 58, ribbonY);
      ctx.lineTo(xO - 58, ribbonY);
      ctx.stroke();
      ctx.setLineDash([]);

      const drawArrowHead = (ax, ay) => {
        ctx.fillStyle = "rgba(44, 96, 130, 0.65)";
        ctx.beginPath();
        ctx.moveTo(ax + 10, ay);
        ctx.lineTo(ax - 7, ay - 9);
        ctx.lineTo(ax - 7, ay + 9);
        ctx.closePath();
        ctx.fill();
      };
      drawArrowHead((xS + xV) / 2, ribbonY);
      drawArrowHead((xV + xO) / 2, ribbonY);

      const drawSvoChip = (label, cx, cy, col) => {
        const cw = 112;
        const ch = 36;
        ctx.fillStyle = "rgba(38, 68, 92, 0.14)";
        drawRoundedRectPath(ctx, cx - cw / 2, cy - ch / 2 + 2, cw, ch, 18);
        ctx.fill();
        ctx.fillStyle = "#fffdf6";
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        drawRoundedRectPath(ctx, cx - cw / 2, cy - ch / 2, cw, ch, 18);
        ctx.fill();
        ctx.stroke();
        ctx.font = '800 18px "Outfit", "Noto Sans TC", sans-serif';
        ctx.fillStyle = col;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, cx, cy + 1);
      };
      drawSvoChip("S 主詞", xS, ribbonY, "#27668a");
      drawSvoChip("V 動詞", xV, ribbonY, "#b55d2c");
      drawSvoChip("O 受詞", xO, ribbonY, "#2c7356");
      ctx.restore();
    }
  }

  // =========================================================================
  // 建置每座分鎮的真實 3D 紙雕遠景與城鎮環景（全用主廣場同款 P3 / 水彩素材！）
  // =========================================================================
  function buildDistrictScenery(THREE, districtId, plazaKit) {
    const theme = getTheme(districtId);
    const group = new THREE.Group();
    group.name = `scenery_${districtId}`;
    const animated = []; // { obj, kind, baseY, baseZ, phase, yaw }

    const place = (obj, x, z, sc = 1, yaw = 0, animKind = "", yOff = 0) => {
      if (!obj) return null;
      obj.position.set(x, yOff, z);
      obj.rotation.y = yaw;
      if (sc !== 1) obj.scale.setScalar(sc);
      group.add(obj);
      if (animKind) {
        animated.push({ obj, kind: animKind, baseY: yOff, baseX: x, baseZ: z, yaw, phase: (x * 0.37 + z * 0.21) });
      }
      return obj;
    };

    // 1) 三層全景折紙水彩山巒（100% 比照主小鎮廣場！）
    if (plazaKit?.makeMountain) {
      const [cFar, cMid, cNear] = theme.mountainCols;
      const m1 = plazaKit.makeMountain(
        [[-260, 0], [-225, 20], [-185, 11], [-145, 26], [-108, 12], [-72, 24], [-36, 13], [4, 28], [46, 13], [88, 25], [128, 12], [168, 23], [212, 13], [260, 0]],
        cFar, -92, theme.sceneryStyle !== "geometry", 1511
      );
      const m2 = plazaKit.makeMountain(
        [[-248, 0], [-204, 15], [-160, 8], [-118, 19], [-78, 9], [-38, 17.5], [0, 8.5], [40, 18], [84, 9.5], [126, 19], [170, 9], [214, 16], [248, 0]],
        cMid, -72, false, 1622
      );
      const m3 = plazaKit.makeMountain(
        [[-236, 0], [-188, 10.5], [-142, 6], [-96, 13], [-52, 6.5], [-10, 11.5], [34, 6.2], [78, 12.5], [124, 6.5], [174, 11.5], [236, 0]],
        cNear, -54, false, 1733
      );
      group.add(m1, m2, m3);
    }

    if (plazaKit?.makeTree && plazaKit?.makeProp) {
      if (theme.sceneryStyle === "harbor") {
        // === ⚓ 英語商業港：5 艘真實 3D 紙雕帆船、海港市集攤、貨箱、街燈、花槽、海畔樹木與貓狗 ===
        [
          [-46, -28, 1.18, 0.35], [46, -26, 1.24, -0.45], [-49, 18, 1.08, 0.5],
          [48, 20, 1.12, -0.4], [18, -42, 1.08, -0.25],
        ].forEach(([x, z, sc, yaw]) => {
          place(plazaKit.makeProp("boat"), x, z, sc, yaw, "boat", 0.08);
        });

        place(plazaKit.makeProp("stall", 961), -30.5, -19.5, 1.0, 0.25);
        place(plazaKit.makeProp("stall", 962), 30.5, -19.5, 1.0, -0.25);
        [[-39, -1.5], [39.5, -1.8], [-32, -22.5], [32, -22.5], [-3.8, -33.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("crate", 930 + i * 2), x, z, 1.08, i % 2 ? -0.3 : 0.25);
        });

        [[-27.5, -24.5], [27.5, -24.5], [-27.5, 27.5], [27.5, 27.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("lamp", 851 + i * 3), x, z, 0.98, 0.2);
        });
        [[-43, -3.5], [43, -3.5], [-4.8, -31]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("hangLantern", 875 + i * 2), x, z, 1.0, i === 0 ? 0.2 : -0.2);
        });
        place(plazaKit.makeProp("bench"), -14.5, 28.5, 1.0, 0.12);
        place(plazaKit.makeProp("bench"), 14.5, 28.5, 1.0, -0.12);
        [[-30.5, 23.5], [30.5, 23.5], [-31.5, -12.5], [31.5, -12.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("planter", 938 + i), x, z, 1.0, i % 2 ? -0.2 : 0.2);
        });
        [
          ["pine", -33.5, -22.5, 1.2], ["sakura", 33.5, -21.8, 1.18],
          ["matcha", -34.5, 19.5, 1.14], ["ginkgo", 34.5, 19.8, 1.16],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 760 + i), x, z, sc, i % 2 ? -0.2 : 0.2));
        [[-31.5, -15.5, "flowerA"], [31.5, -15.5, "flowerB"], [-29.5, 26.8, "bushA"], [29.5, 26.8, "bushB"]].forEach(([x, z, k], i) => {
          place(plazaKit.makeProp(k), x, z, 0.98, i % 2 ? -0.15 : 0.15);
        });
        place(plazaKit.makeProp("cat"), -18.5, 27.5, 1.0, 0.2);
        place(plazaKit.makeProp("dog"), 18.8, 27.5, 1.0, -0.2);
      } else if (theme.sceneryStyle === "geometry") {
        // === 📐 數學幾何城：觀星塔、鐘樓、涼亭、銀杏林、噴泉、街燈與咖啡座 ===
        place(plazaKit.makeProp("clocktower"), -33.5, -25.5, 0.96, 0.18);
        place(plazaKit.makeProp("observatory", 303), 33.5, -25.5, 1.05, -0.18);
        place(plazaKit.makeProp("gazebo"), 34.5, 21.5, 0.98, -0.28);
        place(plazaKit.makeProp("miniPond"), -34.5, 21.5, 1.1, 0);

        [
          ["ginkgo", -44, -29, 1.38], ["pine", -18, -36, 1.46], ["ginkgo", 18, -36, 1.42],
          ["matcha", 44, -29, 1.38], ["sakura", -44, -6, 1.3], ["ginkgo", 44, -6, 1.32],
          ["matcha", -42, 24, 1.28], ["ginkgo", 43, 25, 1.28], ["pine", -54, -40, 1.62],
          ["pine", 54, -40, 1.62], ["ginkgo", -30, -42, 1.5], ["matcha", 30, -42, 1.5],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 780 + i), x, z, sc, i % 2 ? -0.22 : 0.22));

        [[-27.5, -24.8], [27.5, -24.8], [-27.5, 26.8], [27.5, 26.8]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("lamp", 856 + i * 3), x, z, 0.98, 0.2);
        });
        place(plazaKit.makeProp("bench"), -14.2, 28.5, 1.0, 0.1);
        place(plazaKit.makeProp("bench"), 14.2, 28.5, 1.0, -0.1);
        place(plazaKit.makeProp("table"), -31.5, 13.5, 1.0, 0.15);
        place(plazaKit.makeProp("table"), 31.8, 13.5, 1.0, -0.15);
        [[-20, 28.2], [20, 28.2], [-29.5, -14.5], [29.5, -14.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("planter", 942 + i), x, z, 1.0, i % 2 ? -0.2 : 0.2);
        });
        [[-36, -15, "bushA"], [36, -15, "bushB"], [-38, 14, "flowerA"], [38, 14, "flowerB"]].forEach(([x, z, k], i) => {
          place(plazaKit.makeProp(k), x, z, 1.0, i % 2 ? -0.16 : 0.16);
        });
        place(plazaKit.makeProp("cat"), -22.5, 27.8, 1.0, 0.2);
        place(plazaKit.makeProp("rabbit"), 22.5, 27.8, 1.0, -0.2);
      } else {
        // === 🌿 翡翠生態鎮：100% 主廣場森谷風貌（拱橋、風車、木屋、松櫻林、蘆葦野鴨、森林小動物！）===
        if (plazaKit.makeBridge) {
          place(plazaKit.makeBridge(166), 0, -32.5, 1.02, 1.57);
        }
        place(plazaKit.makeProp("windmill"), 34.5, -24.5, 1.02, -0.25);
        place(plazaKit.makeProp("cabin", 248), -35.5, -24.5, 0.98, 0.22);

        [
          ["pine", -46, -40, 1.55], ["pine", -25, -42, 1.52], ["ginkgo", -12, -40, 1.4],
          ["sakura", 13, -41, 1.42], ["pine", 26, -42, 1.56], ["pine", 46, -40, 1.55],
          ["matcha", -43, -18, 1.34], ["sakura", 43, -17, 1.34], ["ginkgo", -42, 6, 1.28],
          ["matcha", 42, 6, 1.28], ["sakura", -40, 23, 1.26], ["pine", 41, 23, 1.32],
          ["pine", -54, -14, 1.54], ["pine", 54, -14, 1.54],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 740 + i), x, z, sc, i % 2 ? -0.22 : 0.22));

        [[-22, -29.0], [-10, -28.8], [10.5, -28.8], [22.5, -29.2], [-30, -35.6], [30, -35.8]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("reed"), x, z, 1.0 + (i % 3) * 0.1, i % 2 ? 0.16 : -0.16);
        });
        [[-16.5, -32.6], [14.5, -32.8], [36.5, -31.8]].forEach(([x, z]) => {
          place(plazaKit.makeProp("duck"), x, z, 0.98, 0.1, "duck", 0.08);
        });

        [
          [-30, -20, "bushA"], [29.5, -19.5, "berry"], [-34, 16.5, "flowerA"], [34, 16.5, "flowerB"],
          [-18, 28.0, "bushB"], [18, 28.0, "bushA"], [-38, -4.5, "berry"], [38, -4.5, "flowerA"],
        ].forEach(([x, z, k], i) => place(plazaKit.makeProp(k), x, z, 1.0, i % 2 ? -0.15 : 0.15));
        [[-32.5, -14.5], [32.5, -14.5], [-35.5, 22.5], [35.5, 22.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("rock"), x, z, 1.0, i % 2 ? 0.2 : -0.2);
          place(plazaKit.makeProp("mushroom"), x + (i % 2 ? -1.2 : 1.2), z + 0.45, 0.95, 0.1);
        });
        place(plazaKit.makeProp("sunflower"), -37, 17.5, 1.08, 0.16);
        place(plazaKit.makeProp("sunflower"), 37, 17.2, 1.08, -0.16);
        place(plazaKit.makeProp("fence"), -36.5, -12.5, 1.05, 0.15);
        place(plazaKit.makeProp("fence"), 36.5, -12.5, 1.05, -0.15);
        place(plazaKit.makeProp("cart"), -29.5, 22.5, 1.02, 0.22);
        place(plazaKit.makeProp("bench"), -13.5, 28.6, 1.02, 0.12);
        place(plazaKit.makeProp("bench"), 13.5, 28.6, 1.02, -0.12);
        [[-27.5, -23.5], [27.5, -23.5], [-27.5, 27.2], [27.5, 27.2]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("hangLantern", 875 + i * 2), x, z, 1.02, i % 2 ? -0.22 : 0.22);
        });

        place(plazaKit.makeProp("deer"), -36.5, 11.8, 1.02, 0.25);
        place(plazaKit.makeProp("sheep"), 36.2, 11.4, 1.02, -0.2);
        place(plazaKit.makeProp("rabbit"), -21.5, 27.2, 1.02, 0.2);
        place(plazaKit.makeProp("fox"), 25.5, -22.5, 1.02, -0.22);
      }
    }

    const update = (elapsed) => {
      for (const a of animated) {
        if (a.kind === "boat") {
          a.obj.position.y = a.baseY + Math.sin(elapsed * 1.65 + a.phase) * 0.18;
          a.obj.rotation.z = Math.sin(elapsed * 1.25 + a.phase) * 0.055;
        } else if (a.kind === "duck") {
          a.obj.position.x = a.baseX + Math.sin(elapsed * 0.6 + a.phase) * 1.4;
          a.obj.position.y = a.baseY + Math.sin(elapsed * 2.4 + a.phase) * 0.05;
        }
      }
    };

    const dispose = () => {
      plazaKit?.unregisterSubtree?.(group);
      const shared = plazaKit?.sharedMats;
      const sharedTexs = plazaKit?.sharedTexs;
      const isShared = (m) => Boolean(m && ((shared && shared.has(m)) || plazaKit?.isSharedMat?.(m)));
      const disposedGeos = new Set();
      const disposedMats = new Set();
      group.traverse((o) => {
        if (o.geometry && o.geometry.dispose && !disposedGeos.has(o.geometry)) {
          disposedGeos.add(o.geometry);
          try { o.geometry.dispose(); } catch {}
        }
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (!m || isShared(m) || disposedMats.has(m)) return;
            disposedMats.add(m);
            try {
              if (m.map && !(sharedTexs && sharedTexs.has(m.map))) m.map.dispose?.();
              m.dispose();
            } catch {}
          });
        }
      });
    };

    return { group, update, dispose };
  }

  // =========================================================================
  // 主工廠：建立真 3D 知識城鎮實景控制器（無 3D 路牌、全 3D y=0 折紙建築與地形）
  // =========================================================================
  function createDistrictWorld3D({ THREE, paper, scene, getAniso, isMobile = false, plazaKit = null, modelFactory = null }) {
    const safeAniso = () => (typeof getAniso === "function" ? getAniso() : 4);
    const valleyCache = new Map(); // districtId -> { mesh, tex, mat, geo }
    const sceneryCache = new Map(); // districtId -> { group, update, dispose }
    let activeViewId = "plaza";
    let activeScenery = null;
    let isEditMode = false;
    let lastSnapshot = null;

    // 知識城鎮獨立 3D 舞台
    const districtStage = new THREE.Group();
    districtStage.name = "knowledgeDistrictStage";
    districtStage.visible = false;
    scene.add(districtStage);

    // 城鎮核心動態地景覆蓋層（38×38 單位 / 1024px 超高清晰度透明貼圖，與底層山谷無縫融合！）
    const overlayCanvas = document.createElement("canvas");
    overlayCanvas.width = 1024;
    overlayCanvas.height = 1024;
    const overlayTex = new THREE.CanvasTexture(overlayCanvas);
    overlayTex.colorSpace = THREE.SRGBColorSpace;
    overlayTex.anisotropy = safeAniso();
    const overlayGeo = new THREE.PlaneGeometry(OVERLAY_SPAN, OVERLAY_SPAN);
    const overlayMat = new THREE.MeshLambertMaterial({
      map: overlayTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const overlayMesh = new THREE.Mesh(overlayGeo, overlayMat);
    overlayMesh.rotation.x = -Math.PI / 2;
    overlayMesh.position.y = 0.035;
    overlayMesh.receiveShadow = true;
    districtStage.add(overlayMesh);

    const ensureDistrictBackdrop = (districtId) => {
      for (const [id, rec] of valleyCache.entries()) {
        rec.mesh.visible = (id === districtId);
      }
      if (!valleyCache.has(districtId)) {
        const cv = createDistrictValleyCanvas(districtId, plazaKit, isMobile);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = safeAniso();
        const geo = new THREE.PlaneGeometry(VALLEY_W, VALLEY_H);
        const mat = new THREE.MeshLambertMaterial({
          map: tex,
          normalMap: paper?.normalMap || null,
          normalScale: new THREE.Vector2(0.18, 0.18),
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.receiveShadow = true;
        districtStage.add(mesh);
        valleyCache.set(districtId, { mesh, tex, mat, geo });
      }
      for (const [id, sc] of sceneryCache.entries()) {
        sc.group.visible = (id === districtId);
      }
      if (!sceneryCache.has(districtId)) {
        const sc = buildDistrictScenery(THREE, districtId, plazaKit);
        districtStage.add(sc.group);
        sceneryCache.set(districtId, sc);
      }
      activeScenery = sceneryCache.get(districtId) || null;
    };

    // 精巧圓形 ⚠️ 停擺警示針（不遮蓋建築本體！）
    const warnCanvas = document.createElement("canvas");
    warnCanvas.width = 96;
    warnCanvas.height = 96;
    {
      const wc = warnCanvas.getContext("2d");
      wc.beginPath();
      wc.arc(48, 48, 40, 0, Math.PI * 2);
      wc.fillStyle = "#fff4eb";
      wc.fill();
      wc.lineWidth = 7;
      wc.strokeStyle = "#c84b1d";
      wc.stroke();
      wc.font = '900 44px "Noto Sans TC", sans-serif';
      wc.textAlign = "center";
      wc.textBaseline = "middle";
      wc.fillText("⚠️", 48, 51);
    }
    const warnPinTex = new THREE.CanvasTexture(warnCanvas);
    warnPinTex.colorSpace = THREE.SRGBColorSpace;
    warnPinTex.generateMipmaps = false;
    warnPinTex.minFilter = THREE.LinearFilter;
    const warnPinGeo = new THREE.PlaneGeometry(1.15, 1.15);
    const warnPinMat = new THREE.MeshBasicMaterial({
      map: warnPinTex,
      transparent: true,
      alphaTest: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // 滑鼠／觸控懸停地塊高亮（僅編輯模式或游標指向地塊時浮現！）
    const hoverCanvas = document.createElement("canvas");
    hoverCanvas.width = 128;
    hoverCanvas.height = 128;
    {
      const hctx = hoverCanvas.getContext("2d");
      drawRoundedRectPath(hctx, 10, 10, 108, 108, 22);
      hctx.lineWidth = 8;
      hctx.strokeStyle = "#f2b830";
      hctx.stroke();
      hctx.fillStyle = "rgba(255, 245, 200, 0.22)";
      hctx.fill();
    }
    const hoverTex = new THREE.CanvasTexture(hoverCanvas);
    hoverTex.colorSpace = THREE.SRGBColorSpace;
    const hoverFrameGeo = new THREE.PlaneGeometry(TILE_SIZE - 0.16, TILE_SIZE - 0.16);
    const hoverFrameMat = new THREE.MeshBasicMaterial({ map: hoverTex, transparent: true, depthWrite: false });
    const hoverFrameMesh = new THREE.Mesh(hoverFrameGeo, hoverFrameMat);
    hoverFrameMesh.rotation.x = -Math.PI / 2;
    hoverFrameMesh.position.y = 0.085;
    hoverFrameMesh.visible = false;
    districtStage.add(hoverFrameMesh);

    // === 編輯模式專屬：柔和 7×7 暗線網格 + 綠／橘／紅／藍／金擺放光環 ===
    const placementGuidesGroup = new THREE.Group();
    placementGuidesGroup.name = "districtPlacementGuides";
    placementGuidesGroup.visible = false;
    districtStage.add(placementGuidesGroup);

    const gridLinePts = [];
    for (let i = 0; i <= GRID_SIZE; i++) {
      const p = -HALF_BOARD + i * TILE_SIZE;
      gridLinePts.push(new THREE.Vector3(-HALF_BOARD, 0.06, p), new THREE.Vector3(HALF_BOARD, 0.06, p));
      gridLinePts.push(new THREE.Vector3(p, 0.06, -HALF_BOARD), new THREE.Vector3(p, 0.06, HALF_BOARD));
    }
    const gridLinesGeo = new THREE.BufferGeometry().setFromPoints(gridLinePts);
    const gridLinesMat = new THREE.LineBasicMaterial({ color: "#8c6d42", transparent: true, opacity: 0.06, depthWrite: false });
    const gridLinesMesh = new THREE.LineSegments(gridLinesGeo, gridLinesMat);
    placementGuidesGroup.add(gridLinesMesh);

    // 清爽不雜亂的放置指示：可建格僅顯示柔和翠綠小圓點（避免 35 個大粗綠圈洗版！）
    const guideOkDotGeo = new THREE.CircleGeometry(0.68, 20);
    guideOkDotGeo.rotateX(-Math.PI / 2);
    const guideDiscGeo = new THREE.RingGeometry(1.52, 2.02, 24);
    guideDiscGeo.rotateX(-Math.PI / 2);
    const guideFillGeo = new THREE.CircleGeometry(1.96, 24);
    guideFillGeo.rotateX(-Math.PI / 2);
    const GUIDE_PALETTES = {
      ok:       { ring: "#249e6b", fill: "#34d399", op: 0.56, dotOnly: true },
      warn:     { ring: "#d97706", fill: "#fbbf24", op: 0.22 },
      bad:      { ring: "#c84034", fill: "#f87171", op: 0.18 },
      fog:      { ring: "#3b82a6", fill: "#7dd3fc", op: 0.24 },
      selected: { ring: "#b45309", fill: "#fde047", op: 0.30 },
    };
    const guideMatMap = {};
    Object.entries(GUIDE_PALETTES).forEach(([k, v]) => {
      guideMatMap[k] = {
        ring: new THREE.MeshBasicMaterial({ color: v.ring, transparent: true, opacity: k === "bad" ? 0.52 : 0.78, depthWrite: false, side: THREE.DoubleSide }),
        fill: new THREE.MeshBasicMaterial({ color: v.fill, transparent: true, opacity: v.op, depthWrite: false, side: THREE.DoubleSide }),
        dotOnly: Boolean(v.dotOnly),
      };
    });
    const guideTilesGroup = new THREE.Group();
    placementGuidesGroup.add(guideTilesGroup);

    // === 動態 3D 因果光帶（選取建築或編輯預覽時浮現：弧形虛線光帶＋流動光珠！）===
    const causalLinksGroup = new THREE.Group();
    causalLinksGroup.name = "districtCausalLinks";
    districtStage.add(causalLinksGroup);
    const causalBeadGeo = new THREE.SphereGeometry(0.28, 10, 8);
    const causalMatOk = new THREE.MeshBasicMaterial({ color: "#10b981", transparent: true, opacity: 0.9 });
    const causalMatWater = new THREE.MeshBasicMaterial({ color: "#0ea5e9", transparent: true, opacity: 0.9 });
    const causalMatBad = new THREE.MeshBasicMaterial({ color: "#ef4444", transparent: true, opacity: 0.9 });
    let causalLineRefs = []; // { curve, bead, speed, phase }
    let lastCausalKey = "";

    const clearCausalLinks = () => {
      while (causalLinksGroup.children.length) {
        const ch = causalLinksGroup.children[0];
        causalLinksGroup.remove(ch);
        if (ch.isLine && ch.geometry) ch.geometry.dispose();
        if (ch.isLine && ch.material) ch.material.dispose();
      }
      causalLineRefs = [];
      lastCausalKey = "";
    };

    const showCausalLinksFor = (r, c, bldId = "") => {
      const snap = lastSnapshot;
      if (!snap?.district || !snap?.dState || r == null || c == null) { clearCausalLinks(); return; }
      const targetId = bldId || snap.dState.placed?.[`${r},${c}`]?.buildingId || "";
      const cacheKey = `${r},${c}:${targetId}`;
      if (cacheKey === lastCausalKey) return;
      clearCausalLinks();
      if (!targetId) return;
      lastCausalKey = cacheKey;

      const dist = snap.district;
      const tMap = dist.terrainMap || [];
      const bMap = {};
      (dist.buildings || []).forEach((b) => { if (b?.id) bMap[b.id] = b; });
      const def = bMap[targetId];
      if (!def || !Array.isArray(def.rules) || !def.rules.length) return;

      const destPt = tileToWorld(r, c);
      const links = []; // { fromR, fromC, kind: "ok"|"water"|"bad" }
      const seen = new Set();
      const addLink = (nr, nc, kind) => {
        if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) return;
        if (nr === r && nc === c) return;
        const lk = `${nr},${nc}:${kind}`;
        if (seen.has(lk)) return;
        seen.add(lk);
        links.push({ fromR: nr, fromC: nc, kind });
      };

      const checkOffsets = (hood) => (
        hood === "4"
          ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
          : [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
      );

      for (const rule of def.rules) {
        const offs = checkOffsets(rule.neighborhood || "8");
        if (rule.type === "ADJACENCY" && rule.targetTag) {
          const isForbid = rule.operator === "FORBIDS" || rule.operator === "FORBIDDEN";
          for (const [dr, dc] of offs) {
            const nr = r + dr, nc = c + dc;
            if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
            if (!snap.dState.unlockedCells?.[`${nr},${nc}`]) continue;
            const nTerr = tMap[nr]?.[nc] || "plain";
            const nBldId = snap.dState.placed?.[`${nr},${nc}`]?.buildingId;
            const nDef = nBldId ? bMap[nBldId] : null;
            const matchTag = (nDef?.tags || []).includes(rule.targetTag) || (rule.targetTag === "water" && nTerr === "river") || (rule.targetTag === "river" && nTerr === "river");
            if (!matchTag) continue;
            addLink(nr, nc, isForbid ? "bad" : (nTerr === "river" || rule.targetTag === "water" ? "water" : "ok"));
          }
        } else if (rule.type === "TERRAIN_OR_ADJACENT" && Array.isArray(rule.terrains)) {
          for (const [dr, dc] of offs) {
            const nr = r + dr, nc = c + dc;
            if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
            if (!snap.dState.unlockedCells?.[`${nr},${nc}`]) continue;
            const nTerr = tMap[nr]?.[nc] || "plain";
            if (rule.terrains.includes(nTerr)) addLink(nr, nc, nTerr === "river" || nTerr === "coast" ? "water" : "ok");
          }
        }
      }

      links.forEach((lk, idx) => {
        const srcPt = tileToWorld(lk.fromR, lk.fromC);
        const start = new THREE.Vector3(srcPt.x, 1.35, srcPt.z);
        const end = new THREE.Vector3(destPt.x, 1.65, destPt.z);
        const mid = new THREE.Vector3((srcPt.x + destPt.x) * 0.5, 3.2 + (idx % 2) * 0.35, (srcPt.z + destPt.z) * 0.5);
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const pts = curve.getPoints(20);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const colorHex = lk.kind === "bad" ? "#ef4444" : (lk.kind === "water" ? "#0ea5e9" : "#10b981");
        const lineMat = new THREE.LineDashedMaterial({ color: colorHex, dashSize: 0.55, gapSize: 0.32, transparent: true, opacity: 0.88, depthWrite: false });
        const line = new THREE.Line(lineGeo, lineMat);
        line.computeLineDistances();
        causalLinksGroup.add(line);

        const beadMat = lk.kind === "bad" ? causalMatBad : (lk.kind === "water" ? causalMatWater : causalMatOk);
        const bead = new THREE.Mesh(causalBeadGeo, beadMat);
        causalLinksGroup.add(bead);
        causalLineRefs.push({ curve, bead, speed: lk.kind === "bad" ? 1.15 : 0.72, phase: idx * 0.35 });
      });
    };

    // 選中建築猩紅 3D BoxHelper 框（比照主小鎮廣場）
    const selBoxDummyGeo = new THREE.BoxGeometry(1, 1, 1);
    const selBoxDummyMat = new THREE.MeshBasicMaterial();
    const selBoxHelper = new THREE.BoxHelper(new THREE.Mesh(selBoxDummyGeo, selBoxDummyMat), 0xc23b22);
    selBoxHelper.visible = false;
    districtStage.add(selBoxHelper);

    const selTileRingGeo = new THREE.RingGeometry(1.68, 2.02, 28);
    selTileRingGeo.rotateX(-Math.PI / 2);
    const selTileRingMat = new THREE.MeshBasicMaterial({ color: "#c23b22", transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    const selTileRing = new THREE.Mesh(selTileRingGeo, selTileRingMat);
    selTileRing.position.y = 0.095;
    selTileRing.visible = false;
    districtStage.add(selTileRing);

    // 拖曳搬遷吸附預覽環
    const dragRingGeo = new THREE.RingGeometry(1.25, 1.98, 28);
    dragRingGeo.rotateX(-Math.PI / 2);
    const dragRingOkMat = new THREE.MeshBasicMaterial({ color: "#1d9a66", transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide });
    const dragRingBadMat = new THREE.MeshBasicMaterial({ color: "#c84034", transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide });
    const dragPreviewRing = new THREE.Mesh(dragRingGeo, dragRingOkMat);
    dragPreviewRing.position.y = 0.11;
    dragPreviewRing.visible = false;
    districtStage.add(dragPreviewRing);

    // === 建築師提示 3D 金色導引光柱 ===
    const beaconGroup = new THREE.Group();
    beaconGroup.visible = false;
    const beaconCylGeo = new THREE.CylinderGeometry(0.45, 1.65, 13, 18, 1, true);
    const beaconCylMat = new THREE.MeshBasicMaterial({ color: "#fbbf24", transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    const beaconCyl = new THREE.Mesh(beaconCylGeo, beaconCylMat);
    beaconCyl.position.y = 6.5;
    const beaconGemGeo = new THREE.OctahedronGeometry(0.68, 0);
    const beaconGemMat = new THREE.MeshBasicMaterial({ color: "#fef08a", transparent: true, opacity: 0.95 });
    const beaconGem = new THREE.Mesh(beaconGemGeo, beaconGemMat);
    beaconGem.position.y = 5.2;
    const beaconRingGeo = new THREE.RingGeometry(1.3, 1.92, 24);
    beaconRingGeo.rotateX(-Math.PI / 2);
    const beaconRingMat = new THREE.MeshBasicMaterial({ color: "#f59e0b", transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide });
    const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat);
    beaconRing.position.y = 0.1;
    beaconGroup.add(beaconCyl, beaconGem, beaconRing);
    districtStage.add(beaconGroup);
    let beaconUntil = 0;

    // 3D 實體群組（建築／自然地形／迷霧雲／精巧停擺針）
    const entitiesGroup = new THREE.Group();
    districtStage.add(entitiesGroup);

    const buildingGroupMap = new Map(); // key -> THREE.Group
    const localYawMap = new Map(); // `${districtId}:${key}` -> yaw
    let lastUpdateElapsed = -1;
    const prevBuildSigMap = new Map(); // `${districtId}:${key}` -> `${buildingId}:${lv}`
    const initializedDistricts = new Set(); // districtId that already rendered once
    let spinnerRefs = []; // { obj, axis, speed }
    let fogClusterRefs = []; // { obj, baseY, phase }
    let warnPinRefs = []; // { mesh, baseY, phase }
    let spawnAnimRefs = []; // { obj, t }
    let selectedTileKey = "";
    let lastAppliedYaw = 0;

    const disposeObjectTree = (rootObj) => {
      if (!rootObj) return;
      plazaKit?.unregisterSubtree?.(rootObj);
      const shared = plazaKit?.sharedMats;
      const sharedTexs = plazaKit?.sharedTexs;
      const isShared = (m) => Boolean(m && ((shared && shared.has(m)) || plazaKit?.isSharedMat?.(m)));
      const disposedGeos = new Set();
      const disposedMats = new Set();
      rootObj.traverse((o) => {
        if (o.geometry && o.geometry.dispose && !disposedGeos.has(o.geometry) && o.geometry !== warnPinGeo) {
          disposedGeos.add(o.geometry);
          try { o.geometry.dispose(); } catch {}
        }
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (!m || m === warnPinMat || isShared(m) || disposedMats.has(m)) return;
            disposedMats.add(m);
            try {
              if (m.map && (o.userData?.isDistrictCanvasSign || !(sharedTexs && sharedTexs.has(m.map)))) {
                m.map.dispose?.();
              }
              if (m.emissiveMap && !(sharedTexs && sharedTexs.has(m.emissiveMap))) {
                m.emissiveMap.dispose?.();
              }
              m.dispose();
            } catch {}
          });
        }
      });
    };

    const clearEntities = () => {
      while (entitiesGroup.children.length) {
        const ch = entitiesGroup.children[0];
        entitiesGroup.remove(ch);
        disposeObjectTree(ch);
      }
      buildingGroupMap.clear();
      spinnerRefs = [];
      fogClusterRefs = [];
      warnPinRefs = [];
      spawnAnimRefs = [];
      selBoxHelper.visible = false;
      selTileRing.visible = false;
    };

    const syncSelectedVisual = () => {
      if (!selectedTileKey || activeViewId === "plaza") {
        selBoxHelper.visible = false;
        selTileRing.visible = false;
        return;
      }
      const bGrp = buildingGroupMap.get(selectedTileKey);
      if (bGrp) {
        selBoxHelper.setFromObject(bGrp);
        selBoxHelper.visible = true;
        selTileRing.visible = false;
        return;
      }
      const parts = selectedTileKey.split(",");
      const r = parseInt(parts[0], 10);
      const c = parseInt(parts[1], 10);
      if (!Number.isNaN(r) && !Number.isNaN(c)) {
        const pt = tileToWorld(r, c);
        selTileRing.position.set(pt.x, 0.095, pt.z);
        selTileRing.visible = true;
      }
      selBoxHelper.visible = false;
    };

    const buildFallbackHouse = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.0, 2.4),
        new THREE.MeshLambertMaterial({ color: "#f5ebd6" })
      );
      body.position.y = 1.0;
      body.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.15, 1.4, 4),
        new THREE.MeshLambertMaterial({ color: "#c96f55" })
      );
      roof.position.y = 2.7;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(body, roof);
      return g;
    };

    const dimBuildingForInactive = (rootObj) => {
      const dimmedMats = new Map();
      rootObj.traverse((o) => {
        if (!o.isMesh || !o.material || o.userData?.isDistrictCanvasSign) return;
        const m = o.material;
        if (Array.isArray(m)) return;
        if (!m.color) return;
        let cloned = dimmedMats.get(m);
        if (!cloned) {
          cloned = m.clone();
          cloned.color.multiplyScalar(0.68);
          cloned.color.lerp(new THREE.Color("#7f756a"), 0.25);
          dimmedMats.set(m, cloned);
        }
        o.material = cloned;
      });
    };

    const rebuildEntities = (snapshot) => {
      clearEntities();
      clearCausalLinks();
      lastSnapshot = snapshot || null;
      if (!snapshot?.district || !snapshot?.dState) return;
      const dist = snapshot.district;
      const dState = snapshot.dState;
      const evalRes = snapshot.evalRes;
      const tMap = dist.terrainMap || [];
      const bldById = {};
      (dist.buildings || []).forEach((b) => { if (b?.id) bldById[b.id] = b; });

      // 1) 確保本分鎮主谷底盤與 3D 環景已掛載顯示
      ensureDistrictBackdrop(dist.districtId);

      // 2) 更新動態地景（僅保留連貫溪流、數學銘牌、英語語序徽章與建築暖石接觸基座）
      paintDistrictTownOverlay(overlayCanvas, snapshot);
      overlayTex.needsUpdate = true;

      const nextSigMap = new Map();
      const hasPrev = initializedDistricts.has(dist.districtId);

      // 3) 逐格建置真 3D 折紙建築、3D 自然地形與 3D 蓬鬆迷霧雲
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const k = `${r},${c}`;
          const sigKey = `${dist.districtId}:${k}`;
          const pos = tileToWorld(r, c);

          if (!dState.unlockedCells?.[k]) {
            const fogGrp = modelFactory?.buildFogCloudCluster
              ? modelFactory.buildFogCloudCluster(r * 7 + c + 1)
              : new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), new THREE.MeshLambertMaterial({ color: "#f4efe4" }));
            fogGrp.position.set(pos.x, 0, pos.z);
            entitiesGroup.add(fogGrp);
            fogClusterRefs.push({ obj: fogGrp, baseY: 0, phase: r * 1.15 + c * 0.72 });
            continue;
          }

          const placed = dState.placed?.[k];
          if (placed?.buildingId) {
            const def = bldById[placed.buildingId];
            if (!def) continue;
            const tr = evalRes?.tileResults?.[k];
            const active = Boolean(tr?.active);
            const lv = Math.max(1, Math.min(5, Number(tr?.level || placed.level || 1)));
            const sigVal = `${def.id}:${lv}`;
            nextSigMap.set(sigKey, sigVal);

            const bGrp = modelFactory?.buildDistrictBuilding3D
              ? modelFactory.buildDistrictBuilding3D(def.id)
              : buildFallbackHouse();
            if (modelFactory?.attachStarDecor) {
              modelFactory.attachStarDecor(bGrp, lv, active);
            }
            if (!active) {
              dimBuildingForInactive(bGrp);
            }
            const storedYaw = Number.isFinite(placed.yaw) ? placed.yaw : (localYawMap.get(sigKey) || 0);
            bGrp.position.set(pos.x, 0, pos.z);
            bGrp.rotation.y = storedYaw;
            bGrp.userData = {
              ...(bGrp.userData || {}),
              districtCellKey: k,
              r, c,
              buildingId: def.id,
              yaw: storedYaw,
              active,
              level: lv,
            };
            entitiesGroup.add(bGrp);
            buildingGroupMap.set(k, bGrp);

            if (Array.isArray(bGrp.userData.spinners)) {
              bGrp.userData.spinners.forEach((sp) => {
                if (!sp) return;
                if (sp.obj) spinnerRefs.push(sp);
                else if (sp.isObject3D) spinnerRefs.push({ obj: sp, axis: sp.userData?.spinAxis || "y", speed: sp.userData?.spinSpeed || 1.25 });
              });
            }

            if (hasPrev && prevBuildSigMap.get(sigKey) !== sigVal) {
              bGrp.scale.set(0.25, 0.25, 0.25);
              spawnAnimRefs.push({ obj: bGrp, t: 0 });
            }

            if (!active) {
              const bBox = new THREE.Box3().setFromObject(bGrp);
              const pinY = Math.max(2.8, bBox.max.y + 0.92);
              const pin = new THREE.Mesh(warnPinGeo, warnPinMat);
              pin.position.set(pos.x, pinY, pos.z);
              entitiesGroup.add(pin);
              warnPinRefs.push({ mesh: pin, baseY: pinY, phase: r + c });
            }
            continue;
          }

          // 空格且已解鎖：若有自然地形（highland / mineral / coast），擺放真 3D 地貌！
          const terr = tMap[r]?.[c] || "plain";
          if (terr !== "plain" && terr !== "river" && modelFactory?.buildTerrainFeature3D) {
            const terrGrp = modelFactory.buildTerrainFeature3D(terr, dist.districtId);
            if (terrGrp) {
              terrGrp.position.set(pos.x, 0, pos.z);
              entitiesGroup.add(terrGrp);
            }
          }
        }
      }

      // 僅覆蓋本分鎮的簽章（保留其他分鎮已記住的建造動畫狀態）
      for (const oldK of [...prevBuildSigMap.keys()]) {
        if (oldK.startsWith(`${dist.districtId}:`)) prevBuildSigMap.delete(oldK);
      }
      for (const [nk, nv] of nextSigMap.entries()) prevBuildSigMap.set(nk, nv);
      initializedDistricts.add(dist.districtId);

      syncSelectedVisual();
    };

    const setPlacementGuideTiles = (guideMap = null) => {
      while (guideTilesGroup.children.length) {
        guideTilesGroup.remove(guideTilesGroup.children[0]);
      }
      if (!guideMap || !isEditMode) return;
      const entries = guideMap instanceof Map ? guideMap.entries() : Object.entries(guideMap);
      for (const [key, status] of entries) {
        const pal = guideMatMap[status];
        if (!pal) continue;
        const [rs, cs] = String(key).split(",");
        const r = parseInt(rs, 10);
        const c = parseInt(cs, 10);
        if (Number.isNaN(r) || Number.isNaN(c)) continue;
        const pt = tileToWorld(r, c);
        if (pal.dotOnly) {
          const dot = new THREE.Mesh(guideOkDotGeo, pal.fill);
          dot.position.set(pt.x, 0.072, pt.z);
          guideTilesGroup.add(dot);
        } else {
          const fill = new THREE.Mesh(guideFillGeo, pal.fill);
          fill.position.set(pt.x, 0.068, pt.z);
          const ring = new THREE.Mesh(guideDiscGeo, pal.ring);
          ring.position.set(pt.x, 0.074, pt.z);
          guideTilesGroup.add(fill, ring);
        }
      }
    };

    const setEditMode = (on) => {
      isEditMode = Boolean(on);
      placementGuidesGroup.visible = isEditMode && activeViewId !== "plaza";
      if (!isEditMode) {
        setPlacementGuideTiles(null);
        clearCausalLinks();
        dragPreviewRing.visible = false;
        selectedTileKey = "";
        syncSelectedVisual();
      }
    };

    const setSelectedTile = (key = "") => {
      selectedTileKey = key || "";
      syncSelectedVisual();
      if (isEditMode && selectedTileKey) {
        const [rs, cs] = selectedTileKey.split(",");
        showCausalLinksFor(parseInt(rs, 10), parseInt(cs, 10));
      } else {
        clearCausalLinks();
      }
    };

    const rotateBuildingVisual = (key, deltaRad = Math.PI / 4) => {
      const grp = buildingGroupMap.get(key);
      if (!grp || !activeViewId || activeViewId === "plaza") return 0;
      const nextYaw = Number(((grp.rotation.y || 0) + deltaRad).toFixed(3));
      grp.rotation.y = nextYaw;
      grp.userData.yaw = nextYaw;
      localYawMap.set(`${activeViewId}:${key}`, nextYaw);
      syncSelectedVisual();
      return nextYaw;
    };

    const showArchitectBeacon = (r, c, durationMs = 12000) => {
      const pt = tileToWorld(r, c);
      beaconGroup.position.set(pt.x, 0, pt.z);
      beaconGroup.visible = true;
      beaconUntil = performance.now() + durationMs;
    };

    const clearArchitectBeacon = () => {
      beaconGroup.visible = false;
      beaconUntil = 0;
    };

    const setDragPreviewPos = (wx, wz, ok = true) => {
      const tile = worldToTile(wx, wz);
      if (!tile) {
        dragPreviewRing.visible = false;
        return null;
      }
      const pt = tileToWorld(tile.r, tile.c);
      dragPreviewRing.material = ok ? dragRingOkMat : dragRingBadMat;
      dragPreviewRing.position.set(pt.x, 0.11, pt.z);
      dragPreviewRing.visible = true;
      return tile;
    };

    const clearDragPreview = () => {
      dragPreviewRing.visible = false;
    };

    const update = (elapsed, curYaw = 0) => {
      if (activeViewId === "plaza") return;
      if (activeScenery) activeScenery.update(elapsed);

      for (const sp of spinnerRefs) {
        if (!sp.obj) continue;
        if (sp.axis === "z") sp.obj.rotation.z = elapsed * (sp.speed || 1.2);
        else if (sp.axis === "x") sp.obj.rotation.x = elapsed * (sp.speed || 1.2);
        else sp.obj.rotation.y = elapsed * (sp.speed || 1.2);
      }

      for (const fc of fogClusterRefs) {
        fc.obj.position.y = fc.baseY + Math.sin(elapsed * 1.15 + fc.phase) * 0.14;
      }

      const yawChanged = Math.abs(curYaw - lastAppliedYaw) > 0.002;
      if (yawChanged) lastAppliedYaw = curYaw;
      for (const wp of warnPinRefs) {
        wp.mesh.position.y = wp.baseY + Math.sin(elapsed * 3.4 + wp.phase) * 0.12;
        if (yawChanged) wp.mesh.rotation.y = curYaw;
      }

      const dt = lastUpdateElapsed >= 0 ? Math.min(0.08, Math.max(0.004, elapsed - lastUpdateElapsed)) : (1 / 60);
      lastUpdateElapsed = elapsed;
      if (spawnAnimRefs.length > 0) {
        const step = dt * 5.2;
        for (let i = spawnAnimRefs.length - 1; i >= 0; i--) {
          const sa = spawnAnimRefs[i];
          sa.t = Math.min(1, sa.t + step);
          const u = sa.t;
          // 柔和紙雕彈出曲線（easeOutBack）
          const c1 = 1.70158;
          const c3 = c1 + 1;
          const s = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
          sa.obj.scale.set(s, s, s);
          if (sa.t >= 1) {
            sa.obj.scale.set(1, 1, 1);
            spawnAnimRefs.splice(i, 1);
          }
        }
        syncSelectedVisual();
      }

      if (beaconGroup.visible) {
        if (performance.now() > beaconUntil) {
          beaconGroup.visible = false;
        } else {
          beaconGem.rotation.y = elapsed * 2.2;
          beaconGem.position.y = 5.0 + Math.sin(elapsed * 3.2) * 0.42;
          beaconRing.scale.setScalar(1 + Math.sin(elapsed * 3.8) * 0.08);
          beaconCylMat.opacity = 0.22 + Math.sin(elapsed * 2.8) * 0.08;
        }
      }

      if (causalLineRefs.length > 0) {
        for (const cl of causalLineRefs) {
          const u = (elapsed * cl.speed + cl.phase) % 1;
          cl.curve.getPoint(u, cl.bead.position);
        }
      }
    };

    const setActiveView = (viewId, snapshot = null) => {
      activeViewId = viewId || "plaza";
      const inDistrict = activeViewId !== "plaza";
      districtStage.visible = inDistrict;
      hoverFrameMesh.visible = false;
      placementGuidesGroup.visible = isEditMode && inDistrict;
      clearArchitectBeacon();
      clearDragPreview();
      clearCausalLinks();
      selectedTileKey = "";
      if (inDistrict && snapshot) {
        rebuildEntities(snapshot);
      } else {
        selBoxHelper.visible = false;
        selTileRing.visible = false;
      }
      return {
        inDistrict,
        skyHex: inDistrict ? getTheme(activeViewId).skyHex : null,
      };
    };

    const refreshSnapshot = (snapshot) => {
      if (!snapshot) return;
      if (activeViewId === snapshot.district?.districtId) {
        rebuildEntities(snapshot);
      }
    };

    const setHoverWorldPoint = (hitPoint) => {
      if (activeViewId === "plaza" || !hitPoint) {
        hoverFrameMesh.visible = false;
        return null;
      }
      const tile = worldToTile(hitPoint.x, hitPoint.z);
      if (!tile) {
        hoverFrameMesh.visible = false;
        return null;
      }
      const pt = tileToWorld(tile.r, tile.c);
      hoverFrameMesh.position.set(pt.x, 0.085, pt.z);
      hoverFrameMesh.visible = true;
      return tile;
    };

    const pickTileFromWorldPoint = (hitPoint) => {
      if (activeViewId === "plaza" || !hitPoint) return null;
      return worldToTile(hitPoint.x, hitPoint.z);
    };

    const dispose = () => {
      clearEntities();
      for (const sc of sceneryCache.values()) {
        districtStage.remove(sc.group);
        sc.dispose();
      }
      sceneryCache.clear();
      activeScenery = null;
      for (const rec of valleyCache.values()) {
        districtStage.remove(rec.mesh);
        rec.geo.dispose();
        rec.mat.dispose();
        rec.tex.dispose();
      }
      valleyCache.clear();
      scene.remove(districtStage);
      overlayGeo.dispose();
      overlayMat.dispose();
      overlayTex.dispose();
      warnPinGeo.dispose();
      warnPinMat.dispose();
      warnPinTex.dispose();
      hoverFrameGeo.dispose();
      hoverFrameMat.dispose();
      hoverTex.dispose();
      gridLinesGeo.dispose();
      gridLinesMat.dispose();
      guideOkDotGeo.dispose();
      guideDiscGeo.dispose();
      guideFillGeo.dispose();
      Object.values(guideMatMap).forEach((p) => { p.ring.dispose(); p.fill.dispose(); });
      clearCausalLinks();
      causalBeadGeo.dispose();
      causalMatOk.dispose();
      causalMatWater.dispose();
      causalMatBad.dispose();
      selTileRingGeo.dispose();
      selTileRingMat.dispose();
      selBoxDummyGeo.dispose();
      selBoxDummyMat.dispose();
      selBoxHelper.geometry?.dispose?.();
      selBoxHelper.material?.dispose?.();
      dragRingGeo.dispose();
      dragRingOkMat.dispose();
      dragRingBadMat.dispose();
      beaconCylGeo.dispose();
      beaconCylMat.dispose();
      beaconGemGeo.dispose();
      beaconGemMat.dispose();
      beaconRingGeo.dispose();
      beaconRingMat.dispose();
    };

    return {
      districtStage,
      setActiveView,
      refreshSnapshot,
      getActiveView: () => activeViewId,
      getLastSnapshot: () => lastSnapshot,
      getBuildingGroupByKey: (key) => buildingGroupMap.get(key) || null,
      setEditMode,
      setPlacementGuideTiles,
      setSelectedTile,
      showCausalLinksFor,
      clearCausalLinks,
      rotateBuildingVisual,
      showArchitectBeacon,
      clearArchitectBeacon,
      setDragPreviewPos,
      clearDragPreview,
      setHoverWorldPoint,
      pickTileFromWorldPoint,
      tileToWorld,
      worldToTile,
      update,
      dispose,
    };
  }

  global.createDistrictWorld3D = createDistrictWorld3D;
})(window);
