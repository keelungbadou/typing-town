// 《紙雕小鎮：打字物語》3D 左右手繪木頭路牌 ＋ 比照主廣場工藝之三座 3D 紙雕知識城鎮引擎
// 設計原則：
// 1) 完全比照主小鎮廣場（createValleyGround + P3 折紙山巒 + 真實水彩樹木／花叢／燈柱／帆船／觀星塔／風車／小動物）
// 2) 去格子化城鎮美學：不畫醜陋棋盤格線！溪流自然連貫流淌、石板街道與青草野花相融、建築坐落於暖石庭院基座上，僅在滑鼠／角色指向時浮現柔和金框！
// 3) 極致效能：每座分鎮 3D 遠景與高解析手繪谷底僅於初次進入時懶載入快取一次；49 格建築依 buildingId 批次 InstancedMesh，全建滿仍穩跑 60 FPS！

(function (global) {
  "use strict";

  const GRID_SIZE = 7;
  const TILE_SIZE = 4.2;
  const BOARD_SPAN = GRID_SIZE * TILE_SIZE; // 29.4 units
  const HALF_BOARD = BOARD_SPAN / 2; // 14.7 units
  const OVERLAY_SPAN = 38; // 覆蓋 29.4 單位城鎮核心 ＋ 柔和羽化邊緣（1024px => ~27 px/unit 超清晰！）
  const VALLEY_W = 220;
  const VALLEY_H = 180;

  // 主廣場左右路牌位於東西石板大道旁（開闊無樹木遮擋）
  const PLAZA_SIGNPOST_POS = {
    left:  { x: -25.2, z: 2.0, yaw: 0.22 },
    right: { x: 25.2,  z: 2.0, yaw: -0.22 },
  };
  // 分鎮左右路牌位於東西石板入口大道兩側
  const DISTRICT_SIGNPOST_POS = {
    left:  { x: -21.8, z: 4.2, yaw: 0.22 },
    right: { x: 21.8,  z: 4.2, yaw: -0.22 },
  };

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
  // 手繪 3D 紙雕木頭方向路牌（大字高對比單行牌面 + 實體木紋柱，絕不模糊！）
  // =========================================================================
  function createWoodenSignpost(THREE, P3, paper, side, getAniso) {
    const group = new THREE.Group();
    group.name = `signpost_${side}`;

    const mkPaperMat = (col) => (
      P3?.paperMaterial
        ? P3.paperMaterial({ color: col, normalMap: paper?.normalMap || null, normalScale: 0.22 })
        : new THREE.MeshLambertMaterial({ color: col })
    );
    const woodMat = mkPaperMat("#8b613e");
    const darkWoodMat = mkPaperMat("#614026");
    const stoneMat = mkPaperMat("#bfb4a2");

    const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.96, 0.42, 8), stoneMat);
    baseStone.position.y = 0.21;
    baseStone.castShadow = true;
    baseStone.receiveShadow = true;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 4.75, 8), woodMat);
    post.position.y = 2.45;
    post.castShadow = true;

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), darkWoodMat);
    cap.position.y = 4.92;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.16), darkWoodMat);
    arm.position.set(side === "left" ? -0.35 : 0.35, 3.62, 0.04);
    group.add(baseStone, post, cap, arm);

    // 高解析木頭方向牌（512×224，單行大字 58px 高對比，遠距離依然清晰！）
    const boardCanvas = document.createElement("canvas");
    boardCanvas.width = 512;
    boardCanvas.height = 224;
    const boardTex = new THREE.CanvasTexture(boardCanvas);
    boardTex.colorSpace = THREE.SRGBColorSpace;
    boardTex.generateMipmaps = false;
    boardTex.minFilter = THREE.LinearFilter;
    boardTex.anisotropy = getAniso();

    const boardGeo = new THREE.PlaneGeometry(5.6, 2.38);
    const boardMat = new THREE.MeshBasicMaterial({
      map: boardTex,
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
    });
    const boardMesh = new THREE.Mesh(boardGeo, boardMat);
    boardMesh.position.set(side === "left" ? -0.42 : 0.42, 3.65, 0.28);
    boardMesh.rotation.z = side === "left" ? 0.035 : -0.035;
    group.add(boardMesh);

    const backMat = new THREE.MeshLambertMaterial({
      color: "#c5a682",
      normalMap: paper?.normalMap || null,
      normalScale: new THREE.Vector2(0.18, 0.18),
      side: THREE.BackSide,
    });
    const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 1.98), backMat);
    backMesh.position.set(side === "left" ? -0.42 : 0.42, 3.65, 0.14);
    backMesh.rotation.z = boardMesh.rotation.z;
    group.add(backMesh);

    // 寬鬆好點的隱形點擊盒（滑鼠與觸控都一秒點中）
    const hitGeo = new THREE.BoxGeometry(6.4, 5.4, 2.2);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(side === "left" ? -0.3 : 0.3, 2.8, 0.1);
    hitMesh.userData.signpostSide = side;
    group.add(hitMesh);

    const paint = (stop) => {
      const ctx = boardCanvas.getContext("2d");
      const W = boardCanvas.width;
      const H = boardCanvas.height;
      ctx.clearRect(0, 0, W, H);
      const isLeft = side === "left";
      const unlocked = stop ? stop.unlocked !== false : true;
      const accent = stop?.themeColor || "#3d7a6e";

      const tip = 58;
      const padY = 18;
      ctx.save();
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(tip, padY);
        ctx.lineTo(W - 22, padY);
        ctx.quadraticCurveTo(W - 8, padY, W - 8, padY + 18);
        ctx.lineTo(W - 8, H - padY - 18);
        ctx.quadraticCurveTo(W - 8, H - padY, W - 22, H - padY);
        ctx.lineTo(tip, H - padY);
        ctx.lineTo(10, H / 2);
        ctx.closePath();
      } else {
        ctx.moveTo(22, padY);
        ctx.lineTo(W - tip, padY);
        ctx.lineTo(W - 10, H / 2);
        ctx.lineTo(W - tip, H - padY);
        ctx.lineTo(22, H - padY);
        ctx.quadraticCurveTo(8, H - padY, 8, H - padY - 18);
        ctx.lineTo(8, padY + 18);
        ctx.quadraticCurveTo(8, padY, 22, padY);
        ctx.closePath();
      }

      const grad = ctx.createLinearGradient(0, padY, 0, H - padY);
      if (unlocked) {
        grad.addColorStop(0, "#fffdf6");
        grad.addColorStop(1, "#f2e1be");
      } else {
        grad.addColorStop(0, "#f2eee6");
        grad.addColorStop(1, "#ddd3c1");
      }
      ctx.fillStyle = grad;
      ctx.fill();

      // 主題色頂條緞帶
      ctx.save();
      ctx.clip();
      ctx.fillStyle = unlocked ? accent : "#9b8e7e";
      ctx.fillRect(0, padY, W, 24);
      ctx.strokeStyle = "rgba(130, 96, 58, 0.14)";
      ctx.lineWidth = 3;
      for (let y = padY + 58; y < H - padY - 14; y += 36) {
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(W - 16, y);
        ctx.stroke();
      }
      ctx.restore();

      ctx.lineWidth = 10;
      ctx.strokeStyle = unlocked ? "#5c3d22" : "#7a6d5e";
      ctx.stroke();
      ctx.restore();

      // 兩顆手繪木釘
      const nailX = isLeft ? W - 36 : 36;
      [padY + 50, H - padY - 34].forEach((ny) => {
        ctx.beginPath();
        ctx.arc(nailX, ny, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#6c4b2e";
        ctx.fill();
      });

      const title = stop?.name || (isLeft ? "上一城鎮" : "下一城鎮");
      const ico = unlocked ? (stop?.icon || "🗺️") : "🔒";
      const arrow = isLeft ? "◀" : "▶";
      const line = isLeft ? `${arrow} ${ico} ${title}` : `${ico} ${title} ${arrow}`;
      const cx = isLeft ? W * 0.52 : W * 0.48;

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '900 58px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeStyle = "rgba(255, 253, 245, 0.92)";
      ctx.strokeText(line, cx, H * 0.56, W - 110);
      ctx.fillStyle = unlocked ? "#203b31" : "#5e5347";
      ctx.fillText(line, cx, H * 0.56, W - 110);

      boardTex.needsUpdate = true;
    };

    const dispose = () => {
      baseStone.geometry.dispose();
      post.geometry.dispose();
      cap.geometry.dispose();
      arm.geometry.dispose();
      boardGeo.dispose();
      backMesh.geometry.dispose();
      hitGeo.dispose();
      woodMat.dispose();
      darkWoodMat.dispose();
      stoneMat.dispose();
      boardMat.dispose();
      backMat.dispose();
      hitMat.dispose();
      boardTex.dispose();
    };

    return { group, hitMesh, paint, dispose };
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

      // 港島半島底盤（沙灘淺緣 → 暖石海堤 → 歐式海港石板廣場）
      const drawIslandPath = (pad) => {
        drawRoundedRectPath(
          g,
          px(-29 - pad),
          pz(-20.5 - pad),
          (58 + pad * 2) * PPU,
          (46 + pad * 2) * PPU,
          (14 + pad) * PPU
        );
      };
      // 淺海沙岸泡浪
      g.fillStyle = "rgba(244, 236, 214, 0.55)";
      drawIslandPath(3.6);
      g.fill();
      g.fillStyle = "#d9c7a4";
      drawIslandPath(1.8);
      g.fill();
      g.fillStyle = "#b8ab9a";
      drawIslandPath(0.6);
      g.fill();
      g.fillStyle = "#ebe3d2";
      drawIslandPath(0);
      g.fill();

      // 港島鋪滿溫潤暖灰石板磚（比照主廣場圓磚手感！）
      g.save();
      drawIslandPath(-0.4);
      g.clip();
      const STONE_COLS = ["#e2d9c8", "#d7cdbb", "#ece4d4", "#cfc4b2"];
      const stepU = 2.0;
      for (let gz = -20; gz <= 26; gz += stepU) {
        const rowOff = (Math.round(gz) % 2) * 0.9;
        for (let gx = -29; gx <= 29; gx += stepU) {
          const sx = px(gx + rowOff), sy = pz(gz);
          g.fillStyle = STONE_COLS[Math.abs(Math.round(gx * 3 + gz * 5)) % STONE_COLS.length];
          g.strokeStyle = "rgba(128, 110, 88, 0.2)";
          g.lineWidth = 0.85;
          drawRoundedRectPath(g, sx - 6.5, sy - 5.5, 13, 11, 2.5);
          g.fill();
          g.stroke();
        }
      }
      // 東西兩側港邊草坪花帶
      g.fillStyle = "rgba(186, 210, 146, 0.65)";
      g.beginPath(); g.ellipse(px(-25), pz(-12), 6 * PPU, 8 * PPU, 0.2, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(px(25), pz(-12), 6 * PPU, 8 * PPU, -0.2, 0, Math.PI * 2); g.fill();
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
      drawWoodenPier(-3.4, -31.5, 6.8, 12.5, false); // 北方海港棧橋
      drawWoodenPier(-40.5, -3.2, 12.5, 6.4, true);  // 西方貿易碼頭
      drawWoodenPier(28.0, -3.2, 12.5, 6.4, true);   // 東方商船碼頭

      // 東西石板港街連接左右路牌與南方港口入口
      drawPebbleLane([[-27, 4.2], [-18, 12], [-17.5, 17.5], [0, 17.8], [17.5, 17.5], [18, 12], [27, 4.2]], 4.2);
      drawPebbleLane([[0, 17.8], [0, 26.5]], 5.2);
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
        Math.abs(gx) < 23 && Math.abs(gz - 1) < 21
      ));

      // 石板林蔭大道（稍微南退以讓出 A–G 座標圓石銘牌乾淨放置空間）
      drawPebbleLane([[-105, 4.2], [-22, 4.2], [-18, 18.8], [18, 18.8], [22, 4.2], [105, 4.2]], 5.0);
      drawPebbleLane([[0, -48], [0, 84]], 5.8);

      // 中央歐式學院暖石大廣場（圓角大石坪＋淡黃銅星盤紋，絕非格子！）
      g.save();
      drawRoundedRectPath(g, px(-21.2), pz(-19.5), 42.4 * PPU, 40.5 * PPU, 8.5 * PPU);
      g.fillStyle = "#c9ba9c";
      g.fill();
      drawRoundedRectPath(g, px(-20.4), pz(-18.7), 40.8 * PPU, 38.9 * PPU, 7.8 * PPU);
      g.fillStyle = "#f4ecda";
      g.fill();
      drawRoundedRectPath(g, px(-19.6), pz(-17.9), 39.2 * PPU, 37.3 * PPU, 7.2 * PPU);
      g.fillStyle = "#eae0c9";
      g.fill();

      // 精緻同心暖金星盤鑲嵌線（僅做優雅地面裝飾）
      g.strokeStyle = "rgba(182, 138, 64, 0.30)";
      g.lineWidth = 2.0;
      g.beginPath(); g.arc(px(0), pz(0), 17.5 * PPU, 0, Math.PI * 2); g.stroke();
      g.setLineDash([8, 6]);
      g.beginPath(); g.arc(px(0), pz(0), 12.0 * PPU, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.strokeStyle = "rgba(182, 138, 64, 0.18)";
      g.lineWidth = 1.4;
      for (let a = 0; a < 8; a++) {
        const rad = (a / 8) * Math.PI * 2;
        g.beginPath();
        g.moveTo(px(Math.cos(rad) * 4), pz(Math.sin(rad) * 4));
        g.lineTo(px(Math.cos(rad) * 17.5), pz(Math.sin(rad) * 17.5));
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

      const isNearRiver = (cx, cz) => Math.abs(cz - (-24 + Math.sin(cx * 0.065) * 1.3)) < 5.4;

      // 滿滿手繪草葉與五瓣小花（跟主廣場一模一樣！）
      scatterGrassAndFlowers(isMobile ? 1100 : 1700, (gx, gz) => (
        isNearRiver(gx, gz) ||
        (Math.abs(gx) < 3.6 && gz > 15) ||
        (Math.abs(gz - 17.5) < 3.4 && Math.abs(gx) < 25)
      ));

      // 石板村莊大道（繞過青草小鎮中心，連接東西路牌與北岸木橋）
      drawPebbleLane([[-105, 4.2], [-22, 4.2], [-18.5, 17.2], [0, 17.6], [18.5, 17.2], [22, 4.2], [105, 4.2]], 5.4, isNearRiver);
      drawPebbleLane([[0, -48], [0, -17.5]], 5.6, isNearRiver);
      drawPebbleLane([[0, 17.6], [0, 84]], 6.0, isNearRiver);

      // 村莊北側蜿蜒水彩溪流（與主廣場完全同款五層畫法！）
      const riverPts = [
        [-115, -23], [-82, -25.5], [-46, -22.5], [-18, -24.5], [0, -24.0], [22, -25.5], [56, -22.5], [88, -25], [115, -22.5],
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
      for (let x = -105; x <= 105; x += 6.0) {
        const rz = -24 + Math.sin(x * 0.065) * 1.3;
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

    // 1) 連貫自然溪流（先畫所有相連溪流格之間的圓弧流路，完全消滅「藍色方格」感！）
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
          // 單獨一格也畫柔和池塘
          ctx.beginPath();
          ctx.arc(x0, y0, (widthU * 0.5) * ppu, 0, Math.PI * 2);
          ctx.fill();
          // 與右鄰／下鄰溪流自然連通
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
    }

    // 2) 各格自然地貌（高地青丘／港灣沙灘／礦脈晶岩／微細石階點綴）＋ 建築暖石庭院基座
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const k = `${r},${c}`;
        const center = tileToWorld(r, c);
        const cx = toPx(center.x);
        const cy = toPx(center.z);

        if (!isUnlocked(r, c)) {
          // 迷霧格：僅畫柔和雲影，不畫灰方格或虛線框！
          const mg = ctx.createRadialGradient(cx, cy, 8, cx, cy, TILE_SIZE * 0.56 * ppu);
          mg.addColorStop(0, "rgba(246, 242, 232, 0.52)");
          mg.addColorStop(0.7, "rgba(238, 232, 220, 0.25)");
          mg.addColorStop(1, "rgba(238, 232, 220, 0)");
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(cx, cy, TILE_SIZE * 0.56 * ppu, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const terr = terrAt(r, c);
        const placed = dState.placed?.[k];
        const tr = evalRes?.tileResults?.[k];

        if (terr === "highland") {
          // 自然層疊翠綠小土丘
          ctx.save();
          ctx.fillStyle = "rgba(154, 186, 114, 0.72)";
          ctx.beginPath(); ctx.ellipse(cx, cy + 6, 46, 36, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(182, 208, 134, 0.78)";
          ctx.beginPath(); ctx.ellipse(cx - 2, cy - 2, 34, 24, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(96, 126, 68, 0.35)";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(cx - 2, cy - 2, 34, 24, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (terr === "coast") {
          // 柔和金色海灣沙灘與浪花
          ctx.save();
          ctx.fillStyle = "rgba(238, 217, 170, 0.85)";
          ctx.beginPath(); ctx.ellipse(cx, cy, 48, 40, 0.15, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(110, 182, 208, 0.55)";
          ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(cx, cy + 16, 30, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
          ctx.strokeStyle = "rgba(255, 253, 246, 0.8)";
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(cx, cy + 12, 26, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
          ctx.restore();
        } else if (terr === "mineral") {
          // 溫潤岩床與閃耀晶礦石
          ctx.save();
          ctx.fillStyle = "rgba(176, 184, 188, 0.72)";
          ctx.beginPath(); ctx.ellipse(cx, cy + 4, 44, 34, -0.1, 0, Math.PI * 2); ctx.fill();
          const drawGem = (gx, gy, sz, col) => {
            ctx.fillStyle = col;
            ctx.strokeStyle = "#4d5f6e";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(gx, gy - sz);
            ctx.lineTo(gx + sz * 0.72, gy);
            ctx.lineTo(gx, gy + sz * 0.85);
            ctx.lineTo(gx - sz * 0.72, gy);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          };
          drawGem(cx - 10, cy - 4, 16, "#9be0f2");
          drawGem(cx + 14, cy + 6, 12, "#f6d47a");
          ctx.restore();
        } else if (!placed?.buildingId) {
          // 普通空地：完全讓主谷草地／石板透出來，只留一顆極淡小步石點綴（絕非格子！）
          ctx.save();
          ctx.fillStyle = "rgba(244, 236, 218, 0.34)";
          ctx.strokeStyle = "rgba(136, 116, 88, 0.22)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 12, 9, (rng() - 0.5) * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // 已建建築底部：自然柔和的暖石庭院基座（讓建築穩穩扎根在城鎮街道上！）
        if (placed?.buildingId) {
          ctx.save();
          if (tr && !tr.active) {
            // 停擺建築：柔和橘紅底暈提醒
            const wg = ctx.createRadialGradient(cx, cy, 16, cx, cy, 56);
            wg.addColorStop(0, "rgba(222, 90, 44, 0.42)");
            wg.addColorStop(0.75, "rgba(222, 90, 44, 0.16)");
            wg.addColorStop(1, "rgba(222, 90, 44, 0)");
            ctx.fillStyle = wg;
            ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.fill();
          } else {
            const sg = ctx.createRadialGradient(cx, cy, 14, cx, cy, 52);
            sg.addColorStop(0, "rgba(74, 88, 62, 0.26)");
            sg.addColorStop(0.7, theme.padCol);
            sg.addColorStop(1, "rgba(235, 226, 204, 0)");
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.ellipse(cx, cy + 3, 46, 38, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // 3) 若啟用季節皮膚：於城鎮外緣灑上細緻季節花瓣／雪花／楓葉點綴（不畫方框！）
    if (skin) {
      ctx.save();
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * Math.PI * 2;
        const rad = (15.6 + (i % 3) * 0.85) * ppu;
        const px0 = W / 2 + Math.cos(a) * rad;
        const py0 = H / 2 + Math.sin(a) * rad;
        ctx.fillStyle = i % 2 === 0 ? skin.petal : skin.ring;
        ctx.beginPath();
        ctx.ellipse(px0, py0, 7, 4.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4) 數學幾何城：於暖石廣場邊緣清晰鑲嵌大型圓石座標銘牌（A–G / 1–7），避開南緣石板大道並與 2D 規劃器同步！
    if (theme.sceneryStyle === "geometry") {
      ctx.save();
      const cols = ["A", "B", "C", "D", "E", "F", "G"];
      ctx.font = '900 24px "Outfit", "Noto Sans TC", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const drawPlaque = (txt, x, y) => {
        ctx.fillStyle = "rgba(92, 59, 18, 0.16)";
        ctx.beginPath();
        ctx.arc(x, y + 2, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fffaf0";
        ctx.strokeStyle = "#a8782c";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(x, y, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#4d2f0c";
        ctx.fillText(txt, x, y + 1);
      };
      const southY = toPx(HALF_BOARD + 0.95);
      const westX = toPx(-HALF_BOARD - 1.35);
      for (let i = 0; i < GRID_SIZE; i++) {
        const pt = tileToWorld(0, i);
        drawPlaque(cols[i], toPx(pt.x), southY);
        const pr = tileToWorld(i, 0);
        drawPlaque(String(i + 1), westX, toPx(pr.z));
      }
      ctx.restore();
    }

    // 5) 英語商業港：於石板港島南緣鑲嵌優雅黃銅語序引導（S 主詞 → V 動詞 → O 受詞），讓學生自然感受句型商店街順序！
    if (theme.sceneryStyle === "harbor") {
      ctx.save();
      const ribbonY = toPx(HALF_BOARD + 0.45);
      const xS = toPx(-8.4);
      const xV = toPx(0);
      const xO = toPx(8.4);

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
          [-38, -24, 1.15, 0.35], [36, -22, 1.22, -0.45], [-42, 14, 1.05, 0.5],
          [40, 16, 1.1, -0.4], [14, -34, 1.05, -0.25],
        ].forEach(([x, z, sc, yaw]) => {
          place(plazaKit.makeProp("boat"), x, z, sc, yaw, "boat", 0.08);
        });

        // 港灣市集與貨運棧橋
        place(plazaKit.makeProp("stall", 961), -21.5, -13.5, 1.0, 0.25);
        place(plazaKit.makeProp("stall", 962), 21.5, -13.5, 1.0, -0.25);
        [[-31, -1.2], [31.5, -1.5], [-24, -15.5], [24, -15.5], [-3.2, -26.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("crate", 930 + i * 2), x, z, 1.05, i % 2 ? -0.3 : 0.25);
        });

        // 港邊暖燈、木椅與花槽
        [[-18.5, -17.5], [18.5, -17.5], [-18.5, 19.5], [18.5, 19.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("lamp", 851 + i * 3), x, z, 0.95, 0.2);
        });
        [[-35, -3.5], [35, -3.5], [-4.5, -24]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("hangLantern", 875 + i * 2), x, z, 1.0, i === 0 ? 0.2 : -0.2);
        });
        place(plazaKit.makeProp("bench"), -10.5, 20.5, 1.0, 0.12);
        place(plazaKit.makeProp("bench"), 10.5, 20.5, 1.0, -0.12);
        [[-22, 16.5], [22, 16.5], [-25, -8.5], [25, -8.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("planter", 938 + i), x, z, 1.0, i % 2 ? -0.2 : 0.2);
        });
        // 海港樹木花叢與港邊貓狗
        [
          ["pine", -25.5, -15.5, 1.15], ["sakura", 25.5, -14.8, 1.12],
          ["matcha", -26.5, 13.5, 1.08], ["ginkgo", 26.5, 13.8, 1.1],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 760 + i), x, z, sc, i % 2 ? -0.2 : 0.2));
        [[-24.5, -10.5, "flowerA"], [24.5, -10.5, "flowerB"], [-22.5, 19.2, "bushA"], [22.5, 19.2, "bushB"]].forEach(([x, z, k], i) => {
          place(plazaKit.makeProp(k), x, z, 0.95, i % 2 ? -0.15 : 0.15);
        });
        place(plazaKit.makeProp("cat"), -13.5, 19.2, 1.0, 0.2);
        place(plazaKit.makeProp("dog"), 13.8, 19.4, 1.0, -0.2);
      } else if (theme.sceneryStyle === "geometry") {
        // === 📐 數學幾何城：觀星塔、鐘樓、涼亭、銀杏林、噴泉、街燈與咖啡座 ===
        place(plazaKit.makeProp("clocktower"), -24.5, -17.5, 0.92, 0.18);
        place(plazaKit.makeProp("observatory", 303), 24.5, -17.5, 1.02, -0.18);
        place(plazaKit.makeProp("gazebo"), 25.8, 14.5, 0.95, -0.28);
        place(plazaKit.makeProp("miniPond"), -25.5, 14.5, 1.05, 0);

        // 學院林蔭銀杏與抹茶樹
        [
          ["ginkgo", -34, -22, 1.32], ["pine", -14, -29, 1.4], ["ginkgo", 14, -29, 1.35],
          ["matcha", 34, -22, 1.32], ["sakura", -35, -6, 1.25], ["ginkgo", 35, -6, 1.28],
          ["matcha", -33, 18, 1.22], ["ginkgo", 34, 20, 1.24], ["pine", -46, -34, 1.55],
          ["pine", 46, -34, 1.55], ["ginkgo", -24, -36, 1.45], ["matcha", 24, -36, 1.45],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 780 + i), x, z, sc, i % 2 ? -0.22 : 0.22));

        // 典雅街燈、長凳、花槽、咖啡桌與花叢
        [[-18.8, -16.8], [18.8, -16.8], [-18.8, 18.2], [18.8, 18.2]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("lamp", 856 + i * 3), x, z, 0.95, 0.2);
        });
        place(plazaKit.makeProp("bench"), -10.2, 19.2, 1.0, 0.1);
        place(plazaKit.makeProp("bench"), 10.2, 19.2, 1.0, -0.1);
        place(plazaKit.makeProp("table"), -22.5, 9.5, 1.0, 0.15);
        place(plazaKit.makeProp("table"), 22.8, 9.5, 1.0, -0.15);
        [[-15, 19.2], [15, 19.2], [-20.5, -10.5], [20.5, -10.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("planter", 942 + i), x, z, 1.0, i % 2 ? -0.2 : 0.2);
        });
        [[-27, -11, "bushA"], [27, -11, "bushB"], [-29, 10, "flowerA"], [29, 10, "flowerB"]].forEach(([x, z, k], i) => {
          place(plazaKit.makeProp(k), x, z, 0.98, i % 2 ? -0.16 : 0.16);
        });
        place(plazaKit.makeProp("cat"), -16.5, 18.8, 1.0, 0.2);
        place(plazaKit.makeProp("rabbit"), 16.5, 18.8, 1.0, -0.2);
      } else {
        // === 🌿 翡翠生態鎮：100% 主廣場森谷風貌（拱橋、風車、木屋、松櫻林、蘆葦野鴨、森林小動物！）===
        if (plazaKit.makeBridge) {
          place(plazaKit.makeBridge(166), 0, -24.0, 0.95, 1.57);
        }
        place(plazaKit.makeProp("windmill"), 25.5, -18.5, 0.96, -0.25);
        place(plazaKit.makeProp("cabin", 248), -26.5, -18.5, 0.92, 0.22);

        // 森林環帶樹木（松樹、抹茶樹、櫻花樹、銀杏樹交錯，完全不擋視線！）
        [
          ["pine", -38, -32, 1.5], ["pine", -20, -34, 1.48], ["ginkgo", -9, -32, 1.35],
          ["sakura", 11, -33, 1.38], ["pine", 22, -34, 1.52], ["pine", 38, -32, 1.5],
          ["matcha", -34, -14, 1.28], ["sakura", 34, -13, 1.28], ["ginkgo", -33, 4, 1.22],
          ["matcha", 33, 4, 1.22], ["sakura", -31, 17, 1.2], ["pine", 32, 17, 1.26],
          ["pine", -46, -12, 1.48], ["pine", 46, -12, 1.48],
        ].forEach(([k, x, z, sc], i) => place(plazaKit.makeTree(k, 740 + i), x, z, sc, i % 2 ? -0.22 : 0.22));

        // 河岸蘆葦與漂浮紙雕小鴨
        [[-16, -21.0], [-7.5, -20.8], [8.5, -20.8], [17.5, -21.2], [-24, -27.2], [24, -27.4]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("reed"), x, z, 0.95 + (i % 3) * 0.1, i % 2 ? 0.16 : -0.16);
        });
        [[-13.5, -24.2], [11.5, -24.4], [28.5, -23.6]].forEach(([x, z]) => {
          place(plazaKit.makeProp("duck"), x, z, 0.95, 0.1, "duck", 0.08);
        });

        // 花叢、漿果叢、青苔石、蘑菇、向日葵、木柵欄、花車、長凳與吊燈
        [
          [-21, -15, "bushA"], [20.5, -14.5, "berry"], [-25, 11.5, "flowerA"], [25, 11.5, "flowerB"],
          [-14, 19.5, "bushB"], [14, 19.5, "bushA"], [-29, -3.5, "berry"], [29, -3.5, "flowerA"],
        ].forEach(([x, z, k], i) => place(plazaKit.makeProp(k), x, z, 0.98, i % 2 ? -0.15 : 0.15));
        [[-23.5, -11.5], [23.5, -11.5], [-26.5, 15.5], [26.5, 15.5]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("rock"), x, z, 0.95, i % 2 ? 0.2 : -0.2);
          place(plazaKit.makeProp("mushroom"), x + (i % 2 ? -1.1 : 1.1), z + 0.4, 0.9, 0.1);
        });
        place(plazaKit.makeProp("sunflower"), -28, 12.5, 1.05, 0.16);
        place(plazaKit.makeProp("sunflower"), 28, 12.2, 1.05, -0.16);
        place(plazaKit.makeProp("fence"), -27.5, -9.5, 1.0, 0.15);
        place(plazaKit.makeProp("fence"), 27.5, -9.5, 1.0, -0.15);
        place(plazaKit.makeProp("cart"), -20.5, 15.5, 1.0, 0.22);
        place(plazaKit.makeProp("bench"), -10.5, 19.8, 1.0, 0.12);
        place(plazaKit.makeProp("bench"), 10.5, 19.8, 1.0, -0.12);
        [[-18.5, -16.5], [18.5, -16.5], [-18.5, 18.8], [18.5, 18.8]].forEach(([x, z], i) => {
          place(plazaKit.makeProp("hangLantern", 875 + i * 2), x, z, 1.0, i % 2 ? -0.22 : 0.22);
        });

        // 可愛森林小動物
        place(plazaKit.makeProp("deer"), -27.5, 8.8, 1.0, 0.25);
        place(plazaKit.makeProp("sheep"), 27.2, 8.4, 1.0, -0.2);
        place(plazaKit.makeProp("rabbit"), -15.5, 18.5, 1.0, 0.2);
        place(plazaKit.makeProp("fox"), 17.5, -16.5, 1.0, -0.22);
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
  // 主工廠：建立 3D 左右木頭指標路牌 ＋ 知識城鎮 3D 實景控制器
  // =========================================================================
  function createDistrictWorld3D({ THREE, paper, scene, world, getAniso, isMobile = false, plazaKit = null }) {
    const safeAniso = () => (typeof getAniso === "function" ? getAniso() : 4);
    const P3 = plazaKit?.P3 || null;
    const texLoader = new THREE.TextureLoader();
    const spriteTexCache = new Map();
    const valleyCache = new Map(); // districtId -> { mesh, tex, mat, geo }
    const sceneryCache = new Map(); // districtId -> { group, update, dispose }
    let activeViewId = "plaza";
    let activeScenery = null;

    const getSpriteTexture = (url) => {
      if (!url) return null;
      const cached = spriteTexCache.get(url);
      if (cached) return cached;
      const tex = texLoader.load(url, () => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = safeAniso();
        tex.needsUpdate = true;
      });
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = safeAniso();
      spriteTexCache.set(url, tex);
      return tex;
    };

    // 1) 主小鎮左右手繪木頭指標路牌（掛在 world 內）
    const plazaLeftSign = createWoodenSignpost(THREE, P3, paper, "left", safeAniso);
    plazaLeftSign.group.position.set(PLAZA_SIGNPOST_POS.left.x, 0, PLAZA_SIGNPOST_POS.left.z);
    plazaLeftSign.group.rotation.y = PLAZA_SIGNPOST_POS.left.yaw;
    world.add(plazaLeftSign.group);

    const plazaRightSign = createWoodenSignpost(THREE, P3, paper, "right", safeAniso);
    plazaRightSign.group.position.set(PLAZA_SIGNPOST_POS.right.x, 0, PLAZA_SIGNPOST_POS.right.z);
    plazaRightSign.group.rotation.y = PLAZA_SIGNPOST_POS.right.yaw;
    world.add(plazaRightSign.group);

    // 2) 知識城鎮獨立 3D 舞台
    const districtStage = new THREE.Group();
    districtStage.name = "knowledgeDistrictStage";
    districtStage.visible = false;
    scene.add(districtStage);

    const distLeftSign = createWoodenSignpost(THREE, P3, paper, "left", safeAniso);
    distLeftSign.group.position.set(DISTRICT_SIGNPOST_POS.left.x, 0, DISTRICT_SIGNPOST_POS.left.z);
    distLeftSign.group.rotation.y = DISTRICT_SIGNPOST_POS.left.yaw;
    districtStage.add(distLeftSign.group);

    const distRightSign = createWoodenSignpost(THREE, P3, paper, "right", safeAniso);
    distRightSign.group.position.set(DISTRICT_SIGNPOST_POS.right.x, 0, DISTRICT_SIGNPOST_POS.right.z);
    distRightSign.group.rotation.y = DISTRICT_SIGNPOST_POS.right.yaw;
    districtStage.add(distRightSign.group);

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
      // 切換快取谷底地景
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
      // 切換快取 3D 遠景與山巒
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

    // 共用建築立牌幾何（底邊錨於 y = 0）
    const sharedCardGeo = new THREE.PlaneGeometry(1, 1);
    sharedCardGeo.translate(0, 0.5, 0);

    // 柔和紙雕底部接觸陰影（去光環感，自然貼地！）
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    {
      const sctx = shadowCanvas.getContext("2d");
      const sg = sctx.createRadialGradient(64, 64, 10, 64, 64, 58);
      sg.addColorStop(0, "rgba(48, 42, 32, 0.42)");
      sg.addColorStop(0.62, "rgba(58, 52, 40, 0.18)");
      sg.addColorStop(1, "rgba(58, 52, 40, 0)");
      sctx.fillStyle = sg;
      sctx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowGeo = new THREE.PlaneGeometry(3.8, 3.2);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

    // 停擺 ⚠️、高星 ★ 與奇觀 👑 小徽章（NPOT 無 mipmap 貼圖）
    const makeBadgeTex = (bg, border, text, color) => {
      const cv = document.createElement("canvas");
      cv.width = 160;
      cv.height = 80;
      const c = cv.getContext("2d");
      drawRoundedRectPath(c, 8, 10, 144, 60, 28);
      c.fillStyle = bg;
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = border;
      c.stroke();
      c.font = '900 32px "Noto Sans TC", sans-serif';
      c.fillStyle = color;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, 80, 42);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      return t;
    };
    const warnBadgeTex = makeBadgeTex("#fff2e8", "#c84b1d", "⚠️ 停擺", "#b5360b");
    const starBadgeTex = makeBadgeTex("#fff7db", "#b3730a", "★ 高星", "#854c04");
    const wonderBadgeTex = makeBadgeTex("#fdf2ff", "#9b4dca", "👑 奇觀", "#6d28a0");
    const badgeGeo = new THREE.PlaneGeometry(2.15, 1.06);
    const warnBadgeMat = new THREE.MeshBasicMaterial({ map: warnBadgeTex, transparent: true, alphaTest: 0.1, depthWrite: false, side: THREE.DoubleSide });
    const starBadgeMat = new THREE.MeshBasicMaterial({ map: starBadgeTex, transparent: true, alphaTest: 0.1, depthWrite: false, side: THREE.DoubleSide });
    const wonderBadgeMat = new THREE.MeshBasicMaterial({ map: wonderBadgeTex, transparent: true, alphaTest: 0.1, depthWrite: false, side: THREE.DoubleSide });

    // 滑鼠／觸控懸停地塊高亮（僅指向時柔和浮現，平時完全隱藏不破壞城鎮風景！）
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
    const hoverFrameMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(TILE_SIZE - 0.12, TILE_SIZE - 0.12),
      new THREE.MeshBasicMaterial({ map: hoverTex, transparent: true, depthWrite: false })
    );
    hoverFrameMesh.rotation.x = -Math.PI / 2;
    hoverFrameMesh.position.y = 0.085;
    hoverFrameMesh.visible = false;
    districtStage.add(hoverFrameMesh);

    const entitiesGroup = new THREE.Group();
    districtStage.add(entitiesGroup);

    let buildingInstList = [];
    let fogInstRef = null;
    let fogCenters = [];
    let warnInstRef = null;
    let warnCenters = [];
    let starInstRef = null;
    let starCenters = [];
    let wonderInstRef = null;
    let wonderCenters = [];
    let lastAppliedYaw = 0;
    let dynamicMaterials = [];
    let hoveredSignpost = null;

    const clearEntities = () => {
      while (entitiesGroup.children.length) {
        const ch = entitiesGroup.children[0];
        entitiesGroup.remove(ch);
        if (ch.isInstancedMesh && ch.dispose) ch.dispose();
      }
      dynamicMaterials.forEach((m) => { try { m.dispose(); } catch {} });
      dynamicMaterials = [];
      buildingInstList = [];
      fogInstRef = null;
      fogCenters = [];
      warnInstRef = null;
      warnCenters = [];
      starInstRef = null;
      starCenters = [];
      wonderInstRef = null;
      wonderCenters = [];
      lastAppliedYaw = 0;
    };

    const rebuildEntities = (snapshot) => {
      clearEntities();
      if (!snapshot?.district || !snapshot?.dState) return;
      const dist = snapshot.district;
      const dState = snapshot.dState;
      const evalRes = snapshot.evalRes;
      const bldById = {};
      (dist.buildings || []).forEach((b) => { if (b?.id) bldById[b.id] = b; });

      // 1) 確保本分鎮主谷底盤與 3D 環景已掛載顯示
      ensureDistrictBackdrop(dist.districtId);

      // 2) 更新去格子化城鎮核心動態地景（自然連貫溪流、山丘、建築基座）
      paintDistrictTownOverlay(overlayCanvas, snapshot);
      overlayTex.needsUpdate = true;

      // 3) 收集迷霧雲朵、已放置建築（依 buildingId 批次 InstancedMesh！）
      const byBldId = new Map();
      const shadowItems = [];
      const dummy = new THREE.Object3D();

      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const k = `${r},${c}`;
          const pos = tileToWorld(r, c);
          if (!dState.unlockedCells?.[k]) {
            fogCenters.push({ x: pos.x, z: pos.z, phase: r * 1.1 + c * 0.7 });
            continue;
          }
          const placed = dState.placed?.[k];
          if (!placed?.buildingId) continue;
          const def = bldById[placed.buildingId];
          if (!def) continue;
          const tr = evalRes?.tileResults?.[k];
          const active = Boolean(tr?.active);
          const lv = Math.max(1, Math.min(5, Number(tr?.level || placed.level || 1)));
          const tier = Number(def.tier || 1);
          const baseSize = tier === 3 ? 5.65 : (tier === 2 ? 4.45 : 3.95);
          const sz = baseSize * (1 + (lv - 1) * 0.06);
          const badgeY = 0.06 + sz + 0.48;

          if (!byBldId.has(def.id)) byBldId.set(def.id, { def, items: [] });
          byBldId.get(def.id).items.push({ x: pos.x, z: pos.z, active, lv, tier, sz });

          shadowItems.push({ x: pos.x, z: pos.z, tier });
          if (!active) {
            warnCenters.push({ x: pos.x, z: pos.z, y: badgeY, phase: r + c });
          } else if (tier === 3) {
            wonderCenters.push({ x: pos.x, z: pos.z, y: badgeY });
          } else if (lv >= 3) {
            starCenters.push({ x: pos.x, z: pos.z, y: badgeY });
          }
        }
      }

      // 4) 繪製所有建築柔和貼地陰影（1 draw call）
      if (shadowItems.length > 0) {
        const shInst = new THREE.InstancedMesh(shadowGeo, shadowMat, shadowItems.length);
        shInst.frustumCulled = false;
        shadowItems.forEach((it, idx) => {
          const sc = it.tier === 3 ? 1.32 : (it.tier === 2 ? 1.1 : 0.98);
          dummy.position.set(it.x, 0.055, it.z + 0.12);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc, 1, sc);
          dummy.updateMatrix();
          shInst.setMatrixAt(idx, dummy.matrix);
        });
        shInst.instanceMatrix.needsUpdate = true;
        entitiesGroup.add(shInst);
      }

      // 5) 依 buildingId 批次繪製紙雕建築立牌（49 棟全滿仍僅約 8–12 draw calls！）
      const tint = new THREE.Color();
      for (const { def, items } of byBldId.values()) {
        const tex = getSpriteTexture(def.sprite);
        const mat = new THREE.MeshLambertMaterial({
          map: tex,
          alphaTest: 0.28,
          transparent: false,
          side: THREE.DoubleSide,
        });
        dynamicMaterials.push(mat);
        const inst = new THREE.InstancedMesh(sharedCardGeo, mat, items.length);
        inst.castShadow = false;
        inst.receiveShadow = false;
        inst.frustumCulled = false;
        items.forEach((it, idx) => {
          dummy.position.set(it.x, 0.06, it.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(it.sz, it.sz, 1);
          dummy.updateMatrix();
          inst.setMatrixAt(idx, dummy.matrix);
          if (!it.active) tint.set("#9a9085");
          else if (it.tier === 3 || it.lv >= 4) tint.set("#fffaf0");
          else tint.set("#ffffff");
          inst.setColorAt(idx, tint);
        });
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        entitiesGroup.add(inst);
        buildingInstList.push({ inst, items });
      }

      // 6) 未開墾外圍輕盈迷霧雲朵（1 draw call）
      if (fogCenters.length > 0) {
        const fogTex = getSpriteTexture("assets/district_sprites/icon_fog.webp");
        const fogMat = new THREE.MeshLambertMaterial({
          map: fogTex,
          alphaTest: 0.16,
          transparent: true,
          opacity: 0.90,
          side: THREE.DoubleSide,
        });
        dynamicMaterials.push(fogMat);
        fogInstRef = new THREE.InstancedMesh(sharedCardGeo, fogMat, fogCenters.length);
        fogInstRef.frustumCulled = false;
        fogCenters.forEach((fc, idx) => {
          dummy.position.set(fc.x, 0.45, fc.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(3.8, 3.8, 1);
          dummy.updateMatrix();
          fogInstRef.setMatrixAt(idx, dummy.matrix);
        });
        fogInstRef.instanceMatrix.needsUpdate = true;
        entitiesGroup.add(fogInstRef);
      }

      // 7) 停擺 ⚠️、高星 ★ 與奇觀 👑 標誌（各 1 draw call）
      if (warnCenters.length > 0) {
        warnInstRef = new THREE.InstancedMesh(badgeGeo, warnBadgeMat, warnCenters.length);
        warnInstRef.frustumCulled = false;
        warnCenters.forEach((wc, idx) => {
          dummy.position.set(wc.x, wc.y, wc.z + 0.18);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          warnInstRef.setMatrixAt(idx, dummy.matrix);
        });
        warnInstRef.instanceMatrix.needsUpdate = true;
        entitiesGroup.add(warnInstRef);
      }
      if (starCenters.length > 0) {
        starInstRef = new THREE.InstancedMesh(badgeGeo, starBadgeMat, starCenters.length);
        starInstRef.frustumCulled = false;
        starCenters.forEach((si, idx) => {
          dummy.position.set(si.x, si.y, si.z + 0.16);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.84, 0.84, 1);
          dummy.updateMatrix();
          starInstRef.setMatrixAt(idx, dummy.matrix);
        });
        starInstRef.instanceMatrix.needsUpdate = true;
        entitiesGroup.add(starInstRef);
      }
      if (wonderCenters.length > 0) {
        wonderInstRef = new THREE.InstancedMesh(badgeGeo, wonderBadgeMat, wonderCenters.length);
        wonderInstRef.frustumCulled = false;
        wonderCenters.forEach((wi, idx) => {
          dummy.position.set(wi.x, wi.y, wi.z + 0.18);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.96, 0.96, 1);
          dummy.updateMatrix();
          wonderInstRef.setMatrixAt(idx, dummy.matrix);
        });
        wonderInstRef.instanceMatrix.needsUpdate = true;
        entitiesGroup.add(wonderInstRef);
      }
    };

    const animDummy = new THREE.Object3D();
    const update = (elapsed, curYaw = 0) => {
      const allSigns = activeViewId === "plaza" ? [plazaLeftSign, plazaRightSign] : [distLeftSign, distRightSign];
      for (const s of allSigns) {
        const targetSc = hoveredSignpost === s ? 1.07 : 1.0;
        const curSc = s.group.scale.x;
        if (Math.abs(curSc - targetSc) > 0.002) {
          s.group.scale.setScalar(curSc + (targetSc - curSc) * 0.18);
        }
      }
      if (activeViewId === "plaza") return;

      if (activeScenery) activeScenery.update(elapsed);

      const sinY = Math.sin(curYaw);
      const cosY = Math.cos(curYaw);

      if (Math.abs(curYaw - lastAppliedYaw) > 0.002) {
        lastAppliedYaw = curYaw;
        for (const group of buildingInstList) {
          for (let i = 0; i < group.items.length; i++) {
            const it = group.items[i];
            animDummy.position.set(it.x, 0.06, it.z);
            animDummy.rotation.set(0, curYaw, 0);
            animDummy.scale.set(it.sz, it.sz, 1);
            animDummy.updateMatrix();
            group.inst.setMatrixAt(i, animDummy.matrix);
          }
          group.inst.instanceMatrix.needsUpdate = true;
        }
        if (starInstRef && starCenters.length) {
          for (let i = 0; i < starCenters.length; i++) {
            const si = starCenters[i];
            animDummy.position.set(si.x + sinY * 0.16, si.y, si.z + cosY * 0.16);
            animDummy.rotation.set(0, curYaw, 0);
            animDummy.scale.set(0.84, 0.84, 1);
            animDummy.updateMatrix();
            starInstRef.setMatrixAt(i, animDummy.matrix);
          }
          starInstRef.instanceMatrix.needsUpdate = true;
        }
        if (wonderInstRef && wonderCenters.length) {
          for (let i = 0; i < wonderCenters.length; i++) {
            const wi = wonderCenters[i];
            animDummy.position.set(wi.x + sinY * 0.18, wi.y, wi.z + cosY * 0.18);
            animDummy.rotation.set(0, curYaw, 0);
            animDummy.scale.set(0.96, 0.96, 1);
            animDummy.updateMatrix();
            wonderInstRef.setMatrixAt(i, animDummy.matrix);
          }
          wonderInstRef.instanceMatrix.needsUpdate = true;
        }
      }

      if (fogInstRef && fogCenters.length) {
        for (let i = 0; i < fogCenters.length; i++) {
          const fc = fogCenters[i];
          animDummy.position.set(fc.x, 0.48 + Math.sin(elapsed * 1.45 + fc.phase) * 0.18, fc.z);
          animDummy.rotation.set(0, curYaw, 0);
          animDummy.scale.set(3.8, 3.8, 1);
          animDummy.updateMatrix();
          fogInstRef.setMatrixAt(i, animDummy.matrix);
        }
        fogInstRef.instanceMatrix.needsUpdate = true;
      }
      if (warnInstRef && warnCenters.length) {
        for (let i = 0; i < warnCenters.length; i++) {
          const wc = warnCenters[i];
          animDummy.position.set(wc.x + sinY * 0.18, wc.y + Math.sin(elapsed * 3.8 + wc.phase) * 0.14, wc.z + cosY * 0.18);
          animDummy.rotation.set(0, curYaw, 0);
          animDummy.scale.set(1, 1, 1);
          animDummy.updateMatrix();
          warnInstRef.setMatrixAt(i, animDummy.matrix);
        }
        warnInstRef.instanceMatrix.needsUpdate = true;
      }
    };

    const setSignpostTargets = ({ prev, next } = {}) => {
      plazaLeftSign.paint(prev);
      plazaRightSign.paint(next);
      distLeftSign.paint(prev);
      distRightSign.paint(next);
    };

    const setActiveView = (viewId, snapshot = null) => {
      activeViewId = viewId || "plaza";
      const inDistrict = activeViewId !== "plaza";
      districtStage.visible = inDistrict;
      hoverFrameMesh.visible = false;
      hoveredSignpost = null;
      if (inDistrict && snapshot) {
        rebuildEntities(snapshot);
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

    const getActiveSignpostHitMeshes = () => (
      activeViewId === "plaza"
        ? [plazaLeftSign.hitMesh, plazaRightSign.hitMesh]
        : [distLeftSign.hitMesh, distRightSign.hitMesh]
    );

    const getActiveSignpostPositions = () => (
      activeViewId === "plaza" ? PLAZA_SIGNPOST_POS : DISTRICT_SIGNPOST_POS
    );

    const setHoverSignpostMesh = (mesh) => {
      if (!mesh) { hoveredSignpost = null; return; }
      const map = [plazaLeftSign, plazaRightSign, distLeftSign, distRightSign];
      hoveredSignpost = map.find((s) => s.hitMesh === mesh) || null;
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
      world.remove(plazaLeftSign.group);
      world.remove(plazaRightSign.group);
      plazaLeftSign.dispose();
      plazaRightSign.dispose();
      distLeftSign.dispose();
      distRightSign.dispose();
      scene.remove(districtStage);
      overlayGeo.dispose();
      overlayMat.dispose();
      overlayTex.dispose();
      sharedCardGeo.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      badgeGeo.dispose();
      warnBadgeMat.dispose();
      warnBadgeTex.dispose();
      starBadgeMat.dispose();
      starBadgeTex.dispose();
      wonderBadgeMat.dispose();
      wonderBadgeTex.dispose();
      hoverFrameMesh.geometry.dispose();
      hoverFrameMesh.material.dispose();
      hoverTex.dispose();
      for (const tex of spriteTexCache.values()) {
        try { tex.dispose(); } catch {}
      }
      spriteTexCache.clear();
    };

    return {
      districtStage,
      setSignpostTargets,
      setActiveView,
      refreshSnapshot,
      getActiveView: () => activeViewId,
      getActiveSignpostHitMeshes,
      getActiveSignpostPositions,
      setHoverSignpostMesh,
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
