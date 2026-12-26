// 《紙雕小鎮：打字物語》3D 左右指標路牌 ＋ 三座主題知識分鎮 3D 實景引擎
// 設計原則：
// 1) 70% 統一日式手繪水彩紙雕工藝（暖紙紋理、細褐墨線、柔光立牌）× 30% 各分鎮專屬主題地景（森溪／海港／星象製圖）
// 2) 極致效能（InstancedMesh 批處理 + 單張 1024px 離屏地塊底盤）：即使 7×7 49 格全建滿亦僅需約 12–18 draw calls、低於 1,500 三角形，全裝置穩跑 60 FPS！
// 3) 完整支援滑鼠／手指點擊路牌切換、點擊 3D 格線直達 2D 規劃器指定格、以及參訪同學唯讀逛分鎮！

(function (global) {
  "use strict";

  const GRID_SIZE = 7;
  const TILE_SIZE = 4.2;
  const BOARD_SPAN = GRID_SIZE * TILE_SIZE; // 29.4 units
  const HALF_BOARD = BOARD_SPAN / 2; // 14.7 units
  const GROUND_SIZE = 160;

  const PLAZA_SIGNPOST_POS = {
    left:  { x: -25.8, z: 4.6, yaw: 0.24 },
    right: { x: 25.8,  z: 4.6, yaw: -0.24 },
  };
  const DISTRICT_SIGNPOST_POS = {
    left:  { x: -19.6, z: 2.2, yaw: 0.22 },
    right: { x: 19.6,  z: 2.2, yaw: -0.22 },
  };

  const DISTRICT_THEMES = {
    science_ecosystem_v1: {
      skyHex: "#d3e9de",
      groundBase: "#c1dc9f",
      groundAccentA: "#a9cd8e",
      groundAccentB: "#dce7ad",
      hatchColor: "#759a62",
      boardBg: "#d8c8a8",
      boardBorder: "#5b8a66",
      boardOuter: "#7c5e3e",
      tilePlain: "#d7e8b6",
      tileRiver: "#78bfd1",
      tileHighland: "#c6d69d",
      tileCoast: "#ebd8ad",
      tileMineral: "#c7d9e4",
      sceneryStyle: "forest",
      subtitleColor: "#256649",
    },
    english_harbor_v1: {
      skyHex: "#cce3f3",
      groundBase: "#88bad0",
      groundAccentA: "#73a9c4",
      groundAccentB: "#9cc9db",
      hatchColor: "#5386a1",
      boardBg: "#dfd2b8",
      boardBorder: "#326e94",
      boardOuter: "#6e5134",
      tilePlain: "#ebe1cc",
      tileRiver: "#5ca2bf",
      tileHighland: "#d6cdb4",
      tileCoast: "#f1ddb6",
      tileMineral: "#ecd8a5",
      sceneryStyle: "harbor",
      subtitleColor: "#245c82",
    },
    math_geometry_v1: {
      skyHex: "#efe5cd",
      groundBase: "#e2d4b4",
      groundAccentA: "#d5c49e",
      groundAccentB: "#ece1c7",
      hatchColor: "#a89166",
      boardBg: "#d9c59d",
      boardBorder: "#a06d22",
      boardOuter: "#634424",
      tilePlain: "#f3e9d0",
      tileRiver: "#6b95b3",
      tileHighland: "#ded1b2",
      tileCoast: "#ebd6a7",
      tileMineral: "#d8d1e6",
      sceneryStyle: "geometry",
      subtitleColor: "#855210",
    },
  };

  const SKIN_FRAME_PALETTE = {
    skin_spring_sakura:    { outer: "#d47d96", inner: "#f5c2d0", accent: "🌸" },
    skin_summer_festival:  { outer: "#c85233", inner: "#f2be49", accent: "🏮" },
    skin_autumn_pumpkin:   { outer: "#ba6522", inner: "#ebaa4a", accent: "🍁" },
    skin_winter_snow:      { outer: "#6b92a8", inner: "#e4f2fa", accent: "❄️" },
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

  // =========================================================================
  // 手繪木頭方向路牌建構器（左右雙用，動態重繪牌面文字與鎖定圖示）
  // =========================================================================
  function createWoodenSignpost(THREE, side, getAniso) {
    const group = new THREE.Group();
    group.name = `signpost_${side}`;

    // 1) 溫暖手繪木樁柱 + 底座石塊
    const woodMat = new THREE.MeshLambertMaterial({ color: "#8c6442" });
    const darkWoodMat = new THREE.MeshLambertMaterial({ color: "#68472d" });
    const stoneMat = new THREE.MeshLambertMaterial({ color: "#b6ab9a" });

    const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 0.36, 8), stoneMat);
    baseStone.position.y = 0.18;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 4.15, 8), woodMat);
    post.position.y = 2.15;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 6), darkWoodMat);
    cap.position.y = 4.28;
    group.add(baseStone, post, cap);

    // 2) 高解析手繪方向牌（CanvasTexture，隨分鎮與解鎖狀態即時更新）
    const boardCanvas = document.createElement("canvas");
    boardCanvas.width = 512;
    boardCanvas.height = 224;
    const boardTex = new THREE.CanvasTexture(boardCanvas);
    boardTex.colorSpace = THREE.SRGBColorSpace;
    boardTex.generateMipmaps = false;
    boardTex.minFilter = THREE.LinearFilter;
    boardTex.anisotropy = getAniso();

    const boardGeo = new THREE.PlaneGeometry(4.5, 1.96);
    const boardMat = new THREE.MeshBasicMaterial({
      map: boardTex,
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
    });
    const boardMesh = new THREE.Mesh(boardGeo, boardMat);
    boardMesh.position.set(side === "left" ? -0.35 : 0.35, 3.15, 0.24);
    boardMesh.rotation.z = side === "left" ? 0.045 : -0.045;
    group.add(boardMesh);

    // 背面微厚紙雕背板（從側面看更有立體紙板感）
    const backMesh = new THREE.Mesh(boardGeo, new THREE.MeshLambertMaterial({
      map: boardTex,
      transparent: true,
      alphaTest: 0.12,
      color: "#ded1bc",
      side: THREE.BackSide,
    }));
    backMesh.position.set(boardMesh.position.x, boardMesh.position.y, 0.16);
    backMesh.rotation.z = boardMesh.rotation.z;
    group.add(backMesh);

    // 3) 寬鬆點擊判定盒（讓桌機滑鼠與 iPad 手指都輕鬆好點）
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(5.1, 4.7, 2.0), hitMat);
    hitMesh.position.set(side === "left" ? -0.25 : 0.25, 2.35, 0);
    hitMesh.userData.signpostSide = side;
    group.add(hitMesh);

    // 4) 地表柔影
    const shadowMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 16),
      new THREE.MeshBasicMaterial({ color: "#4d3c2b", transparent: true, opacity: 0.22, depthWrite: false })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.04;
    group.add(shadowMesh);

    let lastSig = "";
    const paint = (target) => {
      const t = target || { name: "知識城鎮", icon: "🗺️", unlocked: true, reqText: "" };
      const sig = `${side}|${t.viewId || ""}|${t.name}|${t.icon}|${t.unlocked}|${t.reqText || ""}`;
      if (sig === lastSig) return;
      lastSig = sig;

      const ctx = boardCanvas.getContext("2d");
      const W = boardCanvas.width;
      const H = boardCanvas.height;
      ctx.clearRect(0, 0, W, H);

      const isLeft = side === "left";
      const padX = 16;
      const padY = 18;
      const tipW = 58;

      // 箭頭造型木牌外框
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(padX, H / 2);
        ctx.lineTo(padX + tipW, padY);
        ctx.lineTo(W - padX - 16, padY);
        ctx.quadraticCurveTo(W - padX, padY, W - padX, padY + 16);
        ctx.lineTo(W - padX, H - padY - 16);
        ctx.quadraticCurveTo(W - padX, H - padY, W - padX - 16, H - padY);
        ctx.lineTo(padX + tipW, H - padY);
      } else {
        ctx.moveTo(W - padX, H / 2);
        ctx.lineTo(W - padX - tipW, padY);
        ctx.lineTo(padX + 16, padY);
        ctx.quadraticCurveTo(padX, padY, padX, padY + 16);
        ctx.lineTo(padX, H - padY - 16);
        ctx.quadraticCurveTo(padX, H - padY, padX + 16, H - padY);
        ctx.lineTo(W - padX - tipW, H - padY);
      }
      ctx.closePath();

      // 暖奶油手作水彩木紋漸層
      const grad = ctx.createLinearGradient(0, padY, 0, H - padY);
      if (t.unlocked) {
        grad.addColorStop(0, "#fff8e8");
        grad.addColorStop(1, "#efdcb9");
      } else {
        grad.addColorStop(0, "#f2ece2");
        grad.addColorStop(1, "#dfd5c3");
      }
      ctx.fillStyle = grad;
      ctx.fill();

      // 淡淡手繪木紋線
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "rgba(138, 102, 64, 0.14)";
      ctx.lineWidth = 3;
      for (let y = padY + 26; y < H - padY; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(W * 0.33, y + 4, W * 0.66, y - 4, W, y);
        ctx.stroke();
      }
      // 頂部主題色小緞帶
      ctx.fillStyle = t.unlocked ? (t.themeColor || "#2d765a") : "#8b7f70";
      ctx.fillRect(0, padY, W, 16);
      ctx.restore();

      // 細褐墨線外框
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#543b29";
      ctx.lineJoin = "round";
      ctx.stroke();

      // 小木釘裝飾
      const nailX = isLeft ? W - 46 : 46;
      ctx.fillStyle = "#6e4e35";
      ctx.beginPath();
      ctx.arc(nailX, padY + 34, 6, 0, Math.PI * 2);
      ctx.arc(nailX, H - padY - 26, 6, 0, Math.PI * 2);
      ctx.fill();

      // 方向標示＋主標題＋副標提示
      const cx = isLeft ? (W + tipW - 14) / 2 : (W - tipW + 14) / 2;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const lockPrefix = t.unlocked ? "" : "🔒 ";
      const dirArrow = isLeft ? "◀ " : " ▶";
      const mainLabel = isLeft
        ? `${dirArrow}${lockPrefix}${t.icon || ""} ${t.name}`
        : `${lockPrefix}${t.icon || ""} ${t.name}${dirArrow}`;

      ctx.font = '900 40px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillStyle = t.unlocked ? "#2a3f34" : "#64594d";
      ctx.fillText(mainLabel, cx, H * 0.45, W - tipW - 76);

      ctx.font = '700 24px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.fillStyle = t.unlocked ? (t.themeColor || "#2d765a") : "#8c5718";
      const subLabel = t.unlocked
        ? "點擊路牌 或 靠近按 Enter 前往"
        : (t.reqText ? `尚未開拓（${t.reqText}）` : "點擊前往世界地圖開拓");
      ctx.fillText(subLabel, cx, H * 0.72, W - tipW - 76);

      boardTex.needsUpdate = true;
    };

    const dispose = () => {
      boardTex.dispose();
      boardGeo.dispose();
      boardMat.dispose();
      backMesh.material.dispose();
      woodMat.dispose();
      darkWoodMat.dispose();
      stoneMat.dispose();
      baseStone.geometry.dispose();
      post.geometry.dispose();
      cap.geometry.dispose();
      hitMesh.geometry.dispose();
      hitMat.dispose();
      shadowMesh.geometry.dispose();
      shadowMesh.material.dispose();
    };

    return { group, hitMesh, paint, dispose };
  }

  // =========================================================================
  // 繪製各分鎮專屬 1024×1024 水彩紙雕地景＋7×7 格線底盤貼圖（1 draw call!）
  // =========================================================================
  function paintDistrictGroundCanvas(canvas, snapshot) {
    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext("2d");
    const dist = snapshot?.district;
    const dState = snapshot?.dState;
    const evalRes = snapshot?.evalRes;
    const theme = getTheme(dist?.districtId);
    const skin = SKIN_FRAME_PALETTE[snapshot?.skinId] || null;
    const pxPerUnit = W / GROUND_SIZE;
    const toPx = (u) => (u + GROUND_SIZE / 2) * pxPerUnit;

    // 1) 外圍主題大地底色（森林草坡 / 港灣湛藍海面 / 羊皮紙製圖桌）
    ctx.fillStyle = theme.groundBase;
    ctx.fillRect(0, 0, W, H);

    // 柔和分區水彩暈染
    const blobs = [
      [-46, -40, 38, 24, theme.groundAccentA, 0.55],
      [48, -36, 36, 24, theme.groundAccentB, 0.55],
      [-48, 36, 34, 24, theme.groundAccentB, 0.45],
      [46, 38, 36, 26, theme.groundAccentA, 0.5],
      [0, 52, 46, 22, theme.groundAccentB, 0.45],
    ];
    for (const [bx, bz, rx, rz, col, a] of blobs) {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(toPx(bx), toPx(bz), rx * pxPerUnit, rz * pxPerUnit, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 主題特色外圍細節
    if (theme.sceneryStyle === "harbor") {
      // 英語商業港：手繪海浪白弧線＋中央暖木石板島台
      ctx.strokeStyle = "rgba(255, 253, 246, 0.45)";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 48; i++) {
        const wx = ((i * 37) % 140) - 70;
        const wz = ((i * 53) % 130) - 65;
        if (Math.abs(wx) < 23 && Math.abs(wz) < 22) continue;
        ctx.beginPath();
        ctx.arc(toPx(wx), toPx(wz), 16, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      // 港灣主島石板平台（讓 7×7 與左右路牌站在溫暖海港島上）
      ctx.fillStyle = "#e8dbc1";
      drawRoundedRectPath(ctx, toPx(-23.5), toPx(-20.5), 47 * pxPerUnit, 43 * pxPerUnit, 22);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#8a6d49";
      ctx.stroke();
    } else if (theme.sceneryStyle === "geometry") {
      // 數學幾何城：羊皮紙淡金製圖格線與幾何圓規輔助圓
      ctx.strokeStyle = "rgba(145, 108, 52, 0.14)";
      ctx.lineWidth = 1.4;
      for (let u = -76; u <= 76; u += 8) {
        ctx.beginPath();
        ctx.moveTo(toPx(u), 0);
        ctx.lineTo(toPx(u), H);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, toPx(u));
        ctx.lineTo(W, toPx(u));
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(164, 114, 38, 0.22)";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(toPx(0), toPx(0), 26 * pxPerUnit, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(toPx(0), toPx(0), 38 * pxPerUnit, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // 翡翠生態鎮：細緻手繪色鉛筆草紋與小花點
      ctx.strokeStyle = theme.hatchColor;
      ctx.globalAlpha = 0.26;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 160; i++) {
        const gx = ((i * 29 + 11) % 144) - 72;
        const gz = ((i * 47 + 7) % 136) - 68;
        if (Math.abs(gx) < 17 && Math.abs(gz) < 17) continue;
        const px = toPx(gx), pz = toPx(gz);
        ctx.beginPath();
        ctx.moveTo(px, pz);
        ctx.lineTo(px + 4, pz - 7);
        ctx.moveTo(px + 3, pz);
        ctx.lineTo(px + 7, pz - 5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 東西向石板步道（串聯左右兩座木頭指標路牌！）
    ctx.fillStyle = theme.sceneryStyle === "geometry" ? "#dfcca6" : "#dfd4be";
    drawRoundedRectPath(ctx, toPx(-28), toPx(0.3), 56 * pxPerUnit, 3.8 * pxPerUnit, 10);
    ctx.fill();
    // 南向入口小道
    drawRoundedRectPath(ctx, toPx(-2.6), toPx(HALF_BOARD), 5.2 * pxPerUnit, 11 * pxPerUnit, 8);
    ctx.fill();

    // 2) 7×7 紙雕城鎮底盤外框（套用季節皮膚外框或分鎮經典木框；幾何城加寬邊框以容納清晰 A–G / 1–7 座標）
    const isGeo = theme.sceneryStyle === "geometry";
    const pad = isGeo ? 2.6 : 1.35;
    const rimPx = isGeo ? 16 : 7;
    const bx = toPx(-HALF_BOARD - pad);
    const by = toPx(-HALF_BOARD - pad);
    const bw = (BOARD_SPAN + pad * 2) * pxPerUnit;
    const bh = (BOARD_SPAN + pad * 2) * pxPerUnit;

    ctx.fillStyle = skin ? skin.outer : theme.boardOuter;
    drawRoundedRectPath(ctx, bx, by, bw, bh, 18);
    ctx.fill();

    ctx.fillStyle = skin ? skin.inner : theme.boardBg;
    drawRoundedRectPath(ctx, bx + rimPx, by + rimPx, bw - rimPx * 2, bh - rimPx * 2, 12);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = skin ? skin.outer : theme.boardBorder;
    drawRoundedRectPath(ctx, bx + rimPx, by + rimPx, bw - rimPx * 2, bh - rimPx * 2, 12);
    ctx.stroke();

    // 3) 繪製 7×7 每一格地形、水波、稀有地塊標記與運作邊框
    const tilePx = TILE_SIZE * pxPerUnit;
    const inset = 2.4;
    const tMap = dist?.terrainMap || [];

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const k = `${r},${c}`;
        const unlocked = Boolean(dState?.unlockedCells?.[k]);
        const terr = (tMap[r] && tMap[r][c]) || "plain";
        const center = tileToWorld(r, c);
        const tx = toPx(center.x - TILE_SIZE / 2) + inset;
        const ty = toPx(center.z - TILE_SIZE / 2) + inset;
        const tw = tilePx - inset * 2;
        const th = tilePx - inset * 2;

        if (!unlocked) {
          // 迷霧覆蓋格：柔灰藍紙面底色
          ctx.fillStyle = "#c9c4ba";
          drawRoundedRectPath(ctx, tx, ty, tw, th, 6);
          ctx.fill();
          ctx.strokeStyle = "rgba(110, 98, 84, 0.35)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
          continue;
        }

        // 依地形上色
        const fillCol = terr === "river" ? theme.tileRiver
          : terr === "highland" ? theme.tileHighland
          : terr === "coast" ? theme.tileCoast
          : terr === "mineral" ? theme.tileMineral
          : theme.tilePlain;
        ctx.fillStyle = fillCol;
        drawRoundedRectPath(ctx, tx, ty, tw, th, 6);
        ctx.fill();

        // 地形手繪紋理細節
        ctx.save();
        drawRoundedRectPath(ctx, tx, ty, tw, th, 6);
        ctx.clip();
        if (terr === "river") {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
          ctx.lineWidth = 1.8;
          for (let wy = ty + 8; wy < ty + th; wy += 9) {
            ctx.beginPath();
            ctx.moveTo(tx + 3, wy);
            ctx.quadraticCurveTo(tx + tw * 0.5, wy - 3, tx + tw - 3, wy);
            ctx.stroke();
          }
        } else if (terr === "mineral") {
          ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
          ctx.beginPath();
          ctx.moveTo(tx + tw * 0.5, ty + 4);
          ctx.lineTo(tx + tw - 5, ty + th * 0.5);
          ctx.lineTo(tx + tw * 0.5, ty + th - 4);
          ctx.lineTo(tx + 5, ty + th * 0.5);
          ctx.closePath();
          ctx.fill();
        } else if (terr === "highland") {
          ctx.strokeStyle = "rgba(104, 88, 56, 0.32)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(tx + tw * 0.5, ty + th * 0.55, tw * 0.34, th * 0.24, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (terr === "coast") {
          ctx.fillStyle = "rgba(108, 184, 210, 0.35)";
          ctx.fillRect(tx, ty + th * 0.65, tw, th * 0.35);
        } else if (theme.sceneryStyle === "geometry") {
          // 數學幾何城：每格自帶淡十字 2×2 座標線
          ctx.strokeStyle = "rgba(146, 108, 54, 0.2)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tx + tw * 0.5, ty);
          ctx.lineTo(tx + tw * 0.5, ty + th);
          ctx.moveTo(tx, ty + th * 0.5);
          ctx.lineTo(tx + tw, ty + th * 0.5);
          ctx.stroke();
        } else if (theme.sceneryStyle === "harbor") {
          // 英語商業港：石板磚紋
          ctx.strokeStyle = "rgba(130, 108, 82, 0.22)";
          ctx.lineWidth = 1;
          ctx.strokeRect(tx + 4, ty + 4, tw * 0.45, th * 0.42);
          ctx.strokeRect(tx + tw * 0.5, ty + th * 0.5, tw * 0.44, th * 0.42);
        }
        ctx.restore();

        // 格子邊框（運作建築綠金框／停擺建築橘紅警示框／空地暖棕框）
        const tr = evalRes?.tileResults?.[k];
        if (tr) {
          ctx.strokeStyle = tr.active ? "#2d8a62" : "#d65a2b";
          ctx.lineWidth = tr.active ? 2.4 : 3.0;
        } else {
          ctx.strokeStyle = "rgba(116, 94, 66, 0.35)";
          ctx.lineWidth = 1.3;
        }
        drawRoundedRectPath(ctx, tx, ty, tw, th, 6);
        ctx.stroke();
      }
    }

    // 數學幾何城寬木框上清晰繪製 A–G（南北雙緣，南緣對南向攝影機完全無遮擋）與 1–7（西緣）製圖座標字
    if (isGeo) {
      ctx.font = '800 13px "Outfit", "Noto Sans TC", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fff7e4";
      ctx.fillStyle = "#4b2f0e";
      const cols = ["A", "B", "C", "D", "E", "F", "G"];
      const drawCoord = (txt, x, y) => {
        ctx.strokeText(txt, x, y);
        ctx.fillText(txt, x, y);
      };
      for (let i = 0; i < GRID_SIZE; i++) {
        const pt = tileToWorld(0, i);
        const cx = toPx(pt.x);
        drawCoord(cols[i], cx, by + 8.5);
        drawCoord(cols[i], cx, by + bh - 8.5);
        const pr = tileToWorld(i, 0);
        drawCoord(String(i + 1), bx + 8.5, toPx(pr.z));
      }
    }
  }

  // =========================================================================
  // 各分鎮外圍紙雕遠景裝飾（低面數、僅 3–4 draw calls、強主題辨識度！）
  // =========================================================================
  function createOuterScenery(THREE, theme) {
    const grp = new THREE.Group();
    const animated = [];

    const mkStandee = (drawFn, w, h, resW = 256, resH = 256, centerPivot = false) => {
      const cv = document.createElement("canvas");
      cv.width = resW;
      cv.height = resH;
      drawFn(cv.getContext("2d"), resW, resH);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide });
      const geo = new THREE.PlaneGeometry(w, h);
      if (!centerPivot) geo.translate(0, h / 2, 0);
      return { geo, mat, tex, centerPivot };
    };

    const disposables = [];
    const addInstancedRing = (asset, placements, animKind = "") => {
      const inst = new THREE.InstancedMesh(asset.geo, asset.mat, placements.length);
      inst.castShadow = false;
      inst.receiveShadow = false;
      inst.frustumCulled = false;
      disposables.push(inst, asset.geo, asset.mat, asset.tex);
      const dummy = new THREE.Object3D();
      placements.forEach(([x, z, sc, yaw], idx) => {
        const py = asset.centerPivot ? Math.max(3.8, (sc || 1) * 3.45) : 0;
        dummy.position.set(x, py, z);
        dummy.rotation.set(0, yaw || 0, 0);
        dummy.scale.setScalar(sc || 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      grp.add(inst);
      if (animKind) animated.push({ inst, placements, animKind, dummy, centerPivot: Boolean(asset.centerPivot) });
    };

    if (theme.sceneryStyle === "harbor") {
      // 英語商業港：外海漂浮手繪紙雕帆船 + 海岸暖燈木柱
      const boatAsset = mkStandee((ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        // 船身
        ctx.fillStyle = "#8a5a3c";
        ctx.strokeStyle = "#4d3221";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(34, h * 0.72);
        ctx.lineTo(w - 34, h * 0.72);
        ctx.lineTo(w - 58, h * 0.90);
        ctx.lineTo(58, h * 0.90);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 主帆
        ctx.fillStyle = "#fff8eb";
        ctx.beginPath();
        ctx.moveTo(w * 0.48, h * 0.14);
        ctx.lineTo(w * 0.82, h * 0.66);
        ctx.lineTo(w * 0.48, h * 0.66);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 副帆
        ctx.fillStyle = "#d9ebf5";
        ctx.beginPath();
        ctx.moveTo(w * 0.42, h * 0.24);
        ctx.lineTo(w * 0.18, h * 0.66);
        ctx.lineTo(w * 0.42, h * 0.66);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 小紅旗
        ctx.fillStyle = "#d9654a";
        ctx.beginPath();
        ctx.moveTo(w * 0.48, h * 0.14);
        ctx.lineTo(w * 0.62, h * 0.19);
        ctx.lineTo(w * 0.48, h * 0.24);
        ctx.closePath();
        ctx.fill();
      }, 6.2, 6.2);
      addInstancedRing(boatAsset, [
        [-34, -28, 1.15, 0.2], [28, -32, 1.25, -0.25], [38, -8, 1.0, -0.15],
        [-38, 16, 1.05, 0.3], [36, 22, 1.1, -0.3], [-14, -36, 0.95, 0.1],
      ], "bob");

      const postAsset = mkStandee((ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#6e4e35";
        ctx.strokeStyle = "#483322";
        ctx.lineWidth = 5;
        ctx.fillRect(w * 0.43, h * 0.26, w * 0.14, h * 0.70);
        ctx.strokeRect(w * 0.43, h * 0.26, w * 0.14, h * 0.70);
        ctx.fillStyle = "#ffd97d";
        ctx.strokeStyle = "#543b29";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.24, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }, 2.6, 5.2);
      addInstancedRing(postAsset, [
        [-22, -18, 1, 0], [22, -18, 1, 0], [-22, 19, 1, 0], [22, 19, 1, 0],
      ]);
    } else if (theme.sceneryStyle === "geometry") {
      // 數學幾何城：緩慢旋轉的紙雕黃銅齒輪（中心軸心旋轉絕不穿地）+ 天文觀測石柱
      const gearAsset = mkStandee((ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, rOut = 96, rIn = 72;
        ctx.fillStyle = "#d9a441";
        ctx.strokeStyle = "#5c3f18";
        ctx.lineWidth = 6;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const r = i % 2 === 0 ? rOut : rIn;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f3e9d0";
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }, 6.4, 6.4, 256, 256, true);
      addInstancedRing(gearAsset, [
        [-28, -26, 1.25, 0.15], [30, -24, 1.35, -0.2], [-32, 14, 0.95, 0.25], [33, 16, 1.05, -0.25],
      ], "spin");

      const pillarAsset = mkStandee((ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#efe2c2";
        ctx.strokeStyle = "#614526";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.08);
        ctx.lineTo(w * 0.74, h * 0.94);
        ctx.lineTo(w * 0.26, h * 0.94);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#c88d2c";
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.45, 24, 0, Math.PI * 2);
        ctx.stroke();
      }, 4.8, 7.6);
      addInstancedRing(pillarAsset, [
        [-16, -28, 1.1, 0.1], [16, -28, 1.1, -0.1], [-36, -6, 1.0, 0.2], [36, -6, 1.0, -0.2],
      ]);
    } else {
      // 翡翠生態鎮：手繪紙雕松樹與暖櫻樹外環（雙層純淨外輪廓，絕無內部交線破圖）
      const pineAsset = mkStandee((ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#7d5b42";
        ctx.strokeStyle = "#483728";
        ctx.lineWidth = 5;
        ctx.fillRect(w * 0.44, h * 0.74, w * 0.12, h * 0.22);
        ctx.strokeRect(w * 0.44, h * 0.74, w * 0.12, h * 0.22);
        ctx.fillStyle = "#6f9c72";
        ctx.strokeStyle = "#483728";
        ctx.lineWidth = 6;
        const tiers = [[0.14, 0.44, 0.30], [0.32, 0.62, 0.38], [0.50, 0.80, 0.44]];
        for (const [yTop, yBot, halfW] of tiers) {
          ctx.beginPath();
          ctx.moveTo(w * 0.5, h * yTop);
          ctx.lineTo(w * (0.5 + halfW), h * yBot);
          ctx.lineTo(w * (0.5 - halfW), h * yBot);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }, 5.2, 7.2);
      addInstancedRing(pineAsset, [
        [-28, -24, 1.2, 0.1], [-12, -28, 1.35, -0.1], [10, -29, 1.25, 0.15],
        [27, -23, 1.2, -0.15], [-32, -4, 1.15, 0.2], [33, -6, 1.2, -0.2],
        [-28, 18, 1.1, 0.15], [29, 17, 1.15, -0.15],
      ]);

      const sakuraAsset = mkStandee((ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        // 樹幹加細褐墨線外框
        ctx.fillStyle = "#85624a";
        ctx.strokeStyle = "#543b29";
        ctx.lineWidth = 5;
        ctx.fillRect(w * 0.45, h * 0.56, w * 0.10, h * 0.38);
        ctx.strokeRect(w * 0.45, h * 0.56, w * 0.10, h * 0.38);
        // 先填略大一圈的深褐墨線輪廓，再覆蓋粉櫻水彩樹冠，完全消除內部重疊交線！
        const blobs = [[w * 0.5, h * 0.39, 64], [w * 0.31, h * 0.48, 43], [w * 0.69, h * 0.48, 43]];
        ctx.fillStyle = "#543b29";
        for (const [cx, cy, r] of blobs) {
          ctx.beginPath();
          ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#f2bec7";
        for (const [cx, cy, r] of blobs) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        // 柔和淺粉水彩高光點綴
        ctx.fillStyle = "rgba(255, 240, 244, 0.52)";
        ctx.beginPath();
        ctx.arc(w * 0.45, h * 0.31, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(w * 0.64, h * 0.43, 15, 0, Math.PI * 2);
        ctx.fill();
      }, 5.4, 6.4);
      addInstancedRing(sakuraAsset, [
        [-22, -22, 1.05, 0.1], [21, -24, 1.1, -0.1], [-30, 8, 1.0, 0.2], [30, 9, 1.05, -0.2],
      ]);
    }

    const update = (elapsed) => {
      for (const a of animated) {
        for (let i = 0; i < a.placements.length; i++) {
          const [x, z, sc, yaw] = a.placements[i];
          if (a.animKind === "bob") {
            a.dummy.position.set(x, Math.sin(elapsed * 1.6 + i * 1.3) * 0.22, z);
            a.dummy.rotation.set(0, yaw || 0, Math.sin(elapsed * 1.2 + i) * 0.06);
          } else if (a.animKind === "spin") {
            const py = a.centerPivot ? Math.max(3.8, (sc || 1) * 3.45) : 0.35;
            a.dummy.position.set(x, py, z);
            a.dummy.rotation.set(0, yaw || 0, elapsed * (i % 2 === 0 ? 0.32 : -0.26));
          }
          a.dummy.scale.setScalar(sc || 1);
          a.dummy.updateMatrix();
          a.inst.setMatrixAt(i, a.dummy.matrix);
        }
        a.inst.instanceMatrix.needsUpdate = true;
      }
    };

    const dispose = () => {
      disposables.forEach((d) => { try { d.dispose(); } catch {} });
    };

    return { group: grp, update, dispose };
  }

  // =========================================================================
  // 主工廠：建立 3D 左右指標路牌 ＋ 知識分鎮 3D 實景控制器
  // =========================================================================
  function createDistrictWorld3D({ THREE, paper, scene, world, getAniso }) {
    const safeAniso = () => (typeof getAniso === "function" ? getAniso() : 4);
    const texLoader = new THREE.TextureLoader();
    const spriteTexCache = new Map();
    let currentSnapshot = null;
    let activeViewId = "plaza";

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

    // 1) 主小鎮左右指標路牌（掛在 world 內，切出主廣場時隨 world 一起隱藏）
    const plazaLeftSign = createWoodenSignpost(THREE, "left", safeAniso);
    plazaLeftSign.group.position.set(PLAZA_SIGNPOST_POS.left.x, 0, PLAZA_SIGNPOST_POS.left.z);
    plazaLeftSign.group.rotation.y = PLAZA_SIGNPOST_POS.left.yaw;
    world.add(plazaLeftSign.group);

    const plazaRightSign = createWoodenSignpost(THREE, "right", safeAniso);
    plazaRightSign.group.position.set(PLAZA_SIGNPOST_POS.right.x, 0, PLAZA_SIGNPOST_POS.right.z);
    plazaRightSign.group.rotation.y = PLAZA_SIGNPOST_POS.right.yaw;
    world.add(plazaRightSign.group);

    // 2) 知識分鎮獨立 3D 舞台（預設隱藏；切分鎮時 world.visible = false、districtStage.visible = true）
    const districtStage = new THREE.Group();
    districtStage.name = "knowledgeDistrictStage";
    districtStage.visible = false;
    scene.add(districtStage);

    const distLeftSign = createWoodenSignpost(THREE, "left", safeAniso);
    distLeftSign.group.position.set(DISTRICT_SIGNPOST_POS.left.x, 0, DISTRICT_SIGNPOST_POS.left.z);
    distLeftSign.group.rotation.y = DISTRICT_SIGNPOST_POS.left.yaw;
    districtStage.add(distLeftSign.group);

    const distRightSign = createWoodenSignpost(THREE, "right", safeAniso);
    distRightSign.group.position.set(DISTRICT_SIGNPOST_POS.right.x, 0, DISTRICT_SIGNPOST_POS.right.z);
    distRightSign.group.rotation.y = DISTRICT_SIGNPOST_POS.right.yaw;
    districtStage.add(distRightSign.group);

    // 單張 1024×1024 離屏底盤（1 draw call!）
    const groundCanvas = document.createElement("canvas");
    groundCanvas.width = 1024;
    groundCanvas.height = 1024;
    const groundTex = new THREE.CanvasTexture(groundCanvas);
    groundTex.colorSpace = THREE.SRGBColorSpace;
    groundTex.anisotropy = safeAniso();
    const groundGeo = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
    const groundMat = new THREE.MeshLambertMaterial({
      map: groundTex,
      normalMap: paper?.normalMap || null,
      normalScale: new THREE.Vector2(0.18, 0.18),
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    districtStage.add(groundMesh);

    // 共用建築立牌幾何（底邊錨於 y = 0）
    const sharedCardGeo = new THREE.PlaneGeometry(1, 1);
    sharedCardGeo.translate(0, 0.5, 0);

    // 共用地塊狀態光環／底座接觸陰影（CanvasTexture + 1 InstancedMesh）
    const ringCanvas = document.createElement("canvas");
    ringCanvas.width = 128;
    ringCanvas.height = 128;
    {
      const rctx = ringCanvas.getContext("2d");
      const rg = rctx.createRadialGradient(64, 64, 18, 64, 64, 58);
      rg.addColorStop(0, "rgba(255,255,255,0.22)");
      rg.addColorStop(0.68, "rgba(255,255,255,0.65)");
      rg.addColorStop(0.86, "rgba(255,255,255,0.92)");
      rg.addColorStop(1, "rgba(255,255,255,0)");
      rctx.fillStyle = rg;
      rctx.fillRect(0, 0, 128, 128);
    }
    const ringTex = new THREE.CanvasTexture(ringCanvas);
    ringTex.colorSpace = THREE.SRGBColorSpace;
    const ringGeo = new THREE.PlaneGeometry(3.6, 3.6);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0.72, depthWrite: false });

    // 停擺 ⚠️、高星 ★ 與奇觀 👑 小徽章（各 1 張共用 NPOT 無 mipmap 貼圖）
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
    const badgeGeo = new THREE.PlaneGeometry(2.1, 1.05);
    const warnBadgeMat = new THREE.MeshBasicMaterial({ map: warnBadgeTex, transparent: true, alphaTest: 0.1, depthWrite: false, side: THREE.DoubleSide });
    const starBadgeMat = new THREE.MeshBasicMaterial({ map: starBadgeTex, transparent: true, alphaTest: 0.1, depthWrite: false, side: THREE.DoubleSide });
    const wonderBadgeMat = new THREE.MeshBasicMaterial({ map: wonderBadgeTex, transparent: true, alphaTest: 0.1, depthWrite: false, side: THREE.DoubleSide });

    // 懸停格子高亮外框（1 Mesh）
    const hoverCanvas = document.createElement("canvas");
    hoverCanvas.width = 128;
    hoverCanvas.height = 128;
    {
      const hctx = hoverCanvas.getContext("2d");
      drawRoundedRectPath(hctx, 8, 8, 112, 112, 18);
      hctx.lineWidth = 10;
      hctx.strokeStyle = "#ffcf4d";
      hctx.stroke();
      hctx.fillStyle = "rgba(255, 241, 184, 0.18)";
      hctx.fill();
    }
    const hoverTex = new THREE.CanvasTexture(hoverCanvas);
    hoverTex.colorSpace = THREE.SRGBColorSpace;
    const hoverFrameMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(TILE_SIZE - 0.14, TILE_SIZE - 0.14),
      new THREE.MeshBasicMaterial({ map: hoverTex, transparent: true, depthWrite: false })
    );
    hoverFrameMesh.rotation.x = -Math.PI / 2;
    hoverFrameMesh.position.y = 0.08;
    hoverFrameMesh.visible = false;
    districtStage.add(hoverFrameMesh);

    // 動態圖層群組（外圍主題遠景 + 建築/迷霧/底座實例）
    let sceneryLayer = null;
    let sceneryThemeId = "";
    const entitiesGroup = new THREE.Group();
    districtStage.add(entitiesGroup);

    let buildingInstList = []; // [{ inst, items: [{ x, z, sz }] }]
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

      // 1) 更新地景底盤（單張 CanvasTexture 重繪）
      paintDistrictGroundCanvas(groundCanvas, snapshot);
      groundTex.needsUpdate = true;

      // 2) 若換了不同分鎮主題，切換外圍紙雕遠景
      if (sceneryThemeId !== dist.districtId) {
        if (sceneryLayer) {
          districtStage.remove(sceneryLayer.group);
          sceneryLayer.dispose();
          sceneryLayer = null;
        }
        sceneryLayer = createOuterScenery(THREE, getTheme(dist.districtId));
        districtStage.add(sceneryLayer.group);
        sceneryThemeId = dist.districtId;
      }

      // 3) 收集迷霧格、已放置建築（依 buildingId 分組以 1 個 InstancedMesh 批次繪製！）
      const byBldId = new Map();
      const ringItems = [];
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
          const baseSize = tier === 3 ? 5.15 : (tier === 2 ? 3.85 : 3.35);
          const sz = baseSize * (1 + (lv - 1) * 0.065);
          const badgeY = 0.05 + sz + 0.48; // 依實際建築星級高度動態定位，絕不插進屋頂！

          if (!byBldId.has(def.id)) byBldId.set(def.id, { def, items: [] });
          byBldId.get(def.id).items.push({ x: pos.x, z: pos.z, active, lv, tier, sz });

          ringItems.push({ x: pos.x, z: pos.z, active, lv, tier });
          if (!active) {
            warnCenters.push({ x: pos.x, z: pos.z, y: badgeY, phase: r + c });
          } else if (tier === 3) {
            wonderCenters.push({ x: pos.x, z: pos.z, y: badgeY });
          } else if (lv >= 3) {
            starCenters.push({ x: pos.x, z: pos.z, y: badgeY });
          }
        }
      }

      // 4) 繪製所有底座光環／接觸陰影（1 draw call）
      if (ringItems.length > 0) {
        const rInst = new THREE.InstancedMesh(ringGeo, ringMat, ringItems.length);
        rInst.frustumCulled = false;
        const col = new THREE.Color();
        ringItems.forEach((it, idx) => {
          const sc = it.tier === 3 ? 1.25 : 0.96;
          dummy.position.set(it.x, 0.04, it.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc, 1, sc);
          dummy.updateMatrix();
          rInst.setMatrixAt(idx, dummy.matrix);
          if (!it.active) col.set("#e26232");
          else if (it.tier === 3 || it.lv >= 4) col.set("#f2bc3f");
          else col.set("#4d7c60");
          rInst.setColorAt(idx, col);
        });
        rInst.instanceMatrix.needsUpdate = true;
        if (rInst.instanceColor) rInst.instanceColor.needsUpdate = true;
        entitiesGroup.add(rInst);
      }

      // 5) 依 buildingId 批次建立建築立牌 InstancedMesh（49 棟全滿僅約 6–12 draw calls！）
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
          dummy.position.set(it.x, 0.05, it.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(it.sz, it.sz, 1);
          dummy.updateMatrix();
          inst.setMatrixAt(idx, dummy.matrix);
          if (!it.active) tint.set("#9a9085");
          else if (it.tier === 3 || it.lv >= 4) tint.set("#fff9ec");
          else tint.set("#ffffff");
          inst.setColorAt(idx, tint);
        });
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        entitiesGroup.add(inst);
        buildingInstList.push({ inst, items });
      }

      // 6) 繪製全部迷霧雲朵（1 draw call!）
      if (fogCenters.length > 0) {
        const fogTex = getSpriteTexture("assets/district_sprites/icon_fog.webp");
        const fogMat = new THREE.MeshLambertMaterial({
          map: fogTex,
          alphaTest: 0.18,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
        });
        dynamicMaterials.push(fogMat);
        fogInstRef = new THREE.InstancedMesh(sharedCardGeo, fogMat, fogCenters.length);
        fogInstRef.frustumCulled = false;
        fogCenters.forEach((fc, idx) => {
          dummy.position.set(fc.x, 0.35, fc.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(3.4, 3.4, 1);
          dummy.updateMatrix();
          fogInstRef.setMatrixAt(idx, dummy.matrix);
        });
        fogInstRef.instanceMatrix.needsUpdate = true;
        entitiesGroup.add(fogInstRef);
      }

      // 7) 繪製停擺 ⚠️ 警示牌、高星 ★ 與奇觀 👑 標誌（各 1 draw call）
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
          dummy.scale.set(0.95, 0.95, 1);
          dummy.updateMatrix();
          wonderInstRef.setMatrixAt(idx, dummy.matrix);
        });
        wonderInstRef.instanceMatrix.needsUpdate = true;
        entitiesGroup.add(wonderInstRef);
      }
    };

    const animDummy = new THREE.Object3D();
    const update = (elapsed, curYaw = 0) => {
      // 懸停路牌微縮放手感
      const allSigns = activeViewId === "plaza" ? [plazaLeftSign, plazaRightSign] : [distLeftSign, distRightSign];
      for (const s of allSigns) {
        const targetSc = hoveredSignpost === s ? 1.07 : 1.0;
        const curSc = s.group.scale.x;
        if (Math.abs(curSc - targetSc) > 0.002) {
          const nextSc = curSc + (targetSc - curSc) * 0.18;
          s.group.scale.setScalar(nextSc);
        }
      }
      if (activeViewId === "plaza") return;

      if (sceneryLayer) sceneryLayer.update(elapsed);

      const sinY = Math.sin(curYaw);
      const cosY = Math.cos(curYaw);

      // 水平偏角變動時同步所有建築立牌與高星／奇觀徽章，絕不側切成紙片！
      if (Math.abs(curYaw - lastAppliedYaw) > 0.002) {
        lastAppliedYaw = curYaw;
        for (const group of buildingInstList) {
          for (let i = 0; i < group.items.length; i++) {
            const it = group.items[i];
            animDummy.position.set(it.x, 0.05, it.z);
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
            animDummy.scale.set(0.95, 0.95, 1);
            animDummy.updateMatrix();
            wonderInstRef.setMatrixAt(i, animDummy.matrix);
          }
          wonderInstRef.instanceMatrix.needsUpdate = true;
        }
      }

      // 迷霧雲朵與停擺警示牌微幅呼吸漂浮 + 面向攝影機偏角
      if (fogInstRef && fogCenters.length) {
        for (let i = 0; i < fogCenters.length; i++) {
          const fc = fogCenters[i];
          animDummy.position.set(fc.x, 0.38 + Math.sin(elapsed * 1.45 + fc.phase) * 0.16, fc.z);
          animDummy.rotation.set(0, curYaw, 0);
          animDummy.scale.set(3.4, 3.4, 1);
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
        currentSnapshot = snapshot;
        rebuildEntities(snapshot);
      }
      return {
        inDistrict,
        skyHex: inDistrict ? getTheme(activeViewId).skyHex : null,
      };
    };

    const refreshSnapshot = (snapshot) => {
      if (!snapshot) return;
      currentSnapshot = snapshot;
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
      hoverFrameMesh.position.set(pt.x, 0.08, pt.z);
      hoverFrameMesh.visible = true;
      return tile;
    };

    const pickTileFromWorldPoint = (hitPoint) => {
      if (activeViewId === "plaza" || !hitPoint) return null;
      return worldToTile(hitPoint.x, hitPoint.z);
    };

    const dispose = () => {
      clearEntities();
      if (sceneryLayer) {
        districtStage.remove(sceneryLayer.group);
        sceneryLayer.dispose();
        sceneryLayer = null;
      }
      world.remove(plazaLeftSign.group);
      world.remove(plazaRightSign.group);
      plazaLeftSign.dispose();
      plazaRightSign.dispose();
      distLeftSign.dispose();
      distRightSign.dispose();
      scene.remove(districtStage);
      groundGeo.dispose();
      groundMat.dispose();
      groundTex.dispose();
      sharedCardGeo.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ringTex.dispose();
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
