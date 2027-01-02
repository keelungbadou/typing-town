// 《紙雕小鎮：打字物語》三座知識城鎮「真 3D 折紙建築 ＋ 3D 自然地形 ＋ 紙雕迷霧雲」模型庫
// 原則：
// 1) 100% 複用主小鎮廣場同一套 P3 紙雕工藝（boxFold / prismFold / crossCard / makeCard + paper.normalMap）
// 2) 所有模型基底嚴格貼齊 y = 0 往上長出，徹底消滅「2D 等角貼紙浮空」與「畫在草地上的圓圈」
// 3) 內建星級外觀演進（Lv.3+ 暖金燈籠、Lv.5 榮譽小旗）與停擺暗燈視覺

(function (global) {
  "use strict";

  function createDistrictModelFactory(deps) {
    const {
      THREE, P2, P3, paper, printOpts,
      paintPencilHouseWall, paintPencilRoof,
      bMat, smMat, addAwning, addChimney, addSignPedestal,
      plazaKit,
    } = deps;

    const pMat = (col, ns = 0.24) => {
      const pns = Math.min(0.68, ns * 2.05);
      return (typeof bMat === "function" ? bMat(col, pns) : (typeof smMat === "function" ? smMat(col, pns) : new THREE.MeshLambertMaterial({ color: col })));
    };
    const sMat = (col, ns = 0.26) => {
      const pns = Math.min(0.72, ns * 2.1);
      return (typeof smMat === "function" ? smMat(col, pns) : pMat(col, ns));
    };

    const letterSignCache = new Map();
    const makeLetterSign = (letter, bgHex, fgHex, w = 1.15, h = 1.05) => {
      const cacheKey = `${letter}|${bgHex}|${fgHex}|${w}|${h}`;
      let entry = letterSignCache.get(cacheKey);
      if (!entry) {
        const cv = document.createElement("canvas");
        cv.width = 128;
        cv.height = 128;
        const g = cv.getContext("2d");
        g.fillStyle = bgHex;
        g.beginPath();
        g.roundRect(8, 8, 112, 112, 22);
        g.fill();
        g.lineWidth = 10;
        g.strokeStyle = "#5c3d22";
        g.stroke();
        g.font = '900 72px "Outfit", "Noto Sans TC", sans-serif';
        g.fillStyle = fgHex;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(letter, 64, 68);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
        const geo = new THREE.PlaneGeometry(w, h);
        entry = { tex, mat, geo };
        letterSignCache.set(cacheKey, entry);
      }
      const mesh = new THREE.Mesh(entry.geo, entry.mat);
      mesh.userData.isDistrictCanvasSign = true;
      mesh.userData.isSharedSign = true;
      return mesh;
    };

    const makeBoxHouse = ({ w, d, wallH, roofH, wall, trim, shutter, roof, door = true, archDoor = false, stories = 1, seed = 101, overhang = 0.28 }) => {
      const h = P3.boxFold({
        w, d, wallH, roofH, overhang, paper, seed, print: printOpts,
        paints: {
          front: paintPencilHouseWall(P2, { wall, trim, shutter, door, archDoor, stories }),
          gable: paintPencilHouseWall(P2, { wall: P2.shade(wall, -0.04), trim, shutter, door: false, stories }),
          roof: paintPencilRoof(P2, roof, 4),
        },
      });
      h.position.set(0, 0, d * 0.5);
      return h;
    };

    const makeClockDialGroup = (radius, frameCol = "#cfa354") => {
      const dial = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.14, 14), pMat(frameCol));
      rim.rotation.x = Math.PI / 2;
      const face = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, 0.17, 14), pMat("#fffcf2"));
      face.rotation.x = Math.PI / 2;
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.09, radius * 0.5, 0.2), pMat("#3d3126"));
      h1.position.set(0, radius * 0.16, 0.02);
      const h2 = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.42, radius * 0.08, 0.2), pMat("#3d3126"));
      h2.position.set(radius * 0.14, 0, 0.02);
      dial.add(rim, face, h1, h2);
      return dial;
    };

    const makeGearMesh = (outerR = 0.72, col = "#d9a441") => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(outerR * 0.78, outerR * 0.78, 0.14, 10), pMat(col));
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const t = new THREE.Mesh(new THREE.BoxGeometry(outerR * 0.26, outerR * 0.28, 0.14), pMat(col));
        t.position.set(Math.cos(a) * outerR * 0.84, Math.sin(a) * outerR * 0.84, 0);
        t.rotation.z = a;
        g.add(t);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(outerR * 0.26, outerR * 0.26, 0.2, 8), pMat("#fff6df"));
      hub.rotation.x = Math.PI / 2;
      g.add(hub);
      return g;
    };

    // 共用縮小版經典建築（直接以主廣場同款造型換色打造！）
    const buildMiniClocktower = (domeCol = "#5f937a", seed = 109) => {
      const grp = new THREE.Group();
      const tower = P3.prismFold(P2.shape.ngon(6, 1.38), {
        h: 4.8, roof: "flat", center: true, paper, seed, print: printOpts,
        paints: {
          wall: paintPencilHouseWall(P2, { wall: "#f7eedd", trim: "#8a6b50", door: true, stories: 1, clock: true }),
          roof: (P) => { P.fill("#dfd2bc"); P.felt(0.6); },
        },
      });
      grp.add(tower);
      const dF = makeClockDialGroup(0.56);
      dF.position.set(0, 3.85, 1.24);
      const dB = makeClockDialGroup(0.56);
      dB.position.set(0, 3.85, -1.24);
      dB.rotation.y = Math.PI;
      grp.add(dF, dB);
      const cornice = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.36, 0.24, 6), pMat("#e8dac0"));
      cornice.position.y = 4.92;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.06, 12, 8), pMat(domeCol));
      dome.scale.set(1, 0.85, 1); dome.position.y = 5.6; dome.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.0, 10), pMat(domeCol));
      tip.position.y = 6.38;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), pMat("#cfa354"));
      finial.position.y = 6.95;
      grp.add(cornice, dome, tip, finial);
      return grp;
    };

    const buildMiniLibrary = (roofCol = "#5c8c72", wallCol = "#f2dfb2", accentCol = "#5d86a4", seed = 205) => {
      const grp = new THREE.Group();
      const shop = makeBoxHouse({ w: 3.4, d: 2.6, wallH: 2.5, roofH: 1.5, wall: wallCol, trim: "#7c5a3e", shutter: "#7ca395", roof: roofCol, stories: 2, seed });
      grp.add(shop);
      addAwning(grp, 2.2, 1.35, 1.55, roofCol, "#faf3e2", seed + 1);
      // 屋頂迷你翻開故事書
      const book = new THREE.Group();
      const cL = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.05, 0.08), pMat(accentCol));
      cL.position.set(-0.4, 0.52, 0.06); cL.rotation.y = 0.3;
      const cR = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.05, 0.08), pMat(accentCol));
      cR.position.set(0.4, 0.52, 0.06); cR.rotation.y = -0.3;
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.94, 0.11), pMat("#fffcf2"));
      pL.position.set(-0.37, 0.52, 0.12); pL.rotation.y = 0.3;
      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.94, 0.11), pMat("#fffcf2"));
      pR.position.set(0.37, 0.52, 0.12); pR.rotation.y = -0.3;
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.08, 6), pMat("#cfa354"));
      spine.position.set(0, 0.52, -0.02);
      book.add(cL, cR, pL, pR, spine);
      book.position.set(0, 4.02, 0);
      grp.add(book);
      return grp;
    };

    const buildMiniBank = (roofCol = "#cfa354", wallCol = "#f7f0de", trimCol = "#8a6d52", seed = 311) => {
      const grp = new THREE.Group();
      const baseStep = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.24, 3.0), sMat("#d9cfb8"));
      baseStep.position.set(0, 0.12, 0.1);
      grp.add(baseStep);
      const hall = makeBoxHouse({ w: 3.3, d: 2.4, wallH: 2.25, roofH: 1.25, wall: wallCol, trim: trimCol, shutter: "#7ba89b", archDoor: true, roof: roofCol, stories: 1, seed });
      hall.position.y = 0.22;
      grp.add(hall);
      [-1.05, -0.35, 0.35, 1.05].forEach((cx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.9, 8), pMat("#fffcf2"));
        col.position.set(cx, 1.18, 1.44); col.castShadow = true;
        grp.add(col);
      });
      const entab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.42), pMat("#efe3cc"));
      entab.position.set(0, 2.2, 1.44);
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 14), pMat("#f2c249"));
      coin.rotation.x = Math.PI / 2; coin.position.set(0, 4.1, 0); coin.castShadow = true;
      grp.add(entab, coin);
      return grp;
    };

    const buildMiniForge = (roofCol = "#6f5b52", accentCol = "#e8783e", emblem = "anvil", seed = 411) => {
      const grp = new THREE.Group();
      const forge = makeBoxHouse({ w: 3.2, d: 2.5, wallH: 2.2, roofH: 1.35, wall: "#c8b7a2", trim: "#5c483c", roof: roofCol, stories: 1, seed });
      grp.add(forge);
      addChimney(grp, -0.95, 2.85, -0.35, "#7d5446");
      // 爐火暖光小窗
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.14), new THREE.MeshBasicMaterial({ color: accentCol }));
      glow.position.set(0.75, 0.85, 1.28);
      grp.add(glow);
      if (emblem === "gear") {
        const gear = makeGearMesh(0.56, "#d9a441");
        gear.position.set(1.68, 1.5, 0);
        gear.rotation.y = Math.PI / 2;
        gear.userData.spinAxis = "x";
        grp.add(gear);
        grp.userData.spinners = [...(grp.userData.spinners || []), gear];
      } else if (emblem === "anchor") {
        const rod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.12), pMat("#485c6b"));
        rod.position.set(0, 4.12, 0);
        const cross = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.12), pMat("#485c6b"));
        cross.position.set(0, 4.4, 0);
        const fluke = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 6, 12, Math.PI), pMat("#485c6b"));
        fluke.rotation.z = Math.PI;
        fluke.position.set(0, 3.88, 0);
        grp.add(rod, cross, fluke);
      } else {
        // 鐵砧與木炭堆
        const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.42), sMat("#4d4844"));
        anvilBase.position.set(-0.85, 0.18, 1.52);
        const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.46), sMat("#686460"));
        anvilTop.position.set(-0.85, 0.46, 1.52);
        grp.add(anvilBase, anvilTop);
      }
      return grp;
    };

    // =========================================================================
    // 共用「繪本水彩紙雕」精修工具套件（所有知識城鎮 T1/T2/T3 共用，確保一致質感）
    // =========================================================================
    const SB_INK = "#52351b";
    const _sbTexCache = new Map();
    const _sbMatCache = new Map();
    const _sbPaperMatCache = new Map();
    const _sbEdgeMatCache = new Map();
    const _sbSharedMatSet = new Set();
    const _sbSharedTexSet = new Set();
    const sb = {
      _paperNormalTex: null,
      paperNormal() {
        if (paper?.normalMap) return paper.normalMap;
        if (sb._paperNormalTex) return sb._paperNormalTex;
        const W = 128, H = 128;
        const h = new Float32Array(W * H);
        let s = 1337;
        const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
        for (let i = 0; i < W * H; i++) h[i] = (rnd() - 0.5) * 0.75;
        for (let y = 0; y < H; y++) {
          const rib = Math.sin((y / H) * Math.PI * 36) * 0.22;
          for (let x = 0; x < W; x++) h[y * W + x] += rib;
        }
        // 加入短纖壓紋凹凸感
        for (let f = 0; f < 90; f++) {
          let fx = Math.floor(rnd() * W), fy = Math.floor(rnd() * H);
          const ang = rnd() * Math.PI * 2, len = 4 + Math.floor(rnd() * 10);
          const delta = f % 2 === 0 ? 0.35 : -0.3;
          for (let k = 0; k < len; k++) {
            const xi = (Math.round(fx + Math.cos(ang) * k) + W * 4) % W;
            const yi = (Math.round(fy + Math.sin(ang) * k) + H * 4) % H;
            h[yi * W + xi] += delta;
          }
        }
        const cv = document.createElement("canvas");
        cv.width = W; cv.height = H;
        const g = cv.getContext("2d");
        const img = g.createImageData(W, H);
        const at = (x, y) => h[((y + H) % H) * W + ((x + W) % W)];
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const dx = (at(x - 1, y) - at(x + 1, y)) * 1.65;
            const dy = (at(x, y - 1) - at(x, y + 1)) * 1.65;
            const inv = 1 / Math.hypot(dx, dy, 1.0);
            const idx = (y * W + x) * 4;
            img.data[idx] = Math.round((dx * inv * 0.5 + 0.5) * 255);
            img.data[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
            img.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
            img.data[idx + 3] = 255;
          }
        }
        g.putImageData(img, 0, 0);
        const t = new THREE.CanvasTexture(cv);
        t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
        sb._paperNormalTex = t;
        return t;
      },
      paperMat(opts = {}) {
        const nm = opts.normalMap === null ? null : (opts.normalMap || sb.paperNormal());
        const ns = opts.normalScale ?? 0.56;
        const side = opts.side ?? THREE.FrontSide;
        const tr = Boolean(opts.transparent);
        const op = opts.opacity ?? 1;
        const ck = `${String(opts.color ?? "#ffffff").toLowerCase()}|${opts.map?.uuid || ""}|${ns}|${side}|${tr ? 1 : 0}|${op}|${nm ? 1 : 0}`;
        if (_sbPaperMatCache.has(ck)) return _sbPaperMatCache.get(ck);
        let m;
        if (typeof P3?.paperMaterial === "function" && !tr) {
          m = P3.paperMaterial({
            color: opts.color ?? "#ffffff",
            map: opts.map || null,
            normalMap: nm,
            normalScale: ns,
            side,
          });
        } else {
          m = new THREE.MeshLambertMaterial({
            color: opts.color ?? "#ffffff",
            map: opts.map || null,
            normalMap: nm,
            side,
            transparent: tr,
            opacity: op,
          });
          if (nm && m.normalScale) m.normalScale.set(ns, ns);
        }
        _sbPaperMatCache.set(ck, m);
        _sbSharedMatSet.add(m);
        if (opts.map) _sbSharedTexSet.add(opts.map);
        return m;
      },
      edge(geo, threshold = 25, opacity = 0.50) {
        const rawOp = Math.min(0.72, opacity * 1.18);
        const op = rawOp < 0.52 ? 0.44 : 0.62;
        const ok = Math.round(op * 100);
        let em = _sbEdgeMatCache.get(ok);
        if (!em) {
          em = new THREE.LineBasicMaterial({ color: SB_INK, transparent: true, opacity: op });
          _sbEdgeMatCache.set(ok, em);
          _sbSharedMatSet.add(em);
        }
        return new THREE.LineSegments(new THREE.EdgesGeometry(geo, threshold), em);
      },
      tex(key, base, hi, lo, seed = 17, drawFn = null, opts = {}) {
        if (_sbTexCache.has(key)) return _sbTexCache.get(key);
        const cv = document.createElement("canvas");
        cv.width = 256; cv.height = 256;
        const g = cv.getContext("2d");
        const grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, hi);
        grad.addColorStop(0.55, base);
        grad.addColorStop(1, lo);
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
        let s = Math.max(1, seed | 0);
        const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
        for (let i = 0; i < (opts.blotches || 48); i++) {
          const bx = rnd() * 256, by = rnd() * 256, br = 10 + rnd() * 28;
          g.fillStyle = i % 2 === 0 ? "rgba(255,250,235,0.085)" : "rgba(75,52,28,0.055)";
          g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
        }
        if (typeof drawFn === "function") drawFn(g, rnd);
        // 手工紙雕壓紋：橫向簾紋（laid ribs）＋綿密短紙纖維＋暖紙漿微斑
        for (let y = 0; y < 256; y += 6) {
          g.fillStyle = (y / 6) % 2 === 0 ? "rgba(255,250,236,0.042)" : "rgba(72,48,24,0.032)";
          g.fillRect(0, y, 256, 2);
        }
        for (let i = 0; i < 150; i++) {
          const fx = rnd() * 256, fy = rnd() * 256;
          const ang = rnd() * Math.PI * 2, len = 6 + rnd() * 14;
          const ex = fx + Math.cos(ang) * len, ey = fy + Math.sin(ang) * len;
          const cx = (fx + ex) * 0.5 + (rnd() - 0.5) * 4, cy = (fy + ey) * 0.5 + (rnd() - 0.5) * 4;
          g.strokeStyle = i % 2 === 0 ? "rgba(255,252,240,0.14)" : "rgba(82,56,30,0.11)";
          g.lineWidth = 0.8 + rnd() * 0.9;
          g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
        }
        for (let i = 0; i < 240; i++) {
          const sx = rnd() * 256, sy = rnd() * 256, sr = 0.7 + rnd() * 1.5;
          g.fillStyle = i % 3 === 0 ? "rgba(255,252,240,0.10)" : "rgba(65,45,25,0.085)";
          g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
        }
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = opts.wrapT || THREE.RepeatWrapping;
        if (opts.repeatX || opts.repeatY) t.repeat.set(opts.repeatX || 1, opts.repeatY || 1);
        _sbTexCache.set(key, t);
        _sbSharedTexSet.add(t);
        return t;
      },
      _mat(key, factory) {
        if (_sbMatCache.has(key)) return _sbMatCache.get(key);
        const m = factory();
        _sbMatCache.set(key, m);
        _sbSharedMatSet.add(m);
        return m;
      },
      soilMat(key = "sb_soil", base = "#b28e64", hi = "#c8a67c", lo = "#8e6c44", seed = 31) {
        return sb._mat(`soil_${String(base).toLowerCase()}`, () => {
          const map = sb.tex("__neutral_soil", "#efefef", "#ffffff", "#d8d8d8", 31, (g, rnd) => {
            for (let i = 0; i < 140; i++) {
              g.fillStyle = i % 3 === 0 ? "rgba(255,250,240,0.20)" : "rgba(65,52,38,0.14)";
              g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1 + rnd() * 2.8, 0, Math.PI * 2); g.fill();
            }
          });
          (map.userData || (map.userData = {})).isTintablePattern = true;
          return sb.paperMat({ color: base, map, normalScale: 0.54 });
        });
      },
      turfMat(key = "sb_turf", base = "#9fc068", hi = "#b8d47e", lo = "#82a650", seed = 41) {
        return sb._mat(`turf_${String(base).toLowerCase()}`, () => {
          const map = sb.tex("__neutral_turf", "#f0f0f0", "#ffffff", "#dcdcdc", 41, (g, rnd) => {
            for (let i = 0; i < 180; i++) {
              g.fillStyle = i % 2 === 0 ? "rgba(255,255,245,0.20)" : "rgba(60,72,48,0.13)";
              const x = rnd() * 256, y = rnd() * 256;
              g.fillRect(x, y, 2, 5 + rnd() * 4);
            }
          });
          (map.userData || (map.userData = {})).isTintablePattern = true;
          return sb.paperMat({ color: base, map, normalScale: 0.48 });
        });
      },
      waterMat(key = "sb_water", base = "#7ec4d2", hi = "#a8dde6", lo = "#5ca6b8", seed = 53) {
        return sb._mat(`water_${String(base).toLowerCase()}`, () => {
          const map = sb.tex("__neutral_water", "#f0f2f4", "#ffffff", "#d8e0e6", 53, (g, rnd) => {
            g.strokeStyle = "rgba(255,255,255,0.52)";
            g.lineWidth = 3;
            for (let i = 0; i < 18; i++) {
              const x = rnd() * 220, y = rnd() * 256, w = 22 + rnd() * 44;
              g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * 0.5, y - 4, x + w, y); g.stroke();
            }
          });
          (map.userData || (map.userData = {})).isTintablePattern = true;
          return sb.paperMat({ color: base, map, normalMap: null, transparent: true, opacity: 0.88 });
        });
      },
      plankMat(key, base, hi, lo, vertical = false, seed = 67) {
        const dir = vertical ? "v" : "h";
        return sb._mat(`plank_${dir}_${String(base).toLowerCase()}`, () => {
          const map = sb.tex(`__neutral_plank_${dir}`, "#f0f0f0", "#ffffff", "#dadada", vertical ? 67 : 71, (g) => {
            g.strokeStyle = "rgba(54,42,32,0.32)";
            g.lineWidth = 2.5;
            const n = 6;
            for (let i = 1; i < n; i++) {
              const pos = (256 / n) * i;
              g.beginPath();
              if (vertical) { g.moveTo(pos, 0); g.lineTo(pos, 256); }
              else { g.moveTo(0, pos); g.lineTo(256, pos); }
              g.stroke();
            }
            g.strokeStyle = "rgba(255,252,245,0.22)";
            g.lineWidth = 1.5;
            for (let i = 0; i < n; i++) {
              const pos = (256 / n) * i + 5;
              g.beginPath();
              if (vertical) { g.moveTo(pos, 0); g.lineTo(pos, 256); }
              else { g.moveTo(0, pos); g.lineTo(256, pos); }
              g.stroke();
            }
          });
          (map.userData || (map.userData = {})).isTintablePattern = true;
          return sb.paperMat({ color: base, map, normalScale: 0.56 });
        });
      },
      brickMat(key, base, hi, lo, seed = 79) {
        return sb._mat(`brick_${String(base).toLowerCase()}`, () => {
          const map = sb.tex("__neutral_brick", "#f0f0f0", "#ffffff", "#dadada", 79, (g, rnd) => {
            const rows = 8, cols = 4;
            const rh = 256 / rows, cw = 256 / cols;
            g.strokeStyle = "rgba(58,48,40,0.28)";
            g.lineWidth = 2;
            for (let r = 0; r < rows; r++) {
              const y = r * rh;
              const off = (r % 2) * (cw * 0.5);
              for (let c = -1; c <= cols; c++) {
                const x = c * cw + off;
                g.fillStyle = rnd() > 0.5 ? "rgba(255,252,245,0.14)" : "rgba(56,48,40,0.10)";
                g.fillRect(x + 2, y + 2, cw - 4, rh - 4);
                g.strokeRect(x, y, cw, rh);
              }
            }
          });
          (map.userData || (map.userData = {})).isTintablePattern = true;
          return sb.paperMat({ color: base, map, normalScale: 0.60 });
        });
      },
      shingleMat(key, base, hi, lo, rows = 20, seed = 89) {
        return sb._mat(`shingle_${String(base).toLowerCase()}`, () => {
          const rCount = 14;
          const map = sb.tex("__neutral_shingle", "#f0f0f0", "#ffffff", "#dadada", 89, (g, rnd) => {
            const rh = 256 / rCount, cw = 256 / 8;
            for (let r = 0; r < rCount; r++) {
              const y = r * rh;
              const off = (r % 2) * (cw * 0.5);
              for (let x = -cw; x < 256 + cw; x += cw) {
                g.fillStyle = rnd() > 0.5 ? "rgba(255,252,245,0.13)" : "rgba(52,38,26,0.09)";
                g.fillRect(x + off + 1, y + 1, cw - 2, rh - 2);
                g.strokeStyle = "rgba(52,38,26,0.34)";
                g.lineWidth = 1.6;
                g.beginPath();
                g.moveTo(x + off, y + rh);
                g.lineTo(x + off + cw, y + rh);
                g.stroke();
                g.strokeStyle = "rgba(52,38,26,0.18)";
                g.lineWidth = 1.2;
                g.beginPath();
                g.moveTo(x + off, y);
                g.lineTo(x + off, y + rh);
                g.stroke();
              }
            }
          }, { blotches: 14 });
          (map.userData || (map.userData = {})).isTintablePattern = true;
          return sb.paperMat({ color: base, map, normalScale: 0.66 });
        });
      },
      normalizeExtrudeUV(geo, scale = 0.45) {
        const uv = geo.attributes.uv;
        if (!uv) return geo;
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, uv.getX(i) * scale, uv.getY(i) * scale);
        }
        uv.needsUpdate = true;
        return geo;
      },
      baseSlab(w, d, h = 0.28, opts = {}) {
        const g = new THREE.Group();
        if (!opts.keepSlab) {
          // 移除大多數非必要的方形底座，讓建築直接自然落在六角草地／雪地／港島上！
          g.userData.topY = 0.01;
          return g;
        }
        const sideGeo = new THREE.BoxGeometry(w, h, d);
        const sideM = opts.sideMat || sb.soilMat();
        const body = new THREE.Mesh(sideGeo, sideM);
        body.position.y = h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;
        const capH = 0.06;
        const capGeo = new THREE.BoxGeometry(w + 0.04, capH, d + 0.04);
        const cap = new THREE.Mesh(capGeo, opts.topMat || sb.turfMat());
        cap.position.y = h + capH * 0.35;
        cap.receiveShadow = true;
        const bE = sb.edge(sideGeo, 25, 0.38); bE.position.copy(body.position);
        const cE = sb.edge(capGeo, 25, 0.34); cE.position.copy(cap.position);
        g.add(body, bE, cap, cE);
        g.userData.topY = h + capH * 0.85;
        return g;
      },
      bar(a, b, w = 0.1, mat = pMat("#8a623e"), d = w) {
        const dir = new THREE.Vector3().subVectors(b, a);
        const len = dir.length();
        if (len < 1e-4) return new THREE.Object3D();
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, d), mat);
        m.position.addVectors(a, b).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        m.castShadow = true;
        return m;
      },
      gableRoof(w, d, h, roofMat, overhang = 0.20, trimMat = null) {
        const g = new THREE.Group();
        const hw = w * 0.5 + overhang;
        const hd = d * 0.5 + overhang;
        const sh = new THREE.Shape();
        sh.moveTo(-hw, 0);
        sh.lineTo(0, h);
        sh.lineTo(hw, 0);
        sh.closePath();
        const geo = new THREE.ExtrudeGeometry(sh, { depth: hd * 2, bevelEnabled: false });
        sb.normalizeExtrudeUV(geo, 0.42);
        const mesh = new THREE.Mesh(geo, roofMat);
        mesh.position.z = -hd;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const e = sb.edge(geo, 26, 0.42);
        e.position.copy(mesh.position);
        g.add(mesh, e);
        if (trimMat) {
          const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, hd * 2 + 0.04), trimMat);
          ridge.position.set(0, h + 0.02, 0);
          g.add(ridge);
          [-hd, hd].forEach((fz) => {
            g.add(
              sb.bar(new THREE.Vector3(-hw, -0.02, fz), new THREE.Vector3(0, h + 0.02, fz), 0.08, trimMat, 0.08),
              sb.bar(new THREE.Vector3(hw, -0.02, fz), new THREE.Vector3(0, h + 0.02, fz), 0.08, trimMat, 0.08)
            );
          });
        }
        return g;
      },
      win(w = 0.36, h = 0.42, opts = {}) {
        const g = new THREE.Group();
        const frameM = pMat(opts.frame || "#8a6848", 0.18);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), frameM);
        const pCol = opts.glow ? (opts.glowColor || "#ffda82") : (opts.pane || "#5c6f78");
        const paneMat = sb._mat(`winpane_${opts.glow ? "g" : "s"}_${String(pCol).toLowerCase()}`, () => (
          opts.glow
            ? new THREE.MeshBasicMaterial({ color: pCol })
            : new THREE.MeshLambertMaterial({ color: pCol })
        ));
        const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.075), paneMat);
        if (opts.glow) pane.userData.isDistrictWindowGlow = true;
        const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.032, h + 0.02, 0.088), frameM);
        const mullH = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.032, 0.088), frameM);
        g.add(frame, pane, mullV, mullH);
        return g;
      },
      bush(x, y, z, r = 0.28, darkCol = "#689248", lightCol = "#96bc64") {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        const blobs = [
          [0, r * 0.42, 0, r, darkCol],
          [-r * 0.42, r * 0.36, r * 0.18, r * 0.72, lightCol],
          [r * 0.40, r * 0.34, -r * 0.14, r * 0.68, darkCol],
          [0.05 * r, r * 0.62, -r * 0.08, r * 0.66, lightCol],
        ];
        blobs.forEach(([bx, by, bz, br, col]) => {
          const m = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), sMat(col, 0.20));
          m.scale.set(1.18, 0.68, 1.08);
          m.position.set(bx, by, bz);
          m.castShadow = true;
          g.add(m);
        });
        return g;
      },
      clockDial(r = 0.44, rimCol = "#e6b84c") {
        const g = new THREE.Group();
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.09, 16), pMat(rimCol, 0.12));
        rim.rotation.x = Math.PI / 2;
        const face = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.11, 16), pMat("#fffaf0", 0.10));
        face.rotation.x = Math.PI / 2;
        face.userData.isDistrictWindowGlow = true;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          const tk = new THREE.Mesh(new THREE.BoxGeometry(r * 0.07, r * 0.16, 0.125), pMat("#4a3a2a"));
          tk.position.set(Math.sin(a) * r * 0.64, Math.cos(a) * r * 0.64, 0.005);
          tk.rotation.z = -a;
          g.add(tk);
        }
        const hHand = new THREE.Mesh(new THREE.BoxGeometry(r * 0.07, r * 0.44, 0.135), pMat("#3a2c20"));
        hHand.position.set(0, r * 0.16, 0.015);
        const mHand = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, r * 0.06, 0.135), pMat("#3a2c20"));
        mHand.position.set(r * 0.14, 0, 0.018);
        g.add(rim, face, hHand, mHand);
        return g;
      },
      fenceRow(len = 2.4, posts = 4, h = 0.62, col = "#b89166") {
        const g = new THREE.Group();
        const wm = sMat(col, 0.22);
        const cnt = Math.max(2, posts);
        for (let i = 0; i < cnt; i++) {
          const px = -len * 0.5 + (len / (cnt - 1)) * i;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, h, 0.11), wm);
          post.position.set(px, h * 0.5, 0);
          post.castShadow = true;
          g.add(post);
        }
        [h * 0.36, h * 0.74].forEach((ry) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.08, 0.075, 0.055), wm);
          rail.position.set(0, ry, 0);
          rail.castShadow = true;
          g.add(rail);
        });
        return g;
      },
    };

    // =========================================================================
    // 37 棟真 3D 貼地折紙建築定義（全部基底嚴格從 y = 0 長出！同型建築共用模板與材質 -> 30x 批次合併！）
    // =========================================================================
    const _buildingTemplateCache = new Map();
    const cloneBuildingTemplate = (tpl) => {
      const origSpinners = Array.isArray(tpl.userData?.spinners) ? tpl.userData.spinners : [];
      const origToMeta = new Map();
      origSpinners.forEach((sp, i) => {
        const obj = sp?.obj || (sp?.isObject3D ? sp : null);
        if (obj) origToMeta.set(obj, { idx: i, wrapped: Boolean(sp?.obj), axis: sp?.axis, speed: sp?.speed });
      });
      const clone = tpl.clone(true);
      if (origToMeta.size > 0) {
        const origNodes = [];
        const cloneNodes = [];
        tpl.traverse((o) => origNodes.push(o));
        clone.traverse((o) => cloneNodes.push(o));
        const clonedSpinners = [];
        for (let i = 0; i < origNodes.length; i++) {
          const meta = origToMeta.get(origNodes[i]);
          if (!meta) continue;
          const cObj = cloneNodes[i];
          if (!cObj) continue;
          clonedSpinners[meta.idx] = meta.wrapped ? { obj: cObj, axis: meta.axis, speed: meta.speed } : cObj;
        }
        clone.userData.spinners = clonedSpinners.filter(Boolean);
      } else {
        clone.userData.spinners = [];
      }
      return clone;
    };

    const buildDistrictBuilding3DRaw = (buildingId) => {
      const grp = new THREE.Group();
      const spinners = [];
      grp.userData.spinners = spinners;
      let built = null;

      switch (buildingId) {
        // --- 🌿 翡翠生態鎮 T1/T2（11 棟，全數對照 bld_*.webp 精修）---
        case "bld_meadow": {
          // 青青草地：土壤草皮切面地台＋前右側鄉村木柵欄＋滿版柔嫩野花草簇
          const base = sb.baseSlab(3.35, 3.35, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          const fence = sb.fenceRow(2.75, 5, 0.62, "#c29a6c");
          fence.position.set(1.26, y0, 0.0);
          fence.rotation.y = Math.PI / 2;
          grp.add(fence);
          // 柔和起伏的淺綠草丘＋細嫩草葉簇＋繁盛野花點綴
          const flCols = ["#f6cf56", "#fff9e4", "#ec9690", "#9dc8ec", "#f2b04c", "#e8b4d8"];
          let seed = 13;
          const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
          [[-0.85, -0.78, 0.46], [0.22, -0.82, 0.42], [-0.52, 0.16, 0.50], [0.42, 0.44, 0.38], [-0.95, 0.86, 0.36]].forEach(([mx, mz, mr], i) => {
            const mound = new THREE.Mesh(new THREE.SphereGeometry(mr, 14, 7), sMat(i % 2 === 0 ? "#95bf62" : "#a6ce70", 0.16));
            mound.scale.set(1.2, 0.11, 1.05);
            mound.position.set(mx, y0 - 0.01, mz);
            mound.receiveShadow = true;
            grp.add(mound);
          });
          // 繁盛野花草海（密集草叢＋多色簇群花朵＋貼近柵欄的小鵝卵石）
          for (let i = 0; i < 48; i++) {
            const gx = -1.36 + rnd() * 2.34;
            const gz = -1.36 + rnd() * 2.72;
            const gh = 0.16 + rnd() * 0.22;
            const blade = new THREE.Mesh(new THREE.ConeGeometry(0.038, gh, 4), sMat(i % 3 === 0 ? "#74a048" : "#96be5c"));
            blade.position.set(gx, y0 + gh * 0.44, gz);
            blade.rotation.set((rnd() - 0.5) * 0.38, rnd() * Math.PI, (rnd() - 0.5) * 0.38);
            grp.add(blade);
            if (i % 2 === 0) {
              const fc = flCols[i % flCols.length];
              const fh = 0.12 + rnd() * 0.14;
              const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, fh, 4), sMat("#689042"));
              stem.position.set(gx + 0.04, y0 + fh * 0.5, gz + 0.02);
              const bud = new THREE.Mesh(new THREE.SphereGeometry(0.056 + rnd() * 0.028, 6, 5), pMat(fc));
              bud.scale.set(1.18, 0.55, 1.18);
              bud.position.set(gx + 0.04, y0 + fh + 0.01, gz + 0.02);
              grp.add(stem, bud);
              const fc2 = flCols[(i + 2) % flCols.length];
              const bud2 = new THREE.Mesh(new THREE.SphereGeometry(0.040 + rnd() * 0.02, 6, 4), pMat(fc2));
              bud2.scale.set(1.1, 0.5, 1.1);
              bud2.position.set(gx + 0.11, y0 + fh * 0.72, gz + 0.08);
              grp.add(bud2);
            }
          }
          // 貼近柵欄的 2 顆小鵝卵石
          [[0.82, -0.92, 0.16], [0.76, 0.68, 0.12]].forEach(([sx, sz, sr]) => {
            const stn = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 0), sMat("#d4ccb8"));
            stn.scale.set(1.3, 0.55, 1.0); stn.position.set(sx, y0 + 0.05, sz);
            grp.add(stn);
          });
          break;
        }
        case "bld_spring_well": {
          // 淨水泉眼：土壤草皮地台＋鵝卵石鋪面＋砌石圓井＋木板斜頂＋搖柄繩索＋旁邊小木水桶
          const base = sb.baseSlab(3.35, 3.35, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          // 鵝卵石前庭鋪面
          [[-0.78, 0.82, 0.22], [-0.36, 1.02, 0.20], [0.12, 1.04, 0.18], [-1.05, 0.36, 0.18], [-0.52, 0.52, 0.16], [0.56, 0.78, 0.17], [-0.14, 0.68, 0.17], [-0.94, -0.18, 0.16]].forEach(([sx, sz, sr], i) => {
            const st = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr * 1.1, 0.045, 7), sMat(i % 2 === 0 ? "#d8d0c0" : "#c6bdb0", 0.22));
            st.scale.set(1.15, 1, 0.92); st.position.set(sx, y0 + 0.02, sz); st.receiveShadow = true;
            grp.add(st);
          });
          // 砌石圓井（中空井圈＋清澈水青藍水面與微白波紋環）
          const curbGeo = new THREE.CylinderGeometry(0.88, 0.92, 0.78, 14, 1, true);
          const curb = new THREE.Mesh(curbGeo, sb.brickMat("well_stone2", "#bdb6a9", "#d6cfc2", "#958d80", 123));
          curb.material.side = THREE.DoubleSide;
          curb.position.set(0, y0 + 0.39, -0.14); curb.castShadow = true; curb.receiveShadow = true;
          const curbRim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.14, 7, 16), pMat("#d8d1c4", 0.18));
          curbRim.rotation.x = Math.PI / 2; curbRim.position.set(0, y0 + 0.78, -0.14); curbRim.castShadow = true;
          const wellDark = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.04, 14), sMat("#2c5460"));
          wellDark.position.set(0, y0 + 0.62, -0.14);
          const water = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.06, 14), sb.waterMat("well_water_clear", "#5cb8cc", "#9be2ee", "#3b8ea4", 57));
          water.position.set(0, y0 + 0.67, -0.14);
          const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 6, 16), new THREE.MeshBasicMaterial({ color: "#e8fafc", transparent: true, opacity: 0.78 }));
          ripple.rotation.x = Math.PI / 2; ripple.position.set(-0.08, y0 + 0.71, -0.10);
          const curbEdge = sb.edge(new THREE.CylinderGeometry(0.88, 0.92, 0.78, 14), 38, 0.32);
          curbEdge.position.copy(curb.position);
          grp.add(curb, curbEdge, curbRim, wellDark, water, ripple);
          // 雙木柱＋明顯木捲軸＋垂繩＋右側 L 型搖柄
          const woodM = sMat("#9e7248", 0.22);
          const woodDark = sMat("#6e4a2c", 0.24);
          [-0.90, 0.90].forEach((px) => {
            grp.add(sb.bar(new THREE.Vector3(px, y0, -0.14), new THREE.Vector3(px, y0 + 2.00, -0.14), 0.14, woodM));
          });
          const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.12, 8), woodDark);
          axle.rotation.z = Math.PI / 2; axle.position.set(0, y0 + 1.48, -0.14);
          const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.72, 10), sb.plankMat("well_winch", "#c9a672", "#e0be8a", "#9c7848", true, 137));
          winch.rotation.z = Math.PI / 2; winch.position.set(0, y0 + 1.48, -0.14); winch.castShadow = true;
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.80, 6), sMat("#e2c794"));
          rope.position.set(0, y0 + 1.08, -0.14);
          const crankArm = sb.bar(new THREE.Vector3(1.06, y0 + 1.48, -0.14), new THREE.Vector3(1.06, y0 + 1.24, 0.10), 0.05, pMat("#5c4e44"));
          const crankGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 7), woodDark);
          crankGrip.rotation.z = Math.PI / 2; crankGrip.position.set(1.18, y0 + 1.24, 0.10);
          const roof = sb.gableRoof(1.42, 1.24, 0.68, sb.plankMat("well_roof", "#c89a6a", "#dcba8a", "#9e7246", false, 131), 0.15, woodDark);
          roof.position.set(0, y0 + 1.98, -0.14);
          grp.add(axle, winch, rope, crankArm, crankGrip, roof);
          // 井旁小木水桶
          const bucketGeo = new THREE.CylinderGeometry(0.24, 0.19, 0.38, 10);
          const bucket = new THREE.Mesh(bucketGeo, sb.plankMat("bucket_wood", "#b88754", "#cca070", "#8f643a", true, 141));
          bucket.position.set(1.08, y0 + 0.19, 0.72); bucket.castShadow = true;
          const bHoop = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 12), pMat("#6c5844"));
          bHoop.rotation.x = Math.PI / 2; bHoop.position.set(1.08, y0 + 0.28, 0.72);
          grp.add(bucket, bHoop);
          break;
        }
        case "bld_solar_patch": {
          // 日光花圃：土壤草皮地台＋左側木框向日葵花床（7 朵層次向日葵）＋右側鋁框太陽能板
          const base = sb.baseSlab(3.45, 3.45, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          // 左側木框花床
          const bedGeo = new THREE.BoxGeometry(1.75, 0.28, 2.75);
          const bed = new THREE.Mesh(bedGeo, sb.plankMat("bed_wood", "#c49868", "#d8b082", "#9e7448", false, 151));
          bed.position.set(-0.68, y0 + 0.14, 0); bed.castShadow = true; bed.receiveShadow = true;
          const bedE = sb.edge(bedGeo, 25, 0.40); bedE.position.copy(bed.position);
          const soilIn = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 2.54), sMat("#7e5c3e", 0.26));
          soilIn.position.set(-0.68, y0 + 0.26, 0);
          grp.add(bed, bedE, soilIn);
          // 7 朵高矮錯落的手作向日葵
          const sfSpots = [[-1.08, -0.82, 1.12], [-0.42, -0.95, 1.28], [-0.95, -0.18, 1.00], [-0.36, -0.22, 1.18], [-1.05, 0.48, 0.96], [-0.38, 0.42, 1.08], [-0.72, 0.94, 0.92]];
          sfSpots.forEach(([fx, fz, h], i) => {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, h, 6), sMat("#689246"));
            stem.position.set(fx, y0 + 0.26 + h * 0.5, fz);
            const lf = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 4), sMat("#78a452"));
            lf.scale.set(1.4, 0.28, 0.9); lf.position.set(fx + (i % 2 ? 0.14 : -0.14), y0 + 0.26 + h * 0.42, fz + 0.06);
            const lf2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), sMat("#689446"));
            lf2.scale.set(1.3, 0.28, 0.85); lf2.position.set(fx + (i % 2 ? -0.12 : 0.12), y0 + 0.26 + h * 0.26, fz - 0.06);
            const hdGrp = new THREE.Group();
            hdGrp.position.set(fx, y0 + 0.26 + h, fz);
            hdGrp.rotation.set(0.24 + (i % 3) * 0.08, 0.52 + (i - 3) * 0.12, (i % 2 ? 0.08 : -0.08));
            const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.23, 0.045, 10), pMat("#f5c648"));
            petals.rotation.x = Math.PI / 2;
            const center = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.12, 0.042, 10), sMat("#6e4526"));
            center.rotation.x = Math.PI / 2; center.position.z = 0.032;
            const calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.05, 8), sMat("#628a40"));
            calyx.rotation.x = Math.PI / 2; calyx.position.z = -0.042;
            hdGrp.add(petals, center, calyx);
            grp.add(stem, lf, lf2, hdGrp);
          });
          // 右側鋁框 3×3 太陽能板（具厚實鋁框背殼與斜撐支架，360° 立體）
          const spTex = sb.tex("solar_grid", "#4c7288", "#6d96ab", "#385668", 163, (g) => {
            g.strokeStyle = "rgba(235,244,248,0.80)"; g.lineWidth = 5;
            for (let i = 1; i < 3; i++) {
              g.beginPath(); g.moveTo((256 / 3) * i, 0); g.lineTo((256 / 3) * i, 256); g.stroke();
              g.beginPath(); g.moveTo(0, (256 / 3) * i); g.lineTo(256, (256 / 3) * i); g.stroke();
            }
          });
          const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.18, 8), pMat("#9ca6a8"));
          sBase.position.set(0.92, y0 + 0.09, 0.05);
          const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.68, 8), pMat("#889296"));
          sPost.position.set(0.92, y0 + 0.46, 0.05);
          const sBrace = sb.bar(new THREE.Vector3(0.92, y0 + 0.34, -0.14), new THREE.Vector3(0.92, y0 + 0.92, -0.32), 0.08, pMat("#7c868a"), 0.08);
          const spFrameGeo = new THREE.BoxGeometry(1.18, 0.14, 1.24);
          const spFrame = new THREE.Mesh(spFrameGeo, pMat("#ced6d4"));
          spFrame.position.set(0.92, y0 + 0.88, 0.06); spFrame.rotation.set(0.56, 0.24, 0); spFrame.castShadow = true;
          const spBackBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.38), pMat("#7d878b"));
          spBackBox.position.set(0, -0.09, -0.08);
          const spCells = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.03, 1.10), sb.paperMat({ map: spTex, normalScale: 0.36 }));
          spCells.position.y = 0.065;
          spFrame.add(spCells, spBackBox, sb.edge(spFrameGeo, 28, 0.44));
          grp.add(sBase, sPost, sBrace, spFrame);
          break;
        }
        case "bld_pasture": {
          // 生態牧場：草皮地台＋復古紅穀倉（雙坡折屋頂＋交叉雙門＋閣樓窗）＋左圍欄＋兩隻綿羊與小雞
          const base = sb.baseSlab(3.65, 3.65, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          const bGrp = new THREE.Group();
          bGrp.position.set(-0.34, y0, -0.36);
          const barnWallMat = sb.plankMat("barn_red", "#c46e5a", "#d68470", "#9e4e3d", true, 173);
          const whiteTrim = pMat("#f4ead6", 0.14);
          // 穀倉本體＋折線複坡屋頂（Gambrel）
          const bW = 2.04, bD = 2.18, bH = 1.22;
          const bGeo = new THREE.BoxGeometry(bW, bH, bD);
          const body = new THREE.Mesh(bGeo, barnWallMat);
          body.position.y = bH * 0.5; body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.38); bE.position.copy(body.position);
          const gSh = new THREE.Shape();
          gSh.moveTo(-(bW * 0.5 + 0.14), 0);
          gSh.lineTo(-(bW * 0.5 + 0.04), 0.12);
          gSh.lineTo(-0.56, 0.88);
          gSh.lineTo(0, 1.18);
          gSh.lineTo(0.56, 0.88);
          gSh.lineTo(bW * 0.5 + 0.04, 0.12);
          gSh.lineTo(bW * 0.5 + 0.14, 0);
          gSh.closePath();
          const rGeo = new THREE.ExtrudeGeometry(gSh, { depth: bD + 0.30, bevelEnabled: false });
          sb.normalizeExtrudeUV(rGeo, 0.38);
          const roof = new THREE.Mesh(rGeo, sb.shingleMat("barn_roof", "#b9644d", "#cc7a62", "#944834", 24, 181));
          roof.position.set(0, bH - 0.04, -(bD * 0.5 + 0.15)); roof.castShadow = true;
          const rE = sb.edge(rGeo, 28, 0.42); rE.position.copy(roof.position);
          // 四角白色飾條＋交叉雙穀倉門＋前後閣樓方窗＋兩側窗
          [[-bW * 0.5, -bD * 0.5], [bW * 0.5, -bD * 0.5], [-bW * 0.5, bD * 0.5], [bW * 0.5, bD * 0.5]].forEach(([tx, tz]) => {
            const tr = new THREE.Mesh(new THREE.BoxGeometry(0.09, bH + 0.04, 0.09), whiteTrim);
            tr.position.set(tx, bH * 0.5, tz);
            bGrp.add(tr);
          });
          const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.86, 0.06), whiteTrim);
          dFrame.position.set(0, 0.43, bD * 0.5 + 0.02);
          const dIn = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.07), sMat("#a85947"));
          dIn.position.set(0, 0.40, bD * 0.5 + 0.025);
          const dMid = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.80, 0.085), whiteTrim);
          dMid.position.set(0, 0.41, bD * 0.5 + 0.03);
          const xL = sb.bar(new THREE.Vector3(-0.38, 0.06, bD * 0.5 + 0.06), new THREE.Vector3(-0.04, 0.74, bD * 0.5 + 0.06), 0.045, whiteTrim, 0.03);
          const xR = sb.bar(new THREE.Vector3(0.04, 0.74, bD * 0.5 + 0.06), new THREE.Vector3(0.38, 0.06, bD * 0.5 + 0.06), 0.045, whiteTrim, 0.03);
          const loftW = sb.win(0.38, 0.38, { frame: "#f4ead6", pane: "#5c4a3a", glow: true });
          loftW.position.set(0, bH + 0.44, bD * 0.5 + 0.14);
          const backLoft = loftW.clone(); backLoft.position.z = -(bD * 0.5 + 0.14);
          const backWin = sb.win(0.42, 0.38, { frame: "#f4ead6", pane: "#5c4a3a", glow: true });
          backWin.position.set(0, 0.68, -(bD * 0.5 + 0.02));
          const sw1 = sb.win(0.36, 0.36, { frame: "#f4ead6", pane: "#5c4a3a", glow: true });
          sw1.position.set(bW * 0.5 + 0.02, 0.62, 0.46); sw1.rotation.y = Math.PI / 2;
          const sw2 = sw1.clone(); sw2.position.z = -0.46;
          const sw3 = sw1.clone(); sw3.position.x = -(bW * 0.5 + 0.02); sw3.position.z = 0;
          bGrp.add(body, bE, roof, rE, dFrame, dIn, dMid, xL, xR, loftW, backLoft, backWin, sw1, sw2, sw3);
          grp.add(bGrp);
          // 門前土路＋左圍欄
          const path = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.03, 0.88), sMat("#e4cfa6"));
          path.position.set(-0.34, y0 + 0.015, 1.05);
          const lf = sb.fenceRow(1.45, 3, 0.58, "#b89062");
          lf.position.set(-1.38, y0, 1.12);
          lf.rotation.y = 0.02;
          grp.add(path, lf);
          // 兩隻可愛小綿羊＋一隻小雞（直接精緻建模）
          const mkSheep = (sx, sz, ry) => {
            const sh = new THREE.Group(); sh.position.set(sx, y0, sz); sh.rotation.y = ry;
            const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), pMat("#f8f4e8", 0.18));
            fl.scale.set(1.22, 0.92, 0.88); fl.position.y = 0.32; fl.castShadow = true;
            const hd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), pMat("#4a423a"));
            hd.position.set(0.30, 0.38, 0);
            [[-0.14, -0.10], [0.14, -0.10], [-0.14, 0.10], [0.14, 0.10]].forEach(([lx, lz]) => {
              const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.22, 5), pMat("#4a423a"));
              leg.position.set(lx, 0.11, lz); sh.add(leg);
            });
            sh.add(fl, hd); return sh;
          };
          grp.add(mkSheep(0.88, 0.96, -0.45), mkSheep(1.16, 0.08, 0.85));
          const chick = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), pMat("#f8f0d8"));
          chick.scale.set(1.15, 0.95, 0.9); chick.position.set(-0.98, y0 + 0.12, 1.06);
          grp.add(chick);
          break;
        }
        case "bld_wetland_park": {
          // 濕地保護區：切面水體池塘＋草岸卵石＋斜置木板棧道＋V型荷葉＋兩叢高香蒲蘆葦＋小浮鴨
          const wMat = sb.waterMat("wetland_aqua");
          const pH = 0.34;
          const pondGeo = new THREE.BoxGeometry(3.48, pH, 3.48);
          const pond = new THREE.Mesh(pondGeo, wMat);
          pond.position.y = pH * 0.5; pond.receiveShadow = true;
          const pondE = sb.edge(pondGeo, 25, 0.36); pondE.position.copy(pond.position);
          // 後岸草坪＋卵石
          const bankGeo = new THREE.BoxGeometry(3.52, pH + 0.16, 1.12);
          const bank = new THREE.Mesh(bankGeo, sb.soilMat());
          bank.position.set(0, (pH + 0.16) * 0.5, -1.20);
          const bankTop = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.09, 1.16), sb.turfMat());
          bankTop.position.set(0, pH + 0.16, -1.20);
          grp.add(pond, pondE, bank, bankTop);
          // 木板棧道＋四支木樁
          const deckGeo = new THREE.BoxGeometry(1.06, 0.10, 2.08);
          const deck = new THREE.Mesh(deckGeo, sb.plankMat("wetland_deck", "#be9262", "#d2aa7a", "#966c42", false, 191));
          deck.position.set(-0.42, pH + 0.12, 0.32); deck.rotation.y = 0.35; deck.castShadow = true;
          const deckE = sb.edge(deckGeo, 25, 0.40); deckE.position.copy(deck.position); deckE.rotation.copy(deck.rotation);
          grp.add(deck, deckE);
          [[-0.42, -0.82], [0.42, -0.82], [-0.42, 0.82], [0.42, 0.82]].forEach(([px, pz]) => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.52, 7), sMat("#7d5837"));
            post.position.set(px, 0.02, pz);
            deck.add(post);
          });
          // V型荷葉
          const mkPad = (lx, lz, r, ry) => {
            const sh = new THREE.Shape();
            sh.moveTo(0, 0); sh.absarc(0, 0, r, 0.32, Math.PI * 2 - 0.32, false); sh.lineTo(0, 0);
            const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), sMat("#6d9e54"));
            m.rotation.x = -Math.PI / 2; m.rotation.z = ry; m.position.set(lx, pH + 0.02, lz);
            return m;
          };
          grp.add(mkPad(0.72, 0.65, 0.22, 0.5), mkPad(0.95, 1.02, 0.18, 2.2), mkPad(-1.12, 0.92, 0.20, -0.8), mkPad(0.55, 1.18, 0.15, 1.1));
          // 兩叢香蒲蘆葦＋彎曲葦葉＋池岸小鵝卵石
          [[-1.22, -0.58], [1.22, -0.52]].forEach(([rx, rz]) => {
            for (let i = 0; i < 4; i++) {
              const ox = (i - 1.5) * 0.16, oz = ((i % 2) - 0.5) * 0.16;
              const h = 0.88 + (i === 1 ? 0.30 : i === 2 ? 0.16 : 0);
              const tilt = (i - 1.5) * -0.10;
              const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, h, 5), sMat("#689246"));
              st.position.set(rx + ox, pH + h * 0.44, rz + oz); st.rotation.z = tilt;
              const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 4, 6), sMat("#784b2c"));
              head.position.set(rx + ox - Math.sin(tilt) * h * 0.42, pH + h * 0.82, rz + oz);
              head.rotation.z = tilt;
              const blade = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.68, 4), sMat("#7ca654"));
              blade.position.set(rx + ox + 0.05, pH + 0.28, rz + oz + 0.04);
              blade.rotation.set(0.2, i * 0.8, tilt * 2.2);
              grp.add(st, head, blade);
            }
            grp.add(sb.bush(rx, pH - 0.02, rz, 0.24, "#689248", "#8eb860"));
          });
          [[-0.86, -0.68, 0.16], [0.58, -0.72, 0.15], [0.84, -0.66, 0.11]].forEach(([px, pz, pr]) => {
            const pb = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 0), sMat("#d0c9ba"));
            pb.scale.set(1.25, 0.62, 1.0); pb.position.set(px, pH + 0.08, pz);
            grp.add(pb);
          });
          // 可愛水鴨
          const dk = new THREE.Group(); dk.position.set(0.85, pH + 0.04, 0.18);
          const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), pMat("#c88a58"));
          dBody.scale.set(1.25, 0.72, 0.88);
          const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.10, 7, 5), pMat("#6c8e58"));
          dHead.position.set(0.16, 0.12, 0);
          dk.add(dBody, dHead); grp.add(dk);
          break;
        }
        case "bld_wind_turbine": {
          // 風力發電機（對照 bld_wind_turbine.webp 童話風車塔！）：草皮地台＋漸縮暖奶油石塔＋木圓錐屋頂＋三葉木框布帆風車
          const base = sb.baseSlab(3.35, 3.35, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          const path = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.03, 1.35), sMat("#ebd6ae"));
          path.position.set(0, y0 + 0.015, 0.96);
          grp.add(path, sb.bush(-1.08, y0, -0.45, 0.44), sb.bush(1.06, y0, -0.32, 0.48), sb.bush(0.95, y0, 0.72, 0.28));
          // 漸縮奶油石塔＋石腰帶＋木門＋小拱窗
          const plinthGeo = new THREE.CylinderGeometry(0.98, 1.04, 0.36, 14);
          const plinth = new THREE.Mesh(plinthGeo, sMat("#bcae94", 0.20));
          plinth.position.y = y0 + 0.18; plinth.castShadow = true;
          const bodyGeo = new THREE.CylinderGeometry(0.62, 0.96, 2.38, 14);
          const body = new THREE.Mesh(bodyGeo, sMat("#f2e6cc", 0.18));
          body.position.y = y0 + 0.36 + 1.19; body.castShadow = true; body.receiveShadow = true;
          const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.85, 0.12, 14), sMat("#b69a74"));
          belt.position.y = y0 + 1.24;
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.10), sb.plankMat("wm_door", "#9e7246", "#b6885c", "#7a5430", true, 201));
          door.position.set(0, y0 + 0.38, 0.92);
          const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.82, 0.10), pMat("#735032"));
          dFrame.position.set(0, y0 + 0.40, 0.89);
          const win = sb.win(0.26, 0.34, { frame: "#8a6848", pane: "#5c4a3a", glow: true });
          win.position.set(0.62, y0 + 1.88, 0.32); win.rotation.y = 1.05;
          // 圓錐木瓦屋頂
          const capGeo = new THREE.ConeGeometry(0.76, 1.08, 14);
          const cap = new THREE.Mesh(capGeo, sb.plankMat("wm_cap", "#c49462", "#d8aa78", "#9e6e42", true, 209));
          cap.position.y = y0 + 2.74 + 0.50; cap.castShadow = true;
          const capE = sb.edge(capGeo, 30, 0.38); capE.position.copy(cap.position);
          // 旋轉三葉木格帆風車（鮮明暖羊皮帆布＋交叉深褐木格框）
          const hub = new THREE.Group();
          hub.position.set(0, y0 + 2.48, 0.88);
          const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.20, 0.36, 10), sMat("#8c623c"));
          nose.rotation.x = Math.PI / 2; hub.add(nose);
          for (let i = 0; i < 3; i++) {
            const arm = new THREE.Group();
            arm.rotation.z = (i * Math.PI * 2) / 3 + 0.42;
            const spar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.02, 0.065), sMat("#735032"));
            spar.position.y = 1.01;
            const sailGeo = new THREE.BoxGeometry(0.44, 1.56, 0.036);
            const sail = new THREE.Mesh(sailGeo, pMat("#ecd8b0", 0.16));
            sail.position.set(0.24, 1.14, 0.01); sail.castShadow = true;
            const outerBar = new THREE.Mesh(new THREE.BoxGeometry(0.042, 1.58, 0.052), sMat("#735032"));
            outerBar.position.set(0.46, 1.14, 0.018); outerBar.castShadow = true;
            spar.castShadow = true;
            for (let r = 0; r < 5; r++) {
              const rung = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.052), sMat("#735032"));
              rung.position.set(0.23, 0.42 + r * 0.36, 0.02); rung.castShadow = true;
              arm.add(rung);
            }
            nose.castShadow = true;
            arm.add(spar, outerBar, sail);
            hub.add(arm);
          }
          hub.userData.spinAxis = "z";
          spinners.push(hub);
          const backWin = sb.win(0.26, 0.34, { frame: "#8a6848", pane: "#5c4a3a", glow: true });
          backWin.position.set(0, y0 + 1.88, -0.72);
          grp.add(plinth, body, belt, dFrame, door, win, backWin, cap, capE, hub);
          break;
        }
        case "bld_hydro_mill": {
          // 水力磨坊：草皮地台＋右側水道＋暖石轉角磨坊小屋＋赤陶磚斜頂＋門上小雨棚＋旋轉木水車
          const base = sb.baseSlab(3.70, 3.60, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          // 右側藍色流動水渠
          const canal = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 3.58), sb.waterMat("mill_canal"));
          canal.position.set(1.26, y0 - 0.04, 0);
          const path = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.03, 0.95), sMat("#ead5ab"));
          path.position.set(-0.36, y0 + 0.015, 1.24);
          grp.add(canal, path, sb.bush(-1.26, y0, 1.05, 0.26), sb.bush(0.46, y0, 1.22, 0.24));
          // 磨坊小屋
          const mGrp = new THREE.Group();
          mGrp.position.set(-0.38, y0, -0.18);
          const wGeo = new THREE.BoxGeometry(2.02, 1.62, 2.08);
          const wall = new THREE.Mesh(wGeo, sMat("#efe3cc", 0.18));
          wall.position.y = 0.81; wall.castShadow = true; wall.receiveShadow = true;
          const wE = sb.edge(wGeo, 25, 0.38); wE.position.copy(wall.position);
          const stoneSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.44, 2.14), sb.brickMat("mill_stone", "#bcb6ab", "#d0cac0", "#9e988e", 215));
          stoneSkirt.position.y = 0.22;
          const roof = sb.gableRoof(2.08, 2.12, 1.22, sb.shingleMat("mill_roof", "#cc7454", "#df8a68", "#a8583c", 22, 223), 0.22, sMat("#9e5236"));
          roof.position.y = 1.60;
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 0.08), sb.plankMat("mill_door", "#9e7246", "#b6885c", "#785230", true, 227));
          door.position.set(0, 0.39, 1.06);
          const awning = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.46), sb.shingleMat("mill_awn", "#cc7454", "#df8a68", "#a8583c", 18, 229));
          awning.position.set(0, 0.90, 1.24); awning.rotation.x = 0.42; awning.castShadow = true;
          const upWin = sb.win(0.42, 0.42, { frame: "#94704d", pane: "#5c4a3a", glow: true });
          upWin.position.set(0, 1.48, 1.06);
          const backWin = sb.win(0.44, 0.42, { frame: "#94704d", pane: "#5c4a3a", glow: true });
          backWin.position.set(0, 1.08, -1.06);
          const leftWin = sb.win(0.38, 0.38, { frame: "#94704d", pane: "#5c4a3a", glow: true });
          leftWin.position.set(-1.02, 1.02, 0); leftWin.rotation.y = Math.PI / 2;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.09, 2.14), sMat("#8c6844"));
          beam.position.y = 1.56;
          [[-1.02, -1.04], [1.02, -1.04], [-1.02, 1.04], [1.02, 1.04]].forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.60, 0.10), sMat("#8c6844"));
            p.position.set(px, 0.80, pz); mGrp.add(p);
          });
          mGrp.add(wall, wE, stoneSkirt, roof, door, awning, upWin, backWin, leftWin, beam);
          grp.add(mGrp);
          // 水花白沫帶（水車入水處鮮明泡沫條）
          const foam = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 1.48), new THREE.MeshBasicMaterial({ color: "#f0fafc", transparent: true, opacity: 0.85 }));
          foam.position.set(1.06, y0 + 0.055, -0.05);
          grp.add(foam);
          // 側面旋轉大木水車＋低矮纖細石托架（不遮擋輻條！）
          const wheel = new THREE.Group();
          wheel.position.set(0.98, y0 + 0.78, -0.05);
          const rimL = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.07, 6, 16), sMat("#9e6e42"));
          rimL.rotation.y = Math.PI / 2; rimL.position.x = -0.18;
          const rimR = rimL.clone(); rimR.position.x = 0.18;
          wheel.add(rimL, rimR);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const sp = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 1.54), sMat("#b88652"));
            sp.rotation.x = a;
            wheel.add(sp);
            const pad = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.22, 0.06), sMat("#8a5e36"));
            pad.position.set(0, Math.sin(a) * 0.76, Math.cos(a) * 0.76);
            pad.rotation.x = -a;
            wheel.add(pad);
          }
          wheel.userData.spinAxis = "x";
          spinners.push(wheel);
          const axlePin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.86, 8), sMat("#6e4c2e"));
          axlePin.rotation.z = Math.PI / 2; axlePin.position.set(1.06, y0 + 0.78, -0.05);
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.62, 0.26), sb.brickMat("mill_pier", "#beb7aa", "#d2cbc0", "#a0998e", 231));
          pier.position.set(1.42, y0 + 0.31, -0.05);
          grp.add(wheel, axlePin, pier);
          break;
        }
        case "bld_clocktower": {
          // 紙雕鐘樓（對照 bld_clocktower.webp）：雙階米白方塔＋藍灰頁岩裙簷＋雙面金黃羅馬鐘面＋陡尖藍灰塔頂
          const base = sb.baseSlab(3.25, 3.25, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          const slateMat = sb.shingleMat("ct_slate", "#6c7f88", "#8498a2", "#52636b", 22, 241);
          const wallMat = sMat("#efe4cd", 0.18);
          const trimMat = pMat("#8f6c48", 0.18);
          const b1Geo = new THREE.BoxGeometry(1.78, 1.12, 1.78);
          const b1 = new THREE.Mesh(b1Geo, wallMat); b1.position.y = y0 + 0.56; b1.castShadow = true;
          const b1E = sb.edge(b1Geo, 25, 0.38); b1E.position.copy(b1.position);
          const skirtGeo = new THREE.ConeGeometry(1.52, 0.68, 4);
          const skirt = new THREE.Mesh(skirtGeo, slateMat);
          skirt.rotation.y = Math.PI / 4; skirt.position.y = y0 + 1.44; skirt.castShadow = true;
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.08), sb.plankMat("ct_door", "#9e7246", "#b6885c", "#785230", true, 247));
          door.position.set(0, y0 + 0.34, 0.90);
          const b2Geo = new THREE.BoxGeometry(1.36, 1.38, 1.36);
          const b2 = new THREE.Mesh(b2Geo, wallMat); b2.position.y = y0 + 2.22; b2.castShadow = true;
          const b2E = sb.edge(b2Geo, 25, 0.38); b2E.position.copy(b2.position);
          const wSmall = sb.win(0.28, 0.38, { frame: "#8a6d52", pane: "#52463a", glow: true });
          wSmall.position.set(0, y0 + 2.16, 0.70);
          [Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry) => {
            const ws = wSmall.clone();
            ws.position.set(Math.sin(ry) * 0.70, y0 + 2.16, Math.cos(ry) * 0.70);
            ws.rotation.y = ry;
            grp.add(ws);
          });
          [[-0.89, -0.89], [0.89, -0.89], [-0.89, 0.89], [0.89, 0.89]].forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.14, 0.09), trimMat);
            p.position.set(px, y0 + 0.57, pz); grp.add(p);
          });
          [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]].forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.40, 0.08), trimMat);
            p.position.set(px, y0 + 2.22, pz); grp.add(p);
          });
          const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), pMat("#e4b84e"));
          finial.position.y = y0 + 6.26;
          grp.add(finial);
          const cBoxGeo = new THREE.BoxGeometry(1.48, 1.30, 1.48);
          const cBox = new THREE.Mesh(cBoxGeo, wallMat); cBox.position.y = y0 + 3.56; cBox.castShadow = true;
          const cBoxE = sb.edge(cBoxGeo, 25, 0.42); cBoxE.position.copy(cBox.position);
          // 4 面金黃鐘盤＋木邊柱
          [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry) => {
            const d = sb.clockDial(0.46, "#f4d068");
            d.position.set(Math.sin(ry) * 0.76, y0 + 3.56, Math.cos(ry) * 0.76);
            d.rotation.y = ry;
            grp.add(d);
          });
          [[-0.74, -0.74], [0.74, -0.74], [-0.74, 0.74], [0.74, 0.74]].forEach(([cx, cz]) => {
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.34, 0.11), trimMat);
            col.position.set(cx, y0 + 3.56, cz); grp.add(col);
          });
          const spireGeo = new THREE.ConeGeometry(1.26, 2.02, 4);
          const spire = new THREE.Mesh(spireGeo, slateMat);
          spire.rotation.y = Math.PI / 4; spire.position.y = y0 + 5.20; spire.castShadow = true;
          const spireE = sb.edge(spireGeo, 26, 0.42); spireE.rotation.y = Math.PI / 4; spireE.position.copy(spire.position);
          grp.add(b1, b1E, skirt, door, b2, b2E, wSmall, cBox, cBoxE, spire, spireE);
          break;
        }
        case "bld_blacksmith": {
          // 鐵匠工坊（對照 bld_blacksmith.webp）：L型木骨石牆鍛造屋＋灰石瓦雙斜屋頂＋戶外紅磚爐灶高煙囪＋樹樁鐵砧＋木桶
          const base = sb.baseSlab(3.75, 3.65, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          const slateMat = sb.shingleMat("bs_slate", "#7e7a74", "#96928b", "#5f5b56", 20, 251);
          const beamMat = sMat("#8a623e", 0.22);
          const brickMat = sb.brickMat("bs_brick", "#c46d4f", "#d88366", "#9f5036", 257);
          // 主木骨屋
          const hGeo = new THREE.BoxGeometry(1.88, 1.48, 2.18);
          const hBody = new THREE.Mesh(hGeo, sMat("#efe1c6", 0.18));
          hBody.position.set(-0.62, y0 + 0.74, -0.32); hBody.castShadow = true; hBody.receiveShadow = true;
          const hRoof = sb.gableRoof(1.94, 2.22, 1.12, slateMat, 0.20, beamMat);
          hRoof.position.set(-0.62, y0 + 1.46, -0.32);
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 0.08), sb.plankMat("bs_door", "#9e7246", "#b6885c", "#785230", true, 261));
          door.position.set(-0.62, y0 + 0.39, 0.78);
          // 戶外鍛爐側棚＋紅磚爐灶＋高紅磚煙囪
          const sRoof = sb.gableRoof(1.22, 1.46, 0.76, slateMat, 0.14, beamMat);
          sRoof.rotation.y = Math.PI / 2; sRoof.position.set(0.88, y0 + 1.38, -0.32);
          const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.62, 0.92), sb.brickMat("bs_hearth", "#9c9a94", "#b4b2ac", "#7e7c76", 263));
          hearth.position.set(0.92, y0 + 0.31, -0.18); hearth.castShadow = true;
          const fireGlow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.10), new THREE.MeshBasicMaterial({ color: "#ff9b42" }));
          fireGlow.position.set(0.92, y0 + 0.22, 0.26);
          const chmGeo = new THREE.BoxGeometry(0.62, 2.48, 0.62);
          const chm = new THREE.Mesh(chmGeo, brickMat);
          chm.position.set(1.06, y0 + 1.24, -0.78); chm.castShadow = true;
          const chmCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.76), pMat("#8f8d88"));
          chmCap.position.set(1.06, y0 + 2.52, -0.78);
          const pPost = sb.bar(new THREE.Vector3(1.36, y0 + 0.60, 0.16), new THREE.Vector3(1.36, y0 + 1.40, 0.16), 0.11, beamMat);
          // 樹樁鐵砧＋木桶＋踏步石
          const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.42, 9), sMat("#946c44"));
          stump.position.set(0.44, y0 + 0.21, 1.04); stump.castShadow = true;
          const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.24), pMat("#5c6468"));
          anvilBase.position.set(0.44, y0 + 0.50, 1.04);
          const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 6), pMat("#6c7478"));
          anvilHorn.rotation.z = -Math.PI / 2; anvilHorn.position.set(0.74, y0 + 0.52, 1.04);
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.48, 10), sb.plankMat("bs_bar", "#b88754", "#cca070", "#8e6438", true, 269));
          barrel.position.set(-1.38, y0 + 0.24, 1.04); barrel.castShadow = true;
          const hEdge = sb.edge(hGeo, 25, 0.38);
          hEdge.position.copy(hBody.position);
          const chmEdge = sb.edge(chmGeo, 25, 0.36);
          chmEdge.position.copy(chm.position);
          // 歐式木骨架（四角木柱＋橫樑＋前後斜撐＋窗＋門邊小暖燈）
          [[-1.56, -1.41], [0.32, -1.41], [-1.56, 0.77], [0.32, 0.77]].forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.50, 0.11), beamMat);
            p.position.set(px, y0 + 0.75, pz); grp.add(p);
          });
          const hMidBeam = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 2.24), beamMat);
          hMidBeam.position.set(-0.62, y0 + 1.02, -0.32);
          const hTopBeam = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.09, 2.24), beamMat);
          hTopBeam.position.set(-0.62, y0 + 1.44, -0.32);
          const brF1 = sb.bar(new THREE.Vector3(-1.54, y0 + 0.08, 0.78), new THREE.Vector3(-1.08, y0 + 1.00, 0.78), 0.075, beamMat, 0.06);
          const brF2 = sb.bar(new THREE.Vector3(0.30, y0 + 0.08, 0.78), new THREE.Vector3(-0.14, y0 + 1.00, 0.78), 0.075, beamMat, 0.06);
          const brB1 = sb.bar(new THREE.Vector3(-1.54, y0 + 0.08, -1.42), new THREE.Vector3(-0.92, y0 + 1.00, -1.42), 0.075, beamMat, 0.06);
          const brB2 = sb.bar(new THREE.Vector3(0.30, y0 + 0.08, -1.42), new THREE.Vector3(-0.32, y0 + 1.00, -1.42), 0.075, beamMat, 0.06);
          const backW = sb.win(0.42, 0.42, { frame: "#735032", glow: true });
          backW.position.set(-0.62, y0 + 0.78, -1.43);
          const sideW = sb.win(0.38, 0.40, { frame: "#735032", glow: true });
          sideW.position.set(-1.57, y0 + 0.78, -0.32); sideW.rotation.y = Math.PI / 2;
          grp.add(hBody, hEdge, hMidBeam, hTopBeam, brF1, brF2, brB1, brB2, backW, sideW, hRoof, door, sRoof, hearth, fireGlow, chm, chmEdge, chmCap, pPost, stump, anvilBase, anvilHorn, barrel);
          break;
        }
        case "bld_library": {
          // 智慧圖書館（對照 bld_library.webp）：暖蜂蜜金屋頂＋2座老虎窗＋常春藤攀爬米白牆＋雙凸窗溫暖燈火＋小雨棚大門
          const base = sb.baseSlab(3.65, 3.60, 0.28);
          const y0 = base.userData.topY;
          grp.add(base);
          const honeyMat = sb.shingleMat("lib_honey", "#d6a45c", "#e8be78", "#b2803e", 24, 271);
          const bGeo = new THREE.BoxGeometry(2.14, 1.88, 2.34);
          const body = new THREE.Mesh(bGeo, sMat("#f4ead4", 0.16));
          body.position.set(0, y0 + 0.94, -0.08); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.38); bE.position.copy(body.position);
          const roof = sb.gableRoof(2.18, 2.38, 1.28, honeyMat, 0.20, sMat("#a67638"));
          roof.position.set(0, y0 + 1.86, -0.08);
          // 兩座可愛屋頂老虎窗（右側坡面）
          [-0.58, 0.48].forEach((dz) => {
            const dm = new THREE.Group();
            dm.position.set(0.64, y0 + 2.38, dz);
            const db = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.56), sMat("#f4ead4"));
            const dr = sb.gableRoof(0.56, 0.56, 0.34, honeyMat, 0.08); dr.rotation.y = Math.PI / 2; dr.position.y = 0.24;
            const dw = sb.win(0.28, 0.28, { frame: "#94704d", glow: true }); dw.position.set(0.29, 0.02, 0); dw.rotation.y = Math.PI / 2;
            dm.add(db, dr, dw); grp.add(dm);
          });
          // 右側兩座暖光六角凸窗
          [-0.64, 0.46].forEach((bz) => {
            const bay = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.96, 6), sMat("#f4ead4"));
            bay.position.set(1.06, y0 + 0.66, bz); bay.castShadow = true;
            const bayCap = new THREE.Mesh(new THREE.ConeGeometry(0.50, 0.34, 6), sMat("#687e70"));
            bayCap.position.set(1.06, y0 + 1.30, bz);
            const bw = sb.win(0.38, 0.58, { frame: "#8c6640", glow: true });
            bw.position.set(1.44, y0 + 0.66, bz); bw.rotation.y = Math.PI / 2;
            grp.add(bay, bayCap, bw);
          });
          // 正面大門＋雨棚＋石階＋二樓拱窗
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.86, 0.08), sb.plankMat("lib_door", "#9e7246", "#b6885c", "#785230", true, 277));
          door.position.set(-0.22, y0 + 0.46, 1.12);
          const awn = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.46), honeyMat);
          awn.position.set(-0.22, y0 + 1.00, 1.32); awn.rotation.x = 0.42; awn.castShadow = true;
          const stp = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.38), pMat("#dad2c0"));
          stp.position.set(-0.22, y0 + 0.07, 1.30);
          const upWin = sb.win(0.36, 0.44, { frame: "#94704d", glow: true }); upWin.position.set(-0.18, y0 + 1.86, 1.12);
          const lowWin = sb.win(0.32, 0.38, { frame: "#94704d", glow: true }); lowWin.position.set(0.56, y0 + 0.66, 1.12);
          const backWin1 = sb.win(0.38, 0.56, { frame: "#94704d", glow: true }); backWin1.position.set(-0.48, y0 + 0.88, -1.26);
          const backWin2 = backWin1.clone(); backWin2.position.x = 0.48;
          const backUpWin = sb.win(0.36, 0.38, { frame: "#94704d", glow: true }); backUpWin.position.set(0, y0 + 1.86, -1.26);
          const leftWin = sb.win(0.38, 0.56, { frame: "#94704d", glow: true }); leftWin.position.set(-1.08, y0 + 0.88, -0.08); leftWin.rotation.y = Math.PI / 2;
          // 纏繞牆面的常春藤綠葉簇（緊貼窗台、屋簷轉角與牆腳）
          [[-1.06, 0.24, 1.04, 0.26], [-1.06, 0.74, 1.04, 0.22], [-0.94, 1.54, 1.06, 0.22], [1.06, 0.24, 1.02, 0.24], [1.06, 1.56, 0.02, 0.22], [-0.48, 0.46, -1.24, 0.22], [0.48, 0.46, -1.24, 0.22], [-0.98, 0.22, -1.18, 0.26], [0.98, 0.22, -1.18, 0.24]].forEach(([vx, vy, vz, vr]) => {
            grp.add(sb.bush(vx, y0 + vy, vz, vr, "#628b46", "#92ba62"));
          });
          grp.add(body, bE, roof, door, awn, stp, upWin, lowWin, backWin1, backWin2, backUpWin, leftWin);
          break;
        }
        case "bld_bank": {
          // 小鎮金庫銀行（對照 bld_bank.webp）：石板廣場基座＋古典象牙白神殿＋四根愛奧尼柱＋三角山牆金線＋金腰帶
          const base = sb.baseSlab(3.65, 3.65, 0.30, { sideMat: pMat("#c4bbb0"), topMat: pMat("#dad2c4") });
          const y0 = base.userData.topY;
          grp.add(base);
          const ivoryM = sMat("#f4ead6", 0.16);
          const goldM = pMat("#d6a648", 0.12);
          const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.16, 2.94), pMat("#e4dccb"));
          step1.position.set(0, y0 + 0.08, 0); step1.receiveShadow = true;
          const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.16, 2.74), ivoryM);
          step2.position.set(0, y0 + 0.24, -0.04); step2.castShadow = true;
          const bGeo = new THREE.BoxGeometry(2.38, 1.72, 1.98);
          const body = new THREE.Mesh(bGeo, ivoryM);
          body.position.set(0, y0 + 0.32 + 0.86, -0.34); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.38); bE.position.copy(body.position);
          const wain = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.34, 2.02), goldM);
          wain.position.set(0, y0 + 0.49, -0.34);
          // 門
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.08), sb.plankMat("bk_door", "#9e7246", "#b6885c", "#744e2b", true, 281));
          door.position.set(0, y0 + 0.80, 0.66);
          // 4 根古典象牙石柱＋金柱基柱頭
          [-0.96, -0.32, 0.32, 0.96].forEach((cx) => {
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 1.56, 10), ivoryM);
            shaft.position.set(cx, y0 + 0.32 + 0.78, 1.06); shaft.castShadow = true;
            const cBot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 10), goldM);
            cBot.position.set(cx, y0 + 0.38, 1.06);
            const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.14, 10), goldM);
            cTop.position.set(cx, y0 + 1.88, 1.06);
            grp.add(shaft, cBot, cTop);
          });
          // 簷口＋三角山牆＋金線飾條
          const entab = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.22, 2.78), ivoryM);
          entab.position.set(0, y0 + 2.08, 0.02); entab.castShadow = true;
          const roof = sb.gableRoof(2.54, 2.72, 0.96, ivoryM, 0.08, goldM);
          roof.position.set(0, y0 + 2.18, 0.02);
          // 山牆正面三角形金框線＋中央金幣徽章＋側後古典壁柱與暖窗
          const pSh = new THREE.Shape(); pSh.moveTo(-1.14, 0); pSh.lineTo(1.14, 0); pSh.lineTo(0, 0.82); pSh.closePath();
          const pedFace = new THREE.Mesh(new THREE.ShapeGeometry(pSh), pMat("#e4d6b8"));
          pedFace.position.set(0, y0 + 2.22, 1.47);
          const pLine = sb.edge(new THREE.ExtrudeGeometry(pSh, { depth: 0.02, bevelEnabled: false }), 25, 0.55);
          pLine.position.set(0, y0 + 2.22, 1.47);
          const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14), goldM);
          emblem.rotation.x = Math.PI / 2; emblem.position.set(0, y0 + 2.52, 1.50);
          [-0.98, 0, 0.98].forEach((px) => {
            const bp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.48, 0.08), ivoryM);
            bp.position.set(px, y0 + 1.24, -1.36); grp.add(bp);
          });
          [-0.50, 0.50].forEach((wx) => {
            const bw = sb.win(0.32, 0.56, { frame: "#a88d5c", glow: true });
            bw.position.set(wx, y0 + 1.28, -1.35); grp.add(bw);
          });
          [-0.86, -0.34, 0.18].forEach((wz) => {
            const swR = sb.win(0.28, 0.52, { frame: "#a88d5c", glow: true });
            swR.position.set(1.20, y0 + 1.28, wz); swR.rotation.y = Math.PI / 2;
            const swL = swR.clone(); swL.position.x = -1.20;
            grp.add(swR, swL);
          });
          [-1.22, 1.22].forEach((sx) => {
            grp.add(sb.bush(sx, y0 + 0.06, 1.42, 0.22, "#628b46", "#8ab65c"));
          });
          grp.add(step1, step2, body, bE, wain, door, entab, roof, pedFace, pLine, emblem);
          break;
        }
        case "bld_eco_dome": {
          // 👑 未來生態巨蛋（對照 bld_eco_dome.webp 第二輪精修：暖金黃銅＋節點鉚帽＋雙層細框輻射氣窗拱門＋單階石板＋紙雕層疊樹簇＋曲線小徑＋水彩紙紋墨線）
          const INK_HEX = "#5a3e20";
          const makeInkEdges = (geo, threshold = 24, opacity = 0.42) => {
            const line = new THREE.LineSegments(
              new THREE.EdgesGeometry(geo, threshold),
              new THREE.LineBasicMaterial({ color: INK_HEX, transparent: true, opacity })
            );
            return line;
          };
          const makeWatercolorTex = (baseHex, hiHex, loHex, opts = {}) => {
            const cv = document.createElement("canvas");
            cv.width = 256; cv.height = 256;
            const g = cv.getContext("2d");
            const grad = g.createLinearGradient(0, 0, 0, 256);
            grad.addColorStop(0, hiHex);
            grad.addColorStop(0.55, baseHex);
            grad.addColorStop(1, loHex);
            g.fillStyle = grad;
            g.fillRect(0, 0, 256, 256);
            // 柔和紙纖維／水彩斑駁
            let s = opts.seed || 7;
            const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
            for (let i = 0; i < (opts.blotches || 52); i++) {
              const bx = rnd() * 256, by = rnd() * 256, br = 12 + rnd() * 34;
              g.fillStyle = i % 2 === 0 ? "rgba(255,250,235,0.09)" : "rgba(92,68,42,0.06)";
              g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
            }
            if (opts.sandstone) {
              for (let i = 0; i < 480; i++) {
                const sx = rnd() * 256, sy = rnd() * 256, sr = 0.8 + rnd() * 2.2;
                g.fillStyle = i % 3 === 0 ? "rgba(255,250,238,0.16)" : "rgba(88,62,36,0.10)";
                g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
              }
              // 底部柔和接觸 AO 暗漸層
              const ao = g.createLinearGradient(0, 175, 0, 256);
              ao.addColorStop(0, "rgba(70,48,26,0)");
              ao.addColorStop(1, "rgba(70,48,26,0.28)");
              g.fillStyle = ao;
              g.fillRect(0, 175, 256, 81);
            }
            const tex = new THREE.CanvasTexture(cv);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
            return tex;
          };

          const stoneTex = makeWatercolorTex("#c8b092", "#dac6ab", "#aa8f6f", { seed: 11, blotches: 85, sandstone: true });
          const floorTex = makeWatercolorTex("#b5c77e", "#c9d690", "#97ac65", { seed: 23, blotches: 70 });
          const glassTex = makeWatercolorTex("#fdf0c4", "#fff9e2", "#e8d6a0", { seed: 37, blotches: 20 });

          const brassMat = pMat("#e0b85c", 0.10);
          const brassMidMat = pMat("#c89a3e", 0.12);
          const brassDarkMat = pMat("#9f752b", 0.15);
          const stoneWallMat = sb.paperMat({ map: stoneTex, normalScale: 0.60 });
          const stoneTopMat = pMat("#dac5a6", 0.16);
          const glassMat = new THREE.MeshLambertMaterial({
            map: glassTex,
            color: "#fff4cf",
            transparent: true,
            opacity: 0.31,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const nightGlassMat = new THREE.MeshBasicMaterial({
            color: "#ffdc82",
            transparent: true,
            opacity: 0.0,
            side: THREE.DoubleSide,
            depthWrite: false,
          });

          // 精準方桿連接（加上微細暖褐手繪墨線輪廓）
          const makeStrut = (a, b, w = 0.088, mat = brassMat, d = w * 0.85, addInk = false) => {
            const dir = new THREE.Vector3().subVectors(b, a);
            const len = dir.length();
            if (len < 1e-4) return new THREE.Object3D();
            const geo = new THREE.BoxGeometry(w, len, d);
            const m = new THREE.Mesh(geo, mat);
            m.position.addVectors(a, b).multiplyScalar(0.5);
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            m.castShadow = true;
            if (addInk) {
              const e = makeInkEdges(geo, 30, 0.42);
              m.add(e);
            }
            return m;
          };
          const makeJointCap = (pt, r = 0.072, mat = brassMidMat) => {
            const c = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
            c.position.copy(pt);
            c.castShadow = true;
            return c;
          };

          // 1) 八角暖石基座（壓低約 28%，頂緣微凸倒角壓頂石沿＋單階寬扁石板）
          const R_BASE = 2.26;
          const PLINTH_H = 0.48;
          const ROT_OCT = Math.PI / 8; // +Z 正面是平邊
          const plinthGeo = new THREE.CylinderGeometry(R_BASE, R_BASE * 1.025, PLINTH_H, 8);
          const plinthBody = new THREE.Mesh(plinthGeo, stoneWallMat);
          plinthBody.rotation.y = ROT_OCT;
          plinthBody.position.y = PLINTH_H * 0.5;
          plinthBody.castShadow = true; plinthBody.receiveShadow = true;
          const plinthEdge = makeInkEdges(plinthGeo, 20, 0.46);
          plinthEdge.rotation.y = ROT_OCT; plinthEdge.position.y = PLINTH_H * 0.5;

          const rimGeo = new THREE.CylinderGeometry(R_BASE * 1.025, R_BASE * 1.015, 0.09, 8);
          const plinthRim = new THREE.Mesh(rimGeo, stoneTopMat);
          plinthRim.rotation.y = ROT_OCT;
          plinthRim.position.y = PLINTH_H + 0.02;
          plinthRim.castShadow = true; plinthRim.receiveShadow = true;
          const rimEdge = makeInkEdges(rimGeo, 20, 0.42);
          rimEdge.rotation.y = ROT_OCT; rimEdge.position.y = PLINTH_H + 0.02;

          // 內部暖綠水彩草地
          const gardenFloor = new THREE.Mesh(
            new THREE.CylinderGeometry(R_BASE * 0.905, R_BASE * 0.905, 0.07, 8),
            sb.paperMat({ map: floorTex, normalScale: 0.48 })
          );
          gardenFloor.rotation.y = ROT_OCT;
          gardenFloor.position.y = PLINTH_H + 0.05;
          gardenFloor.receiveShadow = true;

          // 平滑曲線暖米黃砂石小徑（消除多邊形鋸齒！）
          const pathPts = [
            new THREE.Vector3(0.0, 0, 1.98),
            new THREE.Vector3(-0.08, 0, 1.15),
            new THREE.Vector3(0.18, 0, 0.35),
            new THREE.Vector3(-0.05, 0, -0.45),
            new THREE.Vector3(0.10, 0, -1.05),
          ];
          const pathCurve = new THREE.CatmullRomCurve3(pathPts);
          const pathShapePts = [];
          const pathSamples = 24;
          for (let i = 0; i <= pathSamples; i++) {
            const t = i / pathSamples;
            const p = pathCurve.getPoint(t);
            const tan = pathCurve.getTangent(t);
            const n = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
            const halfW = 0.28 - t * 0.05 + Math.sin(t * Math.PI * 2) * 0.03;
            pathShapePts.push(new THREE.Vector2(p.x + n.x * halfW, -(p.z + n.z * halfW)));
          }
          for (let i = pathSamples; i >= 0; i--) {
            const t = i / pathSamples;
            const p = pathCurve.getPoint(t);
            const tan = pathCurve.getTangent(t);
            const n = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
            const halfW = 0.28 - t * 0.05 + Math.sin(t * Math.PI * 2) * 0.03;
            pathShapePts.push(new THREE.Vector2(p.x - n.x * halfW, -(p.z - n.z * halfW)));
          }
          const pathShape = new THREE.Shape(pathShapePts);
          const pathGeo = new THREE.ExtrudeGeometry(pathShape, { depth: 0.025, bevelEnabled: false });
          const pathMesh = new THREE.Mesh(pathGeo, sMat("#ead6ae", 0.20));
          pathMesh.rotation.x = -Math.PI / 2;
          pathMesh.position.y = PLINTH_H + 0.088;
          pathMesh.receiveShadow = true;

          // 門前單層寬扁厚石板（忠實還原 bld_eco_dome.webp）
          const stepGeo = new THREE.BoxGeometry(1.16, 0.20, 0.44);
          const stepSlab = new THREE.Mesh(stepGeo, stoneTopMat);
          const frontFaceZ = R_BASE * Math.cos(ROT_OCT); // 八角形平邊距離
          stepSlab.position.set(0, 0.10, frontFaceZ + 0.16);
          stepSlab.castShadow = true; stepSlab.receiveShadow = true;
          const stepEdge = makeInkEdges(stepGeo, 25, 0.48);
          stepEdge.position.copy(stepSlab.position);

          // 門洞石門檻（內嵌切出門寬質感）
          const thresholdMat = pMat("#b89c78", 0.18);
          const doorSill = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.11, 0.28), thresholdMat);
          doorSill.position.set(0, PLINTH_H + 0.06, frontFaceZ - 0.02);
          grp.add(plinthBody, plinthEdge, plinthRim, rimEdge, gardenFloor, pathMesh, stepSlab, stepEdge, doorSill);

          // 2) 內部紙雕層疊樹簇（消除糖果圓球＋移除奇怪小白黃點＋新增右前方層次針葉樹！）
          const buildStoryTree = (tx, tz, trunkH, scale) => {
            const t = new THREE.Group();
            t.position.set(tx, PLINTH_H + 0.08, tz);
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.095 * scale, trunkH, 6), sMat("#7b583a", 0.22));
            trunk.position.y = trunkH * 0.5;
            trunk.castShadow = true;
            t.add(trunk);
            // 多層壓扁不規則紙雕葉簇（底深苔綠→中鼠尾草→頂嫩黃綠）
            const layers = [
              { x: 0.00, y: trunkH + 0.16 * scale, z: 0.00, sx: 0.62, sy: 0.30, sz: 0.58, c: "#54793c" },
              { x: -0.26 * scale, y: trunkH + 0.24 * scale, z: 0.14 * scale, sx: 0.44, sy: 0.27, sz: 0.40, c: "#648b47" },
              { x: 0.27 * scale, y: trunkH + 0.26 * scale, z: -0.06 * scale, sx: 0.45, sy: 0.28, sz: 0.42, c: "#68904a" },
              { x: 0.02 * scale, y: trunkH + 0.40 * scale, z: 0.04 * scale, sx: 0.52, sy: 0.29, sz: 0.48, c: "#7ca557" },
              { x: -0.16 * scale, y: trunkH + 0.54 * scale, z: -0.06 * scale, sx: 0.34, sy: 0.24, sz: 0.32, c: "#9ec46a" },
              { x: 0.16 * scale, y: trunkH + 0.56 * scale, z: 0.08 * scale, sx: 0.32, sy: 0.22, sz: 0.30, c: "#abd074" },
            ];
            layers.forEach((lb, li) => {
              const g = new THREE.DodecahedronGeometry(scale, 0);
              const m = new THREE.Mesh(g, sMat(lb.c, 0.28));
              m.position.set(lb.x, lb.y, lb.z);
              m.scale.set(lb.sx, lb.sy, lb.sz);
              m.rotation.set(li * 0.18, li * 0.72, li * 0.14);
              m.castShadow = true;
              const edge = makeInkEdges(g, 42, 0.28);
              edge.position.copy(m.position); edge.scale.copy(m.scale); edge.rotation.copy(m.rotation);
              t.add(m, edge);
            });
            return t;
          };
          const buildConifer = (tx, tz, sc = 1.0) => {
            const c = new THREE.Group();
            c.position.set(tx, PLINTH_H + 0.08, tz);
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * sc, 0.08 * sc, 0.38 * sc, 6), sMat("#735136", 0.22));
            trunk.position.y = 0.19 * sc;
            c.add(trunk);
            const tiers = [
              { y: 0.44 * sc, r: 0.36 * sc, h: 0.44 * sc, col: "#4f743b" },
              { y: 0.72 * sc, r: 0.28 * sc, h: 0.40 * sc, col: "#648b47" },
              { y: 0.96 * sc, r: 0.19 * sc, h: 0.34 * sc, col: "#82a858" },
            ];
            tiers.forEach((tr) => {
              const cg = new THREE.ConeGeometry(tr.r, tr.h, 7);
              const cm = new THREE.Mesh(cg, sMat(tr.col, 0.26));
              cm.position.y = tr.y; cm.castShadow = true;
              const ce = makeInkEdges(cg, 28, 0.22);
              ce.position.copy(cm.position);
              c.add(cm, ce);
            });
            return c;
          };
          grp.add(
            buildStoryTree(-0.76, -0.42, 0.92, 1.12),
            buildStoryTree(0.76, -0.34, 0.80, 1.04),
            buildStoryTree(-1.08, 0.46, 0.44, 0.68),
            buildConifer(0.92, 0.68, 0.92),
            buildConifer(0.42, -0.96, 0.78)
          );
          // 沿著內牆低矮紙雕灌木帶（含正門兩側內牆矮灌木，無玩具球！）
          const shrubSpots = [
            [-1.36, 0.88, 0.34], [-1.48, 0.04, 0.38], [-1.24, -0.92, 0.40],
            [-0.44, -1.32, 0.36], [0.52, -1.28, 0.34], [1.26, -0.86, 0.38],
            [1.46, 0.04, 0.35], [1.28, 0.86, 0.32], [0.64, 1.24, 0.30],
            [-0.68, 1.24, 0.30], [-0.74, 1.56, 0.25], [0.74, 1.56, 0.25],
          ];
          shrubSpots.forEach(([bx, bz, br], idx) => {
            const c = idx % 3 === 0 ? "#8eb35e" : (idx % 3 === 1 ? "#6f964e" : "#557a3d");
            const sg = new THREE.DodecahedronGeometry(br, 0);
            const sm = new THREE.Mesh(sg, sMat(c, 0.28));
            sm.position.set(bx, PLINTH_H + 0.14 + br * 0.26, bz);
            sm.scale.set(1.25, 0.56, 1.08);
            sm.rotation.y = idx * 0.9;
            const se = makeInkEdges(sg, 42, 0.24);
            se.position.copy(sm.position); se.scale.copy(sm.scale); se.rotation.copy(sm.rotation);
            grp.add(sm, se);
          });

          // 3) 測地線暖金黃銅骨架（主肋粗＋細分柱細 50%＋所有節點加黃銅連接帽）
          const ringSpecs = [
            { y: PLINTH_H + 0.07, r: R_BASE * 0.93 }, // 0: 底環
            { y: PLINTH_H + 1.28, r: R_BASE * 0.935 }, // 1: 垂直玻璃壁頂
            { y: PLINTH_H + 2.34, r: R_BASE * 0.725 }, // 2: 斜肩測地環
            { y: PLINTH_H + 2.94, r: R_BASE * 0.335 }, // 3: 頂冠天窗環
          ];
          const ringPts = ringSpecs.map((spec, ri) => {
            const pts = [];
            const phase = ROT_OCT + (ri === 2 ? Math.PI / 8 : 0);
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * Math.PI * 2 + phase;
              pts.push(new THREE.Vector3(Math.sin(a) * spec.r, spec.y, Math.cos(a) * spec.r));
            }
            return pts;
          });

          // 暖奶油琥珀玻璃殼
          const glassShell = new THREE.Group();
          for (let ri = 0; ri < 3; ri++) {
            const bot = ringSpecs[ri], top = ringSpecs[ri + 1];
            const h = top.y - bot.y;
            const cyl = new THREE.Mesh(
              new THREE.CylinderGeometry(top.r * 0.985, bot.r * 0.985, h, 8, 1, true),
              glassMat
            );
            cyl.rotation.y = ROT_OCT;
            cyl.position.y = bot.y + h * 0.5;
            glassShell.add(cyl);
            const nGlow = new THREE.Mesh(
              new THREE.CylinderGeometry(top.r * 0.97, bot.r * 0.97, h, 8, 1, true),
              nightGlassMat
            );
            nGlow.rotation.y = ROT_OCT;
            nGlow.position.y = bot.y + h * 0.5;
            nGlow.userData.isDistrictWindowGlow = true;
            glassShell.add(nGlow);
          }
          const capGlass = new THREE.Mesh(new THREE.CylinderGeometry(ringSpecs[3].r * 0.98, ringSpecs[3].r * 0.98, 0.03, 8), glassMat);
          capGlass.rotation.y = ROT_OCT; capGlass.position.y = ringSpecs[3].y;
          glassShell.add(capGlass);
          grp.add(glassShell);

          // 骨架方桿＋節點連接帽＋暖褐手繪墨線（正門面 i===7 跳過橫穿氣窗的腰樑！）
          const frameGrp = new THREE.Group();
          for (let ri = 0; ri < ringPts.length; ri++) {
            const pts = ringPts[ri];
            const wThick = ri === 0 ? 0.11 : (ri === 3 ? 0.088 : 0.092);
            for (let i = 0; i < 8; i++) {
              frameGrp.add(makeJointCap(pts[i], wThick * 0.72, brassMidMat));
              // 正門面 (i === 7) 跳過橫跨半圓氣窗後方的水平腰樑 (ri === 1)
              if (ri === 1 && i === 7) {
                const aP = pts[i], bP = pts[(i + 1) % 8];
                const leftStub = new THREE.Vector3().lerpVectors(aP, bP, 0.19);
                const rightStub = new THREE.Vector3().lerpVectors(aP, bP, 0.81);
                frameGrp.add(makeStrut(aP, leftStub, wThick, brassMat, wThick * 0.85, true));
                frameGrp.add(makeStrut(rightStub, bP, wThick, brassMat, wThick * 0.85, true));
                continue;
              }
              frameGrp.add(makeStrut(pts[i], pts[(i + 1) % 8], wThick, brassMat, wThick * 0.85, true));
            }
          }
          // 第 0→1 層：主轉角柱＋細分中柱（跳過正面門洞 i === 7！）
          for (let i = 0; i < 8; i++) {
            frameGrp.add(makeStrut(ringPts[0][i], ringPts[1][i], 0.098, brassMat, 0.092, true));
            if (i !== 7) {
              const bMid = new THREE.Vector3().addVectors(ringPts[0][i], ringPts[0][(i + 1) % 8]).multiplyScalar(0.5);
              const tMid = new THREE.Vector3().addVectors(ringPts[1][i], ringPts[1][(i + 1) % 8]).multiplyScalar(0.5);
              frameGrp.add(makeStrut(bMid, tMid, 0.044, brassMidMat, 0.042));
            }
          }
          // 第 1→2 層：交替測地三角斜撐
          for (let i = 0; i < 8; i++) {
            frameGrp.add(makeStrut(ringPts[1][i], ringPts[2][i], 0.084, brassMat, 0.072, true));
            frameGrp.add(makeStrut(ringPts[1][(i + 1) % 8], ringPts[2][i], 0.084, brassMat, 0.072, true));
          }
          // 第 2→3 層：上層梯形收束斜撐
          for (let i = 0; i < 8; i++) {
            frameGrp.add(makeStrut(ringPts[2][i], ringPts[3][i], 0.076, brassMat, 0.068, true));
            frameGrp.add(makeStrut(ringPts[2][i], ringPts[3][(i + 1) % 8], 0.076, brassMat, 0.068, true));
          }
          // 頂冠 8 輻條＋扁圓鈕狀黃銅圓蓋（取消兩層尖塔感！）
          const apexCenter = new THREE.Vector3(0, ringSpecs[3].y + 0.04, 0);
          for (let i = 0; i < 8; i++) {
            frameGrp.add(makeStrut(ringPts[3][i], apexCenter, 0.064, brassMat, 0.056, true));
          }
          const crownCollarGeo = new THREE.CylinderGeometry(0.36, 0.42, 0.07, 16);
          const crownCollar = new THREE.Mesh(crownCollarGeo, brassDarkMat);
          crownCollar.position.y = ringSpecs[3].y + 0.04;
          const crownButton = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
            pMat("#ebc768", 0.10)
          );
          crownButton.scale.set(1.0, 0.40, 1.0);
          crownButton.position.y = ringSpecs[3].y + 0.065;
          frameGrp.add(crownCollar, makeInkEdges(crownCollarGeo, 30, 0.35), crownButton);
          frameGrp.children[frameGrp.children.length - 2].position.copy(crownCollar.position);
          grp.add(frameGrp);

          // 4) 纖細雙層拱形黃銅玻璃大門（緊貼八角正面、輻射氣窗細肋、精緻直立把手）
          const doorGrp = new THREE.Group();
          const doorZ = frontFaceZ * 0.935 + 0.02;
          doorGrp.position.set(0, PLINTH_H + 0.07, doorZ);

          // 外／內雙層拱框（纖細扁框，絕無香腸粗感）
          const makeFlatArch = (r, tubeW, depth, yBase, zPos, mat) => {
            const shape = new THREE.Shape();
            shape.absarc(0, 0, r + tubeW * 0.5, 0, Math.PI, false);
            shape.absarc(0, 0, r - tubeW * 0.5, Math.PI, 0, true);
            const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
            const m = new THREE.Mesh(geo, mat);
            m.position.set(0, yBase, zPos - depth * 0.5);
            m.castShadow = true;
            m.add(makeInkEdges(geo, 30, 0.44));
            return m;
          };
          const dW = 0.44; // 半寬
          const dRectH = 0.88;
          const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(dW * 2, dRectH), glassMat);
          doorGlass.position.set(0, dRectH * 0.5, 0.02);
          const fanGlass = new THREE.Mesh(new THREE.CircleGeometry(dW, 16, 0, Math.PI), glassMat);
          fanGlass.position.set(0, dRectH, 0.02);

          // 外大拱 + 內小拱
          doorGrp.add(
            doorGlass, fanGlass,
            makeFlatArch(dW + 0.09, 0.075, 0.085, dRectH + 0.02, 0.04, brassMat),
            makeFlatArch(dW, 0.046, 0.07, dRectH, 0.05, brassMidMat),
            // 左右外門柱＋內門柱（嚴格貼齊門檻 y=0）
            makeStrut(new THREE.Vector3(-(dW + 0.09), 0, 0.04), new THREE.Vector3(-(dW + 0.09), dRectH + 0.02, 0.04), 0.075, brassMat, 0.085),
            makeStrut(new THREE.Vector3(+(dW + 0.09), 0, 0.04), new THREE.Vector3(+(dW + 0.09), dRectH + 0.02, 0.04), 0.075, brassMat, 0.085),
            makeStrut(new THREE.Vector3(-dW, 0, 0.05), new THREE.Vector3(-dW, dRectH, 0.05), 0.046, brassMidMat, 0.068),
            makeStrut(new THREE.Vector3(+dW, 0, 0.05), new THREE.Vector3(+dW, dRectH, 0.05), 0.046, brassMidMat, 0.068),
            // 雙開門中縫＋氣窗橫樑
            makeStrut(new THREE.Vector3(0, 0, 0.055), new THREE.Vector3(0, dRectH, 0.055), 0.036, brassDarkMat, 0.055),
            makeStrut(new THREE.Vector3(-dW, dRectH, 0.055), new THREE.Vector3(+dW, dRectH, 0.055), 0.044, brassMidMat, 0.062),
            // 門頂底橫條
            makeStrut(new THREE.Vector3(-(dW + 0.09), 0.02, 0.04), new THREE.Vector3(+(dW + 0.09), 0.02, 0.04), 0.052, brassDarkMat, 0.08)
          );
          // 氣窗 3 條輻射細肋（精準對應 bld_eco_dome.webp！）
          const fanHub = new THREE.Vector3(0, dRectH, 0.055);
          [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75].forEach((ang) => {
            const rimPt = new THREE.Vector3(Math.cos(ang) * dW, dRectH + Math.sin(ang) * dW, 0.055);
            doorGrp.add(makeStrut(fanHub, rimPt, 0.026, brassMidMat, 0.04));
          });
          doorGrp.add(makeJointCap(fanHub, 0.038, brassDarkMat));
          // 精緻直立黃銅拉手
          const hndL = makeStrut(new THREE.Vector3(-0.065, 0.36, 0.082), new THREE.Vector3(-0.065, 0.52, 0.082), 0.022, brassDarkMat, 0.024);
          const hndR = makeStrut(new THREE.Vector3(0.065, 0.36, 0.082), new THREE.Vector3(0.065, 0.52, 0.082), 0.022, brassDarkMat, 0.024);
          doorGrp.add(hndL, hndR);
          grp.add(doorGrp);

          // 夜間溫室暖光核心
          const warmCore = new THREE.Mesh(
            new THREE.SphereGeometry(1.18, 10, 8),
            new THREE.MeshBasicMaterial({ color: "#ffdc8a", transparent: true, opacity: 0.0, depthWrite: false })
          );
          warmCore.position.y = PLINTH_H + 1.15;
          warmCore.userData.isDistrictNightGlow = true;
          grp.add(warmCore);
          break;
        }
        case "bld_biosphere_ark": {
          // 👑 生命方舟溫室（對照 bld_biosphere_ark.webp 第二輪精修）：
          // 雙層地勢（上層溫室＋溪流 → 垂直白沫瀑布 → 下層切面荷花池）＋前左大岩群＋淺灰鼠尾草鐵架＋放射氣窗細肋＋曲線土路＋明亮溢出植栽
          const INK = "#5a3e20";
          const mkEdge = (geo, thr = 26, op = 0.42) => new THREE.LineSegments(
            new THREE.EdgesGeometry(geo, thr),
            new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: op })
          );
          const mkTex = (baseHex, hiHex, loHex, seed = 17, extra = null) => {
            const cv = document.createElement("canvas");
            cv.width = 256; cv.height = 256;
            const g = cv.getContext("2d");
            const gr = g.createLinearGradient(0, 0, 0, 256);
            gr.addColorStop(0, hiHex); gr.addColorStop(0.55, baseHex); gr.addColorStop(1, loHex);
            g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
            let s = seed;
            const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
            for (let i = 0; i < 85; i++) {
              g.fillStyle = i % 2 === 0 ? "rgba(255,250,235,0.11)" : "rgba(74,54,34,0.09)";
              g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 8 + rnd() * 28, 0, Math.PI * 2); g.fill();
            }
            if (extra) extra(g, rnd);
            const tex = new THREE.CanvasTexture(cv);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
          };
          const soilTex = mkTex("#96795c", "#b09678", "#6d553e", 41, (g, rnd) => {
            for (let i = 0; i < 420; i++) {
              g.fillStyle = i % 3 === 0 ? "rgba(235,218,192,0.18)" : "rgba(58,40,24,0.14)";
              g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 0.9 + rnd() * 2.4, 0, Math.PI * 2); g.fill();
            }
          });
          const grassTex = mkTex("#a8bf70", "#c2d488", "#89a358", 53);
          const waterTex = mkTex("#9dd0d6", "#d2eff0", "#76b0b8", 67, (g, rnd) => {
            g.strokeStyle = "rgba(255,255,255,0.48)"; g.lineWidth = 3;
            for (let i = 0; i < 16; i++) {
              const wy = 16 + rnd() * 224, wx = rnd() * 190;
              g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + 24 + rnd() * 32, wy); g.stroke();
            }
          });
          const fallTex = mkTex("#bce5ea", "#f2fcfd", "#8fc8d0", 79, (g, rnd) => {
            for (let i = 0; i < 20; i++) {
              const fx = 10 + rnd() * 236;
              g.strokeStyle = i % 2 === 0 ? "rgba(255,255,255,0.72)" : "rgba(210,244,248,0.45)";
              g.lineWidth = 2 + rnd() * 4;
              g.beginPath(); g.moveTo(fx, 0); g.lineTo(fx + (rnd() - 0.5) * 14, 256); g.stroke();
            }
          });

          // 提亮回清透淺灰鼠尾草綠鐵架（告別暗重工業鐵籠！）
          const ironMat = pMat("#aeb9a7", 0.12);
          const ironDarkMat = pMat("#8b9986", 0.15);
          const stoneMat = pMat("#cdc0aa", 0.18);
          const rockMat = sMat("#c2bcb0", 0.24);
          const rockLightMat = sMat("#d4cfc4", 0.22);
          const soilMat = sb.paperMat({ map: soilTex, normalScale: 0.56 });
          const turfMat = sb.paperMat({ map: grassTex, normalScale: 0.50 });
          const waterMat = new THREE.MeshLambertMaterial({ map: waterTex, transparent: true, opacity: 0.84, side: THREE.DoubleSide });
          const fallMat = new THREE.MeshLambertMaterial({ map: fallTex, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
          const glassMat = new THREE.MeshLambertMaterial({
            color: "#fafbf0",
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          const nightGlassMat = new THREE.MeshBasicMaterial({
            color: "#ffdc8a",
            transparent: true,
            opacity: 0.0,
            side: THREE.DoubleSide,
            depthWrite: false,
          });

          const mkBar = (a, b, w = 0.070, mat = ironMat, d = w) => {
            const dir = new THREE.Vector3().subVectors(b, a);
            const len = dir.length();
            if (len < 1e-4) return new THREE.Object3D();
            const geo = new THREE.BoxGeometry(w, len, d);
            const m = new THREE.Mesh(geo, mat);
            m.position.addVectors(a, b).multiplyScalar(0.5);
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            m.castShadow = true;
            m.add(mkEdge(geo, 32, 0.36));
            return m;
          };

          // 1) 雙層地勢基座（上層溫室＋上溪流 y=0..0.60，下層前右凹陷水池切面 y=0..0.34）
          const UPPER_H = 0.60;
          const LOWER_H = 0.16; // 池底高
          const POND_WATER_Y = 0.34;
          const MAIN_D = 3.70;

          // 左＋中主地台（完整高度）
          const mainBaseGeo = new THREE.BoxGeometry(2.86, UPPER_H, MAIN_D);
          const mainBase = new THREE.Mesh(mainBaseGeo, soilMat);
          mainBase.position.set(-0.56, UPPER_H * 0.5, 0);
          mainBase.castShadow = true; mainBase.receiveShadow = true;
          const mainBaseEdge = mkEdge(mainBaseGeo, 25, 0.44); mainBaseEdge.position.copy(mainBase.position);
          const mainTurfGeo = new THREE.BoxGeometry(2.90, 0.10, MAIN_D + 0.04);
          const mainTurf = new THREE.Mesh(mainTurfGeo, turfMat);
          mainTurf.position.set(-0.56, UPPER_H + 0.02, 0); mainTurf.receiveShadow = true;
          const mainTurfEdge = mkEdge(mainTurfGeo, 25, 0.34); mainTurfEdge.position.copy(mainTurf.position);

          // 右後高台（承載上層溪流）
          const upRightGeo = new THREE.BoxGeometry(1.16, UPPER_H, 2.15);
          const upRight = new THREE.Mesh(upRightGeo, soilMat);
          upRight.position.set(1.42, UPPER_H * 0.5, -0.78);
          upRight.castShadow = true; upRight.receiveShadow = true;
          const upRightTurf = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.10, 2.18), turfMat);
          upRightTurf.position.set(1.42, UPPER_H + 0.02, -0.78);
          upRightTurf.receiveShadow = true;

          // 右前下層水池底盤（真正凹陷切入！）
          const pondFloorGeo = new THREE.BoxGeometry(1.18, LOWER_H, 1.56);
          const pondFloor = new THREE.Mesh(pondFloorGeo, sMat("#739aa0", 0.25));
          pondFloor.position.set(1.42, LOWER_H * 0.5, 1.07);
          pondFloor.receiveShadow = true;
          // 透明水體方塊（從前右側能清楚看見藍色水體切面斷層！）
          const pondWaterH = POND_WATER_Y - LOWER_H;
          const pondWaterGeo = new THREE.BoxGeometry(1.16, pondWaterH, 1.54);
          const pondWater = new THREE.Mesh(pondWaterGeo, waterMat);
          pondWater.position.set(1.42, LOWER_H + pondWaterH * 0.5, 1.07);
          const pondEdge = mkEdge(pondWaterGeo, 28, 0.38); pondEdge.position.copy(pondWater.position);

          // 上層溪流（順著右後地台流到邊緣跌落）
          const upperStream = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 2.02), waterMat);
          upperStream.position.set(1.38, UPPER_H + 0.06, -0.72);
          // 垂直微弧白沫瀑布（真正從 UPPER_H 跌落到 POND_WATER_Y！）
          const fallH = UPPER_H + 0.06 - POND_WATER_Y;
          const fallSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.62, fallH + 0.08), fallMat);
          fallSheet.position.set(1.38, POND_WATER_Y + fallH * 0.5 + 0.02, 0.34);
          fallSheet.rotation.x = -0.18;
          const fallLip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 8), fallMat);
          fallLip.rotation.z = Math.PI / 2;
          fallLip.position.set(1.38, UPPER_H + 0.05, 0.29);
          // 瀑布底部蓬鬆白色水花泡沫團＋擴散波紋圈
          [[-0.20, 0.04, 0.14], [0.0, 0.06, 0.18], [0.22, 0.04, 0.13], [-0.08, 0.03, 0.11], [0.14, 0.03, 0.12]].forEach(([ox, oy, or]) => {
            const fm = new THREE.Mesh(new THREE.DodecahedronGeometry(or, 0), pMat("#f5fcfd", 0.10));
            fm.scale.set(1.15, 0.55, 0.95);
            fm.position.set(1.38 + ox, POND_WATER_Y + oy, 0.42 + (or - 0.12) * 0.8);
            grp.add(fm);
          });
          const ripple = new THREE.Mesh(
            new THREE.RingGeometry(0.24, 0.30, 18),
            new THREE.MeshBasicMaterial({ color: "#eefbfb", transparent: true, opacity: 0.62, side: THREE.DoubleSide })
          );
          ripple.rotation.x = -Math.PI / 2;
          ripple.position.set(1.38, POND_WATER_Y + 0.015, 0.52);

          // V 型缺口荷花葉（忠實還原 bld_biosphere_ark.webp！）
          const mkLilyPad = (lx, lz, r, rotY) => {
            const sh = new THREE.Shape();
            sh.moveTo(0, 0);
            sh.absarc(0, 0, r, 0.32, Math.PI * 2 - 0.32, false);
            sh.lineTo(0, 0);
            const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 12), sMat("#689852", 0.22));
            m.rotation.x = -Math.PI / 2;
            m.rotation.z = rotY;
            m.position.set(lx, POND_WATER_Y + 0.02, lz);
            return m;
          };
          grp.add(
            mainBase, mainBaseEdge, mainTurf, mainTurfEdge,
            upRight, upRightTurf, pondFloor, pondWater, pondEdge,
            upperStream, fallSheet, fallLip, ripple,
            mkLilyPad(1.22, 1.12, 0.17, 0.4),
            mkLilyPad(1.62, 1.32, 0.15, 2.1),
            mkLilyPad(1.34, 1.52, 0.12, -0.8),
            mkLilyPad(1.66, 0.84, 0.13, 1.2)
          );

          // 溪流兩岸與瀑布旁連續圓潤卵石群
          const pebbleSpots = [
            [0.98, 0.28, UPPER_H + 0.08, 0.18], [0.96, -0.10, UPPER_H + 0.08, 0.15], [0.96, -0.52, UPPER_H + 0.08, 0.17],
            [0.98, -0.94, UPPER_H + 0.08, 0.16], [1.78, 0.26, UPPER_H + 0.08, 0.20], [1.82, -0.14, UPPER_H + 0.08, 0.17],
            [1.82, -0.58, UPPER_H + 0.08, 0.18], [1.80, -1.04, UPPER_H + 0.08, 0.16],
            // 瀑布下池緣卵石
            [0.95, 0.56, POND_WATER_Y + 0.06, 0.18], [0.94, 0.96, POND_WATER_Y + 0.05, 0.16], [0.95, 1.38, POND_WATER_Y + 0.05, 0.15],
            [1.84, 0.54, POND_WATER_Y + 0.08, 0.22],
          ];
          pebbleSpots.forEach(([px, pz, py, pr], i) => {
            const pg = new THREE.DodecahedronGeometry(pr, 0);
            const pm = new THREE.Mesh(pg, i % 2 === 0 ? rockLightMat : rockMat);
            pm.scale.set(1.18, 0.72, 1.05);
            pm.position.set(px, py, pz);
            pm.rotation.y = i * 1.1;
            const pe = mkEdge(pg, 36, 0.34); pe.position.copy(pm.position); pe.scale.copy(pm.scale); pe.rotation.copy(pm.rotation);
            grp.add(pm, pe);
          });

          // 前左側標誌性淺灰大岩石群＋草叢（精準對位原畫！）
          const heroRocks = [
            [-1.60, 0.88, 0.44, 0.54, 0.42], [-1.52, 0.28, 0.38, 0.40, 0.36],
            [-1.30, 1.32, 0.32, 0.28, 0.30], [-1.62, 1.48, 0.26, 0.24, 0.28],
            [-1.56, -0.58, 0.36, 0.34, 0.34], [-1.60, -1.24, 0.30, 0.28, 0.30],
          ];
          heroRocks.forEach(([rx, rz, sx, sy, sz], i) => {
            const rg = new THREE.DodecahedronGeometry(1, 0);
            const rm = new THREE.Mesh(rg, i % 2 === 0 ? rockLightMat : rockMat);
            rm.scale.set(sx, sy, sz);
            rm.position.set(rx, UPPER_H + sy * 0.42, rz);
            rm.rotation.set(i * 0.3, i * 0.85, 0.08);
            rm.castShadow = true;
            const re = mkEdge(rg, 36, 0.38);
            re.position.copy(rm.position); re.scale.copy(rm.scale); re.rotation.copy(rm.rotation);
            grp.add(rm, re);
          });
          // 前左側石縫草叢＋基座垂草
          [[-1.18, 1.56], [-0.95, 1.62], [0.58, 1.62], [-1.42, 0.62]].forEach(([gx, gz], i) => {
            const t = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), sMat(i % 2 === 0 ? "#85ab57" : "#6c9248", 0.26));
            t.scale.set(1.2, 0.65, 1.1);
            t.position.set(gx, UPPER_H + 0.11, gz);
            grp.add(t);
          });

          // 柔和不規則曲線土路（告別死硬直角矩形！）
          const pCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.34, 0, 1.78),
            new THREE.Vector3(-0.46, 0, 1.32),
            new THREE.Vector3(-0.32, 0, 0.82),
          ]);
          const pShapePts = [];
          for (let i = 0; i <= 16; i++) {
            const t = i / 16, pt = pCurve.getPoint(t), tan = pCurve.getTangent(t);
            const n = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
            const hw = 0.42 + Math.sin(t * Math.PI) * 0.08;
            pShapePts.push(new THREE.Vector2(pt.x + n.x * hw, -(pt.z + n.z * hw)));
          }
          for (let i = 16; i >= 0; i--) {
            const t = i / 16, pt = pCurve.getPoint(t), tan = pCurve.getTangent(t);
            const n = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
            const hw = 0.42 + Math.sin(t * Math.PI) * 0.08;
            pShapePts.push(new THREE.Vector2(pt.x - n.x * hw, -(pt.z - n.z * hw)));
          }
          const pathMesh = new THREE.Mesh(
            new THREE.ExtrudeGeometry(new THREE.Shape(pShapePts), { depth: 0.03, bevelEnabled: false }),
            sMat("#ebd7b0", 0.20)
          );
          pathMesh.rotation.x = -Math.PI / 2;
          pathMesh.position.y = UPPER_H + 0.068;
          grp.add(pathMesh);
          [[-0.62, 1.56, 0.14], [-0.14, 1.48, 0.11], [-0.46, 1.22, 0.10], [-0.20, 1.08, 0.08]].forEach(([sx, sz, sr]) => {
            const st = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr * 1.12, 0.04, 8), stoneMat);
            st.position.set(sx, UPPER_H + 0.095, sz);
            grp.add(st);
          });

          // 2) 溫室本體（坐落左中上層草地）
          const hGrp = new THREE.Group();
          hGrp.position.set(-0.34, UPPER_H + 0.06, -0.34);
          const H_W = 2.18, H_D = 2.58, H_WALL = 1.00, H_R = H_W * 0.5;
          const sillH = 0.24;
          const sLeft = new THREE.Mesh(new THREE.BoxGeometry(0.15, sillH, H_D), stoneMat); sLeft.position.set(-H_R, sillH * 0.5, 0);
          const sRight = new THREE.Mesh(new THREE.BoxGeometry(0.15, sillH, H_D), stoneMat); sRight.position.set(H_R, sillH * 0.5, 0);
          const sBack = new THREE.Mesh(new THREE.BoxGeometry(H_W, sillH, 0.15), stoneMat); sBack.position.set(0, sillH * 0.5, -H_D * 0.5);
          const sFrontL = new THREE.Mesh(new THREE.BoxGeometry(0.68, sillH, 0.15), stoneMat); sFrontL.position.set(-H_R + 0.34, sillH * 0.5, H_D * 0.5);
          const sFrontR = new THREE.Mesh(new THREE.BoxGeometry(0.68, sillH, 0.15), stoneMat); sFrontR.position.set(H_R - 0.34, sillH * 0.5, H_D * 0.5);
          [sLeft, sRight, sBack, sFrontL, sFrontR].forEach((m) => { m.castShadow = true; m.receiveShadow = true; hGrp.add(m); });

          // 溫室內部步道＋木框花床＋明亮溢出植栽＋橘琥珀果實點
          const inPath = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, H_D - 0.18), sMat("#ead6ae", 0.20));
          inPath.position.set(0, 0.03, 0.05);
          hGrp.add(inPath);
          const bedMat = sMat("#b28a62", 0.24);
          [-0.68, 0.68].forEach((bx) => {
            const bed = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, H_D - 0.44), bedMat);
            bed.position.set(bx, 0.09, -0.05);
            hGrp.add(bed);
          });
          const addLushCluster = (px, pz, sc, colLo, colHi, hasFruit = false) => {
            const c1 = new THREE.DodecahedronGeometry(sc, 0);
            const m1 = new THREE.Mesh(c1, sMat(colLo, 0.26));
            m1.position.set(px, 0.26 + sc * 0.36, pz);
            m1.scale.set(1.22, 0.68, 1.08);
            const e1 = mkEdge(c1, 42, 0.26); e1.position.copy(m1.position); e1.scale.copy(m1.scale);
            const c2 = new THREE.DodecahedronGeometry(sc * 0.78, 0);
            const m2 = new THREE.Mesh(c2, sMat(colHi, 0.26));
            m2.position.set(px + sc * 0.16, 0.42 + sc * 0.60, pz - sc * 0.06);
            m2.scale.set(1.08, 0.68, 0.98);
            hGrp.add(m1, e1, m2);
            if (hasFruit) {
              const fr = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), pMat("#e89b48"));
              fr.position.set(px + 0.08, 0.36 + sc * 0.68, pz + 0.12);
              hGrp.add(fr);
            }
          };
          addLushCluster(-0.62, 0.80, 0.34, "#7ea856", "#a8cb6e", true);
          addLushCluster(-0.74, 0.26, 0.40, "#6e984c", "#98be64", false);
          addLushCluster(-0.62, -0.34, 0.44, "#618a44", "#8db45c", true);
          addLushCluster(-0.70, -0.84, 0.42, "#59823f", "#84aa56", false);
          addLushCluster(0.62, 0.78, 0.32, "#82ab59", "#add072", false);
          addLushCluster(0.72, 0.20, 0.38, "#6f9a4e", "#9ac066", true);
          addLushCluster(0.62, -0.38, 0.44, "#648e46", "#91b75e", false);
          addLushCluster(0.68, -0.86, 0.42, "#5a8440", "#86ad57", true);
          // 室內中央偏左兩層樹冠小樹
          const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.72, 6), sMat("#8a6443", 0.22));
          trk.position.set(-0.56, 0.46, -0.45);
          const cr1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), sMat("#739f4e", 0.26));
          cr1.position.set(-0.56, 0.92, -0.45); cr1.scale.set(1.22, 0.64, 1.05);
          const cr2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), sMat("#9ec569", 0.26));
          cr2.position.set(-0.48, 1.12, -0.38); cr2.scale.set(1.12, 0.62, 1.0);
          hGrp.add(trk, cr1, cr2);

          // 3) 玻璃外殼（清透暖奶油嫩白）
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(H_R, H_R, H_D, 16, 1, true, 0, Math.PI), glassMat);
          barrel.rotation.set(0, Math.PI / 2, Math.PI / 2); barrel.position.set(0, H_WALL, 0);
          const sideWallL = new THREE.Mesh(new THREE.PlaneGeometry(H_D, H_WALL), glassMat);
          sideWallL.rotation.y = Math.PI / 2; sideWallL.position.set(-H_R, H_WALL * 0.5, 0);
          const sideWallR = sideWallL.clone(); sideWallR.position.x = H_R;
          const backWall = new THREE.Mesh(new THREE.PlaneGeometry(H_W, H_WALL), glassMat);
          backWall.position.set(0, H_WALL * 0.5, -H_D * 0.5);
          const backArchG = new THREE.Mesh(new THREE.CircleGeometry(H_R, 16, 0, Math.PI), glassMat);
          backArchG.position.set(0, H_WALL, -H_D * 0.5);
          const frontArchG = new THREE.Mesh(new THREE.CircleGeometry(H_R, 16, 0, Math.PI), glassMat);
          frontArchG.position.set(0, H_WALL, H_D * 0.5);
          hGrp.add(barrel, sideWallL, sideWallR, backWall, backArchG, frontArchG);

          const nightCore = new THREE.Mesh(
            new THREE.CylinderGeometry(H_R * 0.80, H_R * 0.80, H_D * 0.82, 10, 1, true, 0, Math.PI),
            nightGlassMat
          );
          nightCore.rotation.set(0, Math.PI / 2, Math.PI / 2);
          nightCore.position.set(0, H_WALL * 0.82, 0);
          nightCore.userData.isDistrictWindowGlow = true;
          hGrp.add(nightCore);

          // 4) 淺灰鼠尾草鍛鐵拱肋骨架＋正面 5 條放射氣窗細肋
          const ribZs = [-H_D * 0.5, -H_D * 0.25, 0, H_D * 0.25, H_D * 0.5];
          const mkIronArch = (zPos, r, th, mat) => {
            const sh = new THREE.Shape();
            sh.absarc(0, 0, r + th * 0.5, 0, Math.PI, false);
            sh.absarc(0, 0, r - th * 0.5, Math.PI, 0, true);
            const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 20 });
            const m = new THREE.Mesh(g, mat);
            m.position.set(0, H_WALL, zPos - th * 0.5);
            m.castShadow = true;
            m.add(mkEdge(g, 30, 0.38));
            return m;
          };
          ribZs.forEach((rz, idx) => {
            const isEnd = idx === 0 || idx === ribZs.length - 1;
            hGrp.add(
              mkIronArch(rz, H_R, isEnd ? 0.082 : 0.062, ironMat),
              mkBar(new THREE.Vector3(-H_R, 0.22, rz), new THREE.Vector3(-H_R, H_WALL + 0.02, rz), isEnd ? 0.080 : 0.056, ironMat),
              mkBar(new THREE.Vector3(H_R, 0.22, rz), new THREE.Vector3(H_R, H_WALL + 0.02, rz), isEnd ? 0.080 : 0.056, ironMat)
            );
          });
          [0, Math.PI * 0.22, Math.PI * 0.5, Math.PI * 0.78, Math.PI].forEach((ang) => {
            const px = Math.cos(ang) * (H_R + 0.01);
            const py = H_WALL + Math.sin(ang) * (H_R + 0.01);
            hGrp.add(mkBar(new THREE.Vector3(px, py, -H_D * 0.5), new THREE.Vector3(px, py, H_D * 0.5), ang === Math.PI * 0.5 ? 0.070 : 0.044, ironDarkMat));
          });
          [-H_R, H_R].forEach((sx) => {
            hGrp.add(mkBar(new THREE.Vector3(sx, 0.62, -H_D * 0.5), new THREE.Vector3(sx, 0.62, H_D * 0.5), 0.040, ironDarkMat));
          });
          // 正面雙柱細框拱門＋5 條對稱放射狀氣窗細肋（不放粗暴垂直中柱貫穿！）
          const dX = 0.40;
          const fZ = H_D * 0.5 + 0.02;
          hGrp.add(
            mkBar(new THREE.Vector3(-dX, 0.02, fZ), new THREE.Vector3(-dX, H_WALL + 0.14, fZ), 0.062, ironDarkMat),
            mkBar(new THREE.Vector3(dX, 0.02, fZ), new THREE.Vector3(dX, H_WALL + 0.14, fZ), 0.062, ironDarkMat),
            mkBar(new THREE.Vector3(-H_R, H_WALL, fZ), new THREE.Vector3(-dX, H_WALL, fZ), 0.048, ironMat),
            mkBar(new THREE.Vector3(dX, H_WALL, fZ), new THREE.Vector3(H_R, H_WALL, fZ), 0.048, ironMat),
            // 背面端牆
            mkBar(new THREE.Vector3(-dX, 0.22, -H_D * 0.5), new THREE.Vector3(-dX, H_WALL + 0.96, -H_D * 0.5), 0.044, ironDarkMat),
            mkBar(new THREE.Vector3(dX, 0.22, -H_D * 0.5), new THREE.Vector3(dX, H_WALL + 0.96, -H_D * 0.5), 0.044, ironDarkMat),
            mkBar(new THREE.Vector3(0, 0.22, -H_D * 0.5), new THREE.Vector3(0, H_WALL + H_R, -H_D * 0.5), 0.044, ironDarkMat),
            mkBar(new THREE.Vector3(-H_R, H_WALL, -H_D * 0.5), new THREE.Vector3(H_R, H_WALL, -H_D * 0.5), 0.046, ironMat)
          );
          // 門拱內圓弧框
          const innerArchR = dX;
          const doorArchSh = new THREE.Shape();
          doorArchSh.absarc(0, 0, innerArchR + 0.032, 0, Math.PI, false);
          doorArchSh.absarc(0, 0, innerArchR - 0.028, Math.PI, 0, true);
          const doorArchM = new THREE.Mesh(new THREE.ExtrudeGeometry(doorArchSh, { depth: 0.055, bevelEnabled: false, curveSegments: 16 }), ironDarkMat);
          doorArchM.position.set(0, H_WALL + 0.14, fZ - 0.028);
          hGrp.add(doorArchM);
          // 內門拱頂與外桶拱之間的 5 條放射氣窗細肋！
          [Math.PI * 0.16, Math.PI * 0.33, Math.PI * 0.5, Math.PI * 0.67, Math.PI * 0.84].forEach((ang) => {
            const pIn = new THREE.Vector3(Math.cos(ang) * innerArchR, H_WALL + 0.14 + Math.sin(ang) * innerArchR, fZ);
            const pOut = new THREE.Vector3(Math.cos(ang) * H_R, H_WALL + Math.sin(ang) * H_R, fZ);
            hGrp.add(mkBar(pIn, pOut, 0.032, ironMat, 0.044));
          });

          grp.add(hGrp);
          break;
        }

        // --- ⚓ 英語商業港 T1/T2（11 棟，全數對照 Sheet #4 ＋ bld_svo_cafe.webp 精修）---
        case "bld_word_subject": {
          // 主詞字卡攤（對照 Sheet#4 R1C1）：木板地台＋藍白條紋斜棚＋厚實拱形木招牌＋傾斜字卡展示架＋小凳與三角彩旗
          const base = sb.baseSlab(3.35, 3.15, 0.24, { keepSlab: true, sideMat: sb.soilMat("hb_deck_s", "#9c744c", "#b58c62", "#785432", 301), topMat: sb.plankMat("hb_deck_t", "#cca06e", "#dfb686", "#a87e4e", false, 303) });
          const y0 = base.userData.topY;
          grp.add(base);
          const woodM = sMat("#9c6e42", 0.20), woodDark = sMat("#6e4c2c", 0.22);
          const stripeTex = sb.tex("hb_awn_blue", "#4b7fa4", "#5c92b8", "#3a698c", 305, (g) => {
            for (let i = 0; i < 6; i++) {
              g.fillStyle = i % 2 === 0 ? "#f5efe0" : "#4b7fa4";
              g.fillRect((256 / 6) * i, 0, 256 / 6 + 1, 256);
            }
          }, { blotches: 8 });
          const stripeMat = sb.paperMat({ map: stripeTex, normalScale: 0.48 });
          // 櫃檯主體＋4 根木立柱
          const cntGeo = new THREE.BoxGeometry(2.38, 1.02, 1.18);
          const cnt = new THREE.Mesh(cntGeo, sb.plankMat("ws_cnt", "#bc9060", "#d0a474", "#966c42", true, 307));
          cnt.position.set(0, y0 + 0.51, -0.05); cnt.castShadow = true; cnt.receiveShadow = true;
          const cntE = sb.edge(cntGeo, 25, 0.38); cntE.position.copy(cnt.position);
          const cntTop = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.11, 1.36), pMat("#d6ac7a", 0.16));
          cntTop.position.set(0, y0 + 1.05, -0.05); cntTop.castShadow = true;
          grp.add(cnt, cntE, cntTop);
          [[-1.12, -0.56], [1.12, -0.56], [-1.12, 0.46], [1.12, 0.46]].forEach(([px, pz], idx) => {
            const h = idx < 2 ? 2.52 : 2.18;
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), woodM);
            post.position.set(px, y0 + h * 0.5, pz); post.castShadow = true;
            grp.add(post);
          });
          // 斜頂藍白條紋遮棚（有厚度＋側邊垂簾）
          const awnGeo = new THREE.BoxGeometry(2.74, 0.10, 1.88);
          const awn = new THREE.Mesh(awnGeo, stripeMat);
          awn.position.set(0, y0 + 2.38, 0.02); awn.rotation.x = 0.28; awn.castShadow = true;
          const valance = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.26, 0.06), stripeMat);
          valance.position.set(0, y0 + 2.02, 0.90);
          // 櫃檯上傾斜字卡架＋小字卡疊
          const mkBannerTex = (txt, bgHex, fgHex) => {
            const cv = document.createElement("canvas");
            cv.width = 256; cv.height = 80;
            const g = cv.getContext("2d");
            g.fillStyle = bgHex;
            g.beginPath(); g.roundRect(6, 6, 244, 68, 12); g.fill();
            g.lineWidth = 5; g.strokeStyle = "#5c3d22"; g.stroke();
            g.font = '800 34px "Outfit", "Noto Sans TC", sans-serif';
            g.fillStyle = fgHex; g.textAlign = "center"; g.textBaseline = "middle";
            g.fillText(txt, 128, 42);
            const t = new THREE.CanvasTexture(cv);
            t.colorSpace = THREE.SRGBColorSpace;
            return new THREE.MeshBasicMaterial({ map: t });
          };
          const awnEdge = sb.edge(awnGeo, 28, 0.40);
          awnEdge.position.copy(awn.position); awnEdge.rotation.copy(awn.rotation);
          grp.add(awn, awnEdge, valance);
          // 頂部厚實雙面木框看板（寬幅清晰文字，不裁切！）
          const signBack = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.62, 0.14), woodDark);
          signBack.position.set(0, y0 + 2.86, 0.24); signBack.castShadow = true;
          const sgF = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.52), mkBannerTex("WORD CARD", "#f8f0dc", "#275a7d"));
          sgF.position.set(0, y0 + 2.86, 0.315);
          const sgB = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.52), mkBannerTex("SUBJECT", "#f8f0dc", "#275a7d"));
          sgB.position.set(0, y0 + 2.86, 0.165); sgB.rotation.y = Math.PI;
          grp.add(signBack, sgF, sgB);
          [-0.64, 0, 0.64].forEach((cx, i) => {
            const card = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.05), pMat(i === 1 ? "#eaf4fb" : "#fff8e8"));
            card.position.set(cx, y0 + 1.38, -0.02); card.rotation.x = -0.32; card.castShadow = true;
            card.add(sb.edge(new THREE.BoxGeometry(0.46, 0.56, 0.05), 25, 0.36));
            grp.add(card);
          });
          // 側掛小牌＋正面 3D 三角彩旗＋前方小木凳
          const arm = sb.bar(new THREE.Vector3(-1.14, y0 + 1.98, 0.46), new THREE.Vector3(-1.54, y0 + 1.98, 0.46), 0.06, woodDark);
          const miniS = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.40, 0.05), pMat("#f8f0dc"));
          miniS.position.set(-1.42, y0 + 1.72, 0.46); miniS.add(sb.edge(new THREE.BoxGeometry(0.32, 0.40, 0.05), 25, 0.36));
          const penCols = ["#e8866c", "#f2c852", "#6aaed0", "#7cc288", "#e8866c"];
          for (let i = 0; i < 5; i++) {
            const p = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 3), pMat(penCols[i]));
            p.rotation.z = Math.PI; p.scale.set(1, 1, 0.35);
            p.position.set(-0.84 + i * 0.42, y0 + 0.86, 0.57);
            grp.add(p);
          }
          const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 10), pMat("#b88a5a"));
          stoolTop.position.set(0.36, y0 + 0.42, 1.06); stoolTop.castShadow = true;
          [-0.14, 0.14].forEach((lx) => [-0.14, 0.14].forEach((lz) => {
            const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.42, 6), woodDark);
            lg.position.set(0.36 + lx * 0.8, y0 + 0.21, 1.06 + lz * 0.8); grp.add(lg);
          }));
          grp.add(arm, miniS, stoolTop);
          break;
        }
        case "bld_word_verb": {
          // 動詞烘焙屋（對照 Sheet#4 R1C2）：石板地台＋暖磚小屋＋赤陶瓦雙坡頂＋右側拱形火紅烤爐與高煙囪＋麵包籃＋側掛招牌
          const base = sb.baseSlab(3.45, 3.35, 0.24, { sideMat: pMat("#c4b6a4"), topMat: pMat("#e2d6c0") });
          const y0 = base.userData.topY;
          grp.add(base);
          const brickM = sb.brickMat("vb_brick", "#c88664", "#dca07e", "#a46444", 311);
          const roofM = sb.shingleMat("vb_roof", "#cc7450", "#df8a66", "#a85636", 22, 313);
          const bGeo = new THREE.BoxGeometry(2.04, 1.56, 2.08);
          const body = new THREE.Mesh(bGeo, sMat("#f0dec4", 0.18));
          body.position.set(-0.36, y0 + 0.78, -0.10); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.38); bE.position.copy(body.position);
          const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.50, 2.14), brickM);
          skirt.position.set(-0.36, y0 + 0.25, -0.10);
          const roof = sb.gableRoof(2.08, 2.14, 1.18, roofM, 0.22, sMat("#8c4e32"));
          roof.position.set(-0.36, y0 + 1.54, -0.10);
          // 拱形麵包展示窗＋木檯＋法棍麵包
          const dispWin = sb.win(0.82, 0.62, { frame: "#8a5e3c", glow: true, glowColor: "#ffe49e" });
          dispWin.position.set(-0.36, y0 + 0.88, 0.96);
          const sill = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.10, 0.32), pMat("#9c6e44"));
          sill.position.set(-0.36, y0 + 0.56, 1.06);
          const bread = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 5), pMat("#d69a52"));
          bread.scale.set(1.25, 0.65, 0.9); bread.position.set(-0.48, y0 + 0.68, 1.06);
          // 右側戶外紅磚圓頂烤爐＋暖光火焰＋高煙囪＋柴火槽
          const ovenBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.24, 1.38), brickM);
          ovenBody.position.set(1.02, y0 + 0.62, 0.08); ovenBody.castShadow = true;
          const ovenTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.38, 10, 1, false, 0, Math.PI), brickM);
          ovenTop.rotation.set(Math.PI / 2, Math.PI / 2, 0);
          ovenTop.position.set(1.02, y0 + 1.24, 0.08); ovenTop.castShadow = true;
          const fireArch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10, 1, false, 0, Math.PI), new THREE.MeshBasicMaterial({ color: "#ff9d3b" }));
          fireArch.rotation.set(Math.PI / 2, Math.PI / 2, 0);
          fireArch.position.set(1.02, y0 + 0.88, 0.78);
          fireArch.userData.isDistrictWindowGlow = true;
          const fireRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 6, 12, Math.PI), pMat("#8c5838"));
          fireRim.position.set(1.02, y0 + 0.88, 0.78);
          grp.add(fireRim);
          const woodNiche = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.12), sMat("#4f3828"));
          woodNiche.position.set(1.02, y0 + 0.24, 0.76);
          const chmGeo = new THREE.BoxGeometry(0.54, 2.02, 0.54);
          const chm = new THREE.Mesh(chmGeo, brickM);
          chm.position.set(0.82, y0 + 2.10, -0.34); chm.castShadow = true;
          const chmEdge = sb.edge(chmGeo, 25, 0.36); chmEdge.position.copy(chm.position);
          const chmCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.66), pMat("#c8beb0"));
          chmCap.position.set(0.82, y0 + 3.16, -0.34);
          // 門旁麵包籃＋側掛厚木 V 招牌＋360° 側後窗
          const bsk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.36, 9), sb.plankMat("vb_bsk", "#c89b62", "#deb47a", "#9e7242", false, 317));
          bsk.position.set(0.46, y0 + 0.18, 1.12); bsk.castShadow = true;
          [-0.08, 0.06, 0.14].forEach((ox, i) => {
            const bg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 4, 6), pMat("#dca054"));
            bg.position.set(0.46 + ox, y0 + 0.44 + (i % 2) * 0.04, 1.12); bg.rotation.z = (i - 1) * 0.22; grp.add(bg);
          });
          const brk = sb.bar(new THREE.Vector3(-1.38, y0 + 1.38, 0.46), new THREE.Vector3(-1.86, y0 + 1.38, 0.46), 0.06, pMat("#5c4a3e"));
          const sgFrame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.07), sMat("#6e4c2c"));
          sgFrame.position.set(-1.66, y0 + 1.06, 0.46);
          const sgF = makeLetterSign("V", "#fff2e6", "#b04824", 0.38, 0.38); sgF.position.set(-1.66, y0 + 1.06, 0.50);
          const sgB = makeLetterSign("V", "#fff2e6", "#b04824", 0.38, 0.38); sgB.position.set(-1.66, y0 + 1.06, 0.42); sgB.rotation.y = Math.PI;
          const backW = sb.win(0.46, 0.46, { frame: "#8a5e3c", glow: true }); backW.position.set(-0.36, y0 + 0.92, -1.16);
          const leftW = sb.win(0.44, 0.44, { frame: "#8a5e3c", glow: true }); leftW.position.set(-1.40, y0 + 0.92, -0.10); leftW.rotation.y = Math.PI / 2;
          const upW = sb.win(0.38, 0.38, { frame: "#8a5e3c", glow: true }); upW.position.set(-0.36, y0 + 1.98, 0.96);
          grp.add(body, bE, skirt, roof, dispWin, sill, bread, ovenBody, ovenTop, fireArch, woodNiche, chm, chmEdge, chmCap, bsk, brk, sgFrame, sgF, sgB, backW, leftW, upW, sb.bush(-1.26, y0, -0.96, 0.24));
          break;
        }
        case "bld_word_object": {
          // 受詞禮品屋（對照 Sheet#4 R1C3）：藍綠色瓦片屋頂＋屋頂超大奶油紅緞帶禮盒＋條紋雨棚櫥窗＋藍綠木門＋盆栽花槽
          const base = sb.baseSlab(3.45, 3.35, 0.24, { sideMat: pMat("#c8bfb0"), topMat: pMat("#e4dccb") });
          const y0 = base.userData.topY;
          grp.add(base);
          const tealRoof = sb.shingleMat("ob_teal", "#4f9b98", "#68b4b0", "#3a7b78", 22, 321);
          const stripeT = sb.tex("ob_stripe", "#4f9b98", "#64b0ac", "#3d7f7c", 323, (g) => {
            for (let i = 0; i < 6; i++) {
              g.fillStyle = i % 2 === 0 ? "#f7f0df" : "#4f9b98";
              g.fillRect((256 / 6) * i, 0, 256 / 6 + 1, 256);
            }
          }, { blotches: 6 });
          const bGeo = new THREE.BoxGeometry(2.14, 1.56, 2.04);
          const body = new THREE.Mesh(bGeo, sMat("#f4ead6", 0.16));
          body.position.set(0, y0 + 0.78, 0); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.38); bE.position.copy(body.position);
          const roof = sb.gableRoof(2.20, 2.10, 1.24, tealRoof, 0.22, sMat("#6e523a"));
          roof.position.set(0, y0 + 1.54, 0);
          // 屋頂招牌大禮盒＋紅十字緞帶＋蝴蝶結！
          const giftGeo = new THREE.BoxGeometry(0.88, 0.80, 0.88);
          const gift = new THREE.Mesh(giftGeo, pMat("#f8eed6", 0.14));
          gift.position.set(0, y0 + 2.74, 0); gift.castShadow = true;
          const gLid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.96), pMat("#fff5de", 0.12));
          gLid.position.set(0, y0 + 3.08, 0);
          const ribM = pMat("#d4665c", 0.12);
          const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.88, 0.18), ribM); r1.position.copy(gift.position);
          const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.98), ribM); r2.position.copy(gift.position);
          const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 6, 12), ribM);
          bowL.position.set(-0.18, y0 + 3.28, 0); bowL.rotation.set(0.3, 0, 0.45);
          const bowR = bowL.clone(); bowR.position.x = 0.18; bowR.rotation.z = -0.45;
          // 門窗、條紋雨棚與花盆
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.08), pMat("#4c8f8c"));
          door.position.set(-0.46, y0 + 0.46, 1.04);
          const shopW = sb.win(0.68, 0.68, { frame: "#7c6044", glow: true });
          shopW.position.set(0.46, y0 + 0.78, 1.04);
          const awn = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.48), sb.paperMat({ map: stripeT, normalScale: 0.48 }));
          awn.position.set(0.46, y0 + 1.24, 1.24); awn.rotation.x = 0.40; awn.castShadow = true;
          const bWin1 = sb.win(0.46, 0.50, { frame: "#7c6044", glow: true }); bWin1.position.set(-0.48, y0 + 0.86, -1.04);
          const bWin2 = bWin1.clone(); bWin2.position.x = 0.48;
          const lWin = sb.win(0.48, 0.52, { frame: "#7c6044", glow: true }); lWin.position.set(-1.09, y0 + 0.86, 0); lWin.rotation.y = Math.PI / 2;
          const rWin = lWin.clone(); rWin.position.x = 1.09;
          [[-1.24, 1.12], [1.24, 1.12], [1.28, -0.78]].forEach(([px, pz]) => {
            const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 8), pMat("#c87c5a"));
            pot.position.set(px, y0 + 0.12, pz);
            grp.add(pot, sb.bush(px, y0 + 0.22, pz, 0.16, "#628b46", "#e88a8c"));
          });
          const gEdge = sb.edge(giftGeo, 25, 0.36); gEdge.position.copy(gift.position);
          grp.add(body, bE, roof, gift, gEdge, gLid, r1, r2, bowL, bowR, door, shopW, awn, bWin1, bWin2, lWin, rWin);
          break;
        }
        case "bld_svo_cafe": {
          // 句型轉角咖啡館（對照 bld_svo_cafe.webp）：鵝卵石露台＋奶油平頂小屋＋L 型藍白條紋遮棚＋3 組戶外咖啡圓桌椅＋盆栽柏樹
          const base = sb.baseSlab(3.70, 3.65, 0.28, { sideMat: sb.soilMat("cf_s", "#b89670", "#cca982", "#94724e", 331), topMat: sb.brickMat("cf_cob", "#dad3c4", "#ece6d8", "#bcb4a4", 333) });
          const y0 = base.userData.topY;
          grp.add(base);
          const awnTex = sb.tex("cf_stripe", "#4e84a2", "#6298b6", "#3a6e8c", 335, (g) => {
            for (let i = 0; i < 8; i++) {
              g.fillStyle = i % 2 === 0 ? "#f7f0de" : "#4e84a2";
              g.fillRect((256 / 8) * i, 0, 256 / 8 + 1, 256);
            }
          }, { blotches: 8 });
          const awnM = sb.paperMat({ map: awnTex, normalScale: 0.48 });
          // 咖啡館本體（偏後左，讓出前右露台座位區）
          const bGeo = new THREE.BoxGeometry(1.94, 1.88, 1.90);
          const body = new THREE.Mesh(bGeo, sMat("#f2e6cb", 0.16));
          body.position.set(-0.34, y0 + 0.94, -0.34); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.36); bE.position.copy(body.position);
          // 女兒牆平頂屋簷
          const parapet = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.26, 2.10), pMat("#b8c8cc", 0.16));
          parapet.position.set(-0.34, y0 + 1.96, -0.34); parapet.castShadow = true;
          const roofRec = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 1.74), sMat("#e2d4b8"));
          roofRec.position.set(-0.34, y0 + 2.08, -0.34);
          // 咖啡館屋簷收邊線＋L 型雙面藍白條紋遮棚（含側邊三角形檔板，收整絕不穿出側／背牆！）
          const parapetTrim = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.07, 2.18), pMat("#dce2df", 0.14));
          parapetTrim.position.set(-0.34, y0 + 2.10, -0.34);
          grp.add(parapetTrim);
          // L 型雙面藍白條紋遮棚（加立體三角形側板，360° 都清晰辨識為咖啡棚，不再像細灰管！）
          const awnF = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.10, 0.72), awnM);
          awnF.position.set(-0.34, y0 + 1.48, 0.80); awnF.rotation.x = 0.56; awnF.castShadow = true;
          const awnR = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.10, 1.74), awnM);
          awnR.position.set(0.80, y0 + 1.48, -0.34); awnR.rotation.z = -0.56; awnR.castShadow = true;
          const cheekM = pMat("#467490", 0.16);
          const ckSh = new THREE.Shape(); ckSh.moveTo(0, 0); ckSh.lineTo(0.56, 0); ckSh.lineTo(0, 0.38); ckSh.closePath();
          const ckGeo = new THREE.ExtrudeGeometry(ckSh, { depth: 0.06, bevelEnabled: false });
          [-1.23, 0.50].forEach((cx) => {
            const c = new THREE.Mesh(ckGeo, cheekM);
            c.rotation.y = -Math.PI / 2; c.position.set(cx + 0.03, y0 + 1.28, 0.56);
            grp.add(c);
          });
          [-1.20, 0.48].forEach((cz) => {
            const c = new THREE.Mesh(ckGeo, cheekM);
            c.position.set(0.56, y0 + 1.28, cz);
            grp.add(c);
          });
          // 藍木玻璃門＋大片咖啡櫥窗（360° 都有窗）
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.06, 0.08), pMat("#5c98ad"));
          door.position.set(-0.56, y0 + 0.53, 0.62);
          const fWin = sb.win(0.66, 0.76, { frame: "#7a624a", glow: true, glowColor: "#ffe49e" }); fWin.position.set(0.18, y0 + 0.78, 0.62);
          const rWin = sb.win(0.96, 0.78, { frame: "#7a624a", glow: true, glowColor: "#ffe49e" }); rWin.position.set(0.64, y0 + 0.78, -0.34); rWin.rotation.y = Math.PI / 2;
          const bWin = sb.win(0.72, 0.66, { frame: "#7a624a", glow: true }); bWin.position.set(-0.34, y0 + 0.92, -1.30);
          const lWin = sb.win(0.72, 0.66, { frame: "#7a624a", glow: true }); lWin.position.set(-1.32, y0 + 0.92, -0.34); lWin.rotation.y = Math.PI / 2;
          // 3 組戶外咖啡小圓桌椅
          const mkTableSet = (tx, tz) => {
            const tg = new THREE.Group(); tg.position.set(tx, y0, tz);
            const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.42, 6), pMat("#6c523c"));
            ped.position.y = 0.21;
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 10), pMat("#f2e4c6"));
            top.position.y = 0.44; top.castShadow = true;
            [-0.36, 0.36].forEach((cx) => {
              const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.24, 7), pMat("#b88a5a"));
              ch.position.set(cx, 0.12, 0);
              const bk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.18), pMat("#9c6e42"));
              bk.position.set(cx + (cx > 0 ? 0.09 : -0.09), 0.30, 0);
              tg.add(ch, bk);
            });
            tg.add(ped, top); return tg;
          };
          grp.add(body, bE, parapet, roofRec, awnF, awnR, door, fWin, rWin, bWin, lWin, mkTableSet(-1.04, 1.24), mkTableSet(0.24, 1.22), mkTableSet(1.22, -0.22));
          // 轉角盆栽小柏樹
          [[1.24, 1.18], [-1.36, 0.72], [1.26, -1.24]].forEach(([px, pz]) => {
            const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 8), pMat("#c87c5a"));
            pot.position.set(px, y0 + 0.14, pz);
            const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 7), sMat("#689448"));
            cone.position.set(px, y0 + 0.56, pz); cone.castShadow = true;
            grp.add(pot, cone);
          });
          break;
        }
        case "bld_phrase_plaza": {
          // 雙語片語工坊（對照 Sheet#4 R1C4）：雙層木骨灰藍屋頂＋老虎窗＋左側突出木陽台＋右側條紋貨棚＋黑板立牌
          const base = sb.baseSlab(3.60, 3.45, 0.24, { sideMat: pMat("#c4bbb0"), topMat: pMat("#dfd7c6") });
          const y0 = base.userData.topY;
          grp.add(base);
          const slateB = sb.shingleMat("pp_slate", "#6c8094", "#8296aa", "#526476", 22, 341);
          const beamM = sMat("#7e5c3e", 0.20);
          const bGeo = new THREE.BoxGeometry(2.04, 2.18, 2.24);
          const body = new THREE.Mesh(bGeo, sMat("#f0e6d2", 0.16));
          body.position.set(0.08, y0 + 1.09, -0.10); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.38); bE.position.copy(body.position);
          const roof = sb.gableRoof(2.08, 2.28, 1.24, slateB, 0.20, beamM);
          roof.position.set(0.08, y0 + 2.16, -0.10);
          // 屋頂小老虎窗
          const dm = new THREE.Group(); dm.position.set(0.68, y0 + 2.66, -0.08);
          const db = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.52), sMat("#f0e6d2"));
          const dr = sb.gableRoof(0.52, 0.52, 0.30, slateB, 0.08); dr.rotation.y = Math.PI / 2; dr.position.y = 0.22;
          const dw = sb.win(0.26, 0.26, { frame: "#7e5c3e", glow: true }); dw.position.set(0.27, 0.02, 0); dw.rotation.y = Math.PI / 2;
          dm.add(db, dr, dw);
          // 木骨架飾條（四角＋腰樑＋斜撐）
          [[-0.92, -1.20], [1.08, -1.20], [-0.92, 1.00], [1.08, 1.00]].forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.18, 0.10), beamM);
            p.position.set(px, y0 + 1.09, pz); grp.add(p);
          });
          const midB = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.09, 2.30), beamM);
          midB.position.set(0.08, y0 + 1.18, -0.10);
          // 左側突出厚實木陽台（完整底板＋墨線＋斜撐托架＋陽台門窗）
          const balFloorGeo = new THREE.BoxGeometry(0.76, 0.14, 1.66);
          const balFloor = new THREE.Mesh(balFloorGeo, sb.plankMat("pp_bal", "#b88a5a", "#cea270", "#90663c", false, 343));
          balFloor.position.set(-1.18, y0 + 1.16, -0.08); balFloor.castShadow = true; balFloor.receiveShadow = true;
          const balFloorE = sb.edge(balFloorGeo, 25, 0.42); balFloorE.position.copy(balFloor.position);
          grp.add(balFloorE);
          const balRail = sb.fenceRow(1.58, 4, 0.48, "#8c6540");
          balRail.position.set(-1.50, y0 + 1.23, -0.08); balRail.rotation.y = Math.PI / 2;
          const balDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.46), pMat("#5c4430"));
          balDoor.position.set(-0.96, y0 + 1.60, -0.08);
          grp.add(balDoor);
          [-0.78, 0.62].forEach((pz) => {
            grp.add(sb.bar(new THREE.Vector3(-1.46, y0, pz), new THREE.Vector3(-1.46, y0 + 1.14, pz), 0.11, beamM));
            grp.add(sb.bar(new THREE.Vector3(-0.96, y0 + 0.78, pz), new THREE.Vector3(-1.46, y0 + 1.12, pz), 0.08, beamM));
          });
          // 正面都鐸斜木骨裝飾
          grp.add(
            sb.bar(new THREE.Vector3(-0.90, y0 + 1.22, 1.04), new THREE.Vector3(-0.46, y0 + 2.12, 1.04), 0.065, beamM, 0.05),
            sb.bar(new THREE.Vector3(1.04, y0 + 1.22, 1.04), new THREE.Vector3(0.60, y0 + 2.12, 1.04), 0.065, beamM, 0.05)
          );
          // 右側小雨棚＋木桶＋前方黑板 A 型立牌
          const rAwn = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 1.48), pMat("#507c98"));
          rAwn.position.set(1.36, y0 + 1.12, -0.12); rAwn.rotation.z = -0.38; rAwn.castShadow = true;
          const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.48, 10), sb.plankMat("pp_brl", "#b88754", "#cca070", "#8e6438", true, 345));
          brl.position.set(1.38, y0 + 0.24, 0.42);
          const aSign = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.06), pMat("#3a4448"));
          aSign.position.set(0.36, y0 + 0.28, 1.38); aSign.rotation.x = -0.18; aSign.castShadow = true;
          aSign.add(sb.edge(new THREE.BoxGeometry(0.42, 0.54, 0.06), 25, 0.5));
          // 門窗（360°）
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.08), pMat("#4c8276"));
          door.position.set(-0.28, y0 + 0.46, 1.04);
          const fw = sb.win(0.52, 0.48, { frame: "#7e5c3e", glow: true }); fw.position.set(0.48, y0 + 0.68, 1.04);
          const fuw = sb.win(0.62, 0.50, { frame: "#7e5c3e", glow: true }); fuw.position.set(0.08, y0 + 1.66, 1.04);
          const bw1 = fuw.clone(); bw1.position.set(0.08, y0 + 1.66, -1.24);
          const bw2 = fw.clone(); bw2.position.set(0.08, y0 + 0.68, -1.24);
          const rw = sb.win(0.56, 0.50, { frame: "#7e5c3e", glow: true }); rw.position.set(1.12, y0 + 1.66, -0.10); rw.rotation.y = Math.PI / 2;
          grp.add(body, bE, roof, dm, midB, balFloor, balRail, rAwn, brl, aSign, door, fw, fuw, bw1, bw2, rw, sb.bush(1.24, y0 + 0.20, -1.04, 0.24));
          break;
        }
        case "bld_trade_pier": {
          // 貿易木碼頭（對照 Sheet#4 R2C1）：清澈淺藍水體切面＋L 型木棧橋＋木樁與堆疊木箱酒桶＋側停三角白帆木船
          const wH = 0.34;
          const waterGeo = new THREE.BoxGeometry(4.05, wH, 3.85);
          const water = new THREE.Mesh(waterGeo, sb.waterMat("tp_aqua", "#7ac8d4", "#a8e4ee", "#56a4b8", 351));
          water.position.y = wH * 0.5; water.receiveShadow = true;
          const wE = sb.edge(waterGeo, 25, 0.34); wE.position.copy(water.position);
          grp.add(water, wE);
          const deckM = sb.plankMat("tp_deck", "#be9262", "#d2aa7a", "#966c42", false, 353);
          const woodDark = sMat("#735032", 0.22);
          // 主碼頭甲板（偏後左）＋延伸小棧橋
          const d1Geo = new THREE.BoxGeometry(2.60, 0.16, 1.54);
          const d1 = new THREE.Mesh(d1Geo, deckM);
          d1.position.set(-0.56, wH + 0.26, -0.82); d1.castShadow = true; d1.receiveShadow = true;
          const d1E = sb.edge(d1Geo, 25, 0.38); d1E.position.copy(d1.position);
          const d2Geo = new THREE.BoxGeometry(1.16, 0.16, 1.48);
          const d2 = new THREE.Mesh(d2Geo, deckM);
          d2.position.set(-0.56, wH + 0.26, 0.64); d2.castShadow = true; d2.receiveShadow = true;
          const d2E = sb.edge(d2Geo, 25, 0.38); d2E.position.copy(d2.position);
          grp.add(d1, d1E, d2, d2E);
          // 粗木樁（直入水面，帶白水花環）
          [[-1.74, -1.46], [0.62, -1.46], [-1.74, -0.14], [0.62, -0.14], [-1.02, 1.24], [-0.08, 1.24]].forEach(([px, pz]) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.96, 8), woodDark);
            p.position.set(px, wH + 0.18, pz); p.castShadow = true;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 5, 10), new THREE.MeshBasicMaterial({ color: "#e8fafc", transparent: true, opacity: 0.72 }));
            ring.rotation.x = Math.PI / 2; ring.position.set(px, wH + 0.02, pz);
            grp.add(p, ring);
          });
          // 堆疊木貨箱（X 型箱框紋理貼圖！）＋酒桶＋盤繩
          const crateTex = sb.tex("tp_crate_x", "#cca06a", "#e0b882", "#a67846", 355, (g) => {
            g.strokeStyle = "rgba(88,58,28,0.62)";
            g.lineWidth = 22;
            g.strokeRect(11, 11, 234, 234);
            g.lineWidth = 16;
            g.beginPath(); g.moveTo(16, 16); g.lineTo(240, 240); g.moveTo(240, 16); g.lineTo(16, 240); g.stroke();
            g.strokeStyle = "rgba(255,244,218,0.22)";
            g.lineWidth = 4;
            g.strokeRect(24, 24, 208, 208);
          }, { blotches: 10 });
          const crateM = sb.paperMat({ map: crateTex, normalScale: 0.58 });
          [[-1.00, 0.68, -0.96, 0.64], [-0.32, 0.68, -1.02, 0.56], [-0.66, 1.20, -0.99, 0.52], [-1.36, 0.58, -0.42, 0.44]].forEach(([cx, cy, cz, sz]) => {
            const cg = new THREE.BoxGeometry(sz, sz, sz);
            const c = new THREE.Mesh(cg, crateM);
            c.position.set(cx, wH + cy, cz); c.castShadow = true;
            c.add(sb.edge(cg, 25, 0.42)); grp.add(c);
          });
          const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.52, 10), sb.plankMat("tp_brl", "#a87846", "#c0925e", "#82582e", true, 357));
          brl.position.set(0.18, wH + 0.58, -0.96); brl.castShadow = true;
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 12), sMat("#d4b482"));
          coil.rotation.x = Math.PI / 2; coil.position.set(-0.70, wH + 0.38, 0.56);
          grp.add(brl, coil);
          // 停泊在開闊右側水域的 3/4 角度小帆船（帆面與橫桁精準同向對齊！）
          const boat = new THREE.Group();
          boat.position.set(1.26, wH + 0.14, 0.56); boat.rotation.y = -0.32;
          const hull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 1.48), sMat("#a86e44"));
          hull.castShadow = true;
          const deckIn = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 1.32), sMat("#c89b66"));
          deckIn.position.y = 0.16;
          const bow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.54, 4), sMat("#9c623a"));
          bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.scale.set(1.12, 1, 0.6); bow.position.set(0, 0.02, 0.96);
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 1.82, 7), woodDark);
          mast.position.set(0, 1.00, 0.08);
          const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.88, 6), woodDark);
          boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.54, -0.34);
          const sSh = new THREE.Shape();
          sSh.moveTo(0, 0); sSh.lineTo(0.84, 0.04); sSh.lineTo(0.02, 1.32); sSh.closePath();
          const sailGeo = new THREE.ExtrudeGeometry(sSh, { depth: 0.045, bevelEnabled: false });
          const sail = new THREE.Mesh(sailGeo, pMat("#f8eed6", 0.14));
          sail.rotation.y = Math.PI / 2; sail.position.set(-0.022, 0.54, 0.08); sail.castShadow = true;
          sail.add(sb.edge(sailGeo, 28, 0.42));
          const bFoam = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 5, 16), new THREE.MeshBasicMaterial({ color: "#eaf9fc", transparent: true, opacity: 0.78 }));
          bFoam.rotation.x = Math.PI / 2; bFoam.scale.set(0.72, 1.48, 1); bFoam.position.y = -0.10;
          boat.add(hull, deckIn, bow, mast, boom, sail, bFoam);
          grp.add(boat);
          break;
        }
        case "bld_lighthouse_post": {
          // 紅白海港燈塔郵局（對照 Sheet#4 R2C2）：紅白條紋漸縮圓塔＋弧形藍瓦郵局側屋＋門前紅色郵筒＋觀景護欄發光燈室
          const base = sb.baseSlab(3.45, 3.45, 0.24, { sideMat: pMat("#c8bfa8"), topMat: pMat("#e2d8c2") });
          const y0 = base.userData.topY;
          grp.add(base);
          const redM = pMat("#cc604c", 0.16), creamM = pMat("#f4ebd8", 0.14);
          const slateM = sb.shingleMat("lh_slate", "#667c8c", "#7c92a2", "#4e6270", 20, 361);
          // 5 段紅白條紋漸縮塔身
          const segs = [[0.72, 0.80, 0.64, redM], [0.64, 0.72, 0.62, creamM], [0.56, 0.64, 0.62, redM], [0.49, 0.56, 0.62, creamM], [0.44, 0.49, 0.52, redM]];
          let cy = y0;
          segs.forEach(([rt, rb, h, m]) => {
            const sg = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 16), m);
            sg.position.set(0.28, cy + h * 0.5, -0.22); sg.castShadow = true; sg.receiveShadow = true;
            grp.add(sg); cy += h;
          });
          // 觀景台＋欄杆＋發光暖黃燈室＋藍灰尖錐頂
          const gal = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.56, 0.14, 16), pMat("#5c6872"));
          gal.position.set(0.28, cy + 0.06, -0.22);
          const rail = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 6, 18), pMat("#48525c"));
          rail.rotation.x = Math.PI / 2; rail.position.set(0.28, cy + 0.34, -0.22);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.30, 5), pMat("#48525c"));
            rp.position.set(0.28 + Math.cos(a) * 0.62, cy + 0.20, -0.22 + Math.sin(a) * 0.62);
            grp.add(rp);
          }
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.62, 12), new THREE.MeshBasicMaterial({ color: "#ffe694" }));
          lamp.position.set(0.28, cy + 0.42, -0.22); lamp.userData.isDistrictWindowGlow = true;
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.72, 16), slateM);
          cap.position.set(0.28, cy + 1.06, -0.22); cap.castShadow = true;
          const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.38, 6), pMat("#d6a648"));
          fin.position.set(0.28, cy + 1.54, -0.22);
          grp.add(gal, rail, lamp, cap, fin);
          // 依偎在左前方的郵局小附屋＋藍瓦圓斜頂
          const pBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.06, 1.24), creamM);
          pBody.position.set(-0.56, y0 + 0.53, 0.26); pBody.castShadow = true;
          const pRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.42, 10, 1, false, 0, Math.PI * 1.15), slateM);
          pRoof.rotation.y = Math.PI * 0.72; pRoof.position.set(-0.36, y0 + 1.18, 0.16); pRoof.castShadow = true;
          const pDoor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.08), sMat("#8c623c"));
          pDoor.position.set(-0.56, y0 + 0.36, 0.90);
          const pWin = sb.win(0.32, 0.34, { frame: "#7a5e44", glow: true });
          pWin.position.set(-1.17, y0 + 0.62, 0.26); pWin.rotation.y = Math.PI / 2;
          // 門前亮眼小紅郵筒＋灌木
          const mb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.68, 0.28), pMat("#d65446"));
          mb.position.set(0.26, y0 + 0.34, 1.06); mb.castShadow = true;
          const mbTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10, 1, false, 0, Math.PI), pMat("#d65446"));
          mbTop.rotation.set(Math.PI / 2, Math.PI / 2, 0); mbTop.position.set(0.26, y0 + 0.68, 1.06);
          grp.add(pBody, pRoof, pDoor, pWin, mb, mbTop, sb.bush(1.06, y0, 0.42, 0.28), sb.bush(-1.08, y0, -0.58, 0.26));
          break;
        }
        case "bld_harbor_clock": {
          // 港灣石塔鐘樓（對照 Sheet#4 R2C3）：四角砌石隅石暖白高塔＋雙拱木門＋四面金框鐘盤＋藍灰圓頂＋小花槽
          const base = sb.baseSlab(3.25, 3.25, 0.24, { sideMat: pMat("#c4bbb0"), topMat: pMat("#e2d8c4") });
          const y0 = base.userData.topY;
          grp.add(base);
          const wallM = sMat("#efe6d2", 0.18);
          const quoinM = sb.brickMat("hc_quoin", "#c8c2b6", "#dcd6ca", "#a8a296", 371);
          const slateDomeM = sb.shingleMat("hc_dome", "#6c8294", "#849ab0", "#526678", 18, 373);
          const b1Geo = new THREE.BoxGeometry(1.78, 2.02, 1.78);
          const b1 = new THREE.Mesh(b1Geo, wallM); b1.position.y = y0 + 1.01; b1.castShadow = true;
          const b1E = sb.edge(b1Geo, 25, 0.38); b1E.position.copy(b1.position);
          [[-0.86, -0.86], [0.86, -0.86], [-0.86, 0.86], [0.86, 0.86]].forEach(([qx, qz]) => {
            const q = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.06, 0.24), quoinM);
            q.position.set(qx, y0 + 1.03, qz); grp.add(q);
          });
          const belt = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 1.94), pMat("#c8c0b2"));
          belt.position.y = y0 + 2.06;
          const b2Geo = new THREE.BoxGeometry(1.56, 1.74, 1.56);
          const b2 = new THREE.Mesh(b2Geo, wallM); b2.position.y = y0 + 2.98; b2.castShadow = true;
          const b2E = sb.edge(b2Geo, 25, 0.38); b2E.position.copy(b2.position);
          const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.20, 1.86), pMat("#c8c0b2"));
          cornice.position.y = y0 + 3.92;
          // 藍灰弧形四角圓頂＋分瓣肋線＋銅尖頂
          const dome = new THREE.Mesh(new THREE.SphereGeometry(1.06, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), slateDomeM);
          dome.scale.set(1.04, 1.08, 1.04); dome.position.y = y0 + 3.98; dome.castShadow = true;
          for (let i = 0; i < 4; i++) {
            const rib = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.036, 5, 16, Math.PI), pMat("#485866"));
            rib.rotation.y = (i * Math.PI) / 4; rib.scale.set(1.04, 1.08, 1.04); rib.position.y = y0 + 3.98;
            grp.add(rib);
          }
          const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.54, 6), pMat("#c89e48"));
          fin.position.y = y0 + 5.26;
          // 四面鐘盤＋門窗＋基座小花槽
          [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry) => {
            const d = sb.clockDial(0.46, "#cfa24c");
            d.position.set(Math.sin(ry) * 0.80, y0 + 3.04, Math.cos(ry) * 0.80); d.rotation.y = ry;
            grp.add(d);
            if (ry !== 0) {
              const lw = sb.win(0.28, 0.50, { frame: "#7a6450", glow: true });
              lw.position.set(Math.sin(ry) * 0.90, y0 + 1.08, Math.cos(ry) * 0.90); lw.rotation.y = ry;
              grp.add(lw);
            }
          });
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.84, 0.08), sMat("#8c623c"));
          door.position.set(0, y0 + 0.42, 0.90);
          grp.add(b1, b1E, belt, b2, b2E, cornice, dome, fin, door, sb.bush(1.04, y0, 0.62, 0.20), sb.bush(-1.04, y0, 0.62, 0.20));
          break;
        }
        case "bld_harbor_forge": {
          // 船錨石造鐵匠鋪（對照 Sheet#4 R2C4）：深灰石牆炭黑瓦頂＋門上鐵錨徽章＋右側大型拱形火爐與高煙囪＋鐵砧＋掛牌
          const base = sb.baseSlab(3.60, 3.45, 0.24, { sideMat: pMat("#b8b2a8"), topMat: pMat("#d6d0c4") });
          const y0 = base.userData.topY;
          grp.add(base);
          const stoneM = sb.brickMat("hf_stone", "#9e9890", "#b8b2aa", "#7c766e", 381);
          const roofM = sb.shingleMat("hf_slate", "#5c5a5c", "#747276", "#444246", 20, 383);
          const bGeo = new THREE.BoxGeometry(2.14, 1.62, 2.12);
          const body = new THREE.Mesh(bGeo, stoneM);
          body.position.set(-0.34, y0 + 0.81, -0.06); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.42); bE.position.copy(body.position);
          const roof = sb.gableRoof(2.20, 2.18, 1.24, roofM, 0.20, pMat("#48464a"));
          roof.position.set(-0.34, y0 + 1.60, -0.06);
          // 拱形大木門＋門上鐵錨徽章（明顯浮凸於門楣上方）
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.96, 0.08), sb.plankMat("hf_door", "#8a603a", "#a2764e", "#684426", true, 385));
          door.position.set(-0.34, y0 + 0.48, 1.02);
          const anchorM = pMat("#da9442", 0.14);
          const aStem = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.48, 0.08), anchorM); aStem.position.set(-0.34, y0 + 1.38, 1.12);
          const aCross = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.075, 0.08), anchorM); aCross.position.set(-0.34, y0 + 1.50, 1.12);
          const aFluke = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 5, 10, Math.PI), anchorM);
          aFluke.rotation.z = Math.PI; aFluke.position.set(-0.34, y0 + 1.28, 1.12);
          // 右側磚石鍛爐拱洞＋高石煙囪＋石拱框＋熊熊火光
          const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.18, 1.38), stoneM);
          hearth.position.set(1.06, y0 + 0.59, 0.08); hearth.castShadow = true;
          const fire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 10, 1, false, 0, Math.PI), new THREE.MeshBasicMaterial({ color: "#ff9836" }));
          fire.rotation.set(Math.PI / 2, Math.PI / 2, 0); fire.position.set(1.06, y0 + 0.56, 0.78); fire.userData.isDistrictWindowGlow = true;
          const fRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 6, 12, Math.PI), pMat("#686460"));
          fRim.position.set(1.06, y0 + 0.56, 0.78);
          grp.add(fRim);
          const chmGeo = new THREE.BoxGeometry(0.58, 2.38, 0.58);
          const chm = new THREE.Mesh(chmGeo, stoneM);
          chm.position.set(1.12, y0 + 1.72, -0.32); chm.castShadow = true;
          const chmEdge = sb.edge(chmGeo, 25, 0.40); chmEdge.position.copy(chm.position);
          const chmCap = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.16, 0.70), pMat("#7c766e"));
          chmCap.position.set(1.12, y0 + 2.94, -0.32);
          // 舊化鋼鐵灰鐵砧＋暖木樹墩底座（前移脫離牆面陰影）＋側掛鐵錨招牌＋後側暖窗
          const aBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.34, 9), sMat("#946c44"));
          aBase.position.set(0.54, y0 + 0.17, 1.24); aBase.castShadow = true;
          const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.22), pMat("#6a737a"));
          anvil.position.set(0.54, y0 + 0.42, 1.24); anvil.castShadow = true;
          const aHorn = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 6), pMat("#7c868e"));
          aHorn.rotation.z = -Math.PI / 2; aHorn.position.set(0.84, y0 + 0.43, 1.24);
          grp.add(aHorn);
          const brk = sb.bar(new THREE.Vector3(-1.42, y0 + 1.38, 0.44), new THREE.Vector3(-1.86, y0 + 1.38, 0.44), 0.06, pMat("#42464a"));
          const sgF = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.06), sMat("#735032")); sgF.position.set(-1.66, y0 + 1.06, 0.44);
          sgF.add(sb.edge(new THREE.BoxGeometry(0.44, 0.46, 0.06), 25, 0.46));
          const bw = sb.win(0.46, 0.46, { frame: "#5c4e42", glow: true, glowColor: "#ffb860" }); bw.position.set(-0.34, y0 + 0.90, -1.14);
          const lw = bw.clone(); lw.position.set(-1.43, y0 + 0.90, -0.06); lw.rotation.y = Math.PI / 2;
          grp.add(body, bE, roof, door, aStem, aCross, aFluke, hearth, fire, chm, chmEdge, chmCap, anvil, aBase, brk, sgF, bw, lw);
          break;
        }
        case "bld_harbor_lib": {
          // 藍綠十字圖書館（對照 Sheet#4 R3C1）：十字對稱藍綠瓦頂＋中央方型鐘亭燈籠塔＋高挑拱窗＋前側雙石階＋玫瑰圓窗
          const base = sb.baseSlab(3.60, 3.60, 0.24, { sideMat: pMat("#c8bfb2"), topMat: pMat("#e4dccb") });
          const y0 = base.userData.topY;
          grp.add(base);
          const tealM = sb.shingleMat("hl_teal", "#4f9b98", "#68b4b0", "#3a7b78", 22, 391);
          const wallM = sMat("#f4ead6", 0.16);
          const trimM = pMat("#7c6044", 0.18);
          // 十字主殿（東西＋南北雙交叉量體）
          const h1 = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.66, 1.68), wallM);
          h1.position.y = y0 + 0.83; h1.castShadow = true; h1.receiveShadow = true;
          const h2 = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.66, 2.58), wallM);
          h2.position.y = y0 + 0.83; h2.castShadow = true; h2.receiveShadow = true;
          const r1 = sb.gableRoof(1.74, 2.64, 1.06, tealM, 0.16, trimM); r1.position.y = y0 + 1.64;
          const r2 = sb.gableRoof(1.74, 2.64, 1.06, tealM, 0.16, trimM); r2.rotation.y = Math.PI / 2; r2.position.y = y0 + 1.64;
          // 中央方型小鐘亭＋藍綠尖帽＋金球頂飾
          const cupBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.76), wallM);
          cupBase.position.y = y0 + 2.68; cupBase.castShadow = true;
          const cupRoof = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.68, 4), tealM);
          cupRoof.rotation.y = Math.PI / 4; cupRoof.position.y = y0 + 3.36; cupRoof.castShadow = true;
          const fin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), pMat("#d9ab48"));
          fin.position.y = y0 + 3.74;
          // 四面高挑暖窗＋大門＋雙石階
          [[0, 1.30, 0], [0, -1.30, Math.PI], [1.30, 0, Math.PI / 2], [-1.30, 0, -Math.PI / 2]].forEach(([wx, wz, ry], idx) => {
            if (idx === 0) {
              const d = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.90, 0.08), pMat("#4c8276"));
              d.position.set(0, y0 + 0.45, 1.30);
              const stp = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.36), pMat("#d8d0c0"));
              stp.position.set(0, y0 + 0.08, 1.48);
              const rw = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14), pMat("#ffdf94"));
              rw.rotation.x = Math.PI / 2; rw.position.set(0, y0 + 2.02, 1.34); rw.userData.isDistrictWindowGlow = true;
              grp.add(d, stp, rw);
            } else {
              const w = sb.win(0.54, 0.94, { frame: "#7c6044", glow: true });
              w.position.set(wx, y0 + 0.88, wz); w.rotation.y = ry; grp.add(w);
            }
          });
          [-0.98, 0.98].forEach((ox) => [-0.86, 0.86].forEach((oz) => {
            const w = sb.win(0.32, 0.78, { frame: "#7c6044", glow: true });
            w.position.set(ox, y0 + 0.84, oz);
            if (Math.abs(oz) < 0.9) w.rotation.y = oz > 0 ? 0 : Math.PI;
            grp.add(w);
          }));
          grp.add(h1, h2, r1, r2, cupBase, cupRoof, fin, sb.bush(-1.12, y0, 1.12, 0.22), sb.bush(1.12, y0, 1.12, 0.22));
          break;
        }
        case "bld_harbor_bank": {
          // 海事穹頂銀行（對照 Sheet#4 R3C2）：古典象牙神殿＋4 根愛奧尼柱＋三角山牆＋圓形鼓座窗廊＋燦爛肋條黃金穹頂
          const base = sb.baseSlab(3.65, 3.65, 0.24, { sideMat: pMat("#c4bbb0"), topMat: pMat("#e4dccb") });
          const y0 = base.userData.topY;
          grp.add(base);
          const ivoryM = sMat("#f4ead6", 0.14), goldM = pMat("#d6a648", 0.12), darkGoldM = pMat("#b0822a", 0.15);
          const pod1 = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.18, 2.84), pMat("#dfd7c6"));
          pod1.position.y = y0 + 0.09; pod1.receiveShadow = true;
          const pod2 = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.18, 2.64), ivoryM);
          pod2.position.y = y0 + 0.26; pod2.castShadow = true;
          const bGeo = new THREE.BoxGeometry(2.38, 1.38, 1.88);
          const body = new THREE.Mesh(bGeo, ivoryM);
          body.position.set(0, y0 + 0.35 + 0.69, -0.28); body.castShadow = true;
          const bE = sb.edge(bGeo, 25, 0.36); bE.position.copy(body.position);
          // 前廊 4 根柱＋側面壁柱
          [-0.96, -0.32, 0.32, 0.96].forEach((cx) => {
            const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 1.34, 10), ivoryM);
            c.position.set(cx, y0 + 0.35 + 0.67, 1.02); c.castShadow = true;
            const ct = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.28), pMat("#dfd4bc"));
            ct.position.set(cx, y0 + 1.68, 1.02); grp.add(c, ct);
          });
          // 簷口＋三角山牆＋上方圓形採光鼓座＋肋條金穹頂
          const entab = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.22, 2.72), ivoryM);
          entab.position.set(0, y0 + 1.84, -0.02); entab.castShadow = true;
          const roof = sb.gableRoof(2.58, 2.64, 0.72, ivoryM, 0.08, darkGoldM);
          roof.position.set(0, y0 + 1.94, -0.02);
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.02, 0.56, 18), ivoryM);
          drum.position.set(0, y0 + 2.48, -0.18); drum.castShadow = true;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const dw = sb.win(0.24, 0.30, { frame: "#b08e54", glow: true });
            dw.position.set(Math.sin(a) * 0.98, y0 + 2.48, -0.18 + Math.cos(a) * 0.98);
            dw.rotation.y = a; grp.add(dw);
          }
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.94, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), goldM);
          dome.position.set(0, y0 + 2.76, -0.18); dome.castShadow = true;
          for (let i = 0; i < 4; i++) {
            const dRib = new THREE.Mesh(new THREE.TorusGeometry(0.948, 0.026, 5, 20, Math.PI), darkGoldM);
            dRib.rotation.y = (i * Math.PI) / 4; dRib.position.set(0, y0 + 2.76, -0.18);
            grp.add(dRib);
          }
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.08, 12), darkGoldM);
          collar.position.set(0, y0 + 3.66, -0.18);
          grp.add(collar);
          const lant = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.28, 10), ivoryM);
          lant.position.set(0, y0 + 3.78, -0.18);
          const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), goldM);
          finial.position.set(0, y0 + 4.00, -0.18);
          // 門窗（360°）
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.08), sMat("#8c623c"));
          door.position.set(0, y0 + 0.79, 0.68);
          [-0.56, 0.56].forEach((wx) => {
            const bw = sb.win(0.32, 0.52, { frame: "#a88d5c", glow: true }); bw.position.set(wx, y0 + 1.06, -1.24); grp.add(bw);
          });
          [-0.78, -0.28, 0.22].forEach((wz) => {
            const swR = sb.win(0.28, 0.48, { frame: "#a88d5c", glow: true }); swR.position.set(1.20, y0 + 1.06, wz); swR.rotation.y = Math.PI / 2;
            const swL = swR.clone(); swL.position.x = -1.20; grp.add(swR, swL);
          });
          grp.add(pod1, pod2, body, bE, entab, roof, drum, dome, lant, finial, door);
          break;
        }
        case "bld_grand_harbor": {
          // 👑 國際語文大港（對照 bld_grand_harbor.webp 精修）：
          // 清透海域切面基座＋礁岩草頂小島＋紅磚石座燈塔＋兩側守塔小屋＋木階梯與棧橋碼頭＋兩艘白帆木船
          const INK = "#5a3e20";
          const mkEdge = (geo, thr = 26, op = 0.40) => new THREE.LineSegments(
            new THREE.EdgesGeometry(geo, thr),
            new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: op })
          );
          const mkTex = (baseHex, hiHex, loHex, seed = 19, extra = null) => {
            const cv = document.createElement("canvas");
            cv.width = 256; cv.height = 256;
            const g = cv.getContext("2d");
            const gr = g.createLinearGradient(0, 0, 0, 256);
            gr.addColorStop(0, hiHex); gr.addColorStop(0.55, baseHex); gr.addColorStop(1, loHex);
            g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
            let s = seed;
            const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
            for (let i = 0; i < 80; i++) {
              g.fillStyle = i % 2 === 0 ? "rgba(255,250,235,0.10)" : "rgba(74,54,34,0.08)";
              g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 8 + rnd() * 26, 0, Math.PI * 2); g.fill();
            }
            if (extra) extra(g, rnd);
            const tex = new THREE.CanvasTexture(cv);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
          };

          const seaTex = mkTex("#a8dce0", "#d4f2f4", "#7ebac0", 101, (g, rnd) => {
            g.strokeStyle = "rgba(255,255,255,0.52)"; g.lineWidth = 3;
            for (let i = 0; i < 22; i++) {
              const wy = 16 + rnd() * 224, wx = rnd() * 190;
              g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + 24 + rnd() * 34, wy); g.stroke();
            }
          });
          const dockPlankTex = mkTex("#ba8c5e", "#cca173", "#9b6f44", 151, (g) => {
            g.strokeStyle = "rgba(86,54,28,0.34)"; g.lineWidth = 3;
            for (let y = 26; y < 256; y += 30) {
              g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
            }
          });
          const brickTex = mkTex("#c77858", "#d99274", "#ab5d40", 113, (g, rnd) => {
            g.strokeStyle = "rgba(90,54,32,0.22)"; g.lineWidth = 2;
            for (let row = 0; row < 12; row++) {
              const y = row * 22;
              g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
              const off = (row % 2) * 20;
              for (let x = off; x < 256; x += 40) {
                g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 22); g.stroke();
              }
            }
          });
          const ashlarTex = mkTex("#b9b1a5", "#cfc8bc", "#9c9488", 127, (g) => {
            g.strokeStyle = "rgba(74,56,38,0.24)"; g.lineWidth = 2.5;
            for (let row = 0; row < 6; row++) {
              const y = row * 44;
              g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
              const off = (row % 2) * 26;
              for (let x = off; x < 256; x += 52) {
                g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 44); g.stroke();
              }
            }
          });
          const roofTex = mkTex("#64767e", "#7d9098", "#4e5f66", 139, (g) => {
            g.strokeStyle = "rgba(38,48,54,0.28)"; g.lineWidth = 2;
            for (let y = 18; y < 256; y += 22) {
              g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
            }
          });

          const seaMat = new THREE.MeshLambertMaterial({ map: seaTex, transparent: true, opacity: 0.88 });
          const dockMat = sb.paperMat({ map: dockPlankTex, normalScale: 0.56 });
          const brickMat = sb.paperMat({ map: brickTex, normalScale: 0.60 });
          const stoneBaseMat = sb.paperMat({ map: ashlarTex, normalScale: 0.58 });
          const roofMat = sb.paperMat({ map: roofTex, normalScale: 0.66 });
          const cliffMat = sMat("#b9a184", 0.24);
          const grassMat = sMat("#a2b86d", 0.24);
          const creamWallMat = sMat("#efe6d4", 0.18);
          const woodMat = sMat("#b38458", 0.22);
          const woodDarkMat = sMat("#7d5837", 0.24);
          const bronzeTrimMat = pMat("#6c5c4a", 0.18);
          const stoneBalustradeMat = pMat("#cfc5b2", 0.16);
          const sailMat = pMat("#fcf7ea", 0.14);

          // 1) 清透淺水青海洋切面底座
          const SEA_H = 0.28;
          const seaGeo = new THREE.BoxGeometry(4.20, SEA_H, 4.02);
          const seaMesh = new THREE.Mesh(seaGeo, seaMat);
          seaMesh.position.set(0, SEA_H * 0.5, 0);
          seaMesh.receiveShadow = true;
          const seaEdge = mkEdge(seaGeo, 25, 0.34); seaEdge.position.copy(seaMesh.position);
          grp.add(seaMesh, seaEdge);

          // 前左海面 3 顆大小錯落礁石＋白浪花邊
          [[-1.46, 0.82, 0.24], [-1.06, 1.18, 0.16], [-1.62, 0.14, 0.19]].forEach(([rx, rz, rr]) => {
            const rg = new THREE.DodecahedronGeometry(rr, 0);
            const rm = new THREE.Mesh(rg, sMat("#bfb8ab", 0.24));
            rm.scale.set(1.25, 0.56, 1.05); rm.position.set(rx, SEA_H + 0.04, rz);
            const re = mkEdge(rg, 36, 0.32); re.position.copy(rm.position); re.scale.copy(rm.scale);
            const foamR = new THREE.Mesh(
              new THREE.RingGeometry(rr * 1.10, rr * 1.38, 12),
              new THREE.MeshBasicMaterial({ color: "#f2fcfd", transparent: true, opacity: 0.65, side: THREE.DoubleSide })
            );
            foamR.rotation.x = -Math.PI / 2; foamR.position.set(rx, SEA_H + 0.01, rz);
            grp.add(rm, re, foamR);
          });

          // 2) 中央偏後礁岩草頂小島（清楚讓出前右木階梯凹槽！）
          const ISLAND_Y = 0.90;
          const rockPal = ["#c8b396", "#bba486", "#ad9678", "#d2c0a5"];
          const cliffGeo = new THREE.CylinderGeometry(1.36, 1.50, ISLAND_Y - SEA_H + 0.08, 10);
          const cliff = new THREE.Mesh(cliffGeo, sMat("#b8a184", 0.24));
          cliff.scale.set(1.10, 1, 0.84);
          cliff.position.set(-0.14, SEA_H + (ISLAND_Y - SEA_H) * 0.5, -0.44);
          cliff.castShadow = true; cliff.receiveShadow = true;

          // 外圈 14 塊立體切面海岸懸崖岩塊（前右 0.16..1.05 rad 明確留出寬敞階梯通道！）
          const cragRing = 14;
          for (let i = 0; i < cragRing; i++) {
            const a = (i / cragRing) * Math.PI * 2;
            if (a > 0.16 && a < 1.05) continue;
            const rx = -0.14 + Math.sin(a) * (1.42 + (i % 3) * 0.12);
            const rz = -0.44 + Math.cos(a) * (1.02 + (i % 2) * 0.10);
            const ch = (ISLAND_Y - SEA_H) * (0.94 + (i % 3) * 0.12);
            const cw = 0.42 + (i % 2) * 0.10;
            const cg = new THREE.DodecahedronGeometry(1, 0);
            const cm = new THREE.Mesh(cg, sMat(rockPal[i % rockPal.length], 0.26));
            cm.scale.set(cw * 1.12, ch * 0.60, cw * 0.92);
            cm.position.set(rx, SEA_H + ch * 0.40, rz);
            cm.rotation.set((i % 3) * 0.18, a + i * 0.5, (i % 2 ? 1 : -1) * 0.12);
            cm.castShadow = true; cm.receiveShadow = true;
            const ce = mkEdge(cg, 34, 0.34);
            ce.scale.copy(cm.scale); ce.position.copy(cm.position); ce.rotation.copy(cm.rotation);
            grp.add(cm, ce);
          }

          const turfGeo = new THREE.CylinderGeometry(1.40, 1.44, 0.15, 10);
          const islandTurf = new THREE.Mesh(turfGeo, grassMat);
          islandTurf.scale.set(1.10, 1, 0.86);
          islandTurf.position.set(-0.14, ISLAND_Y + 0.04, -0.44);
          islandTurf.receiveShadow = true;
          const turfEdge = mkEdge(turfGeo, 26, 0.32);
          turfEdge.scale.copy(islandTurf.scale); turfEdge.position.copy(islandTurf.position);
          grp.add(cliff, islandTurf, turfEdge);

          const shoreFoam = new THREE.Mesh(
            new THREE.RingGeometry(1.56, 1.72, 20),
            new THREE.MeshBasicMaterial({ color: "#f4fcfd", transparent: true, opacity: 0.48, side: THREE.DoubleSide })
          );
          shoreFoam.scale.set(1.06, 0.82, 1);
          shoreFoam.rotation.x = -Math.PI / 2;
          shoreFoam.position.set(-0.14, SEA_H + 0.012, -0.44);
          grp.add(shoreFoam);
          [[-1.22, -0.15], [-0.88, 0.28], [1.02, -0.12], [0.85, -0.88], [-0.68, -1.06]].forEach(([gx, gz], i) => {
            const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), sMat(i % 2 === 0 ? "#85ab57" : "#6c9248", 0.26));
            tuft.scale.set(1.25, 0.62, 1.1);
            tuft.position.set(gx, ISLAND_Y + 0.14, gz);
            grp.add(tuft);
          });

          // 3) 紅磚石座主燈塔（島中央）
          const twGrp = new THREE.Group();
          twGrp.position.set(-0.12, ISLAND_Y + 0.10, -0.46);

          const baseGeo = new THREE.CylinderGeometry(0.64, 0.70, 0.74, 14);
          const twBase = new THREE.Mesh(baseGeo, stoneBaseMat);
          twBase.position.y = 0.37; twBase.castShadow = true; twBase.receiveShadow = true;
          const baseRim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.66, 0.08, 14), stoneBaseMat);
          baseRim.position.y = 0.74;
          // 拱形木門＋暖褐門框（明確浮出石座表面！）
          const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.09), pMat("#6c4e32"));
          dFrame.position.set(0.08, 0.22, 0.67);
          const dFrameTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 10), pMat("#6c4e32"));
          dFrameTop.rotation.x = Math.PI / 2; dFrameTop.position.set(0.08, 0.44, 0.67);
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.39, 0.095), woodDarkMat);
          door.position.set(0.08, 0.20, 0.69);
          const doorTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.095, 10), woodDarkMat);
          doorTop.rotation.x = Math.PI / 2; doorTop.position.set(0.08, 0.39, 0.69);

          // 漸縮紅磚塔身
          const shaftBotR = 0.60, shaftTopR = 0.44, shaftH = 1.78, shaftY0 = 0.74;
          const shaftGeo = new THREE.CylinderGeometry(shaftTopR, shaftBotR, shaftH, 14);
          const shaft = new THREE.Mesh(shaftGeo, brickMat);
          shaft.position.y = shaftY0 + shaftH * 0.5; shaft.castShadow = true; shaft.receiveShadow = true;
          const shaftEdge = mkEdge(shaftGeo, 35, 0.30); shaftEdge.position.copy(shaft.position);
          // 塔身兩扇精緻拱窗（精準貼合圓錐表面斜度＋暖金窗格！）
          [{ wy: 1.24, ang: 0.12 }, { wy: 1.94, ang: -0.06 }].forEach(({ wy, ang }) => {
            const t = (wy - shaftY0) / shaftH;
            const rHere = shaftBotR + (shaftTopR - shaftBotR) * t;
            const wGrp = new THREE.Group();
            wGrp.position.set(Math.sin(ang) * (rHere + 0.03), wy, Math.cos(ang) * (rHere + 0.03));
            wGrp.rotation.set(-Math.atan2(shaftBotR - shaftTopR, shaftH), ang, 0);
            const wf = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.26, 0.06), pMat("#dfd2be"));
            const wft = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06, 10), pMat("#dfd2be"));
            wft.rotation.x = Math.PI / 2; wft.position.y = 0.13;
            const wg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.20, 0.07), new THREE.MeshBasicMaterial({ color: "#4d3e30" }));
            const wgt = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 8), wg.material);
            wgt.rotation.x = Math.PI / 2; wgt.position.y = 0.10;
            wGrp.add(wf, wft, wg, wgt);
            twGrp.add(wGrp);
          });

          // 陽台托架＋淡暖灰石護欄（消除死黑鐵條！）
          const galY = shaftY0 + shaftH;
          const galDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.48, 0.18, 14), stoneBalustradeMat);
          galDeck.position.y = galY + 0.06; galDeck.castShadow = true;
          const railRing = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.032, 6, 16), stoneBalustradeMat);
          railRing.rotation.x = Math.PI / 2; railRing.position.y = galY + 0.28;
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.19, 6), stoneBalustradeMat);
            post.position.set(Math.cos(a) * 0.60, galY + 0.19, Math.sin(a) * 0.60);
            twGrp.add(post);
          }

          // 發光金黃燈室＋暖褐古銅窗框
          const lanY = galY + 0.15;
          const lantern = new THREE.Mesh(
            new THREE.CylinderGeometry(0.36, 0.36, 0.50, 12),
            new THREE.MeshBasicMaterial({ color: "#ffea98" })
          );
          lantern.position.y = lanY + 0.25;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const mull = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.52, 0.034), bronzeTrimMat);
            mull.position.set(Math.cos(a) * 0.37, lanY + 0.25, Math.sin(a) * 0.37);
            twGrp.add(mull);
          }

          // 藍灰頁岩圓錐塔頂＋柔金小頂珠
          const capGeo = new THREE.ConeGeometry(0.52, 0.60, 14);
          const cap = new THREE.Mesh(capGeo, roofMat);
          cap.position.y = lanY + 0.50 + 0.26; cap.castShadow = true;
          const capEdge = mkEdge(capGeo, 30, 0.36); capEdge.position.copy(cap.position);
          const finial = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), pMat("#d6b262"));
          finial.position.y = lanY + 1.07;
          twGrp.add(twBase, baseRim, dFrame, dFrameTop, door, doorTop, shaft, shaftEdge, galDeck, railRing, lantern, cap, capEdge, finial);
          grp.add(twGrp);

          // 4) 兩側守塔小屋（忠實對照 bld_grand_harbor.webp！）
          const mkCottage = (cx, cz, rotY, sc = 1.0) => {
            const c = new THREE.Group();
            c.position.set(cx, ISLAND_Y + 0.10, cz);
            c.rotation.y = rotY;
            c.scale.setScalar(sc);
            const wGeo = new THREE.BoxGeometry(0.88, 0.66, 0.72);
            const body = new THREE.Mesh(wGeo, creamWallMat);
            body.position.y = 0.33; body.castShadow = true; body.receiveShadow = true;
            const bEdge = mkEdge(wGeo, 25, 0.40); bEdge.position.copy(body.position);
            const rSh = new THREE.Shape();
            rSh.moveTo(-0.54, 0); rSh.lineTo(0.54, 0); rSh.lineTo(0, 0.50); rSh.closePath();
            const rGeo = new THREE.ExtrudeGeometry(rSh, { depth: 0.90, bevelEnabled: false });
            const roof = new THREE.Mesh(rGeo, roofMat);
            roof.position.set(0, 0.64, -0.45); roof.castShadow = true;
            const rEdge = mkEdge(rGeo, 28, 0.42); rEdge.position.copy(roof.position);
            const cDoorF = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.06), pMat("#8a6845"));
            cDoorF.position.set(-0.08, 0.17, 0.37);
            const cDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.30, 0.07), woodDarkMat);
            cDoor.position.set(-0.08, 0.15, 0.38);
            const cWinF = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.06), pMat("#fdf7ec"));
            cWinF.position.set(0.23, 0.36, 0.37);
            const cWin = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.07), pMat("#6c5c4a"));
            cWin.position.set(0.23, 0.36, 0.38);
            const cCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.024, 0.078), pMat("#fdf7ec"));
            cCrossH.position.set(0.23, 0.36, 0.385);
            const cCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.19, 0.078), pMat("#fdf7ec"));
            cCrossV.position.set(0.23, 0.36, 0.385);
            c.add(body, bEdge, roof, rEdge, cDoorF, cDoor, cWinF, cWin, cCrossH, cCrossV);
            return c;
          };
          grp.add(
            mkCottage(-1.00, -0.44, 0.28, 0.94),
            mkCottage(0.80, -0.36, -0.26, 0.90)
          );

          // 5) 清晰外露的「草坪 → 木棧橋碼頭」斜坡木階梯＋兩側低木扶手！
          const stairStartZ = 0.26, stairStartY = ISLAND_Y + 0.04;
          const stairCount = 6;
          for (let i = 0; i < stairCount; i++) {
            const stGeo = new THREE.BoxGeometry(0.56, 0.085, 0.19);
            const st = new THREE.Mesh(stGeo, dockMat);
            st.position.set(0.46, stairStartY - i * 0.095, stairStartZ + i * 0.135);
            st.castShadow = true; st.receiveShadow = true;
            const ste = mkEdge(stGeo, 25, 0.36); ste.position.copy(st.position);
            grp.add(st, ste);
          }
          [0.16, 0.76].forEach((sx) => {
            const pTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), woodDarkMat);
            pTop.position.set(sx, stairStartY + 0.12, stairStartZ);
            const pBot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), woodDarkMat);
            pBot.position.set(sx, stairStartY - (stairCount - 1) * 0.095 + 0.14, stairStartZ + (stairCount - 1) * 0.135);
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.92), woodDarkMat);
            rail.position.set(sx, stairStartY - 0.11, stairStartZ + 0.34);
            rail.rotation.x = 0.62;
            grp.add(pTop, pBot, rail);
          });
          const dockGeo = new THREE.BoxGeometry(1.16, 0.11, 0.88);
          const dockDeck = new THREE.Mesh(dockGeo, dockMat);
          dockDeck.position.set(0.52, SEA_H + 0.20, 1.34);
          dockDeck.castShadow = true; dockDeck.receiveShadow = true;
          const dockEdge = mkEdge(dockGeo, 25, 0.42); dockEdge.position.copy(dockDeck.position);
          grp.add(dockDeck, dockEdge);
          [[0.02, 0.98], [1.02, 0.98], [0.02, 1.70], [1.02, 1.70], [0.52, 1.70]].forEach(([px, pz]) => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.46, 7), woodDarkMat);
            post.position.set(px, SEA_H + 0.18, pz);
            const pf = new THREE.Mesh(
              new THREE.RingGeometry(0.075, 0.115, 10),
              new THREE.MeshBasicMaterial({ color: "#f2fcfd", transparent: true, opacity: 0.58, side: THREE.DoubleSide })
            );
            pf.rotation.x = -Math.PI / 2; pf.position.set(px, SEA_H + 0.012, pz);
            grp.add(post, pf);
          });

          // 6) 兩艘修長可愛的白帆木船（清爽置於開闊水面，不碰碼頭！）
          const mkBoat = (bx, bz, rotY, sc = 1.0) => {
            const b = new THREE.Group();
            b.position.set(bx, SEA_H + 0.04, bz);
            b.rotation.y = rotY;
            b.scale.setScalar(sc);
            const hSh = new THREE.Shape();
            hSh.moveTo(-0.38, 0); hSh.quadraticCurveTo(0, -0.18, 0.40, 0);
            hSh.lineTo(0.30, 0.15); hSh.lineTo(-0.30, 0.15); hSh.closePath();
            const hullGeo = new THREE.ExtrudeGeometry(hSh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 1 });
            const hull = new THREE.Mesh(hullGeo, woodMat);
            hull.position.set(0, 0.06, -0.08); hull.castShadow = true;
            const hEdge = mkEdge(hullGeo, 32, 0.34); hEdge.position.copy(hull.position);
            const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.78, 6), woodDarkMat);
            mast.position.set(0, 0.50, 0);
            const sMat2 = new THREE.MeshLambertMaterial({ color: "#fdf8ec", side: THREE.DoubleSide });
            const sSh = new THREE.Shape();
            sSh.moveTo(0.02, 0.22); sSh.lineTo(0.02, 0.86); sSh.quadraticCurveTo(0.24, 0.48, 0.38, 0.24); sSh.closePath();
            const sail = new THREE.Mesh(new THREE.ShapeGeometry(sSh), sMat2);
            const jibSh = new THREE.Shape();
            jibSh.moveTo(-0.02, 0.22); jibSh.lineTo(-0.02, 0.74); jibSh.quadraticCurveTo(-0.18, 0.46, -0.28, 0.24); jibSh.closePath();
            const jib = new THREE.Mesh(new THREE.ShapeGeometry(jibSh), sMat2);
            b.add(hull, hEdge, mast, sail, jib);
            return b;
          };
          grp.add(
            mkBoat(-0.74, 1.48, 0.62, 0.94),
            mkBoat(1.52, 0.86, 0.48, 0.90)
          );
          break;
        }

        // --- 📐 數學幾何城 T1/T2（11 棟，全數對照 Sheet #5 精修）---
        case "bld_unit_block": {
          // 單位方磚地基（精準對照 gflow-cli 重繪概念圖 bld_unit_block_v2）：
          // 3 層砌石苔蘚階梯基座＋深藍青刻度尺邊框＋4 塊立體斜角 2×2 深青/鼠尾草綠方磚＋四角 L 形黃銅護角
          // ＋四角錐形石樁金帽與張力測量繩＋左前積木堆與斜靠黃銅三角板＋右前藍圖捲軸與石方塊＋右後測量旗
          const brassM = pMat("#d8aa4f", 0.12);
          const stoneDarkM = sb.brickMat("mg_ub_b0", "#b6a57d", "#c8b992", "#8e825a", 402);
          const stoneMidM = sb.brickMat("mg_ub_b1", "#cfc19f", "#dfd3b6", "#aa9b7a", 403);
          const stoneTopM = sb.brickMat("mg_ub_b2", "#e8ddc4", "#f5eedc", "#c6b99c", 404);
          const mossM = pMat("#7f8c55", 0.18);
          const terraM = pMat("#cf744c", 0.15);
          const creamCubeM = sMat("#f3ead6", 0.13);

          // 刻度藍圖邊框貼圖（外深藍青刻度框＋米白十字分隔底）
          const frameTex = sb.tex("mg_ruler_v3", "#36697a", "#457b8d", "#295363", 409, (g) => {
            g.fillStyle = "#efe6cf";
            g.fillRect(0, 0, 256, 256);
            g.fillStyle = "#36697a";
            g.fillRect(10, 10, 236, 236);
            // 內槽米白十字磚縫底
            g.fillStyle = "#efe5cd";
            g.fillRect(30, 30, 196, 196);
            // 四邊尺規刻度（清晰白色短線）
            g.strokeStyle = "rgba(255,248,230,0.92)";
            for (let i = 0; i <= 20; i++) {
              const p = 18 + (220 / 20) * i;
              const len = i % 5 === 0 ? 11 : 6;
              g.lineWidth = i % 5 === 0 ? 3 : 2;
              g.beginPath();
              g.moveTo(p, 12); g.lineTo(p, 12 + len);
              g.moveTo(p, 244); g.lineTo(p, 244 - len);
              g.moveTo(12, p); g.lineTo(12 + len, p);
              g.moveTo(244, p); g.lineTo(244 - len, p);
              g.stroke();
            }
            // 邊緣金色壓線
            g.strokeStyle = "rgba(222,178,86,0.72)";
            g.lineWidth = 3;
            g.strokeRect(28, 28, 200, 200);
          }, { blotches: 8 });

          // 1) 三層砌石階梯底座（由寬漸窄＋局部苔蘚點綴）
          const tier1Geo = new THREE.BoxGeometry(3.66, 0.24, 3.66);
          const tier1 = new THREE.Mesh(tier1Geo, stoneDarkM);
          tier1.position.y = 0.12; tier1.castShadow = true; tier1.receiveShadow = true;
          const t1E = sb.edge(tier1Geo, 25, 0.42); t1E.position.copy(tier1.position);

          const tier2Geo = new THREE.BoxGeometry(3.46, 0.22, 3.46);
          const tier2 = new THREE.Mesh(tier2Geo, stoneMidM);
          tier2.position.y = 0.35; tier2.castShadow = true; tier2.receiveShadow = true;
          const t2E = sb.edge(tier2Geo, 25, 0.40); t2E.position.copy(tier2.position);

          const tier3Geo = new THREE.BoxGeometry(3.26, 0.20, 3.26);
          const tier3 = new THREE.Mesh(tier3Geo, stoneTopM);
          tier3.position.y = 0.56; tier3.castShadow = true; tier3.receiveShadow = true;
          const t3E = sb.edge(tier3Geo, 25, 0.38); t3E.position.copy(tier3.position);

          // 石縫苔蘚小簇（還原手繪石基的溫暖歲月感）
          [
            [-1.35, 0.24, 1.72, 0.18], [0.42, 0.24, 1.73, 0.15], [1.72, 0.24, -0.78, 0.16],
            [-1.72, 0.24, 0.32, 0.15], [-0.82, 0.46, 1.62, 0.12], [1.22, 0.46, 1.60, 0.13],
            [1.61, 0.46, 0.48, 0.12], [-1.61, 0.46, -1.04, 0.13],
          ].forEach(([mx, my, mz, mr]) => {
            const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(mr, 0), mossM);
            moss.scale.set(1.25, 0.55, 0.95);
            moss.position.set(mx, my, mz);
            grp.add(moss);
          });

          // 2) 深藍青尺規外框盤
          const frameGeo = new THREE.BoxGeometry(2.58, 0.09, 2.58);
          const frame = new THREE.Mesh(frameGeo, sb.paperMat({ map: frameTex, normalScale: 0.38 }));
          frame.position.y = 0.695;
          frame.receiveShadow = true;
          const fE = sb.edge(frameGeo, 25, 0.34); fE.position.copy(frame.position);

          // 3) 4 塊獨立立體 2×2 雙色磚（深藍青 & 鼠尾草灰綠交錯，對照概念圖！）
          const tileDeepTex = sb.tex("mg_t_deep", "#33697c", "#427d91", "#255060", 411, (g) => {
            g.strokeStyle = "rgba(220,242,248,0.22)";
            g.lineWidth = 3;
            g.strokeRect(18, 18, 220, 220);
          }, { blotches: 14 });
          const tileSageTex = sb.tex("mg_t_sage", "#7ea198", "#94b6ad", "#64847c", 412, (g) => {
            g.strokeStyle = "rgba(242,250,246,0.24)";
            g.lineWidth = 3;
            g.strokeRect(18, 18, 220, 220);
          }, { blotches: 14 });
          const deepM = sb.paperMat({ map: tileDeepTex, normalScale: 0.44 });
          const sageM = sb.paperMat({ map: tileSageTex, normalScale: 0.44 });
          [
            [-0.51, -0.51, sageM],
            [ 0.51, -0.51, deepM],
            [-0.51,  0.51, deepM],
            [ 0.51,  0.51, sageM],
          ].forEach(([tx, tz, tm]) => {
            const tileGeo = new THREE.BoxGeometry(0.92, 0.08, 0.92);
            const tile = new THREE.Mesh(tileGeo, tm);
            tile.position.set(tx, 0.77, tz);
            tile.castShadow = true;
            tile.receiveShadow = true;
            const te = sb.edge(tileGeo, 25, 0.34);
            te.position.copy(tile.position);
            grp.add(tile, te);
          });

          // 4) 四角 L 形黃銅鉚釘護角
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
            const armX = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.13), brassM);
            armX.position.set(sx * 1.07, 0.75, sz * 1.21);
            const armZ = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.42), brassM);
            armZ.position.set(sx * 1.21, 0.75, sz * 1.07);
            const rv = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 8), pMat("#8f6c2e", 0.14));
            rv.position.set(sx * 1.20, 0.77, sz * 1.20);
            grp.add(armX, armZ, rv);
          });

          // 5) 四角錐形石樁＋黃銅圓帽＋金黃測量圍繩
          const bldPos = [[-1.46, -1.46], [1.46, -1.46], [1.46, 1.46], [-1.46, 1.46]];
          bldPos.forEach(([bx, bz]) => {
            const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.38), stoneTopM);
            plinthCap.position.set(bx, 0.71, bz);
            plinthCap.castShadow = true;
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.46, 10), sMat("#ebe2ce", 0.14));
            post.position.set(bx, 0.99, bz);
            post.castShadow = true;
            const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.045, 10), brassM);
            ring.position.set(bx, 1.18, bz);
            const dome = new THREE.Mesh(new THREE.SphereGeometry(0.102, 10, 8), brassM);
            dome.scale.set(1, 0.65, 1);
            dome.position.set(bx, 1.24, bz);
            dome.castShadow = true;
            grp.add(plinthCap, post, ring, dome);
          });
          [
            [[-1.46, 1.14, -1.46], [ 1.46, 1.14, -1.46]],
            [[ 1.46, 1.14, -1.46], [ 1.46, 1.14,  1.46]],
            [[ 1.46, 1.14,  1.46], [-1.46, 1.14,  1.46]],
            [[-1.46, 1.14,  1.46], [-1.46, 1.14, -1.46]],
          ].forEach(([a, b]) => {
            grp.add(sb.bar(new THREE.Vector3(...a), new THREE.Vector3(...b), 0.022, brassM));
          });

          // 6) 左前緣迷你 3 塊單位積木堆（2 赤陶 + 1 象牙白，穩坐於 tier3 頂面 y=0.66）
          const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), terraM);
          c1.position.set(-0.96, 0.79, 1.47); c1.castShadow = true;
          const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), creamCubeM);
          c2.position.set(-0.68, 0.79, 1.47); c2.castShadow = true;
          const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), terraM);
          c3.position.set(-0.82, 1.03, 1.46); c3.rotation.y = 0.14; c3.castShadow = true;

          // 7) 左前緣斜靠黃銅直角三角板（鏤空直角三角形，超有辨識度！）
          const triSh = new THREE.Shape();
          triSh.moveTo(0, 0);
          triSh.lineTo(0.62, 0);
          triSh.lineTo(0, 0.62);
          triSh.closePath();
          const hole = new THREE.Path();
          hole.moveTo(0.11, 0.11);
          hole.lineTo(0.36, 0.11);
          hole.lineTo(0.11, 0.36);
          hole.closePath();
          triSh.holes.push(hole);
          const triGeo = new THREE.ExtrudeGeometry(triSh, { depth: 0.06, bevelEnabled: false });
          const tri = new THREE.Mesh(triGeo, brassM);
          tri.position.set(-0.34, 0.66, 1.54);
          tri.rotation.x = -0.18;
          tri.castShadow = true;

          // 8) 右前緣羊皮紙藍圖捲軸＋小方石（穩坐於 tier3 頂面 y=0.66）
          const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.82, 12), sMat("#f4ead4", 0.12));
          scroll.rotation.z = Math.PI / 2;
          scroll.rotation.y = Math.PI / 2;
          scroll.position.set(1.46, 0.742, 0.18);
          scroll.castShadow = true;
          const capF = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.84, 10), pMat("#c8b694", 0.14));
          capF.rotation.z = Math.PI / 2; capF.rotation.y = Math.PI / 2;
          capF.position.copy(scroll.position);
          const smallStone = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), stoneTopM);
          smallStone.position.set(1.46, 0.79, 0.90);
          smallStone.castShadow = true;

          // 9) 右後角木質測量標竿＋赤陶三角旗
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.96, 8), pMat("#74583c"));
          pole.position.set(1.16, 1.12, -1.32);
          pole.castShadow = true;
          const flagSh = new THREE.Shape();
          flagSh.moveTo(0, 0); flagSh.lineTo(0.48, -0.12); flagSh.lineTo(0, -0.26); flagSh.closePath();
          const flagGeo = new THREE.ExtrudeGeometry(flagSh, { depth: 0.03, bevelEnabled: false });
          const flag = new THREE.Mesh(flagGeo, pMat("#d6724c", 0.14));
          flag.position.set(1.18, 1.56, -1.33);
          flag.rotation.y = -0.24;
          flag.castShadow = true;

          grp.add(tier1, t1E, tier2, t2E, tier3, t3E, frame, fE, c1, c2, c3, tri, scroll, capF, smallStone, pole, flag);
          break;
        }
        case "bld_pipe_half": {
          // 二分之一導水管（對照 Sheet#5 R1C2）：雙座砌石拱墩＋青銅法蘭大水管＋中央透明水青視窗＋1/2 銘牌
          const stoneM = sb.brickMat("mg_p_st", "#dfd6c0", "#efe8d6", "#bfb49c", 405);
          const bronzeM = pMat("#b8924c", 0.14), rimM = pMat("#8f6c32", 0.16);
          [-1.02, 1.02].forEach((px) => {
            const pier = new THREE.Group(); pier.position.set(px, 0, 0);
            const pSh = new THREE.Shape();
            pSh.moveTo(-0.56, 0); pSh.lineTo(-0.56, 1.02); pSh.lineTo(0.56, 1.02); pSh.lineTo(0.56, 0);
            pSh.lineTo(0.32, 0); pSh.absarc(0, 0, 0.32, 0, Math.PI, false); pSh.closePath();
            const pGeo = new THREE.ExtrudeGeometry(pSh, { depth: 0.72, bevelEnabled: false });
            sb.normalizeExtrudeUV(pGeo, 0.65);
            const m = new THREE.Mesh(pGeo, stoneM); m.position.z = -0.36; m.rotation.y = Math.PI / 2; m.position.x = -0.36; m.castShadow = true; m.receiveShadow = true;
            const e = sb.edge(pGeo, 26, 0.38); e.position.copy(m.position); e.rotation.copy(m.rotation);
            pier.add(m, e); grp.add(pier);
          });
          const pipeL = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.24, 16), bronzeM);
          pipeL.rotation.z = Math.PI / 2; pipeL.position.set(-1.14, 1.38, 0); pipeL.castShadow = true;
          const pipeR = pipeL.clone(); pipeR.position.x = 1.14;
          const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.08, 16), new THREE.MeshLambertMaterial({ color: "#76cadc", transparent: true, opacity: 0.76 }));
          glass.rotation.z = Math.PI / 2; glass.position.set(0, 1.38, 0);
          const coreWater = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.04, 12), sb.waterMat("ph_w", "#60b8ce", "#a2e8f2", "#4694aa", 407));
          coreWater.rotation.z = Math.PI / 2; coreWater.position.set(0, 1.34, 0);
          [-1.74, -0.54, 0.54, 1.74].forEach((rx) => {
            const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 16), rimM);
            fl.rotation.z = Math.PI / 2; fl.position.set(rx, 1.38, 0); fl.castShadow = true; grp.add(fl);
          });
          [-1.74, 1.74].forEach((ex) => {
            const capG = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 14), new THREE.MeshLambertMaterial({ color: "#6ec8dc", transparent: true, opacity: 0.85 }));
            capG.rotation.z = Math.PI / 2; capG.position.set(ex + (ex > 0 ? 0.08 : -0.08), 1.38, 0); grp.add(capG);
          });
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 12), rimM);
          cap.position.set(0, 1.84, 0);
          // 貼地石座承托 1/2 銅框銘牌（零懸空！）
          const plBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.26, 0.38), stoneM);
          plBase.position.set(0, 0.13, 0.44); plBase.castShadow = true;
          const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.50, 0.08), rimM);
          plaque.position.set(0, 0.48, 0.56);
          const sg = makeLetterSign("1/2", "#eef7fc", "#1c5e80", 0.86, 0.40);
          sg.position.set(0, 0.48, 0.61);
          grp.add(pipeL, pipeR, glass, coreWater, cap, plBase, plaque, sg);
          break;
        }
        case "bld_pipe_quarter": {
          // 四分之一分流閥（對照 Sheet#5 R1C3）：四向對稱古銅彎管＋鋼灰聯軸套環＋頂部黃銅手輪閥（緩旋！）
          const copperM = pMat("#c88a58", 0.14), steelM = pMat("#7c8790", 0.16), brassM = pMat("#d6a648", 0.12);
          const hub = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 10), brassM);
          hub.position.y = 0.78; hub.castShadow = true;
          grp.add(hub);
          [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry) => {
            const arm = new THREE.Group(); arm.rotation.y = ry;
            const run = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.96, 12), copperM);
            run.rotation.x = Math.PI / 2; run.position.set(0, 0.78, 0.64); run.castShadow = true;
            const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.30, 12), steelM);
            collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.78, 0.58);
            const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), copperM);
            elbow.position.set(0, 0.78, 1.12);
            const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.66, 12), copperM);
            drop.position.set(0, 0.45, 1.12); drop.castShadow = true;
            const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.12, 12), steelM);
            foot.position.set(0, 0.06, 1.12); foot.receiveShadow = true;
            arm.add(run, collar, elbow, drop, foot); grp.add(arm);
          });
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.44, 8), brassM);
          stem.position.y = 1.24;
          const wheel = new THREE.Group(); wheel.position.y = 1.48;
          const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 7, 16), brassM);
          wRim.rotation.x = Math.PI / 2; wheel.add(wRim);
          for (let i = 0; i < 4; i++) {
            const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.80, 6), brassM);
            sp.rotation.z = Math.PI / 2; sp.rotation.y = (i * Math.PI) / 4; wheel.add(sp);
          }
          wheel.userData.spinAxis = "y"; spinners.push(wheel);
          grp.add(stem, wheel);
          break;
        }
        case "bld_budget_mint": {
          // 比例稅收鑄幣坊（對照 Sheet#5 R1C4）：米白砌石小屋＋鼠尾草綠瓦斜頂＋金幣交易窗＋側掛黃金天平支架
          const base = sb.baseSlab(3.35, 3.25, 0.24, { sideMat: pMat("#c4bbb0"), topMat: pMat("#e4dccb") });
          const y0 = base.userData.topY;
          grp.add(base);
          const stoneM = sb.brickMat("bm_st", "#eae0ca", "#f5eedc", "#cfc3a8", 411);
          const sageM = sb.shingleMat("bm_sage", "#6e9888", "#86b0a0", "#52786a", 20, 413);
          const bGeo = new THREE.BoxGeometry(2.08, 1.56, 2.02);
          const body = new THREE.Mesh(bGeo, stoneM);
          body.position.set(0.10, y0 + 0.78, 0); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.38); bE.position.copy(body.position);
          const roof = sb.gableRoof(2.14, 2.08, 1.18, sageM, 0.20, pMat("#54685e"));
          roof.position.set(0.10, y0 + 1.54, 0);
          // 交易櫃檯窗＋一疊閃亮小金幣
          const winF = sb.win(0.84, 0.66, { frame: "#7a5e42", glow: true, glowColor: "#ffe49e" });
          winF.position.set(0.10, y0 + 0.86, 1.03);
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.09, 0.34), pMat("#8f6842"));
          shelf.position.set(0.10, y0 + 0.50, 1.14);
          [-0.22, 0.06, 0.28].forEach((cx, i) => {
            const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06 + (i % 2) * 0.06, 10), pMat("#e8b648"));
            coin.position.set(0.10 + cx, y0 + 0.58 + (i % 2) * 0.03, 1.16); grp.add(coin);
          });
          // 左側鍛鐵掛臂＋迷你黃銅天平（伸出屋簷外緣＋略微下移，正面 3/4 完全清晰可見！）
          const brk = sb.bar(new THREE.Vector3(-0.92, y0 + 1.08, 0.72), new THREE.Vector3(-1.82, y0 + 1.08, 0.72), 0.055, pMat("#5c4c3c"));
          const sBeam = sb.bar(new THREE.Vector3(-1.62, y0 + 0.84, 0.72), new THREE.Vector3(-1.62, y0 + 1.08, 0.72), 0.04, pMat("#c8983c"));
          const cross = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.048, 0.048), pMat("#e2b44e"));
          cross.position.set(-1.62, y0 + 0.84, 0.72);
          [-0.24, 0.24].forEach((px) => {
            const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 4), pMat("#9e7830"));
            cord.position.set(-1.62 + px, y0 + 0.70, 0.72);
            const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.085, 0.055, 10), pMat("#ecc054"));
            pan.position.set(-1.62 + px, y0 + 0.56, 0.72); grp.add(cord, pan);
          });
          const bw = sb.win(0.50, 0.52, { frame: "#7a5e42", glow: true }); bw.position.set(0.10, y0 + 0.86, -1.03);
          const rw = sb.win(0.46, 0.50, { frame: "#7a5e42", glow: true }); rw.position.set(1.16, y0 + 0.86, 0); rw.rotation.y = Math.PI / 2;
          grp.add(body, bE, roof, winF, shelf, brk, sBeam, cross, bw, rw);
          break;
        }
        case "bld_square_plaza": {
          // 幾何羅盤廣場（對照 Sheet#5 R2C1）：鑲嵌羅盤玫瑰石磚方台＋四角石雕球柱燈樁
          const compTex = sb.tex("mg_compass", "#ede3cc", "#f8f2e4", "#d6cab0", 421, (g) => {
            g.strokeStyle = "rgba(86,74,56,0.56)"; g.lineWidth = 5;
            g.strokeRect(18, 18, 220, 220);
            g.beginPath(); g.arc(128, 128, 88, 0, Math.PI * 2); g.stroke();
            g.lineWidth = 3;
            g.beginPath(); g.arc(128, 128, 66, 0, Math.PI * 2); g.stroke();
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI) / 4;
              const r = i % 2 === 0 ? 84 : 58;
              g.fillStyle = i % 2 === 0 ? "rgba(116,136,134,0.42)" : "rgba(196,158,86,0.36)";
              g.beginPath();
              g.moveTo(128, 128);
              g.lineTo(128 + Math.cos(a - 0.16) * 24, 128 + Math.sin(a - 0.16) * 24);
              g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
              g.lineTo(128 + Math.cos(a + 0.16) * 24, 128 + Math.sin(a + 0.16) * 24);
              g.closePath(); g.fill(); g.stroke();
            }
            g.fillStyle = "#c8a04e";
            g.beginPath(); g.arc(128, 128, 14, 0, Math.PI * 2); g.fill();
          }, { blotches: 14 });
          const slabGeo = new THREE.BoxGeometry(3.45, 0.34, 3.45);
          const slab = new THREE.Mesh(slabGeo, sMat("#dfd6c0", 0.16));
          slab.position.y = 0.17; slab.castShadow = true; slab.receiveShadow = true;
          const sE = sb.edge(slabGeo, 25, 0.38); sE.position.copy(slab.position);
          const mosaic = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.06, 3.32), sb.paperMat({ map: compTex, normalScale: 0.52 }));
          mosaic.position.y = 0.36; mosaic.receiveShadow = true;
          [[-1.48, -1.48], [1.48, -1.48], [-1.48, 1.48], [1.48, 1.48]].forEach(([bx, bz]) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.72, 10), sMat("#e6dcc6"));
            p.position.set(bx, 0.74, bz); p.castShadow = true;
            const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), pMat("#d6c9ae"));
            cap.position.set(bx, 1.18, bz); cap.castShadow = true;
            grp.add(p, cap);
          });
          grp.add(slab, sE, mosaic);
          break;
        }
        case "bld_aqueduct_hub": {
          // 分數配平水塔（對照 Sheet#5 R2C2）：漸縮八角象牙石塔＋古銅腰環＋雙側彎管出水口＋欄杆平台＋木桶儲水塔
          const ivoryM = sMat("#efe6d2", 0.16), brassM = pMat("#c89e4c", 0.14);
          const base = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.24, 0.32, 8), sMat("#dfd4be"));
          base.position.y = 0.16; base.castShadow = true; base.receiveShadow = true;
          const shaftGeo = new THREE.CylinderGeometry(0.84, 1.10, 2.38, 8);
          const shaft = new THREE.Mesh(shaftGeo, ivoryM);
          shaft.position.y = 0.32 + 1.19; shaft.castShadow = true; shaft.receiveShadow = true;
          const sE = sb.edge(shaftGeo, 28, 0.36); sE.position.copy(shaft.position);
          const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.09, 0.14, 8), brassM); b1.position.y = 1.02;
          const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.14, 8), brassM); b2.position.y = 2.18;
          // 雙側出水銅管
          [-1, 1].forEach((s) => {
            const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 8), pMat("#8b9498"));
            p1.rotation.z = Math.PI / 2; p1.position.set(s * 1.16, 1.66, 0);
            const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.28, 8), pMat("#6c767a"));
            tip.position.set(s * 1.50, 1.54, 0); tip.rotation.z = -s * 0.24;
            grp.add(p1, tip);
          });
          // 頂部走道護欄＋木條鐵箍大水桶
          const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.06, 0.18, 12), sMat("#d6c9b2"));
          deck.position.y = 2.76; deck.castShadow = true;
          const rail = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.036, 6, 16), pMat("#7c6042"));
          rail.rotation.x = Math.PI / 2; rail.position.y = 3.16;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 5), pMat("#7c6042"));
            rp.position.set(Math.cos(a) * 1.08, 2.98, Math.sin(a) * 1.08); grp.add(rp);
          }
          const barrelGeo = new THREE.CylinderGeometry(0.92, 0.84, 1.24, 14);
          const barrel = new THREE.Mesh(barrelGeo, sb.plankMat("aq_brl", "#b88a5a", "#cea270", "#8e643a", true, 431));
          barrel.position.y = 3.44; barrel.castShadow = true;
          [3.04, 3.46, 3.84].forEach((hy) => {
            const hp = new THREE.Mesh(new THREE.TorusGeometry(0.89, 0.028, 6, 16), pMat("#5c5044"));
            hp.rotation.x = Math.PI / 2; hp.position.y = hy; grp.add(hp);
          });
          const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.10, 14), sb.plankMat("aq_lid", "#c89e6e", "#dfb686", "#9c7246", false, 433));
          lid.position.y = 4.08;
          grp.add(base, shaft, sE, b1, b2, deck, rail, barrel, lid);
          break;
        }
        case "bld_budget_hall": {
          // 市政天平議會廳（對照 Sheet#5 R2C3）：對稱三段式象牙廳堂＋鼠尾草綠瓦頂＋中央 4 柱大階梯神殿＋黃金天平山牆
          const base = sb.baseSlab(3.95, 3.45, 0.24, { sideMat: pMat("#c8bfb0"), topMat: pMat("#e4dccb") });
          const y0 = base.userData.topY;
          grp.add(base);
          const ivoryM = sMat("#f2e8d4", 0.16), sageM = sb.shingleMat("bh_sage", "#6c9684", "#84ae9c", "#507668", 22, 441);
          const goldM = pMat("#cfa248", 0.12);
          // 中央主殿＋左右對稱翼樓
          const cGeo = new THREE.BoxGeometry(1.76, 1.88, 2.02);
          const center = new THREE.Mesh(cGeo, ivoryM); center.position.set(0, y0 + 0.94, -0.22); center.castShadow = true;
          const cE = sb.edge(cGeo, 25, 0.36); cE.position.copy(center.position);
          const cRoof = sb.gableRoof(1.86, 2.38, 0.88, sageM, 0.16, pMat("#546e62")); cRoof.position.set(0, y0 + 1.86, 0.02);
          [-1.38, 1.38].forEach((wx) => {
            const wGeo = new THREE.BoxGeometry(1.06, 1.44, 1.62);
            const wing = new THREE.Mesh(wGeo, ivoryM); wing.position.set(wx, y0 + 0.72, -0.24); wing.castShadow = true;
            const wE = sb.edge(wGeo, 25, 0.36); wE.position.copy(wing.position);
            const wRoof = sb.gableRoof(1.12, 1.70, 0.62, sageM, 0.12, pMat("#546e62")); wRoof.position.set(wx, y0 + 1.42, -0.24);
            const wf = sb.win(0.36, 0.48, { frame: "#8a7860", glow: true }); wf.position.set(wx, y0 + 0.78, 0.59);
            const wb = wf.clone(); wb.position.z = -1.07;
            const ws = sb.win(0.36, 0.48, { frame: "#8a7860", glow: true }); ws.position.set(wx + (wx > 0 ? 0.54 : -0.54), y0 + 0.78, -0.24); ws.rotation.y = Math.PI / 2;
            grp.add(wing, wE, wRoof, wf, wb, ws);
          });
          // 前階梯＋4 根愛奧尼柱＋黃金天平徽章＋雙後窗
          [0, 1].forEach((s) => {
            const st = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.68 - s * 0.24), pMat("#dcd4c0"));
            st.position.set(0, y0 + 0.07 + s * 0.14, 1.06 - s * 0.10); grp.add(st);
          });
          [-0.66, -0.22, 0.22, 0.66].forEach((cx) => {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.62, 10), ivoryM);
            col.position.set(cx, y0 + 1.06, 1.06); col.castShadow = true; grp.add(col);
          });
          const pedScale = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.06), goldM);
          pedScale.position.set(0, y0 + 2.28, 1.38);
          const pedRod = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.06), goldM);
          pedRod.position.set(0, y0 + 2.18, 1.38);
          [-0.28, 0.28].forEach((px) => {
            const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.05, 8), goldM);
            pan.position.set(px, y0 + 2.08, 1.38); grp.add(pan);
          });
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.08), sMat("#8a6440"));
          door.position.set(0, y0 + 0.72, 0.80);
          [-0.44, 0.44].forEach((wx) => {
            const bw = sb.win(0.36, 0.56, { frame: "#8a7860", glow: true }); bw.position.set(wx, y0 + 0.98, -1.25); grp.add(bw);
          });
          grp.add(center, cE, cRoof, pedScale, pedRod, door);
          break;
        }
        case "bld_math_clock": {
          // 幾何精密鐘樓（對照 Sheet#5 R2C4）：纖細米白方塔＋細長拱窗＋四面金框鐘盤＋藍綠肋線圓頂＋銅風向標
          const base = sb.baseSlab(3.25, 3.25, 0.24, { sideMat: pMat("#c8bfb0"), topMat: pMat("#e4dccb") });
          const y0 = base.userData.topY;
          grp.add(base);
          const ivoryM = sMat("#f0e6d2", 0.16), tealM = sb.shingleMat("mc_teal", "#6ea094", "#86b8ac", "#528276", 18, 451);
          const b1Geo = new THREE.BoxGeometry(1.48, 2.38, 1.48);
          const b1 = new THREE.Mesh(b1Geo, ivoryM); b1.position.y = y0 + 1.19; b1.castShadow = true;
          const b1E = sb.edge(b1Geo, 25, 0.36); b1E.position.copy(b1.position);
          const belt = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.18, 1.66), pMat("#d6cbb4")); belt.position.y = y0 + 2.42;
          const b2Geo = new THREE.BoxGeometry(1.38, 1.68, 1.38);
          const b2 = new THREE.Mesh(b2Geo, ivoryM); b2.position.y = y0 + 3.32; b2.castShadow = true;
          const b2E = sb.edge(b2Geo, 25, 0.36); b2E.position.copy(b2.position);
          const corn = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.20, 1.64), pMat("#d6cbb4")); corn.position.y = y0 + 4.22;
          // 藍綠肋線圓頂＋黃銅風向標
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), tealM);
          dome.position.y = y0 + 4.30; dome.castShadow = true;
          for (let i = 0; i < 4; i++) {
            const rib = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.025, 5, 16, Math.PI), pMat("#c8a048"));
            rib.rotation.y = (i * Math.PI) / 4; rib.position.y = y0 + 4.30; grp.add(rib);
          }
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, 0.72, 6), pMat("#c89e44"));
          spire.position.y = y0 + 5.38;
          const vane = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.04), pMat("#d6a848"));
          vane.position.y = y0 + 5.56; vane.userData.spinAxis = "y"; spinners.push(vane);
          // 4 面金黃鐘盤＋細長側後窗＋門
          [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ry) => {
            const d = sb.clockDial(0.44, "#cfa046");
            d.position.set(Math.sin(ry) * 0.72, y0 + 3.36, Math.cos(ry) * 0.72); d.rotation.y = ry; grp.add(d);
            if (ry !== 0) {
              const w = sb.win(0.24, 0.78, { frame: "#8c7658", glow: true });
              w.position.set(Math.sin(ry) * 0.76, y0 + 1.48, Math.cos(ry) * 0.76); w.rotation.y = ry; grp.add(w);
            }
          });
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.86, 0.08), sMat("#8a6440"));
          door.position.set(0, y0 + 0.43, 0.76);
          grp.add(b1, b1E, belt, b2, b2E, corn, dome, spire, vane, door);
          break;
        }
        case "bld_math_forge": {
          // 齒輪精密工坊（對照 Sheet#5 R3C1）：米石紅磚底座小屋＋炭灰斜頂＋右側 3 顆咬合旋轉黃銅齒輪＋紅磚煙囪＋暖火門洞
          const base = sb.baseSlab(3.55, 3.45, 0.24, { sideMat: pMat("#c4bbb0"), topMat: pMat("#dfd7c6") });
          const y0 = base.userData.topY;
          grp.add(base);
          const slateM = sb.shingleMat("mf_slate", "#5a5652", "#726e68", "#423e3a", 20, 461);
          const brickM = sb.brickMat("mf_brick", "#c47252", "#d88a68", "#9c5238", 463);
          const bGeo = new THREE.BoxGeometry(2.14, 1.56, 2.24);
          const body = new THREE.Mesh(bGeo, sMat("#f0e4cc", 0.16));
          body.position.set(0, y0 + 0.78, 0); body.castShadow = true; body.receiveShadow = true;
          const bE = sb.edge(bGeo, 25, 0.38); bE.position.copy(body.position);
          const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.42, 2.30), brickM);
          skirt.position.set(0, y0 + 0.21, 0);
          const roof = sb.gableRoof(2.20, 2.30, 1.24, slateM, 0.18, pMat("#48423c"));
          roof.position.set(0, y0 + 1.54, 0);
          // 紅磚高煙囪
          const chmGeo = new THREE.BoxGeometry(0.54, 1.72, 0.54);
          const chm = new THREE.Mesh(chmGeo, brickM); chm.position.set(-0.74, y0 + 2.36, -0.58); chm.castShadow = true;
          const chmE = sb.edge(chmGeo, 25, 0.38); chmE.position.copy(chm.position);
          const chmCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.66), pMat("#7c766e"));
          chmCap.position.set(-0.74, y0 + 3.24, -0.58);
          // 右側 3 顆放大咬合黃銅齒輪（旋轉！）
          [[0.42, 0.98, -0.28], [0.28, 1.32, 0.40], [0.32, 0.68, 0.50]].forEach(([r, gy, gz], i) => {
            const g = makeGearMesh(r, i % 2 === 0 ? "#e0ae48" : "#c08934");
            g.rotation.y = Math.PI / 2; g.position.set(1.18, y0 + gy, gz);
            g.userData.spinAxis = "x"; spinners.push(g); grp.add(g);
          });
          // 正面厚實深灰石框拱形爐門＋分層深紅橘火光＋鍛鐵柵條（告別平面亮橘方塊！）
          const doorF = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.08, 0.16), brickM);
          doorF.position.set(0, y0 + 0.54, 1.12);
          const ironL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 0.22), pMat("#484c52"));
          ironL.position.set(-0.42, y0 + 0.46, 1.14);
          const ironR = ironL.clone(); ironR.position.x = 0.42;
          const ironTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.24), pMat("#484c52"));
          ironTop.position.set(0, y0 + 0.92, 1.14);
          const deepBox = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.82, 0.10), new THREE.MeshBasicMaterial({ color: "#8e2d18" }));
          deepBox.position.set(0, y0 + 0.44, 1.15);
          const fire = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.54, 0.11), new THREE.MeshBasicMaterial({ color: "#ff9d3b" }));
          fire.position.set(0, y0 + 0.30, 1.16); fire.userData.isDistrictWindowGlow = true;
          const coalCore = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.12), new THREE.MeshBasicMaterial({ color: "#ffe27c" }));
          coalCore.position.set(0, y0 + 0.18, 1.17); coalCore.userData.isDistrictWindowGlow = true;
          const barH = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.22), pMat("#363a40"));
          barH.position.set(0, y0 + 0.52, 1.18);
          grp.add(ironL, ironR, ironTop, deepBox, coalCore, barH);
          const bw = sb.win(0.56, 0.52, { frame: "#6e523a", glow: true }); bw.position.set(0, y0 + 0.94, -1.14);
          const lw = bw.clone(); lw.position.set(-1.09, y0 + 0.94, 0); lw.rotation.y = Math.PI / 2;
          grp.add(body, bE, skirt, roof, chm, chmE, chmCap, doorF, fire, bw, lw);
          break;
        }
        case "bld_math_lib": {
          // 穹頂觀星圖書館（對照 Sheet#5 R3C2）：方型古典象牙館＋四角石瓶頂飾＋高挑尖拱窗＋水青透明肋線玻璃圓頂＋門前日晷柱
          const base = sb.baseSlab(3.60, 3.60, 0.24, { sideMat: pMat("#c8bfb0"), topMat: pMat("#e4dccb") });
          const y0 = base.userData.topY;
          grp.add(base);
          const ivoryM = sMat("#f2e8d4", 0.14), trimM = pMat("#d6cab2", 0.16);
          const bGeo = new THREE.BoxGeometry(2.38, 1.88, 2.38);
          const body = new THREE.Mesh(bGeo, ivoryM); body.position.set(0, y0 + 0.94, -0.14); body.castShadow = true;
          const bE = sb.edge(bGeo, 25, 0.36); bE.position.copy(body.position);
          const parapet = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.24, 2.54), trimM);
          parapet.position.set(0, y0 + 1.96, -0.14); parapet.castShadow = true;
          // 四角石瓶頂飾
          [[-1.18, -1.32], [1.18, -1.32], [-1.18, 1.04], [1.18, 1.04]].forEach(([ux, uz]) => {
            const urn = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), trimM);
            urn.scale.set(0.9, 1.35, 0.9); urn.position.set(ux, y0 + 2.24, uz); urn.castShadow = true; grp.add(urn);
          });
          // 水青透明肋線玻璃穹頂
          const dome = new THREE.Mesh(new THREE.SphereGeometry(0.96, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), new THREE.MeshLambertMaterial({ color: "#9ad0dc", transparent: true, opacity: 0.72 }));
          dome.position.set(0, y0 + 2.04, -0.14); dome.castShadow = true;
          for (let i = 0; i < 4; i++) {
            const rib = new THREE.Mesh(new THREE.TorusGeometry(0.975, 0.028, 5, 18, Math.PI), pMat("#b89c62"));
            rib.rotation.y = (i * Math.PI) / 4; rib.position.set(0, y0 + 2.04, -0.14); grp.add(rib);
          }
          const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.36, 6), pMat("#cfa24c"));
          fin.position.set(0, y0 + 3.16, -0.14);
          // 門廊＋四面高挑暖窗＋前庭小日晷座
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.94, 0.08), sMat("#8a6440"));
          door.position.set(0, y0 + 0.47, 1.06);
          const porch = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.38), trimM);
          porch.position.set(0, y0 + 1.12, 1.22);
          [-0.58, 0.58].forEach((wx) => {
            const fw = sb.win(0.32, 0.96, { frame: "#948064", glow: true }); fw.position.set(wx, y0 + 0.96, 1.06);
            const bw = fw.clone(); bw.position.z = -1.34; grp.add(fw, bw);
          });
          [-0.66, -0.14, 0.38].forEach((wz) => {
            const rw = sb.win(0.30, 0.96, { frame: "#948064", glow: true }); rw.position.set(1.20, y0 + 0.96, wz); rw.rotation.y = Math.PI / 2;
            const lw = rw.clone(); lw.position.x = -1.20; grp.add(rw, lw);
          });
          const dialBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.32), trimM);
          dialBase.position.set(-0.98, y0 + 0.26, 1.38); dialBase.castShadow = true;
          const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10), pMat("#d6a648"));
          dialPlate.position.set(-0.98, y0 + 0.54, 1.38);
          grp.add(body, bE, parapet, dome, fin, door, porch, dialBase, dialPlate);
          break;
        }
        case "bld_math_bank": {
          // 銅門金庫銀行（對照 Sheet#5 R3C3）：象牙古典神殿＋4 根愛奧尼柱＋階梯＋醒目圓形輻條青銅金庫大門
          const base = sb.baseSlab(3.65, 3.65, 0.24, { sideMat: pMat("#c8bfb0"), topMat: pMat("#e4dccb") });
          const y0 = base.userData.topY;
          grp.add(base);
          const ivoryM = sMat("#f4ead6", 0.14), goldM = pMat("#cfa046", 0.12), bronzeM = pMat("#9e7238", 0.16);
          const s1 = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.16, 2.86), pMat("#e2dac6")); s1.position.y = y0 + 0.08;
          const s2 = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.16, 2.66), ivoryM); s2.position.y = y0 + 0.24;
          const bGeo = new THREE.BoxGeometry(2.34, 1.66, 1.92);
          const body = new THREE.Mesh(bGeo, ivoryM); body.position.set(0, y0 + 0.32 + 0.83, -0.28); body.castShadow = true;
          const bE = sb.edge(bGeo, 25, 0.36); bE.position.copy(body.position);
          // 4 根柱＋金柱頭
          [-0.94, -0.32, 0.32, 0.94].forEach((cx) => {
            const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 1.54, 10), ivoryM);
            c.position.set(cx, y0 + 1.12, 1.00); c.castShadow = true;
            const ct = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.12, 10), goldM);
            ct.position.set(cx, y0 + 1.88, 1.00); grp.add(c, ct);
          });
          // 標誌性圓形輻條青銅金庫大門
          const vFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.16, 0.10), bronzeM);
          vFrame.position.set(0, y0 + 0.90, 0.69);
          const vDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.10, 14), goldM);
          vDoor.rotation.x = Math.PI / 2; vDoor.position.set(0, y0 + 0.92, 0.74);
          const vHub = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.16, 10), bronzeM);
          vHub.rotation.x = Math.PI / 2; vHub.position.set(0, y0 + 0.92, 0.76);
          for (let i = 0; i < 6; i++) {
            const sp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.04), bronzeM);
            sp.position.set(0, y0 + 0.92, 0.79); sp.rotation.z = (i * Math.PI) / 6; grp.add(sp);
          }
          const entab = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.22, 2.74), ivoryM); entab.position.set(0, y0 + 2.02, 0.02); entab.castShadow = true;
          const roof = sb.gableRoof(2.54, 2.68, 0.88, ivoryM, 0.08, goldM); roof.position.set(0, y0 + 2.12, 0.02);
          [-0.56, 0.56].forEach((wx) => {
            const bw = sb.win(0.34, 0.58, { frame: "#9e824c", glow: true }); bw.position.set(wx, y0 + 1.16, -1.25); grp.add(bw);
          });
          [-0.80, -0.28, 0.24].forEach((wz) => {
            const swR = sb.win(0.30, 0.54, { frame: "#9e824c", glow: true }); swR.position.set(1.18, y0 + 1.16, wz); swR.rotation.y = Math.PI / 2;
            const swL = swR.clone(); swL.position.x = -1.18; grp.add(swR, swL);
          });
          grp.add(s1, s2, body, bE, vFrame, vDoor, vHub, entab, roof);
          break;
        }
        case "bld_golden_citadel": {
          // 👑 黃金幾何聖殿（對照 bld_golden_citadel.webp 精修）：
          // 暖米石造方形露台＋八角古典柱式雙層殿堂＋左右對稱陽台翼樓＋肋條黃金穹頂與採光小圓亭＋前庭緩旋渾天儀
          const INK = "#5a3e20";
          const mkEdge = (geo, thr = 26, op = 0.38) => new THREE.LineSegments(
            new THREE.EdgesGeometry(geo, thr),
            new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: op })
          );
          const mkTex = (baseHex, hiHex, loHex, seed = 31, extra = null) => {
            const cv = document.createElement("canvas");
            cv.width = 256; cv.height = 256;
            const g = cv.getContext("2d");
            const gr = g.createLinearGradient(0, 0, 0, 256);
            gr.addColorStop(0, hiHex); gr.addColorStop(0.55, baseHex); gr.addColorStop(1, loHex);
            g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
            let s = seed;
            const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
            for (let i = 0; i < 80; i++) {
              g.fillStyle = i % 2 === 0 ? "rgba(255,252,240,0.12)" : "rgba(110,84,48,0.08)";
              g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 8 + rnd() * 26, 0, Math.PI * 2); g.fill();
            }
            if (extra) extra(g, rnd);
            const tex = new THREE.CanvasTexture(cv);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
          };

          const creamTex = mkTex("#f3ebd8", "#fbf6ea", "#e2d4b8", 211, (g, rnd) => {
            for (let i = 0; i < 420; i++) {
              g.fillStyle = i % 3 === 0 ? "rgba(255,253,246,0.18)" : "rgba(120,96,62,0.08)";
              g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 0.8 + rnd() * 2.0, 0, Math.PI * 2); g.fill();
            }
          });
          const plazaTex = mkTex("#ece2cc", "#f6efe0", "#d8c7aa", 241, (g, rnd) => {
            for (let i = 0; i < 520; i++) {
              g.fillStyle = i % 2 === 0 ? "rgba(255,252,244,0.16)" : "rgba(110,86,52,0.07)";
              g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 0.8 + rnd() * 1.9, 0, Math.PI * 2); g.fill();
            }
          });
          const goldTex = mkTex("#e3b94f", "#f6dd82", "#bc8f2d", 223);
          const leadGlassTex = mkTex("#768285", "#94a0a3", "#525c5e", 233, (g) => {
            g.strokeStyle = "rgba(42,46,48,0.45)"; g.lineWidth = 2;
            for (let i = -256; i < 512; i += 28) {
              g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke();
              g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke();
            }
          });

          const creamMat = sb.paperMat({ map: creamTex, normalScale: 0.56 });
          const plazaMat = sb.paperMat({ map: plazaTex, normalScale: 0.52 });
          const ivoryTrimMat = pMat("#e8dcc4", 0.14);
          const ivoryCapMat = pMat("#dcd0b6", 0.16);
          const goldMat = sb.paperMat({ map: goldTex, normalScale: 0.44 });
          const goldTrimMat = pMat("#dfba54", 0.10);
          const goldBrightMat = pMat("#f0cf6a", 0.10);
          const glassWinMat = new THREE.MeshLambertMaterial({ map: leadGlassTex });
          const nightWinMat = new THREE.MeshBasicMaterial({ color: "#ffe392", transparent: true, opacity: 0.0, depthWrite: false });

          // 1) 移除多餘方形露台底座，讓黃金幾何聖殿直接矗立於六角聖壇上！
          const PLINTH_H = 0;

          // Helper：象牙白石雕尖拱鉛條玻璃窗（金邊細收！）
          const mkArchWindow = (w = 0.44, h = 0.72, depth = 0.08) => {
            const wg = new THREE.Group();
            const fBox = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h * 0.68, depth), ivoryTrimMat);
            fBox.position.y = h * 0.34;
            const fArch = new THREE.Mesh(new THREE.CylinderGeometry((w + 0.12) * 0.5, (w + 0.12) * 0.5, depth, 10), ivoryTrimMat);
            fArch.rotation.x = Math.PI / 2; fArch.position.y = h * 0.68;
            const pBox = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.66, depth + 0.02), glassWinMat);
            pBox.position.y = h * 0.33;
            const pArch = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, depth + 0.02, 10), glassWinMat);
            pArch.rotation.x = Math.PI / 2; pArch.position.y = h * 0.66;
            const nw = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.76, depth + 0.03), nightWinMat);
            nw.position.y = h * 0.40; nw.userData.isDistrictWindowGlow = true;
            const barV = new THREE.Mesh(new THREE.BoxGeometry(0.028, h * 0.94, depth + 0.03), ivoryTrimMat);
            barV.position.y = h * 0.47;
            const barH = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.028, depth + 0.03), ivoryTrimMat);
            barH.position.y = h * 0.48;
            wg.add(fBox, fArch, pBox, pArch, nw, barV, barH);
            return wg;
          };

          // Helper：淺凹象牙白盲拱壁龕（補齊正面下層壁面古典韻律！）
          const mkBlindArch = (w = 0.30, h = 0.74) => {
            const bg = new THREE.Group();
            const fBox = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h * 0.70, 0.045), ivoryTrimMat);
            fBox.position.y = h * 0.35;
            const fArch = new THREE.Mesh(new THREE.CylinderGeometry((w + 0.07) * 0.5, (w + 0.07) * 0.5, 0.045, 10), ivoryTrimMat);
            fArch.rotation.x = Math.PI / 2; fArch.position.y = h * 0.70;
            const recess = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.66, 0.052), pMat("#dfd3bc"));
            recess.position.y = h * 0.33;
            const rArch = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, 0.052, 10), pMat("#dfd3bc"));
            rArch.rotation.x = Math.PI / 2; rArch.position.y = h * 0.66;
            bg.add(fBox, fArch, recess, rArch);
            return bg;
          };

          // 2) 下層八角主殿（象牙白石雕壁柱＋細金簷口線！）
          const Y0 = 0;
          const R_LOW = 1.48, H_LOW = 1.18, ROT_OCT = Math.PI / 8;
          const lowGeo = new THREE.CylinderGeometry(R_LOW, R_LOW, H_LOW, 8);
          const lowBody = new THREE.Mesh(lowGeo, creamMat);
          lowBody.rotation.y = ROT_OCT; lowBody.position.set(0, Y0 + H_LOW * 0.5, -0.14);
          lowBody.castShadow = true; lowBody.receiveShadow = true;
          const lowEdge = mkEdge(lowGeo, 24, 0.36); lowEdge.rotation.y = ROT_OCT; lowEdge.position.copy(lowBody.position);
          const lowCorniceGeo = new THREE.CylinderGeometry(R_LOW * 1.045, R_LOW * 1.02, 0.11, 8);
          const lowCornice = new THREE.Mesh(lowCorniceGeo, ivoryTrimMat);
          lowCornice.rotation.y = ROT_OCT; lowCornice.position.set(0, Y0 + H_LOW + 0.04, -0.14);
          const lowGoldLine = new THREE.Mesh(new THREE.CylinderGeometry(R_LOW * 1.05, R_LOW * 1.05, 0.035, 8), goldTrimMat);
          lowGoldLine.rotation.y = ROT_OCT; lowGoldLine.position.set(0, Y0 + H_LOW + 0.08, -0.14);
          const lowCEdge = mkEdge(lowCorniceGeo, 25, 0.38); lowCEdge.rotation.y = ROT_OCT; lowCEdge.position.copy(lowCornice.position);
          grp.add(lowBody, lowEdge, lowCornice, lowGoldLine, lowCEdge);

          const apothemLow = R_LOW * Math.cos(ROT_OCT);
          for (let i = 0; i < 8; i++) {
            const aCorner = (i / 8) * Math.PI * 2 + ROT_OCT;
            const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, H_LOW + 0.02, 0.14), ivoryTrimMat);
            pil.position.set(Math.sin(aCorner) * (R_LOW + 0.01), Y0 + H_LOW * 0.5, -0.14 + Math.cos(aCorner) * (R_LOW + 0.01));
            pil.rotation.y = aCorner;
            grp.add(pil);
            const aFace = (i / 8) * Math.PI * 2;
            if (i === 1 || i === 2 || i === 6 || i === 7) continue;
            if (i === 0) {
              // 正面下層三座優雅盲拱壁龕（忠實致敬原畫！）
              [-0.36, 0, 0.36].forEach((ox) => {
                const ba = mkBlindArch(0.26, 0.72);
                ba.position.set(ox, Y0 + 0.10, -0.14 + apothemLow + 0.015);
                grp.add(ba);
              });
              continue;
            }
            const w = mkArchWindow(0.46, 0.80, 0.08);
            w.position.set(Math.sin(aFace) * (apothemLow + 0.02), Y0 + 0.08, -0.14 + Math.cos(aFace) * (apothemLow + 0.02));
            w.rotation.y = aFace;
            grp.add(w);
          }

          // 3) 左右對稱古典翼樓＋象牙白露台＋完整三面環繞雕花護欄！
          [-1, 1].forEach((side) => {
            const wing = new THREE.Group();
            wing.position.set(side * 1.18, Y0, 0.02);
            wing.rotation.y = side * 0.42;
            const WW = 1.06, WD = 1.28;
            const wGeo = new THREE.BoxGeometry(WW, H_LOW + 0.02, WD);
            const wBody = new THREE.Mesh(wGeo, creamMat);
            wBody.position.y = (H_LOW + 0.02) * 0.5; wBody.castShadow = true; wBody.receiveShadow = true;
            const wEdge = mkEdge(wGeo, 24, 0.36); wEdge.position.copy(wBody.position);
            const fw = mkArchWindow(0.46, 0.82, 0.08);
            fw.position.set(0, 0.10, WD * 0.5 + 0.01);
            const sw = mkArchWindow(0.44, 0.78, 0.08);
            sw.position.set(side * (WW * 0.5 + 0.01), 0.10, 0); sw.rotation.y = side * Math.PI / 2;
            // 象牙石屋頂平台＋細金邊線條
            const cap = new THREE.Mesh(new THREE.BoxGeometry(WW + 0.10, 0.08, WD + 0.10), ivoryCapMat);
            cap.position.y = H_LOW + 0.05;
            const capGold = new THREE.Mesh(new THREE.BoxGeometry(WW + 0.12, 0.028, WD + 0.12), goldTrimMat);
            capGold.position.y = H_LOW + 0.085;
            wing.add(wBody, wEdge, fw, sw, cap, capGold);

            // 完整三面環繞雕花石欄（前側 ＋ 外側 ＋ 後側）
            const railH = 0.24, rY = H_LOW + 0.10;
            const frontRail = new THREE.Mesh(new THREE.BoxGeometry(WW + 0.08, 0.052, 0.075), ivoryTrimMat);
            frontRail.position.set(0, rY + railH, WD * 0.5 + 0.01);
            const backRail = frontRail.clone(); backRail.position.z = -(WD * 0.5 + 0.01);
            const outerRail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.052, WD + 0.08), ivoryTrimMat);
            outerRail.position.set(side * (WW * 0.5 + 0.01), rY + railH, 0);
            wing.add(frontRail, backRail, outerRail);
            for (let bx = -0.40; bx <= 0.41; bx += 0.20) {
              [WD * 0.5 + 0.01, -(WD * 0.5 + 0.01)].forEach((bz) => {
                const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, railH, 6), ivoryTrimMat);
                sp.position.set(bx, rY + railH * 0.5, bz);
                wing.add(sp);
              });
            }
            for (let bz = -0.46; bz <= 0.47; bz += 0.23) {
              const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, railH, 6), ivoryTrimMat);
              sp.position.set(side * (WW * 0.5 + 0.01), rY + railH * 0.5, bz);
              wing.add(sp);
            }
            [[-WW * 0.5, -WD * 0.5], [WW * 0.5, -WD * 0.5], [-WW * 0.5, WD * 0.5], [WW * 0.5, WD * 0.5]].forEach(([px, pz]) => {
              const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, railH + 0.10, 0.10), ivoryTrimMat);
              post.position.set(px, rY + railH * 0.52, pz);
              const capB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.12), goldTrimMat);
              capB.position.set(px, rY + railH + 0.06, pz);
              wing.add(post, capB);
            });
            grp.add(wing);
          });

          // 4) 上層八角採光鼓樓（象牙白壁柱＋細金簷線）
          const Y_DRUM = Y0 + H_LOW + 0.08;
          const R_DRUM = 1.18, H_DRUM = 0.84;
          const drumGeo = new THREE.CylinderGeometry(R_DRUM, R_DRUM, H_DRUM, 8);
          const drum = new THREE.Mesh(drumGeo, creamMat);
          drum.rotation.y = ROT_OCT; drum.position.set(0, Y_DRUM + H_DRUM * 0.5, -0.14);
          drum.castShadow = true; drum.receiveShadow = true;
          const drumEdge = mkEdge(drumGeo, 24, 0.34); drumEdge.rotation.y = ROT_OCT; drumEdge.position.copy(drum.position);
          const drumCapGeo = new THREE.CylinderGeometry(R_DRUM * 1.06, R_DRUM * 1.02, 0.12, 8);
          const drumCap = new THREE.Mesh(drumCapGeo, ivoryTrimMat);
          drumCap.rotation.y = ROT_OCT; drumCap.position.set(0, Y_DRUM + H_DRUM + 0.04, -0.14);
          const drumGold = new THREE.Mesh(new THREE.CylinderGeometry(R_DRUM * 1.07, R_DRUM * 1.07, 0.04, 8), goldTrimMat);
          drumGold.rotation.y = ROT_OCT; drumGold.position.set(0, Y_DRUM + H_DRUM + 0.09, -0.14);
          const drumCEdge = mkEdge(drumCapGeo, 25, 0.38); drumCEdge.rotation.y = ROT_OCT; drumCEdge.position.copy(drumCap.position);
          grp.add(drum, drumEdge, drumCap, drumGold, drumCEdge);

          const apothemDrum = R_DRUM * Math.cos(ROT_OCT);
          for (let i = 0; i < 8; i++) {
            const aCorner = (i / 8) * Math.PI * 2 + ROT_OCT;
            const pil = new THREE.Mesh(new THREE.BoxGeometry(0.11, H_DRUM + 0.02, 0.11), ivoryTrimMat);
            pil.position.set(Math.sin(aCorner) * (R_DRUM + 0.01), Y_DRUM + H_DRUM * 0.5, -0.14 + Math.cos(aCorner) * (R_DRUM + 0.01));
            pil.rotation.y = aCorner;
            grp.add(pil);
            const aFace = (i / 8) * Math.PI * 2;
            const dw = mkArchWindow(0.36, 0.58, 0.07);
            dw.position.set(Math.sin(aFace) * (apothemDrum + 0.02), Y_DRUM + 0.10, -0.14 + Math.cos(aFace) * (apothemDrum + 0.02));
            dw.rotation.y = aFace;
            grp.add(dw);
          }

          // 5) 璀璨黃金大穹頂（主直肋優雅＋橫環縮細 60%＋圓潤小洋蔥燈亭）
          const Y_DOME = Y_DRUM + H_DRUM + 0.11;
          const R_DOME = 1.16;
          const domeGeo = new THREE.SphereGeometry(R_DOME, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.50);
          const dome = new THREE.Mesh(domeGeo, goldMat);
          dome.scale.set(1, 1.06, 1); dome.position.set(0, Y_DOME, -0.14); dome.castShadow = true;
          grp.add(dome);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + ROT_OCT;
            const rib = new THREE.Mesh(new THREE.TorusGeometry(R_DOME + 0.008, 0.032, 6, 20, Math.PI), goldBrightMat);
            rib.scale.set(1, 1.06, 1);
            rib.rotation.y = a;
            rib.position.set(0, Y_DOME, -0.14);
            grp.add(rib);
          }
          [0.36, 0.72].forEach((latY) => {
            const rr = Math.sqrt(Math.max(0.01, R_DOME * R_DOME - (latY / 1.06) * (latY / 1.06)));
            const ring = new THREE.Mesh(new THREE.TorusGeometry(rr + 0.010, 0.011, 6, 24), goldTrimMat);
            ring.rotation.x = Math.PI / 2;
            ring.position.set(0, Y_DOME + latY, -0.14);
            grp.add(ring);
          });

          // 圓潤柔和採光小圓亭
          const Y_CUP = Y_DOME + R_DOME * 1.06 - 0.04;
          const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.10, 10), goldTrimMat);
          cupBase.position.set(0, Y_CUP, -0.14);
          const cupCore = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.28, 10), new THREE.MeshBasicMaterial({ color: "#fff3c2" }));
          cupCore.position.set(0, Y_CUP + 0.18, -0.14);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.30, 6), goldBrightMat);
            col.position.set(Math.cos(a) * 0.22, Y_CUP + 0.18, -0.14 + Math.sin(a) * 0.22);
            grp.add(col);
          }
          const cupDome = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), goldBrightMat);
          cupDome.scale.set(1, 1.05, 1); cupDome.position.set(0, Y_CUP + 0.32, -0.14);
          const spire = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), goldBrightMat);
          spire.position.set(0, Y_CUP + 0.60, -0.14);
          const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.022, 0.16, 6), goldBrightMat);
          tip.position.set(0, Y_CUP + 0.70, -0.14);
          grp.add(cupBase, cupCore, cupDome, spire, tip);

          // 6) 前庭獨立矗立的黃金渾天儀雕像（拉開與牆面距離，成為前庭視覺焦點！）
          const armGrp = new THREE.Group();
          armGrp.position.set(0.0, Y0, 1.88);
          const ped1Geo = new THREE.CylinderGeometry(0.26, 0.32, 0.14, 8);
          const ped1 = new THREE.Mesh(ped1Geo, ivoryCapMat);
          ped1.position.y = 0.07; ped1.castShadow = true;
          const ped1E = mkEdge(ped1Geo, 26, 0.36); ped1E.position.copy(ped1.position);
          const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.16, 8), goldTrimMat);
          ped2.position.y = 0.22; ped2.castShadow = true;
          const spinObj = new THREE.Group();
          spinObj.position.y = 0.66;
          const rA = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 6, 20), goldBrightMat);
          const rB = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.026, 6, 20), goldTrimMat);
          rB.rotation.set(0.55, 0.85, 0.25);
          const rC = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 18), goldBrightMat);
          rC.rotation.set(-0.6, 0.4, 0.9);
          const axisBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 6), goldTrimMat);
          axisBar.rotation.z = 0.42;
          const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), pMat("#f8db7a"));
          spinObj.add(rA, rB, rC, axisBar, sunCore);
          spinObj.userData.spinAxis = "y";
          spinners.push(spinObj);
          armGrp.add(ped1, ped1E, ped2, spinObj);
          grp.add(armGrp);
          break;
        }
        default: {
          const fallback = makeBoxHouse({ w: 3.1, d: 2.4, wallH: 2.1, roofH: 1.2, wall: "#f2e7d0", trim: "#8a6d52", roof: "#b87458", seed: 999 });
          grp.add(fallback);
        }
      }
      if (built?.userData?.spinners?.length) {
        built.userData.spinners.forEach((sp) => { if (sp) spinners.push(sp); });
      }
      return grp;
    };

    const buildDistrictBuilding3D = (buildingId) => {
      const key = String(buildingId || "__fallback__");
      let tpl = _buildingTemplateCache.get(key);
      if (!tpl) {
        tpl = buildDistrictBuilding3DRaw(buildingId);
        tpl.traverse((o) => {
          if (o.geometry) o.geometry.userData = { ...(o.geometry.userData || {}), _sharedGeo: true };
          if (o.material) {
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach((m) => {
              if (!m) return;
              _sbSharedMatSet.add(m);
              if (m.map) _sbSharedTexSet.add(m.map);
              if (m.emissiveMap) _sbSharedTexSet.add(m.emissiveMap);
            });
          }
        });
        _buildingTemplateCache.set(key, tpl);
      }
      return cloneBuildingTemplate(tpl);
    };

    // 星級榮譽裝飾（Lv.3-4 暖金基座邊框、Lv.5 屋頂小旗！共用材質與幾何免重複建立）
    const _starTrimGeo = new THREE.RingGeometry(1.75, 2.0, 16);
    _starTrimGeo.rotateX(-Math.PI / 2);
    _starTrimGeo.userData._sharedGeo = true;
    const _starTrimMat3 = new THREE.MeshBasicMaterial({ color: "#e6c46e", transparent: true, opacity: 0.58, side: THREE.DoubleSide });
    const _starTrimMat5 = new THREE.MeshBasicMaterial({ color: "#f5bf3d", transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const _starPoleGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.95, 6);
    _starPoleGeo.userData._sharedGeo = true;
    const _starFlagShape = new THREE.Shape();
    _starFlagShape.moveTo(0, 0); _starFlagShape.lineTo(0.42, -0.11); _starFlagShape.lineTo(0, -0.22); _starFlagShape.closePath();
    const _starFlagGeo = new THREE.ExtrudeGeometry(_starFlagShape, { depth: 0.025, bevelEnabled: false });
    _starFlagGeo.userData._sharedGeo = true;
    _sbSharedMatSet.add(_starTrimMat3);
    _sbSharedMatSet.add(_starTrimMat5);
    const attachStarDecor = (group, level = 1, active = true) => {
      if (!group) return;
      if (level >= 3 && active) {
        const trim = new THREE.Mesh(_starTrimGeo, level >= 5 ? _starTrimMat5 : _starTrimMat3);
        trim.position.y = 0.045;
        group.add(trim);
      }
      if (level >= 5 && active) {
        // 精緻低彩度暖金小三角旗（不再用搶戲的亮紅大方旗蓋過主建築）
        const pole = new THREE.Mesh(_starPoleGeo, sMat("#c69c52"));
        pole.position.set(1.22, 0.48, 1.18);
        const flag = new THREE.Mesh(_starFlagGeo, pMat("#d99c4a", 0.08));
        flag.position.set(1.22, 0.92, 1.18);
        group.add(pole, flag);
      }
    };

    // 真 3D 地形物件（放大適配 10.0×9.6 寬敞地塊，鮮明且具繪本紙雕層次！）
    const buildTerrainFeature3D = (terr, districtId) => {
      const g = new THREE.Group();
      const isMath = districtId === "math_geometry_v1";
      const isHarbor = districtId === "english_harbor_v1";
      if (terr === "highland") {
        // 雙層立體柔和草坡台地 ＋ 觀測小木旗 ＋ 野花叢
        const baseCol = isMath ? "#b9c774" : (isHarbor ? "#94b986" : "#8fb868");
        const topCol = isMath ? "#dce39b" : (isHarbor ? "#b8d6a3" : "#b8dc8a");
        const hillLow = new THREE.Mesh(
          new THREE.SphereGeometry(3.6, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
          sMat(baseCol)
        );
        hillLow.scale.set(1.06, 0.24, 0.96);
        hillLow.position.y = -0.04;
        hillLow.receiveShadow = true;
        const hillTop = new THREE.Mesh(
          new THREE.SphereGeometry(2.25, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46),
          sMat(topCol)
        );
        hillTop.scale.set(1.04, 0.34, 0.95);
        hillTop.position.set(-0.35, 0.32, -0.32);
        hillTop.castShadow = true;
        hillTop.receiveShadow = true;
        g.add(hillLow, hillTop);
        // 可愛迎風小三角旗，讓人一眼認出是高地！
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.55, 6), sMat("#7b5a36"));
        pole.position.set(1.65, 1.02, -0.85);
        pole.castShadow = true;
        const pennant = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.85, 3),
          pMat(isMath ? "#f0b443" : "#e5735c", 0.06)
        );
        pennant.rotation.z = -Math.PI / 2;
        pennant.scale.set(1, 1, 0.25);
        pennant.position.set(2.05, 1.58, -0.85);
        g.add(pole, pennant);
        if (plazaKit?.makeProp) {
          const fl1 = plazaKit.makeProp("flowerA");
          fl1.scale.setScalar(0.78); fl1.position.set(-1.75, 0.32, 1.35);
          const fl2 = plazaKit.makeProp("flowerB");
          fl2.scale.setScalar(0.68); fl2.position.set(1.15, 0.48, 1.25);
          g.add(fl1, fl2);
        }
        // 三顆可愛淺石踏腳階
        [[-0.35, 1.85], [0.15, 1.4], [0.55, 0.9]].forEach(([sx, sz], i) => {
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 7), sMat("#e9e0ce"));
          st.position.set(sx, 0.22 + i * 0.16, sz);
          g.add(st);
        });
      } else if (terr === "mineral") {
        // 多層岩盤階地 ＋ 苔蘚石縫 ＋ 真正六角稜柱＋六面尖頂水晶簇（絕不用圓錐！）
        const rockMatA = new THREE.MeshLambertMaterial({ color: "#7f8c96", flatShading: true });
        const rockMatB = new THREE.MeshLambertMaterial({ color: "#9aa6af", flatShading: true });
        const rockMatC = new THREE.MeshLambertMaterial({ color: "#68747e", flatShading: true });
        [
          [0, 0.28, 0, 2.35, 0.56, 2.0, rockMatA, 0.2],
          [-1.05, 0.48, -0.45, 1.38, 0.68, 1.22, rockMatB, -0.5],
          [1.12, 0.42, 0.52, 1.25, 0.58, 1.15, rockMatC, 0.7],
          [0.35, 0.58, -0.82, 1.05, 0.62, 0.96, rockMatB, 1.1],
        ].forEach(([rx, ry, rz, sx, sy, sz, rm, rotY]) => {
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), rm);
          rock.scale.set(sx, sy, sz);
          rock.position.set(rx, ry, rz);
          rock.rotation.y = rotY;
          rock.castShadow = true;
          rock.receiveShadow = true;
          g.add(rock);
        });
        // 岩石縫隙點綴柔和苔蘚小草墊
        const mossMat = new THREE.MeshLambertMaterial({ color: "#8cb06c", flatShading: true });
        [[-1.65, 0.34, 0.65, 0.46], [1.45, 0.32, -0.78, 0.42], [0.15, 0.36, 1.25, 0.38]].forEach(([mx, my, mz, mr]) => {
          const m = new THREE.Mesh(new THREE.DodecahedronGeometry(mr, 0), mossMat);
          m.scale.set(1.3, 0.48, 1.1);
          m.position.set(mx, my, mz);
          g.add(m);
        });
        // 真正六角水晶稜柱（6 面棱身＋同角度 6 面尖頂＋微光透明感）
        const makeQuartz = (rad, bodyH, tipH, hex, emiHex, op = 0.93) => {
          const cg = new THREE.Group();
          const cMat = new THREE.MeshLambertMaterial({
            color: hex,
            emissive: emiHex,
            emissiveIntensity: 0.30,
            flatShading: true,
            transparent: op < 1,
            opacity: op,
          });
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.94, rad, bodyH, 6), cMat);
          body.position.y = bodyH * 0.5;
          body.castShadow = true;
          const tip = new THREE.Mesh(new THREE.CylinderGeometry(0, rad * 0.94, tipH, 6), cMat);
          tip.position.y = bodyH + tipH * 0.5;
          tip.castShadow = true;
          // 內部亮面棱芯增加通透折光感
          const rimMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.24 });
          const glint = new THREE.Mesh(new THREE.CylinderGeometry(0, rad * 0.42, bodyH * 0.85 + tipH * 0.6, 6), rimMat);
          glint.position.set(rad * 0.14, bodyH * 0.62, rad * 0.14);
          cg.add(body, tip, glint);
          return cg;
        };
        const clusters = [
          [-0.52, 0.58, -0.22, 0.44, 1.55, 0.68, 0.16, 0.12, 0.4, "#5dc9ed", "#238db5", 0.92],
          [0.62,  0.52,  0.22, 0.38, 1.28, 0.58, -0.20, 0.14, 1.1, "#f7ca4d", "#c98b0e", 0.94],
          [0.08,  0.62, -0.68, 0.32, 1.18, 0.52, 0.08, -0.22, 0.8, "#9ce8fc", "#3ea8cc", 0.90],
          [-1.22, 0.44,  0.42, 0.28, 0.92, 0.44, 0.32, 0.18, 1.5, "#4a9fcb", "#1f688f", 0.92],
          [1.32,  0.40, -0.22, 0.26, 0.84, 0.40, -0.34, -0.14, 0.2, "#ffe17d", "#cc981d", 0.93],
          [-0.12, 0.38,  0.76, 0.22, 0.66, 0.32, -0.12, 0.28, 2.0, "#b8f1ff", "#52b6d8", 0.88],
        ];
        clusters.forEach(([px, py, pz, r, bh, th, rz, rx, ry, col, emi, op]) => {
          const q = makeQuartz(r, bh, th, col, emi, op);
          q.position.set(px, py, pz);
          q.rotation.set(rx, ry, rz);
          g.add(q);
        });
        // 散落小水晶柱
        [[-1.92, 0.16, -0.38, 0.16, 0.38, 0.18, "#8be2f7"], [1.96, 0.16, 0.72, 0.15, 0.34, 0.16, "#f7d463"]].forEach(([sx, sy, sz, sr, sbh, sth, col]) => {
          const sq = makeQuartz(sr, sbh, sth, col, col, 0.92);
          sq.position.set(sx, sy, sz);
          sq.rotation.set(0.35, 0.8, 0.52);
          g.add(sq);
        });
      } else if (terr === "coast") {
        // 內縮精緻沙灘灣（絕不超出邊框道路！）＋雙層水彩潮汐池＋麻繩繫纜木樁＋五角海星與扇貝
        const sand = new THREE.Mesh(
          new THREE.CylinderGeometry(2.78, 2.96, 0.12, 24),
          sMat("#eedbb2")
        );
        sand.scale.set(1.06, 1, 0.90);
        sand.position.set(0, 0.02, 0);
        sand.receiveShadow = true;
        const sandRim = new THREE.Mesh(
          new THREE.CylinderGeometry(2.38, 2.52, 0.13, 22),
          sMat("#e2c794")
        );
        sandRim.scale.set(1.08, 1, 0.76);
        sandRim.position.set(0.28, 0.03, -0.22);
        const coveOuter = new THREE.Mesh(
          new THREE.CylinderGeometry(1.96, 2.02, 0.15, 22),
          pMat("#8ed4e5", 0.04)
        );
        coveOuter.scale.set(1.10, 1, 0.72);
        coveOuter.position.set(0.34, 0.045, -0.26);
        const coveInner = new THREE.Mesh(
          new THREE.CylinderGeometry(1.42, 1.48, 0.17, 20),
          pMat("#5ab4cc", 0.04)
        );
        coveInner.scale.set(1.10, 1, 0.70);
        coveInner.position.set(0.42, 0.055, -0.32);
        const foam = new THREE.Mesh(
          new THREE.TorusGeometry(1.88, 0.065, 6, 24),
          sMat("#fffaf2")
        );
        foam.rotation.x = Math.PI / 2;
        foam.scale.set(1.10, 0.72, 1);
        foam.position.set(0.34, 0.125, -0.26);
        g.add(sand, sandRim, coveOuter, coveInner, foam);

        // 三根海港繫纜木樁 ＋ 麻繩連線
        const postPts = [[-1.92, 0.62, 1.18], [-1.18, 1.12, 0.98], [-0.42, 0.96, 0.80]];
        const postMatA = sMat("#8c633b");
        const postMatB = sMat("#a87d52");
        const capMat = sMat("#d7b992");
        postPts.forEach(([px, pz, h], idx) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, h, 8), idx % 2 ? postMatB : postMatA);
          post.position.set(px, h * 0.5, pz);
          post.castShadow = true;
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.04, 8), capMat);
          cap.position.set(px, h + 0.01, pz);
          g.add(post, cap);
        });
        const ropeMat = sMat("#c9ae7e");
        for (let i = 0; i < 2; i++) {
          const [x1, z1, h1] = postPts[i];
          const [x2, z2, h2] = postPts[i + 1];
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(x1, h1 * 0.76, z1),
            new THREE.Vector3((x1 + x2) * 0.5, Math.min(h1, h2) * 0.55, (z1 + z2) * 0.5),
            new THREE.Vector3(x2, h2 * 0.76, z2)
          );
          const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.035, 5, false), ropeMat);
          g.add(rope);
        }

        // 真正五角立體海星
        const starGrp = new THREE.Group();
        const starMat = pMat("#ee7a60", 0.05);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.12, 0.42, 5), starMat);
          arm.rotation.z = -Math.PI / 2;
          arm.rotation.y = a;
          arm.scale.set(0.55, 1, 1);
          arm.position.set(Math.cos(a) * 0.18, 0.06, -Math.sin(a) * 0.18);
          starGrp.add(arm);
        }
        starGrp.position.set(-0.35, 0.08, -1.52);
        starGrp.rotation.y = 0.4;
        g.add(starGrp);

        // 精緻貝殼 ＋ 白海卵石
        const shellGrp = new THREE.Group();
        const shellMat = pMat("#fce6d4", 0.04);
        const shellBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), shellMat);
        shellBody.scale.set(1.15, 0.55, 1.0);
        const shellHinge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.18), pMat("#f2cfb4", 0.04));
        shellHinge.position.set(0, 0.04, 0.28);
        shellGrp.add(shellBody, shellHinge);
        shellGrp.position.set(1.62, 0.08, 0.92);
        shellGrp.rotation.y = -0.7;
        g.add(shellGrp);

        [[1.95, 0.10, -0.82, 0.18], [-1.72, 0.10, -0.78, 0.15], [0.65, 0.10, 1.48, 0.14]].forEach(([bx, by, bz, br]) => {
          const st = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), sMat("#f7f1e6"));
          st.scale.set(1.25, 0.48, 1.0);
          st.position.set(bx, by, bz);
          g.add(st);
        });
      }
      return g;
    };

    // 蓬鬆立體暖白紙雕迷霧雲團（放大貼合 10.0×9.6 寬敞地塊！）
    const buildFogCloudCluster = (seed = 1) => {
      const g = new THREE.Group();
      const mat = sMat("#f4efe4", 0.12);
      const puffs = [
        [0, 0.85, 0, 2.25, 0.92, 2.08],
        [-1.55, 0.62, 0.55, 1.52, 0.78, 1.42],
        [1.52, 0.68, -0.45, 1.62, 0.82, 1.50],
        [0.42, 0.66, 1.25, 1.42, 0.72, 1.32],
        [-0.35, 0.64, -1.2, 1.38, 0.70, 1.28],
      ];
      puffs.forEach(([px, py, pz, sx, sy, sz], idx) => {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mat);
        m.scale.set(sx, sy, sz);
        m.position.set(px, py + Math.sin(seed + idx) * 0.08, pz);
        m.rotation.y = (seed * 0.7 + idx * 1.1) % Math.PI;
        m.castShadow = true;
        g.add(m);
      });
      return g;
    };

    const isSharedMat = (m) => Boolean(m && _sbSharedMatSet.has(m));
    const isSharedTex = (t) => Boolean(t && (_sbSharedTexSet.has(t) || t === sb._paperNormalTex));

    return {
      buildDistrictBuilding3D,
      attachStarDecor,
      buildTerrainFeature3D,
      buildFogCloudCluster,
      isSharedMat,
      isSharedTex,
    };
  }

  global.createDistrictModelFactory = createDistrictModelFactory;
})(window);
